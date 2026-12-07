import * as T from 'three';
import type { SceneBuildContext } from '../../engine/types';
import { seededRandom } from '../../engine/geometry';
import { noiseTile, polarSky } from './aurora-sky';
import { winterLandscape } from './exterior-landscape';
import { clockworkBase, luminousCabin } from './exterior-workshop';
import { frostAtSill } from './frost';

const tau=Math.PI*2;

function handBlownGlobe() {
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.FrontSide,
    vertexShader:`varying vec3 p,n;void main(){
      p=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
      varying vec3 p,n;
      float softbox(vec3 normal,vec3 center,vec3 axis,float width,float height){
        vec3 tangent=normalize(axis-dot(axis,center)*center);
        vec3 bitangent=normalize(cross(center,tangent));
        vec3 d=normal-center;
        float x=dot(d,tangent)/width,y=dot(d,bitangent)/height;
        return (1.-smoothstep(.60,1.34,x*x+y*y))*smoothstep(.87,.99,dot(normal,center));
      }
      void main(){
        vec3 N=normalize(n),V=normalize(cameraPosition-p);
        float mu=max(0.,dot(N,V));
        float edge=pow(1.-mu,3.1),line=exp(-abs(mu-.155)*53.);
        // Studio strips sit high in front of the globe, clear of the Fresnel ring.
        vec3 forward=normalize(cameraPosition-vec3(0.,5.45,0.));
        vec3 horizontal=normalize(cross(vec3(0.,1.,0.),forward));
        vec3 vertical=cross(forward,horizontal);
        vec3 leftStrip=normalize(-.42*horizontal+.61*vertical+.67*forward);
        vec3 rightStrip=normalize(.39*horizontal+.63*vertical+.68*forward);
        float left=softbox(N,leftStrip,.85*horizontal+.49*vertical,.147,.046);
        float right=softbox(N,rightStrip,.86*horizontal-.51*vertical,.115,.036);
        float reflection=left+right;
        float az=atan(N.x,N.z);
        float rim=(.65+.35*sin(az*2.7+1.3))*edge;
        float alpha=.044+.49*rim+.19*line+.86*reflection;
        vec3 glass=mix(vec3(.035,.092,.107),vec3(.65,.85,.95),smoothstep(.015,.7,rim+.4*line));
        glass=mix(glass,vec3(1.7,1.59,1.36),clamp(reflection,0.,1.));
        gl_FragColor=vec4(glass,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const radius=11.5,center=5.45;
  const mesh=new T.Mesh(new T.SphereGeometry(radius,96,48,0,tau,0,Math.acos((-.32-center)/radius)),material);
  mesh.position.y=center;mesh.renderOrder=6;mesh.name='Hand-blown glass cloche';mesh.userData.wireframeMode='sparse';
  const frostProfile:[number,number][]=[-.32,.03,.40,.68].map(y=>{
    const offset=y-center;
    return [Math.sqrt(radius*radius-offset*offset)-.023,offset];
  });
  mesh.add(frostAtSill(frostProfile,96,8,.20,T.FrontSide));
  return mesh;
}

function globeDrafting(){
  const group=new T.Group(),radius=11.5,center=5.45,foot=-.32;
  const ink=new T.LineBasicMaterial({color:'#ab9c7c',transparent:true,opacity:.54,depthWrite:false});
  const steps=96,profile=new T.BufferGeometry();
  const coords=new T.Float32BufferAttribute(new Float32Array((steps+1)*3),3);
  coords.setUsage(T.DynamicDrawUsage);profile.setAttribute('position',coords);
  const contour=new T.Line(profile,ink);
  contour.name='Perspective tangent to the crystal';contour.frustumCulled=false;
  const eye=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),last=new T.Vector3(Infinity,0,0);
  contour.onBeforeRender=(_renderer,_scene,camera)=>{
    camera.getWorldPosition(eye);
    if(last.distanceToSquared(eye)<.000001)return;
    last.copy(eye);eye.y-=center;
    const distance=Math.max(radius+.01,eye.length());eye.normalize();
    right.set(eye.z,0,-eye.x).normalize();up.crossVectors(eye,right);
    const offset=radius*radius/distance,ring=Math.sqrt(radius*radius-offset*offset);
    const low=Math.asin(T.MathUtils.clamp((foot-center-eye.y*offset)/Math.max(.001,ring*up.y),-1,1));
    for(let i=0;i<=steps;i++){
      const a=low+(Math.PI-2*low)*i/steps,x=ring*Math.cos(a),y=ring*Math.sin(a);
      coords.setXYZ(i,eye.x*offset+right.x*x+up.x*y,center+eye.y*offset+up.y*y,eye.z*offset+right.z*x+up.z*y);
    }
    coords.needsUpdate=true;
  };
  group.add(contour);
  const latitude=.32,r=radius*Math.cos(latitude),height=center+radius*Math.sin(latitude);
  const points=Array.from({length:96},(_,i)=>new T.Vector3(r*Math.sin(i*tau/96),height,r*Math.cos(i*tau/96)));
  const parallel=new T.LineLoop(new T.BufferGeometry().setFromPoints(points),ink);
  group.add(parallel);
  const limit=Math.acos((foot-center)/radius);
  for(const a of [.47,2.54]){
    const meridian=Array.from({length:65},(_,i)=>{
      const phi=(i/64*2-1)*limit;
      return new T.Vector3(radius*Math.sin(phi)*Math.cos(a),center+radius*Math.cos(phi),radius*Math.sin(phi)*Math.sin(a));
    });
    group.add(new T.Line(new T.BufferGeometry().setFromPoints(meridian),ink));
  }
  group.name='Glass silhouette and construction circles';group.userData.wireframeMode='edges';group.visible=false;
  return group;
}

function weather(noise:T.Texture) {
  const random=seededRandom(501),geometry=new T.BufferGeometry(),pos:number[]=[],seeds:number[]=[],kinds:number[]=[];
  for(let i=0;i<950;i++){
    const kind=i<64?0:i<780?1:2;
    const a=random()*tau,r=Math.sqrt(random());
    if(kind===0)pos.push(1.95,6.43,-1.48);
    if(kind===1){
      const y=.9+random()*15;
      const radius=Math.sqrt(Math.max(0,10.9*10.9-(y-5.45)**2));
      pos.push(Math.cos(a)*r*radius,y,Math.sin(a)*r*radius);
    }
    if(kind===2)pos.push((random()-.5)*77,random()*27-5,(random()-.5)*77);
    seeds.push(random());kinds.push(kind);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('seed',new T.Float32BufferAttribute(seeds,1));geometry.setAttribute('kind',new T.Float32BufferAttribute(kinds,1));
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:{value:0},grain:{value:noise},height:{value:720}},
    vertexShader:`
      uniform float time,height;attribute float seed,kind;varying float alpha,which,s;
      void main(){
        which=kind;s=seed;vec3 p=position;float diam=.064;
        if(kind<.5){
          float age=fract(seed+time*.155);
          p.y+=4.9*age;p.x+=1.20*age*age+.22*age*sin(age*15.+seed*13.);
          p.z+=.26*age*sin(age*9.+seed*8.);diam=.27+age*.92;
          alpha=.16*(1.-age)*smoothstep(0.,.08,age);
        }else if(kind<1.5){
          p.y+=.29*sin(time*.36+seed*51.);p.x+=.18*cos(time*.30+seed*41.);
          diam=.023+.052*seed;alpha=(.36+.57*seed)*(.79+.19*sin(time+seed*90.));
        }else{
          p.y=mod(p.y-time*(.29+.19*seed)+6.,27.)-6.;p.x+=sin(time*.20+seed*16.)*.74;
          diam=.038+.092*seed;alpha=.19+.15*seed;
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(height*projectionMatrix[1][1]*diam/max(-mv.z,1.)*.5,.8,55.);
      }
    `,fragmentShader:`
      uniform sampler2D grain;uniform float time;varying float alpha,which,s;
      void main(){
        vec2 uv=gl_PointCoord-.5;float rr=dot(uv,uv)*4.;
        if(rr>1.)discard;
        float a=alpha;vec3 color;
        if(which<.5){
          float curl=texture2D(grain,uv*.027+vec2(s,.0008*time)).g;
          a*=(1.-smoothstep(.03,1.,rr))*smoothstep(.09,.82,curl);
          color=mix(vec3(.31,.37,.41),vec3(.68,.57,.43),.68*(1.-rr));
        }else{
          a*=1.-smoothstep(.04,1.,rr);
          color=which<1.5?mix(vec3(.66,.77,.78),vec3(1.5,.91,.30),s):vec3(.71,.82,.86);
        }
        gl_FragColor=vec4(color,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const mesh=new T.Points(geometry,mat);mesh.name='Chimney smoke, gold motes and distant drifting snow';
  mesh.userData.wireframeMode='skip';mesh.frustumCulled=false;mesh.renderOrder=3;
  return {mesh,update(t:number,h:number){mat.uniforms.time.value=t;mat.uniforms.height.value=h;}};
}

/** The conservatory has its own close-range interior. The exterior LOD uses the same
 * footprint, window rhythm and warm practicals, and stays grouped with the snow globe. */
export function buildExterior(ctx:SceneBuildContext) {
  const group=new T.Group(),hero=new T.Group();
  group.name='Polar night';hero.name='Snowglobe exterior';
  const noise=noiseTile(),sky=polarSky(noise),terrain=winterLandscape(noise);
  const base=clockworkBase(noise),globe=handBlownGlobe(),snow=weather(noise),drawing=globeDrafting();
  const lodge=luminousCabin(noise,terrain.lakeLampTint);lodge.position.z=-.91;
  hero.add(base.root,globe,lodge,snow.mesh,drawing);
  group.add(sky.sky,terrain.group,hero);
  hero.visible=false;terrain.setExterior(false);
  base.setPlate(ctx.locale,false);
  const drag=2.7;
  let shown=false,keyVelocity=0,recoilAge=Infinity;
  return {
    group,globe,key:base.key,setPlate:base.setPlate,lampTint:terrain.lakeLampTint,setMeteorShower:sky.setMeteorShower,
    windKey(){keyVelocity=Math.min(Math.max(0,keyVelocity)+10,18);ctx.audio.play('tick');},
    recoilKey(){keyVelocity=Math.max(-25,Math.min(0,keyVelocity)-tau*drag);recoilAge=0;},
    update(dt:number,time:number,exterior:boolean,wireframe=false) {
      if(shown!==exterior){
        shown=exterior;hero.visible=exterior;terrain.setExterior(exterior);
      }
      drawing.visible=exterior&&wireframe;
      if(!wireframe)sky.update(dt,time,exterior);
      // Advance the arbor during the roof flight too. Exponential integration
      // gives one backwards revolution from rest at any display refresh rate.
      if(Math.abs(keyVelocity)>.001){
        const decay=Math.exp(-drag*dt);
        base.key.rotation.x+=keyVelocity*(1-decay)/drag;
        keyVelocity*=decay;
      }
      if(recoilAge<2){
        recoilAge+=dt;
        base.key.rotation.z=recoilAge<2?.023*Math.exp(-2.8*recoilAge)*Math.sin(13*recoilAge):0;
      }
      if(exterior){
        snow.update(time,ctx.renderer.domElement.height);
      }
    },
    dispose(){sky.dispose();terrain.dispose();noise.dispose();}
  };
}
