import * as T from 'three';
import { seededRandom } from '../../engine/geometry';
import { t } from '../../config/i18n';
import type { Locale, PostcardPayload } from '../../engine/types';

function sheet(w:number,h:number){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function texture(c:HTMLCanvasElement,color=true,repeat=true){
  const m=new T.CanvasTexture(c);
  if(color)m.colorSpace=T.SRGBColorSpace;
  if(repeat)m.wrapS=m.wrapT=T.RepeatWrapping;
  m.anisotropy=8;
  return m;
}
function hash2(x:number,y:number){
  let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);
  n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;
}
function noise(x:number,y:number,wrapX=512,wrapY=256){
  const ix=Math.floor(x),iy=Math.floor(y);let u=x-ix,v=y-iy;
  u=u*u*(3-2*u);v=v*v*(3-2*v);
  const at=(dx:number,dy:number)=>hash2((ix+dx)%wrapX,(iy+dy)%wrapY);
  return (at(0,0)*(1-u)+at(1,0)*u)*(1-v)+(at(0,1)*(1-u)+at(1,1)*u)*v;
}
// Each ring follows a displaced longitudinal coordinate. The two ellipses pinch
// and darken those rings at real knot centres, even at a grazing camera angle.
function surface(kind:'cedar'|'tatami'|'washi'){
  const w=512,h=256,albedo=sheet(w,h),relief=sheet(w,h),rough=sheet(w,h);
  const cs=[albedo,relief,rough].map(c=>c.getContext('2d')!);
  const [color,bump,gloss]=cs.map(c=>c.createImageData(w,h));
  const random=seededRandom(3367);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(x+y*w),n=random()-.5;
    let r,g,b,z,matte;
    if(kind==='cedar'){
      const warp=noise(x/64,y/32,8,8);
      const grain=y+5.7*(warp-.5)+3.6*Math.sin(2*Math.PI*x/512+.6*Math.cos(2*Math.PI*y/256));
      const late=noise(x/64,grain/3.0,8,86),long=noise(x/128,grain/12,4,22);
      const streak=noise(x/16,grain*1.2,32,308)*5;
      let knot=0;
      for(const [kx,ky,rw,rh] of [[138,78,53,12],[399,211,42,11],[58,184,18,5]]){
        const d=Math.sqrt(((x-kx)/rw)**2+((y-ky)/rh)**2);
        if(d<2.2)knot+=-30*Math.exp(-d*d*7)+4*Math.cos(d*23)*Math.exp(-d*d);
      }
      z=(late-.5)*15+(long-.5)*21+(warp-.5)*15+streak+knot+n*9;
      r=99+z;g=68+z*.78;b=43+z*.62;matte=158-z*.9;
    }else if(kind==='tatami'){
      const stalk=x%5,bind=(Math.floor(x/5)%2)*2;
      const weft=(y+bind)%10,thread=y%40;
      z=(stalk===0?-18:stalk===1?10:0)+(weft===0?-20:weft===1?11:0)+(thread<2?-20:0)+n*8+4*Math.sin(y*.07+Math.floor(x/5)*4.33);
      r=172+z;g=141+z*.90;b=94+z*.77;matte=210-z*.5;
    }else{
      z=n*10+1.7*Math.cos(y*.72+x*.08);
      r=231+z;g=207+z;b=169+z;matte=225;
    }
    color.data.set([r,g,b,255],i);bump.data.set([128+z*1.4,128+z*1.4,128+z*1.4,255],i);gloss.data.set([matte,matte,matte,255],i);
  }
  [color,bump,gloss].forEach((pixels,i)=>cs[i].putImageData(pixels,0,0));
  if(kind==='washi'){
    const pen=cs[0];pen.lineWidth=.7;
    for(let i=0;i<2050;i++){
      const x=random()*w,y=random()*h;
      pen.strokeStyle=i%3?'rgba(78,55,28,.09)':'rgba(253,245,209,.42)';
      pen.beginPath();pen.moveTo(x,y);pen.quadraticCurveTo(x+random()*4,y-1,x+1+random()*9,y+random()*4-2);pen.stroke();
    }
  }
  return {map:texture(albedo),bumpMap:texture(relief,false),roughnessMap:texture(rough,false)};
}
function transmission(andon:boolean){
  const w=256,h=384,c=sheet(w,h),p=c.getContext('2d')!,im=p.createImageData(w,h),r=seededRandom(908);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/(w-1),v=y/(h-1);
    const field=andon?Math.exp(-((u-.51)**2*7+(v-.65)**2*6.2)):Math.exp(-((u-.36)**2*2.4+(v-.70)**2*2.3));
    const border= Math.min(1,.49+Math.min(u,1-u,v,1-v)*6.5);
    const fibre=noise(x/8,y/12)*.11+(r()-.5)*.07+noise(x/32,y/64)*.13;
    const val=border*(.17+field*.66+fibre);
    const red=andon?242:225,green=andon?201:165,blue=andon?145:112;
    im.data.set([red*val,green*val,blue*val,255],(y*w+x)*4);
  }
  p.putImageData(im,0,0);
  for(let i=0;i<1300;i++){
    const x=r()*w,y=r()*h;p.strokeStyle=i%4?'rgba(65,36,18,.12)':'rgba(254,229,154,.28)';
    p.lineWidth=.45+r()*.44;p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+4,y+1,x+2+r()*7,y-1+r()*4);p.stroke();
  }
  return texture(c,true,false);
}

