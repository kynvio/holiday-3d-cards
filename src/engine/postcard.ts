import qrcode from 'qrcode-generator';
import { deflateSync, inflateSync } from 'three/addons/libs/fflate.module.js';
import { brand } from '../config/brand.config.ts';
import { canonicalPath, scenes } from '../config/scenes.config.ts';
import { t } from '../config/i18n.ts';
import type { LampTone, Locale, MoodPreset, PostcardPayload, SceneId } from './types.ts';

const graphemes = new Intl.Segmenter(undefined,{granularity:'grapheme'});
const linkPattern = /(?:\b(?:[a-z][a-z0-9+.-]*:\/\/|www\.)[^\s<>"，。！？]+|(?:[\p{L}\p{N}][\p{L}\p{N}-]*\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]+|公司|网络|中国)(?::\d+)?(?:[/?#][^\s<>"，。！？]*)?|\b(?:\d{1,3}\.){3}\d{1,3}(?:[/:][^\s<>]*)?)/giu;

function clean(value:unknown, limit:number){
  if(typeof value!=='string') return '';
  const plain=value.slice(0,8192).normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f-\u009f\u061C\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/gu,'')
    .replace(/<[^>]*>/gu,'').replace(linkPattern,'').replace(/\s+/gu,' ').trim();
  let result='',count=0;
  for(const {segment} of graphemes.segment(plain)){
    if(count++>=limit)break;
    result+=segment;
  }
  return result.trim();
}
export function sanitizePostcard(input:Partial<PostcardPayload>):PostcardPayload{
  return {to:clean(input.to,24),from:clean(input.from,24),msg:clean(input.msg,120)};
}
export function readPostcard(search:string){
  const p=new URLSearchParams(search);
  const ordinary=sanitizePostcard(Object.fromEntries(p));
  const packed=p.get('postcard');
  if(!packed||Object.values(ordinary).some(Boolean)||packed.length>2953||!/^v1\.[A-Za-z0-9_-]+$/.test(packed))return ordinary;
  try{
    const raw=atob(packed.slice(3).replace(/-/g,'+').replace(/_/g,'/'));
    // A bounded output buffer also limits the memory used by malformed links.
    const bytes=inflateSync(Uint8Array.from(raw,char=>char.charCodeAt(0)),{out:new Uint8Array(98304)});
    const values:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if(Array.isArray(values)&&values.length===3)return sanitizePostcard({to:values[0],from:values[1],msg:values[2]});
  }catch{
    // A truncated or unrecognized packed card opens as an ordinary blank card.
  }
  return ordinary;
}
export interface Atmosphere { mood: MoodPreset; lamp: LampTone }

export function sanitizeAtmosphere(input: { mood?:unknown; lamp?:unknown }): Atmosphere {
  const mood=input.mood==='snowfall'||input.mood==='celebration'?input.mood:'quiet';
  const lamp=input.lamp==='champagne'||input.lamp==='glacial'?input.lamp:'amber';
  return {mood,lamp};
}
export function readAtmosphere(search:string):Atmosphere {
  const params=new URLSearchParams(search);
  return sanitizeAtmosphere({mood:params.get('mood'),lamp:params.get('lamp')});
}
export function makeCardUrl(sceneId:SceneId,locale:Locale,input:PostcardPayload,atmosphere?:Atmosphere):string{
  const url=new URL(canonicalPath(locale,sceneId),brand.origin);
  const {mood,lamp}=sanitizeAtmosphere(atmosphere??{});
  if(mood!=='quiet')url.searchParams.set('mood',mood);
  if(lamp!=='amber')url.searchParams.set('lamp',lamp);
  for(const [key,value] of Object.entries(sanitizePostcard(input)))if(value)url.searchParams.set(key,value);
  return url.href;
}
export class PostcardQRCapacityError extends Error {}

