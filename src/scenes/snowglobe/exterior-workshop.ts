import * as T from 'three';
import { Workshop, lathe, extrude, starShape, seededRandom, type XYZ } from '../../engine/geometry';
import type { Locale } from '../../engine/types';
import { t } from '../../config/i18n';

const tau=Math.PI*2;
const vertex=`varying vec3 p;varying vec3 n;varying vec2 st;void main(){
  p=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);st=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

// Shaped area lights stay visible in the brushed metal at every orbit angle, while
// the shared indoor environment remains at the much lower cabin exposure.
function cabinetFinish(noise:T.Texture,kind:'walnut'|'brass'|'niello') {
  return new T.ShaderMaterial({uniforms:{grain:{value:noise},kind:{value:kind==='walnut'?0:kind==='brass'?1:2}},vertexShader:vertex,fragmentShader:`
    varying vec3 p,n;varying vec2 st;uniform sampler2D grain;uniform int kind;
    void main(){
      vec3 N=normalize(n),V=normalize(cameraPosition-p),R=reflect(-V,N);
      vec3 L=normalize(vec3(-.35,.86,.58));
      float u=atan(p.x,p.z)/6.283185+.5;
      float shade=clamp(.48+.62*dot(L,N),.12,1.2);
      float warp=texture2D(grain,vec2(u*1.8,p.y*.036)).r;
      float figure=texture2D(grain,vec2(u*.16+warp*.04,p.y*.043+warp*.057)).g;
      float fiber=texture2D(grain,vec2(u*.49,p.y*.16+figure*.083)).r;
      float sheen=pow(max(0.,dot(R,normalize(vec3(-.32,.77,.55)))),20.)+
        .78*pow(max(0.,dot(R,normalize(vec3(.88,.32,-.4)))),15.);
      float stripe=pow(max(0.,R.y),8.)+.34*pow(max(0.,R.x),14.);
      vec3 c;
      if(kind==0){
        float vessels=.5+.5*sin(p.y*46.+warp*4.1+figure*4.6+2.1*sin(u*32.));
        float figureMix=clamp(.52*figure+.26*fiber+.14*vessels,0.,1.);
        c=mix(vec3(.020,.008,.003),vec3(.182,.067,.026),figureMix);
        float groove=.18*exp(-abs(p.y+3.16)*25.)+.23*exp(-abs(p.y+1.32)*29.);
        c*=shade*(.73+.25*fiber)*(1.-groove);
        c+=vec3(.56,.34,.18)*(sheen*.49+stripe*.080);
      }else if(kind==1){
        float brush=texture2D(grain,p.xy*vec2(.017,.22)+p.z*.012).g;
        c=mix(vec3(.070,.039,.012),vec3(.40,.238,.079),shade*.73+brush*.12);
        c*=.74+.26*abs(R.y);
        c+=vec3(1.63,1.15,.59)*(sheen*.88+stripe*.54);
        c+=vec3(.24,.23,.16)*pow(1.-max(0.,dot(N,V)),3.);
      }else{
        float hatch=pow(.5+.5*sin(u*5100.+p.y*42.),3.);
        c=mix(vec3(.014,.015,.013),vec3(.083,.064,.029),hatch*.59+fiber*.18)*shade;
        c+=vec3(.22,.14,.06)*(sheen*.6+stripe*.09);
      }
      // The convex upper bead catches the long softbox. The undercut immediately
      // below it is occluded by the overhanging wood and its rolled brass lip.
      float bead=(p.y+1.09)/.21,reveal=(p.y+1.60)/.18;
      c*=1.+.44*exp(-bead*bead)-.205*exp(-reveal*reveal);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
}

function keyShape() {
  const shape=new T.Shape();
  shape.moveTo(.04,-.22);shape.bezierCurveTo(.39,-.28,.47,-.50,.62,-.81);
  shape.bezierCurveTo(.85,-1.35,1.53,-1.33,1.65,-.82);
  shape.bezierCurveTo(1.78,-.44,1.43,-.21,1.47,0);
  shape.bezierCurveTo(1.43,.21,1.78,.44,1.65,.82);
  shape.bezierCurveTo(1.53,1.33,.85,1.35,.62,.81);
  shape.bezierCurveTo(.47,.50,.39,.28,.04,.22);shape.closePath();
  for(const side of [-1,1]){
    const hole=new T.Path();hole.absellipse(1.15,side*.75,.30,.33,0,tau,true,side*.2);shape.holes.push(hole);
  }
  return shape;
}

