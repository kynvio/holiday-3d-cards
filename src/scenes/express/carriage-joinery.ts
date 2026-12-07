import * as T from 'three';
import {extrude, lathe, seededRandom, Workshop, type XYZ} from '../../engine/geometry';
import type {CarriageFinishes} from './carriage-finishes';

export function surface(cols:number, rows:number, vertex:(u:number,v:number)=>XYZ){
  const p:number[]=[],uv:number[]=[],index:number[]=[];
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
    p.push(...vertex(i/cols,j/rows));uv.push(i/cols,j/rows);
    if(i<cols && j<rows){
      const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;
      index.push(a,b,c,b,d,c);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}

function aperture(w:number,bottom:number,top:number){
  const p=new T.Shape(),right=w/2, left=-right, radius=.16;
  p.moveTo(left+radius,bottom);p.lineTo(right-radius,bottom);
  p.quadraticCurveTo(right,bottom,right,bottom+radius);p.lineTo(right,top-.36);
  p.quadraticCurveTo(right,top-.035,right-.30,top-.023);
  p.quadraticCurveTo(0,top+.025,left+.30,top-.023);
  p.quadraticCurveTo(left,top-.035,left,top-.36);p.lineTo(left,bottom+radius);
  p.quadraticCurveTo(left,bottom,left+radius,bottom);p.closePath();return p;
}
function moulding(width:number,low:number,high:number,trim:number,depth:number){
  const shape=aperture(width,low,high);
  shape.holes.push(aperture(width-trim*2,low+trim,high-trim));
  return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:4});
}
function sidewall(s:Workshop,m:CarriageFinishes,side:number,z:number){
  const rot:XYZ=[0,side*Math.PI/2,0],x=side*1.68;
  const outer=new T.Shape();
  outer.moveTo(-1.282,0);outer.lineTo(1.282,0);outer.lineTo(1.282,2.50);outer.lineTo(-1.282,2.50);outer.closePath();
  outer.holes.push(aperture(2.26,.84,2.36));
  s.part('mortised walnut panorama bay',extrude(outer,.073,0),m.walnut,[x,0,z],rot);
  for(const [width,bottom,top,trim,depth] of [[2.37,.785,2.405,.043,.013],[2.28,.83,2.367,.027,.016]]) {
    s.part('rolled brass glazing bead',moulding(width,bottom,top,trim,depth),m.brass,[side*1.641,0,z],rot);
  }
  s.box('polished walnut window sill',m.walnut,[side*1.595,.806,z],[.21,.07,2.41], [0,0,0],.018);
  s.box('brass sill nosing',m.brass,[side*1.483,.812,z],[.015,.027,2.39]);
  s.part('ice ferns on window corners',new T.PlaneGeometry(2.245,1.48),m.frost,[side*1.677,1.585,z],rot);
  s.box('raised panel under sill',m.walnut,[side*1.640,.434,z],[.028,.53,2.18]);
  s.box('panel bead top',m.rubbed,[side*1.619,.689,z],[.028,.03,2.17]);
  s.box('panel bead bottom',m.rubbed,[side*1.619,.178,z],[.028,.03,2.17]);
  for(const dz of [-1.07,1.07])s.box('panel side bead',m.rubbed,[side*1.619,.433,z+dz],[.028,.535,.029]);
  // A draw-back narrows the fabric at the tie, then widens and scallops at the hem.
  const cloth=surface(14,6,(u,v)=>{
    const pinch=Math.exp(-((v-.30)**2)/.017),width=.34+.11*v-.245*pinch;
    const fluting=Math.cos(u*8*Math.PI+.34*v);
    return [side*(1.606-.044*fluting-.055*Math.sin(v*Math.PI)),.858+1.482*v+.024*fluting*(1-v)**6,
      z-1.175+u*width-.012*Math.sin(v*Math.PI)];
  });
  s.part('gathered damask drape',cloth,m.damask,[0,0,0]);
  const tieZ=z-1.092;
  s.rod('looped gold curtain cord',m.goldSilk,[side*1.505,1.329,tieZ-.088],[side*1.51,1.259,tieZ+.088],.015,6);
  s.rod('curtain cord fall',m.goldSilk,[side*1.51,1.26,tieZ+.086],[side*1.505,1.109,tieZ+.100],.008,5);
  s.drum('spun curtain tassel',m.goldSilk,[side*1.505,1.079,tieZ+.100],.014,.031,.074,[0,0,0],8);
}

