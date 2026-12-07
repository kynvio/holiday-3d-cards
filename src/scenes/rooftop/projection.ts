import * as T from 'three';
import { t } from '../../config/i18n';
import { seededRandom } from '../../engine/geometry';
import type { Locale, PostcardPayload } from '../../engine/types';

const width = 1280, height = 640;
const serif = 'Georgia, "Songti SC", "Noto Serif CJK SC", serif';
const smallCaps = '"Avenir Next", "PingFang SC", sans-serif';
const glyphs = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

function sheet() {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  return canvas;
}

function cloth() {
  const canvas = sheet(), pen = canvas.getContext('2d')!;
  const pixels = pen.createImageData(width, height);
  const random = seededRandom(122635);
  // A shallow burn near the gate and alternating warp and weft remain on every reel.
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const radial = Math.hypot((x - 620) / 820, (y - 320) / 565);
    const wear = Math.pow(radial, 2.4) * 56;
    const weave = 6.5 * (random() - .5) + 1.4 * Math.sin(y * 2.5) + 1.2 * Math.sin(x * 1.55);
    const i = (x + y * width) * 4;
    pixels.data[i] = 252 - wear + weave;
    pixels.data[i + 1] = 205 - wear * 1.25 + weave;
    pixels.data[i + 2] = 145 - wear * 1.46 + weave;
    pixels.data[i + 3] = 255;
  }
  pen.putImageData(pixels, 0, 0);
  return canvas;
}

function twinkle(pen: CanvasRenderingContext2D, x: number, y: number, r: number) {
  pen.beginPath(); pen.moveTo(x, y-r); pen.quadraticCurveTo(x+1,y-1,x+r*.65,y);
  pen.quadraticCurveTo(x+1,y+1,x,y+r); pen.quadraticCurveTo(x-1,y+1,x-r*.65,y);
  pen.quadraticCurveTo(x-1,y-1,x,y-r); pen.fill();
}

function skyline(pen: CanvasRenderingContext2D, base: number, seed: number, dark: boolean) {
  const random = seededRandom(seed);
  for (let layer=0;layer<2;layer++) {
    for(let x=18;x<width-18;) {
      const w=20+random()*43, y=base+layer*21-random()*38, rise=10+random()*27;
      pen.fillStyle=dark ? (layer?'#1d2e34':'#52666a') : (layer?'#946c49':'#bf9569');
      pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+w*.26,y-rise);pen.lineTo(x+w*.74,y-rise);
      pen.lineTo(x+w,y);pen.lineTo(x+w,height-20);pen.lineTo(x,height-20);pen.fill();
      pen.fillRect(x+w*.65,y-rise-5,4,12);
      pen.fillStyle=dark?'#dcad6c':'#d8b080';
      for(let col=0;col<4;col++) for(let row=0;row<2;row++)
        if(random()>.58)pen.fillRect(x+w*(col+.55)/4,y+4+row*10,2.8,5);
      x+=w-1;
    }
  }
}

function frameBorder(c: CanvasRenderingContext2D, dark: boolean) {
  c.strokeStyle=dark?'#b69871':'#8a613f';
  c.lineWidth=1.8;c.strokeRect(27,23,width-54,height-46);
  c.lineWidth=.9;c.strokeRect(34,30,width-68,height-60);
  for(const x of [48,width-48]) for(const y of [45,height-45]){
    c.fillStyle=c.strokeStyle;twinkle(c,x,y,8);
  }
}

function wrapped(c: CanvasRenderingContext2D, text: string, maxWidth: number) {
  let row=''; const lines: string[]=[];
  for(const {segment} of glyphs.segment(text)){
    if(row && c.measureText(row+segment).width>maxWidth) {
      const space=row.lastIndexOf(' ');
      if(space>row.length*.45){lines.push(row.slice(0,space));row=row.slice(space+1);}
      else{lines.push(row);row='';}
    }
    row+=segment;
  }
  if(row.trim())lines.push(row.trim());
  return lines;
}

