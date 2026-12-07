import * as T from 'three';
import { t } from '../../config/i18n';
import type { SceneBuildContext } from '../../engine/types';

// Exterior OrbitControls reserves the globe for the return trip. The winding key
// sits beside it and uses the same active render camera for a separate raycast.
export function windingControl(ctx:SceneBuildContext,key:T.Object3D,globe:T.Mesh,
  camera:()=>T.Camera|undefined,enabled:()=>boolean,wind:()=>void){
  const canvas=ctx.renderer.domElement, parent=canvas.parentElement!;
  const abort=new AbortController(),opts={signal:abort.signal};
  const ray=new T.Raycaster(),ndc=new T.Vector2(),keyHits:T.Intersection[]=[],glassHits:T.Intersection[]=[];
  // Bridge the two small eyelets so tapping the centre of a hole also winds it.
  const bow=new T.Mesh(new T.BoxGeometry(1.43,2.14,.20),new T.MeshBasicMaterial({visible:false}));
  bow.position.set(2.31,0,0);bow.userData.wireframeMode='skip';key.add(bow);
  const raycastGlobe=globe.raycast;
  function nearerKey(caster:T.Raycaster){
    if(!enabled())return false;
    keyHits.length=0;caster.intersectObject(key,true,keyHits);if(!keyHits.length)return false;
    glassHits.length=0;raycastGlobe.call(globe,caster,glassHits);
    return !glassHits.length||keyHits[0].distance<Math.min(...glassHits.map(hit=>hit.distance));
  }
  globe.raycast=function(caster,hits){if(!nearerKey(caster))raycastGlobe.call(this,caster,hits);};
  function onKey(e:PointerEvent){
    const view=camera();if(!view||!enabled())return false;
    const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height);
    ray.setFromCamera(ndc,view);return nearerKey(ray);
  }
  let pointer=-1,startX=0,startY=0;
  canvas.addEventListener('pointerdown',e=>{
    if(e.isPrimary&&e.button===0&&onKey(e)){pointer=e.pointerId;startX=e.clientX;startY=e.clientY;}
  },opts);
  parent.addEventListener('pointerup',e=>{
    if(e.pointerId===pointer&&Math.hypot(e.clientX-startX,e.clientY-startY)<6&&onKey(e))wind();
    pointer=-1;
  },opts);
  canvas.addEventListener('pointercancel',()=>{pointer=-1;},opts);
  parent.addEventListener('pointermove',e=>{
    if(onKey(e)){canvas.title=t(ctx.locale,'hit.key');canvas.style.cursor='pointer';}else canvas.removeAttribute('title');
  },opts);
  return ()=>{abort.abort();globe.raycast=raycastGlobe;canvas.removeAttribute('title');};
}
