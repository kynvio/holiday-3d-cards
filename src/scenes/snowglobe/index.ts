import "./director.css";

import * as T from 'three';
import { SplatMesh } from '@sparkjsdev/spark';
import { scenes } from '../../config/scenes.config';
import { floorReflection, shadeGround } from './ground-light';
import { dressParcels } from './gift-finishes';
import { disposeGeometryTree } from '../../engine/geometry';
import type { BuiltScene, SceneDefinition, Point3 } from '../../engine/types';
import { buildCabin } from './cabin';
import { buildExterior } from './exterior';
import { windingControl } from './exterior-picking';
import { buildFir } from './fir';
import { buildWritingDesk } from './writing-desk';
import { createMiniature, findMusicBoxTurntable } from './miniatures';
import { overview, hero, gifts, card, directorCues, voyageCurves } from './cues';

const placements:Point3[]=[[-1.03,0,-.23],[-.34,0,-1.57],[1.10,0,-.68],[-1.25,0,-1.34],[.35,0,-.41],[.81,0,-1.68]];
const definition:SceneDefinition={
  id:'snowglobe',eyeHeight:1.66,crouchHeight:.78,spawn:overview,presets:{overview,gifts,card,exterior:hero},directorCues,
  collisionBounds:{x:[-3.86,3.86],z:[-3.88,3.83]},collisionRadius:3.88,
  collisionBoxes:[[-3.84,-2.50,-2.0,-.18],[-2.65,-1.51,-2.29,-1.18],[1.31,2.83,-2.14,-.66],
    [2.49,3.47,-.99,1.12],[1.90,2.63,-.84,-.18],[-2.77,-1.15,2.76,3.96],[1.3,2.85,2.75,3.96]],
  giftSlots:scenes.snowglobe.gifts.map((g,i)=>({id:g.id,position:placements[i],rotation:[.17,-.20,.13,.19,-.15,.16][i]})),
  createMiniature,
  async build(ctx):Promise<BuiltScene>{
    const {world,lights,renderer,bloom}=ctx;
    world.environmentIntensity=.12;lights.hemi.color.set('#5b899e');lights.hemi.groundColor.set('#3a2415');lights.hemi.intensity=.17;
    lights.sun.color.set('#8ec2d6');lights.sun.intensity=.72;lights.sun.position.set(-5,7,-8);
    renderer.toneMappingExposure=1.06;bloom.strength=.15;bloom.radius=.34;bloom.threshold=1.16;
    const cabin=buildCabin(ctx),outside=await buildExterior(ctx),fir=buildFir(ctx,outside.lampTint),desk=buildWritingDesk(ctx);
    const root=new T.Group();root.name='Aurora Snowglobe';
    const interior=cabin.group;interior.add(fir.group,desk.group);root.add(interior,outside.group);
    shadeGround(interior);
    const reflection=floorReflection(ctx,root,cabin.reflectionSubjects);interior.add(reflection);
    let camera:T.Camera|undefined,exterior=false,newYear=false,shake=0,time=0;
    let wire=false,wireUntil=0;
    let payload=ctx.postcard,locale=ctx.locale;
    let turntable:T.Object3D|undefined,miniatureReady=false;
    const curves=voyageCurves(), canvas=renderer.domElement,stage=canvas.closest<HTMLElement>('.holiday-stage');
    let releaseParcels:(()=>void)|undefined;
    const parcelAnchors:T.Object3D[]=[];
    let lift=0;
    // The engine fades the physical lamps. Match their filaments, door glass and reflected light.
    const lampFilters={amber:new T.Color(1,1,1),champagne:new T.Color(.96,1.18,1.65),glacial:new T.Color(.42,1.36,4.35)};
    let lampTone=ctx.getLampTone(),mood=ctx.getMood(),celebration=0,snowOpacity=.46;
    const snow=world.getObjectByName('ambient-snowglobe');
    const before=world.onBeforeRender;
    const paint=()=>{
      desk.redraw(payload,locale,newYear);outside.setPlate(locale,newYear);
    };
    // CameraRig sets the destination flag at departure. Switch the exterior LOD
    // only after the actual camera has crossed the rafters (also on the return).
    world.onBeforeRender=function(...args){
      before.call(this,...args);
      const view=args[2];if(!view.layers.isEnabled(2))return;
      camera=view;
      const p=view.position;
      const beyond=p.y>4.6||Math.hypot(p.x,p.z)>5.9;
      if(view instanceof T.PerspectiveCamera&&view.aspect<1){
        const angle=T.MathUtils.radToDeg;
        const normal=Math.min(105,angle(2*Math.atan(Math.tan(Math.PI/7)/view.aspect)));
        const roomLens=angle(2*Math.atan(.83/view.aspect));
        const framing=beyond?0:T.MathUtils.smoothstep(p.z,1.55,3.1);
        const fov=T.MathUtils.lerp(normal,roomLens,framing);
        if(Math.abs(view.fov-fov)>.01){view.fov=fov;view.updateProjectionMatrix();}
      }
      if(beyond!==exterior){
        exterior=beyond;interior.visible=!beyond;
        lights.sun.intensity=beyond?1.15:.72;
        lights.hemi.intensity=beyond?.39:.17;
        outside.update(0,time,beyond,wire);
      }
    };
    const stopKey=windingControl(ctx,outside.key,outside.globe,()=>camera,()=>exterior,()=>outside.windKey());
    return {root,cabinGroup:interior,exteriorGroup:outside.group,windowTarget:outside.globe,
      interactables:[...cabin.interactables,...fir.interactables,...desk.interactables,
        {id:'winding-key',labelKey:'hit.key',object:outside.key,onInteract:()=>outside.windKey()}],
      update(dt,elapsed,current){
        time=elapsed;
        if(!miniatureReady){
          turntable=findMusicBoxTurntable(interior);releaseParcels=dressParcels(interior);
          interior.traverse(o=>{if(o.name==='wrapped gift'&&o.parent)parcelAnchors.push(o.parent);});
          miniatureReady=true;
        }
        lift=T.MathUtils.damp(lift,current.gravity?1:0,3.5,dt);
        celebration=T.MathUtils.damp(celebration,mood==='celebration'?1:0,2.8,dt);
        snowOpacity=T.MathUtils.damp(snowOpacity,mood==='snowfall'?.72:.46,2.8,dt);
        if(snow instanceof SplatMesh)snow.opacity=T.MathUtils.lerp(snowOpacity,1,lift);
        outside.lampTint.lerp(lampFilters[lampTone],1-Math.exp(-6*dt));
        for(let i=0;i<parcelAnchors.length;i++){
          const anchor=parcelAnchors[i];
          anchor.rotation.y=(definition.giftSlots[i].rotation??0)+lift*.30*Math.sin(elapsed*.85+i);
          anchor.rotation.z=lift*.06*Math.sin(elapsed*1.17+i*.74);
        }
        if(turntable&&interior.visible)turntable.rotation.y=.13*Math.sin(elapsed*.62);
        shake*=Math.exp(-1.65*dt);
        interior.rotation.z=shake*.010*Math.sin(elapsed*10);
        if(!exterior){cabin.update(dt,elapsed,current);fir.update(dt,elapsed,current,celebration);desk.update(dt);}
        reflection.visible=!exterior&&!wire;
        outside.update(dt,elapsed,exterior,wire);
        if(wireUntil&&performance.now()>wireUntil){stage?.classList.remove('snowglobe-wire-take');wireUntil=0;}

      },
      dynamicCollisionBoxes:desk.collisionBoxes,
      setMood(value){mood=value;},
      setLampTone(value){lampTone=value;},
      setMeteorShower:outside.setMeteorShower,
      setGravityMode(on){if(on){shake=1;outside.recoilKey();}},
      setWireframeMode(on){
        wire=on;outside.update(0,time,exterior,on);
        if(on&&stage?.classList.contains('director-framed')){
          stage.classList.add('snowglobe-wire-take');wireUntil=performance.now()+3050;
        }else{stage?.classList.remove('snowglobe-wire-take');wireUntil=0;}
      },
      setNewYearMode(value){newYear=value;paint();},
      updatePostcardTexture(next,lang){payload=next;locale=lang;paint();},
      getVoyageCurves:()=>curves,
      dispose(){
        world.onBeforeRender=before;stopKey();stage?.classList.remove('snowglobe-wire-take');
        releaseParcels?.();reflection.dispose();desk.dispose();fir.dispose();cabin.dispose();outside.dispose();disposeGeometryTree(root);root.clear();
      }
    };
  }
};
export default definition;
