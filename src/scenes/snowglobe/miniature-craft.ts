import * as T from 'three';
import { Workshop, lathe, roundedBox, type XYZ } from '../../engine/geometry';

type FinishSample = [number, number, number, 'grain'|'porcelain'|'knit'|'metal'|'paper'|'glow'|'print'];
const finishes = {
  walnut:[0x76432a,.46,.03,'grain'], pear:[0xb77b4d,.51,.02,'grain'],
  ivory:[0xf1dfc5,.33,.03,'porcelain'], biscuit:[0xd6ab81,.51,.02,'porcelain'],
  russet:[0xa9613e,.45,.02,'porcelain'], chestnut:[0x855034,.38,.02,'porcelain'],
  pine:[0x345947,.94,0,'knit'], claret:[0x9c4836,.92,0,'knit'],
  tweed:[0x52605b,.94,0,'knit'], wool:[0xe2cda7,.88,0,'knit'],
  brass:[0xcd9e60,.34,.64,'metal'], gold:[0xecd49b,.28,.62,'metal'],
  iron:[0x374342,.49,.36,'metal'], onyx:[0x261d19,.18,.05,'porcelain'],
  tan:[0xbf885c,.69,.03,'porcelain'], paper:[0xefdbc0,.86,0,'paper'],
  amber:[0xffbb60,.29,.1,'glow'], teal:[0x69a6a3,.22,.45,'metal'],
  print:[0xe6d1ac,.68,0,'print'], snow:[0xfcf1dc,.4,.02,'porcelain'],
  cherry:[0x883d30,.49,.10,'porcelain'], leaves:[0x36594a,.49,.05,'porcelain']
} satisfies Record<string,FinishSample>;
export type Finish = keyof typeof finishes;
const entries = Object.keys(finishes) as Finish[];
const tile = 64, columns = 8, rows = 3, width = columns * tile, height = rows * tile;
let swatches: T.CanvasTexture[] | undefined;

