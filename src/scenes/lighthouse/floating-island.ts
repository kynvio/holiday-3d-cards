import * as T from 'three';
import { Workshop, lathe, seededRandom, type XYZ } from '../../engine/geometry';
import type { SceneBuildContext } from '../../engine/types';
import { snowyIsland, meteorBelt } from './basalt-island';
import { islandFinishes, type IslandFinishes } from './island-finishes';
import { makeBeacon } from './fresnel-lamp';
import { makeNebulaSky } from './nebula-sky';

const tau=Math.PI*2;
function arch(width:number,height:number) {
  const r=width/2, s=new T.Shape(), y=height-r;
  s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,y);s.absarc(0,y,r,0,Math.PI,false);s.closePath();
  return new T.ShapeGeometry(s,10);
}

function archedOpening(w:Workshop,m:IslandFinishes,x:number,y:number,z:number,width:number,h:number,yaw=0,door=false){
  const local=(u:number,v:number,d=0):XYZ=>[x+Math.cos(yaw)*u+Math.sin(yaw)*d,y+v,z-Math.sin(yaw)*u+Math.cos(yaw)*d];
  const r=width/2;
  w.part('recessed arch',arch(width+.19,h+.12),m.iron,local(0,-.03,-.01),[0,yaw,0]);
  w.part(door?'planked portal':'amber glazing',arch(width,h),door?m.wood:m.amber,local(0,0,.005),[0,yaw,0]);
  for(const sign of [-1,1]){
    w.rod('carved arch jamb',m.sill,local(sign*(r+.06),0,.035),local(sign*(r+.06),h-r,.035),.067,7);
    w.rod('outer sash',m.wood,local(sign*r,.015,.024),local(sign*r,h-r,.024),.025,6);
  }
  for(let j=0;j<11;j++){
    const a=j*Math.PI/11,b=(j+1)*Math.PI/11,rr=r+.055;
    w.rod('voussoir',m.sill,local(Math.cos(a)*rr,h-r+Math.sin(a)*rr,.035),local(Math.cos(b)*rr,h-r+Math.sin(b)*rr,.035),j===5?.097:.07,5);
  }
  if(!door) {
    w.rod('sash vertical',m.wood,local(0,0,.035),local(0,h,.035),.03,5);
    for(const level of [.37,.72])w.rod('sash crosspiece',m.wood,local(-r,h*level,.035),local(r,h*level,.035),.025,5);
  } else {
    for(let k=-3;k<=3;k++){
      const u=k*r/4;w.rod('oak door seam',m.iron,local(u,.07,.018),local(u,h-r+.44*Math.sqrt(Math.max(0,r*r-u*u)),.018),.009,4);
    }
    w.oval('doorknob',m.bronze,local(r*.68,.58,.075),[.06,.06,.06]);
  }
  w.box('stone sill',m.sill,local(0,-.025,.065),[width+.28,.12,.22],[0,yaw,0],.014);
}

function wreath(w:Workshop,m:IslandFinishes,p:XYZ,r:number){
  w.ring('evergreen door wreath',m.needles,p,r,r*.17,[0,0,0],22);
  for(let k=0;k<20;k++){
    const a=k*tau/20, x=p[0]+Math.cos(a)*r,y=p[1]+Math.sin(a)*r;
    w.oval('holly leaf',m.needles,[x,y,p[2]+.015],[r*.10,r*.29,r*.12],[0,.3,a-.8],6);
    if(k%3===0)w.oval('holly fruit',m.berries,[x,y,p[2]+.055],[r*.10,r*.10,r*.10],[0,0,0],6);
  }
  for(const sign of [-1,1])w.oval('velvet ribbon bow',m.berries,[p[0]+sign*r*.16,p[1]+r,p[2]+.064],[r*.23,r*.13,r*.15],[0,0,sign*.35],7);
}

