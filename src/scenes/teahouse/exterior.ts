import * as T from 'three';
import { disposeGeometryTree, seededRandom } from '../../engine/geometry';
import type { LampTone, RuntimeState, SceneBuildContext } from '../../engine/types';
import { buildClouds, buildSky, fieldTexture } from './exterior-atmosphere';
import { alpinePines, crag, mountains, poolStoneMaterial, poolStones } from './exterior-land';
import { buildDeckAndLamp, buildPavilion } from './exterior-pavilion';

function bath(group:T.Group,field:T.Texture){
  const time={value:0},surface=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{field:{value:field},time},
    vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:`uniform sampler2D field;uniform float time;varying vec3 wp;
      float wave(vec2 p){
        return .025*sin(10.3*p.y+2.7*p.x+sin(p.x*3.1+time*.69)+time*1.4)
          +.015*sin(16.6*p.y-3.*p.x+2.6*sin(.73*p.x+.3*time)-time)
          +.018*sin(3.4*p.y+2.7*p.x+time*.72);
      }
      float streak(vec3 r,vec3 lamp,float spread){
        vec3 l=normalize(lamp-wp);return exp(-pow((r.x-l.x)*spread,2.))*exp(-abs(r.y-l.y)*7.)*step(0.,r.z*l.z);
      }
      void main(){
        vec2 p=wp.xz;float w=wave(p);float dx=(wave(p+vec2(.014,0.))-w)*3.6,dz=(wave(p+vec2(0.,.014))-w)*4.5;
        vec3 n=normalize(vec3(-dx*3.1,1.,-dz*3.2)),v=normalize(cameraPosition-wp),r=reflect(-v,n);
        float f=pow(1.-max(dot(v,n),0.),2.4);
        float hills=texture2D(field,r.xz*1.32+.18).r;
        float band=smoothstep(.035,.14,abs(r.y)-hills*.18);
        vec3 col=mix(vec3(.032,.075,.083),mix(vec3(.043,.064,.080),vec3(.102,.156,.194),band),f);
        float rip=texture2D(field,p*.11).g;
        col+=vec3(.022,.037,.036)*rip;
        col+=vec3(.36,.118,.028)*(streak(r,vec3(-3.5,.58,-9.37),12.)+streak(r,vec3(-1.82,3.4,-5.4),10.)+streak(r,vec3(2.1,3.5,-5.4),10.));
        col+=vec3(.31,.38,.43)*pow(max(0.,dot(r,normalize(vec3(.13,.17,-1.)))),120.)*f;
        gl_FragColor=vec4(col*vec3(1.18,1.22,1.35),1.);
      }`
  });
  const disk=new T.CircleGeometry(1,72).rotateX(-Math.PI/2);
  const water=new T.Mesh(disk,surface);water.position.set(0,-.45,-9.36);water.scale.set(5.5,1,3.77);
  water.name='天然温泉涟漪和月光灯影';group.add(water);

  const pos:number[]=[],uv:number[]=[],seed:number[]=[],idx:number[]=[],rng=seededRandom(1261);
  for(let i=0;i<17;i++){
    const a=rng()*6.283,r=Math.sqrt(rng()),x=Math.cos(a)*3.5*r,z=-9.5+Math.sin(a)*2.28*r,phase=rng();
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(x,-.43,z);uv.push(u,v);seed.push(phase);
    }
    const k=i*4;idx.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('seed',new T.Float32BufferAttribute(seed,1));
  const vapor=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time,field:{value:field}},side:T.DoubleSide,
    vertexShader:`uniform float time;attribute float seed;varying vec2 st;varying float phase;
      void main(){st=uv;phase=seed;vec4 p=modelViewMatrix*vec4(position,1.);
        float y=uv.y;float age=fract(seed+time*.075);
        p.xy+=vec2((uv.x-.5)*(1.35+1.15*y)+y*(.24+sin(4.*y+seed*31.+time*.65)*.19),uv.y*(1.43+1.66*seed)+.07*sin(age*6.283));
        gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform float time;uniform sampler2D field;varying vec2 st;varying float phase;
      void main(){
        vec2 p=vec2(st.x,st.y*.86-time*.072);
        vec2 drift=texture2D(field,p*.53+phase).rg-.5;
        float n=texture2D(field,p*.84+drift*.35+phase).r;
        float edge=(1.-smoothstep(.05,.51,abs(st.x-.5)))*(1.-smoothstep(.15,1.,st.y))*smoothstep(.0,.13,st.y);
        gl_FragColor=vec4(.56,.62,.62,edge*smoothstep(.29,.70,n)*.205);
      }`
  });
  const mist=new T.Mesh(geo,vapor);mist.frustumCulled=false;mist.name='露天温泉汤雾';mist.userData.wireframeMode='skip';mist.renderOrder=2;group.add(mist);
  return time;
}
function lanternValley(group:T.Group,field:T.Texture){
  const rng=seededRandom(314179),count=103,axis=new T.Object3D();
  const paper=new T.LatheGeometry([[.23,-.53],[.32,-.48],[.49,.25],[.47,.47],[.34,.57],[.035,.58]].map(([r,y])=>new T.Vector2(r,y)),8);
  const fly=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{field:{value:field},warm:{value:1},newYear:{value:1}},
    vertexShader:`attribute vec3 lanternTint;varying vec3 tint;varying vec2 st;varying vec3 n;
      void main(){tint=lanternTint;st=uv;n=normal;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D field;uniform float warm,newYear;varying vec3 tint;varying vec2 st;varying vec3 n;
      void main(){
        float seam=1.-smoothstep(.015,.045,abs(fract(st.x*8.)-.5));float folds=.87+.045*cos(st.x*50.265)-seam*.11;
        float heat=(.54+.66*exp(-pow((st.y-.24)*3.6,2.)))*(.88+.18*n.x);
        float grain=texture2D(field,st*vec2(1.,1.65)).g;
        float darkLip=1.-.62*(1.-smoothstep(.018,.044,st.y));
        vec3 c=tint*folds*heat*(.75+grain*.46)*darkLip*newYear; c+=vec3(.54,.24,.068)*exp(-pow((st.y-.18)*10.,2.));
        c.b*=1.+(1.-warm)*.76;c.g*=1.+(1.-warm)*.17;
        gl_FragColor=vec4(c,1.);
      }`
  });
  const paperLights=new T.InstancedMesh(paper,fly,count);
  const glow=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`varying vec2 st;void main(){st=uv;vec4 mv=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      mv.xy+=position.xy*length(instanceMatrix[0].xyz)*2.5;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec2 st;void main(){float r=length(st-.5)*2.;float a=.18*exp(-r*r*7.)*(1.-smoothstep(.35,1.,r));gl_FragColor=vec4(1.,.41,.09,a);}`
  }),count);
  glow.instanceMatrix=paperLights.instanceMatrix;glow.userData.wireframeMode='skip';glow.renderOrder=3;
  const core=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:new T.Color().setRGB(3.4,1.25,.33)}),count);
  core.userData.wireframeMode='skip';paperLights.userData.wireframeMode='edges';
  const c:number[]=[],bases:Array<{x:number;y:number;z:number;s:number;phase:number}>=[];
  const forward=new T.Vector3(-.512,-.236,.826).normalize(),right=new T.Vector3(-.85,0,-.527).normalize(),up=right.clone().cross(forward).normalize();
  // Compose a few nearby paper shells against the more numerous lights crossing the far valley.
  const foreground=[[-.63,.34,15,1.13],[-.40,.21,20,1.0],[-.11,.41,24,.94],[.77,.36,29,.88],[-.78,-.04,37,.78]];
  for(let i=0;i<count;i++){
    let x,y,z,s;
    if(i<foreground.length){
      const [h,v,dist,size]=foreground[i],p=new T.Vector3(19,8,-34).addScaledVector(forward,dist)
        .addScaledVector(right,h*dist).addScaledVector(up,v*dist);({x,y,z}=p);s=size;
    }else if(i<44){
      const dist=24+rng()*70,h=(rng()-.5)*2.2,v=-.11+rng()*.88;
      const p=new T.Vector3(19,8,-34).addScaledVector(forward,dist).addScaledVector(right,h*dist).addScaledVector(up,v*dist);
      ({x,y,z}=p);s=.40+rng()*.51;
      if(Math.abs(x)<9&&Math.abs(z)<13)y+=16;
    }else{
      const a=rng()*6.283,d=23+Math.pow(rng(),.71)*75;
      x=Math.cos(a)*d;z=Math.sin(a)*d;y=-8+Math.pow(rng(),1.55)*42;
      s=.41+rng()*.57;
    }
    const shade=i===0?[1.18,.264,.031]:i%4===1?[1.05,.108,.025]:i%5===2?[1.17,.28,.055]:[1.16,.402,.090];
    c.push(...shade);bases.push({x,y,z,s,phase:rng()*6.283});
  }
  paper.setAttribute('lanternTint',new T.InstancedBufferAttribute(new Float32Array(c),3));
  paperLights.instanceMatrix.setUsage(T.DynamicDrawUsage);core.instanceMatrix.setUsage(T.DynamicDrawUsage);
  paperLights.name='升空孔明灯纸和竹口';core.name='孔明灯火芯';group.add(paperLights,core,glow);
  let rise=0;
  function update(dt:number,elapsed:number,gravity:boolean){
    rise+=(gravity?.42:.105)*dt;
    for(let i=0;i<count;i++){
      const b=bases[i],p=b.phase,l=elapsed*.23+p,start=.11+.77*p/6.283;
      const progress=(start+rise*.028)%1,scale=b.s*Math.min(1,progress/.09,(1-progress)/.09);
      axis.position.set(b.x+.27*Math.sin(l),b.y+(progress-start)*9+.13*Math.sin(l*.61),b.z+.22*Math.cos(l));
      axis.rotation.set(.055*Math.cos(l),p+elapsed*.035,.095*Math.sin(l*1.2));axis.scale.set(scale,scale*1.11,scale);
      axis.updateMatrix();paperLights.setMatrixAt(i,axis.matrix);
      axis.position.y-=.48*scale;axis.scale.set(.15*scale,.27*scale,.15*scale);axis.updateMatrix();core.setMatrixAt(i,axis.matrix);
    }
    paperLights.instanceMatrix.needsUpdate=core.instanceMatrix.needsUpdate=true;
  }
  update(0,0,false);paperLights.frustumCulled=core.frustumCulled=glow.frustumCulled=false;
  return {update,uniforms:fly.uniforms};
}
function distantTrail(group:T.Group){
  const path:number[]=[],rng=seededRandom(9942);
  for(let i=0;i<220;i++){
    const t=i/219,z=14+t*54,x=24+6.8*Math.sin(t*7.1)+3.1*Math.sin(t*16.4);
    path.push(x+rng()*.25,-11.8+1.25*Math.sin(t*4.9),z);
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(path,3));
  const trail=new T.Points(geometry,new T.PointsMaterial({color:'#e2af71',size:.118,transparent:true,opacity:.66}));
  trail.name='云隙中的山路灯火';trail.userData.wireframeMode='skip';group.add(trail);
}

