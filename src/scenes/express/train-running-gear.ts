import * as T from 'three';
import { Workshop, seededRandom } from '../../engine/geometry';
import type { TrainFinishes } from './train-finishes';

const halfGauge=1.09, railTop=-.96;
function railSparks(axleZ:number[]){
  const random=seededRandom(2425),count=4,span=12;
  const geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const velocities=new Float32Array(count*3);
  geo.setAttribute('position',pos);
  const material=new T.PointsMaterial({color:0xffcf89,size:.075,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float radius=length(gl_PointCoord-.5);
      diffuseColor.a*=1.-smoothstep(.07,.5,radius);`);
  };
  const points=new T.Points(geo,material);
  points.name='flecks at the driver flange and rail joint';
  points.userData.wireframeMode='skip';points.frustumCulled=false;points.visible=false;
  let age=.4,cooldown=.9,axle=1,lastGap=0;
  function update(distance:number,dt:number){
    // A rail joint passes this axle each time its gap wraps back to zero.
    const gap=T.MathUtils.euclideanModulo(distance+span/2-axleZ[axle],span);
    if(dt<=0){lastGap=gap;age=.4;points.visible=false;return;}
    cooldown-=dt;
    age+=dt;
    if(cooldown<=0&&gap<lastGap){
      const side=random()<.5?-1:1;
      points.position.set(side*halfGauge,railTop+.009,axleZ[axle]);
      for(let i=0;i<count;i++){
        velocities[i*3]=side*(.18+random()*.93);
        velocities[i*3+1]=.72+random()*1.38;
        velocities[i*3+2]=.56+random()*1.55;
      }
      geo.setDrawRange(0,count-Math.floor(random()*2));
      age=0;cooldown=1.75+random()*1.8;
      axle=Math.floor(random()*axleZ.length);
    }
    lastGap=gap;
    points.visible=age<.32;
    if(!points.visible)return;
    for(let i=0;i<count;i++){
      const j=i*3;
      pos.setXYZ(i,velocities[j]*age,velocities[j+1]*age-4.9*age*age,velocities[j+2]*age);
    }
    pos.needsUpdate=true;
    material.opacity=.88*(1-age/.32)**1.35;
  }
  return {points,update};
}

export function buildRunningGear(m:TrainFinishes){
  const root=new T.Group(),one=new Workshop(),radius=.764,level=railTop+radius;
  const axleZ=Array.from({length:6},(_,i)=>-22.18+i*1.55);
  const sparks=railSparks(axleZ);root.add(sparks.points);
  const wheelRotation:[number,number,number]=[0,Math.PI/2,0];
  one.ring('forged steel tyre',m.steel,[0,0,0],radius-.054,.054,wheelRotation,36);
  one.ring('rolled inner rim',m.dark,[0,0,0],radius-.109,.062,wheelRotation,32);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    one.rod('cast tapered spoke',m.iron,[0,Math.sin(a)*.10,Math.cos(a)*.10],[0,Math.sin(a)*.67,Math.cos(a)*.67],.046,5);
  }
  // Counterweights occupy part of a disc. The open web remains readable behind each rod.
  const sector=new T.Shape();
  sector.absarc(0,0,.655,.1,1.94,false);
  sector.lineTo(.39*Math.cos(1.94),.39*Math.sin(1.94));sector.absarc(0,0,.39,1.94,.1,true);sector.closePath();
  one.part('crescent balance weight',new T.ExtrudeGeometry(sector,{depth:.07,bevelEnabled:false,curveSegments:7}),m.iron,[-.032,0,0],wheelRotation);
  one.drum('bearing hub',m.dark,[0,0,0],.19,.19,.20,[0,0,Math.PI/2],16);
  one.drum('axle end cap',m.brass,[0,0,0],.099,.099,.24,[0,0,Math.PI/2],12);
  const prototype=one.build('six paired coupled drivers'),batches:T.InstancedMesh[]=[];
  for(const child of prototype.children){
    const mesh=child as T.Mesh,inst=new T.InstancedMesh(mesh.geometry,mesh.material,12);
    inst.userData.wireframeMode='edges';inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
    inst.frustumCulled=false;root.add(inst);batches.push(inst);
  }
  const rods:T.Group[]=[];
  for(const side of [-1,1]){
    const rod=new Workshop();
    rod.box('master coupling rod',m.steel,[side*1.225,0,(axleZ[0]+axleZ[5])/2],[.101,.099,axleZ[5]-axleZ[0]],[0,0,0],.023);
    for(const z of axleZ){
      rod.drum('coupling big end',m.steel,[side*1.24,0,z],.139,.139,.11,[0,0,Math.PI/2],12);
      rod.drum('oiled crankpin cap',m.brass,[side*1.312,0,z],.068,.068,.052,[0,0,Math.PI/2],8);
    }
    const bank=rod.build('moving side rods');root.add(bank);rods.push(bank);
  }
  const dummy=new T.Object3D(),pistons:T.Mesh[]=[],shaft=new T.BoxGeometry(.083,.115,3.78);
  for(const side of [-1,1]){
    const piston=new T.Mesh(shaft,m.steel);piston.position.x=side*1.35;root.add(piston);pistons.push(piston);
  }
  function update(distance:number,sparkDt:number){
    const phase=distance/radius;
    sparks.update(distance,sparkDt);
    let k=0;
    for(let sideIndex=0;sideIndex<2;sideIndex++){
      const side=sideIndex*2-1,a=phase+sideIndex*Math.PI/2;
      const dy=Math.sin(a)*.345,dz=Math.cos(a)*.345;
      for(const z of axleZ){
        dummy.rotation.set(-a,0,0);dummy.position.set(side*halfGauge,level,z);
        dummy.updateMatrix();
        for(const batch of batches)batch.setMatrixAt(k,dummy.matrix);
        k++;
      }
      rods[sideIndex].position.set(0,level+dy,dz);
      const piston=pistons[sideIndex];
      piston.position.set(side*1.345,level+.5*dy+.09,-21.77+dz*.52);
      piston.rotation.x=Math.atan2(.18-dy,3.76);
    }
    for(const batch of batches)batch.instanceMatrix.needsUpdate=true;
  }
  update(0,0);
  return {root,update};
}
