import * as T from 'three';
import { lathe, seededRandom, Workshop, type XYZ } from '../../engine/geometry';
import type { RoomFinishes } from './interior-finishes';

export function board(batch:Workshop,m:T.Material,pos:XYZ,size:XYZ,rotation:XYZ=[0,0,0]){
  const geometry=new T.BoxGeometry(...size);
  const p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;
  const lengths=[...size];
  const phase=pos[0]*.157+pos[1]*.23+pos[2]*.418;
  for(let i=0;i<p.count;i++){
    const normal=[n.getX(i),n.getY(i),n.getZ(i)],point=[p.getX(i),p.getY(i),p.getZ(i)];
    const axes=[0,1,2].filter(a=>Math.abs(normal[a])<.5).sort((a,b)=>lengths[b]-lengths[a]);
    uv.setXY(i,point[axes[0]]/3.6+phase,point[axes[1]]/.72+phase*1.4);
  }
  batch.part('hand-planed timber',geometry,m,pos,rotation);
}
function tatamiMat(s:Workshop,m:RoomFinishes,x0:number,x1:number,z0:number,z1:number){
  const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2,geo=new T.BoxGeometry(w,.035,d);
  const u=geo.attributes.uv,n=geo.attributes.normal,pos=geo.attributes.position;
  for(let i=0;i<u.count;i++)if(n.getY(i)>.9)u.setXY(i,(pos.getX(i)+x)*.82,(pos.getZ(i)+z)*1.45);
  s.part('woven igusa',geo,m.tatami,[x,.0275,z]);
  for(const sx of [x0+.022,x1-.022])s.box('linen selvage',m.binding,[sx,.046,z],[.044,.007,d]);
}
export function shell(s:Workshop,m:RoomFinishes){
  // Four sets of planks frame the pit. There is no timber face across the irori.
  for(let i=0;i<26;i++){
    const x=-5.5+(i+.5)*11/26,w=11/26-.006;
    for(const [a,b] of Math.abs(x)<1.31?[[-5,-1.70],[.50,5]]:[[-5,5]]){
      const joint=a+(b-a)*(.31+.27*((i*7)%11)/10);
      for(const [low,high] of [[a,joint],[joint,b]])board(s,m.wood,[x,-.066,(low+high)/2],[w,.13,high-low-.004]);
    }
  }
  for(const [a,b] of [[-3.95,-1.10],[1.10,3.95]]){
    tatamiMat(s,m,a,b,-3.35,-.60);tatamiMat(s,m,a,b,-.60,3.52);
  }
  tatamiMat(s,m,-1.1,1.1,-3.35,-1.70);tatamiMat(s,m,-1.1,1.1,.50,3.52);
  for(const z of [-3.32,3.49])s.box('brocade edging',m.binding,[0,.047,z],[7.9,.006,.062]);
  for(const sign of [-1,1]){
    s.box('clay and hemp infill',m.plaster,[sign*5.53,2.34,0],[.15,4.7,10.08]);
    for(let j=0;j<24;j++)board(s,m.wood,[sign*5.409,.546,-4.8+j*.419],[.09,1.08,.413]);
    board(s,m.blackwood,[sign*5.39,1.12,0],[.15,.10,10]);
    board(s,m.wood,[sign*5.38,4.36,0],[.25,.34,10]);
    for(const z of [-4.89,-2.5,0,2.45,4.86])board(s,m.wood,[sign*5.32,2.27,z],[.29,4.53,.29]);
    for(const y of [.18,1.65,3.76])board(s,m.blackwood,[sign*5.415,y,0],[.13,.072,10]);
  }
  // A continuous sooted backing seals the join between the ceiling boards.
  s.box('continuous backing above the cedar ceiling',m.blackwood,[0,4.82,0],[11.30,.12,10.24]);
  for(let i=0;i<27;i++)board(s,m.blackwood,[-5.38+i*.414,4.72,0],[.408,.12,10.16]);
  for(const z of [-4.91,-2.8,-.6,1.64,4.86]){
    board(s,m.wood,[0,4.53,z],[11.12,.27,.24]);
    for(const sign of [-1,1])board(s,m.blackwood,[sign*5.01,4.37,z],[.78,.15,.27]);
  }
  for(const x of [-3.4,0,3.4])board(s,m.blackwood,[x,4.62,0],[.095,.085,10.1]);
  // A continuous ranma above the doors. The long lintel anchors all three lanterns.
  for(const z of [-4.94,4.96]){
    s.box('transom washi',m.shoji,[0,4.14,z],[10.93,.64,.056]);
    for(let i=0;i<=25;i++)board(s,m.blackwood,[-5.48+i*.438,4.14,z+(-Math.sign(z)*.07)],[.046,.67,.07]);
    for(const y of [3.81,4.10,4.48])board(s,m.blackwood,[0,y,z],[11.05,.095,.21]);
    for(const x of [-5.35,5.35])board(s,m.wood,[x,1.94,z],[.25,3.88,.27]);
  }
  // Exterior-facing side of the room remains articulated from the mountain orbit.
  for(const sg of [-1,1]){
    s.box('rear wall clay',m.plaster,[sg*3.50,1.94,5.01],[3.96,3.76,.14]);
    for(const y of [.2,1.11,2.91,3.62])board(s,m.wood,[sg*3.49,y,4.89],[3.92,.10,.10]);
    for(const xx of [1.64,3.5,5.28])board(s,m.wood,[sg*xx,1.93,4.89],[.11,3.74,.13]);
  }
}
export function shoji(m:RoomFinishes){
  const s=new Workshop(),width=1.345;
  s.box('washi screen',m.shoji,[0,2.23,0],[width,3.16,.095]);
  for(let j=0;j<7;j++)board(s,m.wood,[-width/2+(j+.5)*width/7,.35,0],[width/7-.009,.70,.13]);
  for(const x of [-width/2,width/2])board(s,m.blackwood,[x,1.89,0],[.11,3.81,.17]);
  for(const y of [.09,.69,3.78])board(s,m.wood,[0,y,0],[width,.11,.17]);
  for(let i=1;i<3;i++)board(s,m.blackwood,[-width/2+i*width/3,2.20,0],[.036,3.05,.143]);
  for(let i=1;i<7;i++)board(s,m.blackwood,[0,.69+i*.441,0],[width,.034,.15]);
  return s.build('sliding cedar kumiko');
}
export function stand(s:Workshop,m:RoomFinishes,x:number,z:number,w:number,d:number,y:number){
  board(s,m.wood,[x,y-.063,z],[w,.126,d]);
  for(const sign of [-1,1]){
    board(s,m.blackwood,[x,y-.17,z+sign*(d/2-.13)],[w-.16,.12,.07]);
    for(const side of [-1,1])board(s,m.wood,[x+sign*(w/2-.135),y/2-.05,z+side*(d/2-.13)],[.14,y-.1,.14]);
  }
}
export function andon(s:Workshop,m:RoomFinishes,x:number,z:number,y:number,sc:number){
  const box=(mat:T.Material,ox:number,oy:number,oz:number,w:number,h:number,d:number)=>s.box('andon joinery',mat,[x+ox*sc,y+oy*sc,z+oz*sc],[w*sc,h*sc,d*sc]);
  box(m.blackwood,0,.06,0,.64,.12,.55);box(m.shade,0,.72,0,.49,1.06,.41);
  for(const yy of [.20,1.25,1.34])box(m.blackwood,0,yy,0,.60,.047,.53);
  for(const sx of [-1,1])for(const sz of [-1,1])box(m.blackwood,sx*.26,.76,sz*.223,.047,1.53,.047);
  box(m.blackwood,0,.64,.219,.50,.024,.023);
  box(m.blackwood,0,1.38,0,.04,.05,.49);
}
export function library(s:Workshop,m:RoomFinishes){
  const r=seededRandom(286);
  // The shelf is turned toward the three-quarter view. Local +z is the display face.
  const bin=new Workshop();
  for(const x of [-.94,.94])board(bin,m.wood,[x,1.59,0],[.13,3.18,.61]);
  board(bin,m.blackwood,[0,1.58,-.265],[1.89,3.12,.12]);
  for(let j=0;j<5;j++){
    const y=.16+j*.72;board(bin,m.wood,[0,y,0],[2.02,.094,.7]);
    if(j%2===0){
      for(let i=0;i<7;i++){
        const width=.81+r()*.28,ox=.06*r()-.22,oy=y+.084+i*.047;
        bin.box('laid paper folio',m.ivory,[ox,oy,.04],[width,.040,.42],[0,(r()-.5)*.15,0]);
        if(i%2===0)bin.box('indigo binding',m.ink,[ox,oy+.021,.04],[width+.02,.008,.43]);
      }
    }else for(let k=0;k<4;k++){
      const x=-.58+k*.36;
      bin.drum('rolled xuan paper',m.paper,[x,y+.128,.04],.080,.080,.45,[Math.PI/2,.02*r(),0],12);
      bin.drum('hollow scroll core',m.clay,[x,y+.128,.268],.023,.023,.009,[Math.PI/2,0,0],12);
      bin.ring('rolled paper spiral',m.clay,[x,y+.128,.270],.056,.0025,[0,0,0],16);
    }
  }
  const g=bin.build('scriptorium cubbies');
  g.scale.set(.80,.94,.86);g.position.set(-5.07,.01,-1.64);g.rotation.y=1.27;
  // Fold the joinery into the room material batches.
  g.updateMatrix();
  for(const node of g.children)if(node instanceof T.Mesh){
    node.geometry.applyMatrix4(g.matrix);s.part('scriptorium',node.geometry,node.material,[0,0,0]);
  }
}
export function pottery(s:Workshop,m:T.Material,pos:XYZ,r:number,h:number,shape:'vase'|'jar'|'cup'){
  const profile:XYZ[]=[]; // radius, elevation and unused depth, in normalized units
  if(shape==='vase')profile.push([.66,0,0],[.68,.05,0],[.87,.13,0],[1,.41,0],[.90,.67,0],[.48,.83,0],[.40,.95,0],[.56,.98,0],[.55,1,0],[.43,1,0]);
  else if(shape==='jar')profile.push([.75,0,0],[.93,.05,0],[1,.16,0],[.96,.75,0],[.82,.85,0],[.76,.92,0],[.79,.96,0],[.74,1,0],[0,1,0]);
  else profile.push([.4,0,0],[.46,.10,0],[.76,.33,0],[.98,.81,0],[1,1,0],[.94,1,0],[.84,.74,0],[.63,.35,0],[.32,.21,0],[0,.21,0]);
  s.part('wheel-thrown vessel',lathe(profile.map(([rad,y])=>[r*rad,h*y]),16),m,pos);
}
export function scrollPanel(m:RoomFinishes,painting:T.Texture){
  const s=new Workshop();
  s.box('brocade mount',m.clay,[0,-1.18,0],[1.12,2.36,.034]);
  for(const y of [0,-2.36]){
    s.drum('turned scroll roller',m.blackwood,[0,y,.005],.036,.036,1.26,[0,0,Math.PI/2],12);
    for(const side of [-1,1])s.drum('roller finial',m.brass,[side*.638,y,.005],.047,.047,.055,[0,0,Math.PI/2],10);
  }
  s.rod('braided hanging cord',m.ink,[-.50,0,0],[0,.23,0],.009,6);s.rod('braided hanging cord',m.ink,[0,.23,0],[.50,0,0],.009,6);
  const group=s.build('seasonal ink scroll'),mat=new T.MeshStandardMaterial({map:painting,roughness:.96,emissiveMap:painting,emissive:'#584936',emissiveIntensity:.22});
  const image=new T.Mesh(new T.PlaneGeometry(.976,1.78),mat);image.position.set(0,-1.21,.021);group.add(image);
  return {group,mat};
}