const plateCopy:Record<Locale,string>={en:'KYNVIO · AURORA ORBIT',zh:'KYNVIO · 极光轨道'};
function namePlate() {
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;
  const g=canvas.getContext('2d')!,texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const redraw=(lang:Locale,newYear:boolean)=>{
    g.fillStyle='#212323';g.fillRect(0,0,768,128);
    const brass=g.createLinearGradient(0,0,0,128);brass.addColorStop(0,'#bf8f51');brass.addColorStop(.42,'#fae7b7');brass.addColorStop(1,'#a77c45');
    g.strokeStyle=brass;g.lineWidth=4;g.strokeRect(5,5,758,118);g.lineWidth=1;g.strokeRect(12,12,744,104);
    g.fillStyle=brass;g.textAlign='center';g.textBaseline='middle';
    g.font=(lang==='zh'?'500 61px "Songti SC",serif':'58px Georgia,serif');
    g.fillText(newYear?t(lang,'card.newYear'):plateCopy[lang],384,66,704);texture.needsUpdate=true;
  };
  const mesh=new T.Mesh(new T.PlaneGeometry(3.91,.65),new T.MeshBasicMaterial({map:texture}));
  mesh.position.set(0,-3.67,9.78);mesh.name='Enamel edition plate';
  return {mesh,redraw};
}

