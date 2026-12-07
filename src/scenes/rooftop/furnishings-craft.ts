import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lathe, roundedBox, seededRandom, type XYZ } from '../../engine/geometry';
import { makePbrMaps } from '../../engine/procedural-textures';
import { t } from '../../config/i18n';
import type { Locale } from '../../engine/types';

export type V = XYZ;
export const tau = Math.PI * 2;
type Stock = Map<T.Material,T.BufferGeometry[]>;
const zero:V=[0,0,0], one:V=[1,1,1];
function transform(p:V, r:V, s:V) {
  return new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...s));
}

// Bake rigid joinery, textiles and metalwork by finish. Decorative colors travel with the vertices.
export class Parts {
  constructor(private stock:Stock=new Map(), private frame=new T.Matrix4()) {}
  at(p:V, r:V=zero, s:V=one) { return new Parts(this.stock,this.frame.clone().multiply(transform(p,r,s))); }
  put(geo:T.BufferGeometry,mat:T.Material,color:number,p:V=zero,r:V=zero,s:V=one) {
    geo.applyMatrix4(this.frame.clone().multiply(transform(p,r,s)));
    const g=geo.index?geo.toNonIndexed():geo;
    if(g!==geo)geo.dispose();
    g.clearGroups();
    for(const name of Object.keys(g.attributes))if(!['position','normal','uv'].includes(name))g.deleteAttribute(name);
    const rgb=new T.Color(color),n=g.attributes.position.count,ink=new Float32Array(n*3);
    for(let i=0;i<n;i++){ink[3*i]=rgb.r;ink[3*i+1]=rgb.g;ink[3*i+2]=rgb.b;}
    g.setAttribute('color',new T.BufferAttribute(ink,3));
    if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(n*2),2));
    if(!g.attributes.normal)g.computeVertexNormals();
    const bin=this.stock.get(mat)??[];
    bin.push(g);this.stock.set(mat,bin);
  }
  box(m:T.Material,c:number,p:V,s:V,r:V=zero,radius=0) {
    const geo=radius?roundedBox(...s,radius):new T.BoxGeometry(...s);
    if(m.name==='sawn walnut' && s[0]>s[1]*1.35){
      const uv=geo.attributes.uv;
      for(let i=0;i<uv.count;i++){const u=uv.getX(i),v=uv.getY(i);uv.setXY(i,v,u);}
    }
    this.put(geo,m,c,p,r);
  }
  rod(m:T.Material,c:number,a:V,b:V,rad:number,count=6) {
    const v=new T.Vector3(...b).sub(new T.Vector3(...a)),len=v.length();
    const geo=new T.CylinderGeometry(rad,rad,len,count,1,false);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
    this.put(geo,m,c,[(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5]);
  }
  sphere(m:T.Material,c:number,p:V,s:V,r:V=zero,seg=9) {
    this.put(new T.SphereGeometry(1,seg,Math.max(4,Math.floor(seg*.62))),m,c,p,r,s);
  }
  spun(m:T.Material,c:number,p:V,profile:[number,number][],seg=18,r:V=zero) {this.put(lathe(profile,seg),m,c,p,r);}
  ring(m:T.Material,c:number,p:V,rad:number,wire:number,r:V=zero,seg=18) {this.put(new T.TorusGeometry(rad,wire,4,seg),m,c,p,r);}
  tube(m:T.Material,c:number,points:V[],radius:number,n=12) {
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    this.put(new T.TubeGeometry(path,n,radius,5,false),m,c);
  }
  build(name:string) {
    const group=new T.Group();group.name=name;
    for(const [material,parts] of this.stock){
      const geo=mergeGeometries(parts);
      if(!geo)throw new Error('Cannot assemble '+name);
      parts.forEach(p=>p.dispose());
      const mesh=new T.Mesh(geo,material);mesh.name=name+' / '+material.name;
      mesh.receiveShadow=true;group.add(mesh);
    }
    this.stock.clear();return group;
  }
}