function brassSconce(w:Workshop,m:IslandFinishes,x:number,y:number,z:number,k=1){
  w.drum('lantern plate',m.iron,[x,y+.03*k,z],.18*k,.13*k,.1*k,[0,Math.PI/4,0],4);
  w.drum('illuminated lantern panes',m.amber,[x,y+.27*k,z],.18*k,.11*k,.37*k,[0,Math.PI/4,0],4);
  w.drum('lantern cap',m.iron,[x,y+.51*k,z],.055*k,.246*k,.16*k,[0,Math.PI/4,0],4);
  w.oval('lantern finial',m.bronze,[x,y+.62*k,z],[.043*k,.08*k,.043*k],[0,0,0],8);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4,dx=Math.cos(a),dz=Math.sin(a);
    w.rod('lantern corner strip',m.bronze,[x+dx*.11*k,y+.06*k,z+dz*.11*k],[x+dx*.18*k,y+.46*k,z+dz*.18*k],.014*k,5);
  }
}

function keeperHouse(w:Workshop,m:IslandFinishes) {
  const x=-1.32,z=1.0,width=4.0,depth=2.59,wall=2.34,eave=2.41,rise=1.38;
  const front=z+depth/2;
  w.box('cottage foundation',m.sill,[x,.20,z],[width+.14,.48,depth+.14],[0,0,0],.06);
  w.box('fieldstone keeper house',m.masonry,[x,wall/2+.10,z],[width,wall,depth],[0,0,0],.055);
  const gableShape=new T.Shape();
  gableShape.moveTo(-depth*.5,0);gableShape.lineTo(depth*.5,0);gableShape.lineTo(0,rise);gableShape.closePath();
  for(const sign of [-1,1]){
    const g=new T.ShapeGeometry(gableShape);
    w.part('stone gable end',g,m.masonry,[x+sign*width*.5,eave,z],[0,sign*Math.PI/2,0]);
  }
  function roof(cx:number,cy:number,cz:number,ww:number,half:number,hh:number){
    const angle=Math.atan2(hh,half),s=Math.hypot(hh,half);
    for(const sign of [-1,1]){
      w.box('slate roof and exposed fascia',m.slate,[cx,cy+hh*.5,cz+sign*half*.5],[ww,.17,s],[sign*angle,0,0]);
      w.box('wind-scoured snow on the slate roof',m.roofSnow,[cx,cy+hh*.5+.089,cz+sign*half*.5],[ww+.06,.09,s+.08],[sign*angle,0,0],.035);
      w.box('copper gutter',m.bronze,[cx,cy-.015,cz+sign*half],[ww+.11,.085,.07]);
    }
  }
  roof(x,eave,z,width+.45,depth/2+.22,rise);
  for(const xx of [x-1.35,x+.67]){
    w.box('rebated chimney masonry',m.masonry,[xx,3.62,z-.36],[.42,1.57,.47],[0,0,0],.018);
    w.box('chimney pot coping',m.sill,[xx,4.44,z-.36],[.52,.12,.57]);
    w.box('snow on chimney',m.snow,[xx,4.51,z-.36],[.54,.055,.58]);
    for(const dd of [-.10,.10])w.drum('twin chimney flue',m.iron,[xx+dd,4.62,z-.36],.075,.085,.2,[0,0,0],10);
  }
  for(const xx of [x-1.03,x+.78]){
    w.box('dormer front',m.wood,[xx,3.03,z+.92],[.84,.66,.61]);
    archedOpening(w,m,xx,2.81,z+1.231,.51,.49);
    for(const sign of [-1,1]) {
      const q=-sign*Math.atan2(.4,.52);
      w.box('dormer cross-gable roof',m.slate,[xx+sign*.26,3.47,z+1.02],[.70,.085,.76],[0,0,q]);
      w.box('snow on dormer',m.roofSnow,[xx+sign*.26,3.53,z+1.02],[.70,.068,.80],[0,0,q]);
    }
    // Cross-gable peak faces the lane.
    const shape=new T.Shape();shape.moveTo(-.51,0);shape.lineTo(.51,0);shape.lineTo(0,.41);shape.closePath();
    w.part('front dormer pediment',new T.ShapeGeometry(shape),m.sill,[xx,3.25,z+1.26]);
    for(const sign of [-1,1])w.rod('snow-capped verge board',m.snow,[xx,3.70,z+1.31],[xx+sign*.55,3.25,z+1.31],.06,7);
  }
  archedOpening(w,m,x-1.04,.65,front+.025,.66,1.08);
  archedOpening(w,m,x+.62,.26,front+.038,.86,1.64,0,true);
  archedOpening(w,m,x-width/2-.036,.68,z+.10,.68,1.05,-Math.PI/2);
  archedOpening(w,m,x+width/2+.036,.71,z-.15,.61,1.04,Math.PI/2);
  archedOpening(w,m,x-.65,.67,z-depth/2-.025,.64,1.08,Math.PI);
  wreath(w,m,[x+.62,1.48,front+.105],.215);
  for(const s of [-1,1])brassSconce(w,m,x+.62+s*.74,1.17,front+.16,.64);
  for(let i=0;i<4;i++){
    w.box('stone entry stair',m.sill,[x+.62,.19-i*.049,front+.16+i*.14],[1.34+i*.09,.16,.42],[0,0,0],.03);
  }
  const rnd=seededRandom(8827);
  for(let i=0;i<59;i++){
    const t=i/58,u=(t-.5)*(width+.22),v=eave-.11-.18*Math.abs(Math.sin(t*Math.PI*3));
    w.oval('garland on the cottage eaves',m.needles,[x+u,v,front+.18],[.09,.08,.08],[0,0,rnd()*.9],6);
    if(i%3===0)w.oval('garland berries',i%2?m.berries:m.amber,[x+u,v-.044,front+.235],[.031,.031,.031],[0,0,0],6);
    if(i%4===0)w.drum('ice on roof drip edge',m.snow,[x+u,eave-.11,front+.21],.03,.003,.12+rnd()*.17,[0,0,.07],5);
  }
}

