import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Workshop, seededRandom, type XYZ } from '../../engine/geometry';

type Surface = 'enamel' | 'turned' | 'brass' | 'glass' | 'light';
const pigments = {
  walnut: ['turned','#63452e'], wool: ['turned','#ecdfc2'], cream: ['enamel','#f5e2bd'], snow: ['enamel','#eee8d3'],
  otter: ['enamel','#9c6b4e'], cheek: ['enamel','#ead0a6'], oil: ['enamel','#222a29'],
  navy: ['enamel','#294554'], denim: ['enamel','#32627b'], teal: ['enamel','#55919a'],
  ochre: ['enamel','#dc9c53'], scarlet: ['enamel','#9b4836'], cork: ['turned','#cbab72'],
  brass: ['brass','#c79853'], silver: ['brass','#d1b78e'], bronze: ['brass','#73512f'],
  glass: ['glass','#c0dcd4'], light: ['light','#ffca74']
} as const satisfies Record<string,[Surface,string]>;

export type Palette = Record<keyof typeof pigments,T.MeshStandardMaterial>;

/** Unshared by design: an asynchronously loaded GLB can release any single keepsake. */
export function artisanPalette(): Palette {
  return Object.fromEntries(Object.entries(pigments).map(([name,[surface,color]]) => {
    const m = new T.MeshStandardMaterial({color});
    m.userData.surface = surface;
    return [name, m];
  })) as Palette;
}

function patina(kind: 'brass' | 'turned') {
  const n = 64, data = new Uint8Array(n*n*4), rand = seededRandom(337);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = 120 + (rand() - .5)*20 + (kind === 'brass'
      ? 28*Math.cos(y*1.67+.07*Math.sin(x*.2))
      : 27*Math.cos(y*.8+2.8*Math.sin(x*Math.PI/32)+.8*Math.sin(x*Math.PI/8)));
    const i = (y*n+x)*4; data[i]=data[i+1]=data[i+2]=v; data[i+3]=255;
  }
  const tex = new T.DataTexture(data,n,n);
  tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.magFilter=T.LinearFilter; tex.minFilter=T.LinearFilter;
  tex.needsUpdate=true; return tex;
}

function finish(kind: Surface) {
  if (kind === 'glass') return new T.MeshPhysicalMaterial({vertexColors:true,roughness:.15,metalness:.10,clearcoat:1,
    transparent:true,opacity:.23,depthWrite:false});
  if (kind === 'light') return new T.MeshStandardMaterial({vertexColors:true,color:'#fff4d9',emissive:'#ffba63',emissiveIntensity:.72,roughness:.36});
  if (kind === 'enamel') return new T.MeshPhysicalMaterial({vertexColors:true,roughness:.44,metalness:.04,clearcoat:.27,clearcoatRoughness:.32});
  return new T.MeshStandardMaterial({vertexColors:true,metalness:kind==='brass'?.72:0,roughness:kind==='brass'?.36:.66,
    bumpMap:patina(kind),bumpScale:kind==='brass'?.00024:.00058});
}

/** Bake pigments as linear vertex colours. Every model has at most five physical finishes. */
export function fireAndPolish(shop: Workshop, palette: Palette, name: string) {
  const root = shop.build(name);
  const batches = new Map<Surface,T.BufferGeometry[]>();
  for (const item of [...root.children]) {
    const mesh = item as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>, g = mesh.geometry;
    const kind:Surface = mesh.material.userData.surface;
    const p = g.getAttribute('position'), colors = new Float32Array(p.count*3), c = mesh.material.color;
    for(let j=0;j<p.count;j++){ colors[j*3]=c.r; colors[j*3+1]=c.g; colors[j*3+2]=c.b; }
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    const list=batches.get(kind)??[];list.push(g);batches.set(kind,list);root.remove(mesh);
  }
  for(const [kind,parts] of batches) {
    const g=parts.length===1?parts[0]:mergeGeometries(parts);
    if(!g) throw new Error('Cannot fire '+name);
    if(parts.length>1)parts.forEach(part=>part.dispose());
    const m=new T.Mesh(g,finish(kind));
    m.name=kind;m.receiveShadow=true;m.castShadow=kind!=='glass';root.add(m);
  }
  Object.values(palette).forEach(mat=>mat.dispose()); return root;
}

export function fillet(shop:Workshop,name:string,mat:T.Material,points:XYZ[],radius:number) {
  const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  shop.part(name,new T.TubeGeometry(path,Math.max(5,points.length*2),radius,4,false),mat,[0,0,0]);
}

export function disk(shop:Workshop, name:string, mat:T.Material,y:number,r:number,gauge:number) {
  shop.ring(name,mat,[0,y,0],r,gauge,[Math.PI/2,0,0],28);
}
