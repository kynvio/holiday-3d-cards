import { Color, LinearSRGBColorSpace, Quaternion, Vector3 } from 'three';
import { PackedSplats, dyno } from '@sparkjsdev/spark';
import { seededRandom } from '../../engine/geometry';
import type { SceneBuildContext } from '../../engine/types';

export async function kettleSteam(ctx:SceneBuildContext) {
  const pack=new PackedSplats({maxSplats:180}),rng=seededRandom(197);
  const p=new Vector3(),scale=new Vector3(),q=new Quaternion(),c=new Color(0xe1e8da);
  c.setHex(0xe1e8da,LinearSRGBColorSpace);
  for(let i=0;i<180;i++){
    p.set(rng()-.5,rng(),rng()-.5);scale.setScalar(.015+.017*rng());pack.pushSplat(p,scale,q,.13,c);
  }
  const time=dyno.dynoFloat(0);
  const modifier=dyno.dynoBlock({gsplat:dyno.Gsplat},{gsplat:dyno.Gsplat},({gsplat})=>{
    const op=dyno.dyno({inTypes:{g:dyno.Gsplat,t:'float'},outTypes:{s:dyno.Gsplat},inputs:{g:gsplat,t:time},
      statements:({inputs,outputs})=>[`{
        Gsplat s=${inputs.g}; vec3 seed=s.center; float t=${inputs.t};
        float rise=fract(seed.y+t*.46), width=.034+.11*rise;
        vec2 drift=seed.xz*width+vec2(sin(9.*rise-t*1.25),cos(6.*rise-t))*.063*rise;
        s.center=vec3(-1.665+drift.x,1.473+.47*rise,-2.045+drift.y);
        s.scales*=.35+1.3*rise;s.rgba.a*=smoothstep(0.,.16,rise)*(1.-smoothstep(.48,1.,rise));
        ${outputs.s}=s;
      }`]});
    return {gsplat:op.outputs.s};
  });
  const mesh=await ctx.sparkFX.addPackedSplats(pack,modifier);
  mesh.name='tea kettle steam';mesh.userData.wireSkip=true;
  return {update(t:number,boiling:boolean){
    mesh.visible=boiling;
    if(boiling){time.value=t;mesh.updateVersion();}
  }};
}
