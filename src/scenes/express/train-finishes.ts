import * as T from 'three';
import { seededRandom, pbr } from '../../engine/geometry';
import { t } from '../../config/i18n';
import type { Locale } from '../../engine/types';

function canvas(w: number, h: number) {
  const sheet = document.createElement('canvas');
  sheet.width=w; sheet.height=h;
  return sheet.getContext('2d')!;
}
function texture(ctx:CanvasRenderingContext2D, color=true) {
  const tex=new T.CanvasTexture(ctx.canvas);
  if(color) tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

// Cast metal carries soot, rubbed patches, pits and fine longitudinal tool marks.
function castSkin() {
  const c=canvas(512,256), relief=canvas(512,256), random=seededRandom(2214);
  const diffuse=c.createImageData(512,256), bump=relief.createImageData(512,256);
  for(let v=0;v<256;v++)for(let u=0;u<512;u++) {
    const p=(u+v*512)*4;
    const grain=random()-.5;
    const rolled=3*Math.sin(u*.038+Math.sin(v*.062))+2.3*Math.sin(u*.09+v*.031)+1.8*Math.sin(v*.58+u*.015);
    const val=31+rolled+grain*18;
    diffuse.data.set([val*.96,val*1.04,val*1.13,255],p);
    const pit=139+grain*76+rolled*1.9;
    bump.data.set([pit,pit,pit,255],p);
  }
  c.putImageData(diffuse,0,0);relief.putImageData(bump,0,0);
  for(let i=0;i<640;i++){
    const a=random()*.19; c.strokeStyle='rgba(162,168,170,'+a+')';
    const x=random()*512,y=random()*256;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*8,y+.4*random());c.stroke();
  }
  const map=texture(c), bumpMap=texture(relief,false);
  const metal=new T.MeshStandardMaterial({map,bumpMap,roughnessMap:bumpMap,roughness:.92,metalness:.43,bumpScale:.016});
  // The closed carriage's environment is intentionally very dim. Outside, blackened
  // steel reflects the broad snow sky over its crown and a trace of valley bounce below.
  metal.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 ironNormal=inverseTransformDirection(normal, viewMatrix);
      float skyArc=smoothstep(-.08,.89,ironNormal.y+.11*max(ironNormal.x,0.));
      float millScale=clamp(.73+diffuseColor.r*22.,.73,1.27);
      outgoingLight+=millScale*(vec3(.0075,.009,.0115)+skyArc*vec3(.0415,.0505,.071));
      #include <opaque_fragment>`);
  };
  return metal;
}
function masonry() {
  const c=canvas(512,256),b=canvas(512,256),rng=seededRandom(415);
  c.fillStyle='#393d42';c.fillRect(0,0,512,256);
  b.fillStyle='#323232';b.fillRect(0,0,512,256);
  for(let row=0;row<8;row++) for(let i=-1;i<9;i++){
    const x=i*64+(row%2)*32,y=row*32;
    const v=73+Math.round(rng()*32);
    c.fillStyle='rgb('+v+','+(v+2)+','+(v+5)+')'; c.fillRect(x+1,y+1,62,30);
    b.fillStyle='#bbbbbb';b.fillRect(x+1,y+1,62,30);
    for(let j=0;j<42;j++){
      const xx=x+rng()*64,yy=y+rng()*32;
      c.fillStyle=rng()<.48?'rgba(2,9,15,.18)':'rgba(189,198,204,.12)';
      c.fillRect(xx,yy,2+rng()*6,1+rng()*3);
    }
    c.fillStyle='rgba(189,205,216,.32)';c.fillRect(x+3,y+2,45+rng()*12,1);
  }
  const map=texture(c),bumpMap=texture(b,false);
  for(const tx of [map,bumpMap])tx.wrapS=tx.wrapT=T.RepeatWrapping;
  return new T.MeshStandardMaterial({map,bumpMap,roughness:.98,bumpScale:.095});
}

