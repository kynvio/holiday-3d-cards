import * as T from 'three';
import { PackedSplats,dyno } from '@sparkjsdev/spark';
import { seededRandom } from '../../engine/geometry';
import type { SceneBuildContext } from '../../engine/types';

export async function createSteam(ctx:SceneBuildContext) {
  const count=2350,pack=new PackedSplats({maxSplats:count}),rng=seededRandom(308);
  const p=new T.Vector3(),sc=new T.Vector3(),q=new T.Quaternion(),color=new T.Color();
  for(let i=0;i<count;i++){
    const ember=i%33===0;
    // Splats are seeded in a radial cross section. The modifier winds layers through one another.
    const angle=rng()*Math.PI*2,r=Math.sqrt(rng());
    p.set(Math.cos(angle)*r,Math.sin(angle)*r,rng());
    const size=ember?.016+rng()*.018:.125+rng()*.23;
    sc.set(size,size*(.63+rng()*.40),size*1.33);
    color.setHex(ember?(i%2?0xffcb83:0xc18850):i%5===0?0x92a4af:i%3===0?0x697d8d:0x4c6073,T.LinearSRGBColorSpace);
    pack.pushSplat(p,sc,q,ember?.65:.105+rng()*.18,color);
  }
  const clock=dyno.dynoFloat(0),modifier=dyno.dynoBlock({gsplat:dyno.Gsplat},{gsplat:dyno.Gsplat},({gsplat})=>{
    const op=dyno.dyno({inTypes:{s:dyno.Gsplat,t:'float'},outTypes:{result:dyno.Gsplat},
      inputs:{s:gsplat,t:clock},statements:({inputs,outputs})=>[`{
        Gsplat s=${inputs.s};vec3 p=s.center;float t=${inputs.t};
        float a=fract(p.z+t*.19);
        float k=a*5.2-p.z*2.9;
        vec2 swirl=mat2(cos(k),-sin(k),sin(k),cos(k))*p.xy;
        float puff=.5+.5*cos(50.0*a-t*4.45);
        float curl=sin(31.0*a-t*2.83);
        float width=(.10+1.24*a)*(.69+.45*puff);
        float edge=smoothstep(-.55,.72,swirl.y);
        if(int(s.index)%33!=0){
          s.rgba.rgb*=mix(vec3(.61,.67,.72),vec3(1.09,1.08,1.06),edge);
          s.rgba.a*=.58+.48*puff;
        }
        s.center=vec3(swirl.x*width+.19*sin(a*11.0+t*.2)+.32*curl*a,
          3.43+1.95*(1.0-exp(-a*5.9))+.15*curl*smoothstep(0.,.09,a)+swirl.y*width,
          -22.65+17.1*a*a+2.25*a);
        s.scales*=(.34+1.72*a);
        s.rgba.a*=smoothstep(.004,.05,a)*(1.0-smoothstep(.63,1.0,a));
        ${outputs.result}=s;
      }`]});
    return {gsplat:op.outputs.result};
  });
  const mesh=await ctx.sparkFX.addPackedSplats(pack,modifier);
  mesh.name='boiler exhaust with drifting firebox embers';mesh.userData.wireframeMode='skip';
  return {mesh,update(age:number){clock.value=age;mesh.updateVersion();}};
}