function garland(s:Workshop,m:CarriageFinishes,side:number) {
  const rnd=seededRandom(701+side),p:number[]=[],uv:number[]=[];
  const row=(z:number)=>2.50-.115*(1+Math.cos(z*Math.PI/.97))*.5;
  for(let j=0;j<165;j++){
    const z=-5.94+11.88*j/164,y=row(z),sprig=(j%2===0?1:-1);
    const fromX=side*(1.235+rnd()*.024),toZ=z+sprig*(.045+rnd()*.08),toY=y-.028-rnd()*.075;
    for(let k=0;k<4;k++){
      const t=k*.17, bz=z+(toZ-z)*t,by=y+(toY-y)*t,bx=fromX-side*.024*t;
      for(const d of [-1,1]){
        p.push(bx,by,bz,bx,by+.011,bz+sprig*.005,bx-side*(.016+rnd()*.017),by-.005+d*.035,bz+sprig*.027);uv.push(0,0,0,1,1,1);
      }
    }
    if(j%5===0)s.part('filament fairy light',new T.OctahedronGeometry(1),m.glint,[fromX-side*.025,y+.008,z],[0,0,0],[.012,.018,.012]);
    if(j%22===0)s.oval('crimson rack ornament',m.russet,[fromX-side*.027,y-.042,z],[.042,.045,.042],[0,0,0],5);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  s.part('drooping fir garlands',g,m.pine,[0,0,0]);
}
function luggage(s:Workshop,m:CarriageFinishes,side:number) {
  for(const x of [1.20,1.57]){
    s.rod('rack edge rail',m.brass,[side*x,2.406,-6.04],[side*x,2.406,6.04],.022,10);
  }
  s.part('open brass diamond mesh',new T.PlaneGeometry(.38,12.0),m.weave,[side*1.39,2.402,0],[-Math.PI/2,0,0]);
  for(const z of [-5.5,-3.84,-1.28,1.28,3.84,5.5]){
    s.rod('rack cantilever',m.brass,[side*1.63,2.17,z],[side*1.20,2.40,z],.015,7);
    s.rod('rack shelf brace',m.brass,[side*1.63,2.40,z],[side*1.20,2.40,z],.015,7);
  }
  const rnd=seededRandom(883+side);
  for(let i=0;i<7;i++){
    const z=-5.14+i*1.68+rnd()*.28,parcel=(i+(side===1?1:0))%3===1;
    const h=parcel?.21:.225+rnd()*.045,w=.38+rnd()*.27, base=2.42;
    s.box(parcel?'paper wrapped hatbox':'weathered leather Gladstone case',parcel?m.kraft:m.hide,[side*1.405,base+h/2,z],[.33,h,w],[0,0,0],.032);
    for(const dz of [-.27*w,.27*w]){
      s.box('case belly strap',parcel?m.goldSilk:m.rubbed,[side*1.234,base+h*.49,z+dz],[.013,h*.93,.026]);
      s.box('strap across case crown',parcel?m.goldSilk:m.rubbed,[side*1.405,base+h+.004,z+dz],[.32,.012,.026]);
      if(!parcel)s.box('brass buckle',m.brass,[side*1.225,base+h*.62,z+dz],[.013,.041,.038]);
    }
    if(!parcel)s.rod('leather carrying grip',m.hide,[side*1.215,base+h*.74,z-w*.10],[side*1.215,base+h*.74,z+w*.10],.019,7);
  }
  garland(s,m,side);
}
function roof(s:Workshop,m:CarriageFinishes) {
  const roofPoint=(a:number,z:number,r:number,h:number):XYZ=>[r*Math.cos(a),2.34+h*Math.sin(a),z];
  const shell=surface(32,8,(u,v)=>roofPoint(Math.PI*(1-u),(v-.5)*13.2,1.72,.71));
  s.part('satin arched walnut roof',shell,m.vault,[0,0,0]);
  for(const z of [-6.47,-5.12,-3.84,-2.56,-1.28,0,1.28,2.56,3.84,5.12,6.47]){
    // Thin brass flange either side of the darker raised structural rib.
    for(const [width,dz,r,h,mat] of [[.065,0,1.689,.686,m.rubbed],[.008,.04,1.690,.684,m.brass]] as const){
      const g=surface(20,1,(u,v)=>roofPoint(Math.PI*(1-u),z+dz+(v-.5)*width,r,h));
      s.part('crown rib and brass bead',g,mat,[0,0,0]);
    }
  }
  for(const x of [-.77,.77])s.rod('longitudinal ceiling inlay',m.brass,[x,2.964,-6.48],[x,2.964,6.48],.008,6);
  for(const z of [-3.65,.27,4.08]){
    s.part('opal pendant gallery',lathe([[.085,0],[.146,.018],[.16,.041],[.127,.052],[.062,.061],[.076,.094],[.115,.119]],24),m.brass,[0,2.922,z]);
    s.part('ribbed frosted pendant glass',lathe([[.024,0],[.074,.016],[.113,.05],[.131,.093],[.129,.127],[.111,.148]],28),m.opal,[0,2.780,z]);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5,c=Math.cos(a),t=Math.sin(a);
      s.rod('glass flute chain',m.brass,[c*.055,2.794,z+t*.055],[c*.126,2.869,z+t*.126],.003,4);
    }
    s.oval('pendant acorn finial',m.brass,[0,2.771,z],[.022,.028,.022],[0,0,0],7);
  }
}
function endWall(s:Workshop,m:CarriageFinishes,sign:number) {
  const z=sign*6.46, front=sign<0;
  const outer=new T.Shape();outer.moveTo(-1.70,0);outer.lineTo(1.70,0);outer.lineTo(1.70,2.35);
  for(let j=0;j<=26;j++){const a=j*Math.PI/26;outer.lineTo(1.71*Math.cos(a),2.35+.704*Math.sin(a));}
  outer.closePath();
  if(front)outer.holes.push(aperture(1.53,.57,2.50));
  s.part('vaulted walnut bulkhead',extrude(outer,.085,0),m.walnut,[0,0,z]);
  const face=z-sign*.034;
  if(front){
    for(const [w,b,t] of [[1.67,.50,2.57],[1.55,.56,2.51]]){
      s.part('observation light brass surround',moulding(w,b,t,.031,.013),m.brass,[0,0,face]);
    }
    s.part('etched end light',new T.PlaneGeometry(1.52,1.87),m.frost,[0,1.54,face+.005]);
  }
  for(const x of [-1.22,1.22]){
    s.part('arched cabinet brass frame',moulding(.62,.27,2.26,.024,.025),m.brass,[x,0,face]);
    s.part('recessed raised moulding',moulding(.54,.31,2.22,.028,.032),m.rubbed,[x,0,face-sign*.01]);
  }
  s.box('transom crown moulding',m.rubbed,[0,2.62,face-sign*.012],[2.94,.073,.092],[0,0,0],.015);
}
export function buildJoinery(s:Workshop,m:CarriageFinishes){
  s.box('oiled plank floor',m.floor,[0,-.071,0],[3.43,.141,13.20]);
  s.box('woven crimson corridor runner',m.carpet,[0,.008,0],[1.46,.014,12.72]);
  for(const side of [-1,1]){
    for(const x of [.706,.676]){
      s.box('double gilt woven border',m.goldSilk,[side*x,.0166,0],[x===.706?.014:.007,.002,12.72]);
    }
    for(let i=0;i<5;i++)sidewall(s,m,side,(i-2)*2.56);
    for(const z of [-3.84,-1.28,1.28,3.84]){
      s.box('pilaster rib',m.brass,[side*1.59,1.64,z],[.023,1.7,.029]);
      s.rod('sconce scroll',m.brass,[side*1.59,1.70,z+.085],[side*1.47,1.84,z+.085],.018,8);
      s.part('sconce gallery',lathe([[.028,0],[.044,.017],[.054,.032],[.043,.049]],12),m.brass,[side*1.47,1.824,z+.085]);
      s.part('frosted tulip sconce',lathe([[.034,0],[.046,.026],[.041,.071],[.062,.105]],12),m.opal,[side*1.47,1.866,z+.085]);
    }
    luggage(s,m,side);
  }
  roof(s,m);endWall(s,m,-1);endWall(s,m,1);
}
