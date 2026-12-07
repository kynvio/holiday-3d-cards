import { Color, LinearSRGBColorSpace, Quaternion, Vector3 } from 'three';
import { PackedSplats, dyno } from '@sparkjsdev/spark';
import { seededRandom } from '../../engine/geometry';
import type { MoodPreset, SceneBuildContext } from '../../engine/types';

export async function createTeaAtmosphere(ctx:SceneBuildContext) {
  const random=seededRandom(60512), pack=new PackedSplats({maxSplats:1116});
  const p=new Vector3(),sigma=new Vector3(),q=new Quaternion(),color=new Color();
  for(let i=0;i<1116;i++) {
    p.set(random()-.5,random(),random()-.5);
    if(i<220) {
      const r=.014+random()*.011;sigma.set(r,r*1.3,r);
      color.setHex(0xe2dfce,LinearSRGBColorSpace);
      pack.pushSplat(p,sigma,q,.033+random()*.037,color);
    } else {
      const r=.015+.045*random();sigma.set(r,r*1.36,r);
      color.setHex(i%4?0xffc270:0xfd7549,LinearSRGBColorSpace);
      pack.pushSplat(p,sigma,q,.77,color);
    }
  }
  const steam=dyno.dynoFloat(0), time=dyno.dynoFloat(0),light=dyno.dynoFloat(0);
  const modifier=dyno.dynoBlock({gsplat:dyno.Gsplat},{gsplat:dyno.Gsplat},({gsplat})=>{
    const op=dyno.dyno({inTypes:{g:dyno.Gsplat,s:'float',t:'float',l:'float'},outTypes:{out:dyno.Gsplat},
      inputs:{g:gsplat,s:steam,t:time,l:light},statements:({inputs,outputs})=>[`{
        Gsplat a=${inputs.g}; vec3 seed=a.center;float t=${inputs.t};
        if(a.index<220){
          float phase=fract(seed.y+${inputs.s}*.32), radius=.012+.135*phase;
          vec2 drift=vec2(sin(phase*11.-t*.78),cos(phase*9.-t*.65))*(.018+.095*phase);
          a.center=vec3(.617,.660,-.48)+vec3(seed.x*radius+drift.x+.15*phase,phase*.88,seed.z*radius+drift.y);
          a.scales*=.56+phase*1.72;
          a.rgba.a*=smoothstep(0.,.10,phase)*(1.-smoothstep(.48,1.,phase));
        }else{
          float id=float(a.index-220);float r=15.+28.*fract(id*.371);
          float angle=id*2.39996;float speed=.025+.015*fract(id*.241);
          float h=fract(seed.y+t*speed); 
          a.center=vec3(r*cos(angle)+1.15*sin(h*6.+angle),-8.+h*31.,r*sin(angle)+cos(h*6.+angle));
          if(a.index<550){
            a.center=vec3(seed.x*22.+.7*sin(h*5.+angle),-4.+h*23.,-23.+seed.z*16.);
          }
          a.scales*=.82+.28*sin(h*14.+id);
          a.rgba.a*=${inputs.l}*smoothstep(0.,.12,h)*(1.-smoothstep(.88,1.,h));
        }
        ${outputs.out}=a;
      }`]});
    return {gsplat:op.outputs.out};
  });
  const mesh=await ctx.sparkFX.addPackedSplats(pack,modifier);
  mesh.name='steam from the iron spout and ascending valley lantern sparks';
  let steamTime=0,intensity=0,target=0,meteor=false,mood:MoodPreset=ctx.getMood();
  return {
    setMood(value:MoodPreset){mood=value;},setMeteor(enabled:boolean){meteor=enabled;},setGravity(on:boolean){target=on?1:0;},
    update(dt:number,t:number,heat:number,wire:boolean){
      mesh.visible=!wire;if(wire)return;
      steamTime+=dt*(1+heat*2.1);
      const level=Math.max(target,mood==='celebration'?.45:0,meteor?.24:0);
      intensity+=(level-intensity)*(1-Math.exp(-dt*2.5));
      steam.value=steamTime;time.value=t;light.value=intensity;mesh.updateVersion();
    }
  };
}
