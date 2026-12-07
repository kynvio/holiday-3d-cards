import * as T from 'three';
import { Workshop, disposeGeometryTree, pbr, seededRandom } from '../../engine/geometry';
import { surfaceMaterial } from '../../engine/procedural-textures';
import type { Locale, PostcardPayload } from '../../engine/types';
import { createProjection } from './projection';
import { boothFinish } from './booth-materials';

function piercedReel(radius:number) {
  const face=new T.Shape();
  face.absarc(0,0,radius,0,Math.PI*2,false);
  for(let i=0;i<5;i++){
    const a=i*2*Math.PI/5+.25;
    const hole=new T.Path();
    hole.absellipse(radius*.61*Math.cos(a),radius*.61*Math.sin(a),radius*.255,radius*.308,0,Math.PI*2,true,a);
    face.holes.push(hole);
  }
  return new T.ExtrudeGeometry(face,{depth:.012,bevelEnabled:true,bevelThickness:.003,bevelSize:.002,bevelSegments:1,curveSegments:8});
}

function buildReel(brass:T.Material,black:T.Material,silver:T.Material,radius:number) {
  const parts=new Workshop();
  for(const z of [-.058,.052]) parts.part('pressed reel flange with five thumb holes',piercedReel(radius),brass,[0,0,z]);
  parts.drum('wound film on hub',black,[0,0,0],radius*.42,radius*.42,.112,[Math.PI/2,0,0],32);
  parts.ring('stiffened flange rim',silver,[0,0,.069],radius-.008,.005,[0,0,0],36);
  parts.ring('rolled outer edge',brass,[0,0,.069],radius*.932,.0025,[0,0,0],42);
  parts.ring('embossed hub shoulder',silver,[0,0,.073],radius*.26,.004,[0,0,0],24);
  for(let i=0;i<5;i++){
    const a=(i+.48)*2*Math.PI/5+.25;
    parts.drum('steel fastening pin',black,[radius*.50*Math.cos(a),radius*.50*Math.sin(a),.068],.007,.008,.005,[Math.PI/2,0,0],8);
  }
  parts.drum('knurled locking hub',silver,[0,0,.084],.044,.053,.037,[Math.PI/2,0,0],16);
  parts.box('drive key',black,[0,0,.107],[.035,.01,.008]);
  return parts.build('rotating film magazine');
}

function buildScreen(projection:T.Material) {
  const timber=boothFinish('walnut'), upright=boothFinish('upright'), brass=surfaceMaterial('brass'), iron=pbr('#32332c',.52,.68), rope=pbr('#c3aa80',.91);
  const w=new Workshop();
  for(const side of [-1,1]){
    const x=side*2.22;
    w.box('screen upright',upright,[x,1.51,-.06],[.132,3.02,.149],[0,0,0],.012);
    w.box('foot skid',timber,[x,.066,.015],[.235,.132,.95],[0,0,0],.012);
    for(const z of [-.40,.42]){
      w.rod('splayed easel brace',timber,[x,.12,z],[x,1.14,-.054],.053,6);
      w.box('brass foot binding',brass,[x,.075,z],[.242,.108,.046]);
    }
    for(const y of [.67,2.9]){
      w.box('wraparound corner iron',brass,[x,y,.027],[.163,.195,.035],[0,0,0],.008);
      for(const dx of [-.047,.047]) for(const dy of [-.064,.064])
        w.drum('domed rivet',iron,[x+dx,y+dy,.048],.011,.014,.012,[Math.PI/2,0,0],8);
    }
    for(let n=0;n<7;n++){
      const y=.79+.326*n;
      w.ring('canvas eyelet',brass,[side*2.063,y,.042],.020,.005,[0,0,0],10);
      w.rod('waxed lacing',rope,[side*2.072,y,.042],[x,y+(n%2?.028:-.028),.015],.005,5);
    }
  }
  for(const y of [.64,2.92])w.box('mortised horizontal rail',timber,[0,y,-.055],[4.66,.122,.145],[0,0,0],.012);
  for(let i=0;i<15;i++)for(const top of [false,true]){
    const x=-1.99+i*.285, y=top?2.833:.73;
    w.ring('hem grommet',brass,[x,y,.034],.014,.004,[0,0,0],8);
    w.rod('cotton tension cord',rope,[x,y,.033],[x+.027,top?2.93:.66,-.017],.004,4);
  }
  const frame=w.build('walnut trestle projection screen');
  const panel=new T.PlaneGeometry(4.20,2.16,28,12);
  const pos=panel.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i);
    pos.setZ(i,.009*Math.cos(7*x+1.7*y)*Math.pow(Math.abs(y)/1.08,4)+.014*(1-(x/2.1)**2));
  }
  panel.computeVertexNormals();
  const cloth=new T.Mesh(panel,projection);cloth.position.set(0,1.78,.016);
  frame.add(cloth);
  const back=new T.Mesh(new T.PlaneGeometry(4.2,2.16),new T.MeshStandardMaterial({color:'#ac997a',roughness:.98,side:T.BackSide}));
  back.position.set(0,1.78,-.01);frame.add(back);frame.position.set(.12,0,-2.96);
  return {frame,cloth};
}