export function interiorFinishes(){
  const wood=surface('cedar'),weave=surface('tatami'),paper=surface('washi');
  const paint=(color:string,roughness=.74,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const ceramic=paint('#718b80',.29,.12);ceramic.emissive.set('#23332b');ceramic.emissiveIntensity=.21;
  const shadeLight=transmission(true),shojiLight=transmission(false);
  const brass=paint('#ae8141',.37,.62);
  return {
    wood:new T.MeshStandardMaterial({...wood,roughness:.74,bumpScale:.011}),
    blackwood:new T.MeshStandardMaterial({...wood,color:'#77624b',roughness:.72,bumpScale:.006}),
    tatami:new T.MeshStandardMaterial({...weave,roughness:.95,bumpScale:.009}),
    binding:paint('#443b31',.88),
    plaster:new T.MeshStandardMaterial({...paper,color:'#746953',roughness:.96,bumpScale:.009}),
    paper:new T.MeshStandardMaterial({...paper,color:'#f4ead7',roughness:.82,bumpScale:.003}),
    shoji:new T.MeshStandardMaterial({...paper,map:shojiLight,color:'#c1a68d',roughness:1,bumpScale:.003,emissive:'#f3c5a0',emissiveMap:shojiLight,emissiveIntensity:.66}),
    shade:new T.MeshStandardMaterial({...paper,map:shadeLight,color:'#a7805d',roughness:1,emissive:'#ffebc9',emissiveMap:shadeLight,emissiveIntensity:2.16,bumpScale:.004}),
    lacquer:paint('#3d2820',.27,.12),clay:paint('#806a4b',.73,.03),ceramic,brass,
    vermilion:paint('#a6422a',.54),pine:paint('#243426',.86),
    ivory:paint('#e8d4ad',.69),ink:paint('#282d29',.62)
  };
}
export type RoomFinishes=ReturnType<typeof interiorFinishes>;

function inkPaper(c:CanvasRenderingContext2D,w:number,h:number,rng:()=>number){
  const wash=c.createLinearGradient(0,0,w,h);
  wash.addColorStop(0,'#ead8b4');wash.addColorStop(.52,'#f3e5c9');wash.addColorStop(1,'#dccba6');
  c.fillStyle=wash;c.fillRect(0,0,w,h);
  for(let i=0;i<w*h/28;i++){
    c.fillStyle=i%3?'rgba(75,57,40,.055)':'rgba(255,251,234,.7)';
    c.fillRect(rng()*w,rng()*h,.6+rng()*2,.6+rng()*.6);
  }
}
function ridge(c:CanvasRenderingContext2D,w:number,h:number,base:number,amplitude:number,tone:string,seed:number){
  const r=seededRandom(seed),pts:[number,number][]=[];
  const centre=.12+.68*r(),shoulder=centre-.28+.56*r();
  for(let x=-3;x<=w+3;x+=2){
    const u=x/w;
    const large=.83*Math.exp(-((u-centre)**2)/(.008+r()*.0003))+.35*Math.exp(-((u-shoulder)**2)/.023);
    const grain=.23*noise(u*7+seed,14)+.13*noise(u*19,seed)+.057*noise(u*47,seed)+.021*noise(u*120,seed);
    pts.push([x,base*h-(large*.72+grain)*amplitude*h]);
  }
  c.save();c.beginPath();c.moveTo(-3,h);pts.forEach(([x,y])=>c.lineTo(x,y));c.lineTo(w+3,h);c.closePath();c.clip();
  const shade=c.createLinearGradient(0,(base-amplitude*.72)*h,0,base*h+.07*h);
  shade.addColorStop(0,tone);shade.addColorStop(.7,tone);shade.addColorStop(1,'#d7d5bb');c.fillStyle=shade;c.fillRect(-3,0,w+6,h);
  // Broken, dry-brush rock faces run down from each ridge, leaving the snow bank clean.
  for(let j=1;j<pts.length;j++){
    const [x,y]=pts[j],slope=pts[j][1]-pts[j-1][1],light=slope<0;
    for(let k=0;k<(light?3:5);k++){
      const ox=x+r()*4,oy=y+r()*amplitude*h*.27,len=(.028+r()*.11)*h;
      const dx=len*(.12+.30*Math.sin(x*.071+seed)+r()*.22);
      c.beginPath();c.moveTo(ox,oy);c.bezierCurveTo(ox+dx*.28+3,oy+len*.20,ox+dx*.84-2,oy+len*.72,ox+dx,oy+len);
      c.strokeStyle=light?'rgba(239,233,207,'+(.12+r()*.44)+')':'rgba(38,50,45,'+(.07+r()*.33)+')';
      c.lineWidth=light?.7+r()*4.7:.4+r()*2.4;c.stroke();
    }
    for(let k=0;k<3;k++){const oy=y+r()*.18*h;c.fillStyle='rgba(38,46,41,.17)';c.fillRect(x+r()*5,oy,.5+r()*2,.6+r()*2);}
  }
  c.restore();

}
function pineInk(c:CanvasRenderingContext2D,x:number,y:number,s:number,r:()=>number){
  c.strokeStyle='#454f46';c.lineWidth=s*.065;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+s*.07,y-s*.7,x-s*.05,y-s);c.stroke();
  for(let i=0;i<8;i++){
    const p=i/8,bx=x-s*.04*p,by=y-s*(.18+p*.83),span=s*(1-p)*(.27+.2*r());
    for(const side of [-1,1]){
      c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo(bx+side*span*.7,by+s*.12,bx+side*span,by+s*.045);
      c.lineWidth=Math.max(1,s*.035);c.stroke();
      for(let j=0;j<7;j++){const px=bx+side*r()*span,py=by+s*.07;c.beginPath();c.moveTo(px,py);c.lineTo(px+side*(r()-.3)*s*.13,py-s*(.02+r()*.075));c.stroke();}
    }
  }
}
export function brushPainting(plum:boolean){
  const c=sheet(384,640),p=c.getContext('2d')!,r=seededRandom(plum?452:621);inkPaper(p,384,640,r);
  if(!plum){
    ridge(p,384,640,.44,.29,'#adb5a7',12);ridge(p,384,640,.66,.49,'#778577',928);ridge(p,384,640,.61,.40,'#59675f',422);
    const mist=p.createLinearGradient(0,320,0,506);mist.addColorStop(0,'rgba(227,222,202,0)');mist.addColorStop(.45,'rgba(227,222,202,.89)');mist.addColorStop(1,'#cad1bb');
    p.fillStyle=mist;p.fillRect(0,320,384,320);ridge(p,384,640,.82,.22,'#59695f',313);ridge(p,384,640,1,.34,'#4b5b50',128);
    for(let i=0;i<33;i++){const x=r()*384;pineInk(p,x,540+Math.abs(x-290)*.3+r()*33,16+r()*45,r);}
  }else{
    p.fillStyle='#c6a774';p.beginPath();p.arc(263,163,48,0,Math.PI*2);p.fill();
    for(let i=0;i<10;i++){
      const x=35+i*28,y=578-i*35-r()*38;
      p.beginPath();p.moveTo(-16,630);p.bezierCurveTo(17,540,138,505,x,y);p.strokeStyle='#55564b';p.lineWidth=2+(10-i)*.55;p.stroke();
      for(let j=0;j<5;j++){
        const ex=x+(r()-.5)*72,ey=y-15-r()*53;p.lineWidth=1.7;p.beginPath();p.moveTo(x,y);p.lineTo(ex,ey);p.stroke();
        for(let n=0;n<5;n++){p.fillStyle=n%3?'#9b5444':'#c98269';const a=n*1.257;p.beginPath();p.arc(ex+3*Math.cos(a),ey+3*Math.sin(a),2+r()*1.9,0,7);p.fill();}
      }
    }
  }
  // A carved, geometric seal. No invented calligraphy.
  p.strokeStyle='#ac503b';p.lineWidth=2.3;p.strokeRect(321,576,26,29);
  p.beginPath();p.moveTo(325,581);p.lineTo(340,581);p.lineTo(340,587);p.lineTo(330,587);p.lineTo(330,600);p.moveTo(335,593);p.lineTo(343,593);p.lineTo(343,600);p.stroke();
  return texture(c,true,false);
}