// Painted scenery beyond the glass adds warm recesses, curtains and reading lamps at carriage scale.
function coachWindow() {
  const c=canvas(192,160),g=c.createLinearGradient(0,0,0,160);
  g.addColorStop(0,'#5e361e');g.addColorStop(.48,'#9a6236');g.addColorStop(1,'#38251e');
  c.fillStyle=g;c.fillRect(0,0,192,160);
  for(const x of [6,178]){
    for(let i=0;i<7;i++) {
      c.beginPath();c.moveTo(x+i*2,0);c.bezierCurveTo(x+i*1.8,38,x+(x>100?7:-5),71,x+i,84);
      c.lineTo(x+i*1.5,146);c.strokeStyle=i%2?'#b99058':'#725137';c.lineWidth=2;c.stroke();
    }
  }
  for(const x of [39,143]){
    const light=c.createRadialGradient(x,102,2,x,102,39);
    light.addColorStop(0,'rgba(255,188,98,.79)');light.addColorStop(1,'rgba(245,161,80,0)');
    c.fillStyle=light;c.fillRect(x-39,62,78,78);
    c.fillStyle='#493520';c.fillRect(x-1,105,2,34);c.fillRect(x-9,137,18,3);
    c.fillStyle='#f6c083';c.beginPath();c.moveTo(x-6,88);c.lineTo(x+6,88);c.lineTo(x+15,108);c.lineTo(x-15,108);c.fill();
    c.fillStyle='#ffe2b1';c.fillRect(x-14,106,28,2);
  }
  c.fillStyle='#503c2c';c.fillRect(76,13,3,108);c.fillRect(0,141,192,3);
  const map=texture(c);
  return new T.MeshStandardMaterial({color:0xbca182,map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:1.05,roughness:.34,metalness:.18});
}
function fireboxWindow(){
  const c=canvas(256,160),rng=seededRandom(1225),warm=c.createRadialGradient(114,129,3,131,91,140);
  warm.addColorStop(0,'#ffb063');warm.addColorStop(.28,'#d08340');warm.addColorStop(.69,'#6c3b24');warm.addColorStop(1,'#322922');
  c.fillStyle=warm;c.fillRect(0,0,256,160);
  for(let i=0;i<900;i++){c.fillStyle='rgba(52,42,33,'+(rng()*.18)+')';c.fillRect(rng()*256,rng()*160,1+rng()*6,2);}
  for(const x of [33,57,154,215]){
    c.strokeStyle='#59402c';c.lineWidth=3;c.beginPath();c.moveTo(x,138);c.bezierCurveTo(x-8,91,x+12,84,x+4,47);c.stroke();
    c.fillStyle='#392e26';c.beginPath();c.arc(x+4,43,6,0,6.29);c.fill();
    c.strokeStyle='#d5aa74';c.lineWidth=1.5;c.stroke();
  }
  c.fillStyle='#292725';c.fillRect(0,145,256,15);
  const map=texture(c);
  return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:1.02,roughness:.37});
}
export function trainFinishes(locale:Locale) {
  const plaque=canvas(768,80), plaqueMap=texture(plaque);
  const nameplate=new T.MeshStandardMaterial({map:plaqueMap,emissiveMap:plaqueMap,emissive:0xffffff,emissiveIntensity:.58,roughness:.44});
  function setLocale(lang:Locale){
    plaque.fillStyle='#182226';plaque.fillRect(0,0,768,80);
    plaque.strokeStyle='#c79f65';plaque.lineWidth=2;
    plaque.strokeRect(8,8,752,64);plaque.strokeRect(13,13,742,54);
    plaque.font='600 31px Georgia, "Songti SC", serif';plaque.textAlign='center';plaque.textBaseline='middle';
    plaque.fillStyle='#f1d09a';plaque.fillText('KYNVIO  ·  '+t(lang,'express.title').toUpperCase(),384,42,700);
    plaqueMap.needsUpdate=true;
  }
  setLocale(locale);
  return {
    iron:castSkin(),steel:pbr(0x59616b,.39,.66), dark:pbr(0x20262b,.67,.40),
    brass:pbr(0xb98d54,.43,.62),gold:pbr(0xe6b478,.32,.70),
    copper:pbr(0x8c5130,.52,.56),coal:pbr(0x202328,.80,.24),
    wine:pbr(0x4a2824,.39,.46),pine:pbr(0x213833,.40,.46),
    snow:pbr(0xb8c9d5,.91,.02),stone:masonry(),trimStone:pbr(0x73808b,.94,.07),
    wood:pbr(0x46372b,.86,.05),window:coachWindow(),nameplate,
    fire:fireboxWindow(),
    lens:new T.MeshStandardMaterial({color:0xffd6a0,emissive:0xffba69,emissiveIntensity:3.5,roughness:.22}),
    setLocale
  };
}
export type TrainFinishes=ReturnType<typeof trainFinishes>;
