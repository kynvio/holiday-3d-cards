import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

const TAU = Math.PI * 2;
function grain(x:number, y:number) {
  const n = Math.imul(x | 0, 1597334677) ^ Math.imul(y | 0, 3812015801);
  return ((Math.imul(n ^ n >>> 13, 2246822519) >>> 0) / 4294967295) - .5;
}
function stratum(x:number,y:number) {
  const i=Math.floor(x),j=Math.floor(y);
  let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
  const a=grain(i,j),b=grain(i+1,j),c=grain(i,j+1),d=grain(i+1,j+1);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
function mapped(size:number, sample:(x:number,y:number,random:number,out:number[])=>void, bumpScale:number, roughness:number) {
  const sheets=Array.from({length:3},()=>{
    const c=document.createElement('canvas');c.width=c.height=size;
    const context=c.getContext('2d')!;
    return {c,context,pixels:context.createImageData(size,size)};
  });
  const rng=seededRandom(20261206),out=[0,0,0,0,0];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    sample(x/size,y/size,rng()-.5,out);
    const i=(y*size+x)*4;
    for(let n=0;n<3;n++){
      const a=sheets[n].pixels.data,v=out[n+2];
      a[i]=n?v:out[0];a[i+1]=n?v:out[1];a[i+2]=n?v:out[2];a[i+3]=255;
    }
  }
  const maps=sheets.map(({c,context,pixels},i)=>{
    context.putImageData(pixels,0,0);
    const t=new T.CanvasTexture(c);if(i===0)t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;
    return t;
  });
  return new T.MeshStandardMaterial({map:maps[0],bumpMap:maps[1],roughnessMap:maps[2],roughness,bumpScale});
}
function wood(parquet:boolean){
  return mapped(parquet?768:384,(x,y,n,out)=>{
    let u=x,v=y,plank=0,seam=0;
    if(parquet){
      const a=(x+y)*22,b=(y-x)*22;
      const i=Math.floor(a),j=Math.floor(b),k=((i+j)%8+8)%8;
      const horizontal=k<4, row=horizontal?j:i;
      const start=horizontal?i-k:j-(k-4);
      u=(horizontal?a:b)-start; v=(horizontal?b:a)-row;
      plank=grain(start,row)*28;
      const d=Math.min(u,4-u,v,1-v);seam=Math.max(0,1-d/.048);
      u=u/4+row*.29;
    }
    const sweep=stratum(u*4.1,v*5.6)+.30*stratum(u*11.7,v*7.2);
    const radial=v*(parquet?37:72)+.72*sweep+.16*Math.sin(TAU*(u+v*1.3));
    const latewood=Math.pow(.5+.5*Math.sin(TAU*radial),5);
    const pores=stratum(u*35.0,radial*6.2),ray=stratum(u*13.1,radial*1.15);
    const g=plank*.61+9*ray-6*latewood+n*8+8*pores+6*sweep-32*seam;
    out[0]=(parquet?103:90)+g;out[1]=(parquet?69:62)+g*.81;out[2]=(parquet?45:41)+g*.63;
    out[3]=132+ray*9-latewood*6+pores*9-seam*84+n*8;
    out[4]=169+ray*18+pores*12+n*9;
  },parquet?.011:.006,.75);
}
function rug(){
  // A braided spiral rug has two chevrons per crossing and irregular pale fibre tips.
  return mapped(896,(x,y,n,out)=>{
    x=(x-.5)*2;y=(y-.5)*2;
    const r=Math.hypot(x,y),a=Math.atan2(y,x),row=r*38+a/TAU, frac=row-Math.floor(row);
    const twist=Math.round(Math.max(1,Math.floor(row))*4.2)*a;
    const braid=.5+.5*Math.cos(twist+(frac-.5)*10*(frac<.5?1:-1));
    const cord=Math.pow(Math.max(0,Math.sin(frac*Math.PI)),.34);
    const light=cord*(.41+.59*braid),g=light*47+n*23+Math.sin(a*4+r*30)*4;
    // The undyed wool absorbs some of the fire spill. Keep the bound edge and the relief bright.
    const wool=.932+.046*T.MathUtils.smoothstep(r,.83,1);
    out[0]=(167+g)*wool;out[1]=(143+g*.98)*wool;out[2]=(118+g*.93)*wool;
    out[3]=53+light*157+n*22;out[4]=236-light*14;
  },.018,.95);
}
function textile(design:'plain'|'snow'|'tartan'|'cable'){
  const tile=mapped(384,(u,v,n,out)=>{
    const tx=u*72,ty=v*64,stitch=Math.cos(TAU*(ty+.52*Math.abs(tx%2-1)))*.5+.5;
    let rgb=[208,191,159];
    if(design==='snow'){
      const x=Math.round((u-.5)*40),y=Math.round((v-.51)*40),absX=Math.abs(x),absY=Math.abs(y);
      const stripe=Math.min(v,1-v)<.092 && Math.cos(v*TAU*36)>.05;
      const spoke=Math.min(absX,absY)===0 && Math.max(absX,absY)<15 || absX===absY && absX<11;
      const branch=[5,9].some(k=>absX+absY===k+3 && Math.min(absX,absY)<=3 || absX===k && absY>=k-3 && absY<=k || absY===k && absX>=k-3 && absX<=k);
      if(stripe||spoke||branch||((absX+absY)%5===0&&Math.max(absX,absY)>14&&absX%2===0))rgb=[67,75,61];
    }
    if(design==='tartan'){
      const a=u% .25,b=v%.25;
      if(a<.075||b<.075)rgb=[107,104,80];
      if(a<.04&&b<.04)rgb=[64,62,51];
      if(Math.abs(a-.14)<.009||Math.abs(b-.14)<.009)rgb=[145,87,59];
    }
    if(design==='cable'){
      const c=Math.cos(TAU*(u*6+.28*Math.sin(v*TAU*3)));
      rgb=c>.7?[216,191,154]:[173,137,104];
    }
    const fibres=8*stitch+n*18+4*Math.cos(TAU*tx);
    out[0]=rgb[0]+fibres;out[1]=rgb[1]+fibres;out[2]=rgb[2]+fibres;
    out[3]=95+stitch*72+n*22;out[4]=224+stitch*16;
  },.007,.94);
  return tile;
}
export function makeCabinMaterials(){
  const stone=mapped(384,(u,v,n,out)=>{
    const bedding=stratum(5.8*u,9.0*v),fracture=stratum(u*13.5+1.7*bedding,v*18.3-2*bedding);
    const grit=stratum(53.2*u,47.1*v);
    const fissure=Math.pow(Math.max(0,1-Math.abs(12.1*fracture+4.6*bedding)),4);
    const quartz=Math.pow(Math.max(0,(grit+.22)/.68),5)*16;
    const lichen=stratum(u*3.3+fracture,v*4.7+bedding);
    const granular=stratum(91.0*u+4*grit,84.0*v+3*bedding);
    const g=bedding*49+fracture*34+grit*22+n*17-20*fissure+quartz+granular*10;
    out[0]=81+g+lichen*15;out[1]=86+g*.97+lichen*2;out[2]=83+g*.92-lichen*15;
    out[3]=133+bedding*83+fracture*70+grit*40-fissure*44+n*17;
    out[4]=211+fracture*29+grit*17;
  },.013,.93);
  const char=mapped(256,(u,v,n,out)=>{
    const bark=stratum(24*u,4*v)+.36*stratum(48*u,16*v);
    const ash=Math.pow(Math.max(0,bark+.17),2)*58;
    const crack=Math.max(0,1-Math.abs(bark)*11);
    out[0]=24+ash+n*13-9*crack;out[1]=21+ash+n*10-9*crack;out[2]=18+ash+n*11-7*crack;
    out[3]=125+bark*47-crack*54+n*21;out[4]=225+bark*27;
  },.011,.96);
  const soot=mapped(192,(u,v,n,out)=>{
    const patina=24*stratum(7*u,5*v)+15*stratum(16*u+v,20*v)+n*16;
    out[0]=41+patina;out[1]=32+patina*.8;out[2]=27+patina*.77;out[3]=127+patina*2.1;out[4]=217+patina;
  },.004,.97);
  const embers=new T.MeshBasicMaterial({color:new T.Color(.76,.075,.004)});
  const birch=mapped(256,(u,v,n,out)=>{
    const rings=v*61+1.4*stratum(u*4.2,v*6.0);
    const lenticel=Math.pow(Math.max(0,Math.cos(rings*TAU)),1.3)*Math.max(0,stratum(u*8,v*22)+.08)*1.6;
    const patina=stratum(10*u,5*v)*33+stratum(27*u,9*v)*19+n*13;
    out[0]=144+patina-109*lenticel;out[1]=131+patina-105*lenticel;out[2]=103+patina*.85-84*lenticel;
    out[3]=138+patina*.9-44*lenticel;out[4]=203+14*lenticel+n*22;
  },.006,.93);
  const sapwood=new T.MeshStandardMaterial({color:0x947957,roughness:.92});
  const brass=new T.MeshStandardMaterial({color:0xbd9050,metalness:.73,roughness:.32});
  const woodMat=wood(false);
  const plain=textile('plain');
  return {floor:wood(true),wood:woodMat,rug:rug(),plain,snow:textile('snow'),tartan:textile('tartan'),knit:textile('cable'),stone,brass,char,soot,embers,birch,sapwood,
    iron:new T.MeshStandardMaterial({color:0x262624,metalness:.55,roughness:.56}),
    bark:new T.MeshStandardMaterial({color:0x4d3524,roughness:.82}),
    cream:new T.MeshStandardMaterial({color:0xd7c4a5,roughness:.44}),berry:new T.MeshStandardMaterial({color:0x873323,roughness:.52}),
    pine:new T.MeshStandardMaterial({color:0x294132,roughness:.82}),
    wax:new T.MeshStandardMaterial({color:0xf7dab0,emissive:0xffc17c,emissiveIntensity:.65,roughness:.74}),
    light:new T.MeshBasicMaterial({color:new T.Color(2.9,1.48,.50)}),
    glass:new T.MeshStandardMaterial({color:0x6e999e,metalness:.56,roughness:.20,transparent:true,opacity:.105,depthWrite:false})};
}
export type CabinMaterials=ReturnType<typeof makeCabinMaterials>;
