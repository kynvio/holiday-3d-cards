import * as THREE from 'three';
import { PackedSplats, SparkRenderer, SplatMesh, dyno, type GsplatModifier } from '@sparkjsdev/spark';
import type { MoodPreset, SceneId } from './types';
import { fireworkMotion, fireworkSeed, fireworkSplatCount } from './fireworks';

const burstMotion=`
  vec3 dir=normalize(s.center+vec3(.0001));
  float speed=1.0+1.4*fract(float(s.index)*.61803);
  float travel=1.15*(1.0-exp(-speed*age));
  s.center+=origin+dir*travel;
  s.center.xz+=.12*age*vec2(sin(age*3.0+dir.y*5.0),cos(age*3.0+dir.x*4.0));
  s.center.y+=age*(1.25-age*1.5);
  s.center.y=max(.025,s.center.y);
  s.rgba.a*=1.0-smoothstep(.35,1.35,age);
  s.scales*=1.0-.62*smoothstep(.1,1.35,age);`;

function atmosphereMotion(sceneId: SceneId) {
  const paths:Partial<Record<SceneId,string>> = {
    snowglobe:`s.center.y=mod(p.y-age*.23,7.0)-.1; s.center.x+=.24*sin(age*.42+p.z);`,
    express:`s.center.z=mod(p.z+age*1.4,20.0)-12.0; s.center.y=mod(p.y+age*.22,6.0)+.15;
      s.center.x=sign(p.x)*(2.1+abs(p.x)*.7)+.28*sin(age+p.z);`,
    lighthouse:`float a=age*.05; s.center.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
      s.center.y=mod(p.y+age*.08,8.0)+.15;`
  };
  return `vec3 p=s.center; `+(paths[sceneId]??paths.snowglobe)+`
    float angle=p.z*2.4+age*(.7+.15*p.y);
    float r=.4+mod(abs(p.x)*.8+abs(p.z)*.12,3.0);
    vec3 swirl=vec3(r*cos(angle),.1+mod(abs(p.y)+age*.43,3.2),r*sin(angle)-.5);
    // An independent accumulated weather clock keeps flakes continuous on a preset change.
    vec3 snow=vec3(p.x+.44*sin(p.z+age*.65),mod(p.y-age*.75,8.)-.1,p.z+.35*cos(p.x+age*.7));
    s.center=mix(s.center,snow,origin.x);
    s.center=mix(s.center,swirl,force);
    if(origin.y>.001 && s.index%5==0){
      s.rgba.rgb=mix(s.rgba.rgb,vec3(.98,.78,.45),origin.y);
      s.scales*=1.+.45*origin.y;
    }
    s.scales*=1.+.48*origin.x;
    s.rgba.a*=mix(.46,.87,force)*(.76+.24*sin(p.z*4.5+age));
    if(force<.015 && abs(p.x)<2.6 && abs(p.z)<4.2) s.rgba.a*=.12;
    s.scales*=1.0+.24*force;`;
}

type Seed = (index:number, center:THREE.Vector3, scale:THREE.Vector3, color:THREE.Color)=>number;
function particles(name:string,count:number,seed:Seed,motion:string) {
  const age=dyno.dynoFloat(0),force=dyno.dynoFloat(0),wire=dyno.dynoFloat(0);
  const origin=dyno.dynoVec3(new THREE.Vector3());
  const modifier=dyno.dynoBlock({gsplat:dyno.Gsplat},{gsplat:dyno.Gsplat},({gsplat})=>{
    const op=dyno.dyno({
      inTypes:{g:dyno.Gsplat,t:'float',f:'float',w:'float',o:'vec3'},
      outTypes:{result:dyno.Gsplat},inputs:{g:gsplat,t:age,f:force,w:wire,o:origin},
      statements:({inputs,outputs})=>[`{
        Gsplat s=${inputs.g}; float age=${inputs.t}; float force=${inputs.f}; vec3 origin=${inputs.o};
        ${motion}
        s.rgba.rgb=mix(s.rgba.rgb,vec3(.97,.81,.59),${inputs.w});
        s.rgba.a*=1.0-.72*${inputs.w};
        ${outputs.result}=s;
      }`]
    });
    return {gsplat:op.outputs.result};
  });
  const pack=new PackedSplats({maxSplats:count});
  const p=new THREE.Vector3(),scale=new THREE.Vector3(),q=new THREE.Quaternion(),c=new THREE.Color();
  for(let i=0;i<count;i++){
    const alpha=seed(i,p,scale,c);
    pack.pushSplat(p,scale,q,alpha,c);
  }
  const mesh=new SplatMesh({packedSplats:pack,worldModifier:modifier,raycastable:false,editable:false});
  mesh.name=name; mesh.userData.wireSkip=true;
  return {mesh,age,force,wire,origin,count};
}

