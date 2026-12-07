import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Vector3 } from 'three';
import { createServer } from 'vite';

test('eighteen procedural exhibit keepsakes have a grounded base and twelve or more named parts',async()=>{
  const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}});
  try{
    const {disposeGeometryTree}=await vite.ssrLoadModule('/src/engine/geometry.ts');
    for(const scene of ['atelier','teahouse','rooftop']){
      const {createMiniature}=await vite.ssrLoadModule('/src/scenes/'+scene+'/miniatures.ts');
      for(let slot=0;slot<6;slot++){
        const model=createMiniature(slot),parts=new Set(),materials=new Set();
        model.traverse(o=>{
          o.userData.parts?.forEach(name=>parts.add(name));
          if(o.material)materials.add(o.material);
        });
        const bounds=new Box3().setFromObject(model,true),scale=bounds.getSize(new Vector3());
        assert(Math.abs(bounds.min.y)<.004,scene+' base '+slot);
        assert(scale.toArray().every(n=>Number.isFinite(n)&&n>0),scene+' size '+slot);
        assert(parts.size>=12,scene+' semantic parts '+slot);
        assert(materials.size>=3,scene+' finishes '+slot);
        disposeGeometryTree(model);
      }
    }
  }finally{await vite.close();}
});
