// Offline cylindrical matte, rendered from a continuous heightfield. Run with Node
// from the web project. The browser downloads only the resulting local texture.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const W=5120,H=1136,tau=Math.PI*2,eye=148,vertical=93/74,top=48/74;
let state=0x241bd09;
const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
const table=Float32Array.from({length:65536},rand);
const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
function noise(x,y){
  const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,a=u*u*(3-2*u),b=v*v*(3-2*v);
  const k=ix&255,k1=(ix+1)&255,j=(iy&255)<<8,j1=((iy+1)&255)<<8;
  return mix(mix(table[k+j],table[k1+j],a),mix(table[k+j1],table[k1+j1],a),b);
}
function fbm(x,z){
  return .507*noise(x,z)+.263*noise(x*2.08+13,z*2.08-24)+.132*noise(4.17*x-29,4.17*z+63)+.067*noise(8.3*x+11,8.3*z+5)+.031*noise(17*x,17*z);
}
// A hanging valley opens to the SW. Two oblique chains form the watershed behind it.
function height(x,z){
  const broad=fbm(x*.0012+83,z*.0012+119);
  const n=fbm(x*.0029+124,z*.0029+5);
  const valley=x+.35*z+136*Math.sin(z*.0021+.6);
  const rims=smooth(108,870,Math.abs(valley))*(70+230*broad);
  const crags=Math.abs(2*noise(x*.0031+7+1.5*n,z*.0023+79)-1);
  return 37+112*broad+rims+83*(n-.39)+43*crags*smooth(230,890,Math.hypot(x,z));
}
const pixels=new Uint8ClampedArray(W*H*3),depth=new Float32Array(W*H).fill(9000);
const sunAngle=(.57-.5)*tau,sunPitch=.303,sx=Math.sin(sunAngle),sz=-Math.cos(sunAngle);
const dx=new Float32Array(W),dz=new Float32Array(W);
const rowSlope=Array.from({length:H},(_,y)=>top-vertical*y/H);
for(let x=0;x<W;x++){const a=(x/W-.5)*tau;dx[x]=Math.sin(a);dz[x]=-Math.cos(a);}
// Cloud base and top are sampled at different altitudes. A displaced sample toward
// the moon gives the cloud bank its lit upper edge without outlining the hills.
for(let y=0;y<H;y++){
  const sl=rowSlope[y];
  for(let x=0;x<W;x++){
    const i=3*(y*W+x),inv=1/(.2+Math.max(sl,-.10)),u=dx[x]*inv*.96+82,v=dz[x]*inv*.96+23;
    const warp=noise(u*3,v*3);
    const d=fbm(u*3.2+warp*.95,v*3.2-warp*.56);
    const cloud=smooth(.39,.68,d),back=fbm(u*3.2+.056*sx+warp*.95,v*3.2+.056*sz-warp*.56);
    const rim=clamp(.5+(d-back)*5),dot=dx[x]*sx+dz[x]*sz;
    const halo=Math.exp(-8*Math.sqrt(Math.max(0,2-2*dot)+(sl-sunPitch)**2));
    const dist=Math.sqrt(Math.max(0,2-2*dot)+(sl-sunPitch)**2);
    const horizon=1-smooth(-.03,.72,sl),moon=1-smooth(.016,.0176,dist);
    const silver=moon*(205+22*noise(dx[x]*460+12,sl*650+73));
    const grain=(rand()-.5)*1.7;
    const c=cloud*(.60+.90*halo),light=c*(10+17*rim)+halo*10;
    const sky=[5+10*horizon+light,13+19*horizon+1.22*light,23+23*horizon+1.37*light];
    const star=rand()>.99965 && cloud<.49?rand()*89:0;
    pixels[i]=mix(sky[0],silver,moon)+star+grain;
    pixels[i+1]=mix(sky[1],silver+5,moon)+star+grain;
    pixels[i+2]=mix(sky[2],silver+8,moon)+star+grain;
  }
}
// Horizon scan with a depth buffer. Normals and aspect determine snow retention
// on each slope; the same depth buffer later clips every tree against the hillside.
for(let col=0;col<W;col++){
  let bottom=H;
  for(let d=42;d<5200 && bottom>0;d+=Math.max(1.8,d*.0047)){
    const x=dx[col]*d,z=dz[col]*d,h=height(x,z),y=Math.floor((top-(h-eye)/d)*H/vertical);
    if(y>=bottom)continue;
    const step=Math.max(3,d*.004),nx=(height(x+step,z)-h)/step,nz=(height(x,z+step)-h)/step;
    const dot=(.51-.72*nx*sx-.72*nz*sz)/Math.hypot(1,nx,nz);
    const sun=clamp((dot-.05)*1.4),rough=noise(x*.13,z*.13);
    const snow=.18+.82*smooth(.07,.72,dot+.32*(rough-.5));
    const rock=9+18*sun,visible=snow*(.77+.21*rough);
    const haze=1-Math.exp(-d*.00055);
    const rgb=[mix(rock,47+53*sun,visible),mix(rock+10,66+58*sun,visible),mix(rock+14,76+60*sun,visible)];
    for(let py=Math.max(y,0);py<bottom;py++){
      const k=py*W+col,i=k*3,t=(rand()-.5)*2;
      pixels[i]=mix(rgb[0],65,haze)+t;pixels[i+1]=mix(rgb[1],88,haze)+t;pixels[i+2]=mix(rgb[2],103,haze)+t;depth[k]=d;
    }
    bottom=Math.max(y,0);
  }
}
// Render twelve distinct snow-loaded fir silhouettes. Every bough has a bent spine,
// drooping needlelets, a dark lower apron and broken snow on its upper surface.
const sw=59,sh=126;
function sprite(){
  const img=new Uint8Array(sw*sh*2);
  const put=(x,y,val,r=1)=>{
    for(let yy=Math.max(0,Math.floor(y-r));yy<=Math.min(sh-1,Math.ceil(y+r));yy++)for(let xx=Math.max(0,Math.floor(x-r));xx<=Math.min(sw-1,Math.ceil(x+r));xx++){
      const dist=Math.hypot(xx-x,(yy-y)*1.13),a=clamp(r+.45-dist);
      if(!a)continue;const k=2*(yy*sw+xx);img[k]=mix(img[k],val,a);img[k+1]=Math.max(img[k+1],Math.round(a*255));
    }
  };
  const line=(x,y,xx,yy,v,r)=>{const n=Math.ceil(Math.hypot(xx-x,yy-y)*1.4);for(let j=0;j<=n;j++)put(mix(x,xx,j/(n||1)),mix(y,yy,j/(n||1)),v,r);};
  const lean=(rand()-.5)*5;
  line(29,2,29+lean,124,38,.66);
  for(let row=31;row>=1;row--){
    const f=row/33,cy=2+row*3.53,cx=29+f*lean;
    for(let j=0;j<6;j++){
      const side=j%2?1:-1,len=(2+25*f**.80)*(.35+.65*rand()),drop=1+len*(.18+.48*rand()),light=rand();
      for(let k=1;k<=15;k++){
        const q=k/15,px=cx+q*len*side,py=cy+drop*(1.45*q-.5*q*q)+1.0*Math.sin(q*9+row);
        const need=(.35+1.3*f+3.65*q*rand())*(1-.42*q);
        line(px,py,px+.35*side*need,py+need,23+31*rand(),.27+f*.29);
        if(light>.26 && (rand()>.20 || q<.43))put(px,py-.4,73+light*82+rand()*47,.24+.65*f*(1-.49*q));
      }
    }
  }
  return img;
}
const sprites=Array.from({length:14},sprite);
const trees=[];
for(let i=0;i<275000;i++){
  const a=rand()*tau-Math.PI,d=45+Math.pow(rand(),1.33)*2380;
  const x=Math.sin(a)*d,z=-Math.cos(a)*d,h=height(x,z);
  const grove=fbm(x*.015+3,z*.015+46);
  if(grove<.32 || (h>355 && rand()<.65))continue;
  const ht=(7.4+rand()*10.5)*(.76+.46*grove),screenH=H/vertical*ht/d;
  const cx=(a/tau+.5)*W,foot=(top-(h-eye)/d)*H/vertical;
  if(foot-screenH>H||foot<0)continue;
  trees.push({cx,foot,screenH,d,light:noise(x*.019,z*.019),img:sprites[Math.floor(rand()*sprites.length)]});
}
trees.sort((a,b)=>b.d-a.d);
for(const {cx,foot,screenH,d,light,img} of trees){
  const heightPix=Math.max(1,screenH),widthPix=heightPix*(sw/sh)*(W/tau)/(H/vertical);
  const x0=cx-widthPix/2,y0=foot-heightPix;
  const haze=1-Math.exp(-d*.00055),tint=.72+light*.40,skip=Math.max(1,Math.floor(sw/widthPix));
  for(let y=Math.max(0,Math.floor(y0));y<Math.min(H,foot);y++){
    const sy=Math.min(sh-1,Math.max(0,Math.floor((y+.5-y0)/heightPix*sh)));
    for(let x=Math.floor(x0);x<x0+widthPix;x++){
      const tx=Math.floor((x+.5-x0)/widthPix*sw);if(tx<0||tx>=sw)continue;
      const k=(sy*sw+tx)*2,opacity=img[k+1]/255;
      if(!opacity)continue;
      const visual=y*W+(x+W)%W;if(depth[visual]+.8<d)continue;
      const shade=img[k]*tint,alpha=opacity*(skip>6?.85:.98),j=visual*3;
      pixels[j]=mix(pixels[j],mix(3+shade*.53,66,haze),alpha);
      pixels[j+1]=mix(pixels[j+1],mix(11+shade*.66,89,haze),alpha);
      pixels[j+2]=mix(pixels[j+2],mix(16+shade*.78,103,haze),alpha);
      if(alpha>.5)depth[visual]=d;
    }
  }
}
// Low inversions collect above each valley floor and break where trees rise into them.
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const k=y*W+x,d=depth[k];if(d===9000)continue;
  const xx=dx[x]*d,zz=dz[x]*d,alt=eye+d*rowSlope[y];
  const w=fbm(xx*.009+27,zz*.009+61),bank=129+24*Math.sin(xx*.009+zz*.004)+25*(w-.50);
  const fog=clamp(.82*Math.exp(-((alt-bank)**2)/(2*15**2))*smooth(42,220,d)*(.67+.62*w)+.28*Math.exp(-((alt-bank-64)**2)/(2*19**2))*smooth(240,600,d));
  const i=k*3;
  pixels[i]=mix(pixels[i],83+w*9,fog);pixels[i+1]=mix(pixels[i+1],110+w*10,fog);pixels[i+2]=mix(pixels[i+2],128+w*9,fog);
}
await sharp(Buffer.from(pixels.buffer),{raw:{width:W,height:H,channels:3}}).webp({quality:87,effort:6}).toFile(fileURLToPath(new URL('./black-forest.webp',import.meta.url)));
