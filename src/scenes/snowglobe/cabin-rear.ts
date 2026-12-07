import * as T from 'three';
import { Workshop,extrude,lathe,type XYZ } from '../../engine/geometry';
import { t } from '../../config/i18n';
import type { InteractableHit,SceneBuildContext } from '../../engine/types';
import type { CabinMaterials } from './cabin-materials';
import { foliage,lantern,sweep } from './cabin-craft';

function arch(s:Workshop,m:T.Material,width:number,crown:number,z:number,depth:number){
  const r=width*.5,sh=new T.Shape();sh.moveTo(-r,0);sh.lineTo(r,0);sh.lineTo(r,crown);sh.absarc(0,crown,r,0,Math.PI,false);sh.closePath();
  const g=extrude(sh,depth,.016),p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getY(i)*.85,p.getX(i)*1.3);
  s.part('arched walnut door',g,m,[0,0,z]);
}
function doorFrame(s:Workshop,m:T.Material,r:number,y:number,z:number,gauge:number){
  const pts:XYZ[]=[[-r,.025,z],[-r,y*.5,z],[-r,y,z]];
  for(let i=1;i<=20;i++){const a=Math.PI*(1-i/20);pts.push([Math.cos(a)*r,y+r*Math.sin(a),z]);}
  pts.push([r,y*.5,z],[r,.025,z]);s.part('carved archivolt',sweep(pts,gauge,8,32),m,[0,0,0]);
}
function makeDoor(m:CabinMaterials){
  const s=new Workshop();
  arch(s,m.bark,1.94,1.88,-.125,.12);arch(s,m.wood,1.69,1.87,-.01,.064);
  for(const [r,z,w] of [[.963,.018,.055],[.881,.059,.043],[.819,.065,.017],[.767,.068,.012]])doorFrame(s,r>.84?m.wood:m.brass,r,1.88,z,w);
  for(const x of [-.347,.347])for(const y of [.51,1.28]){
    const w=.575,h=.59;
    s.box('raised panel',m.bark,[x,y,.071],[w,h,.033],[0,0,0],.026);
    s.box('panel floating centre',m.wood,[x,y,.094],[w-.064,h-.061,.034],[0,0,0],.028);
  }
  s.box('meeting stile',m.wood,[0,.90,.092],[.041,1.79,.042]);
  [-.63,.63].forEach(x=>{
    s.part('lozenge lock plate',lathe([[.041,0],[.053,.012],[.041,.022]],8),m.brass,[x,1.00,.09],[Math.PI/2,0,0],[1,1,1.9]);
    s.oval('brass handle',m.brass,[x,1,.156],[.05,.05,.054],[0,0,0],10);
    for(const y of [.34,1.52])s.box('strap hinge',m.iron,[x,y,.108],[.24,.038,.019]);
  });
  const cy=1.94,cz=.146;
  s.ring('willow wreath',m.bark,[0,cy,cz],.338,.052,[0,0,0],36);
  foliage(s,m,t=>[.346*Math.sin(t*2*Math.PI),cy+.346*Math.cos(t*2*Math.PI),cz+.033*Math.sin(t*28)],158,.111);
  // Overlapping, folding ivy blades keep the wreath's silhouette broken against
  // dark walnut. Their raised midribs catch the wall sconces at different angles.
  const leafVertices:number[]=[],leafUv:number[]=[];
  for(let i=0;i<142;i++){
    const a=i*2.39996,t=i/142,rr=.330+.024*Math.cos(i*1.39);
    const x=rr*Math.sin(a),y=cy+rr*Math.cos(a),z=.20+.025*Math.cos(i*2.13);
    const turn=a+.70*Math.sin(i*4.27),len=.076+.041*Math.sin(i*.43)**2;
    const dx=Math.cos(turn)*len,dy=Math.sin(turn)*len,wx=-dy*.29,wy=dx*.29;
    const at=(u:number,v:number,depth:number):XYZ=>[x+u*dx+v*wx,y+u*dy+v*wy,z+len*depth];
    const p=at(0,0,0),mid=at(.56,0,.31),left=at(.41,-1,.08),right=at(.35,1,.12),tip=at(1.11,0,.11);
    leafVertices.push(...p,...left,...mid,...mid,...left,...tip,...p,...mid,...right,...mid,...tip,...right);
    for(let j=0;j<4;j++)leafUv.push(0,t,.5,1,1,0);
  }
  const leaves=new T.BufferGeometry();leaves.setAttribute('position',new T.Float32BufferAttribute(leafVertices,3));
  leaves.setAttribute('uv',new T.Float32BufferAttribute(leafUv,2));leaves.computeVertexNormals();
  s.part('overlapping ivy leaves',leaves,m.pine,[0,0,0]);
  for(let i=0;i<6;i++){
    const a=i*2.399;
    s.oval('golden wreath nut',m.brass,[.34*Math.sin(a),cy+.34*Math.cos(a),cz+.1],[.027,.037,.023],[0,0,a],8);
  }
  for(const x of [-1,1]){
    s.oval('velvet bow',m.berry,[x*.087,cy+.34,.247],[.125,.048,.047],[0,.0,-x*.35],9);
    s.box('ribbon pendant',m.berry,[x*.047,cy+.24,.223],[.046,.18,.011],[0,0,-x*.3]);
  }
  return s.build('paneled double arch with winterberry wreath');
}
function floorLamp(s:Workshop,m:CabinMaterials,x:number,z:number){
  s.part('fluted floor lamp standard',lathe([[0,0],[.25,0],[.26,.035],[.21,.073],[.115,.10],[.088,.13],[.063,.23],[.039,.27],[.025,1.24],[.067,1.31],[.094,1.36],[.052,1.42],[.047,1.55]],16),m.brass,[x,0,z]);
  const g=new T.CylinderGeometry(.185,.33,.39,48,1,true),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i));const r=1+.037*Math.cos(24*a);p.setX(i,p.getX(i)*r);p.setZ(i,p.getZ(i)*r);}
  g.computeVertexNormals();s.part('pleated linen shade',g,m.wax,[x,1.60,z]);
  for(const [rr,y] of [[.187,1.795],[.332,1.405]])s.ring('hand-bound shade rim',m.brass,[x,y,z],rr,.009,[Math.PI/2,0,0],32);
}
function display(m:CabinMaterials){
  const s=new Workshop();
  s.box('display cabinet back',m.wood,[0,.945,-.17],[1.25,1.87,.10]);
  for(const x of [-.62,.62])s.box('cabinet side',m.wood,[x,.95,0],[.065,1.88,.42]);
  for(const [y,w] of [[.09,1.43],[.19,1.32],[.56,1.30],[1.00,1.30],[1.51,1.31],[1.91,1.42],[1.97,1.35]]){
    s.box('cabinet molding',m.wood,[0,y,0],[w,.065,.46],[0,0,0],.015);
    if(y>.5)s.box('shelf gilded edge',m.brass,[0,y-.013,.236],[w-.05,.009,.010]);
  }
  for(const x of [-.54,.54])s.box('glazed side stile',m.brass,[x,1.04,.217],[.018,1.62,.018]);
  for(const x of [-.305,.305])s.box('low cabinet doors',m.wood,[x,.354,.185],[.58,.26,.066],[0,0,0],.024);
  for(let i=0;i<9;i++){
    const x=-.50+i*.092,h=.25+.071*Math.cos(i*7);
    s.box('clothbound album',i%3===0?m.berry:i%3===1?m.pine:m.bark,[x,.598+h*.5,.043],[.080,h,.23],[0,0,i%3*.032]);
    s.box('gold stamp on book spine',m.brass,[x,.67,.162],[.061,.012,.005]);
  }
  const gx=-.27;
  s.part('atlas turned pedestal',lathe([[.12,0],[.13,.027],[.072,.044],[.041,.111],[.07,.13]],12),m.brass,[gx,1.036,.04]);
  s.oval('celestial globe',m.pine,[gx,1.30,.04],[.148,.148,.148],[0,0,0],14);
  s.ring('oblique meridian',m.brass,[gx,1.30,.04],.17,.015,[0,.21,-.32],24);
  for(const a of [0,.88,1.85])s.ring('globe longitude',m.brass,[gx,1.30,.04],.149,.004,[0,a,-.32],16);
  const cx=.27;
  s.box('vintage camera leather shell',m.iron,[cx,1.15,.034],[.32,.205,.15],[0,0,0],.022);
  s.box('camera metal shoulder',m.brass,[cx,1.245,.034],[.33,.041,.158],[0,0,0],.012);
  s.drum('camera brass lens mount',m.brass,[cx-.019,1.15,.137],.078,.082,.081,[Math.PI/2,0,0],16);
  s.drum('camera objective',m.iron,[cx-.019,1.15,.187],.068,.071,.039,[Math.PI/2,0,0],16);
  s.box('rangefinder',m.cream,[cx+.10,1.236,.119],[.044,.023,.01]);
  s.part('stoneware vase',lathe([[.1,0],[.13,.045],[.135,.13],[.083,.20],[.052,.22],[.06,.27],[.047,.27]],16),m.cream,[-.29,1.545,0]);
  lantern(s,m,[.30,1.545,.012],.246);
  const glass=new T.Mesh(new T.PlaneGeometry(1.16,1.28),m.glass);
  glass.position.set(0,1.245,.234);glass.userData.wireframeMode='skip';
  const g=s.build('glazed walnut collection case');g.add(glass);return g;
}
function listeningCorner(m:CabinMaterials){
  const s=new Workshop();s.box('phonograph cabinet',m.wood,[0,.443,0],[1.13,.75,.59],[0,0,0],.035);
  for(const x of [-.45,.45])for(const z of [-.21,.21])s.drum('cabinet bun foot',m.bark,[x,.068,z],.066,.076,.12,[0,0,0],10);
  s.box('floating cornice',m.wood,[0,.832,0],[1.22,.077,.67],[0,0,0],.022);
  for(const x of [-.27,.27]){
    s.box('cabinet front panel',m.bark,[x,.453,.30],[.489,.60,.039],[0,0,0],.023);
    for(let i=0;i<6;i++)s.box('reeded speaker grille',m.wood,[x-.169+i*.068,.449,.330],[.024,.51,.015]);
  }
  s.box('turntable plinth',m.bark,[-.09,.919,.035],[.73,.093,.46],[0,0,0],.022);
  s.drum('platter',m.brass,[-.14,.975,.030],.186,.188,.018,[0,0,0],28);
  for(let i=0;i<4;i++)s.box('record sleeve',i%2?m.pine:m.berry,[.37,.89+i*.016,-.049],[.30,.014,.295],[0,.08*i,0]);
  const group=s.build('walnut gramophone console');
  const deck=new Workshop();deck.drum('vinyl LP',m.iron,[0,.0,0],.18,.18,.009,[0,0,0],36);
  for(const radius of [.085,.124,.153,.173])deck.ring('pressed record groove',m.bark,[0,.0052,0],radius,.0009,[Math.PI/2,0,0],32);
  deck.drum('printed paper label',m.berry,[0,.006,0],.057,.057,.001,[0,0,0],16);
  deck.box('label cartouche',m.cream,[.014,.007,.021],[.039,.001,.008]);
  deck.drum('spindle',m.brass,[0,.009,0],.004,.004,.018,[0,0,0],8);
  const vinyl=deck.build('rotating record');vinyl.position.set(-.14,.987,.030);group.add(vinyl);
  const a=new Workshop();a.part('S bend tonearm',sweep([[0,0,0],[-.025,.03,.069],[-.111,.029,.118],[-.124,.024,.18]],.012,6,10),m.brass,[0,0,0]);
  a.box('pickup cartridge',m.iron,[-.126,.015,.184],[.033,.025,.049]);a.oval('counterweight',m.iron,[.014,.015,-.029],[.027,.025,.045],[0,0,0],8);
  const arm=a.build('spring tonearm');arm.position.set(.115,1.008,-.118);group.add(arm);
  return {group,vinyl,arm};
}

