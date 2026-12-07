import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lathe, roundedBox, type XYZ } from '../../engine/geometry';

export type Vec = XYZ;
type Pigment = string | ((x:number,y:number,z:number,u:number,v:number)=>T.Color);
export type Finish = 'glaze' | 'satin' | 'metal' | 'luminous';
const finishes = {
  glaze: { roughness: .25, metalness: .04 },
  satin: { roughness: .78, metalness: .025 },
  metal: { roughness: .34, metalness: .57 },
  luminous: { roughness: .52, emissive: '#ffad49', emissiveIntensity: .79 }
};

/** Pigments share one draw call per physical finish on each miniature. */
export class MiniStudio {
  private pieces = new Map<Finish,T.BufferGeometry[]>();
  private parts = new Set<string>();

  add(name:string, geometry:T.BufferGeometry, color:Pigment, finish:Finish, at:Vec, scale:Vec=[1,1,1], rot:Vec=[0,0,0]){
    this.parts.add(name);
    const matrix = new T.Matrix4().compose(new T.Vector3(...at),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(...scale));
    geometry.applyMatrix4(matrix);
    const flat=geometry.index ? geometry.toNonIndexed() : geometry;
    if(flat!==geometry) geometry.dispose();
    const pos=flat.getAttribute('position'),uv=flat.getAttribute('uv'),colors=new Float32Array(pos.count*3);
    const solid=typeof color==='string'?new T.Color(color):null;
    for(let i=0;i<pos.count;i++){
      const pigment=typeof color==='function'?color(pos.getX(i),pos.getY(i),pos.getZ(i),uv?.getX(i)??0,uv?.getY(i)??0):solid!;
      pigment.toArray(colors,i*3);
    }
    flat.setAttribute('color',new T.BufferAttribute(colors,3));
    flat.deleteAttribute('uv');flat.clearGroups();
    const group=this.pieces.get(finish) ?? [];
    group.push(flat);this.pieces.set(finish,group);
  }
  oval(name:string,color:string,at:Vec,radii:Vec,finish:Finish='glaze',rot:Vec=[0,0,0],n=10){
    this.add(name,new T.SphereGeometry(1,n,Math.ceil(n*.62)),color,finish,at,radii,rot);
  }
  box(name:string,color:string,at:Vec,size:Vec,finish:Finish='satin',bevel=0,rot:Vec=[0,0,0]){
    this.add(name,bevel?roundedBox(...size,bevel):new T.BoxGeometry(...size),color,finish,at,[1,1,1],rot);
  }
  turned(name:string,color:string,at:Vec,profile:Vec2[],finish:Finish='glaze',sides=20,scale:Vec=[1,1,1]){
    this.add(name,lathe(profile,sides),color,finish,at,scale);
  }
  band(name:string,color:string,at:Vec,r:number,t:number,finish:Finish='metal',rot:Vec=[Math.PI/2,0,0],n=24){
    this.add(name,new T.TorusGeometry(r,t,5,n),color,finish,at,[1,1,1],rot);
  }
  /** Tapered sweep with elliptic section swept along an XY silhouette. */
  sweep(name:string,color:Pigment,nodes:Vec[],widths:number[],depth:number,finish:Finish='satin',sides=8,subdivisions=2){
    const vertices:number[]=[],indices:number[]=[],uvs:number[]=[];
    const curve=new T.CatmullRomCurve3(nodes.map(p=>new T.Vector3(...p)));
    const steps=nodes.length===2?1:(nodes.length-1)*subdivisions;
    const f=new T.Vector3(),previous=new T.Vector3(),point=new T.Vector3(),bin=new T.Vector3(),side=new T.Vector3();
    const q=new T.Quaternion();
    for(let k=0;k<=steps;k++){
      const t=k/steps,u=t*(nodes.length-1),i=Math.min(Math.floor(u),nodes.length-2);
      curve.getPoint(t,point);curve.getTangent(t,f);
      if(k===0){
        if(Math.abs(f.z)>.97) side.set(1,0,0);
        else side.set(-f.y,f.x,0).normalize();
      }else side.applyQuaternion(q.setFromUnitVectors(previous,f));
      bin.crossVectors(f,side).normalize();previous.copy(f);
      const width=T.MathUtils.lerp(widths[i],widths[i+1],u-i);
      for(let j=0;j<sides;j++){
        const a=j*2*Math.PI/sides,h=Math.cos(a)*width,v=Math.sin(a)*width*depth;
        vertices.push(point.x+side.x*h+bin.x*v,point.y+side.y*h+bin.y*v,point.z+side.z*h+bin.z*v);
        uvs.push(t,j/sides);
        if(k){const ix=k*sides+j,kn=k*sides+(j+1)%sides;indices.push(ix-sides,kn-sides,ix,kn-sides,kn,ix);}
      }
    }
    for(let j=1;j<sides-1;j++){
      indices.push(0,j+1,j,steps*sides,steps*sides+j,steps*sides+j+1);
    }
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    mesh.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    mesh.setIndex(indices);mesh.computeVertexNormals();this.add(name,mesh,color,finish,[0,0,0]);
  }
  stroke(name:string,color:string,from:Vec,to:Vec,r:number,finish:Finish='metal',sides=6){
    this.sweep(name,color,[from,to],[r,r],1,finish,sides);
  }
  surface(name:string,color:string,points:number[],indices:number[],finish:Finish){
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(points,3));mesh.setIndex(indices);mesh.computeVertexNormals();
    this.add(name,mesh,color,finish,[0,0,0]);
  }
  build(name:string){
    const model=new T.Group();model.name=name;model.userData.parts=[...this.parts];
    for(const [finish,sections] of this.pieces){
      const material=new T.MeshStandardMaterial({vertexColors:true,...finishes[finish],side:T.DoubleSide});
      const geo=mergeGeometries(sections)!;
      for(const section of sections)section.dispose();
      const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;model.add(mesh);
    }
    return model;
  }
}
type Vec2=[number,number];
