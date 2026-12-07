import { t } from '../config/i18n';
import type { CameraRig } from './camera-rig';
import type { DirectorCue, Locale, MountedScene, SceneDefinition } from './types';

declare global { interface Window { __kynvioAudioStream?: MediaStream } }
type Mode='portrait'|'wide';
export function createDirector(stage:HTMLElement,hud:HTMLElement,canvas:HTMLCanvasElement,
  def:SceneDefinition,api:MountedScene,locale:()=>Locale,hide:(v:boolean)=>void, audioReady:()=>Promise<void>,reset:()=>void,
  rig:CameraRig,triggerFireworks:()=>void){
  if(new URLSearchParams(location.search).get('director')!=='1')return null;
  const bar=document.createElement('div');bar.className='director-toolbar';
  const frame=document.createElement('div');frame.className='director-frame';frame.hidden=true;
  hud.append(bar);stage.append(frame);
  let hidden=false,mode:Mode='wide',record:MediaRecorder|null=null,disposed=false;
  let video:MediaStream|null=null,started=0,index=0,cues:DirectorCue[]=[];
  const buttons=new Map<string,HTMLButtonElement>();
  function button(key:string,action:()=>void){
    const el=document.createElement('button');el.type='button';el.onclick=action;bar.append(el);buttons.set(key,el);
  }
  function labels(){
    for(const [key,btn] of buttons)btn.textContent=t(locale(),key==='director.record'&&record?'director.stop':key);
  }
  function setMode(next:Mode){
    mode=next;
    const aspect=mode==='portrait'?9/16:16/9;
    stage.style.setProperty('--director-width',Math.min(stage.clientWidth,stage.clientHeight*aspect)+'px');
    stage.style.setProperty('--director-height',Math.min(stage.clientHeight,stage.clientWidth/aspect)+'px');
    stage.classList.add('director-framed');
  }
  const observer=new ResizeObserver(()=>{if(stage.classList.contains('director-framed'))setMode(mode);});
  observer.observe(stage);
  function start(next:Mode){
    reset();setMode(next);
    started=performance.now();index=0;
    rig.go('overview',0,started);
    cues=def.directorCues[next];
  }
  function stopRecord(){if(record?.state==='recording')record.stop();}
  async function recordDemo(){
    if(record){stopRecord();return;}
    await audioReady();if(disposed)return;
    const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(v=>MediaRecorder.isTypeSupported(v));
    if(!mime)throw Error(t(locale(),'director.recordUnavailable'));
    setMode(mode);
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    if(disposed)return;
    video=canvas.captureStream(60);
    const stream=new MediaStream([...video.getVideoTracks(),...(window.__kynvioAudioStream?.getAudioTracks()??[])]);
    const take=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:24_000_000});
    const chunks:BlobPart[]=[];
    take.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    take.onstop=()=>{
      video?.getTracks().forEach(track=>track.stop());video=null;record=null;
      if(!disposed){
        const url=URL.createObjectURL(new Blob(chunks,{type:mime}));
        const a=document.createElement('a');a.href=url;a.download=def.id+'-'+mode+'.webm';a.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);labels();
      }
    };
    record=take;record.start();start(mode);labels();
  }
  button('director.portrait',()=>start('portrait'));button('director.wide',()=>start('wide'));
  button('director.safe',()=>{setMode(mode);frame.hidden=!frame.hidden;});
  button('director.record',()=>{void recordDemo();});
  if(!globalThis.MediaRecorder||!canvas.captureStream){buttons.get('director.record')!.disabled=true;}
  labels();
  const key=(e:KeyboardEvent)=>{
    if(e.code==='KeyH'&&!e.repeat&&!document.querySelector('dialog[open]')&&!(e.target instanceof HTMLInputElement)){
      hidden=!hidden;hide(hidden);
    }
  };
  window.addEventListener('keydown',key);
  return {start,labels,update(){
    if(!started)return;
    const elapsed=(performance.now()-started)/1000;
    while(index<cues.length && elapsed>=cues[index].at){
      const cue=cues[index++];
      const at=started+cue.at*1000;
      switch(cue.action){
        case 'camera': rig.setCamera(cue.shot.position,cue.shot.target,cue.duration,at); break;
        case 'voyage': rig.toggleVoyage(cue.duration,at); break;
        case 'fireworks': triggerFireworks(); break;
        case 'open': api.openNextGift(); break;
        case 'gravity': api.toggleGravity(); break;
        case 'wireframe': api.toggleWireframe(); break;
        default: rig.go(cue.action,cue.duration,at);
      }
    }
    if(elapsed>=(mode==='portrait'?22:24)){started=0;stopRecord();}
  },dispose(){
    disposed=true;observer.disconnect();window.removeEventListener('keydown',key);stopRecord();
    bar.remove();frame.remove();stage.classList.remove('director-framed');
  }};
}
