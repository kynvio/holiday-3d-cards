import * as T from 'three';
import { t } from '../../config/i18n';
import { scenes } from '../../config/scenes.config';
import { createDeckReflection } from '../../engine/deck-reflection';
import type { BuiltScene, CameraShot, DirectorScript, InteractableHit, Point3, SceneBuildContext, SceneDefinition } from '../../engine/types';
import type { SplatMesh } from '@sparkjsdev/spark';
import { velvetNap } from './booth-materials';
import { buildCity } from './city';
import { buildDeck } from './deck';
import { buildFurnishings } from './furnishings';
import { createMiniature } from './miniatures';
import { buildCinema } from './projector';

const overview:CameraShot={position:[.04,1.47,3.9],target:[.04,.97,-1.75]};
const exterior:CameraShot={position:[9.0,6.20,9.50],target:[.40,1.35,-4.40]};
const gifts:CameraShot={position:[.22,1.27,3.40],target:[.04,.29,.90]};
const card:CameraShot={position:[.25,1.71,.06],target:[.12,1.78,-2.96]};
const positions:Point3[]=[[-.84,.018,1.24],[-1.5,.018,.20],[.12,.018,.04],[.96,.018,1.32],[1.58,.018,.34],[-.03,.018,.88]];
const angles=[.14,-.17,.10,-.13,.17,-.10];

function sequence(portrait:boolean):DirectorScript {
  const hold=portrait?19:21;
  return [
    {at:0,action:'camera',duration:2.6,shot:{position:[-.32,1.53,3.2],target:[-.52,1.3,-2.1]}},
    {at:2.7,action:'camera',duration:2.1,shot:{position:[-1.32,1.62,.55],target:[-2.52,1.55,-1.46]}},
    {at:4.9,action:'gifts',duration:1.7},{at:6.2,action:'open'},{at:6.8,action:'open'},
    {at:7.7,action:'camera',duration:2.0,shot:{position:[-.16,.71,2.76],target:[-.74,.40,1.47]}},
    {at:9.5,action:'gravity'},{at:10.4,action:'camera',duration:1.9,shot:{position:[-.64,1.72,.95],target:[-.14,1.79,-2.96]}},
    {at:12.6,action:'voyage',duration:3.55},{at:15.6,action:'fireworks'},
    {at:16.3,action:'camera',duration:hold-16.3,shot:portrait
      ?{position:[6.95,6.63,11.6],target:[.05,1.45,-4.1]}
      :{position:[9.8,6.5,10.4],target:[.46,1.50,-4.82]}},
    {at:hold,action:'wireframe'}
  ];
}

function lamp(root:T.Group, position:Point3, colour:string, power:number, radius:number) {
  const light=new T.PointLight(colour,power,radius,2);
  light.position.fromArray(position);root.add(light);
  return light;
}

// The shared gift workshop creates its materials after scene construction.
function dressParcels(child:T.Object3D,nap:T.Texture) {
  if(child.name!=='gift-workshop')return;
  const velvet=['#852e22','#486347','#718594','#b56a35','#654431','#832c28'];
  let n=0;
  child.traverse(node=>{
    if(node.name!=='wrapped gift')return;
    const [paper,ribbon]=node.children;
    if(paper instanceof T.Mesh && paper.material instanceof T.MeshStandardMaterial){
      paper.material.color.set(velvet[n++]);paper.material.map=nap;paper.material.roughness=.91;
    }
    if(ribbon instanceof T.Mesh && ribbon.material instanceof T.MeshStandardMaterial){
      ribbon.material.color.set('#ebc486');ribbon.material.metalness=.51;ribbon.material.roughness=.33;
    }
  });
}

