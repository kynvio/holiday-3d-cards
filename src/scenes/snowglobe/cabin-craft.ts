import * as T from 'three';
import { Workshop, lathe, type XYZ } from '../../engine/geometry';
import type { CabinMaterials } from './cabin-materials';

export function sweep(points:XYZ[],radius:number,sides=6,steps=points.length*2){
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),steps,radius,sides);
}
export function foliage(shop:Workshop,m:CabinMaterials,path:(t:number)=>XYZ,count:number,size:number){
  // Individual folded blades catch light on opposite sides of each winter spray.
  const pos:number[]=[],uv:number[]=[];
  const tri=(a:XYZ,b:XYZ,c:XYZ)=>{pos.push(...a,...b,...c);uv.push(0,0,1,0,.5,1);};
  for(let i=0;i<count;i++){
    const t=i/count,[x,y,z]=path(t),angle=i*2.39996;
    const dx=Math.cos(angle)*size,dy=Math.sin(angle)*size,dz=(.3+.6*Math.sin(i*4.62))*size;
    for(let j=0;j<8;j++){
      const f=j/8;
      for(const side of [-1,1]){
        const width=size*.14*(1-f*.52),extend=size*(1-f*.6)*.37;
        const start:XYZ=[x+f*dx,y+f*dy,z+f*dz],tip:XYZ=[start[0]+dx*.25-dy/size*extend*side,start[1]+dy*.25+dx/size*extend*side,start[2]+.12*size];
        tri(start,[start[0]+width,start[1]+width*.5,start[2]-width*.4],tip);
      }
    }
    if(i%3===0)shop.oval('lacquered winter berry',m.berry,[x+dx*.7,y+dy*.7,z+dz*.7],[size*.13,size*.13,size*.13],[0,0,0],6);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  m.pine.side=T.DoubleSide;shop.part('sprays of winter foliage',g,m.pine,[0,0,0]);
}
export function lantern(s:Workshop,m:CabinMaterials,at:XYZ,scale:number){
  const [x,y,z]=at,sz=scale;
  s.part('lantern spun copper foot',lathe([[0,0],[.38,0],[.43,.07],[.32,.13],[.30,.18]],10),m.brass,at,[0,0,0],[sz,sz,sz]);
  s.drum('frosted candle',m.wax,[x,y+.45*sz,z],.22*sz,.23*sz,.57*sz,[0,0,0],10);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,b=a+Math.PI/4;
    const h=(angle:number,high:number):XYZ=>[x+sz*.32*Math.sin(angle),y+sz*high,z+sz*.32*Math.cos(angle)];
    s.rod('pierced lattice',m.brass,h(a,.14),h(b,.82),.016*sz,4);
    s.rod('pierced lattice',m.brass,h(b,.14),h(a,.82),.016*sz,4);
  }
  s.part('lantern pierced canopy',lathe([[.33,.77],[.40,.81],[.29,.92],[.12,.96],[.07,1.06]],10),m.brass,at,[0,0,0],[sz,sz,sz]);
  s.ring('bail',m.brass,[x,y+1.12*sz,z],.12*sz,.018*sz,[0,0,0],12);
}
export function softBox(width:number,height:number,depth:number,xSeg=20,ySeg=14){
  // Superellipsoid, with weighted edge roll between the flat padded face and boxing seam.
  const geo=new T.SphereGeometry(1,xSeg,ySeg);
  const p=geo.attributes.position,sp=(n:number,e:number)=>Math.sign(n)*Math.pow(Math.abs(n)<.000001?0:Math.abs(n),e);
  const uv=geo.attributes.uv;
  for(let i=0;i<p.count;i++){
    const x=sp(p.getX(i),.51),y=sp(p.getY(i),.56),z=sp(p.getZ(i),.48);
    p.setXYZ(i,x*width*.5,y*height*.5,z*depth*.5);
    uv.setXY(i,.5+x*.5,.5+y*.5);
  }
  geo.computeVertexNormals();return geo;
}
export function coneCone(s:Workshop,m:CabinMaterials,p:XYZ,size:number){
  const [x,y,z]=p; s.oval('woody cone core',m.bark,[x,y+size*.47,z],[size*.30,size*.48,size*.27],[0,0,0],8);
  for(let i=0;i<26;i++){
    const a=i*2.39996,t=(i+1)/28,r=size*Math.sin(Math.PI*t)*.32;
    s.oval('pinecone scale',m.wood,[x+Math.cos(a)*r,y+size*t,z+Math.sin(a)*r],[size*.13,size*.16,size*.07],[.41,-a+Math.PI/2,0],5);
  }
}
