import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

/** Four locally painted frames on one strip. Switching the projector only changes the UV offset. */
export function filmProjection(){
  const strip=document.createElement('canvas');strip.width=1024;strip.height=154;
  const g=strip.getContext('2d')!;
  for(let frame=0;frame<4;frame++){
    g.save();g.translate(frame*256,0);g.beginPath();g.rect(0,0,256,154);g.clip();
    const sky=g.createLinearGradient(0,0,0,154);
    sky.addColorStop(0,'#405e69');sky.addColorStop(1,'#c9b086');g.fillStyle=sky;g.fillRect(0,0,256,154);
    g.fillStyle='#ebd9ad';g.beginPath();g.arc(182,42,17,0,Math.PI*2);g.fill();
    for(const [row,col] of [[0,'#85949a'],[1,'#526d75'],[2,'#304d53'] ] as const){
      g.fillStyle=col;g.beginPath();g.moveTo(-4,154);
      for(let i=-2;i<262;i+=3){
        const x=i+frame*(row+1)*.7;
        g.lineTo(i,77+row*18+Math.sin(x*.035+row)*13+Math.sin(x*.12+row*2)*3);
      }
      g.lineTo(262,154);g.fill();
    }
    const rng=seededRandom(276);
    for(let i=0;i<42;i++){
      const x=rng()*275-11-frame*.9,y=113+17*Math.sin(x*.031),h=5+rng()*22;
      g.fillStyle='#293e3e';g.beginPath();g.moveTo(x,y-h);g.lineTo(x-h*.26,y);g.lineTo(x+h*.28,y);g.fill();
    }
    g.restore();
  }
  const texture=new T.CanvasTexture(strip);texture.colorSpace=T.SRGBColorSpace;texture.repeat.x=.25;
  const material=new T.MeshBasicMaterial({map:texture,color:'#e8ddc2',toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});
  const mesh=new T.Mesh(new T.PlaneGeometry(.578,.356),material);mesh.position.set(0,.495,.029);
  mesh.name='winter film print';let frame=-1;
  return {mesh,update(t:number,on:boolean){
    mesh.visible=on;
    const next=Math.floor(t*4)%4;
    if(on && frame!==next){frame=next;texture.offset.x=frame*.25;}
  }};
}