export function letterPaper(card:PostcardPayload,lang:Locale){
  const c=sheet(768,512),p=c.getContext('2d')!,map=texture(c,true,false);
  const mat=new T.MeshStandardMaterial({map,roughness:.91,emissive:'#423325',emissiveMap:map,emissiveIntensity:.32,side:T.DoubleSide});
  function draw(payload:PostcardPayload,locale:Locale,newYear:boolean){
    inkPaper(p,768,512,seededRandom(103));
    p.save();p.beginPath();p.rect(495,0,273,512);p.clip();p.translate(495,115);
    ridge(p,273,410,.78,.55,'#a2aa98',481);ridge(p,273,410,.91,.42,'#728578',744);
    pineInk(p,224,373,57,seededRandom(31));p.restore();
    const brush='"Songti SC","STKaiti",Georgia,serif';
    p.fillStyle='#433b30';p.font='italic 43px '+brush;p.fillText(t(locale,'card.heading'),36,80,425);
    p.font='27px '+brush;p.fillText(t(locale,'card.to')+' '+payload.to,39,140,424);
    p.fillStyle='#575040';p.font='italic 27px '+brush;
    let line='',y=202;
    const message=payload.msg||t(locale,'card.default');
    for(const ch of message){
      if(p.measureText(line+ch).width>410){p.fillText(line,42,y);y+=39;line='';}line+=ch;
    }
    p.fillText(line,42,y);p.font='25px '+brush;p.fillText(t(locale,'card.from')+' '+payload.from,40,448,420);
    p.strokeStyle='#99462e';p.lineWidth=2;p.strokeRect(663,408,78,57);p.fillStyle='#99462e';
    if(newYear){p.font='bold 26px Georgia';p.fillText(String(2027),668,445);}
    else {p.beginPath();p.arc(698,436,13,0,Math.PI*2);p.stroke();p.fillRect(690,424,2,24);p.fillRect(696,428,12,2);}
    map.needsUpdate=true;
  }
  draw(card,lang,false);return {mat,draw};
}

