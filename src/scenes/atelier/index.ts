import * as T from 'three';
import { SplatMesh } from '@sparkjsdev/spark';
import { t } from '../../config/i18n';
import { disposeGeometryTree } from '../../engine/geometry';
import type { InteractableHit, SceneDefinition } from '../../engine/types';
import { slots } from '../studio';
import { card, directorCues, exterior, exteriorOffset, gifts, overview, voyageCurves } from './cues';
import { escapementDust } from './escapement-dust';
import { buildExterior } from './exterior';
import { buildWindowLandscape } from './exterior-landscape';
import { exteriorControls } from './exterior-pick';
import { buildFurniture } from './furniture';
import { createMiniature } from './miniatures';
import { finishLoft } from './loft-light';
import { benchSweepings } from './loose-parts';
import { dressParcels } from './parcels';
import { buildRoom } from './room';

const definition:SceneDefinition={
  id:'atelier',eyeHeight:1.56,crouchHeight:.63,spawn:overview,presets:{overview,gifts,card,exterior},directorCues,
  collisionBounds:{x:[-3.57,3.57],z:[-3.04,4.55]},
  collisionBoxes:[[-3.79,-2.12,-2.68,.68],[1.5,2.63,-2.88,-1.56],[2.28,3.76,-1.12,.82],[-3.72,-1.65,3.96,4.85],[1.38,3.77,3.96,4.85]],
  giftSlots:slots('atelier',[[-1.10,.04],[-.74,-.95],[-.05,-.42],[.55,-1.25],[.80,.14],[1.39,-.66]]),
  createMiniature,
  async build(ctx){
    const root=new T.Group(),cabin=new T.Group();root.name='Clockwork Toy Atelier';cabin.name='Walnut loft';
    const horizon=await new T.TextureLoader().loadAsync(new URL('./black-forest.webp',import.meta.url).href);
    horizon.colorSpace=T.SRGBColorSpace;horizon.anisotropy=4;
    const room=buildRoom(),furniture=buildFurniture(ctx),tower=buildExterior(horizon),landscape=buildWindowLandscape(horizon);
    const dust=await escapementDust(ctx.sparkFX);
    const parcels=dressParcels(cabin),sweepings=benchSweepings();
    tower.root.position.x+=exteriorOffset[0];tower.root.position.y+=exteriorOffset[1];tower.root.position.z+=exteriorOffset[2];
    cabin.add(room.root,furniture.root,landscape,sweepings.root);finishLoft(cabin);root.add(cabin,tower.root);tower.root.visible=false;

    ctx.world.environmentIntensity=.12;
    ctx.lights.hemi.color.set('#adc5cd');ctx.lights.hemi.groundColor.set('#74523a');ctx.lights.hemi.intensity=.16;
    const sun=ctx.lights.sun;
    sun.position.set(-1.30,4.15,-7.20);sun.target.position.set(.15,.13,1.20);
    sun.color.set('#b5d5e9');sun.intensity=1.58;
    sun.layers.enable(12);ctx.lights.hemi.layers.enable(12);
    // A broad warm return off the joists makes the engravings legible away from the practicals.
    const bounce=new T.PointLight('#ffca8f',8.5,9,2);
    bounce.position.set(-1.30,3.06,.64);bounce.layers.enable(12);cabin.add(bounce);
    ctx.renderer.toneMappingExposure=1.01;ctx.bloom.strength=.19;ctx.bloom.threshold=1.02;ctx.bloom.radius=.36;

    const drive={speed:0,cuckoo:0,push:0,workbench:0,tree:0,gravity:false};
    let cuckooCalls=0,cuckooClock=4,outside=false,wantsOutside=false,wire=false,mood=ctx.getMood();
    let activeCamera:T.PerspectiveCamera|undefined;
    function sing(){cuckooClock=0;ctx.audio.play('bell');if(++cuckooCalls===2)ctx.unlockStamp('stamp.atelier');}
    function push(){drive.push=1;ctx.audio.play('rail');}
    function travel(){ctx.audio.play('bell');ctx.notify('nav.toTeahouse',{label:t(ctx.locale,'nav.go'),onClick:()=>ctx.navigateScene('teahouse')});}
    const hit=(id:string,object:T.Object3D,labelKey:string,action:()=>void):InteractableHit=>({id,object,labelKey,onInteract:action});
    const outsideHits=[hit('gable-shutters',tower.bird,'hit.cuckoo',sing),hit('exterior-bob',tower.pendulum,'hit.pendulum',push)];
    const interactables=[
      hit('wheel-train',room.gears,'hit.gears',()=>{drive.speed=1;ctx.audio.play('tick');}),
      hit('cuckoo-hatch',room.cuckoo,'hit.cuckoo',sing),
      hit('pastry-bench',furniture.workbench,'hit.workbench',()=>{drive.workbench=1;ctx.audio.play('candy');}),
      hit('barrel-weights',room.weights,'hit.pendulum',push),
      hit('fir',furniture.tree,'hit.tree',()=>{drive.tree=1;ctx.audio.play('bell');}),
      hit('finial',furniture.star,'hit.star',ctx.toggleGravity),
      ...furniture.drawers.map((obj,i)=>hit('drawer-'+i,obj,'hit.drawer',()=>{furniture.openDrawer(i);ctx.audio.play('drawer');})),
      hit('secretary-letter',furniture.postcard,'hud.postcard',ctx.openPostcard),
      hit('phonograph',room.vinyl,'hit.vinyl',()=>{ctx.audio.music(ctx.audio.getCarol()==='silent'?'jingle':'silent');ctx.audio.play('tick');}),
      hit('loft-door',room.door,'hit.door',travel),...outsideHits
    ];
    const pane=new T.Object3D(),crossings:T.Intersection[]=[],mechanisms:T.Intersection[]=[];
    const movingTargets=outsideHits.map(obj=>obj.object);
    pane.raycast=(caster,result)=>{
      crossings.length=0;caster.intersectObject(outside?tower.windowTarget:room.windowTarget,true,crossings);
      if(!crossings.length)return;
      if(outside){
        mechanisms.length=0;caster.intersectObjects(movingTargets,true,mechanisms);
        if(mechanisms.length && mechanisms[0].distance<crossings[0].distance)return;
      }
      crossings[0].object=pane;result.push(crossings[0]);
    };
    root.add(pane);
    const releaseControls=exteriorControls(ctx,outsideHits,()=>activeCamera,()=>outside);
    const before=ctx.world.onBeforeRender;
    const ambient=ctx.world.getObjectByName('ambient-atelier'),meteors=ctx.world.getObjectByName('meteor-shower');
    // The room uses only a trace of suspended dust. The separate clock bank supplies
    // the dense golden helix, while the shared weather layer still handles snowfall.
    if(ambient instanceof SplatMesh){ambient.opacity=.24;ambient.recolor.setRGB(1,.78,.49);}
    let meteor=false;
    ctx.world.onBeforeRender=function(...args){
      before.call(this,...args);
      const camera=args[2];if(!(camera instanceof T.PerspectiveCamera)||!camera.layers.isEnabled(2))return;
      activeCamera=camera;
      // Cross at the actual face; afterwards orbit freely, including behind the roof.
      const next=camera.position.z < -3.36 || (outside && wantsOutside);
      if(next!==outside){
        outside=next;cabin.visible=!next;tower.root.visible=next;
        if(ambient)ambient.visible=!next;
        sun.position.set(next?-4:-1.30,next?7:4.15,next?-7.6:-7.20);
        sun.target.position.set(next?0:.15,next?1.72:.13,next?-2.2:1.20);
        sun.intensity=next?1.85:1.58;ctx.requestShadowUpdate();
      }
      if(meteors&&meteor)meteors.position.z=outside?-3:-6;
      // Fit both sides of the desk and the tree on narrower phones; the print and
      // close-up cameras retain their own gate, including the same native print exposure.
      const p=camera.position;
      let zoom=1;
      if(outside && camera.aspect<1){
        const gate=T.MathUtils.lerp(70,58,T.MathUtils.smoothstep(camera.aspect,.60,.74));
        zoom=Math.tan(T.MathUtils.degToRad(camera.fov*.5))/Math.tan(T.MathUtils.degToRad(gate*.5));
      }else if(!outside && camera.aspect<.8 && camera.fov>70) {
        const overviewWeight=T.MathUtils.smoothstep(p.z,2.35,3.02);
        zoom=1-.22*overviewWeight;
      } else if(!outside && camera.aspect>1.3)zoom=1.02;
      if(Math.abs(camera.zoom-zoom)>.0001){camera.zoom=zoom;camera.updateProjectionMatrix();}
    };
    return {
      root,cabinGroup:cabin,exteriorGroup:tower.root,windowTarget:pane,interactables,
      update(dt,elapsed,state){
        wantsOutside=state.exterior;cuckooClock+=dt;
        drive.cuckoo=T.MathUtils.smoothstep(cuckooClock,0,.27)*(1-T.MathUtils.smoothstep(cuckooClock,1.12,1.70));
        drive.speed=Math.max(0,drive.speed-dt*.27);drive.push=Math.max(0,drive.push-dt*.25);
        drive.workbench=Math.max(0,drive.workbench-dt*.29);drive.tree=Math.max(0,drive.tree-dt*.54);
        drive.gravity=state.gravity;
        if(cabin.visible){room.update(dt,elapsed,drive);furniture.update(dt,elapsed,drive);parcels.update(dt,elapsed,state.gravity);sweepings.update(dt,elapsed,state.gravity);}
        if(tower.root.visible)tower.update(dt,elapsed,drive);
        dust.update(dt,state.gravity,outside,mood==='snowfall',wire);
      },
      setMood(value){mood=value;furniture.setMood(value);},
      setLampTone(value){furniture.setLampTone(value);},
      setMeteorShower(value){meteor=value;},
      setGravityMode(value){drive.gravity=value;if(ambient instanceof SplatMesh){ambient.opacity=value?.14:.24;ambient.recolor.setRGB(1,value?.62:.78,value?.24:.49);}},
      setWireframeMode(value){wire=value;},
      setNewYearMode(value){room.setYear(value);},
      updatePostcardTexture:furniture.updatePostcard,
      dynamicCollisionBoxes:furniture.dynamicCollisionBoxes,
      getVoyageCurves:voyageCurves,
      dispose(){
        ctx.world.onBeforeRender=before;releaseControls();parcels.dispose();sweepings.dispose();room.dispose();
        furniture.dispose();tower.dispose();root.removeFromParent();disposeGeometryTree(root);root.clear();
      }
    };
  }
};
export default definition;
