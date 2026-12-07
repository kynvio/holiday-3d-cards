import * as T from 'three';
import { Workshop, lathe, pbr, seededRandom, type XYZ } from '../../engine/geometry';
import type { InteractableHit, MoodPreset, SceneBuildContext } from '../../engine/types';

const tau = Math.PI * 2;
const treePosition: XYZ = [.06, 0, -2.05];

// Paint a fir cutting at needle scale. Each shoot has its own midrib and opposed
// needles; the texture is cut out on curved branchlets, including their undersides.
function firCutting() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 384;
  const g = canvas.getContext('2d')!;
  const random = seededRandom(131);
  function stroke(x: number, y: number, ex: number, ey: number, color: string, width: number) {
    g.beginPath(); g.moveTo(x,y); g.lineTo(ex,ey);
    g.strokeStyle = color; g.lineWidth = width; g.stroke();
  }
  function shoot(x: number, y: number, dx: number, dy: number, count: number, span: number) {
    const length = Math.hypot(dx,dy), nx = -dy/length, ny = dx/length;
    stroke(x,y,x+dx,y+dy,'#635132',2.5);
    for(let j=0;j<count;j++) {
      const t = j/count, bx=x+t*dx, by=y+t*dy;
      for(const s of [-1,1]) {
        const breadth=span*(1-.72*t)*(.58+random()*.6);
        const stride=(.075+random()*.09);
        const light=Math.floor(random()*51 + t*22 + (s>0?9:0));
        stroke(bx,by,bx+nx*s*breadth+dx*stride,by+ny*s*breadth+dy*stride,
          'rgb('+(37+light)+','+(58+light)+','+(32+Math.floor(light*.66))+')',1.7+random()*1.7);
      }
    }
  }
  g.lineCap='round'; stroke(128,377,127,13,'#6a583e',4.5);
  for(let i=0;i<11;i++){
    const t=i/11,y=353-t*302;
    for(const s of [-1,1]) shoot(128,y,s*(90-61*t)*( .84+random()*.15),-58+t*19,25,17-7*t);
  }
  shoot(128,322,-1,-300,105,19);
  const tex = new T.CanvasTexture(canvas); tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=4;
  return tex;
}

function boughs() {
  const positions:number[]=[], colors:number[]=[], uv:number[]=[], indices:number[]=[];
  const random=seededRandom(721), tone=new T.Color();
  // A folded strip follows each woody shoot. Three pairs of vertices preserve its droop and upturned growing tip.
  function twig(x:number,y:number,z:number,a:number,len:number,width:number,rise:number,roll:number,tint:number) {
    const start=positions.length/3, cx=Math.cos(a), cz=Math.sin(a);
    for(let k=0;k<3;k++){
      const f=k*.5, along=len*f, spread=width*(1-.27*f);
      for(const side of [-1,1]){
        positions.push(x+along*cx-side*cz*spread*Math.cos(roll),
          y+rise*f-.045*Math.sin(f*Math.PI)+side*spread*Math.sin(roll),z+along*cz+side*cx*spread*Math.cos(roll));
        tone.setRGB(tint*(.78+.23*f),tint*(.83+.24*f),tint*(.70+.19*f));colors.push(tone.r,tone.g,tone.b);
        uv.push((side+1)*.5,f);
      }
    }
    for(let k=0;k<4;k+=2) indices.push(start+k,start+k+2,start+k+1,start+k+2,start+k+3,start+k+1);
  }
  for(let tier=0;tier<13;tier++){
    const t=tier/13, h=.39+2.02*t, reach=.90*(1-t)**.82+.025;
    const count=Math.round(18-t*8);
    for(let j=0;j<count;j++){
      const a=tier*2.39996+(j+random()*.48)*tau/count, r=reach*(.82+random()*.20), droop=.06+r*.25;
      const y=h+(random()-.5)*.10, ca=Math.cos(a),sa=Math.sin(a), shade=.64+random()*.37;
      twig(0,y,0,a,r,r*.23,-droop,(random()-.5)*.65,shade*.86);
      for(let n=1;n<=4;n++){
        const f=n/5, k=r*f;
        for(const s of [-1,1]){
          twig(k*ca,y-droop*f+.016,k*sa,a+s*(.45+random()*.37),r*(.53-.25*f),
            (.092+r*.12)*(1-.24*f),-.02+.13*f+random()*.06,s*(.36+random()*.85),shade);
        }
      }
      twig(r*.74*ca,y-droop*.74,r*.74*sa,a,.08+r*.24,.048+r*.074,.12,random()-.5,shade*1.05);
    }
  }
  const geo=new T.BufferGeometry();geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({map:firCutting(),vertexColors:true,side:T.DoubleSide,alphaTest:.32,
    roughness:.88,emissive:0x11190d,emissiveIntensity:.40});
  const foliage=new T.Mesh(geo,mat);foliage.name='Bent silver fir cuttings';foliage.userData.wireframeMode='sparse';
  return foliage;
}

