import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

const wrapping = ['#344f3c', '#87352c', '#af8043', '#617782', '#685040', '#e0d1b6'];
const ribbons = ['#82794d', '#ab4936', '#d5a052', '#a2a49a', '#a48569', '#e4d0ac'];
const tau = Math.PI * 2;

function parcelTextures() {
  const size = 256, pixels = size * size * 4;
  const colour = new Uint8Array(pixels), relief = new Uint8Array(pixels), silk = new Uint8Array(pixels);
  const random = seededRandom(7229);
  const soft = new Float32Array(32 * 32).map(() => random());
  function noise(x: number, y: number) {
    const i = Math.floor(x), j = Math.floor(y);
    const a = T.MathUtils.smoothstep(x - i, 0, 1), b = T.MathUtils.smoothstep(y - j, 0, 1);
    const at = (dx: number, dy: number) => soft[((j + dy) & 31) * 32 + ((i + dx) & 31)];
    return T.MathUtils.lerp(T.MathUtils.lerp(at(0, 0), at(1, 0), a), T.MathUtils.lerp(at(0, 1), at(1, 1), a), b);
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size, v = (y + .5) / size, i = (y * size + x) * 4;
    const coarse = noise(u * 6, v * 5), fine = noise(u * 31, v * 28), speck = random();
    const pile = .6 * coarse + .4 * fine;
    const warp = Math.sin(x * 2.1 + .85 * Math.sin(y * .045));
    const weft = Math.sin(y * 2.3 + .5 * Math.sin(x * .036));
    // Each folded side has a pair of mitres, softened by the nap of the cloth.
    const side = Math.min(u, 1 - u), corner = Math.min(v, 1 - v);
    const ripple = .025 * Math.sin(side * 15) + (coarse - .5) * .023;
    const offset = corner - .64 * side - ripple;
    const falloff = (1 - T.MathUtils.smoothstep(side, .04, .34)) * T.MathUtils.smoothstep(side, 0, .024);
    const fold = (Math.exp(-((offset - .012) ** 2) / .00013) - Math.exp(-(offset ** 2) / .00007)) * falloff;
    const cloth = Math.round(167 + pile * 75 + speck * 15 + warp * 4 + weft * 4 + fold * 25);
    colour.set([cloth, cloth, Math.round(cloth * .985), 255], i);
    const bump = Math.round(110 + pile * 48 + speck * 14 + (weft + warp) * 6 + fold * 48);
    relief.set([bump, Math.round(214 - 38 * coarse + speck * 12), 0, 255], i);
    const selvedge = Math.exp(-((Math.min(u, 1-u) - .08) ** 2) / .00022);
    const satin = Math.round(190 + 23 * Math.sin(u * Math.PI) + 16 * selvedge
      + 8 * Math.sin(tau * (x / 3 + y / 27)) + random() * 9);
    silk.set([satin, satin, satin, 255], i);
  }
  function texture(data: Uint8Array<ArrayBuffer>, coloured: boolean) {
    const map = new T.DataTexture(data, size, size, T.RGBAFormat);
    if (coloured) map.colorSpace = T.SRGBColorSpace;
    map.minFilter = T.LinearMipmapLinearFilter; map.magFilter = T.LinearFilter;
    map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
    return map;
  }
  return { cloth: texture(colour,true), relief: texture(relief,false), silk: texture(silk,true) };
}

type Point = [number,number,number];

