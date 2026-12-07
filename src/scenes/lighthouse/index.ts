import * as T from 'three';
import { disposeGeometryTree, lathe, pbr, Workshop } from '../../engine/geometry';
import type { InteractableHit, LampTone, SceneBuildContext, SceneDefinition } from '../../engine/types';
import { slots, contactShadows } from '../studio';
import { createMiniature, fitChartParcels } from './miniatures';
import { buildFir } from './observatory-fir';
import { buildIsland } from './floating-island';
import { buildTowerInterior } from './tower-interior';
import { card, directorCues, exterior, gifts, overview, voyageCurves } from './cues';

// One optically clear click surface for both scales of the tower. The host tests
// the same target in either direction. The real curved pane determines each hit.
function passageGlass(interior:T.Object3D, exterior:T.Object3D, island:T.Group) {
  const target=new T.Object3D(),contacts:T.Intersection[]=[];
  target.name='Astronomical window / lantern glazing';
  target.raycast=(caster,intersections)=>{
    contacts.length=0;
    caster.intersectObject(island.visible?exterior:interior,true,contacts);
    for(const hit of contacts){hit.object=target;intersections.push(hit);}
  };
  return target;
}

function signalKey(ctx:SceneBuildContext) {
  const kit=new Workshop(),brass=pbr('#b4834d',.32,.68),iron=pbr('#303634',.54,.65);
  kit.part('Turned brass signal switch',lathe([[.079,0],[.083,.017],[.068,.025],[.060,.052],[.048,.059]],18),brass,[0,0,0]);
  kit.rod('Insulated key',iron,[-.043,.055,0],[.05,.101,0],.012,9);
  kit.drum('Signal button',brass,[.056,.11,0],.025,.016,.021);
  const object=kit.build('New Year signal key');object.position.set(2.53,.941,.70);
  const hit:InteractableHit={id:'signal-key',object,labelKey:'hit.fireworks',onInteract(){
    ctx.audio.play('tick');ctx.toggleFireworks();
  }};
  return {object,hit};
}

const definition:SceneDefinition={
  id:'lighthouse',eyeHeight:1.66,crouchHeight:.76,spawn:overview,
  presets:{overview,gifts,card,exterior},directorCues,
  collisionBounds:{x:[-3.86,3.86],z:[-3.86,3.86]},collisionRadius:3.90,
  collisionBoxes:[[-3.9,-2.43,-.75,1.39],[-3.39,-1.92,-2.08,-.59],[2.35,3.34,-1.29,.90],
    [-.48,.62,-2.49,-1.79],[-1.40,-.36,3.05,3.95],[1.79,2.87,2.28,3.35]],
  giftSlots:slots('lighthouse',[[-.63,-.36],[.11,-.29],[1.11,-.33],[-1.38,-1.05],[-.27,-1.18],[.89,-1.17]]),
  createMiniature,
  async build(ctx){
    ctx.world.environmentIntensity=.12;
    ctx.lights.hemi.color.set('#2a586b');ctx.lights.hemi.groundColor.set('#332116');ctx.lights.hemi.intensity=.16;
    ctx.lights.sun.position.set(-5.5,9.5,6.3);ctx.lights.sun.color.set('#b3d4dc');ctx.lights.sun.intensity=.35;
    ctx.renderer.toneMappingExposure=1.02;ctx.bloom.strength=.21;ctx.bloom.radius=.38;ctx.bloom.threshold=1.07;
    const room=buildTowerInterior(ctx),island=buildIsland(ctx),root=new T.Group(),cabin=room.group;
    const fir=buildFir(ctx,cabin),key=signalKey(ctx);cabin.add(key.object);
    // The host tints PBR emitters. Apply the same transition to the spectral
    // lines of the Fresnel glass and the diffraction around the tree bulbs.
    const opticalGains:Record<LampTone,T.Color>={
      amber:new T.Color(1,1,1),champagne:new T.Color(.94,1.22,1.88),glacial:new T.Color(.38,1.15,5.5)
    };
    const gain=opticalGains.amber.clone();
    let targetGain=opticalGains.amber,fade=0;
    contactShadows(cabin,[[.06,-2.05,1.48,1.27]]);
    const parcels=fitChartParcels(cabin);
    const windowTarget=passageGlass(room.windowGlass,island.lanternGlass,island.group);
    root.name='Holiday Lighthouse';root.add(island.sky,island.ring,cabin,island.group,windowTarget);
    island.group.visible=false;
    // The camera rig sets its destination flag at departure. Use the physical sill
    // for this cut so both outward and return journeys retain the room up to the pane.
    const originalBefore=ctx.world.onBeforeRender;
    const roomDust=ctx.world.getObjectByName('ambient-lighthouse');
    ctx.world.onBeforeRender=function(...args){
      originalBefore.apply(this,args);
      const camera=args[2];
      if(!camera.layers.isEnabled(2))return; // Reflection has its own virtual camera.
      const outside=Math.hypot(camera.position.x,camera.position.z)>4.28;
      cabin.visible=!outside;island.group.visible=outside;
      ctx.lights.sun.intensity=outside?2.1:.35;
      if(roomDust)roomDust.visible=!outside;
      if(camera instanceof T.PerspectiveCamera){
        // A shorter interior lens gets both the upper crown and the foreground compass
        // into a wide frame. Keep the host's wider mobile gate and its print framing.
        const distance=Math.hypot(camera.position.x,camera.position.z);
        const zoom=camera.aspect>1.3 ? .82+.18*T.MathUtils.smoothstep(distance,4.2,8.5) : 1;
        if(Math.abs(camera.zoom-zoom)>.0001){camera.zoom=zoom;camera.updateProjectionMatrix();}
      }
    };
    return {
      root,cabinGroup:cabin,exteriorGroup:island.group,windowTarget,
      interactables:[...room.interactables,...fir.interactables,key.hit],
      update(dt,time,state){
        if(fade>0){
          fade-=dt;
          gain.lerp(targetGain,fade<=0?1:1-Math.exp(-dt*6));
          room.setOpticalTint(gain);fir.setOpticalTint(gain);
        }
        if(cabin.visible){room.update(dt,time);fir.update(dt,time,state.gravity);parcels.update(dt,time,state.gravity);}
        island.update(dt,time,state.gravity);
      },
      setGravityMode(){/* Gift, bell and orbit integration reads the frame's shared gravity flag. */},
      setWireframeMode(){/* The host traverses the animated source meshes and restores each material. */},
      setMood:fir.setMood,
      setLampTone(tone){
        if(targetGain!==opticalGains[tone]){targetGain=opticalGains[tone];fade=1;}
        island.setLampTone(tone);
      },
      setNewYearMode(enabled){room.setNewYearMode(enabled);island.setNewYear(enabled);key.object.visible=enabled;},
      updatePostcardTexture:room.updatePostcardTexture,
      dynamicCollisionBoxes:room.dynamicCollisionBoxes,
      getVoyageCurves:voyageCurves,
      dispose(){
        ctx.world.onBeforeRender=originalBefore;
        parcels.dispose();room.dispose();island.dispose();root.removeFromParent();disposeGeometryTree(root);root.clear();
      }
    };
  }
};
export default definition;
