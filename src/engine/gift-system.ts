import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { SplatMesh } from '@sparkjsdev/spark';
import { assetPath, scenes, readModelManifest } from '../config/scenes.config';
import { Workshop, disposeGeometryTree, extrude, pbr, roundedBox, seededRandom, starShape } from './geometry';
import { makePbrMaps } from './procedural-textures';
import { CandyCombo } from './candy-combo';
import type { HolidayAudio } from './audio-synth';
import type { SplatFX } from './splat-fx';
import type { InteractableHit, SceneDefinition } from './types';

const wrapColors=[0x355447,0x91463a,0xc9ae86,0x637a84,0x946a47,0xe8dec9];
const beadColors=[0xa44437,0xdcb779,0x427560,0xeee4d1,0x6299a7];

/** Two folded satin loops. Width follows the slack folds, with a pinched centre knot. */
function satinLoop(side:number) {
  const path=new T.CatmullRomCurve3([[0,0,0],[.055,.105,-.022],[.125,.113,-.012],[.153,.055,.003],[.085,.018,.014],[0,0,0]].map(([x,y,z])=>new T.Vector3(side*x,y,z)));
  const vertices:number[]=[], indices:number[]=[];
  for(let i=0;i<=18;i++){
    const t=i/18,p=path.getPoint(t),w=.009+.018*Math.sin(t*Math.PI);
    vertices.push(p.x,p.y,p.z-w,p.x,p.y+.003,p.z+w);
    if(i){const k=i*2;indices.push(k-2,k-1,k+1,k-2,k+1,k);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(38*2),2));
  geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
function wrapped(index:number,style:number,material:T.Material,trim:T.Material,tag:T.Material) {
  const w=[.48,.54,.46,.51,.44,.50][index],h=[.35,.30,.42,.28,.40,.36][index],d=w*.86;
  const kit=new Workshop(),top=h+.026,band=style===2?.019:.054;
  kit.part('wrapped box',roundedBox(w,h,d,.019),material,[0,h/2,0]);
  kit.box('fitted lid',material,[0,h-.008,0],[w+.022,.066,d+.022],[0,0,0],.009);
  kit.box('ribbon across lid',trim,[0,top,0],[w+.024,.006,band]);
  kit.box('crossed ribbon',trim,[0,top+.003,0],[band,.005,d+.025]);
  for(const sign of [-1,1]){
    kit.box('folded ribbon down end',trim,[sign*(w/2+.003),h*.50,0],[.008,h,band]);
    kit.box('folded ribbon down front',trim,[0,h*.50,sign*(d/2+.003)],[band,h,.008]);
    kit.part('satin bow',satinLoop(sign),trim,[0,top+.008,0]);
  }
  kit.oval('centre knot',trim,[0,top+.025,0],[.032,.022,.028],[0,0,.22],9);
  if(style===2){
    kit.box('kraft luggage tag',tag,[w*.26,h*.7,d*.5+.014],[.11,.061,.009],[0,0,-.28],.005);
    kit.rod('parcel cord',trim,[.005,h+.025,d*.42],[w*.20,h*.77,d*.52],.006);
  }
  return kit.build('wrapped gift');
}

function heartShape(){
  const s=new T.Shape();
  s.moveTo(0,-.88);s.bezierCurveTo(-.26,-.52,-1,.02,-1,.46);
  s.bezierCurveTo(-1,1.09,-.32,1.06,0,.59);s.bezierCurveTo(.32,1.06,1,1.09,1,.46);
  s.bezierCurveTo(1,.02,.26,-.52,0,-.88);return s;
}
type Mote={x:number,y:number,z:number,vx:number,vy:number,vz:number,age:number,size:number,angle:number,landed:boolean,color:T.Color};
function mote():Mote{return {x:0,y:0,z:0,vx:0,vy:0,vz:0,age:0,size:0,angle:0,landed:false,color:new T.Color()};}
function createCandy(root:T.Group,definition:SceneDefinition,audio:HolidayAudio,fx:SplatFX,onCombo?:(count:number,cleared:boolean)=>void){
  const maxBeads=6*24,rng=seededRandom(75213),temp=new T.Object3D(),mat=pbr(0xffffff,.27,.19);
  const jewel=new T.MeshStandardMaterial({color:0xffffff,roughness:.31,metalness:.5,emissive:0x7c4527,emissiveIntensity:.28});
  const beads=new T.InstancedMesh(new T.SphereGeometry(1,9,6),mat,maxBeads);
  const shapes=[extrude(heartShape(),.29,.07),extrude(starShape(1,4,.28),.25,.06)];
  shapes.forEach(g=>g.center());
  const children=shapes.map(geo=>({instances:new T.InstancedMesh(geo,jewel,maxBeads*6),bodies:Array.from({length:maxBeads*6},mote)}));
  for(const m of [beads,...children.map(c=>c.instances)]){
    m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;
    m.boundingSphere=new T.Sphere(new T.Vector3(),20);root.add(m);
  }
  const bodies=Array.from({length:maxBeads},mote);
  let pops=0;
  const combo=new CandyCombo();
  const origin=new T.Vector3();
  function write(mesh:T.InstancedMesh,index:number,b:Mote,y:number,radius:number){
    temp.position.set(b.x,y,b.z);temp.rotation.set(.08*b.angle,b.angle,.2*b.angle);
    temp.scale.setScalar(radius);temp.updateMatrix();mesh.setMatrixAt(index,temp.matrix);
  }
  function spawn(point:T.Vector3,slot:number){
    const count=18+slot;
    for(let i=0;i<count;i++){
      const j=beads.count++,b=bodies[j],a=i*2.399963+rng()*.25,v=.22+rng()*1.15;
      b.x=point.x+.08*Math.cos(a);b.z=point.z+.08*Math.sin(a);b.y=point.y;
      b.vx=Math.cos(a)*v;b.vz=Math.sin(a)*v;b.vy=.9+rng()*1.9;
      b.size=.026+rng()*.021;b.angle=rng()*6.28;b.age=0;b.landed=false;b.color.setHex(beadColors[(i+slot)%beadColors.length]);
      beads.setColorAt(j,b.color);write(beads,j,b,b.y,b.size);
    }
    beads.instanceColor!.needsUpdate=true;beads.instanceMatrix.needsUpdate=true;
  }
  function pop(index:number){
    if(index<0||index>=beads.count)return;
    const b=bodies[index],group=children[pops++%2],mesh=group.instances;
    for(let i=0;i<6;i++){
      const j=mesh.count++,n=group.bodies[j],a=2*Math.PI*i/5+rng()*.13,main=i===0;
      n.x=b.x;n.y=b.y;n.z=b.z;n.vx=main?0:Math.cos(a)*.48;n.vy=main?1.45:.7+rng()*.35;n.vz=main?0:Math.sin(a)*.48;
      n.age=0;n.size=main?.095:.04;n.angle=(rng()-.5)*.6;n.color.setHex(main?0xffdc9f:beadColors[i%5]);
      mesh.setColorAt(j,n.color);write(mesh,j,n,n.y,n.size);
    }
    mesh.instanceColor!.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true;
    const last=--beads.count;
    if(index!==last){
      bodies[index]=bodies[last];bodies[last]=b;
      beads.setColorAt(index,bodies[index].color);write(beads,index,bodies[index],bodies[index].y,bodies[index].size);
    }
    beads.instanceColor!.needsUpdate=true;beads.instanceMatrix.needsUpdate=true;
    if(b.landed){
      const chain=combo.pop(performance.now(),beads.count);
      audio.playCandyCombo(chain.count);
      if(chain.celebrate){
        origin.set(b.x,b.y+.08,b.z);
        fx.stardust(root.localToWorld(origin));onCombo?.(chain.count,chain.cleared);
      }
    }else audio.play('candy');
  }
  const hit:InteractableHit={id:'candy',labelKey:'hud.candy',object:beads,onInteract(_p,i){if(i!==undefined)pop(i);}};
  function update(dt:number,time:number,lift:number){
    const {x,z}=definition.collisionBounds;
    for(let i=0;i<beads.count;i++){
      const b=bodies[i];b.age+=dt;b.vy-=5*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
      if(b.y<=b.size){
        b.landed=true;b.y=b.size;b.vy=b.vy<-.32?-b.vy*.43:0;
        const friction=Math.exp(-5*dt);b.vx*=friction;b.vz*=friction;
      }
      if(b.x<x[0]||b.x>x[1]){b.x=T.MathUtils.clamp(b.x,x[0],x[1]);b.vx*=-.55;}
      if(b.z<z[0]||b.z>z[1]){b.z=T.MathUtils.clamp(b.z,z[0],z[1]);b.vz*=-.55;}
      write(beads,i,b,b.y+lift*(.23+.12*Math.sin(time*2+i)),b.size);
    }
    if(beads.count)beads.instanceMatrix.needsUpdate=true;
    for(const {instances,bodies:flecks} of children){
      for(let i=instances.count-1;i>=0;i--){
        const n=flecks[i];n.age+=dt;
        if(n.age>1.35){
          const last=--instances.count;
          if(i!==last){
            flecks[i]=flecks[last];flecks[last]=n;const moved=flecks[i];
            instances.setColorAt(i,moved.color);write(instances,i,moved,moved.y,moved.size*(1-moved.age/1.35));
            instances.instanceColor!.needsUpdate=true;
          }
          continue;
        }
        n.vy-=1.4*dt;n.x+=n.vx*dt;n.y=Math.max(n.size,n.y+n.vy*dt);n.z+=n.vz*dt;n.angle+=dt*1.5;
        write(instances,i,n,n.y,n.size*(1-n.age/1.35));
      }
      instances.instanceMatrix.needsUpdate=true;
    }
  }
  return {spawn,update,hit,reset(){
    beads.count=0;pops=0;combo.reset();
    for(const child of children)child.instances.count=0;
  },dispose(){for(const m of [beads,...children.map(c=>c.instances)])m.dispose();}};
}

function markCasters(group:T.Group) {
  group.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const materials=Array.isArray(o.material)?o.material:[o.material];
    o.castShadow=materials.some(m=>!m.transparent);
    o.receiveShadow=true;
  });
}