export function lanternPaper(amber:boolean){
  const c=sheet(256,256),p=c.getContext('2d')!,r=seededRandom(65);
  const g=p.createLinearGradient(0,0,0,256);
  const colors=amber?['#ac6938','#f3ba6f','#ffc780','#ce853f','#966237']:['#7b3021','#cf5731','#f48a46','#c43f25','#762b1c'];
  for(const [i,color] of colors.entries())g.addColorStop(i/4,color);
  p.fillStyle=g;p.fillRect(0,0,256,256);
  for(let i=0;i<4700;i++){p.fillStyle=i%2?'rgba(75,42,30,.12)':'rgba(255,236,181,.16)';p.fillRect(r()*256,r()*256,1+r()*3,1);}
  for(let y=0;y<256;y+=11){
    p.fillStyle='rgba(73,40,23,.34)';p.fillRect(0,y,256,1);
    p.fillStyle='rgba(255,228,166,.25)';p.fillRect(0,y+2,256,1);
  }
  for(let x=0;x<256;x+=32){p.fillStyle='rgba(63,31,18,.22)';p.fillRect(x,0,1,256);}
  const map=texture(c);return new T.MeshStandardMaterial({map,roughness:.88,emissive:0xffffff,emissiveMap:map,emissiveIntensity:amber?1.17:1.02});
}