export function makeRear(ctx:SceneBuildContext,m:CabinMaterials){
  const group=new T.Group();group.name='south gallery';group.rotation.y=Math.PI;group.position.z=4.12;
  const door=makeDoor(m);group.add(door);
  const b=new Workshop();b.part('cast door bell',lathe([[.029,-.004],[.029,-.021],[.056,-.043],[.066,-.119],[.090,-.163],[.089,-.18],[.071,-.178]],16),m.brass,[0,0,0]);
  b.oval('bell clapper',m.brass,[0,-.171,0],[.026,.027,.026],[0,0,0],8);
  const bell=b.build('bell swung on yoke');bell.position.set(.515,1.70,.172);door.add(bell);
  const deck=listeningCorner(m);deck.group.position.set(1.98,0,.717);deck.group.rotation.y=-.53;group.add(deck.group);
  const cabinet=display(m);cabinet.position.set(-1.95,0,.676);cabinet.rotation.y=.54;group.add(cabinet);
  const s=new Workshop();floorLamp(s,m,2.69,1.39);
  for(const side of [-1,1]){
    const x=side*1.229,z=.20;
    s.drum('sconce backplate',m.brass,[x,1.82,z],.087,.11,.03,[Math.PI/2,0,0],12);
    s.part('curved sconce arm',sweep([[x,1.8,z],[x,1.72,z+.06],[x,1.73,z+.16],[x,1.85,z+.20]],.019,6,9),m.brass,[0,0,0]);
    lantern(s,m,[x,1.842,z+.203],.265);
  }
  group.add(s.build('floor lamp and wall sconces'));
  const lamp=new T.PointLight(0xffc88a,5.3,5.8,2);lamp.position.set(2.69,1.55,1.59);group.add(lamp);
  const sconces=new T.PointLight(0xffc18a,3.6,4.2,2);sconces.position.set(-.49,2.07,1.15);group.add(sconces);
  let bellTime=4,velocity=0;
  const hits:InteractableHit[]=[
    {id:'door-bell',object:door,labelKey:'hit.door',onInteract(){
      bellTime=0;ctx.audio.play('bell');ctx.notify('nav.toExpress',{label:t(ctx.locale,'nav.go'),onClick:()=>ctx.navigateScene('express')});
    }},
    {id:'record-player',object:deck.group,labelKey:'hit.vinyl',onInteract(){ctx.audio.toggleCarols(['silent','jingle','wish']);}}
  ];
  return {group,hits,lights:[lamp,sconces],update(dt:number){
    bellTime=Math.min(4,bellTime+dt);
    bell.rotation.z=Math.sin(bellTime*14)*Math.exp(-3.4*bellTime)*.48;
    const f=1-Math.exp(-4.4*dt),on=ctx.audio.isPlaying();
    velocity+=((on?3.51:0)-velocity)*f;
    deck.vinyl.rotation.y+=velocity*dt;deck.arm.rotation.y+=((on?.27:-.24)-deck.arm.rotation.y)*f;
    deck.arm.rotation.x+=((on?.02:-.14)-deck.arm.rotation.x)*f;
  }};
}
