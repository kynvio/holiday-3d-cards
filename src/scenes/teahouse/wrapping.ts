import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { roundedBox, seededRandom } from '../../engine/geometry';

const colors=['#283d4a','#934332','#606040','#604332','#bfa484','#bb924b'];
const thread=['#b9a47a','#e6be8f','#b0a573','#b8854e','#8c7258','#edd397'];

function textile(index:number){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const g=canvas.getContext('2d')!;
  g.fillStyle=colors[index];g.fillRect(0,0,256,256);
  const rng=seededRandom(319+index);
  for(let i=0;i<256;i+=2){
    g.fillStyle=i%4?'rgba(233,214,183,.045)':'rgba(18,13,8,.075)';
    g.fillRect(0,i,256,1);g.fillRect(i,0,1,256);
  }
  for(let n=0;n<1800;n++){
    g.fillStyle=rng()>.53?'rgba(243,224,181,.10)':'rgba(16,12,10,.08)';
    g.fillRect(rng()*256,rng()*256,1+rng()*3,1);
  }
  g.strokeStyle=g.fillStyle=thread[index];g.lineCap='round';
  const stroke=(x1:number,y1:number,x2:number,y2:number,w=1.5)=>{g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();};
  for(let row=-1;row<4;row++)for(let col=-1;col<4;col++){
    const x=col*85+(row%2)*41+22,y=row*85+28;
    g.save();g.translate(x,y);
    if(index===3||index===5){
      g.globalAlpha=.69;
      for(let i=2;i<37;i+=6){
        g.lineWidth=1.4;g.beginPath();g.arc(0,21,i,Math.PI,Math.PI*2);g.stroke();
        if(index===5){g.beginPath();g.arc(37,-19,i*.6,Math.PI,Math.PI*2);g.stroke();}
      }
    }else{
      g.rotate(-.39+(row%2)*.18);
      g.globalAlpha=index===4?.38:.84;
      if(index===0){
        stroke(-28,17,19,-16,1.9);
        for(let i=0;i<6;i++){
          const xx=-22+i*7,yy=13-i*5;
          for(let j=0;j<10;j++){const a=-.35-j*.218,r=11+(j%3)*2;stroke(xx,yy,xx+r*Math.cos(a),yy+r*Math.sin(a),.9);}
        }
      }else if(index===1){
        stroke(-27,23,21,-19,1.6);stroke(-8,6,-8,-12,1.1);stroke(9,-8,22,-4,1.1);
        for(const [xx,yy,r] of [[-8,-13,3.4],[1,-4,4.5],[22,-7,3.5],[21,-21,4.1]]){
          for(let k=0;k<5;k++){
            const a=k*Math.PI*.4;g.beginPath();g.ellipse(xx+r*.74*Math.cos(a),yy+r*.74*Math.sin(a),r*.60,r*.52,a,0,Math.PI*2);g.fill();
          }
        }
      }else if(index===2){
        stroke(-27,21,20,-21,1.5);
        for(let j=0;j<7;j++){
          const xx=-17+j*5,yy=12-j*4.6,dir=j%2?1:-1;
          g.beginPath();g.moveTo(xx,yy);g.quadraticCurveTo(xx+13*dir,yy-2,xx+16*dir,yy-14);g.quadraticCurveTo(xx+5*dir,yy-11,xx,yy);g.fill();
        }
      }else{
        for(let i=-20;i<=20;i+=4){stroke(i,-10,i+13,10,.8);stroke(i,10,i+13,-10,.8);}
      }
    }
    g.restore();
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
}
function clothBody(w:number,h:number,d:number,seed:number){
  const points:number[]=[],uvs:number[]=[],tri:number[]=[];
  const rings=[[0,.0],[.009,.77],[.043,.94],[.13,1],[.36,1.02],[.59,.99],[.77,.94],[.86,.85],[.928,.64],[.973,.35],[1,.1],[1.003,0]];
  const sides=72;
  for(let j=0;j<rings.length;j++) for(let i=0;i<=sides;i++){
    const [t,r]=rings[j],u=i/sides,a=u*2*Math.PI,c=Math.cos(a),s=Math.sin(a);
    const twist=.14*Math.sin(a*3+seed)+.15*Math.cos(a*2+t*2);
    const pleat=Math.cos(a*12+twist*5+(t-.3)*2);
    const fold=(Math.max(0,pleat)**4)*(.022+.12*t*t)*Math.min(t*18,1);
    const x=Math.sign(c)*Math.pow(Math.abs(c),.45)*(r-fold)*w*.5;
    const z=Math.sign(s)*Math.pow(Math.abs(s),.45)*(r-fold)*d*.5;
    const y=h*(t+(.012*Math.sin(a*6+seed)+.018*Math.cos(a*2))*(Math.sin(Math.PI*t)**2));
    points.push(x,y,z);uvs.push(u*3,t);
    if(i&&j){const p=j*(sides+1)+i;tri.push(p-sides-2,p-1,p,p-sides-2,p,p-sides-1);}
  }
  const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(points,3));
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));mesh.setIndex(tri);mesh.computeVertexNormals();return mesh;
}
/** A gathered scarf end narrows at its knot then opens into an undulating corner. */
function knotEar(sign:number,w:number,h:number,d:number){
  const points:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let i=0;i<=12;i++){
    const t=i/12,spread=(.024+.13*Math.sin(t*Math.PI*.92))*d;
    for(let j=0;j<=6;j++){
      const v=j/3-1,xx=w*(sign*(t*.31+.023)+.035*v*Math.sin(Math.PI*t));
      const yy=h*(.948+.441*Math.sin(t*2.05)-.27*t*t+.035*v+.038*Math.cos(v*5)*Math.sin(t*Math.PI));
      const zz=d*(-.062+sign*.058*t)+v*spread;
      points.push(xx,yy,zz);uv.push(t,.1+j*.055);
      if(i&&j){const q=i*7+j;indices.push(q-8,q-7,q,q-8,q,q-1);}
    }
  }
  const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(points,3));
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.setIndex(indices);mesh.computeVertexNormals();return mesh;
}
function cord(path:number[][],r:number){
  return new T.TubeGeometry(new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z))),20,r,5,false);
}
function merge(parts:T.BufferGeometry[]){
  const flat=parts.map(g=>{const result=g.index?g.toNonIndexed():g;if(result!==g)g.dispose();result.clearGroups();return result;});
  const combined=mergeGeometries(flat)!;for(const part of flat)part.dispose();return combined;
}
function tailor(box:T.Group,i:number){
  const meshes=box.children.filter((o):o is T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>=>o instanceof T.Mesh);
  const [body,knot]=meshes;
  const w=[.60,.66,.61,.57,.61,.62][i],h=[.36,.35,.39,.32,.385,.34][i],d=w*.85;
  const lacquer=i===3||i===5, map=textile(i);
  body.material.map=map;body.material.color.setHex(0xffffff);
  body.material.roughness=lacquer?.39:.91;body.material.metalness=lacquer?.17:0;
  body.material.side=T.DoubleSide;body.material.bumpScale=.0022;body.material.needsUpdate=true;
  body.geometry.dispose();knot.geometry.dispose();
  if(lacquer){
    body.geometry=merge([roundedBox(w,h,d,.03).translate(0,h*.5,0),roundedBox(w+.012,h*.19,d+.012,.012).translate(0,h*.92,0)]);
    const y=h+.022,r=.006;
    const loop=(s:number)=>cord([[0,y+.019,0],[s*.061,y+.080,-.008],[s*.148,y+.104,-.013],[s*.178,y+.064,0],[s*.11,y+.034,.018],[0,y+.017,0]],r);
    knot.geometry=merge([loop(-1),loop(1),
      cord([[-w*.502,.01,0],[-w*.505,h*.82,0],[-w*.47,y,0],[0,y+.006,0],[w*.47,y,0],[w*.505,h*.82,0],[w*.502,.01,0]],r),
      cord([[0,.01,-d*.503],[0,h*.82,-d*.505],[0,y,-d*.468],[0,y+.009,0],[0,y,d*.468],[0,h*.82,d*.505],[0,.01,d*.503]],r),
      new T.SphereGeometry(1,10,6).scale(.028,.021,.023).translate(0,y+.02,0)]);
    knot.material.color.set('#d6ad6e');knot.material.roughness=.36;knot.material.metalness=.65;
  }else{
    body.geometry=clothBody(w,h,d,i);
    const center=new T.SphereGeometry(1,12,7).scale(w*.085,h*.105,d*.097).rotateZ(.48).translate(-.008,h*.99,-d*.06);
    knot.geometry=merge([center,knotEar(-1,w,h,d),knotEar(1,w,h,d)]);
    knot.material.map=map;knot.material.color.setHex(0xf1e6d5);knot.material.roughness=.9;knot.material.metalness=0;knot.material.side=T.DoubleSide;
  }
  knot.material.needsUpdate=true;
  for(const extra of meshes.slice(2))extra.visible=false;
}

export function attachFuroshiki(cabin:T.Group){
  const style=(e:{child:T.Object3D})=>{
    if(e.child.name!=='gift-workshop')return;
    let i=0;
    for(const slot of e.child.children){
      const box=slot.getObjectByName('wrapped gift');
      if(box instanceof T.Group)tailor(box,i++);
    }
    cabin.removeEventListener('childadded',style);
  };
  cabin.addEventListener('childadded',style);
  return ()=>cabin.removeEventListener('childadded',style);
}
