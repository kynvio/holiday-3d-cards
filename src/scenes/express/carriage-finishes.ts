import * as T from 'three';
import { seededRandom } from '../../engine/geometry';
import { surfaceMaterial } from '../../engine/procedural-textures';

function canvas(size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}
function texture(c: HTMLCanvasElement, color = true) {
  const t = new T.CanvasTexture(c);
  t.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// Continuous burl figure, crushed velvet nap, and alternating warp/weft. All are
// generated in sRGB so their physical colour still responds to the individual lamps.
function finish(kind: 'veneer'|'carpet'|'velvet'|'damask'|'hide', rgb: [number,number,number], seed: number) {
  const c = canvas(256), r = canvas(256);
  const a = c.getContext('2d')!, b = r.getContext('2d')!;
  const pix = a.createImageData(256,256), relief = b.createImageData(256,256);
  const random = seededRandom(seed);
  for (let y = 0; y < 256; ++y) for (let x = 0; x < 256; ++x) {
    const i = (y*256+x)*4, noise = random()-.5;
    const u=x*Math.PI/128,v=y*Math.PI/128;
    const wave=Math.sin(u*2+2*Math.sin(v*2))+.5*Math.sin(u*4-v*3);
    let d = noise*14 + wave*3;
    if (kind === 'veneer') {
      const grain = u * 21 + wave*4 + 2.2*Math.cos(v+u*2);
      d += 8*Math.cos(grain)+3*Math.sin(grain*4)+9*wave;
    } else if(kind === 'carpet' || kind === 'damask') {
      d += 2.8*Math.cos(x*Math.PI)+3.2*Math.cos(y*Math.PI/2)+4*Math.sin(u*8)*Math.cos(v*6);
    } else if(kind==='velvet') {
      d += 5*Math.sin(v*6+wave*3)+2*Math.cos(u*8-v*7)+noise*5;
    }
    const h=158+d*.9;
    pix.data.set([rgb[0]+d,rgb[1]+d*.7,rgb[2]+d*.46,255],i);
    relief.data.set([h,h,h,255],i);
  }
  a.putImageData(pix,0,0);b.putImageData(relief,0,0);
  if(kind==='damask' || kind==='carpet') {
    a.strokeStyle = kind==='damask'?'rgba(116,85,48,.54)':'rgba(185,118,84,.15)';
    a.fillStyle = kind==='damask'?'rgba(120,88,46,.37)':'rgba(178,112,86,.16)';
    a.lineWidth = kind==='damask'?1.25:.85;
    for (let row=-1;row<5;row++)for(let col=-1;col<5;col++){
      a.save();a.translate(col*64+(row%2)*32,row*64);
      for(const sign of [-1,1]) {
        a.save();a.scale(sign,1);
        a.beginPath();a.moveTo(0,26);a.bezierCurveTo(24,12,29,4,11,-4);a.bezierCurveTo(6,-8,6,-16,13,-17);a.stroke();
        for(let j=0;j<3;j++){
          const xx=3+j*4,yy=12-j*7;
          a.beginPath();a.moveTo(xx,yy);a.quadraticCurveTo(xx+2,yy-9,xx+14,yy-9);a.quadraticCurveTo(xx+9,yy,xx,yy);a.fill();
        }
        a.restore();
      }
      a.beginPath();a.moveTo(0,-23);a.bezierCurveTo(-7,-13,-6,-8,0,-3);a.bezierCurveTo(6,-8,7,-13,0,-23);a.fill();a.restore();
    }
  }
  const reliefMap=texture(r,false), colorMap=texture(c);
  return new T.MeshStandardMaterial({map:colorMap,bumpMap:reliefMap,roughnessMap:reliefMap,
    roughness:kind==='veneer'?.52:kind==='hide'?.72:.94,metalness:kind==='veneer'?.13:0,
    bumpScale:kind==='veneer'?.005:.0022});
}

function frostPane() {
  const c=canvas(512), g=c.getContext('2d')!, random=seededRandom(1225);
  // Fern-like dendrites grow inward only at the corners. The centre stays clear.
  for(const flip of [-1,1])for(const vert of [-1,1]){
    g.save();g.translate(flip<0?512:0,vert<0?512:0);g.scale(flip,vert);
    for(let i=0;i<145;i++){
      const x=random()**2*155,y=random()**2*110;
      if(x*y>1250)continue;
      const dx=5+random()*22,dy=4+random()*26;
      g.strokeStyle='rgba(211,233,242,'+(.14+random()*.42)+')';g.lineWidth=.75+random()*.7;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+dy);
      for(let j=1;j<8;j++) {
        const t=j/8,rx=x+t*dx,ry=y+t*dy,q=(1-t)*.38;
        g.moveTo(rx+dx*q,ry+dy*q*.05);g.lineTo(rx,ry);g.lineTo(rx+dx*q*.06,ry+dy*q);
      }
      g.stroke();
    }
    g.restore();
  }
  return new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false,side:T.DoubleSide,color:0xbcd5e7});
}
function rackWeave(){
  const c=canvas(64),g=c.getContext('2d')!;
  for (let k=-2;k<=2;k++)for(const slope of [-1,1]){
    const y=k*64;
    g.strokeStyle='#805733';g.lineWidth=4;g.beginPath();g.moveTo(0,y);g.lineTo(64,y+slope*64);g.stroke();
    g.strokeStyle='#b18c53';g.lineWidth=1.5;g.beginPath();g.moveTo(0,y-.75);g.lineTo(64,y-.75+slope*64);g.stroke();
  }
  const map=texture(c);map.repeat.set(6,105);
  return new T.MeshStandardMaterial({map,alphaTest:.27,side:T.DoubleSide,roughness:.45,metalness:.48});
}
export function carriageFinishes() {
  const floor=surfaceMaterial('deck',1);
  for(const t of [floor.map,floor.bumpMap,floor.roughnessMap]) t?.repeat.set(2.5,8);
  const brass=surfaceMaterial('brass');brass.roughness=.38;brass.metalness=.78;brass.bumpScale=.0014;
  const walnut=finish('veneer',[103,64,39],75),carpet=finish('carpet',[95,30,29],10);
  // The rubbed shellac on the vault scatters the image of each pendant across the grain.
  const vault=walnut.clone();
  vault.roughnessMap=null;vault.roughness=.59;vault.metalness=.095;vault.bumpScale=.0026;
  for(const t of [carpet.map,carpet.bumpMap,carpet.roughnessMap])t?.repeat.set(1.1,9);
  const damask=finish('damask',[201,181,149],16);damask.side=T.DoubleSide;
  for(const t of [damask.map,damask.bumpMap,damask.roughnessMap])t?.repeat.set(1.5,3.2);
  const opal=new T.MeshStandardMaterial({color:'#efd2a3',emissive:'#f6bd77',emissiveIntensity:.78,roughness:.31});
  const glint=new T.MeshBasicMaterial({color:new T.Color(2.1,1.16,.42)});
  return {floor,walnut,vault,brass,carpet,damask,opal,glint,frost:frostPane(),weave:rackWeave(),
    velvet:finish('velvet',[48,73,59],7),burgundy:finish('velvet',[111,38,36],9),
    hide:finish('hide',[104,63,40],8),kraft:finish('carpet',[151,119,86],19),
    rubbed:new T.MeshStandardMaterial({color:'#5e422d',metalness:.69,roughness:.38}),
    goldSilk:new T.MeshStandardMaterial({color:'#b78c49',metalness:.28,roughness:.63}),
    pine:new T.MeshStandardMaterial({color:'#354835',roughness:.86,side:T.DoubleSide}),
    russet:new T.MeshStandardMaterial({color:'#6e2521',roughness:.44})
  };
}
export type CarriageFinishes = ReturnType<typeof carriageFinishes>;