export function createProjection(initial: PostcardPayload, language: Locale) {
  const base=cloth(), canvas=sheet(), c=canvas.getContext('2d')!;
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const material=new T.MeshBasicMaterial({map:texture});
  let payload=initial, locale=language, reel=0, countdown=0, second=-1;

  function text(value:string, y:number, font:string, colour:string, max=1080) {
    c.textAlign='center';c.fillStyle=colour;c.font=font;c.fillText(value,width/2,y,max);
  }
  function redraw() {
    c.drawImage(base,0,0);
    const night=reel===2, ink=night?'#f5ddb1':'#443124', fine=night?'#dbb98c':'#815637';
    const random=seededRandom(3101);
    if(night) {
      const grd=c.createLinearGradient(0,0,0,height);
      grd.addColorStop(0,'#22353b');grd.addColorStop(.62,'#43595b');grd.addColorStop(1,'#a58b70');
      c.fillStyle=grd;c.fillRect(0,0,width,height);
      for(let i=0;i<134;i++) {
        c.fillStyle=i%5?'#859395':'#dec8a1';
        twinkle(c,48+random()*1184,45+random()*350,i%6?1.2:3);
      }
    }
    skyline(c,night?538:604,2027,night);
    const custom=Boolean(payload.to||payload.msg||payload.from);
    const sealX=width/2, sealY=110;
    c.strokeStyle=fine;c.lineWidth=1.8;
    if(reel===1) {
      c.beginPath();c.arc(sealX,sealY,50,0,Math.PI*2);c.stroke();
      for(let n=0;n<60;n++){
        const a=n*Math.PI/30, r=n%5?46:41;
        c.beginPath();c.moveTo(sealX+r*Math.sin(a),sealY-r*Math.cos(a));
        c.lineTo(sealX+49*Math.sin(a),sealY-49*Math.cos(a));c.stroke();
      }
      const angle=(60-second%60)*Math.PI/30;
      c.lineWidth=3;c.beginPath();c.moveTo(sealX,sealY-28);c.lineTo(sealX,sealY);c.lineTo(sealX+38*Math.sin(angle),sealY-38*Math.cos(angle));c.stroke();
    }else{
      // A crescent cut from a single closed path keeps the warm cloth visible through the crescent.
      c.save();c.translate(sealX,sealY);c.rotate(-.32);
      c.fillStyle=fine;c.beginPath();c.arc(0,0,34,-1.11,1.79,true);
      c.bezierCurveTo(-4,22,-8,-7,34*Math.cos(-1.11),34*Math.sin(-1.11));c.fill();
      twinkle(c,24,-5,11);twinkle(c,42,-22,4);c.restore();
    }
    for(const side of [-1,1]){
      c.lineWidth=1;c.beginPath();c.moveTo(sealX+side*71,sealY);
      c.lineTo(sealX+side*214,sealY);c.stroke();c.fillStyle=fine;twinkle(c,sealX+side*226,sealY,5);
    }
    const heading=reel===1?'2027':t(locale,custom?'card.heading':'rooftop.title');
    if(!custom && reel!==1) {
      const name=t(locale,'rooftop.title'),split=name.indexOf(' ');
      text(name.slice(0,split),274,'italic 111px '+serif,ink,994);
      const subtitle=name.slice(split+1);
      c.letterSpacing=locale==='en'?'7px':'5px';
      text(subtitle.toLocaleUpperCase(),329,'32px '+serif,ink);
      c.letterSpacing='0px';
    }else text(heading,custom?236:281,`italic ${custom?66:112}px ${serif}`,ink,1100);
    if(payload.to)text(t(locale,'card.to')+'  '+payload.to,294,'30px '+serif,fine,995);
    const message=payload.msg || t(locale,reel===1?'card.newYear':night?'rooftop.caption':'card.default');
    let size=custom?47:39, lines:string[];
    do {
      c.font=`italic ${size}px ${serif}`; lines=wrapped(c,message,1030);
      if(lines.length*size*1.2<=160)break;
      size-=2;
    }while(size>=22);
    const top=(custom?390:415)-(lines.length-1)*size*.60;
    for(const [i,line] of lines.entries())text(line,top+i*size*1.2,c.font,ink,1045);
    if(payload.from)text(t(locale,'card.from')+'  '+payload.from,509,'30px '+serif,fine,990);
    text('K Y N V I O     ·     3 5  M M',558,'18px '+smallCaps,night?'#e6cc9e':'#805c40');
    frameBorder(c,night);texture.needsUpdate=true;
  }
  function setFrame(next:number) {
    reel=next;countdown=10;second=10;redraw();
  }
  redraw();
  return { material,
    cycle(){setFrame((reel+1)%3);},
    midnight(){setFrame(1);},
    restore(){setFrame(0);},
    updateCard(next:PostcardPayload,lang:Locale){
      const changed=next.to!==payload.to||next.from!==payload.from||next.msg!==payload.msg;
      payload=next;locale=lang;if(changed)reel=0;redraw();
    },
    update(dt:number,elapsed:number,flare:number) {
      if(reel===1 && countdown>0){
        countdown=Math.max(0,countdown-dt);
        if(second!==Math.ceil(countdown)){second=Math.ceil(countdown);redraw();}
      }
      const intensity=1.04+.007*Math.sin(elapsed*42)+.09*flare;
      if(reel===2)material.color.setRGB(1.05*intensity,intensity,.96*intensity);
      else material.color.setRGB(1.73*intensity,.749*intensity,.424*intensity);
    }
  };
}
