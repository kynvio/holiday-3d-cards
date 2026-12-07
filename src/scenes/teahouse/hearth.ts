import * as T from 'three';
import { Workshop, lathe, pbr, seededRandom, type XYZ } from '../../engine/geometry';
import { surfaceMaterial } from '../../engine/procedural-textures';
import type { InteractableHit, SceneBuildContext } from '../../engine/types';

const z0 = -.6;
const tau = Math.PI * 2;

// Sand-cast iron, shino clay and orange rind all scatter light across a pitted surface.
// Reuse one monochrome relief plate at the scale of each turned object's own UVs.
function castRelief(){
  const n=128,canvas=document.createElement('canvas');canvas.width=canvas.height=n;
  const pen=canvas.getContext('2d')!, pixels=pen.createImageData(n,n),random=seededRandom(951);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const g=130+(random()-.5)*74+11*Math.sin(x*.43+Math.cos(y*.24)*3);
    pixels.data.set([g,g,g,255],4*(y*n+x));
  }
  pen.putImageData(pixels,0,0);
  const tex=new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3,1.7);return tex;
}

function coalBed() {
  const clock = { value: 0 }, stoke = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { clock, stoke },
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      uniform float clock,stoke; varying vec2 v;
      vec2 hash(vec2 p){ return fract(sin(vec2(dot(p,vec2(27.4,66.1)),dot(p,vec2(94.1,33.9))))*4315.1); }
      void main(){
        vec2 q=v*vec2(9.,8.); vec2 id=floor(q), f=fract(q);
        float d1=5.,d2=5.,stone=0.;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
          vec2 o=vec2(float(x),float(y));vec2 n=hash(id+o);
          float d=length(o+.14+.72*n-f);
          if(d<d1){d2=d1;d1=d;stone=n.x;}else d2=min(d,d2);
        }
        float edges=1.-smoothstep(.025,.20,d2-d1);
        float grit=fract(sin(dot(floor(v*370.),vec2(37.1,136.3)))*1153.);
        float heart=1.-smoothstep(.14,.66,length(v-.5));
        float breath=.83+.13*sin(clock*1.8+stone*8.)+.04*sin(clock*5.3+stone);
        vec3 charcoal=vec3(.022,.014,.013)*(.55+stone+.38*grit);
        vec3 lit=mix(vec3(.8,.043,.002),vec3(2.7,.67,.033),edges*breath);
        vec3 c=mix(charcoal,lit,heart*clamp(.13+edges*.69,0.,1.))*(breath+stoke*.85);
        gl_FragColor=vec4(c,1.);
      }`
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(1.84,1.84),material);
  mesh.rotation.x=-Math.PI/2; mesh.position.set(0,-.145,z0);
  mesh.userData.wireframeMode='skip';
  return { mesh, clock, stoke };
}

function teapot(iron:T.MeshStandardMaterial, worn:T.MeshStandardMaterial) {
  const kit = new Workshop();
  // The arare bosses follow the contour of the casting, disappearing below its belt.
  const profile:[number,number][]=[[0,.27],[.22,.27],[.32,.30],[.41,.36],[.455,.45],[.462,.53],[.43,.62],[.35,.705],[.30,.73],[.287,.725]];
  kit.part('hammered cast-iron body',lathe(profile,48),iron,[0,0,0]);
  for (let band=0;band<8;band++){
    const r=[.465,.465,.458,.449,.441,.430,.411,.391][band], y=.498+band*.023;
    for (let i=0;i<54;i++){
      const a=tau*(i+.5*(band%2))/54;
      const geo=new T.ConeGeometry(.013,.020,6,1,true);
      geo.rotateZ(-Math.PI*.5);geo.rotateY(-a);
      kit.part('cast arare shoulder studs',geo,worn,[Math.cos(a)*r,y,Math.sin(a)*r]);
    }
  }
  for(const [r,y] of [[.458,.456],[.451,.475],[.303,.73]]){
    kit.ring('turned iron bead',worn,[0,y,0],r,.012,[Math.PI/2,0,0],42);
  }
  kit.part('inset iron lid',lathe([[.015,0],[.306,0],[.305,.016],[.255,.039],[.125,.063],[.036,.076],[0,.078]],40),worn,[0,.727,0]);
  kit.oval('chrysanthemum finial',iron,[0,.844,0],[.047,.052,.047]);
  const spout = new T.CatmullRomCurve3([new T.Vector3(.31,.45,0),new T.Vector3(.435,.49,0),new T.Vector3(.53,.60,0),new T.Vector3(.63,.654,0)]);
  const verts:number[]=[],uvs:number[]=[],indices:number[]=[];
  for(let i=0;i<=9;i++) {
    const a=i/9,p=spout.getPoint(a),dir=spout.getTangent(a),rad=.125*(1-a)+.046*a;
    for(let j=0;j<=14;j++){
      const b=tau*j/14; verts.push(p.x-dir.y*Math.cos(b)*rad,p.y+dir.x*Math.cos(b)*rad,p.z+Math.sin(b)*rad);uvs.push(j/14,a);
      if(i&&j){const k=i*15+j;indices.push(k-16,k-1,k,k-16,k,k-15);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();
  kit.part('open pouring spout',g,iron,[0,0,0]);
  const handlePts:T.Vector3[]=[];
  for(let i=0;i<23;i++){const a=Math.PI*i/22;handlePts.push(new T.Vector3(.398*Math.cos(a),.655+.48*Math.sin(a),.025*Math.sin(a)));}
  kit.part('forged swing handle',new T.TubeGeometry(new T.CatmullRomCurve3(handlePts),26,.023,7,false),worn,[0,0,0]);
  for(const side of [-1,1])kit.ring('cast-in handle ears',iron,[side*.395,.657,0],.053,.017,[0,0,0],12);
  return kit.build('Nambu arare tetsubin');
}

function tray(relief:T.Texture) {
  const kit=new Workshop(),resin=pbr('#221813',.23,.17),lip=pbr('#986337',.39,.42),glaze=pbr('#9bb4a0',.24,.12),tea=pbr('#803f13',.16),rind=pbr('#ef8d19',.56),leaf=pbr('#40562f',.77);
  rind.bumpMap=relief;rind.bumpScale=.0012;glaze.bumpMap=relief;glaze.bumpScale=.0006;
  kit.part('urushi serving tray',lathe([[0,.0],[.51,.0],[.57,.034],[.585,.077],[.57,.083],[.536,.049],[0,.046]],44),resin,[0,0,0]);
  kit.ring('wiped gilt lacquer edge',lip,[0,.083,0],.573,.006,[Math.PI/2,0,0],44);
  for(const [x,z,s] of [[-.28,-.11,1],[0,-.27,1.08],[.29,-.13,.95]]){
    const cup=lathe([[0,0],[.080,0],[.080,.016],[.072,.023],[.11,.045],[.128,.138],[.132,.199],[.124,.204],[.114,.194],[.104,.097],[.07,.046],[0,.045]],24);
    kit.part('celadon tasting cup',cup,glaze,[x,.051,z],[0,0,0],[s,s,s]);
    kit.drum('tea meniscus',tea,[x,.051+.158*s,z],.117*s,.117*s,.002,[0,0,0],22);
  }
  for(const [x,z,s] of [[-.12,.19,.12],[.10,.22,.122],[.22,.046,.106],[-.03,.011,.11]]){
    kit.oval('winter mikan',rind,[x,.052+s*.83,z],[s,s*.88,s],[.1,.32,0],13);
    kit.oval('mikan calyx',leaf,[x,.052+s*1.67,z],[.024,.006,.019],[0,.65,0],7);
  }
  const group=kit.build('tea and mikan');group.position.set(1.57,.051,.02);return group;
}

export function createHearth(ctx:SceneBuildContext) {
  const root=new T.Group(),kit=new Workshop(), charcoal=pbr('#322826',.93),ash=pbr('#5e5148',.97),clay=pbr('#874d34',.93),worn=pbr('#595650',.59,.64),iron=pbr('#41403c',.68,.62);
  const cedar=surfaceMaterial('walnut');cedar.color.set('#a58262');cedar.roughness=.51;
  const relief=castRelief();
  for(const mat of [iron,worn,clay,charcoal]){mat.bumpMap=relief;mat.bumpScale=mat===clay?.006:.0016;}
  const cinderStrength={value:0};
  charcoal.onBeforeCompile=shader=>{
    shader.uniforms.cinderStrength=cinderStrength;
    shader.vertexShader='varying vec3 charcoalP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncharcoalP=position;');
    shader.fragmentShader='varying vec3 charcoalP;uniform float cinderStrength;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec2 c=charcoalP.xz*vec2(67.,104.);
      float fissure=pow(.5+.5*sin(c.x+.28*c.y+.98*sin(c.y*.27)+1.35*sin(c.x*.51-c.y*.18)),14.);
      float heat=(1.-smoothstep(-.148,-.046,charcoalP.y))*(1.-smoothstep(.35,1.18,length(charcoalP.xz-vec2(0.,-.6))));
      totalEmissiveRadiance+=vec3(.42,.041,.004)*heat*(1.+cinderStrength)+vec3(1.12,.215,.009)*fissure*heat;
    `);
  };
  const seeds=seededRandom(267423);
  for (const side of [-1,1]){
    kit.box('end-grain irori frame',cedar,[side*1.04,.071,z0],[.19,.13,2.23],[0,0,0],.018);
    kit.box('hand-rubbed irori rail',cedar,[0,.071,z0+side*1.025],[1.89,.13,.20],[0,0,0],.018);
    kit.box('fire clay liner',clay,[side*.921,-.071,z0],[.055,.22,1.88]);
    kit.box('fire clay liner',clay,[0,-.071,z0+side*.921],[1.81,.22,.055]);
    for(const across of [-.83,.83])kit.drum('forged frame pin',iron,[across,.139,z0+side*1.03],.017,.017,.003,[0,0,0],8);
  }
  for(let i=0;i<58;i++){
    const x=(seeds()-.5)*1.75,z=(seeds()-.5)*1.75;
    const size=.057+seeds()*.08,coal=new T.DodecahedronGeometry(1,0);
    const attr=coal.attributes.position,phase=seeds()*8;
    for(let j=0;j<attr.count;j++){
      const cx=attr.getX(j),cy=attr.getY(j),cz=attr.getZ(j);
      const relief=1+.13*Math.sin(cx*7+cy*4+phase)*Math.cos(cz*7-phase);
      attr.setXYZ(j,cx*relief,cy*relief,cz*relief);
    }
    coal.computeVertexNormals();
    kit.part('split oak charcoal',coal,i%5===0?ash:charcoal,[x,-.108+seeds()*.031,z0+z],[seeds(),seeds()*3,seeds()],[size*1.32,size*.48,size*.70]);
  }
  // Split charcoal retains its cut grain across the bright bed.
  for(const [x,z,a,len] of [[-.46,-.30,.65,.68],[.39,-.15,-.80,.45],[-.10,.44,.19,.53]]){
    const alongX=Math.cos(a)*len*.5,alongZ=Math.sin(a)*len*.5;
    kit.rod('partly charred binchotan',charcoal,[x-alongX,-.052,z0+z-alongZ],[x+alongX,-.018,z0+z+alongZ],.057,9);
    for(let k=0;k<3;k++){
      const side=(k-1)*.018;
      kit.rod('split ash grain',ash,[x-alongX*.87,-.003,z0+z-alongZ*.87+side],[x+alongX*.93,.024,z0+z+alongZ*.93+side],.0035,4);
    }
  }
  kit.rod('smoked bamboo jizaikagi sheath',cedar,[0,2.30,z0],[0,4.73,z0],.055,12);
  kit.rod('sliding wrought-iron pothook',worn,[0,1.22,z0],[0,2.55,z0],.016,8);
  for(const y of [2.31,2.37,2.90,3.49,4.09])kit.ring('bound bamboo node',iron,[0,y,z0],.060,.01,[Math.PI/2,0,0],14);
  // A small carved fish is the lever that adjusts the kettle height.
  kit.oval('carved fish lever',cedar,[-.04,2.24,z0],[.19,.065,.046],[0,0,.19],13);
  kit.part('fish tail',new T.ConeGeometry(.075,.14,3),cedar,[-.248,2.197,z0],[.25,0,-1.35]);
  kit.oval('lever eye',worn,[.075,2.27,z0+.031],[.012,.012,.009],[0,0,0],7);
  const hookCoords:XYZ[]=[[0,1.30,0],[0,1.205,0],[-.035,1.125,0],[0,1.109,.012],[.033,1.158,.021]];
  kit.part('J-shaped iron hook',new T.TubeGeometry(new T.CatmullRomCurve3(hookCoords.map(p=>new T.Vector3(...p))),16,.013,6,false),iron,[0,0,z0]);
  const stove=kit.build('sunken clay irori and adjustable pot hook'),pot=teapot(iron,worn);
  pot.position.z=z0;pot.rotation.y=-.19;
  const coals=coalBed(),lamp=new T.PointLight('#ff9942',5.5,3.8,2);lamp.position.set(0,.21,z0+.08);
  root.add(stove,pot,coals.mesh,lamp,tray(relief));
  let clicks=0,remaining=0;
  const stoke=()=>{remaining=1.5;ctx.audio.play('fire');if(++clicks===2)ctx.unlockStamp('stamp.teahouse');};
  const hits:InteractableHit[]=[pot,stove,coals.mesh].map((object,i)=>({id:'irori-'+i,object,labelKey:'hit.kettle',onInteract:stoke}));
  return {root,hits,update(dt:number,t:number){
    remaining=Math.max(0,remaining-dt);const heat=Math.min(1,remaining*2.0);
    cinderStrength.value=heat;coals.clock.value=t; coals.stoke.value=heat;lamp.intensity=(5.6+3.4*heat)*(1+.045*Math.sin(t*4.3));return heat;
  }};
}
