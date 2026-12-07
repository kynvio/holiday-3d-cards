import * as T from 'three';
import { Workshop, disposeGeometryTree, lathe, seededRandom, type XYZ } from '../../engine/geometry';
import { t } from '../../config/i18n';
import type { LampTone, Locale, PostcardPayload, RuntimeState, SceneBuildContext, InteractableHit } from '../../engine/types';
import { brushPainting, interiorFinishes, lanternPaper, letterPaper } from './interior-finishes';
import { andon, board, library, scrollPanel, shell, shoji, stand } from './interior-joinery';
import { bonsai, flowerVase, rearGallery } from './interior-ornaments';

function incenseWisp(){
  const geo=new T.PlaneGeometry(.46,1.05);
  const mat=new T.ShaderMaterial({
    uniforms:{uTime:{value:0},uStrength:{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform float uTime,uStrength;
    void main(){float y=vUv.y;float x=(vUv.x-.50)*2.;
    float drift=sin(y*8.-uTime*1.2)*(.035+.18*y)+sin(y*17.-uTime)*(.015+.11*y);
    float spread=.011+.07*y;float strand=exp(-pow((x-drift)/spread,2.));
    float twin=exp(-pow((x-drift-.11*y*sin(y*12.+uTime)) / (spread*1.5),2.));
    float a=(.26*strand+.13*twin)*(1.-y)*smoothstep(0.,.06,y)*(.77+.75*uStrength);
    gl_FragColor=vec4(vec3(.71,.66,.55),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`
  });
  const mesh=new T.Mesh(geo,mat);mesh.userData.wireframeMode='skip';return {mesh,mat};
}
function contactShadows(){
  const c=document.createElement('canvas');c.width=c.height=128;const p=c.getContext('2d')!;
  const grad=p.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'rgba(35,24,18,.63)');grad.addColorStop(.39,'rgba(35,24,18,.38)');grad.addColorStop(1,'rgba(35,24,18,0)');
  p.fillStyle=grad;p.fillRect(0,0,128,128);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const a=new Workshop();
  for(const [x,z,w,h,y] of [[3.65,-2.48,3.18,1.95,.055],[-3.61,-3.20,3.46,1.56,.055],[4.1,-3.96,2.10,1.29,.009],[-3.56,4.39,3.4,1.30,.009],[3.28,4.37,3.13,1.62,.009],[1.8,3.27,1.55,1.34,.055]]){
    a.part('furniture contact shadow',new T.PlaneGeometry(w,h),mat,[x,y,z],[-Math.PI/2,0,0]);
  }
  const group=a.build('contact shadows');group.userData.wireframeMode='skip';return group;
}
export function createInterior(ctx:SceneBuildContext){
  const group=new T.Group();group.name='Alpine timber tea room';
  const detail=new T.Group();detail.name='tea room furnishings';detail.userData.interiorDetail=true;group.add(detail);
  const m=interiorFinishes(),structure=new Workshop(),set=new Workshop(),rear=new Workshop();
  shell(structure,m);rearGallery(rear,m,structure);
  const timber=structure.build('cedar shell and tatami');
  for(const plank of timber.children)plank.castShadow=true;
  group.add(timber);
  detail.add(rear.build('back wall shimenawa and tea utensils'));
  const screens=[shoji(m),shoji(m)],outerScreens=[shoji(m),shoji(m)];
  for(let i=0;i<2;i++){
    const side=i===0?-1:1;
    screens[i].position.set(side*3.398,0,-4.86);
    outerScreens[i].position.set(side*4.742,0,-5.045);
    group.add(screens[i],outerScreens[i]);
  }
  library(set,m);
  stand(set,m,-3.75,-3.24,2.77,.83,.65);
  andon(set,m,-3.92,-3.02,.65,1.04);
  flowerVase(set,m,[-3.49,.652,-3.54]);
  // Separately stacked writing leaves and their indigo-stitched covers.
  const r=seededRandom(744);
  for(let j=0;j<3;j++){
    set.drum('rolled paper',m.paper,[-2.81,.73+j*.063,-3.47],.064,.064,.64,[0,0,Math.PI/2],13);
    set.drum('hollow paper roll',m.clay,[-2.484,.73+j*.063,-3.47],.03,.03,.006,[0,0,Math.PI/2],11);
  }
  for(const side of [-1,1])board(set,m.wood,[-4.30+side*.78,1.97,-4.48],[.09,3.67,.09]);
  set.box('alcove plaster',m.plaster,[-4.32,1.96,-4.52],[1.54,3.69,.08]);
  const inkViews=[brushPainting(false),brushPainting(true)],scroll=scrollPanel(m,inkViews[0]);
  scroll.group.position.set(-4.25,3.75,-4.32);scroll.group.rotation.y=.06;detail.add(scroll.group);
  const incense=new Workshop();
  incense.part('bronze tripod belly',lathe([[.10,.07],[.18,.08],[.232,.17],[.236,.24],[.207,.30],[.179,.31],[.18,.336],[.185,.34]],20),m.brass,[0,0,0]);
  incense.part('pierced censer lid',lathe([[.19,.329],[.20,.343],[.16,.365],[.133,.401],[.086,.426],[.043,.438]],20),m.clay,[0,0,0]);
  incense.oval('censer finial',m.brass,[0,.448,0],[.047,.041,.047],[0,0,0],9);
  for(let j=0;j<10;j++){
    const a=j*2*Math.PI/10;incense.oval('vent',m.ink,[.143*Math.sin(a),.386,.143*Math.cos(a)],[.015,.015,.014],[0,0,0],5);
  }
  for(let j=0;j<3;j++){const a=j*Math.PI*2/3;incense.rod('tripod foot',m.brass,[.155*Math.sin(a),.135,.155*Math.cos(a)],[.177*Math.sin(a),.01,.177*Math.cos(a)],.026,8);}
  for(const x of [-.234,.234])incense.ring('cast handle',m.brass,[x,.245,0],.069,.019,[0,0,0],12);
  const censer=incense.build('bronze censer');censer.position.set(-3.13,.65,-3.08);detail.add(censer);
  const smoke=incenseWisp();smoke.mesh.position.set(-3.13,1.62,-3.08);detail.add(smoke.mesh);

  stand(set,m,3.62,-2.47,2.46,1.30,.45);
  set.box('xuan paper and felt',m.paper,[3.89,.459,-2.31],[1.69,.012,.98],[0,.012,0]);
  for(const x of [2.79,3.09])set.rod('brush rack legs',m.brass,[x,.46,-2.49],[x,.58,-2.49],.017,6);
  set.rod('lacquered brush rest',m.lacquer,[2.75,.58,-2.49],[3.14,.58,-2.49],.022,8);
  for(let i=0;i<2;i++){
    set.rod('bamboo brush',m.clay,[2.83+i*.14,.596,-2.75],[2.88+i*.14,.53,-2.21],.018,8);
    set.drum('brush hair',m.ink,[2.88+i*.14,.524,-2.15],.018,0,.14,[Math.PI*.45,0,0],10);
  }
  set.drum('cinnabar seal paste',m.lacquer,[4.42,.50,-2.65],.131,.125,.087,[0,0,0],18);
  set.drum('vermilion paste',m.vermilion,[4.42,.545,-2.65],.111,.111,.006,[0,0,0],18);
  set.box('carved seal stone',m.ceramic,[4.41,.534,-2.34],[.104,.156,.105],[0,.32,0],.012);
  const letter=letterPaper(ctx.postcard,ctx.locale);
  const folded=new Workshop();
  folded.box('rear fold',m.paper,[0,.227,-.095],[.82,.46,.018],[-.35,0,0]);
  const card=folded.build('folding ink postcard');
  const leaf=new T.Mesh(new T.PlaneGeometry(.87,.46),letter.mat);leaf.rotation.x=-.263;leaf.position.set(0,.226,.028);card.add(leaf);
  card.position.set(3.72,.46,-2.67);card.rotation.y=-.22;detail.add(card);
  stand(set,m,4.15,-3.91,1.88,.86,.63);
  const pine=bonsai(m);pine.group.position.set(4.12,.63,-3.95);pine.group.rotation.y=-.15;detail.add(pine.group);
  detail.add(set.build('writing table, andon, plum and book alcove'),contactShadows());

  const cushionKit=new Workshop();
  cushionKit.box('zabuton woven envelope',m.pine,[0,.115,0],[1.19,.22,.94],[0,0,0],.089);
  for(const x of [-.53,.53])for(const z of [-.40,.4])cushionKit.rod('silk tassel',m.clay,[x,.119,z],[x*1.14,.057,z*1.17],.012,6);
  cushionKit.oval('silk button',m.brass,[0,.223,0],[.035,.009,.035],[0,0,0],7);
  const cushion=cushionKit.build('zabuton');cushion.position.set(1.78,.049,3.24);cushion.rotation.y=.24;detail.add(cushion);
  const gram=new Workshop();
  gram.box('music box cabinet',m.wood,[0,.115,0],[.90,.23,.66],[0,0,0],.026);
  gram.box('ebonized deck',m.blackwood,[0,.24,0],[.83,.037,.59],[0,0,0],.016);
  const record=new Workshop();
  record.drum('shellac record',m.ink,[-.07,.274,0],.261,.261,.024,[0,0,0],24);
  for(let j=0;j<4;j++)record.ring('record grooves',m.lacquer,[-.07,.288,0],.152+j*.023,.0025,[Math.PI/2,0,0],28);
  record.drum('paper record label',m.clay,[-.07,.288,0],.088,.088,.004,[0,0,0],20);
  const disc=record.build('shellac disc');
  gram.rod('tonearm',m.brass,[.27,.321,-.19],[.18,.327,.095],.014,8);
  gram.rod('pickup',m.brass,[.18,.327,.095],[.096,.298,.11],.015,8);
  gram.drum('tonearm pivot',m.brass,[.27,.283,-.19],.036,.044,.075,[0,0,0],12);
  const phonograph=gram.build('phonograph');phonograph.position.set(2.82,.741,4.27);phonograph.add(disc);detail.add(phonograph);
  const bellKit=new Workshop();
  bellKit.rod('chime suspension',m.brass,[0,0,0],[0,-.23,0],.009,6);
  bellKit.part('bronze windbell',lathe([[.117,-.40],[.126,-.386],[.109,-.34],[.091,-.276],[.042,-.248],[.018,-.229]],16),m.brass,[0,0,0]);
  bellKit.rod('clapper',m.brass,[0,-.39,0],[0,-.50,0],.008,6);
  bellKit.box('paper wind catcher',m.ivory,[0,-.66,0],[.080,.31,.008],[0,-.18,.13]);
  const bell=bellKit.build('furin');bell.position.set(.83,3.30,4.65);detail.add(bell);

  const lamps=[lanternPaper(false),lanternPaper(true)],lanterns:T.Group[]=[];
  for(let i=0;i<3;i++){
    const s=new Workshop(),length=.45+(i===1?0:.15);
    s.rod('hanging cord',m.blackwood,[0,0,0],[0,-length,0],.013,6);
    s.part('ribbed washi lantern',lathe([[.10,-.49],[.195,-.454],[.257,-.37],[.291,-.256],[.28,-.138],[.235,-.061],[.144,-.012],[.116,0]],20),lamps[i%2],[0,-length,0]);
    for(const y of [0,-.49])s.drum('lantern cap',m.lacquer,[0,y-length,0],.135,.135,.04,[0,0,0],14);
    s.rod('silk tassel',m.vermilion,[0,-.5-length,0],[0,-.72-length,0],.017,7);
    for(let j=0;j<6;j++)s.rod('tassel fringe',m.vermilion,[0,-.65-length,0],[(r()-.5)*.052,-.86-length,(r()-.5)*.04],.006,5);
    const lamp=s.build('eave lantern');lamp.position.set([-2.06,.23,2.16][i],3.90,-5.41);group.add(lamp);lanterns.push(lamp);
  }
  const key=new T.PointLight('#ffc493',11.0,7.4,2);key.position.set(-3.85,1.57,-2.87);
  const deskLight=new T.PointLight('#ffd2ad',9.5,6.15,2);deskLight.position.set(3.64,2.48,-3.03);
  const rearLight=new T.PointLight('#ffc78e',11,6,2);rearLight.position.set(3.85,1.91,3.76);
  detail.add(key,deskLight,rearLight);

  const hits:InteractableHit[]=[];
  function hit(id:string,object:T.Object3D,action:()=>void,labelKey='hit.'+id){hits.push({id,object,labelKey,onInteract:action});}
  let slider=0,slideGoal=0,smokeBoost=0,paint=0,scrollSwing=0,treeSwing=0,compression=0,bellSwing=0;
  let year=false,payload=ctx.postcard,locale=ctx.locale,starHeight=0;
    const slide=()=>{slideGoal=1-slideGoal;ctx.audio.play('drawer');ctx.requestShadowUpdate();};
  [...screens,...outerScreens].forEach((screen,i)=>hit('shoji-'+i,screen,slide,'hit.shoji'));
  hit('incense',censer,()=>{smokeBoost=1;ctx.audio.play('bell');});
  hit('scroll',scroll.group,()=>{paint=1-paint;scroll.mat.map=inkViews[paint];scroll.mat.emissiveMap=inkViews[paint];scrollSwing=1;ctx.audio.play('drawer');});
  lanterns.forEach((lamp,i)=>hit(i?'lantern-'+i:'lanterns',lamp,()=>{ctx.toggleGravity();ctx.audio.play('bell');},'hit.lanterns'));
  hit('star',pine.origami,()=>{ctx.toggleGravity();ctx.audio.play('bell');});
  hit('tree',pine.group,()=>{treeSwing=1;ctx.audio.play('bell');});
  hit('postcard',card,()=>ctx.openPostcard(),'hud.postcard');
  hit('cushion',cushion,()=>{compression=1;ctx.audio.play('step');});
  hit('vinyl',phonograph,()=>{const current=ctx.audio.getCarol();ctx.audio.music(current==='silent'?'auld':current==='auld'?'jingle':current==='jingle'?'wish':'silent');});
  function ringDoor(){bellSwing=1;ctx.audio.play('bell');ctx.notify('nav.toRooftop',{label:t(locale,'nav.go'),onClick:()=>ctx.navigateScene('rooftop')});}
  hit('door',bell,ringDoor);
  const pick=new T.Mesh(new T.BoxGeometry(3.09,3.73,.11),new T.MeshBasicMaterial({visible:false}));
  pick.position.set(0,1.87,4.84);pick.userData.wireframeMode='skip';detail.add(pick);hit('exit-lattice',pick,ringDoor,'nav.toRooftop');
  return {
    group,hits,
    update(dt:number,elapsed:number,state:RuntimeState){
      slider=T.MathUtils.damp(slider,slideGoal,4.3,dt);
      // Each inner leaf overlaps a fixed outer leaf in a separate groove.
      screens[0].position.x=-3.398-slider*1.25;screens[1].position.x=3.398+slider*1.25;
      for(let i=0;i<3;i++)lanterns[i].rotation.z=.027*Math.sin(elapsed*.81+i*2.1)+.014*Math.sin(elapsed*1.27+i*.7);
      smokeBoost=Math.max(0,smokeBoost-dt*.42);smoke.mat.uniforms.uTime.value=elapsed;smoke.mat.uniforms.uStrength.value=smokeBoost;
      key.intensity=11+smokeBoost*1.55;
      scrollSwing=Math.max(0,scrollSwing-dt*.79);scroll.group.rotation.z=scrollSwing*.043*Math.sin((1-scrollSwing)*12);
      treeSwing=Math.max(0,treeSwing-dt*.58);pine.group.rotation.z=treeSwing*.095*Math.sin((1-treeSwing)*20);
      pine.chimes.position.y=-treeSwing*.28*Math.abs(Math.sin((1-treeSwing)*9));
      starHeight=T.MathUtils.damp(starHeight,state.gravity?1:0,3.3,dt);pine.origami.position.y=starHeight*(.13+.045*Math.sin(elapsed*2.1));
      compression=Math.max(0,compression-dt*1.28);cushion.scale.y=1-.39*Math.sin(compression*Math.PI)*compression;
      bellSwing=Math.max(0,bellSwing-dt*.63);bell.rotation.z=bellSwing*.31*Math.sin((1-bellSwing)*19.2);
    },
    setLampTone(tone:LampTone){const c=tone==='amber'?'#ffffff':tone==='champagne'?'#fff3dd':'#c7e2eb';for(const lamp of lamps)lamp.emissive.set(c);},
    setNewYearMode(enabled:boolean){year=enabled;lamps[0].emissiveIntensity=enabled?1.23:1.02;lamps[1].emissiveIntensity=enabled?1.36:1.17;letter.draw(payload,locale,year);},
    updatePostcardTexture(next:PostcardPayload,lang:Locale){payload=next;locale=lang;letter.draw(next,lang,year);},
    dispose(){disposeGeometryTree(group);for(const image of inkViews)image.dispose();}
  };
}