export async function createSplatFX(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.Camera,theme:SceneId,mobile:boolean) {
  // 2.4 derives encodeLinear from the active render target; the composer uses a linear half-float target.
  const spark=new SparkRenderer({renderer,enableLod:true,lodSplatCount:mobile?70_000:140_000,
    lodRenderScale:mobile?2.1:1.5,lodInflate:true,sortRadial:false,maxStdDev:mobile?2.15:2.4,minSortIntervalMs:mobile?48:36});
  spark.renderOrder=4; spark.userData.wireSkip=true;
  // Reflection's virtual camera stays on layer zero. Sort exactly once from the main camera.
  spark.layers.set(2); camera.layers.enable(2);
  const root=new THREE.Group(); root.name='gaussian-particle-systems';root.add(spark);scene.add(root);
  const ambientSeed:Seed=(i,p,scale,c)=>{
    p.set(THREE.MathUtils.randFloatSpread(20),Math.random()*8,THREE.MathUtils.randFloatSpread(20));
    scale.setScalar(.004+Math.random()*.009);
    c.setHex(i%9===0?0xf6cc8c:0xc9e3eb,THREE.LinearSRGBColorSpace);return .25+Math.random()*.52;
  };
  const weatherMotion=atmosphereMotion(theme);
  const ambient=particles('ambient-'+theme,9000,ambientSeed,weatherMotion);
  const weather=particles('weather-'+theme,3000,ambientSeed,weatherMotion);
  const foil=[0xdfcb8c,0xcd915d,0x91c4b1,0xefdcc8,0xbb6d55,0xa6c6db];
  const bursts=Array.from({length:6},(_,slot)=>particles('gift-burst-'+slot,7000,(i,p,sc,c)=>{
    p.set(Math.random()-.5,Math.random()-.5,Math.random()-.5);
    p.setComponent(i%3,i%2===0?-.5:.5);p.multiplyScalar(.42);
    sc.setScalar(.003+Math.random()*.011);
    const ribbon=Math.abs(p.x)<.035 || Math.abs(p.z)<.035;
    c.setHex(ribbon?0xf1c98c:foil[(slot+(i%6===0?1:0))%foil.length],THREE.LinearSRGBColorSpace);
    return .35+Math.random()*.5;
  },burstMotion));
  const fire=particles('new-year-willow',fireworkSplatCount,fireworkSeed,fireworkMotion);
  const glitter=particles('candy-stardust',640,(_i,p,sc,c)=>{
    p.randomDirection().multiplyScalar(.25+Math.random()*.65);
    sc.setScalar(.006+Math.random()*.009);c.setHex(Math.random()<.8?0xffcf78:0xffedd0,THREE.LinearSRGBColorSpace);
    return .65;
  },`vec3 velocity=s.center;
    s.center=origin+velocity*(1.-exp(-age*2.8))*.58;
    s.center.y+=age*(.75-.69*age);
    s.rgba.a*=1.-smoothstep(.22,.95,age);s.scales*=1.-.6*smoothstep(.1,.95,age);`);
  const meteors=particles('meteor-shower',40*28,(i,p,sc,c)=>{
    // Adjacent samples belong to one meteor and trace its tapered, soft tail.
    const trail=Math.floor(i/28),tail=(i%28)/27;
    const bearing=trail*2.399963,radius=15+trail%7;
    p.set(Math.sin(bearing)*radius,3+(trail*1.81)%6,Math.cos(bearing)*radius);
    sc.setScalar((.008+.018*(1-tail))*(1+.27*(trail%3)));
    c.setHex(trail%4===0?0xe5f2f0:0xffda95,THREE.LinearSRGBColorSpace);
    return .8*(1-tail*.94);
  },`float k=float(s.index/28),tail=float(s.index%28)/27.;
    float cycle=fract(age*(.082+.009*mod(k,5.))+fract(k*.61803));
    float t=cycle*6.-tail*.27;
    vec2 lateral=normalize(vec2(s.center.z,-s.center.x)+vec2(.001));
    s.center.xz+=lateral*t*4.;s.center.y-=t*2.0;
    s.rgba.a*=smoothstep(0.,.18,t)*(1.-smoothstep(.70,1.12,t));`);
  const all=[ambient,weather,...bursts,fire,glitter,meteors];root.add(...all.map(v=>v.mesh));
  const flashLight=new THREE.PointLight(0xffbc78,0,4,2);root.add(flashLight);
  const sceneLayers=new Set<SplatMesh>();
  let closed=false;
  const dispose=()=>{
    if(closed)return;
    closed=true;
    root.removeFromParent();spark.dispose(); for(const effect of all)effect.mesh.dispose();
    for(const mesh of sceneLayers){mesh.removeFromParent();mesh.dispose();}
    sceneLayers.clear();root.clear();flashLight.dispose();
  };
  try {
    await Promise.all(all.map(p=>p.mesh.initialized));
    // Real GPU generation and depth sort with every modifier visible; warm before the first interactive frame.
    scene.updateMatrixWorld(true);camera.updateMatrixWorld();
    await spark.update({scene,camera});
    for(const layer of all)if(layer.mesh.generatorError)throw layer.mesh.generatorError;
  } catch(error){dispose();throw error;}
  for(const effect of [weather,...bursts,fire,glitter,meteors])effect.mesh.visible=false;
  let gravity=false,gravityMix=0,fireworks=false,fireTime=-1,flashTime=1,flashPeak=0,sequence=0;
  let mood:MoodPreset='quiet',snow=0,celebration=0,weatherTime=0,meteorTime=0;
  let fireSound:((sound:'launch'|'firework')=>void)|undefined;
  let warmup=Promise.resolve();
  /** Call in build(ctx). The host owns the supplied pack and releases it on unmount. */
  async function addPackedSplats(packedSplats:PackedSplats,worldModifier?:GsplatModifier):Promise<SplatMesh>{
    if(closed){packedSplats.dispose();throw new Error('Cannot register splats on a disposed scene');}
    const mesh=new SplatMesh({packedSplats,worldModifier,raycastable:false,editable:false});
    sceneLayers.add(mesh);
    try {
      await mesh.initialized;
      // Scene authors can register multiple effects with Promise.all. Serialize GPU generation.
      const compile=warmup.then(async()=>{
        if(closed)throw new Error('Scene disposed during splat initialization');
        root.add(mesh);scene.updateMatrixWorld(true);camera.updateMatrixWorld();
        await spark.update({scene,camera});
        if(mesh.generatorError)throw mesh.generatorError;
        if(closed)throw new Error('Scene disposed during splat compilation');
      });
      // The caller receives compile's error. Later registrations still get a turn.
      warmup=compile.then(()=>undefined,()=>undefined);
      await compile;
      return mesh;
    } catch(error){
      if(sceneLayers.delete(mesh)){mesh.removeFromParent();mesh.dispose();}
      throw error;
    }
  }
  function flash(point:THREE.Vector3,color:THREE.ColorRepresentation=0xffbc78,intensity=12){
    flashLight.position.copy(point);flashLight.color.set(color);
    flashTime=0;flashPeak=Math.max(0,intensity);flashLight.intensity=flashPeak;
  }
  return {
    addPackedSplats,flash,
    setMood(value:MoodPreset){mood=value;},
    setMeteorShower(enabled:boolean){meteors.mesh.visible=enabled;},
    stardust(point:THREE.Vector3){
      glitter.origin.value.copy(point);glitter.age.value=0;glitter.mesh.visible=true;
      glitter.mesh.updateVersion();flash(point,0xffcc84,2);
    },
    burst(point:THREE.Vector3,slot:number) {
      const bank=bursts[slot];bank.origin.value.copy(point);bank.age.value=0;bank.mesh.visible=true;
      bank.mesh.updateVersion();flash(point);flashLight.position.y+=.25;
    },
    clearBursts(){
      for(const effect of bursts){effect.mesh.visible=false;effect.age.value=0;}
      glitter.mesh.visible=false;flashTime=1;flashLight.intensity=0;
    },
    setGravity(value:boolean){gravity=value;},
    setWireframe(value:boolean){for(const layer of all){layer.wire.value=value?1:0;layer.mesh.updateVersion();}},
    setFireworks(value:boolean){fireworks=value;fireTime=value?0:-1;fire.mesh.visible=false;},
    triggerFireworks(){fireTime=0;},
    setFireworkSound(callback:(sound:'launch'|'firework')=>void){fireSound=callback;},
    get splatCount(){return spark.activeSplats;},
    update(dt:number,_elapsed:number){
      gravityMix=THREE.MathUtils.damp(gravityMix,gravity?1:0,3,dt);
      snow=THREE.MathUtils.damp(snow,mood==='snowfall'?1:0,2,dt);
      celebration=THREE.MathUtils.damp(celebration,mood==='celebration'?1:0,2,dt);
      weatherTime+=dt*(1+snow*.8);ambient.origin.value.set(snow,celebration,0);
      // A transparent splat still submits triangles. Keep the extra weather bank out of quiet frames.
      weather.mesh.opacity=Math.max(snow,celebration*.34);weather.mesh.visible=weather.mesh.opacity>.004;
      if(weather.mesh.visible){
        weather.origin.value.copy(ambient.origin.value);weather.age.value=weatherTime;
        weather.force.value=gravityMix;weather.mesh.updateVersion();
      }
      if(meteors.mesh.visible){meteorTime+=dt;meteors.age.value=meteorTime;meteors.mesh.updateVersion();}
      if(glitter.mesh.visible){
        glitter.age.value+=dt;glitter.mesh.visible=glitter.age.value<.95;glitter.mesh.updateVersion();
      }
      ambient.age.value=weatherTime;ambient.force.value=gravityMix;ambient.mesh.updateVersion();
      flashTime+=dt;flashLight.intensity=flashTime<.35?flashPeak*(1-flashTime/.35)**2:0;
      for(const bank of bursts)if(bank.mesh.visible){
        bank.age.value+=dt;
        if(bank.age.value>=1.35)bank.mesh.visible=false;else bank.mesh.updateVersion();
      }
      if(fireTime>=0){
        if(fireTime===0){
          const a=sequence++*2.399963;fire.origin.value.set(7*Math.cos(a),8+2*Math.sin(a),-8+3*Math.sin(a));
          fire.mesh.visible=true;fireSound?.('launch');
        }
        const previous=fireTime;fireTime+=dt;
        if(previous<.56 && fireTime>=.56)fireSound?.('firework');
        fire.age.value=fireTime;fire.mesh.updateVersion();
        if(fireTime>=2.8)fire.mesh.visible=false;
        if(fireTime>=3.05)fireTime=fireworks?0:-1;
      }
    },
    dispose
  };
}
export type SplatFX = Awaited<ReturnType<typeof createSplatFX>>;
export type SceneSparkFX = Pick<SplatFX,'addPackedSplats'|'flash'>;
