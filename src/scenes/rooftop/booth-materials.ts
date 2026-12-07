import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

export function boothFinish(kind:'walnut'|'upright'|'cast'|'reel') {
  const n=384, random=seededRandom(1900);
  const canvas=document.createElement('canvas');canvas.width=n;canvas.height=n;
  const relief=canvas.cloneNode(true) as HTMLCanvasElement;
  const c=canvas.getContext('2d')!, h=relief.getContext('2d')!;
  const paint=c.createImageData(n,n), reliefPixels=h.createImageData(n,n);
  const grain=Float32Array.from({length:256},()=>random()-.5);
  const slats=kind==='walnut'||kind==='upright';
  const base=slats?[93,57,33]:kind==='cast'?[47,46,39]:[171,126,69];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(kind==='upright'?y:x)/n,v=(kind==='upright'?x:y)/n, grit=random()-.5;
    let d:number;
    if(slats){
      const wave=v*161+1.9*Math.sin(u*6.28+v*18)+1.15*Math.sin(u*12.56+v*33);
      const knot=Math.exp(-((u-.34)**2/.104+(v-.67)**2/.0019));
      const g=wave+4*knot, row=Math.floor(g);
      d=18*grain[row&255]+5*Math.cos(g*3.2)+4*Math.sin(g*.36)+grain[(Math.floor(g*3))&255]*8;
      d-=11*knot;d+=4.5*grit;
    }else if(kind==='cast'){
      d=12*grit+3*Math.sin(12*u+5*Math.sin(9*v))+4*Math.sin(v*31+8*u);
    }else{
      const r=Math.hypot(u-.5,v-.5);
      d=3*Math.sin(r*2120)+3*Math.sin(r*630)+grit*6+1.5*Math.sin(45*u+v*94);
    }
    const i=(x+n*y)*4;
    paint.data.set([base[0]+d,base[1]+d*.82,base[2]+d*.65,255],i);
    const z=135+d*1.92;reliefPixels.data.set([z,z,z,255],i);
  }
  c.putImageData(paint,0,0);h.putImageData(reliefPixels,0,0);
  const map=new T.CanvasTexture(canvas), details=new T.CanvasTexture(relief);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;details.anisotropy=4;
  return new T.MeshStandardMaterial({map,bumpMap:details,roughnessMap:details,
    roughness:slats?.99:kind==='reel'?.83:.96,bumpScale:slats?.005:.0018,
    metalness:slats?.02:kind==='cast'?.54:.69});
}

// Cut velvet changes value when the nap changes direction, even on a single dyed bolt.
export function velvetNap(){
  const size=256, random=seededRandom(3527);
  const cloth=document.createElement('canvas');cloth.width=size;cloth.height=size;
  const c=cloth.getContext('2d')!,pixels=c.createImageData(size,size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,w=u+.035*Math.sin(v*13)+.014*Math.cos(24*v+6*u);
    const brushed=Math.sin(16*w+.7*Math.sin(v*13))+Math.sin(37*w+v*6)+.6*Math.sin(70*w+7*v);
    const f=213+9*brushed+33*(random()-.5)+2*Math.sin(2*x-y);
    pixels.data.set([f,f,f,255],(x+size*y)*4);
  }
  c.putImageData(pixels,0,0);const tex=new T.CanvasTexture(cloth);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
