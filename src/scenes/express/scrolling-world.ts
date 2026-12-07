import * as T from 'three';
import { Workshop, disposeGeometryTree, seededRandom } from '../../engine/geometry';
import type { MoodPreset, SceneBuildContext, RuntimeState } from '../../engine/types';
import { createForests } from './landscape-forest';
import { createRanges } from './landscape-ranges';

const poleSpacing=25;
function createTelegraph() {
  const metal = new T.MeshStandardMaterial({color:'#263039',metalness:.65,roughness:.47});
  const patina = new T.MeshStandardMaterial({color:'#756042',metalness:.55,roughness:.5});
  const amber = new T.MeshBasicMaterial({color:new T.Color('#ffbc68').multiplyScalar(1.65)});
  const ceramic = new T.MeshStandardMaterial({color:'#9aadaf',roughness:.34});
  const s=new Workshop(), x=-2.04, y=-1.39;
  s.drum('bolt-down base',metal,[x,y+.08,0],.18,.22,.16,[0,0,0],8);
  s.drum('fluted pedestal',metal,[x,y+.47,0],.071,.142,.76,[0,0,0],8);
  s.drum('telegraph stanchion',metal,[x,y+2.37,0],.038,.069,3.31,[0,0,0],8);
  s.rod('double crossbar',metal,[x-.42,y+3.80,0],[x+.15,y+3.80,0],.037,6);
  s.rod('curved lamp crook',patina,[x,y+3.27,0],[x+.27,y+3.42,0],.024,8);
  s.rod('lamp arm',patina,[x+.27,y+3.42,0],[x+.41,y+3.37,0],.025,8);
  s.drum('burnished lamp cowl',patina,[x+.41,y+3.29,0],.060,.162,.135,[0,0,0],8);
  s.drum('kerosene flame',amber,[x+.41,y+3.15,0],.105,.067,.17,[0,0,0],8);
  s.drum('lamp foot',metal,[x+.41,y+3.05,0],.084,.045,.07,[0,0,0],8);
  for (const dx of [-.40,-.14,.12]) {
    s.drum('ceramic insulator',ceramic,[x+dx,y+3.89,0],.044,.050,.135,[0,0,0],7);
    for(let i=0;i<5;i++){
      const t=i/5,u=(i+1)/5;
      const lineY=(f:number)=>y+3.94 - .43*4*f*(1-f);
      s.rod('catenary sag',metal,[x+dx,lineY(t),t*poleSpacing],[x+dx,lineY(u),u*poleSpacing],.009,3);
    }
  }
  const prototype=s.build('Viaduct telegraph and oil markers'), group=new T.Group();
  for(const part of prototype.children){
    const m=part as T.Mesh;
    const instances=new T.InstancedMesh(m.geometry,m.material,7), matrix=new T.Matrix4();
    for(let i=0;i<7;i++)instances.setMatrixAt(i,matrix.makeTranslation(0,0,(i-4)*poleSpacing));
    group.add(instances);
  }
  prototype.clear();
  return group;
}