function canvas(width:number,height:number) {
  const element=document.createElement('canvas');element.width=width;element.height=height;
  const ctx=element.getContext('2d');
  if(!ctx)throw new Error('Canvas 2D unavailable for rooftop materials');
  return {element,ctx};
}
function texture(source:HTMLCanvasElement){
  const tex=new T.CanvasTexture(source);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

// A silver-fir spray is painted once. Its bifurcating twigs run along a curved 3D branch.
function firSpray() {
  const {element,ctx}=canvas(192,256),rnd=seededRandom(6503);
  function stroke(x:number,y:number,ex:number,ey:number,color:string,width:number) {
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();
  }
  stroke(96,253,94,11,'#675744',3);
  for(let i=0;i<24;i++){
    const y=242-i*9.5;
    for(const sign of [-1,1]){
      const w=(20+55*Math.sin(i/27*Math.PI))*(.85+rnd()*.15);
      const z=y-22-rnd()*15;
      stroke(96,y,96+sign*w,z,'#676e57',2.1);
      for(let j=0;j<16;j++){
        const f=j/16,x=96+sign*w*f,b=y+(z-y)*f,L=(1-f*.7)*(11+10*rnd());
        stroke(x,b,x+sign*(3+L*.74),b-L*.92,rnd()>.58?'#b4ba9d':'#708775',1.4+rnd()*.9);
        stroke(x,b,x+sign*L,b+L*.26,rnd()>.7?'#889984':'#4c6959',1.4+rnd()*.8);
      }
    }
  }
  return texture(element);
}

function tartan() {
  const {element,ctx}=canvas(256,256);ctx.fillStyle='#dbcaab';ctx.fillRect(0,0,256,256);
  for(const vertical of [false,true]){
    ctx.save();if(vertical){ctx.translate(256,0);ctx.rotate(Math.PI/2);}
    for(let j=0;j<2;j++){
      for(const [offset,thickness,tint] of [[9,16,'#8a5847'],[30,2,'#754a3d'],[74,7,'#8d8770'],[86,2,'#555f54']] as const){
        ctx.globalAlpha=.72;ctx.fillStyle=tint;ctx.fillRect(0,j*128+offset,256,thickness);
      }
    }
    for(let i=0;i<256;i+=3){ctx.globalAlpha=.17;ctx.fillStyle=i%2?'#47382c':'#fff9d4';ctx.fillRect(0,i,256,1);}
    ctx.restore();
  }
  const tex=texture(element);tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex;
}

// Continuous long grain for single boards; every moulding has its own physical seam.
function timber(){
  const {element,ctx}=canvas(256,512),relief=canvas(256,512),rnd=seededRandom(6722);
  const ink=ctx.createImageData(256,512),bumps=relief.ctx.createImageData(256,512);
  for(let y=0;y<512;y++)for(let x=0;x<256;x++){
    const knotX=x-158,knotY=(y-162)*.32,knot=Math.exp(-(knotX*knotX*.0019+knotY*knotY*.005));
    const v=x+3*Math.sin(y*.010+x*.046)+.91*Math.sin(y*.022+x*.17)+12*knot*Math.sin(knotY*.16);
    const fiber=Math.cos(v*2.18+.8*Math.sin(y*.013)),pore=Math.sin(v*.79+Math.sin(y*.016));
    const early=Math.sin(v*.12+2.45*Math.sin(v*.018));
    const change=6*early+3.6*fiber+4.7*pore+(rnd()-.5)*12-13*knot;
    const j=(y*256+x)*4;
    ink.data.set([134+change,108+change*.91,80+change*.81,255],j);
    const h=155+pore*13+fiber*5;bumps.data.set([h,h,h,255],j);
  }
  ctx.putImageData(ink,0,0);relief.ctx.putImageData(bumps,0,0);
  for(let j=0;j<76;j++){
    const x=rnd()*256,y=rnd()*512,len=3+rnd()**3*63;
    ctx.strokeStyle='rgba(54,39,22,.25)';ctx.lineWidth=.45+rnd()*.6;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+.9,y+len*.5,x+.4,y+len);ctx.stroke();
  }
  const map=texture(element),bumpMap=new T.CanvasTexture(relief.element);
  return {map,bumpMap,roughnessMap:bumpMap};
}

