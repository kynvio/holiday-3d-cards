import * as T from 'three';
import { seededRandom } from './geometry';
import { t } from '../config/i18n';
import type { PostcardPayload, Locale, SceneId } from './types';

export type Surface = 'herringboneOak'|'walnut'|'deck'|'stone'|'paintedStone'|'brass'|'stocking'|'rug'|'compass'|'paper'|'wrapping'|'frost';
const size = 256;
const hues: Record<Surface,[number,number,number]> = {
  herringboneOak:[100,77,60], walnut:[84,62,49], deck:[104,83,66],
  stone:[100,97,93],paintedStone:[187,166,136],brass:[193,151,89],
  stocking:[152,64,48],rug:[139,115,95],compass:[67,89,82],paper:[241,231,208],
  wrapping:[178,123,80],frost:[210,229,230]
};
function canvas(w = size, h = size) {
  const element = document.createElement('canvas');
  element.width = w; element.height = h;
  return element;
}
function map(c: HTMLCanvasElement, srgb: boolean) {
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  if (srgb) tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function line(ctx: CanvasRenderingContext2D, points: number[][], color: string, width = 1) {
  ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = width;
  points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.stroke();
}

export function makePbrMaps(surface: Surface) {
  const seed = Object.keys(hues).indexOf(surface) + 32;
  const random = seededRandom(seed), [red, green, blue] = hues[surface];
  const color = canvas(), relief = canvas(), rough = canvas();
  const c = color.getContext('2d')!, b = relief.getContext('2d')!, r = rough.getContext('2d')!;
  const image = c.createImageData(size,size), height = b.createImageData(size,size), gloss = r.createImageData(size,size);
  const wood = ['herringboneOak','walnut','deck'].includes(surface);
  const stone = surface === 'stone' || surface === 'paintedStone';
  const woven = ['stocking','rug','compass'].includes(surface);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const i=(y*size+x)*4, grain = random()-.5;
    let value=grain*8, ridge=0;
    if (wood) {
      let u=x, v=y;
      if(surface==='herringboneOak') {
        const a=x+y, d=y-x+256;
        if ((Math.floor(a/32)+Math.floor(d/32))%4<2) {u=a;v=d;} else {u=d;v=a;}
      }
      const course=Math.floor(v/32), joint=(u+64*(course%2))%128;
      const plank=6*Math.sin(course*2.7+Math.floor((u+64*(course%2))/128)*7);
      const fiber=v+1.7*Math.sin(u*Math.PI/64+course)+.65*Math.sin(u*Math.PI/16);
      ridge=4*Math.sin(fiber*2.4)+4*Math.sin(fiber*.65)+plank;
      if(v%32<2 || joint<2) ridge-=25;
      value+=ridge;
    } else if(stone) {
      const row=Math.floor(y/42.67), seam=(x+(row%2)*43)%85.33;
      ridge=(y%42.67<2.7 || seam<3)?-38:8*Math.sin(row*9+Math.floor((x+(row%2)*43)/85.33)*18);
      value+=ridge+grain*13;
    } else if(surface==='brass') {
      ridge=Math.sin(y*5.6+.12*Math.sin(x*.15))*9;
      value+=ridge+6*Math.cos(y*Math.PI/128);
    } else if(woven) {
      const stitch=Math.abs((x+(Math.floor(y/8)%2)*4)%8-4);
      ridge=9*Math.cos((y-stitch)*Math.PI/4)+5*Math.sin(x*Math.PI/2);
      value+=ridge;
    } else if(surface==='wrapping') {
      value += (x+y)%42<4 ? 24 : -3;
    } else value+=2*Math.sin(y*.35+x*.13);
    image.data.set([red+value,green+value,blue+value,255],i);
    const bump=128+ridge*1.9+grain*16, matte=(surface==='brass'?96:198)-ridge*.7+grain*13;
    height.data.set([bump,bump,bump,255],i); gloss.data.set([matte,matte,matte,255],i);
  }
  c.putImageData(image,0,0); b.putImageData(height,0,0);r.putImageData(gloss,0,0);
  if (surface === 'rug' || surface === 'compass') {
    for (const radius of [106,110,116,123]) {
      c.strokeStyle = '#cfaf77';c.lineWidth=radius===110?3:1;
      c.beginPath();c.arc(128,128,radius,0,2*Math.PI);c.stroke();
    }
    for (let i=0;i<32;i++) {
      const a=i*Math.PI/16;c.save();c.translate(128,128);c.rotate(a);
      line(c,[[-3,112],[0,118],[3,112]],'#d9bd91',1.5);c.restore();
    }
    if(surface==='compass') for(let i=0;i<8;i++) {
      c.save();c.translate(128,128);c.rotate(i*Math.PI/4);
      c.fillStyle=i%2?'#a6946b':'#d1ae73';c.beginPath();c.moveTo(0,-(i%2?48:86));c.lineTo(9,0);c.lineTo(-9,0);c.fill();c.restore();
    }
  }
  if(surface==='frost') {
    c.clearRect(0,0,size,size);
    for(let i=0;i<340;i++) {
      const x=random()*size,y=random()*size;
      if(Math.min(x,size-x,y,size-y)>30*random())continue;
      const l=4+random()*11;
      for(let a=0;a<6;a++) {
        const dx=Math.cos(a*Math.PI/3)*l,dy=Math.sin(a*Math.PI/3)*l;
        line(c,[[x,y],[x+dx,y+dy]],'rgba(220,238,243,.56)');
        line(c,[[x+dx*.6-dy*.2,y+dy*.6+dx*.2],[x+dx*.5,y+dy*.5],[x+dx*.6+dy*.2,y+dy*.6-dx*.2]],'rgba(210,234,242,.46)');
      }
    }
  }
  return {map:map(color,true),bumpMap:map(relief,false),roughnessMap:map(rough,false)};
}
export function surfaceMaterial(surface:Surface, repeats = 1) {
  const maps=makePbrMaps(surface);
  for(const texture of Object.values(maps)) texture.repeat.set(repeats,repeats);
  return new T.MeshStandardMaterial({...maps,roughness:surface==='brass'?.48:.9,metalness:surface==='brass'?.73:0,bumpScale:surface==='stone'?.049:.017, transparent:surface==='frost',depthWrite:surface!=='frost'});
}