function createFlurries(clock:{value:number},offset:{value:number},leap:{value:number},snowfall:{value:number}) {
  const count=870,geometry=new T.InstancedBufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,0,0, 1,0,0, -1,1,0, 1,1,0],3));
  geometry.setIndex([0,1,2,2,1,3]);
  const data=new Float32Array(count*4), optics=new Float32Array(count*4), rand=seededRandom(122532);
  for(let i=0;i<count;i++){
    data[4*i]=(i%2 ? 1 : -1)*(2.8+rand()*30);
    data[4*i+1]=rand()*20;data[4*i+2]=rand()*116;data[4*i+3]=rand();
    optics[4*i]=rand();optics[4*i+1]=rand();optics[4*i+2]=rand();optics[4*i+3]=rand();
  }
  geometry.setAttribute('seed',new T.InstancedBufferAttribute(data,4));
  geometry.setAttribute('grain',new T.InstancedBufferAttribute(optics,4));geometry.instanceCount=count;
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{clock,offset,leap,snowfall},
    vertexShader:`uniform float clock,offset,leap,snowfall;
      attribute vec4 seed,grain; varying float across,along,brightness;
      void main(){
        vec3 center=seed.xyz;
        float wind=.72+seed.w*.55;
        float phase=clock*(.8+grain.x)+seed.z;
        float drift=.14+.37*grain.w;
        float fall=.43+1.65*grain.x*grain.x;
        center.z=mod(center.z+offset*wind,116.)-58.;
        center.y=mod(center.y-clock*fall+.16*cos(phase),20.)-5.;
        center.x+=drift*sin(phase);
        vec3 velocity=vec3(drift*(.8+grain.x)*cos(phase),-fall-.16*(.8+grain.x)*sin(phase),(7.5+4.*leap)*wind);
        // Short exposures resolve floating grains; only the occasional fast flake draws a long trail.
        float shutter=mix(.006+.026*grain.y*grain.y,.014+.148*pow(grain.y,2.8),leap);
        vec4 p=viewMatrix*vec4(center,1.);
        vec3 tail=mat3(viewMatrix)*velocity*shutter;
        // Perspective changes the screen direction of flakes moving toward the lens.
        vec2 screenTail=tail.xy-p.xy*tail.z/min(p.z,-.1);
        vec2 side=normalize(vec2(-screenTail.y,screenTail.x)+vec2(.00001));
        float width=(.005+.010*grain.w+min(42.,abs(p.z))*.00031);
        p.xyz+=(position.y-.5)*tail;
        p.xy+=side*position.x*width;
        gl_Position=projectionMatrix*p;across=position.x;along=position.y;
        float depth=smoothstep(.9,4.,-p.z)*(1.-smoothstep(34.,78.,-p.z));
        brightness=(.12+.32*grain.z*grain.z)*depth;
        brightness*=mix(.56,1.,grain.x)*(.9+.42*snowfall);
      }`,
    fragmentShader:`uniform float leap;varying float across;varying float along;varying float brightness;
      void main(){
        float front=smoothstep(0.,.25,along), back=1.-smoothstep(.37,1.,along);
        float alpha=brightness*front*back*exp(-2.6*across*across)*(1.-across*across);
        gl_FragColor=vec4(mix(vec3(.50,.63,.76),vec3(.76,.84,.88),leap),alpha);}`
  });
  const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.name='Slipstream snow and long stellar streaks';
  return mesh;
}

function createStarlightRails(offset:{value:number}, leap:{value:number}) {
  const geometry = new T.PlaneGeometry(1,162); geometry.rotateX(-Math.PI/2);
  const material=new T.ShaderMaterial({
    uniforms:{offset,leap},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float offset,leap;varying vec2 vUv;
      void main(){float d=abs(vUv.x-.5)*2.;float core=exp(-d*12.);
        float sparks=pow(max(0.,sin(vUv.y*1423.+offset*8.15)),26.);
        vec3 light=mix(vec3(.24,.69,.91),vec3(1.,.66,.28),core);
        gl_FragColor=vec4(light*(1.+core),leap*(core*.92+exp(-d*3.2)*.26+sparks*core*.72));}`
  });
  const group=new T.Group(); group.name='Starlight rail filaments';
  for(const side of [-1,1]){const rail=new T.Mesh(geometry,material);rail.position.set(side*1.09,-.948,0);rail.scale.x=.43;group.add(rail);}
  return group;
}

export function buildLandscape(ctx:SceneBuildContext) {
  const group=new T.Group();group.name='Polar night along the railway';group.userData.wireframeMode='skip';
  const offset={value:0}, exterior={value:0}, leap={value:0}, clock={value:0};
  let mood=ctx.getMood();
  const snowfall={value:mood==='snowfall'?1:0}, celebration={value:mood==='celebration'?1:0};
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const forest=createForests(offset,exterior), ranges=createRanges(clock,leap,exterior,snowfall,celebration), telegraph=createTelegraph();
  const snow=createFlurries(clock,offset,leap,snowfall), tracks=createStarlightRails(offset,leap);
  group.add(ranges.group,forest.group,telegraph,tracks,snow);
  return {group,
    setMood(value:MoodPreset){mood=value;},
    update(dt:number,_time:number,state:RuntimeState){
      const damping=1-Math.exp(-dt*4.5);
      exterior.value+=((state.exterior?1:0)-exterior.value)*damping;
      leap.value+=((state.gravity?1:0)-leap.value)*damping;
      const weatherDamping=1-Math.exp(-dt*1.5);
      snowfall.value+=((mood==='snowfall'?1:0)-snowfall.value)*weatherDamping;
      celebration.value+=((mood==='celebration'?1:0)-celebration.value)*weatherDamping;
      const pace=motion.matches?.13:1;
      clock.value+=dt*pace;
      offset.value+=dt*(7.5+leap.value*4)*pace;
      telegraph.position.z=offset.value%poleSpacing;
      tracks.visible=leap.value>.005;
    },
    dispose(){
      forest.dispose();ranges.dispose();disposeGeometryTree(telegraph);disposeGeometryTree(snow);disposeGeometryTree(tracks);
      telegraph.children.forEach(obj=>(obj as T.InstancedMesh).dispose());
      forest.group.children.forEach(obj=>(obj as T.InstancedMesh).dispose());
      group.clear();
    }
  };
}
