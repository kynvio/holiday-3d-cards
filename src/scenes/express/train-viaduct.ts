import * as T from 'three';
import { Workshop, extrude } from '../../engine/geometry';
import type { TrainFinishes } from './train-finishes';
import { coachSpacing, firstWindow, windowCount, windowSpacing } from './train-coaches';

const span=12, spring=-7.63, radius=4.69;
function snowInWindowLight(finish:T.MeshStandardMaterial, lamp:T.Color) {
  const snow=finish.clone();
  snow.onBeforeCompile=shader=>{
    shader.uniforms.windowLight={value:lamp};
    shader.vertexShader='varying vec2 bridgeXZ;\nvarying float skyFace;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      bridgeXZ=(modelMatrix*instanceMatrix*vec4(position,1.)).xz;
      skyFace=.19+.81*max(normal.y,0.);`);
    shader.fragmentShader='varying vec2 bridgeXZ;\nvarying float skyFace;\nuniform vec3 windowLight;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float car=clamp(floor(bridgeXZ.y/${coachSpacing}+.5),0.,2.);
      float localZ=bridgeXZ.y-car*${coachSpacing}-(${firstWindow});
      float sash=clamp(floor(localZ/${windowSpacing}+.5),0.,${windowCount-1}.);
      vec2 offset=vec2((abs(bridgeXZ.x)-1.86)*2.8,(localZ-sash*${windowSpacing})*1.64);
      float pool=exp(-dot(offset,offset));
      totalEmissiveRadiance+=windowLight*(.215*skyFace*pool);`);
  };
  return snow;
}
function section() {
  const shape=new T.Shape();
  shape.moveTo(-6,-1.56);shape.lineTo(6,-1.56);shape.lineTo(6,-13.1);
  shape.lineTo(radius,-13.1);shape.lineTo(radius,spring);
  shape.absarc(0,spring,radius,0,Math.PI,false);
  shape.lineTo(-radius,-13.1);shape.lineTo(-6,-13.1);shape.closePath();
  const geo=extrude(shape,3.48,0);
  const p=geo.getAttribute('position'),n=geo.getAttribute('normal'),uv=geo.getAttribute('uv');
  for(let i=0;i<p.count;i++){
    uv.setXY(i,(Math.abs(n.getZ(i))>.5?p.getX(i):p.getZ(i))/4.85,p.getY(i)/2.12);
  }
  return geo;
}
function voussoir(a:number,b:number) {
  const shape=new T.Shape();
  const polar=(angle:number,r:number)=>new T.Vector2(Math.cos(angle)*r,spring+Math.sin(angle)*r);
  const p=polar(a,radius+.015);shape.moveTo(p.x,p.y);
  for(const pt of [polar(a,radius+.41),polar(b,radius+.41),polar(b,radius+.015)])shape.lineTo(pt.x,pt.y);
  shape.closePath();
  return extrude(shape,.095,0);
}
export function createViaduct(m:TrainFinishes, windowLight:T.Color) {
  const w=new Workshop();
  const snow=snowInWindowLight(m.snow,windowLight);
  w.part('hand-set masonry pier and open barrel arch',section(),m.stone,[-1.74,0,0],[0,Math.PI/2,0]);
  for(const side of [-1,1]){
    for(let k=0;k<17;k++) {
      const a=k*Math.PI/17+.002,b=(k+1)*Math.PI/17-.002;
      w.part('radial stone voussoir',voussoir(a,b),m.trimStone,[side>0?1.739:-1.835,0,0],[0,Math.PI/2,0]);
    }
    w.box('cantilever girder',m.dark,[side*1.94,-1.84,0],[.14,.42,span]);
    w.box('riveted top flange',m.steel,[side*1.96,-1.62,0],[.19,.07,span]);
    w.box('snow caught on girder',snow,[side*2.02,-1.555,0],[.15,.055,span]);
    for(let k=0;k<6;k++){
      const z=-5+2*k,x=side*1.975;
      w.box('web stiffener',m.steel,[x,-2.11,z],[.17,.83,.085]);
      w.rod('lattice brace',m.steel,[x,-1.86,z-1],[x,-2.48,z],.052,5);
      w.rod('lattice brace',m.steel,[x,-2.48,z],[x,-1.86,z+1],.052,5);
    }
    w.box('outside walkway',m.dark,[side*1.89,-1.45,0],[.56,.18,span]);
    w.box('snow draped walkway',snow,[side*1.91,-1.334,0],[.48,.067,span]);
    for(const z of [-4,0,4]){
      w.box('snow fence post',m.steel,[side*2.10,-1.06,z],[.044,.65,.044]);
      w.box('cap',snow,[side*2.10,-.729,z],[.08,.039,.08]);
    }
    w.rod('bridge low guard tube',m.steel,[side*2.10,-.82,-6],[side*2.10,-.82,6],.023,6);
    w.box('rail foot',m.iron,[side*1.09,-1.18,0],[.18,.06,span]);
    w.box('rail web',m.steel,[side*1.09,-1.085,0],[.07,.16,span]);
    w.box('polished rail crown',m.steel,[side*1.09,-.987,0],[.127,.054,span]);
  }
  w.box('bridge deck',m.stone,[0,-1.60,0],[4.22,.37,span]);
  for(let k=0;k<18;k++){
    const z=-6+(k+.5)*span/18;
    w.box('creosoted sleeper',m.wood,[0,-1.295,z],[3.04,.18,.25]);
    for(const x of [-1.31,1.31]) w.box('tie plate',m.iron,[x,-1.186,z],[.23,.043,.20]);
  }
  const module=w.build('alpine viaduct span'),root=new T.Group(),matrix=new T.Matrix4();
  // Successive spans share their geometry. A single moving coordinate wraps at exactly one span.
  const count=17;
  for(const part of module.children){
    const mesh=part as T.Mesh;
    const instances=new T.InstancedMesh(mesh.geometry,mesh.material,count);
    for(let i=0;i<count;i++) instances.setMatrixAt(i,matrix.makeTranslation(0,0,(i-8)*span));
    instances.instanceMatrix.needsUpdate=true;
    instances.computeBoundingSphere();instances.userData.wireframeMode='edges';root.add(instances);
  }
  root.name='masonry viaduct, rolling twelve-metre spans';
  return root;
}
