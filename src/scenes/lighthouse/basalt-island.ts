import * as T from 'three';
import { seededRandom } from '../../engine/geometry';
import type { IslandFinishes } from './island-finishes';

type P = [number,number,number];
const tau=2*Math.PI;
interface Surface { p:number[]; c:number[]; uv:number[] }
const surface=():Surface=>({p:[],c:[],uv:[]});
function facet(s:Surface,a:P,b:P,c:P,colors:number[],vertical=false){
  for(const [i,v] of [a,b,c].entries()){
    s.p.push(...v);s.c.push(colors[i],colors[i],colors[i]);
    if(vertical)s.uv.push((v[0]*.73+v[2]*.56)*.42,v[1]*.14);
    else s.uv.push(v[0]*.25,v[2]*.25);
  }
}
function mesh(s:Surface,m:T.Material){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(s.p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(s.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(s.uv,2));
  g.computeVertexNormals();return new T.Mesh(g,m);
}

function edge(a:number){return 6.64+.29*Math.sin(5*a+.5)+.26*Math.sin(9*a)+.16*Math.sin(17*a-1);}
function top(x:number,z:number){const d=Math.hypot(x,z/0.84)/6.9;return .11-.35*d*d+.10*Math.sin(x*1.9)*Math.cos(z*1.14)*d;}
export function snowyIsland(m:IslandFinishes){
  const rnd=seededRandom(675192), stone=surface(),cap=surface(),ice=surface(), fir=surface();
  const rockShards=new T.Group();rockShards.name='weightless basalt fragments';
  m.rock.side=T.DoubleSide;
  const cutRock=(s:Surface,x:number,y:number,z:number,rad:number,length:number,driftX:number,driftZ:number,minor=false)=>{
    const sides=5+Math.floor(rnd()*3),a0=rnd()*tau;
    const rings:P[][]=[[],[],[],[]], shade=.60+rnd()*.40;
    for(let i=0;i<sides;i++){
      const a=a0+i*tau/sides,rr=rad*(.84+rnd()*.3),dx=Math.cos(a)*rr,dz=Math.sin(a)*rr;
      for(const [j,t,k] of [[0,0,.89],[1,.09,1.04],[2,.85,.77],[3,1,.59]]){
        rings[j].push([x+dx*k+driftX*t+rad*(rnd()-.5)*.20,y-length*(t+.085*(rnd()-.5)),z+dz*k+driftZ*t]);
      }
    }
    for(let i=0;i<sides;i++){
      const n=(i+1)%sides, tint=shade*(.85+.19*rnd());
      for(let j=0;j<3;j++){
        const v0=tint*(1.05-j*.09),v1=v0*.94;
        facet(s,rings[j][i],rings[j][n],rings[j+1][i],[v0,v0,v1],true);
        facet(s,rings[j][n],rings[j+1][n],rings[j+1][i],[v0,v1,v1],true);
      }
      facet(s,[x,y+.04,z],rings[0][n],rings[0][i],[.92,.92,.88]);
      facet(s,[x+driftX,y-length,z+driftZ],rings[3][i],rings[3][n],[.52,.64,.64]);
      if(!minor && rnd()<.79) {
        const u=rings[0][i],v=rings[0][n],extent=.03+rnd()*.07;
        const raised=(p:P):P=>[p[0],p[1]+extent,p[2]];
        facet(cap,[x,y+extent+.063,z],raised(v),raised(u),[.96,.85,.88]);
      }
    }
  };
  const crystal=(x:number,y:number,z:number,r:number,h:number)=>{
    const a0=rnd()*tau,sides=5,dx=(rnd()-.5)*.24,dz=(rnd()-.5)*.24;
    const lip:P[]=[],mid:P[]=[];
    for(let i=0;i<sides;i++){
      const a=a0+i*tau/sides,p=Math.cos(a)*r,q=Math.sin(a)*r;
      lip.push([x+p*.77,y,z+q*.77]);mid.push([x+p,y-h*.14,z+q]);
    }
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides,c=.42+rnd()*.51;
      facet(ice,lip[i],lip[j],mid[i],[c*.6,c*.8,c],true);
      facet(ice,lip[j],mid[j],mid[i],[c*.8,c,c],true);
      facet(ice,mid[i],mid[j],[x+dx,y-h,z+dz],[c,c,c+.2],true);
    }
  };
  const pitch=.82;
  for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){
    const x=(i+(j%2)*.5)*pitch+(rnd()-.5)*.23,z=j*pitch*.855+(rnd()-.5)*.18;
    const a=Math.atan2(z/.84,x), d=Math.hypot(x,z/.84)/edge(a);
    if(d>1.03)continue;
    const rad=(.49+rnd()*.16)*(d>.9?1.14:1),base=top(x,z);
    const length=.95+8.2*Math.pow(1-Math.min(d,1),.93)+rnd()*1.22;
    const y=base+(d>.70?(rnd()-.5)*.70:-.23);
    cutRock(stone,x,y,z,rad,length,-x*.16,-z*.16);
    if(rnd()<.47 || d<.22)crystal(x*.84,y-length+.33,z*.84,.06+rnd()*.15,.46+rnd()*1.47);
    if(d>.79 && rnd()<.6)crystal(x,y-.23-rnd()*.7,z,.035+rnd()*.09,.33+rnd()*.97);
  }
  const grids:P[][]=[],slices=96,bands=10;
  for(let j=0;j<=bands;j++){
    const ring:P[]=[];
    for(let i=0;i<slices;i++){
      const a=i*tau/slices,r=edge(a)*j/bands*.979,x=Math.cos(a)*r,z=Math.sin(a)*r*.84;
      ring.push([x,top(x,z)+(j===0?0:(rnd()-.45)*.08)+.035,z]);
    }
    grids.push(ring);
  }
  for(let j=1;j<=bands;j++)for(let i=0;i<slices;i++){
    const n=(i+1)%slices, a=grids[j-1][i], b=grids[j-1][n], c=grids[j][i], d=grids[j][n],tone=.90+.1*rnd();
    facet(cap,a,b,c,[tone,.98,.97]);facet(cap,b,d,c,[.98,tone,.97]);
    if(j===bands) {
      const e:P=[c[0],c[1]-.15-rnd()*.08,c[2]],f:P=[d[0],d[1]-.15,d[2]];
      facet(cap,c,d,e,[.96,.91,.64]);facet(cap,d,f,e,[.91,.69,.64]);
    }
  }
  for(let i=0;i<12;i++){
    const a=i*2.4+.22,rr=6.2+rnd()*2.3,x=Math.cos(a)*rr,z=Math.sin(a)*rr*.77,y=-1.1-rnd()*5.9;
    const shard=surface();cutRock(shard,0,0,0,.15+rnd()*.30,.29+rnd()*.83,.08,-.045,true);
    const piece=mesh(shard,m.rock);piece.position.set(x,y,z);piece.rotation.set((rnd()-.5)*.67,0,(rnd()-.5)*.72);piece.userData.restHeight=y;rockShards.add(piece);
  }

  // Each branch carries a wind-bent, snow-loaded top and a ragged underside.
  const tree=(x:number,z:number,h:number)=>{
    const floor=top(x,z)+.035, phase=rnd()*tau;
    for(let l=0;l<10;l++){
      const f=l/10,level=floor+h*(.08+.88*f);
      const branches=Math.round(12-5*f);
      for(let j=0;j<branches;j++){
        const a=phase+j*tau/branches+l*1.64,rr=h*.25*(1-f*.93)*(.8+.34*rnd());
        const w=rr*(.37+rnd()*.23), dx=Math.cos(a), dz=Math.sin(a),raise=h*(.14-.055*f);
        const tip:P=[x+rr*dx,level+.05*raise,z+rr*dz];
        const left:P=[x+rr*.63*dx-w*dz,level-raise*.19,z+rr*.63*dz+w*dx];
        const right:P=[x+rr*.60*dx+w*dz,level-raise*.20,z+rr*.60*dz-w*dx];
        const base:P=[x,level+raise,z],spine:P=[x+rr*.62*dx,level+raise*.19,z+rr*.62*dz];
        const t=.33+.43*rnd();
        facet(fir,base,left,tip,[.43,t,t*.91]);facet(fir,base,tip,right,[.46,t*.91,t]);
        facet(fir,left,right,tip,[t*.48,t*.48,t*.71]);
        if(rnd()>.17){
          const crest:P=[spine[0],spine[1]+h*.013,spine[2]],start:P=[x+dx*.12*rr,base[1]+.01,z+dz*.12*rr];
          const vp=(p:P,s:number):P=>[spine[0]+s*(p[0]-spine[0]),spine[1]+s*(p[1]-spine[1])+.015,spine[2]+s*(p[2]-spine[2])];
          facet(cap,start,vp(left,.84),crest,[1,.86,.99]);facet(cap,start,crest,vp(right,.88),[1,.99,.91]);
          facet(cap,crest,vp(left,.81),vp(tip,.8),[.99,.84,.92]);facet(cap,crest,vp(tip,.8),vp(right,.79),[.99,.92,.88]);
        }
      }
    }
  };
  const positions=[[4.4,.20,2.58],[5.65,1.1,1.48],[4.84,2.60,1.36],[4.28,-2.31,2.99],[-5.48,-.65,2.52],[-4.88,1.32,2.09],[-5.86,1.14,1.21],[-3.32,-3.80,2.35],[-1.49,-4.50,1.57],[.62,-4.26,2.67],[2.39,-4.10,2.19],[-3.94,3.20,.84],[2.12,3.57,.69],[-5.06,-2.16,1.48],[3.91,3.21,.91]];
  for(const [x,z,h] of positions)tree(x,z,h);
  // Bake occlusion into the low snow bank around both foundations. Branches and
  // cornices above the snow line retain their cold sky illumination.
  for(let i=0;i<cap.p.length;i+=3){
    const x=cap.p[i],y=cap.p[i+1],z=cap.p[i+2];
    if(y>.34)continue;
    const cottage=Math.hypot(Math.max(0,Math.abs(x+1.32)-2),Math.max(0,Math.abs(z-1)-1.29));
    const tower=Math.max(0,Math.hypot(x-1.31,z+.46)-1.73);
    const contact=Math.exp(-3.4*Math.min(cottage,tower));
    cap.c[i]*=1-contact*.52;cap.c[i+1]*=1-contact*.44;cap.c[i+2]*=1-contact*.34;
  }
  const snow=m.snow.clone();snow.vertexColors=true;snow.side=T.DoubleSide;
  const pine=m.needles.clone();pine.vertexColors=true;pine.side=T.DoubleSide;
  const crystalMat=new T.MeshPhysicalMaterial({color:0x79bfcc,vertexColors:true,emissive:0x457d87,emissiveIntensity:.27,metalness:.16,roughness:.19,clearcoat:.45,transparent:true,opacity:.84,side:T.DoubleSide,depthWrite:false,flatShading:true});
  const basalt=mesh(stone,m.rock), snowfield=mesh(cap,snow), icicles=mesh(ice,crystalMat), forest=mesh(fir,pine);
  basalt.name='fractured columnar basalt';basalt.userData.wireframeMode='edges';
  snowfield.name='wind-packed snow and fir boughs';forest.name='needled fir boughs';
  snowfield.userData.wireframeMode=forest.userData.wireframeMode='sparse';
  icicles.name='hanging blue crystal facets';icicles.userData.wireframeMode='edges';
  const group=new T.Group();group.add(basalt,snowfield,icicles,forest,rockShards);
  return {group,rockShards};
}

