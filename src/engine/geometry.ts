import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type XYZ = [number, number, number];
export type Finish = T.Material;

export function roundedBox(w: number, h: number, d: number, radius = .04) {
  return new RoundedBoxGeometry(w, h, d, 1, Math.min(radius, w / 3, h / 3, d / 3));
}

export function lathe(profile: [number, number][], segments = 32) {
  return new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), segments);
}

export function starShape(radius: number, points = 5, notch = .45) {
  const shape = new T.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = Math.PI / 2 + i * Math.PI / points, r = radius * (i % 2 ? notch : 1);
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return shape;
}

export function extrude(shape: T.Shape, depth: number, bevel = .008) {
  return new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 8 });
}

export function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function pbr(color: T.ColorRepresentation, roughness = .62, metalness = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}

// Bake rigid parts once. A draw call per material keeps all six keepsakes visible together.
export class Workshop {
  private batches = new Map<Finish, T.BufferGeometry[]>();
  private names: string[] = [];

  part(name: string, geo: T.BufferGeometry, mat: Finish, position: XYZ, rotation: XYZ = [0, 0, 0], scale: XYZ = [1, 1, 1]) {
    const matrix = new T.Matrix4().compose(new T.Vector3(...position), new T.Quaternion().setFromEuler(new T.Euler(...rotation)), new T.Vector3(...scale));
    geo.applyMatrix4(matrix);
    const flat = geo.index ? geo.toNonIndexed() : geo;
    if (flat !== geo) geo.dispose();
    flat.clearGroups();
    for (const attr of Object.keys(flat.attributes)) if (!['position','normal','uv'].includes(attr)) flat.deleteAttribute(attr);
    const batch = this.batches.get(mat) ?? [];
    batch.push(flat);
    this.batches.set(mat, batch);
    this.names.push(name);
    return this;
  }
  box(name: string, mat: Finish, pos: XYZ, size: XYZ, rot: XYZ = [0, 0, 0], bevel = 0) {
    return this.part(name, bevel ? roundedBox(...size, bevel) : new T.BoxGeometry(...size), mat, pos, rot);
  }
  oval(name: string, mat: Finish, pos: XYZ, radii: XYZ, rot: XYZ = [0, 0, 0], segments = 14) {
    return this.part(name, new T.SphereGeometry(1, segments, Math.ceil(segments * .65)), mat, pos, rot, radii);
  }
  drum(name: string, mat: Finish, pos: XYZ, top: number, bottom: number, height: number, rot: XYZ = [0,0,0], seg = 24) {
    return this.part(name, new T.CylinderGeometry(top,bottom,height,seg), mat, pos, rot);
  }
  ring(name: string, mat: Finish, pos: XYZ, r: number, gauge: number, rot: XYZ = [0,0,0], segments = 32) {
    return this.part(name,new T.TorusGeometry(r,gauge,5,segments),mat,pos,rot);
  }
  rod(name: string, mat: Finish, a: XYZ, b: XYZ, r: number, sides = 8) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const length = v.length();
    const mesh = new T.CylinderGeometry(r,r,length,sides);
    mesh.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
    return this.part(name,mesh,mat,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]);
  }
  build(name: string) {
    const group = new T.Group();
    group.name = name;
    group.userData.parts = [...this.names];
    for (const [mat, parts] of this.batches) {
      const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts);
      if (!geometry) throw new Error('Incompatible geometry in ' + name);
      if (parts.length > 1) parts.forEach(p => p.dispose());
      const mesh = new T.Mesh(geometry,mat);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    this.batches.clear();
    this.names = [];
    return group;
  }
}

export function disposeGeometryTree(root: T.Object3D) {
  const materials = new Set<T.Material>(), textures = new Set<T.Texture>(), geometry = new Set<T.BufferGeometry>();
  root.traverse(node => {
    if (node instanceof T.Mesh || node instanceof T.Points || node instanceof T.Line) {
      geometry.add(node.geometry);
      for (const m of Array.isArray(node.material) ? node.material : [node.material]) materials.add(m);
    }
  });
  materials.forEach(m => {
    for (const value of Object.values(m)) if (value instanceof T.Texture) textures.add(value);
    m.dispose();
  });
  textures.forEach(t => t.dispose());
  geometry.forEach(g => g.dispose());
}