function atlasSheets(){
  const canvases=Array.from({length:4},()=>{
    const c=document.createElement('canvas');c.width=width;c.height=height;return c;
  });
  const contexts=canvases.map(c=>c.getContext('2d')!);
  const data=contexts.map(c=>c.createImageData(width,height));
  entries.forEach((name,n)=>{
    const [hex,rough,metal,type]=finishes[name];
    const base=[(hex>>16)&255,(hex>>8)&255,hex&255];
    const cx=(n%columns)*tile,cy=Math.floor(n/columns)*tile;
    for(let y=0;y<tile;y++)for(let x=0;x<tile;x++){
      const i=4*((cy+y)*width+cx+x);
      const hash=Math.sin((x+1)*12.9898+(y+1)*78.233+n)*43758.5453;
      const grain=hash-Math.floor(hash)-.5;
      let relief=grain*3, variation=grain*3;
      if(type==='grain'){
        const ring=y*.68+Math.sin(x*.084)*2+Math.sin(x*.19+y*.12)*.6;
        relief+=4*Math.sin(ring)+2*Math.sin(ring*2.04);
        variation+=relief+7*Math.sin(y*.19+.9*Math.sin(x*.07));
      }else if(type==='knit'){
        const yarn=y+(Math.abs((x+2)%8-4)-2)*.83;
        relief+=12*Math.cos(yarn*Math.PI/4)+3*Math.sin(x*2.1);
        variation+=relief*.7+grain*9;
        const diamond=Math.abs((x+4)%16-8)+Math.abs((y+3)%32-16);
        if(name==='pine' || name==='wool')variation+=diamond>=7&&diamond<9?18:0;
      }else if(type==='metal'){
        variation+=3*Math.sin(y*2.6+Math.sin(x*.084)*.5);relief+=3*Math.sin(y*2.6);
      }else if(type==='paper'){relief+=4*Math.cos(y*Math.PI);variation+=grain*4;}
      const k=1+variation/134;
      for(let channel=0;channel<3;channel++){
        data[0].data[i+channel]=base[channel]*k;
        data[1].data[i+channel]=128+relief;
        data[2].data[i+channel]=channel===2?255*metal:255*rough+grain*8;
        data[3].data[i+channel]=type==='glow'?[255,180,79][channel]:0;
      }
      for(const image of data)image.data[i+3]=255;
    }
  });
  contexts.forEach((ctx,i)=>ctx.putImageData(data[i],0,0));
  // A real little silver-gelatin landscape on the print ejected by the camera.
  const ctx=contexts[0],index=entries.indexOf('print');
  ctx.save();ctx.translate((index%columns)*tile,Math.floor(index/columns)*tile);
  ctx.fillStyle='#536e71';ctx.fillRect(2,2,60,57);
  ctx.fillStyle='#e7cea3';ctx.beginPath();ctx.arc(43,17,6,0,2*Math.PI);ctx.fill();
  ctx.fillStyle='#a8bdaf';ctx.beginPath();ctx.moveTo(2,42);ctx.lineTo(17,25);ctx.lineTo(25,34);ctx.lineTo(38,19);ctx.lineTo(62,40);ctx.lineTo(62,58);ctx.lineTo(2,58);ctx.fill();
  for(const [x,y,h] of [[11,47,25],[22,48,14],[44,49,11],[53,46,21]]){
    ctx.fillStyle='#2d4b43';ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x+h*.26,y);ctx.lineTo(x-h*.26,y);ctx.fill();
  }
  ctx.fillStyle='#e6d6ad';ctx.fillRect(2,49,60,10);ctx.restore();
  return canvases;
}
export function makerEnamel(){
  swatches??=atlasSheets().map((canvas,i)=>{
    const t=new T.CanvasTexture(canvas);t.anisotropy=2;
    if(i===0||i===3)t.colorSpace=T.SRGBColorSpace;
    return t;
  });
  // Clones share Texture.source and the GPU upload, but each gift can release its own handles.
  const [map,bumpMap,packed,emissiveMap]=swatches.map(t=>t.clone());
  return new T.MeshStandardMaterial({map,bumpMap,bumpScale:.0009,roughness:1,metalness:1,
    roughnessMap:packed,metalnessMap:packed,emissiveMap,emissive:0xffffff,emissiveIntensity:1.08});
}

const zero:XYZ=[0,0,0], unit:XYZ=[1,1,1];
const transform=(p:XYZ,r:XYZ,s:XYZ)=>new T.Matrix4().compose(new T.Vector3(...p),
  new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...s));
