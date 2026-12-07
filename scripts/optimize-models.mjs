// Run from anywhere. Inputs are read-only; only recognised keepsake slots can enter the manifest.
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { randomUUID } from 'node:crypto';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { center, dedup, getGLPrimitiveCount, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { assetPath, scenes } from '../src/config/scenes.config.ts';

const { values: { input } } = parseArgs({ options: { input: { type: 'string' } } });
const raw = input ? resolve(input) : fileURLToPath(new URL('../raw-models/', import.meta.url));
const output=fileURLToPath(new URL('../public/models/',import.meta.url));
const manifest={version:1,scenes:{}},rows=[];
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder
});
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready]);
async function files(folder){
  try{return await readdir(folder,{withFileTypes:true});}
  catch(error){if(error.code==='ENOENT')return [];throw error;}
}
async function atomic(path,bytes){
  const pending=path+'.'+randomUUID()+'.tmp';
  try {await writeFile(pending,bytes);await rename(pending,path);}
  finally {await rm(pending,{force:true});}
}
function triangles(doc){
  let count=0;
  for(const mesh of doc.getRoot().listMeshes())for(const prim of mesh.listPrimitives()){
    if([4,5,6].includes(prim.getMode()))count+=getGLPrimitiveCount(prim);
  }
  return count;
}
for(const scene of Object.values(scenes)){
  const dir=join(output,scene.id),slots=new Set(scene.gifts.map(g=>g.id));
  await mkdir(dir,{recursive:true});
  for(const item of await files(join(raw,scene.id))){
    if(!item.isFile() || !item.name.endsWith('.glb'))continue;
    if(!slots.has(item.name.slice(0,-4))){
      console.warn('Skipping unregistered model slot:',scene.id,item.name);
      continue;
    }
    const before=await readFile(join(raw,scene.id,item.name));
    const doc=await io.readBinary(before);
    const originalTris=triangles(doc);
    await doc.transform(dedup(),weld());
    if(originalTris>35000)await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:35000/originalTris,error:.004}));
    const beforeTextures=doc.getRoot().listTextures().map(t=>t.getSize()?.join('×')).join(', ');
    // meshopt(medium) runs reorder + quantize internally and writes EXT_meshopt_compression.
    await doc.transform(center({pivot:'below'}),prune(),
      textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality:82}),
      meshopt({encoder:MeshoptEncoder,level:'medium'}));
    const compressed=await io.writeBinary(doc);
    const finalTris=triangles(doc);
    rows.push({file:scene.id+'/'+item.name,originalMB:(before.length/1e6).toFixed(2),
      outputMB:(compressed.length/1e6).toFixed(2),originalTris,finalTris,beforeTextures,
      textures:doc.getRoot().listTextures().map(t=>t.getSize()?.join('×')).join(', ')});
    if(finalTris>42000)console.warn('Geometry exceeds 42,000 triangles at error 0.004:',item.name,finalTris);
    if(compressed.length>2.2e6)console.warn('\x1b[33m'+item.name+' exceeds 2.2 MB. Reduce triangle count or textures to 768px.\x1b[0m');
    await atomic(join(dir,item.name),compressed);
  }
  const names=new Set((await files(dir)).filter(item=>item.isFile()).map(item=>item.name));
  const selected=manifest.scenes[scene.id]={};
  for(const id of slots){
    const file=[id+'.glb',id+'.spz'].find(name=>names.has(name));
    if(file)selected[id]=assetPath('/models/'+scene.id+'/'+file);
  }
}
await atomic(join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.table(rows);
console.log('Model manifest updated.',rows.length,'raw model(s) processed.');