export function createStationery(id:SceneId, payload:PostcardPayload, locale:Locale) {
  const paper=canvas(896,512), ctx=paper.getContext('2d')!, texture=map(paper,true);
  const substrate=makePbrMaps('paper');
  substrate.map.dispose();
  const material=new T.MeshStandardMaterial({...substrate,map:texture,roughness:.92,bumpScale:.004});
  function redraw(card:PostcardPayload, lang:Locale, newYear=false) {
    const rng=seededRandom(18);
    ctx.fillStyle=id==='express'?'#dcc192':'#f5e8d0'; ctx.fillRect(0,0,896,512);
    for(let i=0;i<8400;i++) {
      ctx.fillStyle=i%2?'rgba(95,65,42,.035)':'rgba(255,255,255,.22)';
      ctx.fillRect(rng()*896,rng()*512,rng()*3+1,1);
    }
    ctx.strokeStyle='#aa865b';ctx.lineWidth=2;ctx.strokeRect(20,18,856,474);ctx.strokeRect(26,24,844,462);
    ctx.fillStyle='#584735';ctx.font='italic 42px Georgia, "Songti SC", serif';
    ctx.fillText(t(lang,newYear?'card.newYear':id==='express'?'card.ticket':id==='lighthouse'?'card.letter':'card.heading'),56,87,690);
    ctx.font='21px Georgia, "Songti SC", serif';ctx.fillStyle='#877250';
    ctx.fillText(t(lang,'card.to')+'  '+card.to,58,151,760);
    ctx.fillStyle='#433c31';ctx.font='italic 32px "Iowan Old Style", "Songti SC", serif';
    let row='',y=208;
    for (const char of card.msg || t(lang,'card.default')) {
      if(ctx.measureText(row+char).width>750) {ctx.fillText(row,60,y);row='';y+=45;}
      row+=char;
    }
    ctx.fillText(row,60,y);ctx.font='23px Georgia,"Songti SC",serif';
    ctx.fillText(t(lang,'card.from')+'  '+card.from,60,438,560);
    if(id==='express') ctx.fillText('KYN-1225',690,438);
    texture.needsUpdate=true;
  }
  redraw(payload,locale);
  return {material,redraw};
}