/** Read the real support surface, including the few millimetres of a woven runner.
 * Cast only through the immediate neighbourhood of the designer's slot height.
 */
function supportHeights(cabin:T.Group,definition:SceneDefinition) {
  cabin.updateWorldMatrix(true,true);
  const surfaces:T.Mesh[]=[];
  cabin.traverseVisible(o=>{if(o instanceof T.Mesh&&!o.userData.wireSkip&&!o.userData.wireframeExclude)surfaces.push(o);});
  const caster=new T.Raycaster(),probe=new T.Vector3(),down=new T.Vector3(0,-1,0).transformDirection(cabin.matrixWorld);
  const scale=cabin.getWorldScale(new T.Vector3()).y;
  caster.far=.1*scale;
  return definition.giftSlots.map(({position})=>{
    probe.fromArray(position);probe.y+=.05;cabin.localToWorld(probe);
    caster.set(probe,down);
    const hit=caster.intersectObjects(surfaces,false)[0];
    return hit?cabin.worldToLocal(hit.point).y:position[1];
  });
}
function contactShadows(root:T.Group,definition:SceneDefinition,heights:number[]) {
  const geometry=new T.PlaneGeometry(1,1),progress=new Float32Array(heights.length);
  const open=new T.InstancedBufferAttribute(progress,1);
  geometry.setAttribute('opened',open);
  const floatHeight={value:0};
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:{lift:floatHeight},
    vertexShader:`attribute float opened; varying float reveal; varying vec2 footprint;
      void main(){reveal=opened;footprint=uv*2.0-1.0;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying float reveal; varying vec2 footprint; uniform float lift;
      void main(){
        vec2 p=abs(footprint);
        float rectangular=max(p.x,p.y)*.86+length(p)*.14;
        float radius=mix(rectangular,length(p)*1.25,reveal);
        float outer=1.0-smoothstep(.32,1.0,radius);
        float core=1.0-smoothstep(.46,.66,radius);
        gl_FragColor=vec4(.019,.010,.006,(.31*outer+.23*core)*(1.0-.84*lift));
      }`
  });
  const patches=new T.InstancedMesh(geometry,material,heights.length);
  const placement=new T.Object3D();
  definition.giftSlots.forEach((slot,i)=>{
    placement.position.set(slot.position[0],heights[i]+.00045,slot.position[2]);
    placement.rotation.order='YXZ';placement.rotation.set(-Math.PI/2,slot.rotation??0,0);
    const w=[.48,.54,.46,.51,.44,.50][i];placement.scale.set(w*1.9,w*1.7,1);
    placement.updateMatrix();patches.setMatrixAt(i,placement.matrix);
  });
  patches.name='soft contact below parcels';patches.userData.wireSkip=true;patches.renderOrder=1;root.add(patches);
  return {setLift(value:number){floatHeight.value=value;},setOpened(i:number,value:number){
    progress[i]=value;open.needsUpdate=true;
  },dispose(){patches.dispose();}};
}
function grounded(model:T.Object3D,height:number,tilt:number) {
  const pivot=new T.Group();
  pivot.userData.keepsake=true;
  const posed=new T.Group();posed.add(model);posed.rotation.z=tilt;pivot.add(posed);
  let box:T.Box3;
  if(model instanceof SplatMesh){
    model.updateWorldMatrix(true,false);
    box=model.getBoundingBox(false).applyMatrix4(model.matrixWorld);
  }else box=new T.Box3().setFromObject(posed,true);
  const h=box.max.y-box.min.y;
  if(!Number.isFinite(h)||h<=0)throw new Error('Cannot ground an empty keepsake');
  const k=height/h;posed.scale.setScalar(k);
  posed.position.set(-(box.min.x+box.max.x)*k*.5,-box.min.y*k,-(box.min.z+box.max.z)*k*.5);
  markCasters(pivot);return pivot;
}
function releaseModel(root:T.Object3D) {
  root.removeFromParent();
  root.traverse(o=>{if(o instanceof SplatMesh)o.dispose();});
  disposeGeometryTree(root);
}

