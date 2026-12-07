import { PackedSplats, dyno } from '@sparkjsdev/spark';
import { Color, Quaternion, Vector3, MathUtils } from 'three';
import type { SceneSparkFX } from '../../engine/splat-fx';
import { seededRandom } from '../../engine/geometry';

/** Bake the shaving curls once. A single clock uniform drives the snow behind the pane
 * and returns the same particles to three warm orbital paths when the escapement is released. */
export async function escapementDust(fx:SceneSparkFX) {
  const count=640, pack=new PackedSplats({maxSplats:count}),rand=seededRandom(12483);
  const pos=new Vector3(),scale=new Vector3(),rotation=new Quaternion(),col=new Color();
  for(let i=0;i<count;i++){
    pos.set(rand(),rand(),rand());scale.setScalar(.0025+rand()*.0085);
    col.set('#d6e5e8');pack.pushSplat(pos,scale,rotation,.52+.36*rand(),col);
  }
  const clock=dyno.dynoFloat(0),lift=dyno.dynoFloat(0),outside=dyno.dynoFloat(0),weather=dyno.dynoFloat(0);
  const modifier=dyno.dynoBlock({gsplat:dyno.Gsplat},{gsplat:dyno.Gsplat},({gsplat})=>{
    const op=dyno.dyno({inTypes:{g:dyno.Gsplat,t:'float',l:'float',o:'float',w:'float'},outTypes:{r:dyno.Gsplat},
      inputs:{g:gsplat,t:clock,l:lift,o:outside,w:weather},statements:({inputs:i,outputs:o})=>[`{
        Gsplat s=${i.g}; vec3 p=s.center; float t=${i.t};
        float f=fract(p.y-t*(.032+.021*p.z));
        vec3 snow=vec3((p.x-.5)*8.+.24*sin(6.*p.y+t*.4),f*6.-.2,-3.61-p.z*4.);
        float a=6.283*p.x+t*(.48+.12*p.z)+floor(p.z*3.)*2.094;
        float r=.42+1.05*p.y+.085*sin(a*3.);
        vec3 curl=vec3(r*cos(a),.43+.89*p.z+.20*sin(a*1.5+t*.1),-.42+.72*r*sin(a));
        vec3 field=vec3((p.x-.5)*12.,f*9.-2.,-6.2+(p.z-.5)*6.+.23*sin(6.*p.y+t*.4));
        s.center=mix(mix(snow,curl,${i.l}),field,${i.o});
        s.rgba.rgb=mix(s.rgba.rgb,vec3(1.,.61,.22),${i.l}*(1.-${i.o}));
        s.rgba.a*=smoothstep(0.,.10,f)*(1.-smoothstep(.90,1.,f))*(.54+.32*${i.w});
        s.scales*=.92+.36*${i.l}+.25*${i.w}; ${o.r}=s;
      }`]});return {gsplat:op.outputs.r};
  });
  const mesh=await fx.addPackedSplats(pack,modifier);mesh.name='Escapement filings and snow beyond the dial';
  return {update(dt:number,gravity:boolean,exterior:boolean,snow:boolean,wire:boolean) {
    mesh.visible=!wire;if(wire)return;
    clock.value+=dt;lift.value=MathUtils.damp(lift.value,gravity?1:0,3,dt);
    outside.value=Number(exterior);weather.value=MathUtils.damp(weather.value,snow?1:0,2,dt);
    mesh.updateVersion();
  }};
}
