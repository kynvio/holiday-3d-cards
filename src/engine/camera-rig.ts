import { CatmullRomCurve3, Euler, MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CameraPresetId, CameraShot, CollisionBox, Point3, SceneDefinition } from './types';

interface RigEvents {
  pick(x:number,y:number):void;
  hover(x:number,y:number):void;
  step():void;
  preset(id:CameraPresetId):void;
}
const isEditing = (el:EventTarget|null) => el instanceof Element && !!el.closest('input,textarea,select,button,[contenteditable],dialog[open]');

// Sweep one horizontal axis at a time so even a thin, partly open drawer can stop a sprint.
function slide(start:number, end:number, side:number, axis:0|2, boxes:readonly CollisionBox[]) {
  const other = axis === 0 ? 2 : 0;
  for (const box of boxes) {
    if (side <= box[other] || side >= box[other + 1]) continue;
    if (end > start && start <= box[axis]) end = Math.min(end, box[axis]);
    if (end < start && start >= box[axis + 1]) end = Math.max(end, box[axis + 1]);
  }
  return end;
}

const emptyBoxes:readonly CollisionBox[] = [];

export class CameraRig {
  readonly orbit: OrbitControls;
  exterior = false;
  preset: CameraPresetId = 'overview';
  private readonly abort = new AbortController();
  private readonly keys = new Set<string>();
  private readonly angles = new Euler(0,0,0,'YXZ');
  private readonly dest = new Vector3();
  private readonly startQ = new Quaternion();
  private readonly endQ = new Quaternion();
  private readonly start = new Vector3();
  private readonly waypoint = new Vector3();
  private flight: CatmullRomCurve3 | null = null;
  private duration = 0;
  private startedAt = 0;
  private orbitOnArrival = false;
  private yaw = 0;
  private pitch = 0;
  private desiredYaw = 0;
  private desiredPitch = 0;
  private crouched = false;
  private walking = false;
  private bob = 0;
  private nextStep = 0;
  private pointer: {id:number; x:number; y:number; prevX:number; prevY:number; look:boolean; click:boolean} | null = null;

