import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { scenes } from '../config/scenes.config';
import { t } from '../config/i18n';
import { createBridge } from './bridge';
import { createPassport } from './passport';
import { createLampLighting } from './lamp-lighting';
import { CameraRig } from './camera-rig';
import { isNewYearSeason } from './fireworks';
import { createSplatFX } from './splat-fx';
import { createGiftSystem } from './gift-system';
import { HolidayAudio } from './audio-synth';
import { createWireframe } from './wireframe';
import { createDirector } from './director';
import { createHud } from './hud';
import { capturePhotoDataUrl, photoRenderSize, readAtmosphere, readPostcard, sanitizeAtmosphere, sanitizePostcard } from './postcard';
import type { InteractableHit, Locale, LampTone, MoodPreset, MountedScene, MountOptions, Point3, PostcardPayload, SceneDiagnostics } from './types';
import './stage.css';

const definitions={
  snowglobe:()=>import('../scenes/snowglobe'),
  express:()=>import('../scenes/express'),
  lighthouse:()=>import('../scenes/lighthouse'),
  atelier:()=>import('../scenes/atelier'),
  teahouse:()=>import('../scenes/teahouse'),
  rooftop:()=>import('../scenes/rooftop')
};
interface SceneQA extends MountedScene {
  inspect(mode:'rear'|'closeup'):void;
  settled():boolean;
  interact(labelKey:string,instance?:number):void;
  getPostcard():PostcardPayload;
  setCamera(position:Point3,target:Point3):void;
  setNewYear(on:boolean):void;
  triggerFireworks():void;
}
declare global { interface Window { __kynvioQA?:SceneQA } }

function fallback(container:HTMLElement,opts:MountOptions,reason:'unsupported'|'lost',card:PostcardPayload):MountedScene{
  const box=document.createElement('section');box.className='holiday-fallback';
  const title=document.createElement('h2'),preview=document.createElement('img'),note=document.createElement('p'),back=document.createElement('button');
  preview.src=scenes[opts.sceneId].cover;preview.width=1920;preview.height=1080;preview.decoding='async';
  function draw(lang:Locale){
    title.textContent=t(lang,'fallback.'+reason);preview.alt=t(lang,'fallback.preview');
    note.textContent=[card.to,card.msg||t(lang,'card.default'),card.from].filter(Boolean).join(' · ');
    back.textContent=t(lang,'hud.back');
  }
  draw(opts.locale);
  back.onclick=()=>container.dispatchEvent(new CustomEvent('holiday-exit'));
  box.append(title,preview,note,back);container.append(box);
  const unavailable=()=>{throw Error(title.textContent??'WebGL2 unavailable');};
  return {setLocale:draw,openPostcard:()=>note.scrollIntoView(),dispose:()=>box.remove(),
    updatePostcard:p=>{card=sanitizePostcard(p);draw(opts.locale);},
    capturePolaroidDataUrl:async()=>unavailable(), setCameraPreset:unavailable,openNextGift:unavailable,
    toggleGravity:unavailable,toggleVoyage:unavailable,toggleWireframe:unavailable,toggleFireworks:unavailable,
    startDirector:unavailable,getDiagnostics:unavailable};
}

