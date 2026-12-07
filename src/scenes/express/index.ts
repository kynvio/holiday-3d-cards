import * as T from 'three';
import { SplatMesh } from '@sparkjsdev/spark';
import './express.css';
import { t } from '../../config/i18n';
import { disposeGeometryTree } from '../../engine/geometry';
import type { Locale, Point3, SceneDefinition } from '../../engine/types';
import { slots } from '../studio';
import { buildCarriage } from './carriage';
import { approach, directorCues, inspectionDesk, locomotive, parcels, saloon } from './cues';
import { buildTrain } from './exterior-train';
import { createMiniature } from './miniatures';
import { tailorParcels } from './parcels';
import { buildPlatforms } from './platforms';
import { buildRefreshments } from './props';
import { buildLandscape } from './scrolling-world';

const layout=slots('express',[[-.49,-.72],[.48,-1.37],[-.69,-2.14],[.17,-2.32],[-.52,-3.18],[.69,-3.55]]);
function curve(points:Point3[]){
  return new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal');
}
function paneTargets() {
  const group=new T.Group(),m=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
  const geometry=new T.PlaneGeometry(2.10,1.34);
  for(const side of [-1,1])for(let i=-2;i<=2;i++){
    const plane=new T.Mesh(geometry,m);plane.position.set(side*1.68,1.60,i*2.56);plane.rotation.y=side*Math.PI/2;group.add(plane);
  }
  group.updateMatrixWorld(true);
  return group;
}
const definition:SceneDefinition={
  id:'express',eyeHeight:1.66,crouchHeight:.78,spawn:saloon,
  presets:{overview:saloon,gifts:parcels,card:inspectionDesk,get exterior(){
    const viewport=document.querySelector('.holiday-viewport')?.getBoundingClientRect();
    return viewport && viewport.width<viewport.height ? approach:locomotive;
  }},
  directorCues,createMiniature,giftSlots:layout,
  collisionBounds:{x:[-1.45,1.45],z:[-5.99,5.77]},
  collisionBoxes:[[-1.68,-.77,-3.00,4.13],[.77,1.68,-3.00,4.13],[-1.55,-.43,-5.02,-4.19],[.51,1.51,-4.66,-4.00],[-.58,.58,-6.2,-5.03],[-1.56,-.61,5.3,6.1],[.63,1.57,5.3,6.1]],
  async build(ctx){
    const {world,lights,bloom,renderer}=ctx;
    world.environmentIntensity=.12;
    lights.hemi.color.set('#586B83');lights.hemi.groundColor.set('#2e1c13');lights.hemi.intensity=.16;
    lights.sun.color.set('#c6dbf2');lights.sun.position.set(8,13,-6);lights.sun.intensity=1.04;
    renderer.toneMappingExposure=1.02;bloom.strength=.14;bloom.radius=.40;bloom.threshold=1.15;
    const landscape=buildLandscape(ctx),carriage=buildCarriage(ctx),train=await buildTrain(ctx);
    const platforms=buildPlatforms(ctx,train.whistle),refreshments=buildRefreshments(ctx);
    const root=new T.Group(),cabin=new T.Group();
    root.name=t(ctx.locale,'express.title');cabin.name='express passenger interior';
    cabin.add(carriage.group,platforms.group,refreshments.group);
    for(const [x,y,z,power] of [[-.5,1.66,-4.3,2.55],[.49,1.9,5.37,2.0]]){
      const light=new T.PointLight('#ffcf98',power,3.8,2);light.position.set(x,y,z);cabin.add(light);
    }
    root.add(cabin,train.group,landscape.group);train.group.visible=false;
    const windows=paneTargets(),target=new T.Object3D(),rayHits:T.Intersection[]=[];
    target.name='passenger and exterior glazing';
    target.raycast=(caster,hits)=>{
      rayHits.length=0;
      caster.intersectObject(train.group.visible?train.windowTarget:windows,true,rayHits);
      for(const hit of rayHits){hit.object=target;hits.push(hit);}
    };
    root.add(target);
    const exit=curve([saloon.position,[.11,1.57,1.3],[.78,1.6,.19],[1.7,1.65,.04],[3.65,1.75,-1.46],[7.2,1.86,-8.42],[10.55,2.17,-20.2],locomotive.position]);
    const orbit=curve([locomotive.position,[14.1,3.31,-23.4],[14.9,5.08,-15.84],[17.75,3.21,-21.3]]);
    const previous=world.onBeforeRender;
    const stage=renderer.domElement.closest('.holiday-stage');
    const dust=world.getObjectByName('ambient-express');
    let gravity=false;
    function dustDensity(){
      if(dust instanceof SplatMesh)dust.opacity=train.group.visible?.12:gravity?.29:.67;
    }
    dustDensity();
    // The rig marks a voyage as exterior at launch. Swap the shell exactly as the lens clears the glass.
    world.onBeforeRender=function(...args){
      previous.apply(this,args);
      const camera=args[2];
      if(!camera.layers.isEnabled(2))return;
      const out=Math.abs(camera.position.x)>1.71||Math.abs(camera.position.z)>6.55||camera.position.y>3.13;
      if(train.group.visible!==out){
        train.group.visible=out;cabin.visible=!out;
        stage?.classList.toggle('express-exterior',out);dustDensity();
        lights.sun.intensity=out?2.25:1.04;
        renderer.shadowMap.needsUpdate=true;
      }
    };
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let dressed=false,railBeat=0,newYear=false,locale:Locale=ctx.locale,postcard=ctx.postcard;
    function redraw(){platforms.redraw(postcard,locale,newYear);train.setLocale(locale);}
    return {
      root,cabinGroup:cabin,exteriorGroup:train.group,windowTarget:target,
      interactables:[...carriage.hits,...platforms.hits,...refreshments.hits],
      update(dt,time,state){
        if(!dressed)dressed=tailorParcels(cabin);
        carriage.update(dt,time,state);landscape.update(dt,time,state);train.update(dt,time,state);
        if(!cabin.visible)return;
        platforms.update(dt);refreshments.update(dt,time,state);
        railBeat+=dt;
        if(railBeat>=2.16){railBeat%=2.16;ctx.audio.play('rail');}
        if(!reduced.matches){
          const joint=Math.sin(railBeat*67)*Math.exp(-railBeat*16);
          cabin.position.y=joint*.0021;cabin.rotation.z=.00035*Math.sin(time*2.4)+joint*.00024;
        }
      },
      setGravityMode(enabled){gravity=enabled;dustDensity();},setWireframeMode(){},
      setMood(mood){landscape.setMood(mood);},
      setLampTone(tone){carriage.setLampTone(tone);train.setLampTone(tone);},
      setNewYearMode(enabled){newYear=enabled;redraw();},
      updatePostcardTexture(payload,lang){postcard=payload;locale=lang;redraw();},
      getVoyageCurves:()=>({exit,orbit}),
      dispose(){
        world.onBeforeRender=previous;stage?.classList.remove('express-exterior');
        train.dispose();landscape.dispose();carriage.dispose();platforms.dispose();refreshments.dispose();
        disposeGeometryTree(windows);disposeGeometryTree(platforms.group);disposeGeometryTree(refreshments.group);
        root.removeFromParent();root.clear();
      }
    };
  }
};
export default definition;
