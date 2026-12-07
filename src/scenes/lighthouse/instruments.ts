import * as T from 'three';
import {Workshop,lathe,type XYZ} from '../../engine/geometry';
import {createStationery} from '../../engine/procedural-textures';
import type {SceneBuildContext,InteractableHit,CollisionBox,PostcardPayload,Locale} from '../../engine/types';
import {starChart,type InteriorPalette} from './interior-surfaces';

const horizontal:XYZ=[-Math.PI/2,0,0];
export function buildInstruments(ctx:SceneBuildContext,m:InteriorPalette){
  const body=new Workshop(),interactables:InteractableHit[]=[];
  const [x,z]=[2.75,-.2],surface=.94;
  body.box('beveled walnut chart table',m.wood,[x,.881,z],[.96,.115,2.02],[0,0,0],.035);
  body.box('brass lip under walnut top',m.trim,[x,.82,z],[.9,.023,1.97]);
  for(const dx of [-.35,.35])for(const dz of [-.84,.84]){
    body.part('turned table leg',lathe([[.076,.01],[.086,.054],[.053,.09],[.051,.21],[.08,.25],[.073,.30],[.048,.33],[.073,.48],[.071,.66],[.086,.72],[.082,.81]],12),m.wood,[x+dx,0,z+dz]);
    body.drum('brass foot',m.brass,[x+dx,.029,z+dz],.075,.082,.050,[0,0,0],12);
  }
  for(const sign of [-1,1])body.box('carcass and edge rails',m.wood,[x+.015,.526,z+sign*.405],[.77,.57,.045]);
  body.box('drawer cavity',m.ink,[x+.318,.551,z],[.05,.53,.81]);
  const chart=starChart();
  body.part('unrolled copperplate star chart',new T.PlaneGeometry(.61,1.03),chart,[x+.012,surface+.001,z-.37],horizontal);
  for(const dz of [-.875,.15])body.drum('rolled parchment map edge',m.paper,[x+.014,surface+.042,z+dz],.041,.04,.64,[0,0,Math.PI/2],16);
  const scope:XYZ=[x+.13,surface+.325,z-.77];
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;body.rod('table telescope tripod',m.brass,[scope[0]+.103*Math.sin(a),surface,scope[2]+.103*Math.cos(a)],scope,.012,6);
  }
  body.rod('brass scope barrel',m.brass,[scope[0]-.15,scope[1]-.03,scope[2]+.05],[scope[0]+.19,scope[1]+.10,scope[2]-.058],.037,12);
  const pos:XYZ=[x+.15,1.48,z-.30];
  body.rod('fixed yoke neck',m.brass,[pos[0],1.155,pos[2]],[pos[0],1.247,pos[2]],.036,12);
  for(let i=0;i<14;i++){const a=Math.PI+i*Math.PI/14,b=a+Math.PI/14;body.rod('fixed meridian cradle',m.trim,[pos[0]+.279*Math.cos(a),pos[1]+.279*Math.sin(a),pos[2]],[pos[0]+.279*Math.cos(b),pos[1]+.279*Math.sin(b),pos[2]],.014,6);}
  body.part('instrument pedestal',lathe([[.158,0],[.173,.025],[.165,.046],[.083,.059],[.044,.09],[.035,.19],[.063,.219],[.058,.24]],20),m.brass,[pos[0],surface,pos[2]]);
  body.rod('tilted polar axis',m.brass,[pos[0]-.093,pos[1]-.25,pos[2]],[pos[0]+.093,pos[1]+.25,pos[2]],.011);
  body.oval('orrery central sun',m.lamp,pos,[.07,.07,.07]);
  const group=body.build('navigator’s chart table');
  const axles:T.Object3D[]=[];
  const instrument=new T.Group();instrument.position.set(...pos);group.add(instrument);
  for(let i=0;i<3;i++){
    const w=new Workshop(),r=.207+.028*i;
    w.ring('calibrated brass zodiac band',m.brass,[0,0,0],r,.012,[0,0,0],38);
    w.ring('inner edge of engraved meridian',m.trim,[0,0,0],r-.018,.007,[0,0,0],38);
    for(let j=0;j<48;j++){
      const a=j*Math.PI/24,rr=r-(j%4?.012:.024);
      w.rod('engraved graduation',m.brass,[rr*Math.cos(a),rr*Math.sin(a),.004],[r*Math.cos(a),r*Math.sin(a),.004],.0023,3);
    }
    const axle=w.build('gimballed bronze meridian');axle.rotation.set(.52*i,.3+i*.91,i*.34);instrument.add(axle);axles.push(axle);
  }
  let spin=0,turns=0;
  interactables.push({id:'armillary',object:instrument,labelKey:'hit.armillary',onInteract(){
    spin=5.5;ctx.audio.play('tick');ctx.audio.play('bell');
    if(++turns===2)ctx.unlockStamp('stamp.lighthouse');
  }});
  const stationery=createStationery('lighthouse',ctx.postcard,ctx.locale);
  const bottle=new Workshop(),bx=2.75,bz=.36;
  const glass=new T.MeshPhysicalMaterial({color:'#ddd5b5',metalness:.10,roughness:.13,transparent:true,opacity:.17,depthWrite:false,side:T.FrontSide});
  bottle.part('thick handblown bottle',lathe([[.001,0],[.157,0],[.17,.026],[.175,.07],[.171,.34],[.154,.405],[.087,.463],[.066,.48],[.064,.54],[.084,.55],[.082,.58],[.054,.58]],32),glass,[bx,surface,bz]);
  bottle.ring('rolled glass foot',m.trim,[bx,surface+.015,bz],.151,.009,[Math.PI/2,0,0]);
  bottle.ring('neck binding wire',m.brass,[bx,surface+.52,bz],.069,.009,[Math.PI/2,0,0]);
  bottle.box('folded golden letter inside bottle',m.paper,[bx,1.132,bz],[.157,.25,.022],[.03,-.80,-.13]);
  const illuminatedPaper=stationery.material.clone();
  illuminatedPaper.color.set('#f5d69c');illuminatedPaper.emissive.set('#ffd18c');
  illuminatedPaper.emissiveMap=stationery.material.map;illuminatedPaper.emissiveIntensity=.19;
  const noteGeo=new T.PlaneGeometry(.21,.132);
  bottle.part('personal letter in glass',noteGeo,illuminatedPaper,[bx-.028,1.15,bz+.025],[.07,-.89,-.13]);
  const bottleGroup=bottle.build('signal bottle and letter');group.add(bottleGroup);
  const stopper=new Workshop();
  stopper.drum('soft cork stopper',m.wood,[0,0,0],.069,.061,.085,[0,0,0],14);
  const cork=stopper.build('cork');cork.position.set(bx,1.536,bz);bottleGroup.add(cork);
  const folio=new T.Mesh(new T.PlaneGeometry(.62,.355),stationery.material);
  folio.rotation.set(-Math.PI/2,0,-Math.PI/2);folio.position.set(2.62,.946,.50);group.add(folio);
  const bottleGlow=new T.PointLight('#ffc785',.19,2.5);bottleGlow.position.set(bx+.14,1.48,bz+.16);group.add(bottleGlow);
  let pop=-1;
  const open=()=>{pop=0;ctx.audio.play('bell');ctx.openPostcard();};
  interactables.push({id:'bottle',object:bottleGroup,labelKey:'hit.bottle',onInteract:open},{id:'signal-letter',object:folio,labelKey:'hud.postcard',onInteract:open});
  const drawers:{group:T.Group;target:number;index:number}[]=[];
  const bounds:[number,number,number,number][]=[];
  for(let i=0;i<3;i++){
    const w=new Workshop(),y=.699-i*.185;
    w.box('file tray bottom',m.wood,[x-.004,y-.066,z],[.65,.021,.72]);
    for(const sign of [-1,1])w.box('dovetail side',m.wood,[x-.01,y-.025,z+sign*.356],[.65,.088,.025]);
    w.box('figured drawer face',m.wood,[x-.354,y,z],[.065,.164,.775],[0,0,0],.016);
    w.box('moulded drawer panel',m.trim,[x-.39,y,z],[.011,.125,.727],[0,0,0],.005);
    w.box('inset walnut',m.wood,[x-.397,y,z],[.012,.107,.706],[0,0,0],.006);
    w.oval('shell pull',m.brass,[x-.414,y+.008,z],[.037,.042,.082],[0,0,0],10);
    for(let j=-2;j<=2;j++)w.rod('shell fluting',m.trim,[x-.442,y+.01,z+j*.015],[x-.432,y+.035,z+j*.026],.0028,4);
    if(i===1){w.drum('brass pocket compass',m.brass,[x-.12,y-.04,z],.078,.074,.029);w.rod('compass needle',m.ink,[x-.167,y-.02,z-.027],[x-.072,y-.02,z+.027],.006,4);}
    else{
      w.box('keepsake mount',m.paper,[x-.114,y-.035,z],[.21,.012,.15],[0,i*.1,0]);
      w.box(i===0?'instant photographic emulsion':'wax seal',i===0?m.ink:m.red,[x-.127,y-.026,z],[i===0?.142:.035,.005,i===0?.108:.045]);
    }
    const drawer=w.build('damped chart drawer '+(i+1));group.add(drawer);
    const state={group:drawer,target:0,index:i};drawers.push(state);bounds.push([x-.39,x+.35,z-.40,z+.40]);
    interactables.push({id:'drawer-'+i,object:drawer,labelKey:'hit.drawer',onInteract(){state.target=state.target?0:-.47;ctx.audio.play('drawer');if(i===2&&state.target)ctx.notify('egg.drawerCard');}});
  }
  let newYear=false,locale=ctx.locale,payload=ctx.postcard;
  const redraw=()=>stationery.redraw(payload,locale,newYear);
  return {group,interactables,bottleGlow,dynamicCollisionBoxes:():readonly CollisionBox[]=>bounds,
    setNewYearMode(on:boolean){newYear=on;redraw();},
    updatePostcardTexture(card:PostcardPayload,lang:Locale){payload=card;locale=lang;redraw();},
    update(dt:number){
      spin*=Math.exp(-2.4*dt);
      for(let i=0;i<3;i++){axles[i].rotation.y+=dt*(.075+spin*(.65+.25*i));axles[i].rotation.z+=dt*spin*(.19+i*.09);}
      for(const d of drawers){
        d.group.position.x=T.MathUtils.damp(d.group.position.x,d.target,8,dt);
        bounds[d.index][0]=x-.405+d.group.position.x;
      }
      if(pop>=0){pop+=dt;const q=Math.min(1,pop/.95),h=Math.sin(q*Math.PI)*(1-q*.38);cork.position.y=1.536+h*.18;cork.rotation.z=h*.26;bottleGlow.intensity=.19+h*.22;if(q===1)pop=-1;}
    }};
}
