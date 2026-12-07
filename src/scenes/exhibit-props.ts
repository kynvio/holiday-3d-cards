import { Workshop, lathe, type XYZ } from '../engine/geometry';
import { cap, companion, displayBase, lacquer, lanternProp, type Animal, type Lacquer } from '../engine/miniature-kit';

export type ExhibitId = 'atelier'|'teahouse'|'rooftop';
export function cog(s:Workshop,m:Lacquer,x:number,y:number,z:number,r:number) {
  s.ring('brass pitch circle',m.brass,[x,y,z],r*.79,r*.13);
  s.drum('pivot bush',m.ink,[x,y,z],r*.19,r*.19,.037,[Math.PI/2,0,0]);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,cs=Math.cos(a),sn=Math.sin(a);
    s.box('cut tooth',m.brass,[x+r*.93*cs,y+r*.93*sn,z],[r*.25,r*.20,.037],[0,0,a]);
    if(i%3===0)s.rod('wheel spoke',m.brass,[x,y,z],[x+r*.70*cs,y+r*.70*sn,z],r*.065,6);
  }
}
export function cuckoo(s:Workshop,m:Lacquer) {
  s.box('clock plinth',m.wood,[0,.055,0],[.67,.11,.36],[0,0,0],.025);
  s.box('stepped foot moulding',m.brass,[0,.115,0],[.635,.045,.34],[0,0,0],.012);
  s.box('clock case',m.wood,[0,.49,0],[.61,.72,.32],[0,0,0],.05);
  for(const sign of [-1,1]){
    s.box('carved gable',m.coat,[sign*.18,.90,0],[.49,.09,.43],[0,0,-sign*.54],.025);
    s.box('sugar glazed eave',m.cream,[sign*.18,.948,0],[.49,.042,.44],[0,0,-sign*.54],.02);
    for(let i=0;i<5;i++)s.oval('icing scallop',m.cream,[sign*(.018+i*.077),1.03-i*.046,.21],[.047,.05,.024]);
    s.rod('fluted upright',m.brass,[sign*.26,.18,.17],[sign*.26,.76,.17],.021);
  }
  s.drum('ivory dial',m.cream,[0,.49,.18],.21,.21,.024,[Math.PI/2,0,0]);
  s.ring('bezel',m.brass,[0,.49,.20],.209,.018);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    s.box('hour index',m.ink,[Math.sin(a)*.17,.49+Math.cos(a)*.17,.207],[.011,.028,.01],[0,0,-a]);
  }
  s.rod('hour hand',m.ink,[0,.49,.216],[-.073,.54,.216],.012);
  s.rod('minute hand',m.brass,[0,.49,.227],[.085,.60,.227],.008);
  s.oval('cuckoo hatch',m.ink,[0,.805,.167],[.067,.078,.012]);
  s.oval('wooden cuckoo',m.brass,[0,.81,.20],[.037,.041,.044]);
  s.drum('wooden beak',m.cream,[0,.80,.244],0,.017,.05,[Math.PI/2,0,0],5);
}
export function kettle(s:Workshop,m:Lacquer) {
  s.part('tea bowl foot',lathe([[0,0],[.22,.006],[.25,.041],[.24,.089],[.23,.106]],24),m.wood,[0,0,0]);
  s.part('pebbled iron kettle',lathe([[.12,.10],[.23,.15],[.283,.25],[.26,.36],[.177,.412],[.13,.428]],28),m.ink,[0,0,0]);
  s.drum('lapped copper lid',m.brass,[0,.434,0],.13,.17,.022);
  s.oval('lid finial',m.wood,[0,.462,0],[.038,.034,.038]);
  s.ring('forged carry bail',m.brass,[0,.43,0],.219,.019);
  s.rod('pouring spout',m.ink,[.15,.26,0],[.30,.41,.01],.059);
  s.ring('spout lip',m.brass,[.30,.413,.01],.045,.007,[1.24,0,-.53]);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    s.oval('hammered boss',m.brass,[.27*Math.sin(a),.27,.27*Math.cos(a)],[.012,.012,.012]);
  }
}
export function pavilion(s:Workshop,m:Lacquer){
  s.box('stone foundation',m.cream,[0,.072,0],[.64,.14,.48],[0,0,0],.022);
  for(const x of [-.25,.25])for(const z of [-.17,.17]){
    s.box('cedar column',m.wood,[x,.35,z],[.053,.43,.053]);
    s.box('brass shoe',m.brass,[x,.164,z],[.067,.055,.067]);
  }
  for(const side of [-1,1]){
    s.box('snowy tiled roof',m.cream,[side*.17,.64,0],[.43,.06,.54],[0,0,-side*.39],.025);
    s.box('cedar eaves',m.wood,[side*.17,.598,0],[.43,.052,.55],[0,0,-side*.39]);
  }
  lanternProp(s,m,[0,.22,0]);
}
export function projector(s:Workshop,m:Lacquer){
  s.box('projector foot',m.ink,[0,.042,0],[.56,.084,.31],[0,0,0],.028);
  s.box('enamel gate housing',m.coat,[0,.274,0],[.43,.35,.24],[0,0,0],.056);
  s.box('service door',m.ink,[0,.27,.125],[.34,.25,.014],[0,0,0],.016);
  for(let i=0;i<6;i++)s.box('cooling vent',m.brass,[-.108+i*.042,.266,.138],[.014,.091,.009],[0,0,-.22]);
  for(const x of [-.13,.14]){
    s.rod('reel arm',m.brass,[0,.39,0],[x,.54,0],.024);
    s.drum('film pack',m.ink,[x,.543,.062],.126,.126,.083,[Math.PI/2,0,0]);
    s.ring('aluminium reel lip',m.brass,[x,.543,.109],.12,.012);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      s.rod('pressed reel spoke',m.brass,[x,.543,.108],[x+.116*Math.sin(a),.543+.116*Math.cos(a),.108],.009);
    }
  }
  s.drum('focusing barrel',m.brass,[.243,.28,0],.084,.084,.14,[0,0,Math.PI/2]);
  s.oval('front element',m.light,[.319,.28,0],[.009,.057,.057]);
  s.oval('ground optical glass',m.glass,[.328,.28,0],[.005,.064,.064]);
}
export function screen(s:Workshop,m:Lacquer,still=true){
  for(const side of [-1,1]){
    s.box('screen foot',m.wood,[side*.29,.032,0],[.115,.064,.31],[0,0,0],.012);
    s.rod('screen upright',m.ink,[side*.29,.06,0],[side*.29,.71,0],.021);
    s.rod('stay',m.brass,[side*.29,.1,.13],[side*.29,.36,0],.009);
  }
  s.box('selvedge border',m.ink,[0,.493,0],[.63,.41,.028]);
  s.box('linen screen',m.cream,[0,.495,.019],[.59,.366,.012]);
  s.rod('canvas roller',m.brass,[-.33,.702,0],[.33,.702,0],.018);
  s.ring('crank eye',m.ink,[.322,.655,.009],.021,.005);
  s.rod('locking pin',m.brass,[.317,.617,.008],[.317,.681,.008],.005);
  for(const sign of [-1,1])s.box('roller bracket',m.wood,[sign*.307,.70,0],[.033,.058,.068]);
  if(!still)return;
  s.oval('projected winter moon',m.light,[-.147,.578,.028],[.043,.043,.003]);
  for(let i=0;i<7;i++){
    const x=-.255+i*.082, r=.052+.02*Math.sin(i*12);
    s.drum('projected pine',m.coat,[x,.357,.032],0,r,.078+r,[0,0,0],3);
  }
}
function bird(s:Workshop,m:Lacquer,crane:boolean,clockwork:boolean){
  displayBase(s,m);
  const leg=crane?.30:.12,bodyY=.22+leg;
  for(const sign of [-1,1]){
    const x=sign*.071;
    for(let toe=-1;toe<=1;toe++)s.rod('bird toe',m.brass,[x,.108,0],[x+toe*.046,.106,.12],.009);
    s.rod('slender tarsus',m.brass,[x,.105,0],[x*.68,bodyY-.065,-.026],.014);
  }
  s.oval('porcelain breast',m.cream,[0,bodyY,0],[.14,.17,.24],[-.32,0,-.08]);
  const neck=crane?.24:.08,dy=bodyY+neck+.108;
  s.oval('arching neck',m.cream,[-.028,bodyY+neck*.64,.133],[.069,neck+.065,.069],[-.12,0,-.23]);
  s.oval('tilted head',clockwork?m.brass:m.cream,[-.045,dy,.15],[.086,.09,.117],[-.16,0,-.13]);
  for(const sign of [-1,1]){
    s.oval('glass eye',m.ink,[-.045+sign*.067,dy+.017,.207],[.014,.014,.015]);
    s.oval('folded wing',clockwork?m.brass:m.fur,[sign*.105,bodyY+.024,-.022],[.064,.11,.256],[-.22,sign*.15,0]);
    for(let i=0;i<5;i++)s.oval('engraved flight feather',clockwork?m.brass:m.cream,
      [sign*(.106+i*.009),bodyY-.008-i*.012,-.16+i*.013],[.031,.026,.168],[-.16,sign*.12,sign*.14]);
  }
  s.drum('pointed bill',m.brass,[-.046,dy-.020,crane?.349:.294],0,.029,crane?.22:.106,[Math.PI/2,0,0],7);
  for(let i=0;i<5;i++)s.oval('fan tail',m.cream,[(i-2)*.027,bodyY+.032,-.27],[.034,.017,.127],[-.25,(2-i)*.11,0]);
  if(crane)s.oval('vermilion crown',m.coat,[-.044,dy+.078,.159],[.044,.016,.043]);
}
function koi(s:Workshop,m:Lacquer){
  displayBase(s,m);
  s.rod('brass display stem',m.brass,[0,.10,0],[.02,.32,0],.025);
  s.oval('gilded koi body',m.brass,[0,.407,0],[.275,.13,.098],[0,.15,-.18]);
  s.oval('porcelain head',m.cream,[.197,.364,.035],[.125,.109,.093],[0,.10,-.21]);
  for(const sign of [-1,1]){
    s.oval('painted eye',m.ink,[.245,.39,.036+sign*.076],[.015,.017,.011]);
    s.oval('pectoral fin',m.brass,[.059,.36,sign*.092],[.086,.026,.084],[.19,sign*.24,0]);
    s.rod('barbel',m.brass,[.301,.344,.036+sign*.02],[.32,.306,.036+sign*.065],.006);
    s.oval('tail lobe',m.brass,[-.241,.46+sign*.048,0],[.167,.021,.067],[0,sign*.12,-sign*.49]);
  }
  for(let i=0;i<7;i++)s.oval('enamel koi scale',i%2?m.cream:m.coat,[-.14+i*.047,.413+.033*Math.sin(i),.081],[.030,.023,.012]);
  for(const x of [-.139,.101])s.rod('lantern thread',m.brass,[x,.493,0],[x*.58,.643,0],.005);
  s.drum('paper sky lantern',m.light,[-.015,.756,0],.125,.088,.226,[0,0,.06],8);
  s.ring('bamboo rim',m.wood,[-.01,.646,0],.087,.005,[Math.PI/2,0,0]);
}
function dachshund(s:Workshop,m:Lacquer){
  displayBase(s,m,.41);
  s.oval('long russet body',m.fur,[-.046,.273,0],[.275,.136,.128],[0,.12,-.062]);
  for(const x of [-.189,.109])for(const z of [-.076,.076]){
    s.oval('short hock',m.fur,[x,.160,z],[.043,.062,.039]);
    s.oval('black boot',m.ink,[x+.019,.121,z],[.058,.027,.046]);
  }
  s.rod('tapered tail',m.fur,[-.26,.30,-.02],[-.37,.38,-.04],.022);
  s.oval('long face',m.fur,[.157,.414,.04],[.124,.135,.129],[0,.27,-.15]);
  s.oval('long muzzle',m.fur,[.222,.398,.138],[.064,.051,.114],[0,.52,-.15]);
  s.oval('button nose',m.ink,[.27,.399,.224],[.032,.026,.024]);
  for(const sign of [-1,1]){
    s.oval('folded velvet ear',m.wood,[.155+sign*.092,.355,.031],[.045,.146,.069],[.16,0,sign*.12]);
    s.oval('glass eye',m.ink,[.18+sign*.052,.447,.139],[.014,.015,.013]);
  }
}
const makers={atelier:cuckoo,teahouse:pavilion,rooftop:screen} as const;
const animals:Record<ExhibitId,Animal[]>={
  atelier:['owl','bear','rabbit','badger','owl','owl'],
  teahouse:['badger','owl','fox','corgi','owl','seal'],
  rooftop:['corgi','cat','bear','badger','owl','owl'],
};
export function exhibitMiniature(id:ExhibitId,index:number){
  const coat=id==='atelier'?'#823e33':id==='teahouse'?'#4c7062':'#4d6175';
  const m=lacquer('#bc9558',coat,['#a78665','#c1a990','#bd8a54','#967861','#6b736d','#d2af76'][index]);
  const s=new Workshop();
  let accessory: { shop:Workshop; scale:number; pos:XYZ }|undefined;
  if(index===4){displayBase(s,m,.45);makers[id](s,m);}
  else{
    if(index===5 && id==='teahouse')koi(s,m);
    else if(index===5 || (id==='teahouse' && index===1))bird(s,m,index===1,id==='atelier');
    else if(id==='rooftop' && index===3)dachshund(s,m);
    else companion(s,m,animals[id][index]);
    if(index===0){
      if(id==='atelier'){
        s.box('split-flap housing',m.wood,[0,.396,.21],[.30,.17,.065],[0,0,.045],.015);
        for(const x of [-.069,.069])s.box('split-flap leaf',m.cream,[x,.40,.249],[.11,.13,.012]);
        s.rod('flap spindle',m.brass,[-.14,.40,.257],[.14,.40,.257],.008);
      }else if(id==='teahouse'){
        for(let i=0;i<9;i++){
          const a=(i-4)*.26,x=Math.sin(a)*.23,y=.31+Math.cos(a)*.23;
          s.rod('paper fan rib',m.brass,[0,.31,.218],[x,y,.218],.008);
          s.oval('paper fan leaf',m.cream,[x*.77,.31+(y-.31)*.77,.21],[.033,.061,.006],[0,0,-a]);
        }
      }else{
        s.box('slate',m.ink,[0,.404,.229],[.30,.166,.032],[0,0,.05],.006);
        s.box('clapper',m.cream,[0,.516,.229],[.31,.04,.035],[0,0,.20]);
        for(let i=0;i<4;i++)s.box('clapper stripe',m.ink,[-.107+i*.065,.494+i*.014,.250],[.02,.036,.004],[0,0,-.25]);
      }
    }else if(index===1){
      if(id==='atelier'){
        s.drum('piping bag',m.cream,[0,.418,.224],.057,.015,.197,[0,0,-.33]);s.drum('icing nozzle',m.brass,[.032,.322,.224],.02,.005,.032);
      }else if(id==='teahouse'){
        s.rod('plum branch',m.wood,[-.16,.29,.23],[.14,.55,.23],.012);
        for(let k=0;k<6;k++)s.oval('plum blossom',m.cream,[-.11+k*.045,.36+k*.034,.235],[.028,.023,.014]);
      }else{
        s.drum('film spool',m.brass,[0,.40,.24],.099,.099,.095,[Math.PI/2,0,0]);cog(s,m,0,.40,.298,.081);
      }
    }else if(index===2){
      if(id==='atelier'){
        s.drum('zoetrope drum',m.brass,[0,.40,.25],.11,.11,.085);
        for(let k=0;k<12;k++){const a=k*Math.PI/6;s.rod('slotted drum leaves',m.ink,[.10*Math.sin(a),.44,.25+.10*Math.cos(a)],[.10*Math.sin(a),.51,.25+.10*Math.cos(a)],.011);}
      }else if(id==='teahouse')lanternProp(s,m);
      else{cap(s,m);const model=new Workshop();projector(model,m);accessory={shop:model,scale:.46,pos:[0,.22,.22]};}
    }else if(index===3){
      if(id==='teahouse'){const pot=new Workshop();kettle(pot,m);accessory={shop:pot,scale:.51,pos:[-.06,.21,.204]};}
      else{
        if(id==='atelier'){
          for(let i=0;i<26;i++){
            const a=i*2.39996,y=.55+(i%8)*.045,x=.18*Math.sin(a),z=-.11+.11*Math.cos(a);
            s.drum('carved hedgehog spine',m.wood,[x,y,z],0,.034,.18,[.25+a*.08,0,-x*1.6],5);
          }
        }
        s.box('chart folio',m.cream,[0,.358,.247],[.33,.19,.025],[.33,0,.12]);
        for(let k=0;k<4;k++)s.rod('survey marks',m.brass,[-.09+k*.046,.324,.266],[-.06+k*.047,.382,.279],.005);
      }
    }else{
      if(id==='atelier'){
        cog(s,m,-.22,.155,.15,.072);
        s.box('walnut music box',m.wood,[0,.113,.045],[.45,.082,.34],[0,0,0],.022);
      }else if(id==='rooftop'){
        s.part('midnight bell',lathe([[.10,0],[.105,.013],[.092,.039],[.061,.123],[.041,.139]],18),m.brass,[-.22,.107,.143]);
        s.ring('bell handle',m.ink,[-.22,.266,.143],.027,.006);
      }
    }
  }
  const group=s.build(id+' cabinet miniature');
  // Lacquer includes an optional glass material. Some miniatures have no glazing.
  if(accessory){
    const prop=accessory.shop.build('hand-held prop');
    prop.scale.setScalar(accessory.scale);prop.position.set(...accessory.pos);group.add(prop);
  }
  const used=new Set<import('three').Material>();
  group.traverse(obj=>{if('material' in obj)used.add(obj.material as import('three').Material);});
  for(const material of Object.values(m))if(!used.has(material))material.dispose();
  return group;
}
