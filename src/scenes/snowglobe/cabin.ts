import * as T from 'three';
import { Workshop,lathe,seededRandom,type XYZ } from '../../engine/geometry';
import type { RuntimeState,SceneBuildContext } from '../../engine/types';
import { makeCabinMaterials,type CabinMaterials } from './cabin-materials';
import { coneCone,lantern,sweep } from './cabin-craft';
import { makeHearth,makeChair } from './fireplace';
import { makeRear } from './cabin-rear';
import { frostAtSill } from './frost';

const tau=Math.PI*2,radius=4.25,eaves=2.12;
const polar=(a:number,r:number,y:number):XYZ=>[Math.sin(a)*r,y,-Math.cos(a)*r];
function domeProfile(t:number):[number,number]{
  return [radius*Math.cos(t),eaves+1.95*Math.sin(t)];
}
function roofZ(y:number){return -.96*Math.max(0,(y-eaves)/1.95);}
function arc(radius:number,height:number,tube:number,material:T.Material,s:Workshop){
  s.part('continuous concentric glazing rail',new T.TorusGeometry(radius,tube,4,48),material,[0,height,roofZ(height)],[Math.PI/2,0,0]);
}
function conservatory(m:CabinMaterials){
  const s=new Workshop(),n=16;
  for(let k=0;k<n;k++){
    const a=(k+.5)*tau/n,b=(k+1)*tau/n;
    const points:XYZ[]=[polar(a,radius,.02),polar(a,radius,1.22),polar(a,radius,eaves)];
    for(let j=1;j<=12;j++) {
      const [r,y]=domeProfile(1.518*j/12);const p=polar(a,r,y);p[2]+=roofZ(y);points.push(p);
    }
    s.part('steam bent walnut principal glazing bar',sweep(points,.068,6,19),m.wood,[0,0,0]);
    const edge=points.map(([x,y,z]):XYZ=>[x*.989,y-.016,z*.989]);
    s.part('inlaid brass rib',sweep(edge,.011,4,17),m.brass,[0,0,0]);
    for(const t of [-.67,0,.65,1.10]){
      const [r,y]=t<0?[radius,1.49]:domeProfile(t),ang=Math.atan2(2.50*Math.cos(Math.max(0,t)),radius*Math.sin(Math.max(0,t)));
      const p=polar(a,r-.045,y);p[2]+=roofZ(y);
      s.box('glazing bar copper saddle',m.brass,p,[.178,.144,.075],[0,-a,0]);
      const rivet=polar(a,r-.089,y+.023*Math.cos(ang));
      rivet[2]+=roofZ(y);s.part('saddle rivet',new T.OctahedronGeometry(.015),m.iron,rivet);
    }
    const tall=Math.cos(b)<.27;
    const w=2*radius*Math.tan(Math.PI/n),height=tall?2.78:.345;
    const rr=radius-.018; const rot:XYZ=[0,-b,0];
    s.box('fitted walnut lining',m.wood,polar(b,rr,height*.5),[w+.015,height,.127],rot);
    s.box('bottom skirting',m.wood,polar(b,rr-.059,.076),[w+.020,.144,.096],rot);
    s.box('beaded sill',m.wood,polar(b,rr-.076,height),[w+.023,.076,.164],rot);
    s.box('sill inlay',m.brass,polar(b,rr-.160,height-.012),[w,.010,.012],rot);
    if(tall){
      for(const y of [.88,2.23])s.box('picture rail',m.wood,polar(b,rr-.075,y),[w+.037,.091,.081],rot);
      for(const y of [.936,2.288])s.box('bronze bead',m.brass,polar(b,rr-.124,y),[w,.013,.014],rot);
      for(const side of [-1,1]){
        const p=polar(b,rr-.074,1.58);
        p[0]+=Math.cos(b)*side*w*.407;p[2]+=Math.sin(b)*side*w*.407;
        s.box('field panel stiles',m.wood,p,[.047,1.20,.055],rot);
      }
    }
  }
  for(const [r,y,depth] of [[radius,1.49,.034],[radius,eaves,.042],[...domeProfile(.65),.040],[...domeProfile(1.10),.034],[.70,4.048,.038]]){
    arc(r,y,depth,m.wood,s);arc(r-.028,y+.017,.008,m.brass,s);
  }
  s.part('turned crown rosette',lathe([[.0,0],[.10,-.04],[.16,0],[.17,.044],[.23,.051],[.26,.105],[.34,.135],[.340,.174],[.24,.19],[0,.19]],32),m.brass,[0,3.912,-.96]);
  for(let i=0;i<14;i++){
    const a=tau*i/14;
    const petal=polar(a,.317,4.044);petal[2]-=.96;s.oval('hammered crown petal',m.brass,petal,[.052,.022,.151],[.17,-a,0],6);
  }
  const glassMat=new T.MeshStandardMaterial({color:0x8bacbc,roughness:.19,metalness:.27,transparent:true,opacity:.021,side:T.DoubleSide,depthWrite:false});
  const profile:[number,number][]=[[radius,.30],[radius,eaves]];
  for(let j=1;j<=9;j++)profile.push(domeProfile(j/9*Math.PI*.5));
  const pane=lathe(profile,32),pp=pane.attributes.position;
  for(let i=0;i<pp.count;i++)pp.setZ(i,pp.getZ(i)+roofZ(pp.getY(i)));
  pane.computeVertexNormals();const glazing=new T.Mesh(pane,glassMat);
  glazing.userData.wireframeMode='skip';
  const frost=frostAtSill([[radius-.012,.365],[radius-.012,.575]],32,10,.23,T.BackSide);
  const group=s.build('wood and brass winter conservatory');group.add(glazing,frost);return group;
}
function sashObjects(m:CabinMaterials){
  const s=new Workshop(),rng=seededRandom(873);
  const stand:XYZ=[-1.15,.386,-3.91],x=stand[0],y=stand[1],z=stand[2];
  // A deep shelf receives the tripod and cup and throws an actual undercut.
  s.box('reading window ledge',m.wood,[-.77,.36,-3.85],[2.25,.064,.43]);
  for(let i=0;i<3;i++) {
    const a=i*tau/3;
    s.rod('brass telescope tripod',m.brass,[x+.131*Math.sin(a),y,z+.13*Math.cos(a)],[x,y+.32,z],.012,7);
  }
  s.rod('telescope drawtube',m.brass,[x-.16,y+.31,z+.052],[x+.18,y+.45,z-.047],.044,12);
  s.rod('objective dew cap',m.brass,[x+.04,y+.406,z-.008],[x+.205,y+.473,z-.055],.062,14);
  s.rod('ocular',m.iron,[x-.155,y+.316,z+.052],[x-.196,y+.29,z+.064],.026,10);
  const cup:XYZ=[-.385,y+.007,-3.77];
  s.part('ceramic cocoa cup',lathe([[0,.008],[.058,.008],[.068,.019],[.079,.13],[.086,.151],[.077,.154],[.071,.13]],18),m.cream,cup);
  s.drum('dark hot cocoa',m.bark,[cup[0],cup[1]+.137,cup[2]],.073,.073,.003,[0,0,0],16);
  s.ring('ear of the cup',m.cream,[cup[0]+.084,cup[1]+.088,cup[2]],.043,.012,[0,0,-.21],18);
  s.drum('saucer',m.cream,[cup[0],cup[1]-.001,cup[2]],.106,.084,.015,[0,0,0],18);
  lantern(s,m,[.15,y,-3.85],.237);
  // Secondary side table carries the winter stems upright into the window light.
  const tx=-1.57,tz=-2.62;
  s.part('turned occasional table',lathe([[.235,0],[.242,.023],[.22,.041],[.103,.064],[.066,.113],[.055,.38],[.112,.43],[.115,.476],[.308,.49],[.329,.512],[.31,.533]],18),m.wood,[tx,0,tz]);
  s.part('stoneware berry jug',lathe([[.07,0],[.096,.025],[.116,.12],[.087,.187],[.058,.20],[.062,.236],[.053,.237]],16),m.cream,[tx-.03,.536,tz]);
  for(let i=0;i<15;i++){
    const a=i*2.4,dx=(rng()*.24+.03)*Math.cos(a),dz=.15*Math.sin(a),h=.31+rng()*.40;
    const origin:XYZ=[tx-.03,.74,tz],tip:XYZ=[tx-.03+dx,.74+h,tz+dz];
    s.rod('winterberry twig',m.bark,origin,tip,.0045,4);
    for(let j=0;j<4;j++){
      const f=.4+j*.13;
      const p:XYZ=[origin[0]+dx*f,origin[1]+h*f,origin[2]+dz*f];
      const q:XYZ=[p[0]+.031*Math.sin(a+j),p[1]+.029,p[2]+.029*Math.cos(a+j)];
      s.rod('winterberry spur',m.bark,p,q,.0025,4);s.oval('rowan berry',m.berry,q,[.014,.015,.014],[0,0,0],5);
    }
  }
  coneCone(s,m,[.94,.004,1.08],.155);coneCone(s,m,[-1.85,.004,-.32],.135);
  for(let i=0;i<2;i++){
    const pos:number[]=[],uv:number[]=[],ix:number[]=[];
    const x0=i?1.21:-1.65,z0=i?.73:.66;
    for(let j=0;j<=38;j++){
      const f=j/38,a=f*10.2,h=.02+.045*(1+Math.sin(a));
      for(const side of [-1,1]){pos.push(x0+f*.49+.102*Math.cos(a)+side*.014*Math.cos(a),h+side*.014*Math.sin(a),z0+.092*Math.sin(a));uv.push(f,(side+1)*.5);}
      if(j<38){const n=j*2;ix.push(n,n+1,n+2,n+2,n+1,n+3);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
    const ribbon=i?m.brass:m.berry;ribbon.side=T.DoubleSide;s.part('curl of discarded ribbon',g,ribbon,[0,0,0]);
  }
  const group=s.build('window objects and curled ribbons');
  const steamMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0}},
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 st;uniform float time;void main(){float y=st.y;float x=st.x-.5-y*.26*sin(8.*y-time);
      float a=(1.-smoothstep(.016,.073+.08*y,abs(x)))*sin(3.14159*y)*(.55+.45*sin(12.*y-time*1.2));
      gl_FragColor=vec4(.67,.72,.69,.16*a);
      #include <colorspace_fragment>
    }`});
  const steam=new T.Mesh(new T.PlaneGeometry(.23,.33),steamMat);steam.position.set(cup[0],cup[1]+.305,cup[2]);steam.userData.wireframeMode='skip';group.add(steam);
  return {group,steamMat};
}
export function buildCabin(ctx:SceneBuildContext){
  const group=new T.Group();group.name='Aurora reading room';
  const m=makeCabinMaterials(),shell=conservatory(m),hearth=makeHearth(ctx,m),chair=makeChair(ctx,m),rear=makeRear(ctx,m),things=sashObjects(m);
  const floor=new T.Mesh(new T.CircleGeometry(radius+.14,80),m.floor);floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true;floor.name='waxed herringbone parquet';
  const rug=new T.Mesh(new T.CircleGeometry(1.87,96),m.rug);rug.rotation.x=-Math.PI/2;rug.position.set(0,.014,-.74);rug.receiveShadow=true;
  rug.name='braided wool';
  const binding=new T.Mesh(new T.TorusGeometry(1.862,.012,4,72),m.knit);binding.position.copy(rug.position);binding.rotation.copy(rug.rotation);
  group.add(floor,rug,binding,shell,hearth.group,chair.group,rear.group,things.group);
  return {group,reflectionSubjects:{hearth:hearth.group,chair:chair.group},interactables:[hearth.hit,...chair.hits,...rear.hits],
    update(dt:number,time:number,_state:RuntimeState){
      hearth.update(dt,time);chair.update(dt);rear.update(dt);things.steamMat.uniforms.time.value=time;
    },
    dispose(){hearth.light.dispose();rear.lights.forEach(l=>l.dispose());}
  };
}