export function createExterior(_ctx:SceneBuildContext){
  const group=new T.Group(),detail=new T.Group();
  group.name='雪岭温泉与孔明灯';detail.name='出门后的完整山巅建筑和峭壁';detail.userData.exteriorDetail=true;group.add(detail);
  const field=fieldTexture();
  buildSky(group,field);mountains(group,field);buildDeckAndLamp(group);poolStones(group,poolStoneMaterial(field));
  alpinePines(group,[[-5.94,-1.09,-10.85]],true);
  const water=bath(group,field),cloudTime=buildClouds(detail,field);
  crag(detail,field);alpinePines(detail,[[6.9,-1.3,-5.2],[-7.5,-4,-8.5],[8.5,-6.3,-7.7],[-6.9,-8.1,4.5],[8.8,-11,-10.2]],false);
  const windows=buildPavilion(detail,field),lights=lanternValley(detail,field);distantTrail(detail);
  return {group,update(dt:number,elapsed:number,state:RuntimeState){
    water.value=cloudTime.t.value=elapsed;
    if(detail.visible)lights.update(dt,elapsed,state.gravity);
  },setLampTone(tone:LampTone){
    lights.uniforms.warm.value=tone==='glacial'?.69:tone==='champagne'?.86:1.;
    windows.set(tone==='glacial'?'#ede5c5':tone==='champagne'?'#ffdeab':'#ffd094');
  },setNewYearMode(enabled:boolean){lights.uniforms.newYear.value=enabled?1.12:1;},dispose(){
    group.removeFromParent();disposeGeometryTree(group);
    group.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();});field.dispose();cloudTime.volume.dispose();
  }};
}