function buildProjector() {
  const body=new Workshop(), brass=boothFinish('reel'), iron=boothFinish('cast'), leather=pbr('#242a26',.62,.2);
  const silver=pbr('#c8a677',.36,.68),black=pbr('#1b201f',.64,.17),wood=boothFinish('walnut');
  const lensMat=new T.MeshStandardMaterial({color:'#edd6a5',emissive:'#ffbc65',emissiveIntensity:3.25,roughness:.18,metalness:.27});
  body.box('stool seat edge',wood,[0,.88,0],[1.12,.13,.55],[0,0,0],.023);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    body.rod('splayed beech leg',wood,[sx*.505,.034,sz*.31],[sx*.407,.85,sz*.198],.050,8);
    body.rod('cross stretcher',wood,[sx*.46,.32,sz*.268],[-sx*.46,.32,sz*.268],.025,8);
    body.drum('leveling foot',iron,[sx*.505,.024,sz*.31],.058,.068,.045);
  }
  body.box('cast iron base',iron,[0,.985,.004],[.94,.076,.396],[0,0,0],.026);
  body.box('camera gate casting',iron,[-.078,1.242,0],[.75,.48,.32],[0,0,0],.048);
  body.box('side gate and enamel hatch',black,[-.12,1.238,.17],[.54,.356,.034],[0,0,0],.021);
  body.box('leatherette side panel',leather,[-.12,1.23,.193],[.46,.24,.017]);
  for(let i=0;i<5;i++)body.box('pressed cooling louver',iron,[-.219,1.275-i*.027,.210],[.145,.014,.022],[.20,0,0],.004);
  body.ring('inspection glass bezel',brass,[.009,1.229,.218],.063,.008);
  body.drum('inspection glass',black,[.009,1.229,.219],.055,.055,.016,[Math.PI/2,0,0],22);
  body.box('inspection gauge marker',silver,[.009,1.231,.229],[.07,.004,.003],[0,0,-.89]);
  body.box('polished gate latch',brass,[.172,1.24,.195],[.024,.205,.022],[0,0,0],.006);
  for(let i=0;i<10;i++)body.box('ventilation fin',iron,[-.365+i*.048,1.515,0],[.029,.069,.285],[0,0,.11],.008);
  for(const [x,y] of [[-.332,1.355],[.08,1.355],[-.332,1.12],[.08,1.12]]){
    body.drum('slotted brass fastener',brass,[x,y,.213],.018,.019,.015,[Math.PI/2,0,0],10);
    body.box('screw slot',black,[x,y,.222],[.020,.003,.005]);
  }
  for(const [x,y,r] of [[-.12,1.76,.29],[.18,1.305,.215]]){
    body.rod('magazine support arm',iron,[-.06,1.30,.206],[x,y,.27],.046,9);
    body.ring('embossed spindle',brass,[x,y,.283],r*.32,.016);
  }
  // The viewing side shows the entire film path between the two moving flanges.
  body.rod('upper film guide',black,[-.353,1.69,.332],[-.085,1.29,.332],.006,4);
  body.rod('lower take-up strand',black,[-.085,1.29,.332],[.14,1.14,.332],.006,4);
  for(const [x,r,len,m] of [[.33,.115,.14,iron],[.419,.105,.09,brass],[.482,.09,.07,black],[.531,.111,.057,brass],[.562,.084,.007,lensMat]] as const)
    body.drum('focusing lens barrel',m,[x,1.43,0],r,r,len,[0,0,-Math.PI/2],30);
  for(let i=0;i<8;i++)body.drum('focus helicoid',silver,[.39+i*.012,1.43,0],.108,.108,.003,[0,0,-Math.PI/2],24);
  body.drum('flywheel',iron,[-.43,1.17,0],.14,.14,.10,[0,0,Math.PI/2],20);
  const group=body.build('35 mm hand-threaded projector');
  const feed=buildReel(brass,black,silver,.305),take=buildReel(brass,black,silver,.232);
  feed.position.set(-.16,1.861,.31);take.position.set(.183,1.31,.335);group.add(feed,take);
  group.position.set(-2.64,0,-1.40);
  const target=new T.Vector3(.12,1.78,-2.92);
  group.rotation.y=Math.atan2(group.position.z-target.z,target.x-group.position.x);
  group.updateMatrixWorld(true);
  const origin=group.localToWorld(new T.Vector3(.572,1.43,0));
  return {group,feed,take,origin,target};
}

