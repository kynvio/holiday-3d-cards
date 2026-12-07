import * as T from 'three';
import { Workshop,lathe,extrude,seededRandom,type XYZ } from '../../engine/geometry';
import { t } from '../../config/i18n';
import type {InteractableHit,SceneBuildContext} from '../../engine/types';
import {marinePainting,stockingYarn,texture,type InteriorPalette} from './interior-surfaces';
import {hangWatchInstruments} from './watch-instruments';

function arch(width:number,height:number){
  const r=width/2,s=new T.Shape();
  s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,height-r);s.absarc(0,height-r,r,0,Math.PI,false);s.closePath();return s;
}
function bracketLamp(w:Workshop,m:InteriorPalette,x:number,y:number,z:number){
  w.box('mounting escutcheon',m.iron,[x,y+.07,z-.13],[.17,.33,.047],[0,0,0],.02);
  w.rod('sconce hook',m.brass,[x,y+.21,z-.12],[x,y+.28,z+.095],.022);
  w.part('caged lantern opal',lathe([[.045,-.13],[.095,-.09],[.10,.055],[.071,.13],[.044,.14]],16),m.lamp,[x,y,z+.1]);
  for(const h of [-.142,.0,.148])w.ring('lantern guard',m.iron,[x,y+h,z+.1],h===0?.107:.093,.01,[Math.PI/2,0,0],18);
  w.drum('reflector cap',m.brass,[x,y+.175,z+.1],.066,.125,.052,[0,0,0],18);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;w.rod('iron cage upright',m.iron,[x+.097*Math.sin(a),y-.138,z+.1+.097*Math.cos(a)],[x+.095*Math.sin(a),y+.145,z+.1+.095*Math.cos(a)],.006,5);
  }
}
function blanket(){
  const nx=23,nz=18,verts:number[]=[],uv:number[]=[],inds:number[]=[];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/nz,f=Math.max(0,(v-.61)/.39);
    verts.push((u-.5)*.86, .51-f*.34+.015*Math.sin(u*42+v*3)+.014*Math.sin(v*25+u*5), -.28+Math.min(v,.64)*.92+.055*Math.sin(f*Math.PI*.56)+.02*Math.sin(u*39)*f);
    uv.push(u,v);
    if(i<nx&&j<nz){const a=j*(nx+1)+i;inds.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(inds);g.computeVertexNormals();return g;
}
function daybed(ctx:SceneBuildContext,m:InteriorPalette,hits:InteractableHit[]){
  const w=new Workshop(),rng=seededRandom(34);
  for(let j=0;j<5;j++){
    const x=(j-2)*.53, z=.064*(j-2)**2;
    w.box('curved walnut pedestal',m.wood,[x,.18,z-.13],[.56,.34,.72],[0,-.10*(j-2),0],.024);
    w.box('cushioned upholstered seat',m.fleece,[x,.421,z-.14],[.58,.17,.74],[0,-.10*(j-2),0],.075);
    w.box('seat front moulding',m.trim,[x,.29,z+.232],[.54,.038,.028],[0,-.10*(j-2),0],.008);
    w.box('chamfered foot panel',m.trim,[x,.166,z+.236],[.43,.163,.019],[0,-.10*(j-2),0],.012);
    w.box('locker panel',m.wood,[x,.166,z+.247],[.399,.14,.009],[0,-.10*(j-2),0]);
    w.oval('button pull',m.brass,[x,.189,z+.265],[.027,.029,.014],[0,0,0],7);
  }
  const art=marinePainting();
  w.part('oil painting of the winter cutter',new T.PlaneGeometry(.99,.67),art,[.12,2.02,-.51],[0,0,0]);
  for(const d of [-1,1]){
    w.box('carved gilded surround',m.trim,[.12+d*.536,2.02,-.519],[.10,.87,.073],[0,0,0],.019);
    w.box('carved gilded surround',m.trim,[.12,2.02+d*.384,-.514],[1.06,.096,.078],[0,0,0],.019);
    w.rod('gilt inner fillet',m.brass,[.12+d*.505,1.677,-.475],[.12+d*.505,2.363,-.475],.009);
    w.rod('gilt inner fillet',m.brass,[-.385,2.02+d*.348,-.475],[.625,2.02+d*.348,-.475],.009);
  }
  bracketLamp(w,m,1.12,2.11,-.42);
  const railY=1.47;
  w.rod('stocking rail',m.brass,[-1.14,railY,-.45],[1.23,railY,-.45],.027);
  for(const x of [-1.15,1.24]){w.oval('rail finial',m.brass,[x,railY,-.45],[.044,.044,.044]);w.rod('rail bracket',m.brass,[x,railY,-.62],[x,railY,-.45],.024);}
  for(let j=0;j<3;j++){
    const x=(j-1)*.43+.36, s=new T.Shape();
    s.moveTo(-.098,0);s.lineTo(.096,0);s.lineTo(.09,-.245);s.quadraticCurveTo(.09,-.31,-.016,-.344);s.lineTo(-.182,-.385);s.quadraticCurveTo(-.29,-.385,-.252,-.304);s.lineTo(-.108,-.234);s.closePath();
    const knitted=extrude(s,.042,.013),points=knitted.getAttribute('position'),uv=knitted.getAttribute('uv');
    for(let v=0;v<points.count;v++)uv.setXY(v,(points.getX(v)+.28)/.40,(points.getY(v)+.40)/.42);
    w.part('hanging knitted Christmas stocking',knitted,stockingYarn(j,m),[x,1.392,-.42],[0,0,(j-1)*.08]);
    w.box('cabled wool stocking cuff',m.fleece,[x,1.378,-.385],[.226,.07,.062],[0,0,(j-1)*.08],.015);
    w.rod('stocking loop',m.paper,[x+.073,1.405,-.41],[x+.07,railY,-.45],.009);
  }
  for(let i=0;i<72;i++){
    const x=-1.24+i*.035;w.oval('evergreen sprig',m.pine,[x,railY+.075+rng()*.054,-.46],[.079,.024,.039],[0,0,-.6+rng()*1.2],5);
    if(i%3===0)w.oval('winter holly berry',m.red,[x,railY+.07,-.402],[.022,.023,.022],[0,0,0],5);
  }
  const group=w.build('built-in watchkeeper’s daybed');group.position.set(-3.38,0,.20);group.rotation.y=Math.PI/2;
  const pads:{object:T.Group;compression:number}[]=[];
  for(let i=0;i<3;i++){
    const piece=new Workshop(),x=(i-1)*.61;
    piece.box('stuffed cushion', [m.plaid,m.embroidered,m.knit][i],[0,.202,0],[.57,.42,.235],[-.18,0,(i-1)*.11],.10);
    const pad=piece.build('buttoned cushion');pad.position.set(x,.48,-.27+.12*Math.abs(i-1));group.add(pad);
    const state={object:pad,compression:0};pads.push(state);
    hits.push({id:'cushion-'+i,object:pad,labelKey:'hit.cushion',onInteract(){state.compression=1;ctx.audio.play('step');}});
  }
  const throwGroup=new T.Group(),throwMesh=new T.Mesh(blanket(),m.knit);throwGroup.add(throwMesh);throwGroup.position.x=.69;group.add(throwGroup);
  const fringe=new Workshop();
  for(let j=0;j<37;j++){
    const x=(j/36-.5)*.84,z=.346+.016*Math.sin(j);
    fringe.rod('hand-knotted wool fringe',j%3?m.knit:m.fleece,[x,.166,z],[x+.012*Math.sin(j),.083+.02*rng(),z+.008],.006,4);
  }
  throwGroup.add(fringe.build('knitted tassels'));
  const attr=throwMesh.geometry.getAttribute('position') as T.BufferAttribute,rest=attr.array.slice();
  let dent=0,previous=0,centerX=0,centerZ=0;
  const local=new T.Vector3();
  hits.push({id:'throw',object:throwGroup,labelKey:'hit.cushion',onInteract(p){local.copy(p);throwGroup.worldToLocal(local);centerX=local.x;centerZ=local.z;dent=1;}});
  return {group,update(dt:number){
    for(const v of pads){v.compression*=Math.exp(-dt*5.2);v.object.scale.set(1+.06*v.compression,1-.29*v.compression,1+.08*v.compression);}
    if(dent>0||previous>0){dent*=Math.exp(-dt*5.1);if(dent<.008)dent=0;
      for(let i=0;i<attr.count;i++){const dx=rest[3*i]-centerX,dz=rest[3*i+2]-centerZ;attr.setY(i,rest[3*i+1]-.093*dent*Math.exp(-23*(dx*dx+dz*dz)));}
      attr.needsUpdate=true;previous=dent;
    }
  }};
}
function rearHatch(m:InteriorPalette,ctx:SceneBuildContext,hits:InteractableHit[]){
  const w=new Workshop(),rng=seededRandom(65);
  w.part('riveted bulkhead casing',extrude(arch(1.17,2.23),.105,.018),m.iron,[0,0,0]);
  w.part('brass weather seal',extrude(arch(1.073,2.165),.061,.012),m.brass,[0,.032,.108]);
  w.part('inset ocean green hatch',extrude(arch(.965,2.105),.038,.011),m.pine,[0,.063,.172]);
  for(const sign of [-1,1]){
    for(let i=0;i<7;i++)w.drum('bulkhead rivet',m.brass,[sign*.55,.18+i*.219,.106],.018,.018,.013,[Math.PI/2,0,0],8);
    w.box('applied raised hatch moulding',m.trim,[sign*.419,.81,.216],[.022,1.36,.028]);
  }
  for(const h of [.22,.91,1.47])w.box('brass door band',m.trim,[0,h,.221],[.824,.048,.029],[0,0,0],.008);
  w.ring('winter wreath vine',m.pine,[0,1.735,.259],.256,.052,[0,0,0],26);
  for(let i=0;i<47;i++){
    const a=i*.556,rr=.24+rng()*.035;
    w.oval('balsam and bay leaf',m.pine,[rr*Math.cos(a),1.735+rr*Math.sin(a),.281],[.068,.025,.034],[.05,.08,a+.56],6);
    if(i%2===0)w.oval('holly pomes',m.red,[.247*Math.cos(a),1.735+.247*Math.sin(a),.319],[.021,.021,.021],[0,0,0],6);
  }
  w.oval('silk wreath bow',m.red,[-.041,1.98,.32],[.07,.044,.027],[0,0,.32]);
  w.oval('silk wreath bow',m.red,[.041,1.98,.32],[.07,.044,.027],[0,0,-.32]);
  const hatch=w.build('bronze storm hatch');hatch.position.set(.77,0,3.82);hatch.rotation.y=Math.PI+.19;
  const wheelKit=new Workshop();
  wheelKit.ring('bronze locking wheel',m.brass,[0,0,0],.183,.023,[0,0,0],32);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;wheelKit.rod('cast wheel spoke',m.brass,[0,0,-.018],[.173*Math.cos(a),.173*Math.sin(a),0],.014);
  }
  wheelKit.drum('hexagonal hub',m.trim,[0,0,-.01],.05,.055,.092,[Math.PI/2,0,0],6);
  const wheel=wheelKit.build('hatch lock');wheel.position.set(0,1.015,.291);hatch.add(wheel);
  let target=0;
  hits.push({id:'hatch',object:hatch,labelKey:'hit.hatch',onInteract(){target+=Math.PI*.72;ctx.audio.play('tick');ctx.notify('nav.toAtelier',{label:t(ctx.locale,'nav.go'),onClick:()=>ctx.navigateScene('atelier')});}});
  return {hatch,update(dt:number){wheel.rotation.z=T.MathUtils.damp(wheel.rotation.z,target,6,dt);}};
}
function reflectedEmbers() {
  // Varnished deck timber stretches the three tongues longitudinally and breaks up their edges.
  const map=texture(96,192,(c,w,h)=>{
    const pixels=c.createImageData(w,h);
    const tongues=[-.16,.03,.19];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=(i+.5)/w*2-1,v=(j+.5)/h,spread=.34+.33*v;
      const cross=u/spread, halo=Math.exp(-cross*cross*1.8);
      let streak=0;
      for(const tongue of tongues){
        const d=(u-tongue-.02*Math.sin(13*v+tongue*18))/(.079+.12*v);
        streak+=Math.exp(-d*d);
      }
      const grain=.75+.14*Math.sin(84*u+4*v)+.11*Math.sin(121*u-3*v);
      const energy=grain*(.55*halo+.40*streak)*(1-v)**1.65;
      const k=(j*w+i)*4;
      pixels.data[k]=246; pixels.data[k+1]=144+25*streak/(1+streak);
      pixels.data[k+2]=62; pixels.data[k+3]=255*Math.min(1,energy);
    }
    c.putImageData(pixels,0,0);
  });
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
  const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:.27,blending:T.AdditiveBlending,depthWrite:false});
  const pool=new T.Mesh(new T.PlaneGeometry(.92,1.38),mat);
  pool.name='ember reflection on oiled planks';
  pool.rotation.x=-Math.PI/2;
  pool.position.set(0,.009,.34+1.38/2);
  pool.userData.wireSkip=true;
  pool.renderOrder=2;
  return pool;
}
function stove(m:InteriorPalette) {
  const w=new Workshop();
  w.box('slate hearth',m.iron,[0,.040,.065],[.81,.08,.68],[0,0,0],.028);
  for(const x of [-.23,.23])for(const z of [-.14,.14])w.rod('splayed stove foot',m.iron,[x*1.16,.065,z*1.24],[x,.211,z],.041);
  w.part('potbelly cast iron',lathe([[.01,.16],[.237,.16],[.293,.23],[.332,.37],[.33,.56],[.283,.70],[.306,.737],[.324,.767],[.285,.80],[.167,.807]],24),m.iron,[0,0,0]);
  w.part('arched fire door',extrude(arch(.365,.357),.05,.015),m.trim,[0,.281,.275]);
  w.part('recessed stove glass',extrude(arch(.308,.303),.018,.004),m.ink,[0,.30,.334]);
  for(const x of [-.10,.10])w.rod('cast window guard',m.iron,[x,.311,.378],[x,.556,.378],.008);
  for(const y of [.237,.70,.768])w.ring('cast iron ribs',m.trim,[0,y,0],y>.5?.30:.286,.010,[Math.PI/2,0,0],30);
  w.drum('riveted enamel flue',m.iron,[0,2.18,-.066],.082,.088,2.81,[0,0,0],14);
  w.rod('flue elbow',m.iron,[0,3.546,-.066],[0,3.805,-.292],.088,14);
  w.drum('flue wall collar',m.trim,[0,3.805,-.281],.126,.13,.031,[Math.PI/2,0,0],16);
  for(const y of [.843,1.63,2.57,3.49])w.drum('stovepipe connector',m.trim,[0,y,-.066],.094,.094,.034,[0,0,0],14);
  const flame=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:{value:0}},
    vertexShader:'varying vec2 st; void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 st; uniform float clock;
    void main(){float fire=0.;for(int i=0;i<5;i++){float k=float(i);float x=.11+.19*k+.042*sin(st.y*7.+clock*2.+k*4.);float h=.47+.27*sin(k*3.+clock*1.7);float f=1.-smoothstep(.01,.135*(1.-st.y)+.018,abs(st.x-x));fire=max(fire,f*(1.-smoothstep(h-.19,h+.10,st.y)));}float emb=(1.-smoothstep(.01,.23,st.y))*.75; gl_FragColor=vec4(mix(vec3(1.5,.115,.015),vec3(2.,.94,.24),fire*(1.-st.y)),max(fire,emb));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
  const group=w.build('cast iron keeper’s stove');group.position.set(-.93,0,3.74);group.rotation.y=Math.PI-.18;
  const f=new T.Mesh(new T.PlaneGeometry(.271,.238),flame);f.position.set(0,.431,.366);f.userData.wireSkip=true;group.add(f);
  const light=new T.PointLight('#ffae6a',1.72,4.5);light.position.set(0,.73,.80);group.add(light);
  const embers=reflectedEmbers();group.add(embers);
  return {group,light,update(time:number){
    const flicker=Math.sin(time*5.1);
    flame.uniforms.clock.value=time;light.intensity=1.72+.12*flicker;
    embers.material.opacity=.27+.016*flicker;
  }};
}