function makeNamePlate() {
  const c=document.createElement('canvas');c.width=512;c.height=108;
  const g=c.getContext('2d')!, texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const mesh=new T.Mesh(new T.PlaneGeometry(1.74,.37),new T.MeshStandardMaterial({map:texture,metalness:.25,roughness:.49}));
  function setNewYear(enabled:boolean) {
    g.fillStyle='#282e2c';g.fillRect(0,0,c.width,c.height);
    g.strokeStyle='#bc965c';g.lineWidth=4;g.strokeRect(6,7,500,94);g.lineWidth=1;g.strokeRect(12,12,488,84);
    g.fillStyle='#e4bd7c';g.textAlign='center';g.textBaseline='middle';
    // The engraved ship name and serial are the same in both interface languages.
    g.font='bold 35px Georgia, serif';g.fillText('KYNVIO · BEACON '+(enabled?'2027':'26'),256,56,456);
    for(const a of [19,493])for(const b of [20,88]){g.beginPath();g.arc(a,b,2.7,0,tau);g.fill();}
    texture.needsUpdate=true;
  }
  setNewYear(false);return {mesh,setNewYear};
}

/** Survey lines for the tapered masonry. The host exchanges the invisible
 * material for its blueprint ink when it encounters an explicit edges layer. */
