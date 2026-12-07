import * as T from 'three';
import { Workshop, lathe, pbr, seededRandom, type XYZ } from '../../engine/geometry';
import type { InteractableHit, RuntimeState, SceneBuildContext } from '../../engine/types';

// Paint one real twig at a time. Each branch card carries a stem, secondary shoots
// and individual needles, with transparent sky between sprays.
function firSpray() {
  const sheet=document.createElement('canvas'); sheet.width=512; sheet.height=768;
  const g=sheet.getContext('2d')!, random=seededRandom(321);
  g.lineCap='round';
  function line(ax:number,ay:number,bx:number,by:number,width:number,color:string) {
    g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.lineWidth=width;g.strokeStyle=color;g.stroke();
  }
  function shoot(ax:number,ay:number,bx:number,by:number,length:number) {
    const dx=bx-ax,dy=by-ay,span=Math.hypot(dx,dy),ux=dx/span,uy=dy/span;
    line(ax,ay,bx,by,3.5,'#5c5933');
    const n=Math.ceil(span/2.8);
    for(let j=0;j<n;j++){
      const t=j/n,x=ax+dx*t,y=ay+dy*t;
      for(const sign of [-1,1]){
        const reach=(.5+.5*Math.sin(Math.PI*t))*(.65+.55*random())*length;
        const shade=Math.floor(44+random()*51+20*t);
        line(x,y,x+ux*reach*.72-uy*sign*reach*.62,y+uy*reach*.72+ux*sign*reach*.62,
          1.6+random()*1.8,'rgb('+Math.round(shade*.65)+','+shade+','+Math.round(shade*.75)+')');
      }
    }
  }
  line(254,759,263,28,7,'#56452d');
  for(let i=0;i<14;i++){
    const t=i/15, y=720-650*t;
    for(const side of [-1,1]){
      const dx=side*(182*(1-t)+22)*(.83+random()*.2),dy=-70-52*(1-t);
      for(let j=1;j<5;j++){
        const a=j/5, x=255+dx*a;
        shoot(x,y+dy*a,x+dx*(.19+.06*random()),y+dy*a-29-20*(1-t),15-3*t);
      }
      shoot(255,y,255+dx,y+dy,20-4*t);
    }
  }
  shoot(259,135,263,22,19);
  const texture=new T.CanvasTexture(sheet);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}

