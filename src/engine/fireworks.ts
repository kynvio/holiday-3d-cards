import { LinearSRGBColorSpace, type Color, type Vector3 } from 'three';

const colors = [0xffd584, 0xfff2d6, 0x5be3b7, 0x7ed4f0, 0xe67a6b];
const samplesPerStar = 21;
const starCount = 120;
export const fireworkSplatCount = starCount * samplesPerStar;

function noise(id: number, salt: number) {
  const x = Math.sin(id * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// The pack stores a launch velocity for each sample. A whole star shares its
// direction and colour; its older embers spread a little as they cool.
export function fireworkSeed(index: number, velocity: Vector3, scale: Vector3, color: Color) {
  const star = Math.floor(index / samplesPerStar);
  const tail = (index % samplesPerStar) / (samplesPerStar - 1);
  const height = noise(star, 1) * 2 - 1;
  const azimuth = noise(star, 2) * Math.PI * 2;
  const ring = Math.sqrt(1 - height * height);
  const speed = 3.3 + 3.5 * noise(star, 3);
  const scatter = .22 * tail * tail;
  velocity.set(
    speed * ring * Math.cos(azimuth) + scatter * (noise(index, 4) - .5),
    speed * height + scatter * (noise(index, 5) - .5),
    speed * ring * Math.sin(azimuth) + scatter * (noise(index, 6) - .5),
  );

  const hue = noise(star, 7);
  // Gold and ivory dominate the main burst. Satellites share cool and terracotta accents.
  const accent = star < 64 ? 2 : star < 99 ? 3 : 4;
  const paletteIndex = hue < .48 ? 0 : hue < .76 ? 1 : accent;
  color.setHex(colors[paletteIndex], LinearSRGBColorSpace);

  const head = 1 - tail;
  const width = (.012 + .013 * head) * (.81 + .38 * noise(index, 8));
  scale.set(width, width, width * (1.45 + 1.55 * head));
  return (.31 + .65 * head) * (.62 + .38 * noise(index, 9));
}

export const fireworkMotion = `
  const int samplesPerStar = ${samplesPerStar};
  int star = s.index / samplesPerStar;
  float tail = float(s.index % samplesPerStar) / float(samplesPerStar - 1);
  vec3 velocity = s.center;
  vec3 offset = vec3(0.0);
  float delay = 0.0;
  float size = 1.0;
  if (star >= 99) {
    offset = vec3(-2.45, 1.68, -2.7); delay = .37; size = .5;
  } else if (star >= 64) {
    offset = vec3(3.25, .96, -1.4); delay = .19; size = .68;
  }
  float t = age - .56 - delay;
  if (t < 0.0) {
    float rise = clamp(age / (.56 + delay), 0.0, 1.0);
    s.center = origin + offset + vec3(0.0, (rise - 1.0) * 5.0 - .42 * tail, 0.0);
    if (star != 0 && star != 64 && star != 99) s.rgba.a = 0.0;
    s.quaternion = vec4(0.7071, 0.0, 0.0, 0.7071);
  } else {
    // Each point samples a younger part of the star's ballistic arc.
    float u = t - tail * min(t * .78, .68);
    float drag = exp(-1.03 * u);
    vec3 travel = velocity * ((1.0 - drag) * size);
    travel.y -= 1.08 * u * u + .18 * t * tail;
    travel.x += .28 * u * u;
    s.center = origin + offset + travel;
    vec3 tangent = normalize(velocity * (size * 1.03 * drag) + vec3(.56 * u, -2.16 * u, 0.0));
    s.quaternion = normalize(vec4(-tangent.y, tangent.x, 0.0, max(0.00001, 1.0 + tangent.z)));
    float life = 1.28 + .59 * fract(float(star) * .61803);
    s.rgba.a *= 1.0 - smoothstep(life - .46, life + .32, t);
    s.rgba.a *= .82 + .18 * sin(float(s.index) * 1.37 + t * 11.0);
  }`;

export function isNewYearSeason(date = new Date()) {
  return (date.getMonth() === 11 && date.getDate() >= 26) || (date.getMonth() === 0 && date.getDate() <= 3);
}