  constructor(private camera:PerspectiveCamera, private canvas:HTMLCanvasElement,
    private def:SceneDefinition, private exitCurve:CatmullRomCurve3, private events:RigEvents,
    private dynamicCollisionBoxes?:()=>readonly CollisionBox[]) {
    this.orbit = new OrbitControls(camera,canvas);
    this.orbit.enabled = false;
    this.orbit.enablePan = false;
    this.orbit.enableDamping = true;
    this.orbit.minPolarAngle = 0.12;
    this.orbit.maxPolarAngle = Math.PI*0.72;
    const subjectDistance = new Vector3(...def.presets.exterior.position).distanceTo(new Vector3(...def.presets.exterior.target));
    this.orbit.minDistance = subjectDistance * 0.64;
    this.orbit.maxDistance = subjectDistance * 1.8;
    this.snap(def.spawn);
    const opts = {signal:this.abort.signal};
    canvas.style.touchAction='none';
    canvas.addEventListener('contextmenu', e=>e.preventDefault(),opts);
    canvas.addEventListener('pointerdown',e=>{
      if (!e.isPrimary || (e.button!==0 && e.button!==2)) return;
      this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY,prevX:e.clientX,prevY:e.clientY,look:e.button===2||e.pointerType==='touch',click:e.button===0};
      canvas.setPointerCapture(e.pointerId);
    },opts);
    canvas.addEventListener('pointermove',e=>{
      const p=this.pointer;
      if (document.pointerLockElement===canvas) { this.look(e.movementX,e.movementY); return; }
      if (p && e.pointerId===p.id) {
        const dragged = Math.hypot(e.clientX-p.x,e.clientY-p.y)>4;
        if (dragged) p.click=false;
        if (p.look && !this.exterior && (!p.click || dragged)) this.look(e.clientX-p.prevX,e.clientY-p.prevY);
        p.prevX=e.clientX; p.prevY=e.clientY;
      } else this.events.hover(e.clientX,e.clientY);
    },opts);
    canvas.addEventListener('pointerup',e=>{
      if (this.pointer?.id!==e.pointerId) return;
      if(this.pointer.click && Math.hypot(e.clientX-this.pointer.x,e.clientY-this.pointer.y)<6){
        const rect=canvas.getBoundingClientRect(),locked=document.pointerLockElement===canvas;
        this.events.pick(locked?rect.x+rect.width/2:e.clientX,locked?rect.y+rect.height/2:e.clientY);
      }
      this.pointer=null;
    },opts);
    canvas.addEventListener('pointerleave',()=>this.events.hover(-1,-1),opts);
    canvas.addEventListener('pointercancel',()=>{this.pointer=null;},opts);
    document.addEventListener('pointerlockchange',()=>canvas.parentElement?.classList.toggle('fps-locked',document.pointerLockElement===canvas),opts);
    window.addEventListener('keydown',e=>{
      if(isEditing(e.target) || document.querySelector('dialog[open]') || e.metaKey||e.ctrlKey||e.altKey)return;
      if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(e.code)) { e.preventDefault(); this.keys.add(e.code); }
      if (e.repeat) return;
      if(e.code==='KeyC'&&!this.exterior){
        this.duration=0;this.flight=null;this.syncAngles();this.walking=true;this.crouched=!this.crouched;
      }
      if(e.code==='KeyF'&&!this.exterior){
        if(document.pointerLockElement===canvas)document.exitPointerLock();
        else canvas.requestPointerLock()?.catch(err=>console.warn('Pointer lock',err));
      }
    },opts);
    window.addEventListener('keyup',e=>this.keys.delete(e.code),opts);
    window.addEventListener('blur',()=>{this.keys.clear();this.pointer=null;},opts);
  }
  private syncAngles(){
    this.angles.setFromQuaternion(this.camera.quaternion,'YXZ');
    this.yaw=this.desiredYaw=this.angles.y;
    this.pitch=this.desiredPitch=this.angles.x;
  }
  private look(dx:number,dy:number){
    if(this.exterior || this.flight)return;
    if(this.duration){this.duration=0;this.syncAngles();}
    this.desiredYaw-=dx*0.003;
    this.desiredPitch=MathUtils.clamp(this.desiredPitch-dy*0.003,-1.4,1.4);
  }
  private snap(shot:CameraShot){
    this.camera.position.fromArray(shot.position);
    this.camera.lookAt(this.dest.fromArray(shot.target));
    this.syncAngles();
  }
  private moveTo(shot:CameraShot,seconds:number,crossing:boolean,at:number) {
    this.keys.clear();
    this.orbit.enabled=false;
    if(document.pointerLockElement===this.canvas)document.exitPointerLock();
    this.crouched=false;
    this.walking=false;
    this.flight=null;
    this.start.copy(this.camera.position);
    this.startQ.copy(this.camera.quaternion);
    this.snap(shot);
    this.endQ.copy(this.camera.quaternion);
    this.dest.copy(this.camera.position);
    this.startedAt=at;
    this.duration=seconds;
    if(seconds===0) { this.finishShot(); return; }
    this.camera.position.copy(this.start);
    this.camera.quaternion.copy(this.startQ);
    if(crossing){
      const path=this.exitCurve.points.map(point=>point.clone());
      if(!this.exterior)path.reverse();
      path[0].copy(this.start);
      path[path.length-1].copy(this.dest);
      this.flight=new CatmullRomCurve3(path);
    }
  }

  private finishShot() {
    this.camera.position.copy(this.dest);
    this.camera.quaternion.copy(this.endQ);
    this.duration=0;
    this.flight=null;
    this.syncAngles();
    if(this.orbitOnArrival) {
      this.orbit.target.fromArray(this.def.presets.exterior.target);
      this.orbit.enabled=true;
      this.orbit.update();
    }
  }

  private sampleMotion(at:number) {
    if(!this.duration)return;
    const progress=MathUtils.clamp((at-this.startedAt)/(1000*this.duration),0,1);
    const t=MathUtils.smoothstep(progress,0,1);
    if(this.flight)this.flight.getPointAt(t,this.camera.position);
    else this.camera.position.lerpVectors(this.start,this.dest,t);
    this.camera.quaternion.slerpQuaternions(this.startQ,this.endQ,t);
    if(progress===1)this.finishShot();
  }

  go(id:CameraPresetId,duration?:number,at=performance.now()){
    this.sampleMotion(at);
    const exterior=id==='exterior';
    const crossing=exterior!==this.exterior;
    const seconds=duration??(crossing?1.9:.75);
    if(!Number.isFinite(seconds)||seconds<0)throw new RangeError('Invalid camera move duration');
    this.exterior=exterior;
    this.orbitOnArrival=exterior;
    this.preset=id;
    this.events.preset(id);
    this.moveTo(this.def.presets[id],seconds,crossing,at);
  }

  setCamera(position:Point3,target:Point3,duration=0,at=performance.now()) {
    if(!Number.isFinite(duration)||duration<0 || !position.every(Number.isFinite) || !target.every(Number.isFinite))
      throw new RangeError('Invalid camera keyframe');
    this.sampleMotion(at);
    // An authored exterior close-up must retain its own framing and target after arrival.
    this.orbitOnArrival=false;
    this.moveTo({position,target},duration,false,at);
  }

  get moving(){return this.duration>0;}
  toggleVoyage(duration?:number,at=performance.now()){this.go(this.exterior?'overview':'exterior',duration,at);}
  inspect(mode:'rear'|'closeup'){
    this.go('overview',0);
    if(mode==='rear'){
      this.snap(this.def.spawn);
      // Move into the room before looking back; the spawn sits directly in front of the rear door.
      this.camera.getWorldDirection(this.waypoint); this.camera.position.addScaledVector(this.waypoint,2.7);
      this.camera.lookAt(this.dest.set(0,1.4,this.def.collisionBounds.z[1]+0.5));
    }else{
      const pos=this.def.giftSlots[0].position;
      this.camera.position.set(pos[0]+0.20,this.def.crouchHeight,pos[2]+1.03);
      this.camera.lookAt(this.dest.set(pos[0],0.43,pos[2]));this.crouched=true;
    }
    this.syncAngles();
  }
  update(dt:number){
    if(this.duration>0) { this.sampleMotion(performance.now()); return; }
    if(this.exterior){if(this.orbit.enabled)this.orbit.update(dt);return;}
    this.yaw=MathUtils.damp(this.yaw,this.desiredYaw,17,dt);
    this.pitch=MathUtils.damp(this.pitch,this.desiredPitch,17,dt);
    this.camera.quaternion.setFromEuler(this.angles.set(this.pitch,this.yaw,0,'YXZ'));
    const f=Number(this.keys.has('KeyW'))-Number(this.keys.has('KeyS'));
    const s=Number(this.keys.has('KeyD'))-Number(this.keys.has('KeyA'));
    const sprint=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight');
    if(s||f){
      this.walking=true;
      const speed=(sprint?3.55:1.9)*(this.crouched?0.53:1)*dt/Math.hypot(s,f);
      const v=this.camera.position,cos=Math.cos(this.yaw),sin=Math.sin(this.yaw);
      const b=this.def.collisionBounds;
      const nx=MathUtils.clamp(v.x+(s*cos-f*sin)*speed,...b.x);
      const nz=MathUtils.clamp(v.z+(-f*cos-s*sin)*speed,...b.z);
      const fixed=this.def.collisionBoxes;
      const dynamic=this.dynamicCollisionBoxes?.()??emptyBoxes;
      v.x=slide(v.x,slide(v.x,nx,v.z,0,fixed),v.z,0,dynamic);
      v.z=slide(v.z,slide(v.z,nz,v.x,2,fixed),v.x,2,dynamic);
      const r=this.def.collisionRadius;
      if(r&&Math.hypot(v.x,v.z)>r){
        const scale=r/Math.hypot(v.x,v.z);v.x*=scale;v.z*=scale;
      }
      this.bob+=dt*(sprint?12:8);
      this.nextStep-=dt;
      if(this.nextStep<=0){this.events.step();this.nextStep=sprint?0.30:0.43;}
    }
    if(this.walking)this.camera.position.y=MathUtils.damp(this.camera.position.y,(this.crouched?this.def.crouchHeight:this.def.eyeHeight)+((s||f)?Math.sin(this.bob)*0.025:0),14,dt);
  }
  dispose(){
    this.abort.abort();this.keys.clear();
    if(document.pointerLockElement===this.canvas)document.exitPointerLock();
    this.orbit.dispose();
  }
}
