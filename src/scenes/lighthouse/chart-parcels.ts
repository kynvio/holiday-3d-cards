import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

const tau = Math.PI * 2;

/** A printer's copperplate traced over a pair of celestial hemispheres. No raster assets. */
function chartPaper(ivory: boolean) {
  const size = 512, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!, random = seededRandom(ivory ? 624 : 923);
  const bg = ivory ? [207, 177, 128] : [29, 46, 57];
  const grain = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    const n = (random() - .5) * 11 + 2 * Math.sin(y * 1.8 + Math.cos(x * .017));
    for (let k = 0; k < 3; k++) grain.data[i + k] = bg[k] + n;
    grain.data[i + 3] = 255;
  }
  ctx.putImageData(grain, 0, 0);
  const ink = ivory ? '#705437' : '#ddbd82';
  ctx.fillStyle = ctx.strokeStyle = ink;
  function ellipse(x: number, y: number, rx: number, ry: number, rotation = 0) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rotation, 0, tau); ctx.stroke();
  }
  function line(x: number, y: number, u: number, v: number) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(u, v); ctx.stroke();
  }
  function globe(x: number, y: number, r: number, angle: number) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.lineWidth = 1.1;
    for (const multi of [.95, 1, 1.04]) ellipse(0, 0, r * multi, r * multi);
    ctx.lineWidth = .9; ctx.globalAlpha = .62;
    for (const k of [.25, .56, .83]) { ellipse(0, 0, r * k, r); ellipse(0, 0, r, r * k); }
    for (let i = 0; i < 96; i++) {
      const a = tau * i / 96, inner = i % 4 === 0 ? .953 : .995;
      line(r * inner * Math.cos(a), r * inner * Math.sin(a), r * 1.035 * Math.cos(a), r * 1.035 * Math.sin(a));
    }
    ctx.globalAlpha = 1; ctx.lineWidth = 1.7;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, r1 = r * (i % 2 ? .33 : .58);
      ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, -r1);
      ctx.lineTo(r * .06, -r * .075); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      line(0, -r1, -r * .056, -r * .08); ctx.restore();
    }
    ctx.restore();
  }
  for (const d of [10, 15, 24]) ctx.strokeRect(d, d, size - d * 2, size - d * 2);
  globe(238, 268, 178, -.32); globe(475, 40, 102, .52);
  for (let c = 0; c < 13; c++) {
    let x = random() * size, y = random() * size;
    for (let i = 0; i < 5; i++) {
      const u = x + (random() - .44) * 85, v = y + (random() - .5) * 85;
      ctx.lineWidth = .7; ctx.globalAlpha = .72; line(x, y, u, v);
      ctx.fillRect(u - 1.4, v - 1.4, 2.8, 2.8); x = u; y = v;
    }
  }
  ctx.globalAlpha = .77;
  for (let i = 0; i < 250; i++) {
    const x = random() * size, y = random() * size, r = .3 + random() * 1.2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, tau); ctx.fill();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}

function waxImpression() {
  // Face normals carry the debossed eight-point compass, including the ring left by the die.
  const star = new T.Shape();
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * i / 8, r = i % 2 ? .006 : i % 4 ? .012 : .019;
    if (!i) star.moveTo(r * Math.cos(a), r * Math.sin(a));
    else star.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  star.closePath();
  const seal = new T.Shape();
  for (let i = 0; i < 36; i++) {
    const a = Math.PI * i / 18, r = .029 + .002 * Math.sin(a * 3 + .4) + .0018 * Math.sin(a * 7);
    if (!i) seal.moveTo(r * Math.cos(a), r * Math.sin(a));
    else seal.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  seal.closePath();
  seal.holes.push(new T.Path(star.getPoints()));
  return new T.ExtrudeGeometry(seal, {depth: .004, bevelEnabled: true, bevelSize: .0013, bevelThickness: .0017, bevelSegments: 1});
}

/** The host adds its fully built workshop after build(). Decorate that same lid and anchor
 * so its shrink-away animation, content replacement, contact height and ray targets stay exact. */
export function fitChartParcels(cabin: T.Group) {
  let lift = 0;
  const anchors: {group: T.Object3D; x: number; z: number}[] = [];
  const colors = [false, true, false, true, false, true];
  function dress(workshop: T.Object3D) {
    if (workshop.name !== 'gift-workshop') return;
    const boxes: T.Object3D[] = [];
    workshop.traverse(object => { if (object.name === 'wrapped gift') boxes.push(object); });
    if (boxes.length !== 6) throw new Error('The lighthouse requires six wrapped gift anchors');
    const paper = [chartPaper(false), chartPaper(true)];
    const geometry = waxImpression();
    const wax = new T.MeshStandardMaterial({color: '#8e3327', roughness: .44, metalness: .12});
    boxes.forEach((box, i) => {
      const anchor = box.parent!;
      anchors.push({group: anchor, x: anchor.position.x, z: anchor.position.z});
      const paperMesh = box.children.find(mesh => mesh instanceof T.Mesh && mesh.material?.bumpMap);
      if (!(paperMesh instanceof T.Mesh)) throw new Error('Lighthouse wrapping paper has no PBR surface');
      const mat = paperMesh.material as T.MeshStandardMaterial;
      mat.map = paper[Number(colors[i])]; mat.color.set(0xffffff); mat.roughness = .80; mat.needsUpdate = true;
      for (const obj of box.children) {
        if (obj === paperMesh || !(obj instanceof T.Mesh)) continue;
        const band = obj.material as T.MeshStandardMaterial;
        if (band.side === T.DoubleSide || band.roughness > .87) {
          band.color.set('#bd8d4d'); band.metalness = .60; band.roughness = .4;
        }
      }
      const bounds = new T.Box3().setFromBufferAttribute(paperMesh.geometry.getAttribute('position'));
      const waxSeal = new T.Mesh(geometry, wax);
      waxSeal.name = 'compass impressed in sealing wax';
      waxSeal.position.set(i % 3 === 2 ? bounds.max.x * .55 : .007,
        bounds.max.y * (i % 3 === 2 ? .62 : .74), bounds.max.z + .009);
      waxSeal.castShadow = true; box.add(waxSeal);
    });
  }
  const onAdded = (event: {child: T.Object3D}) => dress(event.child);
  cabin.addEventListener('childadded', onAdded);
  cabin.children.forEach(dress);
  return {
    update(dt: number, elapsed: number, gravity: boolean) {
      if (!gravity && lift === 0) return;
      lift = T.MathUtils.damp(lift, gravity ? 1 : 0, 3.5, dt);
      if (lift < .0001) lift = 0;
      for (let i = 0; i < anchors.length; i++) {
        const a = anchors[i], t = elapsed * .64 + 2.4 * i;
        a.group.position.x = a.x + lift * .085 * Math.cos(t);
        a.group.position.z = a.z + lift * .065 * Math.sin(t);
      }
    },
    dispose() {
      cabin.removeEventListener('childadded', onAdded);
      anchors.length = 0;
      // The host disposes all attached parcel geometries, materials and maps with its gift system.
    }
  };
}
