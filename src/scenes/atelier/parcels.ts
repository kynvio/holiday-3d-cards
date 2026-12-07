import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

function wrappingStock(foil:boolean){
  const size=256, sheet=document.createElement('canvas');sheet.width=sheet.height=size;
  const ink=sheet.getContext('2d')!, img=ink.createImageData(size,size),rand=seededRandom(foil?811:973);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const grain=(rand()-.5)*18,slub=Math.sin(x*1.6+Math.sin(y*.13))*(foil?2:10);
    const value=216+grain+slub+6*Math.cos(y*1.7)+5*Math.sin(x*.049+Math.sin(y*.035)*2);
    const i=(y*size+x)*4;img.data[i]=img.data[i+1]=img.data[i+2]=value;img.data[i+3]=255;
  }
  ink.putImageData(img,0,0);
  // The diagonal repeat is a printer's sprig of mistletoe with a three-berry head.
  if(foil){
    for(let row=-1;row<6;row++)for(let col=-1;col<6;col++){
      ink.save(); ink.translate(col*54+(row%2)*27,row*48); ink.rotate(-.53);
      ink.strokeStyle='rgba(250,236,185,0.65)';ink.lineWidth=1.14;
      ink.beginPath();ink.moveTo(0,9);ink.quadraticCurveTo(2,0,0,-7);ink.stroke();
      for(const d of [-1,1]){
        ink.beginPath();ink.moveTo(0,3);ink.quadraticCurveTo(9*d,0,8*d,-7);ink.quadraticCurveTo(2*d,-6,0,2);ink.stroke();
        ink.beginPath();ink.arc(d*2.5,-7,1.45,0,Math.PI*2);ink.stroke();
      }ink.restore();
    }
  }
  const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
/** A double-faced silk ribbon twists from edge-on at the knot to face-on at
 * the shoulder. */
function tailoredBow() {
  const p:number[]=[],uv:number[]=[],indices:number[]=[];
  for(const side of [-1,1]){
    const path=new T.CatmullRomCurve3([[.004,0,0],[.074,.068,-.007],[.155,.118,-.002],[.187,.074,.013],[.148,.035,.024],[.061,.018,.013],[.004,.004,0]]
      .map(([x,y,z])=>new T.Vector3(x*side,y,z)));
    const base=p.length/3;
    for(let j=0;j<=20;j++){
      const f=j/20,c=path.getPoint(f),delta=path.getTangent(f);
      const w=.007+.033*Math.sin(f*Math.PI)**.75;
      const twist=Math.sin(f*tau+.62)*.90;
      for(const edge of [-1,1]){
        const q=edge*w; p.push(c.x-q*delta.y*Math.sin(twist),c.y+q*delta.x*Math.sin(twist),c.z+q*Math.cos(twist));uv.push(f,(edge+1)*.5);
      }
      if(j){const k=base+j*2;indices.push(k-2,k-1,k+1,k-2,k+1,k);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
const tau=Math.PI*2;
export function dressParcels(cabin:T.Group) {
  const skins=['#3f5442','#8e4130','#c49868','#465466','#bd7847','#e1cda8'];
  const trims=['#caa06b','#bea271','#9a603a','#e6c995','#d6a16c','#b5905b'];
  const turns:number[]=[];
  const anchors:T.Object3D[]=[];
  let zoetrope:T.Object3D|undefined,barrel:T.Object3D|undefined;
  function dress(event:{child:T.Object3D}){
    if(event.child.name!=='gift-workshop')return;
    const textiles=[wrappingStock(false),wrappingStock(true)];
    event.child.traverse(obj=>{
      if(obj.name==='atelier-zoetrope')zoetrope=obj;
      if(obj.name==='atelier-music-barrel')barrel=obj;
      if(obj.name!=='wrapped gift')return;
      const i=anchors.length;anchors.push(obj.parent!);turns.push(obj.parent!.rotation.y);
      const paper=(obj.children[0] as T.Mesh).material as T.MeshStandardMaterial;
      const ribbon=(obj.children[1] as T.Mesh).material as T.MeshStandardMaterial;
      paper.color.set(skins[i]);paper.map=textiles[Number(i===2||i===4||i===5)];
      paper.roughness=i===4?.39:i===2?.82:.89;paper.metalness=i===4?.39:.04;
      paper.bumpScale=.0018;paper.needsUpdate=true;
      ribbon.color.set(trims[i]);ribbon.roughness=.38;ribbon.metalness=.51;ribbon.side=T.DoubleSide;
      const h=[.35,.30,.42,.28,.40,.36][i], knot=new T.Mesh(tailoredBow(),ribbon);
      knot.name='Bias-cut satin bow';knot.position.y=h+.043;knot.rotation.y=[-.28,.19,.14,.24,-.12,.35][i];knot.castShadow=true;
      obj.add(knot);
      const proportions=[[1.16,.75,.99],[.90,1.43,1.02],[.74,.89,.78],[1.20,.95,1],[1.08,.89,.99],[1.09,1.21,.99]][i];
      for(const child of obj.children){child.scale.set(...proportions as [number,number,number]);child.position.y*=proportions[1];}
    });
  }
  cabin.addEventListener('childadded',dress);
  let lift=0;
  return {update(dt:number,time:number,gravity:boolean){
    lift=T.MathUtils.damp(lift,gravity?1:0,3.3,dt);
    for(let i=0;i<anchors.length;i++)anchors[i].rotation.y=turns[i]+lift*.45*Math.sin(.77*time+i);
    if(zoetrope)zoetrope.rotation.y=time*(gravity?2.1:.65);
    if(barrel)barrel.rotation.x=time*1.11;
  },dispose(){cabin.removeEventListener('childadded',dress);}};
}
