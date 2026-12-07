import * as T from 'three';
import { Workshop, lathe, type XYZ } from '../../engine/geometry';
import { makePostcard } from './furniture-postcard';
import type { SceneBuildContext,PostcardPayload,Locale,CollisionBox } from '../../engine/types';
import type { Finishes } from './furniture-finishes';

const pitch=.34, deskYaw=-.86, dx=2.49,dz=-.40;
const yAt=(z:number)=>1.245-Math.tan(pitch)*z;
function shellPull(w:Workshop,metal:T.Material,cx:number,cy:number,cz:number){
  const shape=new T.Shape();shape.moveTo(-.071,0);shape.bezierCurveTo(-.069,.067,.062,.069,.071,0);shape.closePath();
  w.part('half-round shell mounting plate',new T.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:false,curveSegments:8}),metal,[cx,cy,cz]);
  w.oval('shell cupped grip',metal,[cx,cy+.019,cz+.022],[.070,.035,.034],[.12,0,0],9);
  for(let j=-2;j<=2;j++)w.rod('chased shell rib',metal,[cx+j*.007,cy+.043,cz+.029],[cx+j*.021,cy+.012,cz+.050],.0032,4);
}
function armillary(w:Workshop,m:Finishes,x:number,y:number,z:number){
  w.part('instrument plinth',lathe([[.095,0],[.106,.012],[.108,.025],[.09,.04],[.044,.049],[.03,.078],[.026,.11],[.046,.126]],18),m.brass,[x,y,z]);
  const center:XYZ=[x,y+.267,z];
  w.ring('meridian hoop',m.bright,center,.156,.009,[0,0,-.22],24);
  w.ring('zodiac band',m.brass,center,.145,.012,[1.03,-.12,-.31],24);
  w.ring('solstice hoop',m.bright,center,.135,.006,[.25,.85,.36],20);
  w.ring('equinoctial hoop',m.brass,center,.154,.008,[Math.PI/2,0,-.33],22);
  w.rod('inclined north-south gnomon',m.bright,[x-.067,y+.098,z],[x+.070,y+.450,z],.0065);
  w.oval('geocentric sphere',m.brass,center,[.047,.047,.047],[0,0,0],12);
  for(let j=0;j<24;j++){const a=j*Math.PI/12;w.rod('meridian skale',m.brass,[x+.142*Math.cos(a),center[1]+.142*Math.sin(a),z],[x+.158*Math.cos(a),center[1]+.158*Math.sin(a),z],.0024,3);}
}
export function makeDesk(ctx:SceneBuildContext,m:Finishes){
  const w=new Workshop();
  for(const sx of [-1,1])for(const sz of [-1,1]){
    w.part('turnip foot',lathe([[.047,0],[.055,.012],[.056,.025],[.077,.058],[.080,.085],[.057,.116],[.063,.14]],11),m.walnut,[sx*.66,0,sz*.33]);
  }
  w.box('carcase back',m.dark,[0,.64,-.402],[1.52,1.07,.056]);
  for(const sign of [-1,1]){
    w.box('secretary carcase cheek',m.walnut,[sign*.726,.64,0],[.08,1.02,.839],[0,0,0],.014);
    w.box('secretary pilaster',m.walnut,[sign*.704,.651,.406],[.085,1.00,.068],[0,0,0],.007);
    w.box('inlaid pilaster string',m.brass,[sign*.704,.645,.444],[.005,.93,.007]);
  }
  w.box('shaped base moulding',m.walnut,[0,.165,0],[1.575,.107,.903],[0,0,0],.021);
  w.box('base gold pinstripe',m.brass,[0,.211,.012],[1.54,.010,.877]);
  w.box('writing slope',m.walnut,[0,1.215,0],[1.59,.059,.925],[pitch,0,0],.017);
  w.box('leather writing panel',m.forest,[-.10,yAt(.06)+.002,.06],[1.035,.008,.54],[pitch,0,0],.006);
  for(const sign of [-1,1]){
    const x=-.10+sign*.531;
    w.box('inlaid ebony side of writing surface',m.brass,[x,yAt(.06)+.007,.06],[.009,.008,.57],[pitch,0,0]);
    const z=.06+sign*.271;w.box('gilt writing panel edge',m.brass,[-.1,yAt(z)+.007,z],[1.076,.008,.008],[pitch,0,0]);
  }
  w.box('brass pen stop',m.brass,[0,yAt(.392)+.014,.392],[1.41,.026,.018],[pitch,0,0],.004);
  w.box('upper instrument shelf',m.walnut,[0,1.393,-.34],[1.57,.064,.30],[0,0,0],.013);
  for(let k=0;k<4;k++)w.box('dust rail',m.dark,[0,.30+k*.24,.35],[1.408,.034,.14]);
  armillary(w,m,-.45,1.429,-.334);
  const bell:XYZ=[.582,yAt(.217)+.009,.217];
  w.part('desk service bell dome',lathe([[.061,0],[.072,.008],[.073,.018],[.065,.021],[.058,.034],[.043,.050],[.016,.058]],20),m.brass,bell,[pitch,0,0]);
  w.oval('bell finial',m.bright,[bell[0],bell[1]+.064,bell[2]+.014],[.015,.013,.015],[0,0,0],7);
  w.part('copper nib pot',lathe([[.047,0],[.058,.009],[.052,.028],[.050,.125],[.059,.144],[.052,.149],[.047,.143],[.041,.01]],16),m.brass,[.56,1.43,-.313]);
  for(let i=0;i<8;i++){
    const a=i*2.4;const end:XYZ=[.56+.075*Math.cos(a),1.64+i*.009,-.31+.065*Math.sin(a)];
    w.rod('pen and brush shank',i%2?m.dark:m.brass,[.56+.015*Math.cos(a),1.515,-.313+.014*Math.sin(a)],end,.005,6);
    w.oval('brush tip',m.patina,end,[.009,.024,.009],[0,0,.14*Math.sin(a)],6);
  }
  for(let j=0;j<3;j++){
    w.box('folded timekeeper folio',j%2?m.rust:m.forest,[.041,1.458+.052*j,-.325],[.37,.047,.186],[0,(j-.9)*.047,0],.004);
    const y=1.456+.052*j;
    w.box('gilt folio edge',m.cream,[.042,y,-.222],[.34,.029,.005]);
    for(const edge of [-.007,.007])w.box('hand-cut signatures',m.walnut,[.042,y+edge,-.219],[.32,.0014,.002]);
  }
  const root=w.build('Fall-front writing secretary');root.rotation.y=deskYaw;root.scale.y=.91;root.position.set(dx,0,dz);
  const stationery=makePostcard(ctx.postcard,ctx.locale);
  const cardGroup=new T.Group();cardGroup.name='Wax-sealed workshop postcard';
  cardGroup.position.set(-.088,yAt(.071)+.021,.071);cardGroup.rotation.set(pitch-Math.PI/2,0,-.035);
  const card=new T.Mesh(new T.PlaneGeometry(.75,.427),stationery.material);cardGroup.add(card);
  const seal=new Workshop();
  const wax=new T.Shape();for(let k=0;k<31;k++){const a=k*Math.PI*2/30,r=.040+.003*Math.sin(a*5)+.003*Math.cos(a*7);if(k===0)wax.moveTo(r,0);else wax.lineTo(Math.cos(a)*r,Math.sin(a)*r);}wax.closePath();
  seal.part('hand impressed sealing wax',new T.ExtrudeGeometry(wax,{depth:.007,bevelEnabled:true,bevelThickness:.0015,bevelSize:.0016,bevelSegments:1}),m.rust,[.30,-.136,.002]);
  seal.ring('wax impression rim',m.rust,[.30,-.136,.010],.027,.0027,[0,0,0],17);
  for(let k=0;k<6;k++){const a=k*Math.PI/3;seal.rod('pressed wheel seal',m.rust,[.30,-.136,.010],[.30+.018*Math.sin(a),-.136+.018*Math.cos(a),.010],.002,4);}
  cardGroup.add(seal.build('Workshop wax seal'));root.add(cardGroup);
  const bounds:[number,number,number,number][]=[];
  const drawers:T.Group[]=[],targets=[0,0,0];
  for(let i=0;i<3;i++){
    const y=.393+i*.243,f=new Workshop();
    f.box('through-dovetailed tray',m.walnut,[0,y-.087,.028],[1.319,.024,.65]);
    for(const side of [-1,1])f.box('drawer side',m.walnut,[side*.645,y-.020,.025],[.037,.146,.66]);
    f.box('figured walnut drawer front',m.walnut,[0,y,.371],[1.367,.213,.071],[0,0,0],.012);
    f.box('raised drawer moulding',m.walnut,[0,y,.412],[1.272,.156,.021],[0,0,0],.008);
    for(const s of [-1,1])f.box('etched brow',m.brass,[0,y+s*.063,.425],[1.23,.003,.004]);
    for(const x of [-.37,.37])shellPull(f,m.brass,x,y-.018,.424);
    f.ring('keyhole escutcheon',m.brass,[0,y+.018,.429],.023,.004,[0,0,0],12);
    if(i===1){
      const cane=new T.CatmullRomCurve3([[-.12,.05],[-.05,.05],[.04,.05],[.064,.071],[.057,.099],[.033,.105]].map(([px,pz])=>new T.Vector3(px,y-.065,pz)));
      f.part('bent sugar cane',new T.TubeGeometry(cane,13,.010,6,false),m.cream,[0,0,0]);
      for(let j=0;j<5;j++)f.drum('caramel stripe',m.brass,[-.107+j*.029,y-.065,.05],.0103,.0103,.005,[0,0,Math.PI/2],6);
      f.part('wax seal stamp',lathe([[.033,0],[.033,.016],[.016,.022],[.013,.036],[.024,.049],[.026,.068],[.012,.079]],10),m.brass,[.19,y-.077,.06]);
    }else{
      f.box('deckled keepsake stock',m.cream,[.12,y-.069,.05],[.263,.010,.159],[0,.11*i,0]);
      if(i===2){
        f.box('sepia miniature print',m.walnut,[.12,y-.062,.047],[.207,.002,.112],[0,.22,0]);
        f.ring('printed clock bezel',m.brass,[.116,y-.059,.047],.035,.003,[Math.PI/2,0,0],10);
      }else{
        f.rod('ticket engraving',m.brass,[.015,y-.060,.073],[.162,y-.060,.073],.0024,4);
        f.ring('wheel seal',m.brass,[.208,y-.060,.06],.018,.003,[Math.PI/2,0,0],10);
      }
    }
    const group=f.build('Secretary drawer '+i);root.add(group);drawers.push(group);bounds.push([0,0,0,0]);
  }
  const deskGlow=new T.PointLight('#ffd59a',1.18,2.8,2);deskGlow.position.set(-.3,1.99,.46);root.add(deskGlow);
  function updateBounds(i:number){
    const g=drawers[i],travel=g.position.z,c=Math.cos(deskYaw),s=Math.sin(deskYaw);
    const box=bounds[i];box[0]=Infinity;box[1]=-Infinity;box[2]=Infinity;box[3]=-Infinity;
    for(const x of [-.68,.68])for(const z of [travel-.29,travel+.493]){
      const xx=dx+x*c+z*s,zz=dz-x*s+z*c;
      box[0]=Math.min(box[0],xx);box[1]=Math.max(box[1],xx);box[2]=Math.min(box[2],zz);box[3]=Math.max(box[3],zz);
    }
  }
  for(let i=0;i<3;i++)updateBounds(i);
  return {root,drawers,postcard:cardGroup,dynamicCollisionBoxes:():readonly CollisionBox[]=>bounds,
    openDrawer(i:number){if(i<0||i>=3)return;targets[i]=targets[i]?0:.48;ctx.requestShadowUpdate();},
    updatePostcard(payload:PostcardPayload,locale:Locale){stationery.redraw(payload,locale);},
    update(dt:number){for(let i=0;i<3;i++){const g=drawers[i];if(Math.abs(targets[i]-g.position.z)<.0001)continue;
      g.position.z=T.MathUtils.damp(g.position.z,targets[i],8,dt);updateBounds(i);if(Math.abs(targets[i]-g.position.z)<.0001)ctx.requestShadowUpdate();}}
  };
}