export function clockworkBase(noise:T.Texture) {
  const s=new Workshop(),keyParts=new Workshop();
  const oak=cabinetFinish(noise,'walnut'),brass=cabinetFinish(noise,'brass'),onyx=cabinetFinish(noise,'niello');
  const step:[number,number][]=[[0,-5.43],[1,-5.43],[1.12,-5.26],[2.70,-5.20],[2.98,-5.01],[5.25,-4.93],[5.62,-4.72],[8.72,-4.60],[9.05,-4.49],[9.66,-4.46],[9.94,-4.31],[10.03,-4.16],[10.03,-4.06],[9.91,-4.0],[9.82,-3.96],[9.8,-3.81],[9.75,-3.76],[9.72,-3.33],[9.55,-3.18],[9.22,-3.13],[9.06,-3.01],[9.02,-2.91],[8.85,-2.86],[8.74,-2.73],[8.74,-1.74],[8.83,-1.68],[8.95,-1.62],[9.08,-1.53],[9.12,-1.43],[8.94,-1.35],[9.04,-1.28],[9.53,-1.21],[9.60,-1.10],[9.51,-1.01],[9.50,-.85],[9.67,-.76],[9.67,-.69],[9.55,-.62],[9.73,-.56],[9.83,-.47],[9.87,-.32],[0,-.32]];
  s.part('French-polished stepped walnut case',lathe(step,112),oak,[0,0,0]);
  for(const [r,y,g] of [[1.13,-5.26,.052],[2.98,-5.05,.074],[9.96,-4.05,.039],[9.77,-3.78,.047],[9.53,-3.19,.033],[8.76,-2.83,.05],[8.82,-1.72,.048],[9.58,-1.09,.043],[9.60,-.70,.041],[9.82,-.49,.043]]){
    s.ring('Polished bead and fillet',brass,[0,y,0],r,g,[Math.PI/2,0,0],112);
  }
  s.part('Engine-turned niello frieze',lathe([[8.72,-2.77],[8.80,-2.72],[8.80,-1.81],[8.73,-1.76]],112),onyx,[0,0,0]);
  for(let i=0;i<192;i++){
    const a=i*tau/192,x=Math.sin(a)*9.85,z=Math.cos(a)*9.85;
    s.box('Reeded brass edge',brass,[x,-3.93,z],[.061,.20,.066],[0,a,.0]);
  }
  for(let i=0;i<32;i++){
    const a=i*tau/32,ox=Math.sin(a)*8.84,oz=Math.cos(a)*8.84;
    const at=(dx:number,y:number):XYZ=>[ox+dx*Math.cos(a),y,oz-dx*Math.sin(a)];
    const sz=i%2?.23:.31;
    for(const side of [-1,1]){
      s.rod('Pierced lozenge escutcheon',brass,at(0,-2.26+sz),at(side*sz*.91,-2.26),.029,5);
      s.rod('Pierced lozenge escutcheon',brass,at(side*sz*.91,-2.26),at(0,-2.26-sz),.029,5);
    }
    s.oval('Rivet',brass,[ox,-2.26,oz],[.055,.055,.055],[0,0,0],6);
  }
  const badge=new Workshop(), medalY=-2.24;
  badge.drum('Snowflake bezel',onyx,[0,medalY,8.88],.64,.71,.19,[Math.PI/2,0,0],32);
  badge.ring('Polished bezel',brass,[0,medalY,9.0],.64,.052);
  badge.part('Eight point compass rose',extrude(starShape(.72,8,.43),.10,.012),brass,[0,medalY,9.01]);
  for(let i=0;i<8;i++){
    const a=i*tau/8,tip=(d:number,tangent=0):XYZ=>[Math.sin(a)*d+Math.cos(a)*tangent,medalY+Math.cos(a)*d-Math.sin(a)*tangent,9.135];
    badge.rod('Raised snowflake ray',brass,tip(.09),tip(.67),.034,7);
    for(const side of [-1,1])badge.rod('Snowflake side vein',brass,tip(.41),tip(.51,.12*side),.024,6);
  }
  badge.oval('Central cabochon',brass,[0,medalY,9.15],[.13,.13,.071],[0,0,0],14);
  const root=s.build('Lathe-turned walnut mechanical plinth'),front=badge.build('Octagonal escutcheon');
  const plate=namePlate();front.add(plate.mesh);front.rotation.y=.10;root.add(front);
  for(const [x,r,h] of [[0,.53,.19],[.20,.38,.22],[.57,.205,.60],[1.01,.26,.16],[1.20,.18,.28]]){
    keyParts.drum('Winding arbor collar',brass,[x,0,0],r,r*.94,h,[0,0,Math.PI/2],24);
  }
  keyParts.part('Pierced butterfly winding bow',extrude(keyShape(),.15,.044),brass,[1.23,0,-.075]);
  for(const face of [-1,1])for(const side of [-1,1]){
    keyParts.part('Rolled eyelet rim',new T.TorusGeometry(.327,.027,6,36),brass,
      [2.38,side*.75,face*.109],[0,0,side*.20],[.91,1.03,1]);
  }
  const key=keyParts.build('Turnable winding key');key.position.set(8.58,-2.23,.45);key.rotation.x=.20;root.add(key);
  return {root,key,setPlate:plate.redraw};
}

