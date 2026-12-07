import * as T from 'three';
import { Workshop, lathe, disposeGeometryTree, type XYZ } from '../../engine/geometry';
import type { LampTone,SceneBuildContext,RuntimeState } from '../../engine/types';
import { trainFinishes,type TrainFinishes } from './train-finishes';
import { buildCoaches, buildTender, carriageRoof } from './train-coaches';
import { createViaduct } from './train-viaduct';
import { buildRunningGear } from './train-running-gear';
import { createSteam } from './train-steam';

function headBeam(){
  const geo=new T.CylinderGeometry(.19,1.72,9.3,36,1,false);
  geo.rotateX(Math.PI/2);geo.translate(0,0,-4.65);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,
    vertexShader:`varying vec3 rayEnd;varying vec3 eye;
      void main(){rayEnd=position;eye=cameraPosition-modelMatrix[3].xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 rayEnd;varying vec3 eye;
      void main(){vec3 d=normalize(rayEnd-eye);float lo=dot(rayEnd-eye,d);
        float t0=(0.-eye.z)/d.z,t1=(-9.3-eye.z)/d.z;
        float first=max(max(0.,min(t0,t1)),lo-6.);float last=min(lo,max(t0,t1));
        float fog=0.;float stride=max(0.,last-first)/16.;
        for(int i=0;i<16;i++){
          vec3 q=eye+(first+(float(i)+.5)*stride)*d;
          float z=clamp(-q.z/9.3,0.,1.);float r=length(q.xy)/(.19+1.53*z);
          float core=pow(max(0.,1.-r*r),1.29);
          fog+=stride*core*(1.-smoothstep(.36,1.,z))*.245/(.32+2.75*z);
        }
        gl_FragColor=vec4(vec3(1.28,.75,.35),clamp(fog,0.,.79));}`});
  const mesh=new T.Mesh(geo,mat);mesh.position.set(0,1.68,-23.97);
  mesh.userData.wireframeMode='skip';mesh.renderOrder=3;mesh.name='volumetric headlamp in ice mist';
  return mesh;
}
function boiler(w:Workshop,m:TrainFinishes){
  const z=-19.51,y=1.54,r=1.08,front=-23.34;
  const axis:XYZ=[Math.PI/2,0,0],wheelAxis:XYZ=[0,0,Math.PI/2];
  w.drum('rolled black-iron boiler barrel',m.iron,[0,y,z],r,r,7.68,axis,56);
  w.box('deep locomotive frame',m.dark,[0,.018,-18.98],[1.63,.39,10.45]);
  for(const zz of [-22.98,-21.70,-20.16,-18.60,-17.14,-15.90]){
    w.ring('raised boiler seam',m.steel,[0,y,zz],r+.003,.029,[0,0,0],44);
    for(let j=0;j<15;j++){
      const a=(j+.3)*Math.PI*2/15;
      w.oval('domed rivet beside band',m.steel,[Math.sin(a)*(r+.011),y+Math.cos(a)*(r+.011),zz+.072],[.038,.037,.037],[0,0,0],5);
    }
  }
  w.drum('stepped smokebox rim',m.dark,[0,y,front-.035],1.13,1.13,.23,axis,52);
  w.oval('convex smokebox door',m.iron,[0,y,front-.185],[1.06,1.06,.19],[0,0,0],32);
  w.ring('door retaining ring',m.steel,[0,y,front-.225],1.038,.047,[0,0,0],52);
  w.ring('inner raised door rib',m.iron,[0,y,front-.324],.727,.031,[0,0,0],42);
  for(let i=0;i<18;i++){
    const a=i*Math.PI/9;
    w.drum('bronze smokebox fastening dog',m.brass,[.947*Math.sin(a),y+.947*Math.cos(a),front-.29],.056,.064,.091,axis,6);
  }
  w.drum('projector housing',m.brass,[0,1.68,front-.392],.329,.338,.36,axis,32);
  w.drum('black lens gasket',m.dark,[0,1.68,front-.587],.293,.293,.057,axis,32);
  w.ring('headlamp gilt bezel',m.gold,[0,1.68,front-.623],.267,.031);
  w.oval('fresnel headlamp lens',m.lens,[0,1.68,front-.632],[.244,.244,.055],[0,0,0],18);
  for(const radius of [.105,.179])w.ring('cut Fresnel rings',m.gold,[0,1.68,front-.668],radius,.009,[0,0,0],24);
  const stack:[number,number][]=[[.41,0],[.43,.08],[.34,.13],[.289,.23],[.296,.72],[.395,.78],[.40,.88],[.32,.88],[.32,.79]];
  w.part('flared smokestack',lathe(stack,36),m.iron,[0,2.57,-22.65]);
  w.ring('chimney rim',m.brass,[0,3.424,-22.65],.373,.035,[Math.PI/2,0,0]);
  for(const zz of [-20.91,-18.87,-17.05]){
    w.part('rounded steam dome',lathe([[.42,0],[.47,.055],[.427,.11],[.37,.17],[.36,.39],[.33,.49],[.24,.57],[.06,.63],[.015,.63]],28),
      zz===-18.87?m.brass:m.iron,[0,2.48,zz]);
    w.ring('steam dome union',m.brass,[0,2.65,zz],.369,.027,[Math.PI/2,0,0],26);
    w.drum('dome finial',m.gold,[0,3.139,zz],.065,.085,.087,[0,0,0],12);
  }
  for(const side of [-1,1]){
    w.box('overhanging footplate',m.iron,[side*1.13,.635,-19.19],[.67,.122,9.79], [0,0,0],.037);
    w.box('fine footplate lining',m.steel,[side*1.464,.681,-19.19],[.023,.029,9.73]);
    for(const [dx,dy,mat] of [[.99,.48,m.brass],[1.076,-.20,m.steel]] as const){
      w.rod('longitudinal steam pipe',mat,[side*dx,y+dy,-22.94],[side*dx,y+dy,-15.82],.038);
      w.rod('rolled pipe elbow',mat,[side*dx,y+dy,-22.94],[side*(dx-.11),y+dy-.15,-23.14],.038);
      for(let k=0;k<6;k++){
        const zz=-22.58+k*1.18;
        w.drum('pipe union',m.brass,[side*dx,y+dy,zz],.060,.060,.075,axis,8);
      }
    }
    w.drum('crosshead steam cylinder',m.iron,[side*1.054,.083,-23.05],.355,.355,.97,axis,22);
    for(const zz of [-23.54,-22.56]){
      w.drum('piston cover cast flange',m.steel,[side*1.054,.083,zz],.37,.37,.075,axis,24);
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4;
        w.drum('cylinder nut',m.dark,[side*1.054+.285*Math.cos(a),.083+.285*Math.sin(a),zz-.049],.034,.034,.031,axis,6);
      }
    }
    w.rod('pilot brace',m.iron,[side*.63,1.07,front-.26],[side*1.11,.08,-24.94],.068,8);
    w.rod('front safety rail pillar',m.brass,[side*1.22,.20,-24.70],[side*1.22,.66,-24.70],.036,8);
    const wheelZ=-24.22,wy=-.61;
    w.ring('pilot axle forged tyre',m.steel,[side*1.09,wy,wheelZ],.315,.033,[0,Math.PI/2,0],26);
    w.ring('cast inner web',m.iron,[side*1.09,wy,wheelZ],.272,.037,[0,Math.PI/2,0],22);
    w.drum('pilot bearing',m.brass,[side*1.09,wy,wheelZ],.085,.085,.12,wheelAxis,12);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      w.rod('pilot wheel open spoke',m.steel,[side*1.09,wy,wheelZ],[side*1.09,wy+Math.sin(a)*.262,wheelZ+Math.cos(a)*.262],.024,5);
    }
  }
  w.rod('front safety handrail',m.brass,[-1.22,.66,-24.70],[1.22,.66,-24.70],.034,8);
  w.box('pilot bumper beam',m.iron,[0,.14,-24.77],[2.86,.32,.36],[0,0,0],.055);
  for(let i=-8;i<=8;i++){
    const xx=i*.158,frontZ=-25.52+Math.abs(i)*.028;
    w.rod('splayed cowcatcher blade',m.steel,[xx*.69,.10,-24.74],[xx,-.63,frontZ],.049,6);
    const covered=.19+.21*(.5+.5*Math.cos(i*2.43));
    if(i%3!==1)w.rod('snow caught at windward slat foot',m.snow,[xx,-.59,frontZ-.013],
      [xx*(1-.31*covered),-.59+.70*covered,frontZ+(-24.78-frontZ)*covered],.030,5);
  }
  for(const side of [-1,1]){
    w.rod('pilot bottom shoe',m.steel,[0,-.64,-25.55],[side*1.26,-.64,-25.16],.071);
    w.rod('snow on upper edge of pilot shoe',m.snow,[side*.08,-.594,-25.52],[side*1.05,-.594,-25.20],.035);
  }
  // Suspended bell sits above the smokebox instead of breaking the silhouette of the headlight.
  for(const side of [-1,1])w.rod('bell bracket',m.dark,[side*.23,2.51,-23.13],[side*.17,3.03,-23.13],.041);
  w.rod('bell axle',m.brass,[-.19,3.01,-23.13],[.19,3.01,-23.13],.046);
  w.part('locomotive warning bell',lathe([[.216,0],[.205,.045],[.14,.11],[.12,.26],[.085,.31],[.03,.32]],22),m.gold,[0,2.65,-23.13]);
}
function cab(w:Workshop,m:TrainFinishes){
  const z=-14.85;
  w.box('cab platform',m.dark,[0,.026,z],[2.97,.235,2.41]);
  w.box('firebox wrapper',m.dark,[0,.93,z-.25],[1.81,1.72,1.52],[0,0,0],.15);
  for(const side of [-1,1]){
    w.box('cab lower steel side',m.iron,[side*1.349,.73,z],[.13,1.39,2.20],[0,0,0],.037);
    w.box('cab top frieze',m.iron,[side*1.349,2.49,z],[.14,.26,2.21]);
    w.part('fire reflected inside cab glass',new T.PlaneGeometry(1.99,1.02),m.fire,[side*1.236,1.899,z],[0,side*Math.PI/2,0]);
    for(const off of [-1.06,-.04,1.06]){
      w.box('cab window upright',m.iron,[side*1.361,1.91,z+off],[.13,1.14,.127]);
      w.box('copper jamb',m.copper,[side*1.432,1.92,z+off],[.026,.98,.034]);
    }
    w.box('driver sill',m.brass,[side*1.40,1.424,z],[.14,.064,2.13]);
    for(let i=0;i<3;i++)w.box('cab step',m.steel,[side*(1.30+i*.034),-.12-i*.19,z+.90],[.39,.055,.61]);
    for(let i=0;i<13;i++)w.drum('cab riveting',m.steel,[side*1.419,.292,z-.976+i*.161],.029,.029,.035,[0,0,Math.PI/2],6);
  }
  w.part('arched engineer cab roof',carriageRoof(3.04,2.56,2.89,2.61),m.iron,[0,0,z-1.305]);
  w.part('powder on cab crown',carriageRoof(2.07,2.754,2.897,2.42),m.snow,[0,0,z-1.21]);
  w.box('warm rear bulkhead',m.dark,[0,1.37,z+1.06],[2.64,2.33,.105]);
  for(const x of [-.8,.8])w.box('cab rear glass',m.fire,[x,1.89,z+1.118],[.70,.79,.023]);
}
export async function buildTrain(ctx:SceneBuildContext){
  const m=trainFinishes(ctx.locale),w=new Workshop(),windows=new Workshop(),group=new T.Group();
  boiler(w,m);cab(w,m);buildTender(w,m);buildCoaches(w,windows,m);
  group.name='Pacific night train and Alpine railway';
  const shell=w.build('locomotive, tender and three Pullmans');
  const windowTarget=windows.build('lit coach windows, return to the saloon');
  const coachLight={
    amber:{glass:0xffffff,snow:0xffbf85},champagne:{glass:0xf2fbff,snow:0xffdfa9},
    glacial:{glass:0xcce7ff,snow:0xc6dfe1}
  } satisfies Record<LampTone,{glass:number,snow:number}>;
  const windowLight=new T.Color(coachLight.amber.snow);
  const viaduct=createViaduct(m,windowLight),drivers=buildRunningGear(m);
  const headlightSpill=new T.PointLight(0xffbb77,4.9,3.35,2);
  headlightSpill.position.set(.17,1.87,-24.61);
  group.add(shell,windowTarget,viaduct,drivers.root,headBeam(),headlightSpill);
  const smoke=await createSteam(ctx).catch(error=>{
    disposeGeometryTree(group);
    throw error;
  });
  smoke.mesh.visible=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let distance=0,clock=0,whistleBoost=0;
  return {
    group,windowTarget,setLocale:m.setLocale,
    setLampTone(tone:LampTone){
      m.window.emissive.setHex(coachLight[tone].glass);
      windowLight.setHex(coachLight[tone].snow);
    },
    whistle(){whistleBoost=1;},
    update(dt:number,_time:number,state:RuntimeState){
      whistleBoost=Math.max(0,whistleBoost-dt*.37);
      const rate=reduced.matches?1.12:7.5;
      distance=(distance+dt*rate)%(12*5000);
      viaduct.position.z=distance%12;
      const visible=group.visible;
      smoke.mesh.visible=visible&&!state.wireframe;
      if(!visible)return;
      drivers.update(distance,state.wireframe||reduced.matches?0:dt);
      clock+=dt*(1+whistleBoost*2.05)*(reduced.matches?.43:1);
      if(!state.wireframe)smoke.update(clock);
    },
    dispose(){smoke.mesh.visible=false;headlightSpill.dispose();disposeGeometryTree(group);}
  };
}