function foliage(){
  const p:number[]=[],n:number[]=[],uv:number[]=[],index:number[]=[],colors:number[]=[];
  const random=seededRandom(7072);
  for(let tier=0;tier<19;tier++){
    const t=tier/19, y=.46+t*2.12, radius=.91*(1-t)**.78;
    const count=Math.round(16-9*t);
    for(let i=0;i<count;i++){
      const angle=(i+random()*.32)*Math.PI*2/count+tier*1.53;
      const dx=Math.cos(angle),dz=Math.sin(angle),length=radius*(.83+.21*random());
      const tilt=.02+.13*random(), first=p.length/3;
      const val=.67+.27*random()+.06*t;
      for(let j=0;j<=4;j++){
        const u=j/4, r=.02+u*length;
        const reach=(length*.30+.055)*(1-.36*u);
        for(let k=-1;k<=1;k++){
          const side=k*reach;
          p.push(dx*r-dz*side, y+.17*(1-u)-Math.sin(Math.PI*u)*tilt+u*u*.09-Math.abs(k)*(.10-.055*t),dz*r+dx*side);
          n.push(dx*.47-dz*k*.22,.81,dz*.47+dx*k*.22);
          uv.push((k+1)/2,u);colors.push(val*.94,val,val*.88);
        }
      }
      for(let row=0;row<4;row++)for(let k=0;k<2;k++){
        const a=first+row*3+k;
        index.push(a,a+1,a+3,a+1,a+4,a+3);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(index);
  const needles=firSpray();
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:{needles:{value:needles}},
    vertexShader:`
      varying vec2 st;varying vec3 tint;varying vec3 bough;
      void main(){st=uv;tint=color;bough=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 st;varying vec3 tint;varying vec3 bough;uniform sampler2D needles;
      void main(){
        vec4 needle=texture2D(needles,st);if(needle.a<.42)discard;
        float exposure=smoothstep(.08,.94,st.y)*.46+.31;
        float side=dot(normalize(vec3(bough.x,.3,bough.z)),normalize(vec3(-.6,.32,.55)));
        vec3 albedo=needle.rgb*tint*(exposure+.18*side)*vec3(.70,.70,.63);
        float tip=smoothstep(.35,.93,st.y)*pow(max(0.,side),3.);
        albedo+=tip*vec3(.014,.013,.006);
        gl_FragColor=vec4(albedo,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  mat.addEventListener('dispose',()=>needles.dispose());
  const mesh=new T.Mesh(geo,mat);mesh.name='Noble fir needle sprays';mesh.userData.wireframeMode='sparse';return mesh;
}

function gildedStar() {
  const p:number[]=[], colors:number[]=[];
  for(const face of [-1,1])for(let i=0;i<10;i++) {
    const ring=(k:number)=>{const a=k*Math.PI/5+Math.PI/2,r=k%2?.069:.164;return [Math.cos(a)*r,Math.sin(a)*r,0];};
    const a=ring(i),b=ring(i+1);
    p.push(0,0,face*.065,...(face>0?a:b),...(face>0?b:a));
    const tint=new T.Color(i%2?'#d89338':'#ffe6a0');for(let k=0;k<3;k++)colors.push(tint.r,tint.g,tint.b);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  return new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,metalness:.52,roughness:.31,emissive:'#eda044',emissiveIntensity:.55}));
}

function wireLights(points:XYZ[],lampTint:T.Color){
  const geo=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{pixels:{value:640},lampTint:{value:lampTint},celebration:{value:0},time:{value:0}},vertexShader:`
      uniform float pixels,celebration,time;varying float glow;
      void main(){vec4 eye=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*eye;gl_PointSize=clamp(.115*pixels/max(.1,-eye.z),2.,25.);
        float phase=dot(position,vec3(6.3,3.7,12.2));
        glow=1.+celebration*(.08+.19*sin(phase+time*2.1));}`,
    fragmentShader:`
      uniform vec3 lampTint;varying float glow;
      void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float r=length(p);
        float halo=exp(-7.*r),core=exp(-36.*r*r);
        float rays=exp(-64.*min(p.x+.015*p.y,p.y+.015*p.x))*pow(max(0.,1.-r),2.);
        vec3 filament=vec3(1.,.56,.20)*halo+vec3(2.5,1.55,.69)*core+vec3(.8,.43,.14)*rays;
        gl_FragColor=vec4(filament*lampTint*glow,1.);
      }`});
  const mesh=new T.Points(geo,mat);mesh.renderOrder=2;mesh.userData.wireframeMode='skip';
  const size=new T.Vector2();mesh.onBeforeRender=(renderer,_scene,view)=>{mat.uniforms.pixels.value=renderer.getDrawingBufferSize(size).y*view.projectionMatrix.elements[5]/1.732;};
  return mesh;
}

const bellProfile:[number,number][]=[[.015,-.055],[.054,-.055],[.056,-.046],[.049,-.041],[.039,-.023],[.034,.018],[.023,.036],[.011,.041],[.009,.052]];
export function buildFir(ctx:SceneBuildContext,lampTint:T.Color) {
  const group=new T.Group(), crown=new T.Group();
  const x=2.08,z=-1.40;
  group.position.set(x,0,z);group.add(crown);
  const brass=pbr('#d3a056',.32,.65),red=pbr('#923d23',.48,.32),wood=pbr('#59402a',.90),straw=pbr('#a07b4c',.84),cord=pbr('#625339',.85);
  const bulb=new T.MeshStandardMaterial({color:'#ffe6ac',emissive:'#ffbb62',emissiveIntensity:2.2});
  const base=new Workshop(),ornaments=new Workshop(),random=seededRandom(832);
  base.part('willow basket',lathe([[.24,.02],[.29,.04],[.33,.32],[.32,.36],[.295,.36]],32),wood,[0,0,0]);
  for(let i=0;i<11;i++)base.ring('woven willow weft',straw,[0,.045+i*.028,0],.283+i*.0038,.012,[Math.PI/2,0,0],32);
  for(let i=0;i<29;i++){
    const a=i*2*Math.PI/29,b=a+.055;
    base.rod('willow stake',wood,[.293*Math.cos(a),.033,.293*Math.sin(a)],[.324*Math.cos(b),.346,.324*Math.sin(b)],.011,4);
  }
  base.drum('fir trunk',wood,[0,.52,0],.048,.072,.65,[0,0,0],11);
  group.add(base.build('woven basket'));
  const lights:XYZ[]=[];
  for(let i=0;i<147;i++){
    const t=i/147,a=t*Math.PI*2*7+.38,r=.805*(1-t)**.78+.029;
    const pt:XYZ=[Math.cos(a)*r,.49+t*2.09+.042*Math.sin(a*1.4),Math.sin(a)*r];lights.push(pt);
    if(i)ornaments.rod('lamp lead',cord,lights[i-1],pt,.005,4);
    if(i%2===0)ornaments.drum('warm filament bead',bulb,pt,.009,.013,.028,[0,0,.24],5);
    if(i%5===2){
      const hanging:XYZ=[pt[0],pt[1]-.085,pt[2]];
      ornaments.rod('silk hanger',brass,pt,hanging,.003,4);
      if(i%3===1)ornaments.part('spun brass bell',lathe(bellProfile,12),brass,hanging);
      else{
        const size=.035+random()*.026;
        ornaments.oval('lacquered bauble',i%2?red:brass,[pt[0],hanging[1]-size,pt[2]],[size,size*1.06,size],[0,0,0],9);
        ornaments.drum('bauble collar',brass,hanging,.014,.016,.013,[0,0,0],6);
      }
    }
  }
  const leaves=foliage(),star=gildedStar();star.position.set(0,2.71,0);
  const strand=wireLights(lights,lampTint);
  crown.add(leaves,ornaments.build('gilded ornaments and fairy lights'),strand,star);
  // The five tips are slender. Let touch land in the space between their facets.
  const starHit=new T.Mesh(new T.SphereGeometry(.20,8,6),new T.MeshBasicMaterial({visible:false}));
  starHit.position.copy(star.position);starHit.userData.wireframeMode='skip';crown.add(starHit);
  const glow=new T.PointLight('#ffd391',4.0,5,2);
  glow.position.set(-.52,1.54,.52);group.add(glow);
  const loose=new T.InstancedMesh(lathe(bellProfile,16),brass,3);loose.frustumCulled=false;group.add(loose);
  const bodies=Array.from({length:3},()=>({x:0,y:0,z:0,vy:0,vx:0,vz:0,spin:0}));
  const m=new T.Object3D();
  let impulse=0,phase=0,lift=0;
  function place(index:number){
    const b=bodies[index];m.position.set(b.x,b.y+lift*(.24+.08*Math.sin(phase*2+index)),b.z);
    m.rotation.set(.25*Math.sin(b.spin)+lift*.5,b.spin,Math.min(1,b.y)*Math.sin(b.spin)*.42);
    m.updateMatrix();loose.setMatrixAt(index,m.matrix);loose.instanceMatrix.needsUpdate=true;
  }
  loose.count=0;
  function shake(){
    impulse=1;ctx.audio.play('bell');loose.count=3;
    bodies.forEach((b,i)=>{
      const a=Math.PI*(.45+.22*i);
      b.x=.56*Math.cos(a);b.y=1.30+i*.23;b.z=.56*Math.sin(a);
      b.vy=.4+i*.17;b.vx=-.26-.15*i;b.vz=.29+.08*i;b.spin=i;place(i);
    });
  }
  const interactables:InteractableHit[]=[
    {id:'fir',labelKey:'hit.tree',object:leaves,onInteract:shake},
    {id:'tree-star',labelKey:'hit.star',object:starHit,onInteract:()=>ctx.toggleGravity()}
  ];
  return {group,interactables,update(dt:number,time:number,state:RuntimeState,celebration:number){
    strand.material.uniforms.celebration.value=celebration;
    strand.material.uniforms.time.value=time;
    impulse*=Math.exp(-2.9*dt);phase=time;
    crown.rotation.z=impulse*.11*Math.sin(time*13)+lift*.012*Math.sin(time*4);
    lift=T.MathUtils.damp(lift,state.gravity?1:0,3,dt);
    for(let i=0;i<loose.count;i++){
      const b=bodies[i];b.vy-=dt*5.2;b.y+=b.vy*dt;
      if(b.y<.064){b.y=.064;b.vy=Math.abs(b.vy)>.29?Math.abs(b.vy)*.42:0;b.vx*=Math.exp(-7*dt);b.vz*=Math.exp(-7*dt);}
      b.x+=b.vx*dt;b.z+=b.vz*dt;b.spin+=dt*(Math.hypot(b.vx,b.vz)*7+lift);place(i);
    }
  },dispose(){glow.dispose();loose.dispose();}};
}
