import * as T from 'three';
import { seededRandom, pbr } from '../../engine/geometry';
import { canvas, texture, noise } from './exterior-landscape';

function timber(bark:boolean) {
  const w=384,h=512,c=canvas(w,h),b=canvas(w,h),g=c.getContext('2d')!,bg=b.getContext('2d')!;
  const d=g.createImageData(w,h),r=bg.createImageData(w,h),rnd=seededRandom(bark?7766:3455);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,i=(x+y*w)*4,fine=rnd()-.5;
    const drift=noise(u*6+1,v*3.7),detail=noise(u*63,v*12);
    const wave=Math.sin(173*u+8*drift+3*noise(u*5,v*1.45)+1.3*detail);
    const fissure=bark?Math.max(0,1-Math.abs(wave)*3):Math.max(0,1-Math.abs(wave)*5);
    const deep=noise(u*34+drift*2,v*9);
    const l=bark?22+56*deep+28*detail-31*fissure+fine*19:63+93*(drift*.57+detail*.16+deep*.27)+wave*6-fissure*13+fine*9;
    const moss=bark?Math.max(0,deep-.63)*37:0;
    d.data[i]=l*(bark?.92:1.19);d.data[i+1]=l*(bark?.79:.745)+moss;d.data[i+2]=l*(bark?.63:.443);d.data[i+3]=255;
    r.data[i]=r.data[i+1]=r.data[i+2]=bark?l*2:100+l;r.data[i+3]=255;
  }
  g.putImageData(d,0,0);bg.putImageData(r,0,0);
  const map=texture(c),bump=new T.CanvasTexture(b);map.wrapS=map.wrapT=bump.wrapS=bump.wrapT=T.RepeatWrapping;
  map.repeat.set(bark?3:1,bark?4:1);bump.repeat.copy(map.repeat);
  return new T.MeshStandardMaterial({map,bumpMap:bump,roughnessMap:bump,bumpScale:bark?.067:.017,roughness:.9});
}
function crownGlass(){
  const w=254,h=320,c=canvas(w,h),relief=canvas(w,h),g=c.getContext('2d')!,gr=relief.getContext('2d')!;
  const rgb=g.createImageData(w,h),height=gr.createImageData(w,h),rnd=seededRandom(29815);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/(w-1),v=y/(h-1),edge=Math.min(1,u*8.7,(1-u)*8.7,v*9,(1-v)*9);
    const distortion=noise(u*6.7,v*4.3),swirl=noise(u*18+distortion*3.8,v*14+distortion);
    const ripple=Math.sin((u*6.8+.19*Math.sin(v*9+u*3)+distortion*.45)*Math.PI*2);
    const flame=Math.exp(-((u-.45-.021*Math.sin(v*22))**2/.020 + (v-.63)**2/.098));
    const light=.23+.32*edge+.26*swirl+.09*distortion+.081*ripple+.32*flame+.029*rnd();
    const i=(x+y*w)*4;rgb.data[i]=68+203*light;rgb.data[i+1]=8+161*light+43*flame;rgb.data[i+2]=2+45*light+52*flame;rgb.data[i+3]=255;
    height.data[i]=height.data[i+1]=height.data[i+2]=94+26*ripple+55*swirl;height.data[i+3]=255;
  }
  g.putImageData(rgb,0,0);gr.putImageData(height,0,0);
  // Trapped air bubbles and a pair of shallow crown-glass runnels interrupt the reflection.
  for(let i=0;i<210;i++){
    const x=rnd()*w,y=rnd()*h,r=.35+rnd()**3*2.7;
    g.strokeStyle='rgba(115,63,31,.32)';g.lineWidth=.69;g.beginPath();g.ellipse(x,y,r*.67,r,.21,0,Math.PI*2);g.stroke();
    g.fillStyle='rgba(255,240,175,.6)';g.fillRect(x-.36*r,y-.56*r,.7,1);
  }
  const map=texture(c),bump=new T.CanvasTexture(relief);
  map.wrapS=bump.wrapS=T.RepeatWrapping;
  return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#ffde93',emissiveIntensity:1.12,bumpMap:bump,bumpScale:.003,roughness:.24,metalness:.09});
}
export function splitSandstone(){
  const c=canvas(224,224),b=canvas(224,224),g=c.getContext('2d')!,bg=b.getContext('2d')!;
  const rgb=g.createImageData(224,224),depth=bg.createImageData(224,224),r=seededRandom(47295);
  for(let y=0;y<224;y++)for(let x=0;x<224;x++){
    const u=x/224,v=y/224,i=(x+y*224)*4,n=noise(u*4.2,v*6+.15*Math.sin(u*9));
    const fault=Math.abs(Math.sin(v*31+n*7+noise(u*16,v*22)*1.2));
    const cleft=Math.max(0,1-fault*5)*19,granule=noise(u*51,v*49);
    const tone=62+55*n+62*granule+22*r()-cleft;
    rgb.data[i]=tone*1.04;rgb.data[i+1]=tone*.95;rgb.data[i+2]=tone*.80;rgb.data[i+3]=255;
    depth.data[i]=depth.data[i+1]=depth.data[i+2]=tone+25*granule-cleft;depth.data[i+3]=255;
  }
  g.putImageData(rgb,0,0);bg.putImageData(depth,0,0);const map=texture(c),bump=new T.CanvasTexture(b);
  map.wrapS=map.wrapT=bump.wrapS=bump.wrapT=T.RepeatWrapping;map.repeat.set(4,4);bump.repeat.set(4,4);
  return new T.MeshStandardMaterial({map,bumpMap:bump,roughnessMap:bump,bumpScale:.023,roughness:.96});
}
export function exteriorFinishes(){
  const wood=timber(false),bark=timber(true),dark=wood.clone();dark.color.set('#9b8175');
  const cut=wood.clone();cut.color.setRGB(1.34,1.14,.89);cut.roughness=.66;cut.emissive.set('#735031');cut.emissiveIntensity=.14;
  const tile=wood.clone();tile.color.set('#cf8270');
  const snow=pbr('#cddbe3',.86),ice=pbr('#adccdc',.33,.14);
  const bronze=pbr('#a47345',.37,.63),gold=pbr('#edb967',.32,.68),iron=pbr('#514438',.42,.59);
  const shadow=pbr('#231b17',.81),bird=pbr('#b07c47',.57),ivory=pbr('#e9c99b',.55);
  const glow=crownGlass();
  return {wood,bark,dark,cut,tile,snow,ice,bronze,gold,iron,shadow,bird,ivory,glow};
}
export type ExteriorFinishes=ReturnType<typeof exteriorFinishes>;

