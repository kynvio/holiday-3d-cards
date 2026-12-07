import * as T from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { Workshop, extrude,lathe,seededRandom,type XYZ } from '../../engine/geometry';
import type { SceneBuildContext, InteractableHit } from '../../engine/types';
import type { CabinMaterials } from './cabin-materials';
import { foliage,lantern,softBox,sweep } from './cabin-craft';

function fieldstone(w:number,h:number,d:number,random:()=>number){
  // Cleave chunks along three unequal axes. Retain the broad quarry faces
  // while softening the normal slightly where two worn corners meet.
  const points:T.Vector3[]=[];
  const rough=()=>random()-.5;
  for(const side of [-1,1]){
    const outline=[[-.50,-.29],[-.32,-.51],[.29,-.49],[.51,-.28],[.47,.26],[.23,.52],[-.35,.46],[-.52,.21]];
    const tilt=rough()*.23;
    for(const [x,y] of outline){
      points.push(new T.Vector3((x+rough()*.13)*w,(y+x*tilt+rough()*.18)*h,(side*(.35+.12*random())+rough()*.09)*d));
    }
  }
  points.push(new T.Vector3(rough()*w*.4,rough()*h*.55,(.49+.12*random())*d));
  const g=new ConvexGeometry(points),pos=g.attributes.position,norm=g.attributes.normal;
  const n=new T.Vector3(),round=new T.Vector3(),uv:number[]=[];
  const ox=random()*2.7,oy=random()*3.1;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    n.fromBufferAttribute(norm,i);
    if(Math.abs(n.y)>.67)uv.push(ox+1.5*x,oy+1.5*z);
    else if(Math.abs(n.x)>.72)uv.push(ox+1.5*z,oy+1.5*y);
    else uv.push(ox+1.5*x,oy+1.5*y);
    round.set(x/(w*w),y/(h*h),z/(d*d)).normalize();n.lerp(round,.24).normalize();
    norm.setXYZ(i,n.x,n.y,n.z);
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g;
}
function fireMaterial(){
  return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{time:{value:0},stoked:{value:0}},
    vertexShader:`varying vec2 vUv;varying float layer;
      void main(){vUv=uv;layer=(modelMatrix*vec4(0.,0.,0.,1.)).x*17.;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;varying float layer;uniform float time;uniform float stoked;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.13,311.7)))*43758.54);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      float turbulence(vec2 p){
        return .54*noise(p)+.29*noise(p*2.07+17.3)+.17*noise(p*4.31-9.8);
      }
      void main(){
        float t=time*1.32+layer;
        float y=vUv.y/(.83+.17*stoked);
        float x=(vUv.x-.5)*2.;
        vec2 flow=vec2(x*2.8,y*4.8-t*2.2);
        float roll=turbulence(flow*.71+vec2(.0,t*.34));
        float bend=(roll-.52)*(.15+.76*y);
        float u=x+bend;
        // Broad roots feed a turbulent sheet that shears into short forked tongues.
        vec3 jets=(vec3(u)+vec3(.40,-.13,-.54))*vec3(3.0,3.9,4.4);
        float fuel=dot(vec3(.83,.76,.72),exp(-jets*jets));
        float tongues=turbulence(vec2(u*6.4+1.7*roll,y*1.35-t*1.58));
        float licks=turbulence(vec2(u*12.+2.3*roll,y*2.2-t*2.08));
        float jetAxis=u-.07-.11*roll-.05*sin(9.*y-t);
        float splitAxis=u+.47+.06*cos(t*1.3+y*7.);
        float tallJet=exp(-jetAxis*jetAxis*70.)*(.26+.16*roll);
        float shortJet=exp(-splitAxis*splitAxis*64.)*(.11+.09*licks);
        float edge=(.042+.62*tongues+.32*licks)*fuel+tallJet+shortJet-y;
        float density=smoothstep(-.032,.14,edge);
        float core=clamp(edge*.95+.17*licks,0.,1.);
        float a=density*smoothstep(.0,.07,vUv.y)*(.78+.22*licks);
        if(a<.012)discard;
        vec3 red=vec3(.80,.055,.0015),orange=vec3(2.12,.357,.008),straw=vec3(3.25,1.20,.10);
        vec3 col=mix(red,orange,smoothstep(.018,.32,core));
        col=mix(col,straw,smoothstep(.25,.69,core));
        gl_FragColor=vec4(col,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
}
function stockings(s:Workshop,m:CabinMaterials){
  const mats=[m.knit,m.snow,m.tartan];
  const outline=new T.Shape();
  outline.moveTo(-.092,0);outline.lineTo(.10,0);outline.lineTo(.071,-.25);
  outline.quadraticCurveTo(.09,-.31,.15,-.34);outline.quadraticCurveTo(.215,-.39,.135,-.43);
  outline.quadraticCurveTo(.055,-.455,-.025,-.414);outline.quadraticCurveTo(-.115,-.37,-.12,-.311);outline.lineTo(-.092,0);
  for(let i=0;i<3;i++){
    const x=-.52+i*.49,y=1.48+(i===1?.035:0),z=.527,rot:XYZ=[0,0,.09-i*.07];
    const g=extrude(outline,.05,.015),pos=g.attributes.position,uv=g.attributes.uv;
    for(let j=0;j<pos.count;j++)uv.setXY(j,(pos.getX(j)+.13)/.31,1+pos.getY(j)/.46);
    s.part('embroidered hanging stocking',g,mats[i],[x,y,z],rot);
    s.box('folded wool cuff',m.plain,[x,y-.014,z+.026],[.228,.102,.078],rot,.021);
    for(let j=0;j<10;j++)s.rod('ribbed stocking cuff',m.knit,[x-.088+j*.020,y-.055,z+.069],[x-.091+j*.020,y+.025,z+.069],.005,4);
    s.ring('stocking loop',m.brass,[x-.075,y+.066,z+.02],.039,.01,[0,0,0],10);
  }
}

export function makeHearth(ctx:SceneBuildContext,m:CabinMaterials){
  const s=new Workshop(),random=seededRandom(741);
  const course=(x:number,y:number,width:number,height:number,count:number,z:number,depth:number)=>{
    let left=x-width*.5;
    const sizes=Array.from({length:count},()=>.57+random()*.88);
    const total=sizes.reduce((a,b)=>a+b);
    sizes.forEach(v=>{
      const w=v/total*width;s.part('split granite block',fieldstone(w*1.026,height*(.97+.09*random()),depth*(.79+.36*random()),random),m.stone,[left+w*.5,y+(random()-.5)*height*.11,z+depth*(random()-.5)*.14],[(random()-.5)*.13,(random()-.5)*.13,(random()-.5)*.145]);
      left+=w;
    });
  };
  s.box('refractory cavity',m.char,[0,.66,-.115],[1.81,1.30,.20]);
  for(let row=0;row<7;row++){
    for(let j=-2;j<=2;j++){
      const x=j*.27+(row%2)*.115;
      if(Math.abs(x)>.63)continue;
      s.box('soot-veiled firebrick',m.soot,[x,.22+row*.135,.008],[.263,.129,.033],[0,0,0],.002);
    }
  }
  for(let j=0;j<4;j++){
    for(const side of [-1,1])course(side*.76,.294+j*.226,.45,.239,j%2+1,.18,.45);
  }
  for(let i=0;i<9;i++){
    const a=(i+.5)/9*Math.PI,r=.64;
    s.part('keystone in the fireplace arch',fieldstone(.28,.32,.50,random),m.stone,[Math.cos(a)*r,.64+.65*Math.sin(a),.18],[0,0,a-Math.PI/2]);
  }
  let bed=1.418;
  for(let j=0;j<12;j++){
    const h=.14+.095*random(), w=1.92-Math.min(.67,j*.063);
    s.box('deep mortar bed',m.bark,[0,bed+h*.5,-.086],[w-.064,h+.005,.165]);
    course(0,bed+h*.5,w,h*1.07,3+j%3,.057,.43);
    bed+=h;
  }
  for(const side of [-1,1])course(side*.82,1.17,.41,.44,1,.11,.5);
  course(0,.085,2.11,.16,5,.28,.96);
  s.box('adzed black walnut mantel',m.wood,[0,1.54,.21],[2.17,.145,.69],[0,0,0],.035);
  s.box('mantel beaded lip',m.bark,[0,1.515,.549],[2.2,.043,.038]);
  for(const x of [-.77,.77]){
    s.box('mantel bracket',m.wood,[x,1.39,.31],[.14,.26,.27],[0,0,0],.025);
    s.rod('blackened grate legs',m.iron,[x*.63,.145,.56],[x*.63,.41,.48],.030,6);
    s.oval('black iron finials',m.iron,[x*.63,.43,.48],[.045,.055,.045],[0,0,0],8);
  }
  for(let i=0;i<7;i++){
    const x=-.43+i*.14;
    s.rod('sloping grate',m.iron,[x,.22,.05],[x,.30,.49],.018,6);
  }
  s.rod('front fire rail',m.iron,[-.5,.31,.49],[.5,.31,.49],.028,8);
  for(let i=0;i<7;i++){
    const x=-.29+(i%3)*.25,y=.276+Math.floor(i/3)*.065;
    s.rod('charred split birch',m.char,[x-.17,y,.08+(i%2)*.26],[x+.18,y+.027,.42-(i%2)*.18],.067,7);
    s.rod('incandescent fissure',m.embers,[x-.15,y-.014,.142+(i%2)*.25],[x+.12,y+.01,.45-(i%2)*.16],.009,4);
  }
  for(let i=0;i<49;i++){
    const x=(random()-.5)*.86,z=.08+random()*.38,h=.011+random()*.027;
    s.part('ember clinker',new T.IcosahedronGeometry(1,0),i%4===0?m.embers:i%3===0?m.soot:m.char,
      [x,.218+random()*.03,z],[random(),random(),random()],[h*1.9,h,h*1.3]);
  }
  // Coopered log scuttle holds fresh birch rounds with pale sapwood exposed.
  s.part('copper birch scuttle',lathe([[0,0],[.17,0],[.18,.028],[.21,.33],[.225,.345],[.212,.36],[.201,.33]],16),m.brass,[-1.02,.0,.55]);
  for(let i=0;i<7;i++){
    const a=i*2.39,x=-1.02+Math.cos(a)*.096,z=.55+Math.sin(a)*.102;
    const from:XYZ=[x,.22,z],to:XYZ=[x+Math.cos(a)*.101,.45+random()*.2,z+Math.sin(a)*.09];
    const r=.034+random()*.015;
    s.rod('lenticeled birch bark',m.birch,from,to,r,13);
    const axis=new T.Vector3(to[0]-from[0],to[1]-from[1],to[2]-from[2]).normalize();
    const end:XYZ=[to[0]+axis.x*.002,to[1]+axis.y*.002,to[2]+axis.z*.002];
    s.rod('sawn birch face',m.sapwood,to,end,r*.90,13);
  }
  stockings(s,m);
  foliage(s,m,t=>[-1.03+2.06*t,1.60+.033*Math.cos(t*15),.43],37,.14);
  lantern(s,m,[-.63,1.61,.24],.32);
  for(let i=0;i<3;i++){
    const x=.16+i*.18,h=.19+.05*i;
    s.part('candlestick',lathe([[.075,0],[.08,.02],[.036,.045],[.026,.11],[.049,.15]],10),m.brass,[x,1.61,.25]);
    s.drum('taper',m.cream,[x,1.76+h*.5,.25],.021,.028,h,[0,0,0],8);
    s.oval('candle glow',m.light,[x,1.77+h,.25],[.014,.033,.014],[0,0,.2],7);
  }
  const group=s.build('granite fireplace and winter mantel');
  group.position.set(-3.44,0,-.98);group.rotation.y=.96;
  let boost=0;
  const mat=fireMaterial(),flames=new T.Group();
  for(let i=0;i<2;i++){
    const f=new T.Mesh(new T.PlaneGeometry(i?1.07:1.17,i?.96:1.11),mat);
    f.position.set(i?.026:-.026,(i?.48:.555)+.224,.160+i*.16);f.rotation.y=i?.10:-.13;flames.add(f);
  }
  flames.userData.wireframeMode='skip';group.add(flames);
  const fireLight=new T.PointLight(0xff8a2b,8.6,6.8,2);
  fireLight.position.set(.19,.58,1.04);group.add(fireLight);
  const seeds=Array.from({length:27},()=>random());
  // House dust rises in the slow convection in front of the grate. It shares
  // the ember draw call but catches far less light and fades out as it rises.
  const dust=Array.from({length:18},()=>({
    x:(random()-.5)*1.03,z:.60+random()*.56,phase:random(),
    rate:.067+random()*.069,gain:.16+random()*.18,
  }));
  const count=seeds.length+dust.length,geo=new T.BufferGeometry();
  const attrs=new T.Float32BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const colors=new T.Float32BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  for(let i=0;i<seeds.length;i++)colors.setXYZW(i,1,1,1,1);
  for(let i=seeds.length;i<count;i++)colors.setXYZW(i,.49,.73,1,0);
  geo.setAttribute('position',attrs);geo.setAttribute('color',colors);
  const sparks=new T.Points(geo,new T.PointsMaterial({color:new T.Color(3,1.1,.14),size:.011,vertexColors:true,depthWrite:false,transparent:true,opacity:.92}));
  sparks.frustumCulled=false;sparks.raycast=()=>{};sparks.userData.wireframeMode='skip';group.add(sparks);
  group.updateMatrixWorld(true);
  const source=new T.Vector3(.025,.75,.51);group.localToWorld(source);
  let logsAdded=0;
  const hit:InteractableHit={id:'hearth',object:group,labelKey:'hit.fireplace',onInteract(){
    if(++logsAdded===3)ctx.unlockStamp('stamp.snowglobe');
    boost=1.5;ctx.audio.play('fire');ctx.sparkFX.flash(source,0xff912c,7);
  }};
  return {group,hit,light:fireLight,update(dt:number,t:number){
    boost=Math.max(0,boost-dt);mat.uniforms.time.value=t;mat.uniforms.stoked.value=boost/1.5;
    fireLight.intensity=8.9+boost*2.8+.49*Math.sin(t*5.7)+.27*Math.sin(t*12.9);
    for(let i=0;i<seeds.length;i++){
      const seed=seeds[i],f=(t*(.38+seed*.53)+seed*17)%1;
      const h=(.36+seed*.55+boost*.21)*f;
      attrs.setXYZ(i,(seed-.5)*.86+.084*Math.sin(f*7+seed*31)*f,.31+h,.22+.11*f);
    }
    for(let i=0;i<dust.length;i++){
      const grain=dust[i],f=(t*grain.rate+grain.phase)%1,angle=2*Math.PI*(f+grain.phase);
      const j=seeds.length+i;
      attrs.setXYZ(j,grain.x+Math.sin(angle)*.085,.39+f*1.17,grain.z+Math.cos(angle)*.047+.092*f);
      colors.setW(j,grain.gain*Math.sin(Math.PI*f)**2);
    }
    attrs.needsUpdate=true;colors.needsUpdate=true;
  }};
}

export function makeChair(ctx:SceneBuildContext,m:CabinMaterials){
  const s=new Workshop();
  for(const x of [-.35,.35])for(const z of [-.32,.31]){
    s.part('turned chair foot',lathe([[.042,0],[.065,.024],[.05,.063],[.070,.104],[.047,.141],[.065,.21]],10),m.wood,[x,0,z]);
    s.drum('ferrule',m.brass,[x,.027,z],.055,.052,.018,[0,0,0],10);
  }
  s.part('deep upholstered seat frame',softBox(1.02,.32,.89),m.plain,[0,.33,0]);
  s.part('plump sprung seat',softBox(.79,.245,.76),m.plain,[0,.52,.073]);
  s.part('rolled upholstered back',softBox(1.00,.88,.28),m.plain,[0,.79,-.29],[-.135,0,0]);
  for(const x of [-.447,.447]){
    s.part('scrolled chair arm',softBox(.219,.30,.84),m.plain,[x,.584,-.004]);
    s.part('welt around arm',sweep([[x,.68,-.36],[x,.74,-.19],[x,.74,.20],[x,.70,.387],[x,.60,.418]],.009),m.knit,[0,0,0]);
  }
  const group=s.build('cream reading chair');group.position.set(-2.08,0,-1.69);group.rotation.y=.48;
  const pillow=new T.Mesh(softBox(.55,.51,.22,40,30),m.snow);
  pillow.position.set(.058,.811,-.095);pillow.rotation.set(-.23,.08,-.15);group.add(pillow);
  const width=.39,verts:number[]=[],uv:number[]=[],indices:number[]=[];
  const drape=new T.CatmullRomCurve3([
    new T.Vector3(-.28,.874,-.23),new T.Vector3(-.37,.784,-.09),new T.Vector3(-.397,.777,.17),
    new T.Vector3(-.38,.766,.32),new T.Vector3(-.36,.72,.406),new T.Vector3(-.335,.59,.458),
    new T.Vector3(-.32,.40,.489),new T.Vector3(-.31,.245,.515)
  ]);
  const sections=26,across=14,point=new T.Vector3();
  for(let row=0;row<=sections;row++){
    const v=row/sections;drape.getPointAt(v,point);
    for(let col=0;col<=across;col++){
      const u=col/across,side=(u-.5)*width,wave=Math.cos(u*20.1+Math.sin(v*5)*1.05);
      const top=Math.max(0,1-v*1.55),sag=Math.abs(side)**1.4*.95*top;
      verts.push(point.x+side,point.y+.013*wave-sag,point.z+.017*wave*(.5+v*.6));
      uv.push(u,v*1.72);
      if(col<across&&row<sections){const i=row*(across+1)+col;indices.push(i,i+across+1,i+1,i+1,i+across+1,i+across+2);}
    }
  }
  const cloth=new T.BufferGeometry();cloth.setAttribute('position',new T.Float32BufferAttribute(verts,3));cloth.setAttribute('uv',new T.Float32BufferAttribute(uv,2));cloth.setIndex(indices);cloth.computeVertexNormals();
  m.tartan.side=T.DoubleSide;
  const blanket=new T.Mesh(cloth,m.tartan);group.add(blanket);
  const tassels=new Workshop();
  for(let i=0;i<16;i++){
    const u=i/15,x=-.31+(u-.5)*width,wave=Math.cos(u*20.1+Math.sin(5)*1.05);
    tassels.rod('knotted wool fringe',m.plain,[x,.245+.013*wave,.515+.019*wave],[x+.007*Math.sin(i*3),.177+.013*wave,.526+.022*wave],.004,4);
  }
  group.add(tassels.build('throw fringe'));
  const motions=[pillow,blanket].map(mesh=>({mesh,rest:new Float32Array(mesh.geometry.attributes.position.array),strength:0,velocity:0,contact:new T.Vector3(),dir:new T.Vector3()}));
  const hits=motions.map((p,i):InteractableHit=>({id:i?'woven-throw':'seat-cushion',labelKey:'hit.cushion',object:p.mesh,onInteract(world){
    p.mesh.worldToLocal(p.contact.copy(world));p.velocity=1.2;
    if(i)p.dir.set(.15,-.65,-.4);else p.dir.set(0,-.08,-1);
    ctx.audio.play('tick');
  }}));
  return {group,hits,update(dt:number){
    for(const p of motions){
      if(!p.velocity&&!p.strength)continue;
      p.velocity+=(-97*p.strength-13*p.velocity)*dt;p.strength+=p.velocity*dt;
      if(Math.abs(p.strength)+Math.abs(p.velocity)<.0005){p.strength=0;p.velocity=0;}
      const a=p.mesh.geometry.attributes.position;
      for(let i=0;i<a.count;i++){
        const x=p.rest[3*i],y=p.rest[3*i+1],z=p.rest[3*i+2];
        const f=p.strength*Math.exp(-66*((x-p.contact.x)**2+(y-p.contact.y)**2+(z-p.contact.z)**2));
        a.setXYZ(i,x+f*p.dir.x,y+f*p.dir.y,z+f*p.dir.z);
      }
      a.needsUpdate=true;p.mesh.geometry.computeVertexNormals();
    }
  }};
}