function towerSurvey(x:number,z:number,base:number,h:number,r0:number,r1:number) {
  const vertices:number[]=[];
  function at(t:number,a:number){
    const r=T.MathUtils.lerp(r0,r1,t)+.013;
    vertices.push(x+r*Math.sin(a),base+t*h,z+r*Math.cos(a));
  }
  for(let i=0;i<12;i++){const a=.13+tau*i/12;at(0,a);at(1,a);}
  for(const t of [0,.125,.25,.5,.75,.875,1]){
    for(let j=0;j<64;j++){at(t,tau*j/64);at(t,tau*(j+1)/64);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  const lines=new T.LineSegments(g,new T.LineBasicMaterial({visible:false}));
  lines.name='beacon masonry survey';lines.userData.wireframeMode='edges';return lines;
}

export function buildIsland(_ctx:SceneBuildContext){
  const m=islandFinishes(),w=new Workshop(),x=1.31,z=-.46;
  const towerBase=.13, towerHeight=7.86, r0=1.72,r1=1.15;
  w.drum('weathered striped brick lighthouse',m.tower,[x,towerBase+towerHeight/2,z],r1,r0,towerHeight,[0,.13,0],64);
  w.part('lower plinth',lathe([[1.78,0],[1.81,.10],[1.79,.35],[1.71,.39],[1.69,.49]],48),m.masonry,[x,.08,z]);
  for(const [ya,yaw] of [[1.02,.55],[3.19,.4],[5.62,.46],[3.44,2.15],[5.76,-1.96],[1.32,3.2]]){
    const r=r0+(r1-r0)*((ya-towerBase)/towerHeight);
    archedOpening(w,m,x+Math.sin(yaw)*(r+.02),ya,z+Math.cos(yaw)*(r+.02),.48,.90,yaw);
  }
  keeperHouse(w,m);
  for(const [px,pz] of [[-4.9,2.36],[4.85,2.68],[-3.45,-2.6],[3.95,-2.28]]){
    w.part('cast lamp standard',lathe([[.20,-.20],[.22,.04],[.16,.13],[.12,.25],[.092,.29],[.069,1.11],[.10,1.16],[.052,1.32],[.072,1.55]],12),m.iron,[px,0,pz]);
    brassSconce(w,m,px,1.53,pz,1.18);
  }
  // Roped stanchions outline the crest of the snowbound path.
  for(let side=0;side<2;side++){
    const pegs:XYZ[]=[];
    for(let i=0;i<6;i++){
      const px=side===0?-4.44+i*.56:1.28+i*.55,pz=3.20+.26*Math.sin(i*.57);
      w.part('moorland path bollard',lathe([[.092,-.14],[.095,.03],[.062,.10],[.048,.40],[.075,.44],[.045,.52]],8),m.wood,[px,0,pz]);
      pegs.push([px,.40,pz]);
    }
    for(let i=1;i<pegs.length;i++){
      const a=pegs[i-1],b=pegs[i],mid:XYZ=[(a[0]+b[0])/2,.26,(a[2]+b[2])/2];
      w.rod('sagging rope',m.bronze,a,mid,.018,5);w.rod('sagging rope',m.bronze,mid,b,.018,5);
    }
  }
  const lamp=makeBeacon(w,m,[x,9.02,z]), land=snowyIsland(m), sky=makeNebulaSky();
  const belt=meteorBelt(lamp.sweep.matrixWorld,lamp.glint);
  const plate=makeNamePlate(), yaw=.56;
  plate.mesh.rotation.y=yaw;plate.mesh.position.set(x+Math.sin(yaw)*1.52,4.67,z+Math.cos(yaw)*1.52);
  const buildings=w.build('keeper cottage, beacon and lantern gallery');
  const group=new T.Group();group.name='the snowbound station';group.add(land.group,buildings,plate.mesh,lamp.rotor,lamp.glass,lamp.sweep,towerSurvey(x,z,towerBase,towerHeight,r0,r1));
  // A warm key on the cottage gives its window recesses a readable silhouette against the cold cliff.
  const key=new T.DirectionalLight(0xffdfb1,1.38);key.position.set(-6,8,11);group.add(key);
  const rim=new T.DirectionalLight(0x91c5df,1.16);rim.position.set(4,-2,-7);group.add(rim);
  const porch=new T.PointLight(0xffab51,11,4.8,2);porch.position.set(-.67,1.38,3.15);group.add(porch);
  let angle=0, drift=1, sweepAngle=.32, wasVisible=false;
  return {group,sky:sky.sky,ring:belt.ring,lanternGlass:lamp.glass,setNewYear:plate.setNewYear,setLampTone:lamp.setLampTone,dispose:sky.dispose,
    update(dt:number,elapsed:number,gravity:boolean) {
      lamp.updateTone(dt);
      drift=T.MathUtils.damp(drift,gravity?7.8:1,2.5,dt);angle+=dt*.011*drift;belt.band.rotation.y=angle;
      if(group.visible) {
        if(!wasVisible) sweepAngle=.32;
        sweepAngle+=dt*.05;
      }
      lamp.sweep.rotation.y=sweepAngle;
      lamp.rotor.rotation.y=sweepAngle;
      wasVisible=group.visible;
      for(let i=0;i<land.rockShards.children.length;i++){
        const shard=land.rockShards.children[i];
        shard.position.y=shard.userData.restHeight+.14*Math.sin(elapsed*.49+i*1.91);
        shard.rotation.y=elapsed*.032+i;
      }
    }};
}