export function buildQuarters(ctx:SceneBuildContext,m:InteriorPalette){
  const group=new T.Group(),interactables:InteractableHit[]=[];
  const sofa=daybed(ctx,m,interactables),hatch=rearHatch(m,ctx,interactables),fire=stove(m);
  group.add(sofa.group,hatch.hatch,fire.group,...hangWatchInstruments(m));
  const w=new Workshop(),rng=seededRandom(398);
  for(const x of [-.65,.65])w.box('library cabinet stile',m.wood,[x,1.02,0],[.065,1.99,.36],[0,0,0],.015);
  for(const y of [.148,.675,1.16,1.65,1.98]){
    w.box('bookcase shelf',m.wood,[0,y,0],[1.42,.061,.42],[0,0,0],.017);
    w.box('shelf brass stringer',m.trim,[0,y,.21],[1.42,.021,.017]);
  }
  for(let tier=0;tier<3;tier++)for(let j=0;j<10;j++){
    const x=-.56+j*.116,h=.245+.12*rng(),base=[.18,.706,1.19][tier],mat=[m.plaid,m.knit,m.wood,m.pine][Math.floor(rng()*4)];
    w.box('bound navigation log',mat,[x,base+h*.5,.035],[.072+rng()*.029,h,.27],[0,0,.075*Math.sin(j+tier)]);
    for(const u of [.075,h-.087])w.box('gilt spine band',m.brass,[x,base+u,.175],[.068,.009,.012]);
  }
  for(let j=0;j<3;j++){w.drum('archived film can',m.iron,[-.38+j*.31,1.765,0],.123,.123,.065,[Math.PI/2,0,0],16);w.ring('film can rolled rim',m.trim,[-.38+j*.31,1.765,.034],.11,.009,[0,0,0],16);}
  const library=w.build('sea logs and archived film');library.position.set(-2.12,0,3.08);library.rotation.y=Math.PI-.56;group.add(library);
  const v=new Workshop();
  v.box('gramophone console',m.wood,[0,.41,0],[.89,.74,.54],[0,0,0],.032);
  for(const dx of [-.33,.33])v.box('brass inlaid cupboard',m.trim,[dx*.55,.39,.277],[.30,.54,.027],[0,0,0],.014);
  v.box('record player plinth',m.trim,[0,.815,0],[.77,.094,.46],[0,0,0],.028);
  v.drum('lacquer disc',m.ink,[-.10,.873,.014],.187,.187,.012);
  for(const r of [.067,.090,.138,.174])v.ring('record groove',m.iron,[-.10,.882,.014],r,.0018,[Math.PI/2,0,0],24);
  v.drum('paper record label',m.red,[-.1,.882,.014],.05,.05,.006);
  v.rod('pivoting tonearm',m.brass,[.20,.932,-.133],[.001,.902,.089],.013);
  const gram=v.build('vinyl player');gram.position.set(2.29,0,2.76);gram.rotation.y=Math.PI+.67;group.add(gram);
  let newYear=false;
  interactables.push({id:'vinyl',object:gram,labelKey:'hit.vinyl',onInteract(){ctx.audio.toggleCarols(newYear?['auld']:['wish','silent']);ctx.audio.play('tick');}});
  return {group,interactables,fireLight:fire.light,setNewYearMode(v:boolean){newYear=v;},update(dt:number,time:number){sofa.update(dt);hatch.update(dt);fire.update(time);}};
}