function roomPainting() {
  const c=document.createElement('canvas');c.width=1536;c.height=256;
  const g=c.getContext('2d')!, random=seededRandom(39);
  const grad=g.createLinearGradient(0,0,0,256);
  grad.addColorStop(0,'#55321b');grad.addColorStop(.21,'#835328');grad.addColorStop(.68,'#a2632d');grad.addColorStop(1,'#35251c');
  g.fillStyle=grad;g.fillRect(0,0,1536,256);
  for(let i=0;i<88;i++){
    const x=random()*c.width;g.fillStyle='rgba(39,23,16,.32)';g.fillRect(x,12,1+2*random(),213);
  }
  for(let i=0;i<12;i++){
    const x=32+i*125, y=82+random()*44;
    const light=g.createRadialGradient(x,y,1,x,y,68);
    light.addColorStop(0,'rgba(255,197,93,.98)');light.addColorStop(.20,'rgba(255,174,65,.6)');light.addColorStop(1,'rgba(236,130,37,0)');
    g.fillStyle=light;g.fillRect(x-70,y-70,140,140);
    g.fillStyle='#ffdfa0';g.beginPath();g.moveTo(x-6,y-12);g.lineTo(x+7,y-12);g.lineTo(x+13,y+5);g.lineTo(x-13,y+5);g.fill();
    g.fillStyle='#5a361d';g.fillRect(x-1,y+6,3,57);g.fillRect(x-21,y+64,46,6);
    const shelf=x+24;g.fillStyle='#3e2e23';g.fillRect(shelf,y+23,34,4);g.fillRect(shelf,y+44,34,4);
    for(let j=0;j<7;j++){g.fillStyle=['#783a29','#4b4432','#9b7745'][j%3];g.fillRect(shelf+j*4,y+9+random()*5,3,14);}
  }
  // Backlit objects break up the window bands as the camera moves around the room.
  for(let i=0;i<8;i++){
    const x=i*195+55,h=56+random()*30;
    const light=g.createRadialGradient(x,166,0,x,166,h*.94);
    light.addColorStop(0,'rgba(255,181,72,.90)');light.addColorStop(.41,'rgba(239,131,37,.44)');light.addColorStop(1,'rgba(202,101,37,0)');
    g.fillStyle=light;g.fillRect(x-h,75,2*h,174);
    if(i%3===0){
      const px=x+24;
      for(let j=0;j<8;j++){
        const a=j/8;
        g.fillStyle=j%2?'#3b3c28':'#354432';g.beginPath();g.moveTo(px,121+55*a);
        g.lineTo(px+8+13*a,139+54*a);g.lineTo(px-8-13*a,141+54*a);g.closePath();g.fill();
      }
      for(let j=0;j<34;j++){const yy=random();g.fillStyle='#f1c073';g.fillRect(px+(random()-.5)*yy*37,134+yy*54,1.4,1.6);}
    }else{
      g.fillStyle='#573624';g.fillRect(x+2,169,46,4);g.fillRect(x+8,173,3,31);g.fillRect(x+39,173,3,31);
      for(let j=0;j<5;j++){g.fillStyle=j%2?'#73503a':'#4d4637';g.fillRect(x+20,166-j*2.5,14+j%2*3,2);}
    }
  }
  for(let i=0;i<730;i++){
    g.fillStyle='rgba(255,226,149,'+random()*.29+')';g.fillRect(random()*c.width,random()*c.height,1+random()*2,1);
  }
  const map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;return map;
}
const architecture=(color:string)=>new T.MeshBasicMaterial({color});