export function meteorBelt(beaconFrame:T.Matrix4,glint:T.Color) {
  const ring=new T.Group();ring.name='inclined ice and basalt orbit';
  const band=new T.Group();ring.add(band);
  ring.rotation.set(.32,-.11,.26);
  const rnd=seededRandom(1373);
  const iceMat=new T.MeshPhysicalMaterial({color:0x8ac0cf,emissive:0x476b79,emissiveIntensity:.18,roughness:.17,metalness:.18,clearcoat:.65,flatShading:true,transparent:true,opacity:.76,depthWrite:false});
  // The orbit sits below the lantern. Use the sweep's azimuth across its tilted
  // plane, then let only the grazing fracture faces carry the strongest return.
  iceMat.onBeforeCompile=shader=>{
    shader.uniforms.beaconFrame={value:beaconFrame};
    shader.uniforms.beaconGlint={value:glint};
    shader.vertexShader='uniform mat4 beaconFrame; varying float vSweep;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      vec2 fromLantern=(modelMatrix*instanceMatrix[3]).xz-beaconFrame[3].xz;
      vec2 beamAxis=normalize(beaconFrame[0].xz);
      float alignment=abs(dot(normalize(fromLantern),beamAxis));
      vSweep=smoothstep(.972,.998,alignment);`
    );
    shader.fragmentShader='uniform vec3 beaconGlint; varying float vSweep;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float rim=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
      totalEmissiveRadiance+=beaconGlint*vSweep*(.11+1.18*rim*rim);`
    );
  };
  function brokenCrystal() {
    // Two oblique fracture faces and a short row of bevels catch the stars at the edges.
    const pts:number[]=[], sides=7;
    const loops:T.Vector3[][]=[[],[],[],[]];
    for(let i=0;i<sides;i++){
      const a=tau*i/sides, y=Math.sin(a)*(.85+.13*rnd()),z=Math.cos(a)*(.88+.17*rnd());
      for(const [j,xx,r] of [[0,-1.00,.54],[1,-.56,.98],[2,.57,1.0],[3,1,.64]]){
        loops[j].push(new T.Vector3(xx+y*.25+z*.17,y*r+.13*xx,z*r));
      }
    }
    function triangle(a:T.Vector3,b:T.Vector3,c:T.Vector3){pts.push(a.x,a.y,a.z,c.x,c.y,c.z,b.x,b.y,b.z);}
    for(let i=0;i<sides;i++){
      const n=(i+1)%sides;
      for(let j=0;j<3;j++){
        triangle(loops[j][i],loops[j][n],loops[j+1][i]);triangle(loops[j][n],loops[j+1][n],loops[j+1][i]);
      }
      if(i>0&&n!==0){triangle(loops[0][0],loops[0][n],loops[0][i]);triangle(loops[3][0],loops[3][i],loops[3][n]);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();return g;
  }
  const grit=new T.MeshStandardMaterial({color:0x929b9a,roughness:.74,flatShading:true,metalness:.17,emissive:0x314444,emissiveIntensity:.14});
  const node=new T.Object3D(), c=new T.Color();
  for(const [n,material,detail] of [[220,iceMat,0],[174,grit,0]] as const) {
    const geo=material===iceMat?brokenCrystal():new T.IcosahedronGeometry(1,detail);
    const rocks=new T.InstancedMesh(geo,material,n);
    for(let i=0;i<n;i++){
      const a=tau*(i+rnd())/n, r=13.8+(rnd()-.5)*1.05;
      const sz=(.019+Math.pow(rnd(),3.2)*.126)*(i%44===0 && Math.abs(Math.cos(a))>.44?2.25:1);
      node.position.set(Math.cos(a)*r,1.47+(rnd()-.5)*.26,Math.sin(a)*r*.73);
      node.rotation.set(rnd()*4,a+rnd()*.8,rnd()*4);
      node.scale.set(sz*(1.1+rnd()*1.75),sz*(.54+rnd()),sz*(.69+rnd()*.62));node.updateMatrix();
      rocks.setMatrixAt(i,node.matrix);c.setScalar(.62+.37*rnd());rocks.setColorAt(i,c);
    }
    rocks.userData.wireframeMode='edges';rocks.computeBoundingSphere();band.add(rocks);
  }
  return {ring,band};
}