// Cut the ribbons as ruled surfaces. The loops roll about the warp at the knot,
// so the inside and outside of each loop pick up different practical lights.
function tiedRibbon(width: number, height: number, depth: number, dye: string, variation: number) {
  const positions: number[] = [], uv: number[] = [], colours: number[] = [], indices: number[] = [];
  const pigment = new T.Color(dye), point = new T.Vector3(), tangent = new T.Vector3();
  const axis = new T.Vector3(), normal = new T.Vector3();
  function strip(knots: Point[], across: Point, count: number, halfWidth: (t:number)=>number, twist: (t:number)=>number, notch = false, segments = 4) {
    const path = new T.CatmullRomCurve3(knots.map(p=>new T.Vector3(...p)), false, 'centripetal');
    const start = positions.length / 3;
    for (let j = 0; j <= count; j++) {
      const t = j / count;
      path.getTangent(t,tangent);
      axis.set(...across).addScaledVector(tangent,-tangent.dot(axis)).normalize();
      axis.applyAxisAngle(tangent,twist(t));
      normal.crossVectors(tangent,axis).normalize();
      const w = halfWidth(t);
      for (let k = 0; k <= segments; k++) {
        const q = k / segments * 2 - 1;
        const cut = notch ? .042 * (1-Math.abs(q)) * T.MathUtils.smoothstep(t, .79, 1) : 0;
        path.getPoint(t - cut,point);
        point.addScaledVector(axis,q*w);
        point.addScaledVector(normal,Math.sin((q+1)*Math.PI/2)*w*.12 + Math.sin(q*Math.PI*2+t*2.7)*w*.047);
        positions.push(point.x,point.y,point.z); uv.push((q+1)*.5,t);
        const sheen = .77 + .16*Math.cos(q*Math.PI+.5*Math.sin(t*tau)) + .10*Math.abs(q);
        colours.push(pigment.r*sheen,pigment.g*sheen,pigment.b*sheen);
        if (j < count && k < segments) {
          const a = start + j * (segments+1) + k, b = a + segments + 1;
          indices.push(a,b,a+1,b,b+1,a+1);
        }
      }
    }
  }
  const band = width * (.068 + .009 * (variation % 3)), top = height + .003;
  function sash(halfSpan: number, forward: boolean) {
    // A lip at the box lid redirects each vertical ribbon before it crosses the top.
    const edge=halfSpan+.003, body=halfSpan-.008;
    const outline = [[-body,.004],[-body,height*.67],[-body,height-.069],[-edge,height-.051],[-edge,top-.009],
      [-edge+.009,top],[-edge*.58,top],[0,top],[edge*.58,top],[edge-.009,top],[edge,top-.009],
      [edge,height-.051],[body,height-.069],[body,height*.67],[body,.004]];
    const points = outline.map(([s,y]):Point=>forward?[0,y,s]:[s,y+.0015,0]);
    strip(points,forward?[1,0,0]:[0,0,1],28,()=>band,()=>0,false,3);
  }
  sash(width*.5,false); sash(depth*.5,true);
  const yaw = (.09 + (variation % 3) * .09) * (variation % 2 ? -1 : 1), cs=Math.cos(yaw), sn=Math.sin(yaw);
  const end = (x:number,y:number,z:number):Point=>[cs*x+sn*z,y+top+.007,-sn*x+cs*z];
  for (const sign of [-1,1]) {
    const lean = sign*(1+.10*Math.sin(variation+sign));
    const points = [[.006,.008,0],[.100,.065,-.015],[.148,.082,-.023],
      [.175,.054,-.008],[.145,.020,.010],[.076,.014,.017],[.008,.008,.003]]
      .map(([x,y,z])=>end(x*lean,y*(.88+.12*sign),z*sign));
    strip(points,[sn,0,cs],18,t=>band*(.32+.79*Math.sin(t*Math.PI)**.6),t=>sign*(.25+.85*Math.sin(t*tau-.5)));
    const tails = [[.002,.006,.008],[.050,.013,.046],[.10,.006,.071],[.153,.007,.093]]
      .map(([x,y,z])=>end(x*sign,y,z));
    strip(tails,[.15,0,-.95],9,t=>band*(.39+.54*t),t=>.12+sign*.38*Math.sin(t*Math.PI),true,3);
  }
  strip([end(-.026,.011,.017),end(-.023,.040,-.006),end(.001,.047,-.011),end(.023,.034,-.005),end(.026,.009,.012)],
    [sn,0,cs],8,t=>band*(.49+.15*Math.sin(Math.PI*t)),t=>.18*(t-.5));
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3)); geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3)); geo.setIndex(indices); geo.computeVertexNormals();
  return geo;
}

export function dressParcels(cabin:T.Group):()=>void {
  const giftSystem=cabin.getObjectByName('gift-workshop');
  if (!giftSystem) throw new Error('Snowglobe parcels require the mounted gift system');
  const boxes=giftSystem.getObjectsByProperty('name','wrapped gift');
  if (boxes.length!==wrapping.length) throw new Error('Expected six wrapped snowglobe gifts');
  const textures=parcelTextures();
  const remaining=new Set(Object.values(textures));
  for(const map of remaining) map.addEventListener('dispose',()=>remaining.delete(map));
  boxes.forEach((box,i)=>{
    // Workshop batches the wrapped body and fitted lid together, then the ribbons.
    const body=box.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
    const trim=box.children[1] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
    body.geometry.computeBoundingBox();
    const size=body.geometry.boundingBox!.getSize(new T.Vector3());
    body.material.color.set(wrapping[i]); body.material.map=textures.cloth;
    body.material.bumpMap=textures.relief; body.material.bumpScale=.0027;
    body.material.roughnessMap=textures.relief; body.material.roughness=.94; body.material.needsUpdate=true;
    const oldRibbon=trim.geometry;
    trim.geometry=tiedRibbon(size.x,size.y,size.z,ribbons[i],i);
    oldRibbon.dispose();
    trim.material.color.set(0xffffff); trim.material.vertexColors=true; trim.material.map=textures.silk;
    trim.material.roughness=.40; trim.material.metalness=.13; trim.material.side=T.DoubleSide; trim.material.needsUpdate=true;
  });
  // The gift system ordinarily disposes mounted materials and textures first.
  return ()=>{for(const map of remaining)map.dispose();};
}
