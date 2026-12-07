import * as T from 'three';
import { t } from '../../config/i18n';
import { seededRandom } from '../../engine/geometry';
import { makePbrMaps } from '../../engine/procedural-textures';
import type { Locale,PostcardPayload } from '../../engine/types';
import { canvas,canvasMap } from './furniture-finishes';

function workshopPostmark(g:CanvasRenderingContext2D) {
  g.save();g.translate(771,76);g.rotate(-.09);
  g.fillStyle='rgba(105,100,71,.08)';g.fillRect(-34,-44,68,88);g.strokeStyle='#908566';g.lineWidth=1.15;
  g.setLineDash([2,3]);g.strokeRect(-34,-44,68,88);g.setLineDash([]);g.strokeRect(-29,-39,58,78);
  g.stroke(new Path2D('M -20 -8 L 0 -31 L 21 -8 M -17 -10 L -17 14 L 17 14 L 17 -10 M -13 -9 L -13 10 L 12 10 L 12 -9 M -3 15 V 25 M 5 15 V 29'));
  for(const [x,y,r] of [[0,0,9],[0,0,7.5],[-3,28,2.8],[5,32,2.9]]){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();
  }
  g.stroke(new Path2D('M -4 -3 L 0 0 L 3 -4'));g.restore();
  g.save();g.translate(708,80);g.rotate(-.13);g.strokeStyle='rgba(112,94,66,.48)';g.lineWidth=1.1;
  for(const r of [27,23]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
  for(let i=0;i<4;i++){g.beginPath();g.moveTo(14,-10+i*7);g.bezierCurveTo(35,-19+i*7,52,0+i*7,77,-9+i*7);g.stroke();}
  g.font='11px Georgia';g.fillStyle='#99856c';g.textAlign='center';g.fillText('XII',0,4);g.restore();
}
export function makePostcard(payload:PostcardPayload,locale:Locale){
  const g=canvas(896,512),tex=canvasMap(g),paper=makePbrMaps('paper');paper.map.dispose();
  const material=new T.MeshStandardMaterial({...paper,map:tex,roughness:.92,bumpScale:.0015});
  const stock=canvas(896,512);
  const shade=stock.createLinearGradient(0,0,820,512);shade.addColorStop(0,'#f0dfbe');shade.addColorStop(.46,'#f4e8d0');shade.addColorStop(1,'#e6d2ad');
  stock.fillStyle=shade;stock.fillRect(0,0,896,512);const random=seededRandom(281);
  for(let i=0;i<13400;i++){stock.fillStyle=i%3?'rgba(93,69,42,.045)':'rgba(255,254,236,.24)';stock.fillRect(random()*896,random()*512,1+4*random(),.7+random());}
  stock.lineWidth=1.15;stock.strokeStyle='#ab9675';stock.strokeRect(17,17,862,478);
  stock.lineWidth=.6;stock.strokeRect(22,22,852,468);
  for(const [x,y] of [[27,27],[869,27],[27,485],[869,485]]){
    stock.fillStyle='#b09972';stock.beginPath();stock.moveTo(x,y-3);stock.lineTo(x+3,y);stock.lineTo(x,y+3);stock.lineTo(x-3,y);stock.fill();
  }
  workshopPostmark(stock);
  function redraw(p:PostcardPayload,lang:Locale){
    g.drawImage(stock.canvas,0,0);g.textAlign='left';
    const hand=lang==='zh'?'"Kaiti SC","STKaiti","Songti SC",serif':'"Iowan Old Style",Baskerville,Georgia,serif';
    g.fillStyle='#796547';g.font='small-caps 19px '+hand;g.fillText(t(lang,'atelier.title'),54,57,590);
    g.fillStyle='#4c3928';g.font='italic 41px '+hand;g.fillText(t(lang,'card.heading'),53,112,613);
    g.strokeStyle='#bcab91';g.lineWidth=1;g.beginPath();g.moveTo(53,132);g.lineTo(841,132);g.stroke();
    g.font='23px '+hand;g.fillStyle='#705b43';g.fillText(t(lang,'card.to')+'  '+p.to,55,174,756);
    const content=p.msg||t(lang,'card.default');
    let fontSize=33,lines:string[]=[],leading=45;
    for(;fontSize>=18;fontSize--){
      g.font=(lang==='en'?'italic ':'')+fontSize+'px '+hand;
      const units=lang==='en'?content.match(/\S+\s*|\s+/gu)??[]:Array.from(content);
      lines=[];let current='';
      for(const unit of units){
        if(current&&g.measureText(current+unit).width>775){lines.push(current.trimEnd());current='';}
        for(const ch of unit){if(current&&g.measureText(current+ch).width>775){lines.push(current.trimEnd());current='';}current+=ch;}
      }
      if(current)lines.push(current.trimEnd());
      leading=fontSize*1.31;if(lines.length*leading<=196)break;
    }
    g.fillStyle='#47372a';
    lines.forEach((line,i)=>g.fillText(line,55,221+i*leading));
    g.font='23px '+hand;g.fillStyle='#776149';g.fillText(t(lang,'card.from')+'  '+p.from,55,453,665);
    tex.needsUpdate=true;
  }
  redraw(payload,locale);return {material,redraw};
}