export function brassBob(){
  const c=canvas(320,320),g=c.getContext('2d')!,d=g.createImageData(320,320),rng=seededRandom(51821);
  for(let y=0;y<320;y++)for(let x=0;x<320;x++){
    const r=Math.hypot(x-160,y-160),a=Math.atan2(y-160,x-160),shine=.5+.5*Math.cos(2*a-1.0);
    const grain=.42*noise(x*.056,y*.067)+.58*rng();
    const v=.49+.46*shine**2+.12*grain+.027*Math.sin(r*3.63);
    const i=(x+y*320)*4;d.data[i]=251*v;d.data[i+1]=173*v;d.data[i+2]=73*v;d.data[i+3]=255;
  }
  g.putImageData(d,0,0);const map=texture(c);
  return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#f8b968',emissiveIntensity:.43,metalness:.45,roughness:.31});
}
export function dialMaterial(){
  const c=canvas(768,768),g=c.getContext('2d')!,rnd=seededRandom(19345),ctr=384;
  g.translate(ctr,ctr);
  const metal=g.createRadialGradient(18,-128,16,10,55,460);
  metal.addColorStop(0,'#fff1ba');metal.addColorStop(.4,'#e9bc77');metal.addColorStop(.77,'#c78e48');metal.addColorStop(.92,'#f3c685');metal.addColorStop(1,'#76431f');
  g.fillStyle=metal;g.fillRect(-ctr,-ctr,768,768);
  for(let i=0;i<4200;i++){
    const a=rnd()*Math.PI*2,r=245+rnd()*143;
    g.strokeStyle=i%3?'rgba(75,39,14,.15)':'rgba(255,231,173,.35)';g.lineWidth=.35+rnd()*.7;
    g.beginPath();g.arc(0,0,r,a,a+rnd()*.09);g.stroke();
  }
  for(const r of [252,259,270,354,366,378]) {
    g.strokeStyle=r%2?'#eacc92':'#684c2d';g.lineWidth=r===259?5:2;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
  }
  for(let i=0;i<60;i++){
    g.save();g.rotate(i*Math.PI/30);g.fillStyle='#49331f';g.fillRect(-1.45,-364,2.9,i%5?7:14);g.restore();
  }
  g.save();g.beginPath();g.arc(0,0,249,0,Math.PI*2);g.clip();
  const glass=g.createLinearGradient(0,-240,0,249);
  glass.addColorStop(0,'#ab582d');glass.addColorStop(.43,'#ffad44');glass.addColorStop(.72,'#ed993b');glass.addColorStop(1,'#ac652c');g.fillStyle=glass;g.fillRect(-250,-250,500,500);
  g.strokeStyle='#925524';g.lineWidth=5;
  for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(i*84,-260);g.lineTo(i*84,260);g.stroke();}
  for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(-260,i*93);g.lineTo(260,i*93);g.stroke();}
  // The big tree has individual drooping shoots, bark, beads and wick-lit candles.
  // A small toothed winding wheel and its barrel sit on the bench to its left.
  g.save();g.translate(-146,164);g.rotate(-.18);
  g.fillStyle='#815326';g.beginPath();
  for(let i=0;i<96;i++){
    const a=i*Math.PI/48,r=i%4<2?56:51;
    if(i)g.lineTo(Math.cos(a)*r,Math.sin(a)*r);else g.moveTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  g.closePath();g.arc(0,0,40,0,Math.PI*2,true);g.fill();
  g.strokeStyle='#986235';g.lineWidth=7;for(let i=0;i<3;i++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(-45,0);g.lineTo(45,0);g.stroke();}
  g.fillStyle='#b47c40';g.beginPath();g.arc(0,0,8,0,Math.PI*2);g.fill();g.restore();
  g.save();g.translate(82,235);g.scale(.92,.97);
  g.fillStyle='#6c4828';g.fillRect(-4,-274,8,282);
  g.lineCap='round';
  for(let k=0;k<47;k++){
    const t=k/46,yy=-294+t*278;
    for(let j=0;j<5;j++){
      const side=j%2?1:-1,length=(5+t*92)*(.37+.68*rnd()),sag=2+length*(.12+.22*rnd());
      const x0=3*(rnd()-.5),y0=yy+(rnd()-.5)*8,tipX=x0+side*length,tipY=y0+sag;
      g.strokeStyle=j<2?'#46422a':'#77602d';g.lineWidth=1.8+3.1*t;
      g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(tipX-side*length*.33,tipY+7,tipX,tipY);g.stroke();
      for(let n=0;n<22;n++){
        const f=n/22,px=x0+(tipX-x0)*f,py=y0+sag*f+4*Math.sin(f*Math.PI),s=3+(5+4*t)*rnd();
        g.strokeStyle=['#464b30','#5e5c35','#77703c','#9a8045','#b89b56'][Math.floor(rnd()*5)];
        g.lineWidth=.8+1.6*rnd();g.beginPath();g.moveTo(px,py-1);g.lineTo(px+side*s*.79,py+s*(n%3?.77:-.32));g.stroke();
      }
    }
  }
  for(let i=0;i<65;i++){
    const t=.13+.84*rnd(),yy=-294+t*278,x=(rnd()-.5)*157*t,r=1.3+1.6*rnd();
    g.fillStyle=i%4?'#bd8a38':'#954828';g.beginPath();g.arc(x,yy,r,0,Math.PI*2);g.fill();
    g.fillStyle='#e7b85a';g.fillRect(x-r*.36,yy-r*.57,r*.54,r*.6);
    if(i%5===0){
      g.fillStyle='#dbad62';g.fillRect(x-1,yy-7,2.5,7);
      const halo=g.createRadialGradient(x,yy-9,.2,x,yy-9,8);
      halo.addColorStop(0,'rgba(255,240,159,.96)');halo.addColorStop(1,'rgba(250,175,60,0)');
      g.fillStyle=halo;g.fillRect(x-8,yy-17,16,16);g.fillStyle='#fff0b0';g.fillRect(x-.65,yy-11,1.3,3.4);
    }
  }
  g.restore();
  g.restore();g.strokeStyle='#714c25';g.lineWidth=7;g.beginPath();g.arc(0,0,249,0,Math.PI*2);g.stroke();
  const map=texture(c);
  return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#ffd09a',emissiveIntensity:.62,metalness:.18,roughness:.48});
}
export function snowBough(){
  const c=canvas(620,264),g=c.getContext('2d')!,rnd=seededRandom(7729);
  const slope=(x:number)=>40+95*(x/620)**.9+Math.sin(x/91)*13;
  g.lineCap='round';
  for(let i=0;i<87;i++){
    const x=12+i*6.85,y=slope(x),d=i%2?1:-1,len=(22+65*rnd())*(1-i/125);
    const endX=x+32+len*.38,endY=y+len*d*.73+len*.37;
    g.strokeStyle='#2a322b';g.lineWidth=1.5+len*.042;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+len*.54,y+len*.2,endX,endY);g.stroke();
    for(let j=0;j<30;j++){
      const t=j/30,xx=x+(endX-x)*t,yy=y+(endY-y)*t*t;
      const blade=(8+rnd()*12)*(1-t*.67),side=j%2?1:-1;
      g.lineWidth=.8+rnd()*.8;g.strokeStyle=['#1d3639','#36504c','#344540','#253b37'][j%4];
      g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+blade*(.45+rnd()*.5),yy+side*blade+4);g.stroke();
    }
    if(i%3!==1){
      for(let j=0;j<11;j++){
        const t=j/13,xx=x+(endX-x)*t,yy=y+(endY-y)*t*t,sz=(4+len*.074)*(1-.55*t);
        g.fillStyle='#7290a4';g.beginPath();g.ellipse(xx,yy-1,sz*1.4,sz*.78,.26,0,Math.PI*2);g.fill();
        g.fillStyle='#bdcdd8';g.beginPath();g.ellipse(xx-1,yy-sz*.5,sz*1.24,sz*.53,.2,0,Math.PI*2);g.fill();
      }
    }
  }
  return new T.MeshBasicMaterial({map:texture(c),alphaTest:.34,side:T.DoubleSide,color:'#a4bdcc'});
}
