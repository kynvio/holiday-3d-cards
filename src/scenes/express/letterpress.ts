import * as T from 'three';
import { t } from '../../config/i18n';
import { seededRandom } from '../../engine/geometry';
import type { Locale, PostcardPayload } from '../../engine/types';

export function printedStock(width:number,height:number,draw:(g:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas');
  canvas.width=width; canvas.height=height;
  const g=canvas.getContext('2d')!;
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  function redraw(){g.clearRect(0,0,width,height);g.save();draw(g);g.restore();texture.needsUpdate=true;}
  redraw();
  return {texture,redraw};
}

export const serif='Georgia,"Songti SC","Noto Serif CJK SC",serif';
export function engravedPlate(width:number,height:number,ink:string,paper:string,caption:()=>string) {
  return printedStock(width,height,g=>{
    g.fillStyle=paper;g.fillRect(0,0,width,height);
    g.strokeStyle=g.fillStyle=ink;
    for(const rim of [6,11])g.strokeRect(rim,rim,width-2*rim,height-2*rim);
    g.textAlign='center';g.textBaseline='middle';g.font='bold '+Math.round(height*.43)+'px '+serif;
    g.fillText(caption(),width/2,height*.52,width*.88);
    for(const x of [18,width-18])for(const y of [17,height-17]){
      g.beginPath();g.arc(x,y,2.5,0,Math.PI*2);g.fill();
    }
  });
}
export function boardingPass(initial:PostcardPayload,lang:Locale) {
  let locale=lang,card=initial,newYear=false;
  const stock=printedStock(1024,480,g=>{
    const foil=g.createLinearGradient(0,0,1000,360);
    for(const [p,c] of [[0,'#cc9c54'],[.21,'#f1d99d'],[.54,'#dcc391'],[.82,'#efcf87'],[1,'#a77a44']] as const)foil.addColorStop(p,c);
    g.fillStyle=foil;g.fillRect(0,0,1024,480);
    const random=seededRandom(1225);
    for(let i=0;i<6800;i++){g.fillStyle=random()<.5?'#4a311515':'#fff9dc35';g.fillRect(random()*1024,random()*480,random()*3+1,1);}
    g.strokeStyle='#97773e';for(const d of [18,24,32])g.strokeRect(d,d,1024-2*d,480-2*d);
    for(let row=0;row<9;row++){
      g.beginPath();for(let x=35;x<990;x+=2){const y=39+row*1.4+4*Math.sin(x*.053+row*.5);if(x===35)g.moveTo(x,y);else g.lineTo(x,y);}g.stroke();
    }
    g.strokeStyle='#806139';g.setLineDash([6,8]);g.beginPath();g.moveTo(780,32);g.lineTo(780,448);g.stroke();g.setLineDash([]);
    g.fillStyle='#4c341c';g.font='19px '+serif;g.fillText('K Y N V I O     ·     '+t(locale,'express.title').toLocaleUpperCase(),54,82);
    g.font='italic 53px '+serif;g.fillText(t(locale,newYear?'card.newYear':'card.ticket'),52,151,698);
    g.font='24px '+serif;g.fillText(t(locale,'card.to')+'   '+card.to,54,204,690);
    g.font='italic 29px '+serif;
    let lines=[''];
    for(const c of card.msg||t(locale,'card.default')){
      if(g.measureText(lines[lines.length-1]+c).width>672)lines.push('');
      lines[lines.length-1]+=c;
    }
    lines.slice(0,6).forEach((line,i)=>g.fillText(line,55,255+i*Math.min(33,135/Math.max(1,lines.length-1)),676));
    g.font='22px '+serif;g.fillText(t(locale,'card.from')+'   '+card.from,55,425,695);
    g.save();g.translate(891,240);g.rotate(-Math.PI/2);g.textAlign='center';g.font='bold 48px '+serif;g.fillText('KYN-1225',0,0);
    g.font='18px '+serif;g.fillText('12   ·   25      /      20 27',0,37);g.restore();
    g.globalCompositeOperation='destination-out';
    for(const x of [0,1024])for(let y=25;y<480;y+=35){g.beginPath();g.arc(x,y,8,0,Math.PI*2);g.fill();}
  });
  const material=new T.MeshStandardMaterial({map:stock.texture,metalness:.27,roughness:.49,side:T.DoubleSide,alphaTest:.55});
  return {material, update(payload:PostcardPayload,language:Locale,season:boolean){card=payload;locale=language;newYear=season;stock.redraw();}};
}
