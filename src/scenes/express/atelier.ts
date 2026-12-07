import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Workshop } from '../../engine/geometry';

/** Bake opaque painted parts into one draw while retaining their individual PBR finishes. */
export function enamel(shop: Workshop, name: string) {
  const group = shop.build(name);
  const parts: T.BufferGeometry[] = [];
  for (const child of [...group.children]) {
    const mesh = child as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
    const source = mesh.material;
    if (!source.isMeshStandardMaterial || source.map || source.transparent) continue;
    const geometry = mesh.geometry;
    const count = geometry.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    const finish = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      source.color.toArray(colors, i * 3);
      finish.set([source.roughness, source.metalness, source.emissive.getHex() ? source.emissiveIntensity : 0], i * 3);
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    geometry.setAttribute('finish', new T.BufferAttribute(finish, 3));
    parts.push(geometry);
    mesh.removeFromParent();
  }
  if (parts.length) {
    const geometry = mergeGeometries(parts);
    if (!geometry) throw Error('Incompatible enamel surfaces in ' + name);
    parts.forEach(part => part.dispose());
    const paint = new T.MeshStandardMaterial({vertexColors:true});
    paint.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute vec3 finish; varying vec3 vFinish;\n' + shader.vertexShader
        .replace('#include <color_vertex>', '#include <color_vertex>\nvFinish = finish;');
      shader.fragmentShader = 'varying vec3 vFinish;\n' + shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * vFinish.z;');
    };
    const mesh = new T.Mesh(geometry, paint);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