/** Keep ordinary URLs human-readable. Large emoji clusters can exceed a QR's byte capacity. */
export function makePrintUrl(sceneId:SceneId,locale:Locale,input:PostcardPayload,atmosphere?:Atmosphere):string {
  const card=sanitizePostcard(input),url=makeCardUrl(sceneId,locale,card,atmosphere);
  if(url.length<=1600)return url;
  const bytes=new TextEncoder().encode(JSON.stringify([card.to,card.from,card.msg]));
  const packed=deflateSync(bytes,{level:6});
  const compact=new URL(makeCardUrl(sceneId,locale,{to:'',from:'',msg:''},atmosphere));
  const token=btoa(Array.from(packed,byte=>String.fromCharCode(byte)).join('')).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
  compact.searchParams.set('postcard','v1.'+token);
  const shortest=url.length<=compact.href.length?url:compact.href;
  // Version 40 with L error correction holds 2,953 bytes in byte mode.
  if(shortest.length>2953)throw new PostcardQRCapacityError();
  return shortest;
}
function lines(ctx:CanvasRenderingContext2D, message:string, width:number){
  const rows:string[]=[];
  let row='';
  for(const {segment} of graphemes.segment(message)){
    if(row && ctx.measureText(row+segment).width>width){
      const gap=row.lastIndexOf(' ');
      if(gap>row.length/2){rows.push(row.slice(0,gap));row=row.slice(gap+1);}
      else{rows.push(row);row='';}
    }
    row+=segment;
  }
  if(row)rows.push(row.trim());
  return rows;
}
export function capturePolaroidDataUrl(photo:HTMLCanvasElement,sceneId:SceneId,locale:Locale,input:PostcardPayload,newYear=false,atmosphere?:Atmosphere):string{
  const card=sanitizePostcard(input);
  const sheet=document.createElement('canvas');
  sheet.width=1080;sheet.height=1440;
  const ctx=sheet.getContext('2d',{colorSpace:'srgb'});
  if(!ctx)throw Error('Canvas 2D unavailable');
  ctx.fillStyle='#FDFCF9';ctx.fillRect(0,0,sheet.width,sheet.height);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(photo,54,60,972,920);
  const url=makePrintUrl(sceneId,locale,card,atmosphere);
  const qr=qrcode(0,url.length>2331?'L':'M');qr.addData(url,'Byte');qr.make();
  const count=qr.getModuleCount(),modules=count+8,scale=Math.max(2,Math.floor(280/modules)),side=modules*scale;
  const left=1026-side,top=1364-side,textWidth=left-76;
  const locFont=locale==='zh'?'"Noto Serif SC", "Songti SC", serif':'Lora, "Iowan Old Style", Georgia, serif';
  ctx.fillStyle='#686761';ctx.font='21px sans-serif';
  ctx.fillText(t(locale,scenes[sceneId].titleKey),56,1025);
  ctx.fillStyle='#282724';ctx.font='39px '+locFont;
  const greeting=card.to?t(locale,'card.to')+' '+card.to:t(locale,newYear?'card.newYear':'card.default');
  ctx.fillText(greeting,54,1090,textWidth);
  const message=card.msg||(card.to?t(locale,newYear?'card.newYear':'card.default'):'');
  let size=30,rows:string[]=[];
  for(;size>=18;size--){
    ctx.font=size+'px '+locFont;
    rows=lines(ctx,message,textWidth);
    if(rows.length*size*1.38<=161)break;
  }
  rows.forEach((r,i)=>ctx.fillText(r,56,1140+i*size*1.38,textWidth));
  if(card.from){ctx.font='italic 26px '+locFont;ctx.fillText(t(locale,'card.from')+' '+card.from,56,1340,textWidth);}
  ctx.fillStyle='#FFFFFF';ctx.fillRect(left,top,side,side);ctx.fillStyle='#282724';
  for(let y=0;y<count;y++)for(let x=0;x<count;x++)if(qr.isDark(y,x))ctx.fillRect(left+(x+4)*scale,top+(y+4)*scale,scale,scale);
  ctx.strokeStyle='#E2E2DF';ctx.beginPath();ctx.moveTo(54,1367);ctx.lineTo(1026,1367);ctx.stroke();
  ctx.fillStyle='#34332F';ctx.font='bold 21px sans-serif';ctx.fillText(brand.name.toUpperCase(),55,1405);
  ctx.textAlign='right';ctx.font='20px sans-serif';ctx.fillText(t(locale,'card.scan'),1025,1405);
  return sheet.toDataURL('image/png');
}

export type PhotoFormat = 'polaroid'|'mobile'|'desktop';

/** Framebuffer dimensions for the scene inside each print. */
export function photoRenderSize(format:PhotoFormat) {
  if(format==='polaroid')return {width:972,height:920};
  return format==='mobile'?{width:1080,height:1920}:{width:1920,height:1080};
}

export function capturePhotoDataUrl(photo:HTMLCanvasElement,format:PhotoFormat,watermark:boolean,
  sceneId:SceneId,locale:Locale,card:PostcardPayload,newYear:boolean,atmosphere:Atmosphere):string {
  if(format==='polaroid')return capturePolaroidDataUrl(photo,sceneId,locale,card,newYear,atmosphere);
  const {width,height}=photoRenderSize(format);
  const sheet=document.createElement('canvas');sheet.width=width;sheet.height=height;
  const ctx=sheet.getContext('2d',{colorSpace:'srgb'});
  if(!ctx)throw Error('Canvas 2D unavailable');
  ctx.imageSmoothingQuality='high';ctx.drawImage(photo,0,0,width,height);
  if(watermark){
    ctx.textAlign='right';ctx.fillStyle='#FDFCF9';ctx.shadowColor='#282724';ctx.shadowBlur=4;
    ctx.font='22px Lora, Georgia, serif';ctx.fillText(brand.name.toUpperCase(),width-40,height-34);
  }
  return sheet.toDataURL('image/png');
}
