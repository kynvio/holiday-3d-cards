import * as T from 'three';
import { seededRandom } from '../../engine/geometry';
import type { V } from './furnishings-craft';
import { barOrigin, mugs } from './furnishings-decor';

const noise=`
float hash(vec2 p){ return fract(sin(dot(p,vec2(32.76,16.13)))*4251.79); }
float grain(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
`;
const vertex=`
varying vec2 st;
void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const out=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function heatEffects(base:V){
  const root=new T.Group();root.name='Live charcoal and cinnamon steam';root.userData.wireframeMode='skip';
  const clock={value:0},strength={value:0},kettle={value:0};
  const fireMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.NormalBlending,
    uniforms:{clock,stoked:strength},vertexShader:vertex,fragmentShader:`uniform float clock,stoked; varying vec2 st;
    `+noise+`
    void main(){
      float y=st.y,x=st.x*2.-1.;
      float s=clock*.89;
      float h=grain(vec2(x*5.2-s*.35,s*2.4))*0.46+grain(vec2(x*13.+s,s))*0.21+.12;
      float shape=pow(max(0.,1.-x*x),1.35)*(h+stoked*.22);
      float twist=(grain(vec2(x*6.-y*1.5,y*5.-s*4.))-.5)*.29;
      shape+=twist*smoothstep(0.,.22,y);
      float alpha=smoothstep(-.031,.06,shape-y)*(1.-smoothstep(.83,1.,abs(x)))*smoothstep(0.,.055,y);
      float core=clamp((shape-y)*2.58,0.,1.);
      vec3 c=mix(vec3(1.67,.11,.009),vec3(3.42,1.53,.18),core);
      gl_FragColor=vec4(c,alpha*(.69+.19*core));
    `+out
  });
  const blaze=new T.Group();blaze.position.fromArray(base);root.add(blaze);
  // Crossing folded sheets preserve the tongue-shaped silhouette seen from the aisle and outside the railing.
  for(let i=0;i<3;i++){
    const mesh=new T.Mesh(new T.PlaneGeometry(.60-.11*i,.61+i*.10),fireMat);
    mesh.rotation.y=i*1.92;mesh.position.set(-.014*i,.425+(.61+i*.10)*.5,.01*i);blaze.add(mesh);
  }
  const sparksGeo=new T.BufferGeometry(),rnd=seededRandom(714),coords=new Float32Array(26*3),seed=new Float32Array(26);
  for(let i=0;i<26;i++){coords[i*3]=(rnd()-.5)*.45;coords[i*3+2]=(rnd()-.5)*.45;seed[i]=rnd();}
  sparksGeo.setAttribute('position',new T.Float32BufferAttribute(coords,3));sparksGeo.setAttribute('seed',new T.Float32BufferAttribute(seed,1));
  const sparksMat=new T.ShaderMaterial({uniforms:{clock,stoked:strength},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute float seed;uniform float clock,stoked;varying float glow;
    void main(){
      float f=fract(seed*.68+clock*(.51+seed*.5));vec3 p=position;
      p.y=.458+f*(.46+seed*.42+stoked*.31);
      p.x+=sin(seed*83.+f*6.)*.045*f;p.z+=f*f*(seed-.3)*.11;
      vec4 view=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*view;
      gl_PointSize=clamp((4.+3.*stoked)/(-view.z),1.,3.);
      glow=(1.-f)*(.48+stoked*1.6)*step(seed,.31+.69*stoked);
    }`,
    fragmentShader:`varying float glow;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(3.3,1.23,.18,glow*(1.-smoothstep(.08,.5,d)));`+out});
  const sparks=new T.Points(sparksGeo,sparksMat);sparks.frustumCulled=false;blaze.add(sparks);
  const steamMat=new T.ShaderMaterial({uniforms:{clock,boost:kettle},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:vertex,fragmentShader:`uniform float clock,boost;varying vec2 st;`+noise+`
    void main(){
      float y=st.y,x=st.x-.5,t=clock*.63;
      float center=sin(y*8.-t*1.5)*(.025+y*.13)+y*.12;
      float d=abs(x-center);
      float width=.025+.13*y;
      float alpha=exp(-d*d/(width*width))*smoothstep(0.,.08,y)*(1.-smoothstep(.4,.99,y));
      alpha*=.17+.42*grain(vec2(x*6.+y,y*12.-t*3.));
      gl_FragColor=vec4(.73,.73,.63,alpha*(.27+.41*boost));
    `+out});
  const bar=new T.Group();bar.position.fromArray(barOrigin);bar.rotation.y=-.21;root.add(bar);
  for(const [i,[x,y,z]] of [...mugs.map(([x,y,z])=>[x,y+.104,z]),[.22,1.255,-.11]].entries()){
    const w=i===3?.26:.19,h=i===3?.43:.30;
    const steam=new T.Mesh(new T.PlaneGeometry(w,h),steamMat);steam.position.set(x,y+h*.50,z);steam.rotation.y=i*.84;bar.add(steam);
  }
  const fireLamp=new T.PointLight(0xff8733,2.8,3.6,2);fireLamp.position.set(base[0],base[1]+.67,base[2]+.12);root.add(fireLamp);
  let age=0,steamAge=0;
  return {root,stoke(){age=1.5;},boil(){steamAge=2;},update(dt:number,t:number){
    clock.value=t;age=Math.max(0,age-dt);steamAge=Math.max(0,steamAge-dt);
    strength.value=Math.min(1,age*3);kettle.value=Math.min(1,steamAge*1.2);
    fireLamp.intensity=2.65+strength.value*2.8+.22*Math.sin(t*7.4)+.21*Math.sin(t*10.25);
  }};
}