export class Carver {
  private workshop=new Workshop();
  private matrix=new T.Matrix4();
  constructor(readonly enamel:T.Material){}
  frame(p:XYZ,r:XYZ,f:()=>void){
    const parent=this.matrix;this.matrix=parent.clone().multiply(transform(p,r,unit));
    f();this.matrix=parent;
  }
  piece(name:string,finish:Finish,g:T.BufferGeometry,p:XYZ=zero,r:XYZ=zero,s:XYZ=unit,material=this.enamel){
    const cell=entries.indexOf(finish),col=cell%columns,row=Math.floor(cell/columns);
    const uv=g.getAttribute('uv');
    for(let i=0;i<uv.count;i++){
      const u=T.MathUtils.clamp(uv.getX(i),0,1),v=T.MathUtils.clamp(uv.getY(i),0,1);
      uv.setXY(i,(col*tile+2+u*(tile-4))/width,1-(row*tile+2+(1-v)*(tile-4))/height);
    }
    g.applyMatrix4(this.matrix.clone().multiply(transform(p,r,s)));
    this.workshop.part(name,g,material,zero);
  }
  oval(name:string,f:Finish,p:XYZ,s:XYZ,r:XYZ=zero,n=10){
    this.piece(name,f,new T.SphereGeometry(1,n,Math.max(4,Math.round(n*.58))),p,r,s);
  }
  box(name:string,f:Finish,p:XYZ,s:XYZ,r:XYZ=zero,bevel=0){
    this.piece(name,f,bevel?roundedBox(...s,bevel):new T.BoxGeometry(...s),p,r);
  }
  turned(name:string,f:Finish,p:XYZ,profile:[number,number][],s:XYZ=unit,r:XYZ=zero,n=14){
    this.piece(name,f,lathe(profile,n),p,r,s);
  }
  ring(name:string,f:Finish,p:XYZ,rad:number,tube:number,r:XYZ=zero,scale:XYZ=unit,n=16){
    this.piece(name,f,new T.TorusGeometry(rad,tube,4,n),p,r,scale);
  }
  wire(name:string,f:Finish,points:XYZ[],radius:number,segments=7,sides=4){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    this.piece(name,f,new T.TubeGeometry(curve,segments,radius,sides,false));
  }
  rod(name:string,f:Finish,a:XYZ,b:XYZ,r:number,r2=r,sides=8){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),direction=end.clone().sub(start);
    const g=new T.CylinderGeometry(r2,r,direction.length(),sides);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize()));
    this.piece(name,f,g,start.lerp(end,.5).toArray() as XYZ);
  }
  plume(name:string,f:Finish,spine:XYZ[],radii:[number,number][]){
    const curve=new T.CatmullRomCurve3(spine.map(p=>new T.Vector3(...p)));
    const positions:number[]=[],uv:number[]=[],indices:number[]=[],sides=12,steps=(spine.length-1)*3;
    const normal=new T.Vector3(),across=new T.Vector3(),vertex=new T.Vector3();
    for(let i=0;i<=steps;i++){
      const t=i/steps,p=curve.getPoint(t),tangent=curve.getTangent(t);
      normal.set(-tangent.y,tangent.x,0).normalize();
      across.crossVectors(tangent,normal).normalize();
      const interval=Math.min(radii.length-2,Math.floor(i/3)),u=i/3-interval;
      const rx=T.MathUtils.lerp(radii[interval][0],radii[interval+1][0],u);
      const rz=T.MathUtils.lerp(radii[interval][1],radii[interval+1][1],u);
      for(let j=0;j<sides;j++){
        const a=j*Math.PI*2/sides;
        vertex.copy(p).addScaledVector(normal,Math.cos(a)*rx).addScaledVector(across,Math.sin(a)*rz);
        positions.push(vertex.x,vertex.y,vertex.z);uv.push(j/sides,t);
        if(i<steps){
          const h=i*sides+j,k=i*sides+(j+1)%sides;
          indices.push(h,k,h+sides,k,k+sides,h+sides);
        }
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
    this.piece(name,f,g);
  }
  // A lathe with hand-shaped off-axis elliptical rings, for cheeks, ears and paws.
  form(name:string,f:Finish,rings:[number,number,number,number?,number?][],n=14){
    const g=lathe(rings.map(([y,rx])=>[Math.max(rx,.0001),y]),n),pos=g.getAttribute('position');
    for(let i=0;i<pos.count;i++){
      const [,rx,rz,x=0,z=0]=rings[i%rings.length];
      pos.setXYZ(i,pos.getX(i)+x,pos.getY(i),pos.getZ(i)*rz/Math.max(rx,.0001)+z);
    }
    g.computeVertexNormals();
    // Lathe UVs duplicate the 0° meridian. Its two normals must agree across a polished face.
    const normals=g.getAttribute('normal'),last=rings.length*n,joined=new T.Vector3();
    for(let j=0;j<rings.length;j++){
      joined.set(normals.getX(j)+normals.getX(last+j),normals.getY(j)+normals.getY(last+j),
        normals.getZ(j)+normals.getZ(last+j)).normalize();
      normals.setXYZ(j,joined.x,joined.y,joined.z);
      normals.setXYZ(last+j,joined.x,joined.y,joined.z);
    }
    this.piece(name,f,g);
  }
  finish(name:string){return this.workshop.build(name);}
}