export async function mountHolidayScene(container:HTMLElement,opts:MountOptions):Promise<MountedScene>{
  const began=performance.now(),query=new URLSearchParams(location.search),directorMode=query.get('director')==='1';
  let locale=opts.locale,card=sanitizePostcard(opts.postcard??readPostcard(location.search));
  let atmosphere=readAtmosphere(location.search);
  let dead=false,frame=0,running=false,muted=false,elapsed=0,median=16.7,previous=0;
  let retiredFallback:MountedScene|undefined;
  const disposers:Array<()=>void>=[];
  const release=()=>{
    if(dead){retiredFallback?.dispose();return;}
    dead=true;running=false;
    const errors=[];
    for(const fn of disposers.reverse()){try{fn();}catch(e){errors.push(e);}}
    disposers.length=0;
    if(errors.length)throw new AggregateError(errors,'Scene disposal failed');
  };
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
  if(!gl)return fallback(container,opts,'unsupported',card);
  try{
    const root=document.createElement('section');root.className='holiday-stage';
    const viewport=document.createElement('div');viewport.className='holiday-viewport';viewport.append(canvas);root.append(viewport);container.append(root);
    disposers.push(()=>root.remove());
    const controller=new AbortController(),listen={signal:controller.signal};
    const mobile=matchMedia('(pointer: coarse)').matches||innerWidth<650;
    const renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:false,alpha:false});
    disposers.push(()=>{renderer.setAnimationLoop(null);renderer.dispose();if(!gl.isContextLost())renderer.forceContextLoss();});
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;renderer.info.autoReset=false;
    const world=new THREE.Scene();world.background=new THREE.Color('#0d1e30');
    const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
    const env=pmrem.fromScene(room,0.04);room.dispose();pmrem.dispose();
    world.environment=env.texture;world.environmentIntensity=.14;disposers.push(()=>env.dispose());
    const hemi=new THREE.HemisphereLight(0xd3e7ec,0xba825c,.46);
    const sun=new THREE.DirectionalLight(0xcddfea,1.35);
    sun.position.set(-3,7,3);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-7,right:7,top:8,bottom:-7,near:.2,far:28});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.025;
    world.add(hemi,sun,sun.target);disposers.push(()=>sun.shadow.dispose());
    const camera=new THREE.PerspectiveCamera(60,1,.045,220);
    const target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,colorSpace:THREE.LinearSRGBColorSpace,samples:mobile?0:2});
    const composer=new EffectComposer(renderer,target);
    const scenePass=new RenderPass(world,camera);
    const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.18,.42,1.15);
    const output=new OutputPass(),fxaa=mobile?new ShaderPass(FXAAShader):null;
    composer.addPass(scenePass);composer.addPass(bloom);composer.addPass(output);
    // OutputPass applies ACES and encodes sRGB once. FXAA samples those display-referred values.
    if(fxaa){fxaa.material.toneMapped=false;composer.addPass(fxaa);}
    disposers.push(()=>{for(const pass of composer.passes)pass.dispose();composer.dispose();});
    const passport=createPassport();disposers.push(()=>passport.dispose());
    const def=(await definitions[opts.sceneId]()).default;
    const audio=new HolidayAudio(directorMode);disposers.push(()=>audio.dispose());
    const fx=await createSplatFX(renderer,world,camera,def.id,mobile);disposers.push(()=>fx.dispose());
    const season=!!opts.newYear||query.get('newyear')==='1'||isNewYearSeason();
    const state={gravity:false,wireframe:false,newYear:season,exterior:false};
    const sceneCarol=def.id==='snowglobe'?'silent':def.id==='express'?'jingle':'wish';
    audio.music(season?'auld':sceneCarol);
    fx.setFireworkSound(sound=>audio.play(sound));
    const requestShadowUpdate=()=>{
      sun.shadow.camera.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate=true;
    };
    // A scene may request HUD actions while its async build is still in progress.
    let interactive=false;
    const pending:Array<()=>void>=[];
    function whenInteractive(action:()=>void){
      if(dead)return;
      if(interactive)action();else pending.push(action);
    }
    const built=await def.build({
      get locale(){return locale;},get postcard(){return card;},
      world,renderer,bloom,lights:{hemi,sun},audio,sparkFX:fx,requestShadowUpdate,
      getMood:()=>atmosphere.mood, getLampTone:()=>atmosphere.lamp,
      emitEvent:(type,payload)=>whenInteractive(()=>bridge.emit(type,payload)),
      unlockStamp:(stampId='stamp.'+def.id)=>whenInteractive(()=>{
        if(passport.unlockStamp(def.id,stampId)){
          bridge.emit('stamp_unlocked',{stampId,kind:'gold',stamps:passport.get().stamps.length});
          hud.notify(stampId);
        }
      }),
      openPostcard:()=>whenInteractive(()=>api.openPostcard()),
      toggleGravity:()=>whenInteractive(()=>api.toggleGravity()),
      toggleFireworks:()=>whenInteractive(()=>api.toggleFireworks()),
      notify:(message,action)=>whenInteractive(()=>hud.notify(message,action)),
      navigateScene:target=>whenInteractive(()=>hud.navigateScene(target))
    });
    world.add(built.root);disposers.push(()=>built.dispose());
    const lighting=createLampLighting(built.root);
    function applyAtmosphere(value:{mood:MoodPreset;lamp:LampTone},writeUrl:boolean){
      atmosphere=sanitizeAtmosphere(value);
      fx.setMood(atmosphere.mood);
      lighting.set(atmosphere.mood,atmosphere.lamp);
      built.setMood?.(atmosphere.mood);built.setLampTone?.(atmosphere.lamp);
      if(writeUrl){
        const url=new URL(location.href);
        for(const [key,defaultValue] of [['mood','quiet'],['lamp','amber']] as const){
          if(atmosphere[key]===defaultValue)url.searchParams.delete(key);
          else url.searchParams.set(key,atmosphere[key]);
        }
        history.replaceState(history.state,'',url);
      }
    }
    applyAtmosphere(atmosphere,false);
    const gifts=await createGiftSystem(def,built.cabinGroup,fx,audio,(index,count)=>{
      renderer.shadowMap.needsUpdate=true;hud.showGift(index);
      const giftId=def.giftSlots[index].id;
      const hadSeal=passport.get().seals.includes(def.id);
      passport.openGift(def.id,giftId);
      bridge.emit('gift_opened',{giftId,openedCount:count,total:6});
      if(!hadSeal&&passport.get().seals.includes(def.id)){
        bridge.emit('stamp_unlocked',{stampId:'seal.'+def.id,kind:'wax',seals:passport.get().seals.length});
      }
      if(index===5)bridge.emit('egg_triggered',{eggId:'holiday-gift'});
    },requestShadowUpdate,(count,cleared)=>{
      hud.notify(t(locale,'hud.combo',{count}));
      bridge.emit('combo_clear',{count,cleared});
    });
    disposers.push(()=>gifts.dispose());
    const wire=createWireframe(world,built.root);disposers.push(()=>wire.dispose());
    built.setNewYearMode(season);
    let fireworks=false,meteor=false;
    const canFire=()=>(state.newYear&&def.id!=='express')||passport.get().unlocked;
    const caster=new THREE.Raycaster(),mouse=new THREE.Vector2();
    const lookup=new Map<THREE.Object3D,InteractableHit>();
    for(const hit of [...built.interactables,...gifts.interactables])lookup.set(hit.object,hit);
    const touchGlass:InteractableHit={object:built.windowTarget,id:'glass',labelKey:'hud.glass',onInteract:()=>api.toggleVoyage()};
    if(!lookup.has(built.windowTarget))lookup.set(built.windowTarget,touchGlass);
    const objects=[...lookup.keys()];
    function pick(x:number,y:number,activate:boolean){
      const rect=canvas.getBoundingClientRect();
      if(x<rect.left||y<rect.top){gifts.setHover(null);canvas.style.cursor='';hud.setHint(null);return;}
      mouse.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2);caster.setFromCamera(mouse,camera);
      const hits=caster.intersectObjects(objects,true);
      for(const hit of hits){
        let obj:THREE.Object3D|null=hit.object,action:InteractableHit|undefined,visible=true;
        for(;obj;obj=obj.parent){if(!obj.visible)visible=false;action??=lookup.get(obj);}
        if(!visible||!action)continue;
        if(rig.exterior && action.object!==built.windowTarget)continue;
        gifts.setHover(action.id);hud.setHint(action.labelKey);canvas.style.cursor=action.cursor??'pointer';
        if(activate){if(action.object===built.windowTarget)api.toggleVoyage();else action.onInteract(hit.point,hit.instanceId);}
        return;
      }
      gifts.setHover(null);canvas.style.cursor='';hud.setHint(null);
    }
    const rig=new CameraRig(camera,canvas,def,built.getVoyageCurves().exit,{
      step:()=>audio.play('step'),pick:(x,y)=>pick(x,y,true),hover:(x,y)=>pick(x,y,false),preset:id=>hud.setPreset(id)
    },built.dynamicCollisionBoxes?.bind(built));
    disposers.push(()=>rig.dispose());
    const gpu=gl.getExtension('WEBGL_debug_renderer_info');
    const gpuName=String(gl.getParameter(gpu?gpu.UNMASKED_RENDERER_WEBGL:gl.RENDERER));
    let drawCalls=0,triangles=0,pixelRatio=1,quality=1;
    function resize(force=false){
      const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);
      const next=Math.min(window.devicePixelRatio||1,Math.sqrt((mobile?900000:2350000)/(w*h)),2)*quality;
      if(!force&&Math.abs(pixelRatio-next)<=.025)return;
      pixelRatio=next;camera.aspect=w/h;
      // Keep the horizontal field wide enough to read a vignette on a portrait phone.
      camera.fov=w/h<1?Math.min(105,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI/7)/(w/h)))):60;
      camera.updateProjectionMatrix();renderer.setPixelRatio(next);renderer.setSize(w,h,false);
      composer.setPixelRatio(next);composer.setSize(w,h);
      fxaa?.uniforms.resolution.value.set(1/(w*next),1/(h*next));
    }
    const stats=():SceneDiagnostics=>({sceneId:def.id,renderer:gpuName,frame,fps:1000/median,pixelRatio,drawCalls,triangles,
      splats:fx.splatCount,openedCount:gifts.openedCount,assetSources:{...gifts.assetSources},running});
    async function capturePhoto(format:'polaroid'|'mobile'|'desktop',watermark=false){
      const {width,height}=photoRenderSize(format);
      const scale=format==='polaroid'?2:1;
      try{
        camera.aspect=width/height;
        camera.fov=format==='polaroid'?66:camera.aspect<1?Math.min(105,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI/7)/camera.aspect))):60;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(scale);renderer.setSize(width,height,false);
        composer.setPixelRatio(scale);composer.setSize(width,height);
        fxaa?.uniforms.resolution.value.set(1/(width*scale),1/(height*scale));
        composer.render(0);
        return capturePhotoDataUrl(canvas,format,watermark,def.id,locale,card,state.newYear,atmosphere);
      }finally{resize(true);composer.render(0);}
    }
    const api:MountedScene={
      setLocale(next){locale=next;hud.setLocale(next);director?.labels();built.updatePostcardTexture(card,locale);},
      setCameraPreset:id=>rig.go(id),
      openNextGift:()=>gifts.openNext(),
      openPostcard(){hud.openPostcard();},
      toggleGravity(){state.gravity=!state.gravity;built.setGravityMode(state.gravity);fx.setGravity(state.gravity);audio.play('bell');bridge.emit('egg_triggered',{eggId:'gravity'});},
      toggleVoyage:()=>rig.toggleVoyage(),
      toggleWireframe(){
        state.wireframe=!state.wireframe;wire.setEnabled(state.wireframe);
        built.setWireframeMode(state.wireframe);fx.setWireframe(state.wireframe);hud.setWireframe(state.wireframe?stats():null);
      },
      toggleFireworks(){
        if(!canFire())return;
        fireworks=!fireworks;fx.setFireworks(fireworks);
        if(fireworks)bridge.emit('egg_triggered',{eggId:'fireworks'});
      },
      updatePostcard(next){card=sanitizePostcard(next);built.updatePostcardTexture(card,locale);hud.setPostcard(card);},
      capturePolaroidDataUrl:()=>capturePhoto('polaroid'),
      startDirector:mode=>director?.start(mode),
      getDiagnostics:stats,dispose:release
    };
    const bridge=createBridge(def.id,api,opts.onEvent,{
      syncPassport:data=>passport.merge(data),acceptGreeting:(id,msg)=>hud.acceptGreeting(id,msg)
    });
    disposers.push(()=>bridge.dispose());
    const hud=createHud(root,{sceneId:def.id,locale,postcard:card,embed:opts.embed,newYear:season,
      audio,getAtmosphere:()=>({...atmosphere}),onAtmosphere:value=>applyAtmosphere(value,true),
      getPassport:passport.get,getMeteor:()=>meteor,getFireworks:()=>fireworks,
      onMeteor(enabled){
        if(!passport.get().unlocked)return;
        meteor=enabled;fx.setMeteorShower(enabled);built.setMeteorShower?.(enabled);
        if(enabled)bridge.emit('egg_triggered',{eggId:'meteor_shower'});
      },
      emit:bridge.emit,onPreset:api.setCameraPreset,onGift:api.openNextGift,onGravity:api.toggleGravity,onFireworks:api.toggleFireworks,
      onMute:()=>{muted=!muted;audio.setMuted(muted);return muted;},onLocale:api.setLocale,onPostcard:api.updatePostcard,
      onShare:channel=>bridge.emit('card_shared',{channel}),onCapturePhoto:capturePhoto,
      onExit:()=>container.dispatchEvent(new CustomEvent('holiday-exit'))
    });
    disposers.push(()=>hud.dispose(),passport.subscribe(()=>hud.refreshPassport()));
    const director=createDirector(root,hud.element,canvas,def,api,()=>locale,hidden=>hud.setHidden(hidden),async()=>{await audio.unlock();},()=>{
      if(state.wireframe)api.toggleWireframe();if(state.gravity)api.toggleGravity();
      gifts.reset();hud.clearTransient();renderer.shadowMap.needsUpdate=true;
    },rig,()=>{if(state.newYear)fx.triggerFireworks();});
    if(director)disposers.push(()=>director.dispose());
    root.addEventListener('pointerdown',()=>{void audio.unlock();},{...listen,capture:true,once:true});
    window.addEventListener('keydown',e=>{
      if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||
        (e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable]')))return;
      void audio.unlock();
      switch(e.code){
        case 'Space':if((e.target as Element)?.closest('button,a'))return;e.preventDefault();api.openNextGift();break;
        case 'KeyP':e.preventDefault();if(document.pointerLockElement)document.exitPointerLock();hud.openPhoto();break;
        case 'KeyV':api.toggleVoyage();break;
        case 'KeyE':api.toggleWireframe();break;
        case 'KeyG':api.toggleGravity();break;
        case 'F2':if(canFire()){e.preventDefault();api.toggleFireworks();}break;
      }
    },listen);
    const observer=new ResizeObserver(()=>resize(true));observer.observe(viewport);disposers.push(()=>observer.disconnect());
    resize(true);
    renderer.shadowMap.needsUpdate=true;
    const last24=new Float64Array(24),sorted=new Float64Array(24);
    function animate(now:number){
      if(!running)return;
      const ms=previous?Math.max(.1,now-previous):16.67;previous=now;
      const dt=Math.min(ms/1000,.05);elapsed+=dt;
      last24[frame%24]=ms;frame++;
      if(frame%24===0){
        sorted.set(last24);sorted.sort();median=(sorted[11]+sorted[12])/2;
        const budget=mobile?37:22;
        if(median>budget*1.06)quality=Math.max(.58,quality-.055);
        else if(median<budget*.83)quality=Math.min(1,quality+.035);
        resize();if(state.wireframe)hud.setWireframe(stats());
      }
      director?.update();rig.update(dt);state.exterior=rig.exterior;
      built.update(dt,elapsed,state);lighting.update(dt);gifts.update(dt,elapsed,state.gravity);fx.update(dt,elapsed);
      renderer.info.reset();composer.render(dt);
      drawCalls=renderer.info.render.calls;triangles=renderer.info.render.triangles;
    }
    function visibility(){
      running=!dead&&!document.hidden;previous=0;audio.setPaused(!running);
      renderer.setAnimationLoop(running?animate:null);
    }
    document.addEventListener('visibilitychange',visibility,listen);
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();if(dead)return;
      bridge.emit('error',{code:'webglcontextlost',message:'WebGL context lost'});release();
      retiredFallback=fallback(container,{...opts,locale},'lost',card);
    },listen);
    disposers.push(()=>{controller.abort();renderer.setAnimationLoop(null);});
    if(query.get('qa')==='1'){
      const qa:SceneQA={
        ...api,inspect:mode=>rig.inspect(mode),settled:()=>!rig.moving,getPostcard:()=>({...card}),
        interact(labelKey,instance){
          const hit=[...lookup.values()].find(item=>item.labelKey===labelKey);
          if(!hit)throw Error('Missing QA interaction '+labelKey);
          hit.onInteract(hit.object.getWorldPosition(new THREE.Vector3()),instance);
        },
        setCamera:(position,target)=>rig.setCamera(position,target),
        setNewYear(on){
          state.newYear=on;built.setNewYearMode(on);hud.setNewYear(on);
          if(!canFire()){fireworks=false;fx.setFireworks(false);}
          audio.music(on?'auld':sceneCarol);
        },
        triggerFireworks:()=>fx.triggerFireworks()
      };
      window.__kynvioQA=qa;disposers.push(()=>{if(window.__kynvioQA===qa)delete window.__kynvioQA;});
    }
    interactive=true;
    for(const action of pending)action();
    pending.length=0;
    visibility();bridge.emit('ready',{loadMs:Math.round(performance.now()-began),webgl2:true});
    return api;
  }catch(error){release();throw error;}
}