function filmBeam(origin:T.Vector3, target:T.Vector3) {
  const length=target.distanceTo(origin), direction=target.clone().sub(origin).normalize();
  const geo=new T.CylinderGeometry(.77,.025,length,28,1,true);
  geo.translate(0,length/2,0);
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.FrontSide,
    uniforms:{reach:{value:length},t:{value:0},strength:{value:1}},
    vertexShader:`varying vec3 vP; varying vec3 vEye;
      void main(){
        vP=position; vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform float reach,t,strength; varying vec3 vP,vEye;
      void main() {
        vec3 dir=normalize(vP-vEye);
        float s=clamp(-dot(vP.xz,dir.xz)/max(.001,dot(dir.xz,dir.xz)),0.,3.);
        vec3 p=vP+s*dir;
        float u=clamp(p.y/reach,0.,1.);
        float radius=.025+.745*u;
        float crossSection=length(p.xz)/radius;
        float soft=exp(-4.4*crossSection*crossSection)*(1.-smoothstep(.60,1.,crossSection));
        float shafts=.91+.09*sin(32.*p.z/radius+2.*u+.6*sin(t*.5));
        float density=(.16*exp(-2.1*u)+.8*exp(-9.*u)) * soft * shafts;
        gl_FragColor=vec4(vec3(2.55,1.13,.34),density*strength);
      }`
  });
  const root=new T.Group(),mesh=new T.Mesh(geo,mat);
  mesh.position.copy(origin);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction);
  mesh.renderOrder=2;root.add(mesh);root.userData.wireframeMode='skip';root.userData.wireSkip=true;
  const random=seededRandom(35),coords:number[]=[];
  for(let i=0;i<78;i++){
    const u=random(),a=random()*Math.PI*2,r=Math.sqrt(random())*.46*u;
    coords.push(r*Math.cos(a),u*length,r*Math.sin(a));
  }
  const specks=new T.BufferGeometry();specks.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const dust=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:mat.uniforms.t},
    vertexShader:`uniform float t;varying float a;void main(){vec3 p=position;
      p.x+=.025*sin(p.y*8.+t*.4);p.z+=.016*cos(6.*p.x+t*.5);
      vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
      gl_PointSize=clamp(5./-v.z,1.,2.4);a=.13+.10*sin(p.y*22.+t*.65);}`,
    fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(1.,.69,.3,a*(1.-smoothstep(.1,.5,r)));}`
  });
  const motes=new T.Points(specks,dust);motes.position.copy(origin);motes.quaternion.copy(mesh.quaternion);root.add(motes);
  return {root,uniforms:mat.uniforms};
}

export function buildCinema(payload:PostcardPayload,locale:Locale) {
  const root=new T.Group(), projection=createProjection(payload,locale);
  const screen=buildScreen(projection.material), machine=buildProjector(), beam=filmBeam(machine.origin,machine.target);
  root.add(screen.frame,machine.group,beam.root);
  let kick=0;
  return {root,screen:screen.cloth,projector:machine.group,projection,beam:beam.root,
    scroll(){kick=1;projection.cycle();},
    update(dt:number,t:number){
      const advance=dt*(.51+kick*3.8);
      machine.feed.rotation.z+=advance;machine.take.rotation.z+=advance*1.34;
      kick=Math.max(0,kick-dt*1.8);beam.uniforms.t.value=t;
      beam.uniforms.strength.value=1+.022*Math.sin(t*22)+kick*.42;
      projection.update(dt,t,kick);
    },dispose(){disposeGeometryTree(root);}
  };
}
