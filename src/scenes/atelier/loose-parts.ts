import * as T from 'three';
import { seededRandom, lathe } from '../../engine/geometry';

function piercedPinion() {
  const profile=new T.Shape(),tau=Math.PI*2;
  for(let i=0;i<48;i++){
    const r=i%4===1||i%4===2?.057:.046,a=tau*i/48;
    if(i)profile.lineTo(r*Math.cos(a),r*Math.sin(a));else profile.moveTo(r*Math.cos(a),r*Math.sin(a));
  }
  profile.closePath();const bore=new T.Path();bore.absarc(0,0,.018,0,tau,true);profile.holes.push(bore);
  const geo=new T.ExtrudeGeometry(profile,{depth:.008,bevelEnabled:false,curveSegments:4});
  geo.rotateX(-Math.PI/2);return geo;
}
function shaving() {
  const p:number[]=[],ix:number[]=[];
  for(let i=0;i<=22;i++){
    const a=i*.31,r=.019+i*.0008,x=(i-11)*.0037,y=.035+r*Math.sin(a),z=r*Math.cos(a);
    p.push(x-.009,y,z,x+.009,y+.001,z);
    if(i){const k=i*2;ix.push(k-2,k-1,k+1,k-2,k+1,k);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
export function benchSweepings() {
  const root=new T.Group(),rand=seededRandom(4831),geometry=[piercedPinion(),shaving(),lathe([[.010,0],[.013,.002],[.010,.007],[.006,.009],[.005,.042],[.003,.046]],8)];
  const mats=[new T.MeshStandardMaterial({color:'#c89856',metalness:.64,roughness:.38}),
    new T.MeshStandardMaterial({color:'#bb8253',roughness:.83,side:T.DoubleSide}),
    new T.MeshStandardMaterial({color:'#956337',metalness:.63,roughness:.47})];
  const dummy=new T.Object3D();
  const groups=geometry.map((geo,i)=>{
    const count=[7,12,9][i],mesh=new T.InstancedMesh(geo,mats[i],count);
    mesh.name=['spare pinions','curled plane shavings','loose brass pins'][i];mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;mesh.userData.wireframeMode='edges';root.add(mesh);
    const marks=Array.from({length:count},(_,j)=>{
      const byBench=j%3!==1;
      return {x:byBench?-1.76-rand()*.53:1.71+rand()*.54,z:byBench?-.20+rand()*1.64:-.33-rand()*1.17,
        angle:rand()*Math.PI*2,size:.64+rand()*.84,phase:rand()*Math.PI*2};
    });return {mesh,marks};
  });
  let lift=-1;
  function update(dt:number,t:number,gravity:boolean){
    if(!gravity&&lift===0)return;
    lift=lift<0?0:T.MathUtils.damp(lift,gravity?1:0,2.8,dt);
    if(!gravity && lift<.0001)lift=0;
    for(let k=0;k<groups.length;k++){
      const {mesh,marks}=groups[k];
      for(let j=0;j<marks.length;j++){
        const p=marks[j],a=t*.78+p.phase;
        dummy.position.set(p.x+lift*.24*Math.cos(a),.029+lift*(.48+.25*Math.sin(a+p.angle)),p.z+lift*.25*Math.sin(a));
        dummy.rotation.set((k===2?1.2:0)+lift*1.4*Math.cos(a),p.angle+lift*a,lift*1.2*Math.sin(a));dummy.scale.setScalar(p.size);
        dummy.updateMatrix();mesh.setMatrixAt(j,dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  update(0,0,false);
  return {root,update,dispose(){for(const {mesh} of groups)mesh.dispose();}};
}
