import * as T from 'three';
import { lathe, seededRandom } from '../../engine/geometry';

/** Needle ice grows from the cold glazing rebate. The clear spaces between
 * colonies keep the view through the glass, even at shallow viewing angles. */
export function frostAtSill(profile: [number, number][], sides: number, repeats: number, opacity: number, face: T.Side) {
  const sheet = document.createElement('canvas');
  sheet.width = 1024; sheet.height = 96;
  const pen = sheet.getContext('2d')!, roll = seededRandom(8267);
  const floor = sheet.height;
  const film = pen.createLinearGradient(0, floor, 0, floor - 12);
  film.addColorStop(0, 'rgba(190,217,221,.24)');
  film.addColorStop(1, 'rgba(190,217,221,0)');
  pen.fillStyle = film; pen.fillRect(0, floor - 12, sheet.width, 12);
  pen.lineCap = 'round';
  for (let patch = 0; patch < 14; patch++) {
    const rootX = 18 + roll() * (sheet.width - 36), height = 21 + roll() * 68;
    for (let frond = 0; frond < 4; frond++) {
      const a = (roll() - .5) * 1.84, length = height * (.38 + .61 * roll());
      const dx = Math.sin(a), dy = -Math.cos(a);
      const x = rootX + (roll() - .5) * 12;
      pen.strokeStyle = `rgba(206,231,234,${.43 + .31 * roll()})`; pen.lineWidth = 1.42;
      pen.beginPath(); pen.moveTo(x, floor); pen.lineTo(x + dx * length, floor + dy * length); pen.stroke();
      pen.lineWidth = .95; pen.beginPath();
      for (let j = 2; j < length - 2; j += 3.6) {
        const branch = (length * .21 + 1.6) * (1 - j / length) * (.8 + .35 * roll());
        const bx = x + dx * j, by = floor + dy * j;
        for (const sign of [-1, 1]) {
          pen.moveTo(bx, by);
          pen.lineTo(bx + (dx - sign * dy) * branch, by + (dy + sign * dx) * branch);
        }
      }
      pen.stroke();
    }
  }
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace; map.wrapS = T.RepeatWrapping; map.repeat.x = repeats;
  const material = new T.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false, side: face });
  const mesh = new T.Mesh(lathe(profile, sides), material);
  mesh.name = 'Hoarfrost growing along the glass rebate';
  mesh.raycast = () => {};
  mesh.userData.wireframeMode = 'skip'; mesh.renderOrder = 2;
  return mesh;
}