export function luminousCabin(noise:T.Texture,lampTint:T.Color) {
  const s=new Workshop(), oak=architecture('#4e3221'), gold=cabinetFinish(noise,'brass');
  const stone=architecture('#686660'),slate=architecture('#403f3c'),snow=architecture('#a1b4bf'),lamp=architecture('#ffdc95');
  const amber=new T.MeshBasicMaterial({map:roomPainting(),color:'#fff5d7'});
  const footprint=4.18,wall=1.72,dome=3.43, y0=.16;
  const glazed=new T.Mesh(new T.CylinderGeometry(3.63,3.63,2.32,48,1,true),amber);glazed.position.y=1.35;
  s.drum('Granite foundation',stone,[0,-.015,0],4.36,4.42,.38,[0,0,0],64);
  s.drum('Pitched walnut upstand',oak,[0,.32,0],4.24,4.28,.37,[0,0,0],64);
  const glassMat=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:vertex,uniforms:{grain:{value:noise}},fragmentShader:`
    varying vec3 p,n;varying vec2 st;uniform sampler2D grain;
    void main(){
      vec3 N=normalize(n),V=normalize(cameraPosition-p),R=reflect(-V,N);
      float a=atan(p.x,p.z);
      float light=.5+.5*cos(a*6.+.4);float lamp=exp(-abs(p.y-1.65)*.72)*(.36+.54*light);
      float frost=texture2D(grain,vec2(st.x*1.2,st.y*.6)).g;
      float pool=exp(-length((p.xz-vec2(-1.9,2.6))*.66));
      vec3 pane=mix(vec3(.052,.071,.074),vec3(.52,.213,.039),lamp*.88+.25*pool);
      pane+=vec3(.32,.15,.034)*smoothstep(.42,.82,frost)*lamp;
      float refl=pow(max(0.,dot(R,normalize(vec3(-.65,.75,.25)))),10.);
      pane+=vec3(.23,.30,.32)*refl*.83;
      float facing=abs(dot(N,V));float facade=smoothstep(2.15,3.95,p.y);
      pane+=vec3(.41,.19,.035)*pool;
      float opacity=.070+.23*facade+.29*pow(1.-facing,2.)+.29*refl;
      gl_FragColor=vec4(pane,opacity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const cap=new T.Mesh(new T.SphereGeometry(1,56,17,0,tau,0,Math.PI/2),glassMat);
  cap.scale.set(footprint,dome,footprint);cap.position.y=wall+y0;cap.renderOrder=1;
  const ceiling=new T.ShaderMaterial({side:T.BackSide,uniforms:{grain:{value:noise}},vertexShader:vertex,fragmentShader:`
    varying vec3 p,n;varying vec2 st;uniform sampler2D grain;
    void main(){
      float u=atan(p.x,p.z);
      float bounce=exp(-abs(p.y-2.)*1.25)*(.42+.58*pow(.5+.5*cos(u*3.+.62),2.));
      vec3 wood=mix(vec3(.046,.020,.009),vec3(.30,.127,.044),bounce);
      float grainNoise=texture2D(grain,vec2(u*.28,.05*p.y)).r;
      gl_FragColor=vec4(wood*(.77+.36*grainNoise),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const soffit=new T.Mesh(new T.SphereGeometry(1,40,10,0,tau,0,Math.PI/2),ceiling);
  soffit.position.y=wall+y0;soffit.scale.set(4.05,dome-.08,4.05);
  const filaments=architecture('#ffe1a2'),body=architecture('#785139');
  for(let i=0;i<11;i++){
    const angle=i*tau/11+.14;
    const x=Math.cos(angle)*3.54,z=Math.sin(angle)*3.54;
    s.rod('Pendant cord',body,[x,3.68,z],[x,2.42,z],.025,5);
    s.drum('Bronze lamp cone',gold,[x,2.34,z],.06,.27,.23,[0,0,0],12);
    s.oval('Opal pendant',filaments,[x,2.22,z],[.17,.135,.17],[0,0,0],10);
  }
  s.rod('Chandelier suspension',gold,[0,5.22,0],[0,3.69,0],.037);
  s.ring('Brass chandelier ring',gold,[0,3.5,0],.83,.045,[Math.PI/2,0,0],28);
  for(let j=0;j<7;j++){
    const x=.81*Math.cos(j*tau/7),z=.81*Math.sin(j*tau/7);
    s.rod('Chandelier spoke',gold,[0,3.7,0],[x,3.48,z],.025,6);
    s.oval('Milk glass globe',filaments,[x,3.57,z],[.105,.147,.105],[0,0,0],9);
  }
  for(let i=0;i<16;i++){
    const a=tau*i/16;
    const pt=(th:number):T.Vector3=>new T.Vector3(Math.sin(a)*footprint*Math.cos(th),wall+y0+dome*Math.sin(th),Math.cos(a)*footprint*Math.cos(th));
    const b=pt(0);s.rod('Bent walnut window stile',oak,[b.x,.42,b.z],[b.x,b.y,b.z],.095,7);
    const points=Array.from({length:13},(_,k)=>pt(k*Math.PI/24));
    const spline=new T.CatmullRomCurve3(points);
    s.part('Laminated observatory rafter',new T.TubeGeometry(spline,12,.097,6,false),oak,[0,0,0]);
    for(const th of [0,.41,.87]){
      const p=pt(th);s.oval('Brass arch saddle',gold,[p.x,p.y,p.z],[.13,.133,.131],[0,0,0],7);
    }
  }
  for(const theta of [0,.41,.87,1.38]){
    const r=footprint*Math.cos(theta),y=wall+y0+dome*Math.sin(theta);
    s.ring('Structural glazing rail',oak,[0,y,0],r,.073,[Math.PI/2,0,0],64);
    s.ring('Brass cap flashing',gold,[0,y+.031,0],r+.033,.021,[Math.PI/2,0,0],64);
  }
  s.ring('Eave flashing',gold,[0,.45,0],4.20,.045,[Math.PI/2,0,0],64);
  s.drum('Lantern finial',gold,[0,5.36,0],.10,.32,.19);
  // Arched vestibule and glazed walnut door, facing the winding bow's three-quarter view.
  const portal=new Workshop();
  const arch=(r:number,h:number)=>{const sh=new T.Shape();sh.moveTo(-r,0);sh.lineTo(r,0);sh.lineTo(r,h);sh.absarc(0,h,r,0,Math.PI,false);sh.closePath();return sh;};
  portal.part('Stepped entry archivolt',extrude(arch(.89,1.39),.48,.041),oak,[0,.18,3.92]);
  portal.part('Door brass reveal',extrude(arch(.76,1.35),.026,.015),gold,[0,.20,4.46]);
  portal.part('Enamel door jamb',extrude(arch(.70,1.32),.04,.023),oak,[0,.21,4.51]);
  const doorLight=new T.ShaderMaterial({uniforms:{lampTint:{value:lampTint}},vertexShader:vertex,fragmentShader:`
    varying vec3 p,n;varying vec2 st;uniform vec3 lampTint;
    void main(){
      float core=exp(-length((st-vec2(-.11,.84))*vec2(2.4,1.6)));
      float fluted=.50+.5*sin(st.x*28.+sin(st.y*6.2));
      vec3 tint=mix(vec3(.22,.079,.014),vec3(1.21,.54,.12),core*(.88+.12*fluted));
      gl_FragColor=vec4(tint*lampTint,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  portal.part('Lamplit entry lights',extrude(arch(.52,1.32),.015,.003),doorLight,[0,.29,4.57]);
  portal.box('Entry kick panel',oak,[0,.55,4.60],[1.06,.49,.04]);
  portal.box('Door meeting rail',oak,[0,1.45,4.60],[.045,1.52,.05]);
  portal.box('Transom rail',oak,[0,1.59,4.60],[1.05,.060,.053]);
  portal.oval('Door pull',gold,[.36,.9,4.66],[.046,.046,.035]);
  for(let k=0;k<4;k++){
    const z=4.36+k*.31;
    portal.box('Frosted stair riser',stone,[0,.085-k*.10,z],[2.15+k*.27,.20,.45],[0,0,0],.041);
    portal.box('Snow on stone tread',snow,[0,.19-k*.10,z],[2.16+k*.27,.031,.43],[0,0,0],.012);
  }
  for(const side of [-1,1]){
    portal.box('Door lantern',lamp,[side*.97,1.21,4.05],[.20,.32,.17],[0,0,0],.028);
    portal.drum('Lantern brass cap',gold,[side*.97,1.41,4.05],.032,.17,.11,[0,Math.PI/4,0],4);
    portal.drum('Lantern base',gold,[side*.97,1.00,4.05],.14,.05,.10,[0,Math.PI/4,0],4);
  }
  const rng=seededRandom(9);
  for(let row=0;row<11;row++)for(let j=0;j<3;j++){
    const x=1.93+(j-1)*.22+(row%2)*.04;
    s.box('Chimney fieldstone',rng()>.43?slate:stone,[x,3.98+row*.185,-.57],[.215,.177,.54],[0,.042*rng(),0],.026);
  }
  s.box('Chimney coping',slate,[1.95,5.93,-.57],[.91,.15,.77],[0,0,0],.04);
  s.drum('Pot collar',gold,[1.95,6.06,-.57],.22,.26,.13);
  s.drum('Clay chimney pot',slate,[1.95,6.24,-.57],.19,.22,.33);
  s.ring('Pot lip',stone,[1.95,6.41,-.57],.21,.053,[Math.PI/2,0,0]);
  const house=s.build('Lamplit observatory');house.add(cap,soffit,glazed);
  const front=portal.build('Carved vestibule');front.rotation.y=.12;house.add(front);
  return house;
}