async function build(ctx:SceneBuildContext):Promise<BuiltScene> {
  const root=new T.Group(),cabin=new T.Group();
  root.name='Midnight Rooftop Cinema';cabin.name='walled terrace';
  const city=buildCity(),deck=buildDeck(),furniture=buildFurnishings(ctx.locale),cinema=buildCinema(ctx.postcard,ctx.locale);
  root.add(city.root,cabin);cabin.add(deck.root,furniture.root,cinema.root);
  const nap=velvetNap();
  const onGifts=({child}:{child:T.Object3D})=>dressParcels(child,nap);
  cabin.addEventListener('childadded',onGifts);

  ctx.world.background=new T.Color('#101e2b');ctx.world.fog=new T.FogExp2('#2d404e',.009);
  ctx.world.environmentIntensity=.12;
  ctx.lights.hemi.color.set('#a6c6d9');ctx.lights.hemi.groundColor.set('#715239');ctx.lights.hemi.intensity=.16;
  ctx.lights.sun.color.set('#a0c6e3');ctx.lights.sun.intensity=.85;ctx.lights.sun.position.set(-5,8,-7);
  ctx.renderer.toneMappingExposure=1.06;ctx.bloom.strength=.17;ctx.bloom.radius=.32;ctx.bloom.threshold=1.06;
  // One warm practical throws the chair legs, film gate and parcel ribbons across the stones.
  const practical=new T.SpotLight('#ffd099',39,11,.93,.68,2);
  practical.position.set(-2.38,3.52,2.35);practical.target.position.set(-.38,0,-.60);
  practical.castShadow=true;practical.shadow.mapSize.set(1024,1024);
  practical.shadow.normalBias=.013;practical.shadow.bias=-.00025;
  cabin.add(practical,practical.target);
  for(const group of [furniture.root,cinema.root])group.traverse(o=>{
    if(o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial && !o.material.transparent)o.castShadow=true;
  });
  lamp(cabin,[-4.03,1.91,-2.11],'#ffbd79',6.5,3.9);
  lamp(cabin,[2.8,2.16,-.3],'#ffc68e',9.6,5.5);
  const key=lamp(cabin,[.72,2.50,2.68],'#f2cba3',8,6.6);
  lamp(cabin,[-2.45,1.92,2.55],'#ffc383',4,3.8);

  const mirror=createDeckReflection(9.46,8.43);
  cabin.add(mirror);
  // At 256×144 the reflected skyline is below a texel. Retain the live projection
  // and lens in the wet stone; omit the detached city, fibres and tiny ironwork.
  const originalMirror=mirror.onBeforeRender.bind(mirror);
  mirror.onBeforeRender=(...args)=>{
    const fv=furniture.root.visible,dv=deck.root.visible,cv=city.root.visible;
    furniture.root.visible=false;deck.root.visible=false;city.root.visible=false;
    try{originalMirror(...args);}finally{furniture.root.visible=fv;deck.root.visible=dv;city.root.visible=cv;}
  };

  // An unrendered hit volume on the north parapet doubles as a return target on the exterior orbit.
  const proxy=new T.Mesh(new T.BoxGeometry(9.55,.67,.12),new T.MeshBasicMaterial({visible:false}));
  proxy.name='north parapet voyage handle';proxy.position.set(0,.34,-4.25);proxy.userData.wireframeMode='skip';cabin.add(proxy);
  let taps=0,gravity=false,newYear=false,celebration=false,outside=false;
  const hit=(id:string,labelKey:string,object:T.Object3D,onInteract:InteractableHit['onInteract']):InteractableHit=>({id,labelKey,object,onInteract});
  function ringMidnight(){
    if(!gravity){ctx.toggleGravity();return;}
    cinema.projection.midnight();ctx.audio.play('bell');
  }
  const next=()=>{ctx.audio.play('bell');ctx.notify('nav.toSnowglobe',{label:t(ctx.locale,'nav.go'),onClick:()=>ctx.navigateScene('snowglobe')});};
  const targets=furniture.targets;
  const interactions=[
    hit('projector','hit.projector',cinema.projector,()=>{
      cinema.scroll();ctx.audio.play('tick');if(++taps===2)ctx.unlockStamp('stamp.rooftop');
    }),
    hit('screen','hit.screen',cinema.screen,()=>{cinema.scroll();ctx.audio.play('tick');ctx.openPostcard();}),
    hit('projection-frame','hud.postcard',cinema.screen.parent!,()=>ctx.openPostcard()),
    hit('charcoal','hit.fireplace',targets.fire,()=>{furniture.poke('fire');ctx.audio.play('fire');}),
    hit('mulled wine','hit.mulledwine',targets.kettle,()=>{furniture.poke('kettle');ctx.audio.play('candy');}),
    hit('clock','hit.belltower',city.tower,ringMidnight),
    hit('tree star','hit.star',targets.star,()=>ctx.toggleGravity()),
    hit('throw','hit.cushion',targets.cushion,p=>{furniture.poke('cushion',p);ctx.audio.play('tick');}),
    hit('fir','hit.tree',targets.tree,()=>{furniture.poke('tree');ctx.audio.play('bell');}),
    hit('phonograph','hit.vinyl',targets.vinyl,()=>{
      const songs=['auld','silent','jingle'] as const;
      const current=ctx.audio.getCarol();const song=songs[(songs.findIndex(s=>s===current)+1)%songs.length];
      ctx.audio.music(song);if(ctx.audio.getLevels().music===0)ctx.audio.setLevel('music',24);
      ctx.audio.play('tick');
    }),
    hit('attic door','hit.door',targets.door,next),
    hit('return to snowglobe','nav.toSnowglobe',targets.doorBell,next)
  ];
  const exit=new T.CatmullRomCurve3([
    new T.Vector3(...overview.position),new T.Vector3(1.20,2.15,1.94),
    new T.Vector3(4.76,3.52,2.18),new T.Vector3(6.52,4.70,5.60),new T.Vector3(...exterior.position)
  ]);
  const orbit=new T.CatmullRomCurve3([new T.Vector3(...exterior.position),new T.Vector3(12,7.6,9),
    new T.Vector3(14,7.5,.8),new T.Vector3(10,9.6,-9)],false);
  const snowfall=ctx.world.getObjectByName('ambient-rooftop') as SplatMesh|undefined;
  // The shared orbit reserves its glass handle for returning. Pick the clock's
  // actual stone silhouette separately without interrupting rotation gestures.
  const canvas=ctx.renderer.domElement, events=new AbortController();
  const cast=new T.Raycaster(),press=new T.Vector2(),mouse=new T.Vector2();
  let orbitCamera:T.PerspectiveCamera|undefined,pressed=-1;
  canvas.addEventListener('pointerdown',event=>{
    if(outside && event.isPrimary && event.button===0){pressed=event.pointerId;press.set(event.clientX,event.clientY);}
  },{signal:events.signal});
  canvas.addEventListener('pointercancel',()=>{pressed=-1;},{signal:events.signal});
  canvas.addEventListener('pointerup',event=>{
    const tapped=pressed===event.pointerId;pressed=-1;
    if(!tapped||!outside||!orbitCamera||Math.hypot(event.clientX-press.x,event.clientY-press.y)>5)return;
    const rect=canvas.getBoundingClientRect();
    mouse.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    cast.setFromCamera(mouse,orbitCamera);
    const hits=cast.intersectObjects(city.root.children,false);
    if(hits[0]?.object===city.tower)ringMidnight();
  },{signal:events.signal});
  const screenEye=new T.Vector3(...card.position);
  const before=ctx.world.onBeforeRender;
  ctx.world.onBeforeRender=function(...args){
    before.call(this,...args);
    const camera=args[2];
    if(!(camera instanceof T.PerspectiveCamera)||!camera.layers.isEnabled(2))return;
    orbitCamera=camera;
    const z=camera.position.z;
    const weight=T.MathUtils.smoothstep(z,2.65,3.50)*(1-T.MathUtils.smoothstep(Math.abs(camera.position.y-1.58),.26,1));
    const aspect=camera.aspect;
    let fov:number;
    if(aspect>=1)fov=60-3.5*weight;
    else {
      const normal=Math.min(105,T.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI/7)/aspect)));
      const across=T.MathUtils.radToDeg(2*Math.atan(.90/aspect));
      const screenDistance=camera.position.distanceToSquared(screenEye);
      const reading=1-T.MathUtils.smoothstep(screenDistance,.02,.55);
      const readingFov=T.MathUtils.radToDeg(2*Math.atan(.77/aspect));
      fov=T.MathUtils.lerp(T.MathUtils.lerp(normal,readingFov,reading),across,weight);
    }
    if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix();}
  };
  return {
    root,cabinGroup:cabin,exteriorGroup:city.root,windowTarget:proxy,interactables:interactions,
    update(dt,elapsed,state){
      if(outside!==state.exterior){outside=state.exterior;city.setExterior(outside);}
      if(snowfall)snowfall.opacity=state.wireframe?.06:outside?.12:gravity?.34:.40;
      cinema.update(dt,elapsed);furniture.update(dt,elapsed);city.update(dt,elapsed);
    },
    setMood(mood){
      celebration=mood==='celebration';city.setCelebration(celebration||gravity);
      key.intensity=mood==='snowfall'?7:celebration?10:8;
    },
    setLampTone(tone){deck.setLampTone(tone);furniture.setLampTone(tone);},
    setGravityMode(enabled){
      gravity=enabled;city.setCelebration(enabled||celebration);ctx.toggleFireworks();
      if(enabled)cinema.projection.midnight();else if(!newYear)cinema.projection.restore();
    },
    setMeteorShower(on){city.setMeteorShower(on);},
    setNewYearMode(on){
      newYear=on;city.setNewYearMode(on);
      if(on)cinema.projection.midnight();else if(!gravity)cinema.projection.restore();
    },
    setWireframeMode(on){mirror.visible=!on;},
    updatePostcardTexture(payload,locale){cinema.projection.updateCard(payload,locale);furniture.setLocale(locale);},
    getVoyageCurves:()=>({exit,orbit}),
    dispose(){
      events.abort();ctx.world.onBeforeRender=before;cabin.removeEventListener('childadded',onGifts);
      practical.shadow.dispose();nap.dispose();mirror.dispose();proxy.geometry.dispose();proxy.material.dispose();
      cinema.dispose();furniture.dispose();deck.dispose();city.dispose();root.removeFromParent();
      cabin.traverse(o=>{if(o instanceof T.Light)o.dispose();});
    }
  };
}

const definition:SceneDefinition={
  id:'rooftop',eyeHeight:1.58,crouchHeight:.69,spawn:overview,
  presets:{overview,gifts,card,exterior},
  directorCues:{portrait:sequence(true),wide:sequence(false)},
  collisionBounds:{x:[-4.41,4.41],z:[-3.93,3.94]},
  collisionBoxes:[[-2.22,2.39,-3.27,-2.69],[-3.27,-1.91,-1.94,-.88],
    [-4.15,-2.34,-.52,2.02],[-2.57,-1.84,.34,1.11],[2.41,4.12,-1.15,.34],
    [3.25,4.47,-3.07,-1.65],[-4.57,-2.03,3,4.43],[-4.54,-2.28,2.61,3.01],[.72,2.39,3.44,4.08],[-.52,.73,3.94,4.34]],
  giftSlots:positions.map((position,i)=>({id:scenes.rooftop.gifts[i].id,position,rotation:angles[i]})),
  createMiniature,build
};
export default definition;
