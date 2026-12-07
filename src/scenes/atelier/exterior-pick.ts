import * as T from 'three';
import { t } from '../../config/i18n';
import type { SceneBuildContext, InteractableHit } from '../../engine/types';

/** The shared camera rig only routes return-window taps while orbiting. A scene-local
 * hit test gives the clock's two moving controls the same tap/drag threshold. */
export function exteriorControls(ctx:SceneBuildContext,hits:InteractableHit[],getCamera:()=>T.PerspectiveCamera|undefined,active:()=>boolean) {
  const canvas=ctx.renderer.domElement,abort=new AbortController(),options={signal:abort.signal};
  const pointer=new T.Vector2(),start=new T.Vector2(),caster=new T.Raycaster();
  const targets=hits.map(hit=>hit.object),results:T.Intersection[]=[];
  let finger=-1;
  function find(e:PointerEvent) {
    const camera=getCamera();if(!camera||!active())return;
    const rect=canvas.getBoundingClientRect();
    pointer.set(2*(e.clientX-rect.x)/rect.width-1,1-2*(e.clientY-rect.y)/rect.height);
    caster.setFromCamera(pointer,camera);results.length=0;caster.intersectObjects(targets,true,results);
    if(!results.length)return;
    let obj:T.Object3D|null=results[0].object;
    while(obj){const i=targets.indexOf(obj);if(i!==-1)return hits[i];obj=obj.parent;}
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!active()||!e.isPrimary||e.button!==0)return;finger=e.pointerId;start.set(e.clientX,e.clientY);
  },options);
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerId!==finger)return;finger=-1;
    if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)return;
    const hit=find(e);if(hit)hit.onInteract(results[0].point);
  },options);
  canvas.addEventListener('pointercancel',()=>{finger=-1;},options);
  // Bubble after the canvas rig so its normal room hints keep their ownership.
  const viewport=canvas.parentElement!;
  viewport.addEventListener('pointermove',e=>{
    if(e.target!==canvas||!active()||e.buttons)return;
    const hit=find(e);if(!hit)return;
    const hint=viewport.parentElement?.querySelector<HTMLElement>('.hud-hint');
    if(hint){hint.textContent=t(ctx.locale,hit.labelKey);hint.hidden=false;}
    canvas.style.cursor='pointer';
  },options);
  return ()=>abort.abort();
}