export function createFinishes(){
  function standard(name:string,opts:T.MeshStandardMaterialParameters){const m=new T.MeshStandardMaterial({vertexColors:true,...opts});m.name=name;return m;}
  const wood=standard('sawn walnut',{...timber(),color:new T.Color(1.08,.99,.88),roughness:.83,bumpScale:.004});
  const stone=standard('coursed limestone',{...makePbrMaps('paintedStone'),roughness:.92,bumpScale:.024});
  const matte=standard('paint and wool',{side:T.DoubleSide,roughness:.89});
  const metal=standard('hand-polished metal',{roughness:.82,metalness:.72,envMapIntensity:1.08,side:T.DoubleSide});
  const patina=makePbrMaps('brass');
  patina.map.dispose();
  metal.bumpMap=patina.bumpMap;metal.roughnessMap=patina.roughnessMap;metal.bumpScale=.0016;
  const plaid=standard('woven tartan',{map:tartan(),roughness:.96,side:T.DoubleSide});
  const fir=standard('fir needles',{map:firSpray(),alphaTest:.28,side:T.DoubleSide,roughness:.91});
  const glow=new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(2.6,1.85,1.15),toneMapped:true});glow.name='filaments';
  return {wood,stone,matte,metal,plaid,fir,glow};
}
export type FinishSet=ReturnType<typeof createFinishes>;

export function posterArt(){
  const {element,ctx}=canvas(384,540),tex=texture(element);
  const title:Record<Locale,string>={en:'KYNVIO · WINTER REEL',zh:'KYNVIO · 冬夜胶片'};
  function draw(locale:Locale){
    ctx.fillStyle='#cfac72';ctx.fillRect(0,0,384,540);
    ctx.fillStyle='#25413e';ctx.fillRect(14,14,356,512);
    ctx.strokeStyle='#d8b673';ctx.lineWidth=2;ctx.strokeRect(21,21,342,498);
    ctx.fillStyle='#e3c595';ctx.textAlign='center';ctx.font='bold 22px Georgia, serif';ctx.fillText(title[locale],192,67);
    ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(45,84);ctx.lineTo(339,84);ctx.stroke();
    ctx.fillStyle='#35534c';ctx.fillRect(34,108,316,268);
    ctx.fillStyle='#e9c389';ctx.beginPath();ctx.arc(254,179,48,0,tau);ctx.fill();
    const rnd=seededRandom(582);
    for(let row=0;row<3;row++){
      const floor=286+row*45;ctx.fillStyle=['#879381','#586f62','#293d36'][row];
      for(let x=34;x<345;){
        const w=Math.min(18+rnd()*42,350-x),h=rnd()*41;
        ctx.beginPath();ctx.moveTo(x,floor);ctx.lineTo(x,floor-h);ctx.lineTo(x+w*.45,floor-h-16);ctx.lineTo(x+w,floor-h);ctx.lineTo(x+w,floor);ctx.fill();
        x+=w-1;
      }
    }
    // Art Deco stone spire, clock lancets and reflected moonlight in the lower cut.
    ctx.fillStyle='#1b302e';ctx.beginPath();ctx.moveTo(82,355);ctx.lineTo(82,243);ctx.lineTo(88,243);
    ctx.lineTo(88,214);ctx.lineTo(98,202);ctx.lineTo(103,167);ctx.lineTo(108,202);
    ctx.lineTo(119,214);ctx.lineTo(119,242);ctx.lineTo(125,242);ctx.lineTo(125,355);ctx.fill();
    ctx.fillStyle='#e1bc79';ctx.beginPath();ctx.arc(103,236,6,0,tau);ctx.fill();
    ctx.strokeStyle='#475044';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(101,231);ctx.lineTo(103,236);ctx.lineTo(107,236);ctx.stroke();
    for(let n=0;n<28;n++){
      const x=43+((n*37)%288),y=333+((n*11)%25);
      ctx.fillStyle=n%3?'#b39766':'#e0ba79';ctx.fillRect(x,y,2,3.5);
    }
    ctx.strokeStyle='#d2b885';ctx.lineWidth=.8;
    for(let j=0;j<6;j++){ctx.beginPath();ctx.moveTo(42+j*3,126+j*4);ctx.lineTo(84+j*5,126+j*4);ctx.stroke();}
    for(const x of [39,342])for(let y=392;y<493;y+=13){ctx.fillStyle='#ab996d';ctx.fillRect(x,y,2.7,6);}
    ctx.fillStyle='#dbc797';ctx.font='46px Georgia, serif';ctx.fillText('2027',192,442);
    ctx.font='18px Georgia, serif';ctx.fillText(t(locale,'rooftop.caption'),192,482,316);
    for(let i=0;i<2500;i++){ctx.fillStyle=i%2?'rgba(42,26,14,.07)':'rgba(255,222,174,.08)';ctx.fillRect(rnd()*384,rnd()*540,1.5,1);}
    tex.needsUpdate=true;
  }
  return {tex,draw};
}
