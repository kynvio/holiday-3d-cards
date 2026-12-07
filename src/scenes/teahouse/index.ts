import * as T from 'three';
import { SplatMesh } from '@sparkjsdev/spark';
import type { CameraShot, DirectorScript, Point3, SceneDefinition } from '../../engine/types';
import { scenes } from '../../config/scenes.config';
import { createDeckReflection } from '../../engine/deck-reflection';
import { disposeGeometryTree } from '../../engine/geometry';
import { createMiniature } from './miniatures';
import { attachFuroshiki } from './wrapping';
import { createInterior } from './interior';
import { createExterior } from './exterior';
import { createHearth } from './hearth';
import { createTeaAtmosphere } from './atmosphere';

const overview:CameraShot={position:[.07,1.86,4.61],target:[0,1.09,-2.5]};
const gifts:CameraShot={position:[.32,1.70,4.15],target:[.25,.30,.39]};
const card:CameraShot={position:[2.92,1.38,-.94],target:[3.68,.69,-2.62]};
const exterior:CameraShot={position:[19,8,-34],target:[5,-2,3]};
const portrait:DirectorScript=[
  {at:0,action:'camera',shot:{position:[.54,1.26,2.55],target:[0,.55,-.6]},duration:2.8},
  {at:2.9,action:'camera',shot:{position:[-.98,.87,2.80],target:[-1.23,.34,1.61]},duration:1.4},
  {at:3.8,action:'open'},{at:5.6,action:'open'},{at:6.6,action:'gravity'},
  {at:7.3,action:'overview',duration:2},{at:9.7,action:'voyage',duration:4.7},
  {at:14.5,action:'camera',shot:{position:[14,7,-30],target:[-.9,-.25,-.4]},duration:4.2},
  {at:16.4,action:'fireworks'},{at:19,action:'wireframe'}
];
const wide:DirectorScript=[
  {at:0,action:'camera',shot:{position:[-.48,1.56,3.44],target:[.15,.91,-1.1]},duration:3.3},
  {at:3.4,action:'gifts',duration:1.3},{at:4.1,action:'open'},{at:5.4,action:'open'},
  {at:6.7,action:'open'},{at:7.5,action:'gravity'},{at:8.1,action:'overview',duration:2.1},
  {at:10.8,action:'voyage',duration:5},{at:15.9,action:'camera',shot:{position:[13,7.4,-33],target:[-2,-.8,-.6]},duration:4.7},
  {at:17.8,action:'fireworks'},{at:21,action:'wireframe'}
];
const slots:Point3[]=[[-1.23,.045,1.61],[-1.94,.045,.38],[.45,.045,1.43],[-.45,.045,1.18],[1.38,.045,1.66],[2.13,.045,1]];
const definition:SceneDefinition={
  id:'teahouse',eyeHeight:1.66,crouchHeight:.78,spawn:overview,presets:{overview,gifts,card,exterior},directorCues:{portrait,wide},
  collisionBounds:{x:[-5.19,5.19],z:[-4.86,4.65]},
  collisionBoxes:[[-1.13,1.13,-1.72,.53],[-5.48,-2.64,-4.97,-2.62],[2.48,5.19,-4.84,-1.82],[-4.95,-2.52,3.85,4.88],[2.85,5.13,3.7,4.86]],
  giftSlots:scenes.teahouse.gifts.map((gift,i)=>({id:gift.id,position:slots[i],rotation:[.16,-.32,.26,-.12,-.23,.25][i]})),
  createMiniature,
  async build(ctx){
    const root=new T.Group(),cabin=new T.Group();
    root.name='Alpine Lantern Tea House';cabin.name='cedar tea room';
    ctx.world.environmentIntensity=.12;
    ctx.lights.hemi.intensity=.16;ctx.lights.hemi.color.set('#b4cfdf');ctx.lights.hemi.groundColor.set('#b28a64');
    ctx.lights.sun.position.set(-7,11,-12);ctx.lights.sun.color.set('#c0d7eb');ctx.lights.sun.intensity=1.28;
    ctx.bloom.strength=.18;ctx.bloom.threshold=1.08;
    const inside=createInterior(ctx),outside=createExterior(ctx),hearth=createHearth(ctx);
    const atmosphere=await createTeaAtmosphere(ctx);
    const bounce=new T.PointLight('#ffcc98',14,10,2);bounce.position.set(-.68,2.52,1.65);
    for(const name of ['ambient-teahouse','weather-teahouse']){
      const snow=ctx.world.getObjectByName(name);if(snow)snow.position.z=-16;
    }
    const snow=ctx.world.getObjectByName('ambient-teahouse');
    let snowWeight=1;
    const reflection=createDeckReflection(9.9,1.55);reflection.position.set(0,.018,-5.76);
    // Only surfaces that contribute a legible silhouette at 256 x 144 enter the wet cedar varnish.
    reflection.camera.layers.set(1);
    inside.group.traverse(o=>{if(o instanceof T.Mesh && (o.material instanceof T.MeshStandardMaterial) && o.material.emissive.getHex()>0)o.layers.enable(1);});
    outside.group.traverse(o=>{if(o instanceof T.Mesh && /sky|mountain|pine|lantern|月夜星河|月光雪岭|雪见灯笼/i.test(o.name+' '+o.parent?.name))o.layers.enable(1);});
    ctx.lights.hemi.layers.enable(1);ctx.lights.sun.layers.enable(1);
    const opening=new T.Mesh(new T.PlaneGeometry(4.95,3.7),new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}));
    opening.position.set(0,1.91,-5.18);opening.name='open doorway voyage target';opening.userData.wireframeMode='skip';
    cabin.add(inside.group,hearth.root,opening,bounce,reflection);root.add(cabin,outside.group);
    const releaseWrapping=attachFuroshiki(cabin);
    const path:Point3[]=[overview.position,[.29,1.68,1],[.40,1.75,-3.86],[.78,1.83,-6.66],[2.25,2.36,-11.7],[8.30,5.39,-21.4],exterior.position];
    const exit=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    const orbit=new T.CatmullRomCurve3(Array.from({length:9},(_,i)=>new T.Vector3(34*Math.sin(i*Math.PI*2/9),8.4,34*Math.cos(i*Math.PI*2/9))),true);
    const exteriorDetails:T.Object3D[]=[],interiorDetails:T.Object3D[]=[];
    outside.group.traverse(o=>{if(o.userData.exteriorDetail)exteriorDetails.push(o);});
    inside.group.traverse(o=>{if(o.userData.interiorDetail)interiorDetails.push(o);});
    const onRender=ctx.world.onBeforeRender;
    let giftGroup:T.Object3D|undefined,wire=false;
    ctx.world.onBeforeRender=function(...args){
      onRender.call(this,...args);
      const camera=args[2];if(!camera.layers.isEnabled(2))return;
      const p=camera.position;
      if(camera instanceof T.PerspectiveCamera && camera.aspect>1.3){
        // The short working distance at the entrance calls for a wider reverse-angle lens.
        const rear=T.MathUtils.smoothstep(camera.matrixWorld.elements[10]*-1,.65,.98)
          * (1-T.MathUtils.smoothstep(Math.abs(p.x),.8,2.4)) * T.MathUtils.smoothstep(p.z,.45,1.55)
          * (1-T.MathUtils.smoothstep(p.z,2.85,4.));
        const fov=60+18*rear;
        if(Math.abs(fov-camera.fov)>.02){camera.fov=fov;camera.updateProjectionMatrix();}
      }
      if(camera instanceof T.PerspectiveCamera && camera.aspect<.86){
        const standing=(1-T.MathUtils.smoothstep(Math.abs(p.x),.5,1.5))*T.MathUtils.smoothstep(p.z,3.55,4.4)
          *(1-T.MathUtils.smoothstep(Math.abs(p.y-1.86),.22,.60));
        const base=Math.min(105,T.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI/7)/camera.aspect)));
        const full=T.MathUtils.radToDeg(2*Math.atan(.73/camera.aspect));
        const fov=T.MathUtils.lerp(base,full,standing);
        if(Math.abs(fov-camera.fov)>.02){camera.fov=fov;camera.updateProjectionMatrix();}
      }
      const far=Math.abs(p.x)>8||p.z < -12.1 ||p.z>8||p.y>6.1;
      for(const detail of interiorDetails)detail.visible=!far&&!(wire&&detail.userData.wireframeMode==='skip');
      for(const detail of exteriorDetails)detail.visible=far&&!(wire&&detail.userData.wireframeMode==='skip');
      giftGroup??=cabin.getObjectByName('gift-workshop');
      if(giftGroup)giftGroup.visible=!far;
      reflection.visible=!wire&&!far;
    };
    return {
      root,cabinGroup:cabin,exteriorGroup:outside.group,windowTarget:opening,interactables:[...inside.hits,...hearth.hits],
      update(dt,t,state){
        if(snow instanceof SplatMesh){
          snowWeight=T.MathUtils.damp(snowWeight,state.gravity?.075:.61,6,dt);snow.opacity=snowWeight;
        }
        inside.update(dt,t,state);outside.update(dt,t,state);const heat=hearth.update(dt,t);
        atmosphere.update(dt,t,heat,state.wireframe);
      },
      setMood(value){atmosphere.setMood(value);},setMeteorShower(value){atmosphere.setMeteor(value);},
      setLampTone(value){inside.setLampTone(value);outside.setLampTone(value);},
      setGravityMode(value){atmosphere.setGravity(value);},setWireframeMode(value){wire=value;},
      setNewYearMode(value){inside.setNewYearMode(value);outside.setNewYearMode(value);},
      updatePostcardTexture:inside.updatePostcardTexture,
      getVoyageCurves:()=>({exit,orbit}),
      dispose(){
        ctx.world.onBeforeRender=onRender;releaseWrapping();reflection.dispose();inside.dispose();inside.group.removeFromParent();outside.dispose();
        disposeGeometryTree(root);root.clear();
      }
    };
  }
};
export default definition;