// Each compass point is stamped in two triangular facets, with a different reflection on either side of the ridge.
function windRose(radius:number) {
  const positions:number[]=[];
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4, r=radius*(i%2?.62:1);
    const tip=[Math.cos(a)*r,Math.sin(a)*r,0];
    const edge=(offset:number)=>[Math.cos(a+offset)*radius*.26,Math.sin(a+offset)*radius*.26,0];
    const lo=edge(-Math.PI/8),hi=edge(Math.PI/8);
    for(const d of [1,-1]){
      const hub=[0,0,d*radius*.25];
      positions.push(...(d>0?lo:hi),...tip,...hub,...tip,...(d>0?hi:lo),...hub);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
  geo.computeVertexNormals();return geo;
}

function bells(brass:T.Material, dark:T.Material) {
  const batch=new Workshop();
  batch.part('Flared brass mouth',lathe([[.004,.085],[.023,.075],[.026,.043],[.038,.018],[.049,.012],[.049,.006],[.043,.006],[.035,.014],[.022,.041]],14),brass,[0,0,0]);
  batch.ring('Etched lip',brass,[0,.011,0],.047,.0028,[Math.PI/2,0,0],14);
  batch.ring('Suspension eye',dark,[0,.091,0],.012,.003,[0,0,0],10);
  batch.part('Compass clapper',windRose(.022),brass,[0,.001,.003]);
  return batch.build('Swinging star bell');
}

function coneAndRibbon(cabin:T.Group, mat:T.Material, gold:T.Material) {
  const batch = new Workshop(), random=seededRandom(821);
  for(const [x,z] of [[-.98,.14],[1.19,-.72],[-.78,-1.57]]){
    for(let row=0;row<5;row++){
      const radius=.052*Math.sin((row+.7)/6*Math.PI);
      for(let j=0;j<7;j++){
        const a=j*tau/7+row*.51;
        batch.oval('Pine cone scale',mat,[x+radius*Math.cos(a),.018+row*.028,z+radius*Math.sin(a)],[.024,.032,.011],[.3,a,-.25],6);
      }
    }
    batch.part('Fallen brass star',windRose(.043),gold,[x+.14,.024,z+.1],[-Math.PI/2,0,random()]);
  }
  const ribbon=pbr('#963d2d',.47,.18);
  for(const [x,z] of [[-.58,.23],[1.22,-.43]]){
    const pos:number[]=[], uv:number[]=[];
    function corner(t:number,s:number) {return [x+t*.33, .018+(.5+.5*Math.cos(t*Math.PI*4))*.038+s*.009*Math.sin(t*12), z+.075*Math.sin(t*10)+s*.017];}
    for(let j=0;j<32;j++){
      const a=j/32,b=(j+1)/32;
      for(const [t,s] of [[a,-1],[b,-1],[a,1],[a,1],[b,-1],[b,1]]){pos.push(...corner(t,s));uv.push(t,(s+1)/2);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
    ribbon.side=T.DoubleSide;batch.part('Loose velvet ribbon',geo,ribbon,[0,0,0]);
  }
  cabin.add(batch.build('Cones and scattered trimmings'));
}

export function buildFir(ctx:SceneBuildContext, cabin:T.Group) {
  const group=new T.Group(); group.name='Watchkeeper’s fir';group.position.set(...treePosition);cabin.add(group);
  const gold=pbr('#c9924f',.28,.78), aged=pbr('#9a713d',.37,.70), wood=pbr('#62452e',.87), velvet=pbr('#993e31',.32,.52);
  const enamel=pbr('#375356',.23,.61), flame=new T.MeshBasicMaterial({color:new T.Color(3.6,1.7,.48)});
  const starMetal=pbr('#e5b668',.25,.68);starMetal.emissive.set('#eb9635');starMetal.emissiveIntensity=.53;
  const fir=boughs();group.add(fir);
  const ornaments=new Workshop(), rnd=seededRandom(94);
  ornaments.drum('Fir trunk',wood,[0,.78,0],.039,.094,1.53,[0,0,0],9);
  ornaments.part('Turned tree stand',lathe([[.22,0],[.26,.035],[.23,.08],[.12,.11],[.114,.20]],18),aged,[0,0,0]);
  const cordPoints:T.Vector3[]=[], glints:number[]=[];
  for(let i=0;i<=180;i++){
    const t=i/180,a=t*tau*4.8+.095*Math.sin(t*39), r=(.84+.043*Math.sin(3*a))*(1-t)**.82+.028;
    const x=Math.sin(a)*r, z=Math.cos(a)*r,y=.37+2.00*t-.075*Math.cos(a*2+.45)-.028*Math.sin(a*3.5);
    cordPoints.push(new T.Vector3(x,y,z));
    if(i%2===0){
      ornaments.drum('Candle socket',aged,[x,y+.014,z],.006,.008,.028,[0,0,0],5);
      ornaments.oval('Pearl bulb',flame,[x,y+.029,z],[.009,.014,.009],[0,0,.19*Math.sin(a*3)],6);
      glints.push(x,y+.029,z);
    }
    if(i%3===0 && i<174){
      const size=.032+.032*rnd(), drop=.045+rnd()*.06, position:XYZ=[x,y-drop-size,z];
      ornaments.rod('Silk suspension',aged,[x,y,z],[x,y-drop,z],.002,4);
      if(i%12===3){
        ornaments.ring('Compass suspension ring',gold,position,size,.004,[0,a*.3,0],16);
        ornaments.part('Stamped compass ornament',windRose(size*1.2),gold,position,[0,a*.3,0]);
      }else{
        ornaments.oval('Mercury glass bauble',i%9===0?velvet:i%9===6?enamel:gold,position,[size,size*1.03,size],[0,0,0],9);
        ornaments.drum('Crimped ornament cap',aged,[x,y-drop,z],.011,.014,.015,[0,0,0],6);
      }
    }
  }
  ornaments.part('Wound fairy light wire',new T.TubeGeometry(new T.CatmullRomCurve3(cordPoints),220,.0035,4,false),aged,[0,0,0]);
  group.add(ornaments.build('Compass ornaments and candle string'));
  const glowGeometry=new T.BufferGeometry();
  glowGeometry.setAttribute('position',new T.Float32BufferAttribute(glints,3));
  const bulbColor=flame.color.clone(),haloTint=new T.Color(1,1,1);
  const shimmer={value:0},phase={value:0};
  let shimmerTarget=0;
  const glow=new T.Points(glowGeometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{haloTint:{value:haloTint},shimmer,phase},
    vertexShader:`uniform float shimmer,phase;varying float intensity;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
      intensity=1.+shimmer*(.25+.75*sin(phase+dot(position,vec3(4.,7.,3.))));
      gl_PointSize=clamp(74./max(.6,-p.z),2.,45.);}`,
    fragmentShader:`uniform vec3 haloTint;varying float intensity;
      void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);
      float a=exp(-8.*r)*.28+exp(-34.*r)*.68;
      gl_FragColor=vec4(vec3(1.0,.49,.115)*haloTint,intensity*a*(1.-smoothstep(.64,1.,r)));}`
  }));
  // Decorative diffraction points must not intercept hits on the compass finial.
  glow.raycast=()=>{};glow.userData.wireSkip=true;group.add(glow);
  const boughLight=new T.PointLight('#ffcd8e',1.9,3.8);boughLight.position.set(.22,1.4,1.42);group.add(boughLight);
  const compass=new Workshop();
  compass.rod('Compass star mounting spike',aged,[0,2.31,0],[0,2.49,0],.012,9);
  compass.ring('Compass bezel',gold,[0,2.51,0],.100,.009,[0,0,0],32);
  compass.part('Eight-point compass rose',windRose(.17),starMetal,[0,2.51,0],[0,-.08,0]);
  compass.oval('Compass pivot jewel',flame,[0,2.51,.046],[.018,.018,.012],[0,0,0],9);
  const finial=compass.build('Illuminated compass');group.add(finial);

  const proto=bells(gold,aged), falling=Array.from({length:3},(_,i)=>{
    const mesh=i===0?proto:proto.clone();cabin.add(mesh);
    const a=.65+i*2.13,r=.42+.06*i;
    mesh.position.set(treePosition[0]+r*Math.sin(a),.93+i*.26,treePosition[2]+r*Math.cos(a));
    return {mesh,initial:mesh.position.clone(),velocity:new T.Vector3(),p:mesh.position.clone(),spin:0,free:false};
  });
  let shake=0,tide=0;
  const interactables:InteractableHit[]=[
    {id:'fir',object:group,labelKey:'hit.tree',onInteract(){
      shake=1;ctx.audio.play('bell');
      falling.forEach((bell,i)=>{
        const a=i*2.1+.1;bell.p.copy(bell.initial);bell.velocity.set(Math.sin(a)*.56,.2+i*.08,Math.cos(a)*.63);
        bell.free=true;bell.spin=.75+i*.23;
      });
    }},
    {id:'compass-star',object:finial,labelKey:'hit.star',onInteract:ctx.toggleGravity}
  ];
  coneAndRibbon(cabin,wood,aged);
  return {interactables,
    setOpticalTint(gain:T.Color){haloTint.copy(gain);flame.color.copy(bulbColor).multiply(gain);},
    setMood(mood:MoodPreset){shimmerTarget=mood==='celebration'?.62:mood==='snowfall'?.18:0;},
    update(dt:number,time:number,gravity:boolean){
    shimmer.value=T.MathUtils.damp(shimmer.value,shimmerTarget,5,dt);
    phase.value+=dt*(.78+2.2*shimmer.value);
    shake*=Math.exp(-3.3*dt);group.rotation.z=shake*.082*Math.sin(time*20);group.rotation.x=shake*.022*Math.cos(time*16);
    tide=T.MathUtils.damp(tide,gravity?1:0,3,dt);
    for(let i=0;i<falling.length;i++){
      const b=falling[i];
      if(b.free){
        b.velocity.y-=dt*3.4;b.p.addScaledVector(b.velocity,dt);
        if(b.p.y<.049){b.p.y=.049;b.velocity.y=b.velocity.y<-.16?-b.velocity.y*.42:0;b.velocity.x*=Math.exp(-dt*6);b.velocity.z*=Math.exp(-dt*6);b.spin*=Math.exp(-dt*5);}
        b.mesh.rotation.z+=dt*b.spin;
      }
      b.mesh.position.copy(b.p);
      if(b.free){b.mesh.position.x+=tide*.12*Math.sin(time*1.3+i);b.mesh.position.y+=tide*(.27+.10*Math.cos(time*1.5+i));b.mesh.position.z+=tide*.10*Math.cos(time*1.3+i);}
    }
  }};
}