export async function createGiftSystem(definition:SceneDefinition,cabin:T.Group,fx:SplatFX,audio:HolidayAudio,onGift:(index:number,count:number)=>void,onShadowDirty?:()=>void,onCombo?:(count:number,cleared:boolean)=>void){
  const controller=new AbortController();
  const manifest=await readModelManifest(definition.id,controller.signal);
  const root=new T.Group();root.name='gift-workshop';
  const assetSources:Record<string,string>={};
  const interactables:InteractableHit[]=[];
  const jobs=new Map<string,Promise<void>>();
  const tag=pbr(0xe9dcc1,.83);
  const paper=makePbrMaps('wrapping'),cotton=makePbrMaps('paper');
  const candy=createCandy(root,definition,audio,fx,onCombo);interactables.push(candy.hit);
  const heights=supportHeights(cabin,definition),contact=contactShadows(root,definition,heights);
  const scratch=new T.Vector3();
  let opened=0,dead=false,lift=0,idle=0,hovered:string|null=null;
  const slots=definition.giftSlots.map((slot,i)=>{
    if(!scenes[definition.id].gifts.some(g=>g.id===slot.id))throw new Error('Invalid gift slot '+slot.id);
    const anchor=new T.Group();anchor.position.set(...slot.position);anchor.position.y=heights[i];anchor.rotation.y=slot.rotation??0;
    const style=i%3,maps=style===1?paper:cotton;
    const wrap=new T.MeshStandardMaterial({color:wrapColors[i],roughness:style===0?.93:.72,
      map:style===1?maps.map:null,roughnessMap:maps.roughnessMap,bumpMap:maps.bumpMap,bumpScale:.003});
    const ribbon=style===2?pbr(0xdbc596,.89):new T.MeshStandardMaterial({color:0xe1b777,metalness:.53,roughness:.36,side:T.DoubleSide});
    ribbon.emissive.setHex(0xffc680);ribbon.emissiveIntensity=0;
    const box=wrapped(i,style,wrap,ribbon,tag);
    markCasters(box);
    const height=i===5?.67:.57,tilt=[-.055,.04,-.04,.035,-.06,.045][i];
    const model=grounded(definition.createMiniature(i),height,tilt);
    model.visible=false;anchor.add(box,model);root.add(anchor);
    assetSources[slot.id]='procedural';
    interactables.push({id:slot.id,object:anchor,labelKey:'hud.gift',onInteract(){open(i);}});
    return {id:slot.id,anchor,box,model,height,tilt,ribbon,open:false,chargeAt:-1,hover:0,age:0,baseY:heights[i]};
  });
  cabin.add(root);
  const manager=new T.LoadingManager();
  manager.setURLModifier(value=>{
    if(value.startsWith('blob:')||value.startsWith('data:'))return value;
    const u=new URL(value,location.href);
    if(u.origin!==location.origin||!u.pathname.startsWith(assetPath('/models/'+definition.id+'/')))throw new Error('Non-local model dependency '+u.pathname);
    return u.href;
  });
  const loader=new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  async function load(i:number){
    const slot=slots[i],url=manifest[slot.id];
    if(!url)return;
    if(jobs.has(url))return jobs.get(url);
    const task=(async()=>{
      const response=await fetch(url,{signal:controller.signal});
      if(!response.ok)throw new Error('Model HTTP '+response.status+' '+url);
      const bytes=await response.arrayBuffer();
      let model:T.Object3D;
      if(url.endsWith('.spz')){
        const splats=new SplatMesh({fileBytes:bytes,fileName:url,raycastable:false});
        try{await splats.initialized;}catch(error){splats.dispose();throw error;}model=splats;
      }else model=(await loader.parseAsync(bytes,url.slice(0,url.lastIndexOf('/')+1))).scene;
      if(dead){releaseModel(model);return;}
      const next=grounded(model,slot.height,slot.tilt);next.visible=slot.open;next.scale.copy(slot.model.scale);
      releaseModel(slot.model);slot.model=next;slot.anchor.add(next);assetSources[slot.id]=url;
      if(slot.open)onShadowDirty?.();
    })().catch(error=>{if(!controller.signal.aborted)throw error;});
    jobs.set(url,task);return task;
  }
  function prefetch(){for(let i=0;i<slots.length;i++)if(manifest[slots[i].id])void load(i);}
  if(Object.keys(manifest).length){
    idle=typeof window.requestIdleCallback==='function'?window.requestIdleCallback(prefetch,{timeout:3500}):window.setTimeout(prefetch,1200);
  }
  function open(i:number){
    const g=slots[i];
    if(dead||!g||g.open||g.chargeAt>=0)return;
    g.chargeAt=performance.now();void load(i);
  }
  function revealGift(i:number){
    const g=slots[i];g.chargeAt=-1;g.box.rotation.z=0;g.box.scale.setScalar(1);g.ribbon.emissiveIntensity=0;
    g.open=true;g.age=0;opened++;g.model.visible=true;g.model.scale.setScalar(.001);
    g.anchor.getWorldPosition(scratch);scratch.y+=.24;fx.burst(scratch,i);
    root.worldToLocal(scratch);candy.spawn(scratch,i);audio.play('burst');
    contact.setOpened(i,1);onGift(i,opened);
  }
  return {
    interactables,assetSources,get openedCount(){return opened;},
    setHover(id:string|null){hovered=id;},
    reset(){
      hovered=null;opened=0;lift=0;candy.reset();fx.clearBursts();
      contact.setLift(0);
      for(const [i,slot] of slots.entries()){
        contact.setOpened(i,0);slot.open=false;slot.age=0;slot.chargeAt=-1;slot.hover=0;slot.ribbon.emissiveIntensity=0;slot.model.position.y=0;slot.box.rotation.z=0;slot.anchor.position.y=slot.baseY;
        slot.box.visible=true;slot.box.scale.setScalar(1);slot.box.rotation.y=0;
        slot.model.visible=false;slot.model.scale.setScalar(1);slot.model.rotation.y=0;
      }
      onShadowDirty?.();
    },
    openNext(){const i=slots.findIndex(s=>!s.open && s.chargeAt<0);if(i>=0)open(i);},
    update(dt:number,elapsed:number,gravity:boolean){
      lift=T.MathUtils.damp(lift,gravity?1:0,3.5,dt);
      contact.setLift(lift);
      const now=performance.now();
      for(let i=0;i<slots.length;i++){
        const g=slots[i];g.anchor.position.y=g.baseY+lift*(.17+.09*Math.sin(elapsed*1.7+i));
        if(!g.open){
          if(g.chargeAt>=0){
            const u=Math.min(1,(now-g.chargeAt)/320);
            const press=Math.sin(u*Math.PI*.8);
            g.box.scale.set(1+.12*press,1-.27*press,1+.12*press);
            g.box.rotation.z=.047*press*Math.sin(u*Math.PI*6);
            g.ribbon.emissiveIntensity=.18+.36*u;
            if(u>=1)revealGift(i);
          }else{
            g.hover=T.MathUtils.damp(g.hover,hovered===g.id?1:0,12,dt);
            g.box.rotation.z=.052*g.hover*Math.sin(elapsed*8+i);
            g.ribbon.emissiveIntensity=g.hover*(.095+.06*Math.sin(elapsed*4.1+i));
          }
          if(!g.open)continue;
        }
        const before=g.age;g.age+=dt;
        g.box.visible=g.age<.36;
        if(g.box.visible){g.box.scale.setScalar(Math.max(.001,1-g.age/.36));g.box.rotation.y=g.age*2.5;}
        const reveal=T.MathUtils.smoothstep(g.age,.06,.46);
        const breath=1+.012*Math.sin(elapsed*1.8+i);
        const bounce=Math.min(1,g.age/.60);
        g.model.position.y=.17*Math.sin(bounce*Math.PI)*(1-bounce);
        g.model.scale.set(reveal,reveal*breath,reveal);g.model.rotation.y=.07*Math.sin(elapsed*.9+i);
        if(before<.46 && g.age>=.46)onShadowDirty?.();
      }
      candy.update(dt,elapsed,lift);
    },
    dispose(){
      if(dead)return;dead=true;controller.abort();
      if(idle){if(typeof window.cancelIdleCallback==='function')window.cancelIdleCallback(idle);else window.clearTimeout(idle);}
      manager.abort();candy.dispose();contact.dispose();releaseModel(root);root.clear();
      for(const maps of [paper,cotton]){maps.map.dispose();maps.bumpMap.dispose();maps.roughnessMap.dispose();}
    }
  };
}
