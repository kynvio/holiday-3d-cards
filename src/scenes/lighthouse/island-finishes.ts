import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

function texture(surface: HTMLCanvasElement, color = true) {
  const t = new T.CanvasTexture(surface);
  if (color) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// Periodic noise makes adjoining faces share the same weathering at UV seams.
const random = seededRandom(193477);
const grain = Float32Array.from({ length: 256 * 256 }, () => random());
function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const at = (a: number, b: number) => grain[((j+b)&255)*256+((i+a)&255)];
  return (at(0,0)*(1-u)+at(1,0)*u)*(1-v)+(at(0,1)*(1-u)+at(1,1)*u)*v;
}

function paintedSurface(kind: 'tower'|'cottage'|'basalt'|'slate'|'roofSnow') {
  const w = kind === 'tower' ? 1024 : 512, h = 512;
  const color = document.createElement('canvas'), relief = document.createElement('canvas');
  color.width = relief.width = w; color.height = relief.height = h;
  const c = color.getContext('2d')!, r = relief.getContext('2d')!;
  const rgb = c.createImageData(w,h), grey = r.createImageData(w,h);
  for (let y = 0; y<h; y++) for (let x = 0; x<w; x++) {
    const u=x/w, v=y/h;
    const fine=grain[(y&255)*256+(x&255)], n=noise(u*64,v*64), blot=noise(u*16,v*8);
    let red=0, green=0, blue=0, height=.5;
    if (kind==='roofSnow') {
      // Wind scours the ridge and eaves, uncovering the staggered rows of slate.
      const drift=noise(u*19+v*.7,v*8), cracks=noise(u*65,v*29);
      const exposure=Math.min(1,Math.max(0,(.42-drift*.50-blot*.20-cracks*.22-fine*.08)*9));
      const edge=Math.min(1,exposure*(.6+Math.pow(Math.abs(v-.5)*2,.7)*.7));
      const shingle=grain[((Math.floor(v*19)&255)*256+(Math.floor(u*21+Math.floor(v*19)%2*.5)&255))];
      const snow=221+(n-.5)*11+(blot-.5)*14+(fine-.5)*8;
      red=snow*(1-edge)+(69+shingle*26)*edge;green=(snow+6)*(1-edge)+(71+shingle*26)*edge;blue=(snow+8)*(1-edge)+(67+shingle*26)*edge;
      height=.68+drift*.17+n*.08+fine*.07-.24*edge;
    } else if (kind==='basalt') {
      const band=noise(u*26+blot*2,v*2)*.52+noise(u*95+v*4,v*9)*.31+fine*.17;
      const seam=Math.max(0,1-15*Math.abs(noise(u*11+v*.5,v*4)-.37));
      const s=38+band*92+n*13-blot*12-seam*28;
      red=s*.90; green=s*.98; blue=s; height=band*.7+n*.2-seam*.1;
    } else {
      const rows=kind==='tower'?39:kind==='cottage'?12:19, cols=kind==='tower'?64:kind==='cottage'?14:15;
      const warp=noise(u*128,v*128)-.5;
      const row=(v+(blot-.5)*.010+warp*.0018)*rows, j=Math.floor(row);
      const xrow=u*cols+(j%2)*.5+.12*noise(u*cols,j*.97);
      const fy=row-Math.floor(row), fx=xrow-Math.floor(xrow);
      const gap=Math.min(fy,1-fy,fx*1.75,(1-fx)*1.75);
      const joint=Math.min(1,Math.max(0,(gap-.012)*17));
      const block=grain[((j&255)*256+(Math.floor(xrow)&255))];
      const rough=(fine-.5)*21+(n-.5)*29+(blot-.5)*35+(block-.5)*30;
      if (kind==='tower') {
        const redStripe=Math.floor(v*4.0)%2===0;
        const coarse=noise(u*75,v*50)*.39+noise(u*146,v*89)*.25+blot*.20+fine*.16;
        const worn=Math.min(1,Math.max(0,(coarse-.62)*16));
        const tint=redStripe?[144,58,43]:[209,200,173];
        red=tint[0]*(1-worn)+129*worn; green=tint[1]*(1-worn)+118*worn;
        blue=tint[2]*(1-worn)+94*worn;
      } else if (kind==='cottage') { red=183; green=164; blue=137; }
      else {red=76;green=76;blue=73;}
      const reliefEdge=gap<.13? (fy>.5?1:-1)*7:0;
      red=(red+rough+reliefEdge)*(.63+.37*joint);
      green=(green+rough+reliefEdge)*(.62+.38*joint);
      blue=(blue+rough+reliefEdge)*(.62+.38*joint);
      height=.2+joint*.41+blot*.15+n*.14+fine*.10;
    }
    const k=(y*w+x)*4;
    rgb.data.set([red,green,blue,255],k); grey.data.set([height*255,height*255,height*255,255],k);
  }
  c.putImageData(rgb,0,0); r.putImageData(grey,0,0);
  const bump = texture(relief,false);
  return new T.MeshStandardMaterial({map:texture(color),bumpMap:bump,bumpScale:kind==='basalt'?.052:.036,roughnessMap:bump,roughness:.98});
}

export function islandFinishes() {
  const metal = (color: number, roughness: number, metalness: number) => new T.MeshStandardMaterial({color,roughness,metalness});
  const amber = new T.MeshStandardMaterial({color:0xffce86,emissive:0xffb354,emissiveIntensity:1.65,roughness:.33});
  const rock = paintedSurface('basalt'); rock.vertexColors=true; rock.flatShading=true;
  return {
    rock, masonry:paintedSurface('cottage'), tower:paintedSurface('tower'), slate:paintedSurface('slate'), roofSnow:paintedSurface('roofSnow'),
    bronze:metal(0x96754c,.37,.73), iron:metal(0x373f3e,.52,.70), wood:metal(0x5a3625,.83,0),
    snow:metal(0xd8e5e8,.87,.03), sill:metal(0xc8ad87,.81,.02),
    needles:metal(0x254332,.9,0), berries:metal(0x9c3429,.45,.1), amber,
  };
}
export type IslandFinishes = ReturnType<typeof islandFinishes>;
