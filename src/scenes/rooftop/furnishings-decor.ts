import * as T from 'three';
import { seededRandom } from '../../engine/geometry';
import { Parts, tau, type FinishSet, type V } from './furnishings-craft';

const white=0xfff4d6, brass=0xe3ae65, iron=0x342d28;
const horizontal:V=[Math.PI/2,0,0];

function clothPath(w:number,spine:V[],heightSegments:number,widthSegments:number){
  const track=new T.CatmullRomCurve3(spine.map(p=>new T.Vector3(...p))),p=new T.Vector3();
  const positions=[],tex=[],indices=[];
  for(let j=0;j<=heightSegments;j++){
    const v=j/heightSegments;track.getPointAt(v,p);
    for(let i=0;i<=widthSegments;i++){
      const u=i/widthSegments,fold=Math.sin(u*22+Math.cos(v*5))*(.012+.011*v);
      positions.push(p.x+(u-.5)*w,p.y+fold-.024*Math.sin(u*Math.PI),p.z+fold*.63);
      tex.push(u,v*1.65);
      if(i<widthSegments&&j<heightSegments){
        const k=j*(widthSegments+1)+i;indices.push(k,k+1,k+widthSegments+1,k+1,k+widthSegments+2,k+widthSegments+1);
      }
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(indices);g.computeVertexNormals();return g;
}

export type ChairConfig={pos:V,yaw:number};
export function chair(frame:Parts,m:FinishSet,{pos,yaw}:ChairConfig){
  const p=frame.at(pos,[0,yaw,0]);
  // The pivot bolts and crossed ash rails carry an actual sagging canvas sling.
  for(const x of [-.37,.37]){
    p.rod(m.wood,0xffedbb,[x,.035,-.45],[x,.70,.38],.041,6);
    p.rod(m.wood,0xfff7d4,[x,.035,.50],[x,1.04,-.34],.044,6);
    p.rod(m.wood,0xf7d39b,[x,.54,.30],[x,.74,-.24],.040,6);
    p.rod(m.wood,0xe9c6a3,[x,.64,.13],[x,.37,.13],.034,6);
    p.rod(m.metal,brass,[x-.012,.38,.03],[x+.012,.38,.03],.052,10);
  }
  for(const [y,z] of [[1.02,-.34],[.475,.33],[.12,-.36]])p.rod(m.wood,0xffe1af,[-.38,y,z],[.38,y,z],.048,8);
  p.put(clothPath(.64,[[0,1.04,-.34],[0,.82,-.27],[0,.49,-.17],[0,.38,0],[0,.43,.27],[0,.46,.34]],14,8),m.matte,0xccad83);
  p.put(clothPath(.33,[[-.15,1.015,-.285],[-.15,.66,-.15],[-.15,.43,-.02],[-.14,.47,.29],[-.13,.44,.39],[-.13,.23,.412]],15,9),m.plaid,0xf8e3bd);
  for(let i=0;i<14;i++){
    const x=-.295+i*.025; p.rod(m.matte,0xcdad80,[x,.23,.413],[x+.003*Math.sin(i),.168+(.014*Math.sin(2.3*i)),.419],.004,4);
  }
}

export const barOrigin:V=[2.99,0,-.38];
export const mugs:V[]=[[-.25,1.001,.255],[-.035,1.001,.22],[.19,1.001,.238]];

export function barDetail(all:Parts,m:FinishSet){
  // Casework leaves a deep reveal between individual boards and under the hammered counter lip.
  const p=all.at(barOrigin,[0,-.21,0]);
  p.box(m.wood,0x9b866f,[0,.45,0],[1.80,.88,.71]);
  const hues=[0xffdfb5,0xfff0d4,0xe7d9c4,0xf6eacb,0xf4d8b3,0xe9ceb4,0xf9e3c6];
  for(const z of [-.37,.37])for(let i=0;i<10;i++){
    p.box(m.wood,hues[i%7],[-.80+i*.178,.46,z+.002*Math.sin(i*51)],[.172,.77,.042],[0,0,.0025*Math.cos(i)]);
  }
  for(const x of [-.91,.91])for(const z of [-.38,.38]){
    p.box(m.wood,0xffe4be,[x,.46,z],[.09,.88,.07]);
    for(const y of [.12,.79]){
      p.box(m.metal,0xa67846,[x,y,z],[.11,.087,.086]);
      p.sphere(m.metal,brass,[x,y,z+Math.sign(z)*.049],[.012,.012,.009],undefined,6);
    }
  }
  for(const y of [.085,.84])p.box(m.wood,0xffd8a1,[0,y,.409],[1.92,.093,.051]);
  p.box(m.wood,0xffebb9,[0,.913,0],[1.98,.10,.91],undefined,.016);
  p.box(m.metal,0xb9874f,[0,.956,0],[1.99,.012,.919]);
  p.box(m.wood,0xffebbe,[0,.969,0],[1.93,.017,.87]);
  p.put(clothPath(.34,[[.08,.991,-.27],[.07,.996,.13],[.07,.992,.423],[.069,.94,.47],[.075,.66,.478]],14,8),m.plaid,0xf9d6ac);
  for(let i=0;i<12;i++)p.rod(m.matte,0xf4d8aa,[-.077+i*.028,.66,.478],[-.076+i*.028,.614,.485],.0035,4);
  const kettle=p.at([.22,.984,-.11]);
  kettle.spun(m.metal,0xc78158,[0,0,0],[[.11,0],[.14,.015],[.147,.06],[.144,.17],[.12,.23],[.087,.242],[.089,.252]],24);
  kettle.spun(m.metal,0xc29a6a,[0,.254,0],[[.10,0],[.107,.01],[.079,.023],[.038,.034],[.008,.037]],18);
  kettle.sphere(m.wood,0xeab886,[0,.306,0],[.028,.019,.023]);
  kettle.tube(m.metal,brass,[[-.13,.19,0],[-.14,.32,0],[-.065,.375,0],[.09,.365,0],[.145,.26,0],[.13,.19,0]],.012,16);
  kettle.tube(m.metal,0xda9259,[[.12,.09,.01],[.18,.12,.012],[.22,.18,.012],[.23,.23,.01]],.024);
  kettle.ring(m.metal,brass,[.23,.231,.01],.026,.005,horizontal);
  for(const y of [.028,.17])kettle.ring(m.metal,0xda985c,[0,y,0],.144,.003,horizontal);
  p.spun(m.metal,0xab8256,[-.052,.98,.15],[[.29,0],[.3,.004],[.306,.016],[.30,.021]],22);

  for(let i=0;i<mugs.length;i++){
    const c=p.at(mugs[i]);
    c.spun(m.matte,white,[0,0,0],[[.040,0],[.052,.005],[.067,.068],[.065,.10],[.061,.104],[.058,.097]],18);
    c.ring(m.metal,0xb68856,[0,.094,0],.064,.0027,horizontal,20);
    c.spun(m.matte,0x511e13,[0,.088,0],[[.060,0],[.001,0]],16);
    c.tube(m.matte,white,[[.060,.084,0],[.093,.086,0],[.102,.062,0],[.092,.040,0],[.059,.034,0]],.009,9);
    c.rod(m.matte,0xaa6340,[-.022,.064,0],[.003,.143,.011],.006,6);
    for(let k=0;k<6;k++){const a=k*tau/6;c.sphere(m.matte,0x6a7462,[.06*Math.sin(a),.047,.06*Math.cos(a)],[.006,.013,.004],[0,a,-.35],5);}
  }
  // A fluted gramophone bell opens obliquely into the room.
  const phonograph=p.at([-.53,.985,-.13]);
  phonograph.box(m.wood,0xe1b999,[0,.067,0],[.39,.126,.31],undefined,.015);
  phonograph.box(m.metal,0xb88c59,[0,.13,0],[.396,.014,.315]);
  phonograph.spun(m.matte,0x232925,[-.025,.14,.018],[[.129,0],[.13,.014],[0,.014]],24);
  phonograph.ring(m.metal,0x96816a,[-.025,.156,.018],.077,.0019,horizontal,24);
  phonograph.tube(m.metal,brass,[[.125,.139,-.077],[.167,.25,-.082],[.105,.33,-.054],[.081,.34,-.012]],.025,12);
  const bell=phonograph.at([.081,.34,-.012],[1.07,.1,.57]);
  const profile:[number,number][]=[[.024,0],[.040,.065],[.066,.115],[.117,.184],[.175,.215],[.211,.234],[.221,.246]];
  const horn=new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),30);
  const attr=horn.attributes.position;
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),z=attr.getZ(i),y=attr.getY(i);
    const scallop=.065*Math.cos(Math.atan2(z,x)*10)*(y/.246)**2;
    attr.setXYZ(i,x*(1+scallop),y+scallop*.08,z*(1+scallop));
  }
  horn.computeVertexNormals();bell.put(horn,m.metal,0xcba66c);
  for(let i=0;i<10;i++){
    const a=i*tau/10;bell.tube(m.metal,0xa67139,profile.map(([r,y])=>[r*1.05*Math.cos(a),y,r*1.05*Math.sin(a)] as V),.0019,8);
  }
  const candles=p.at([.62,.979,.21]);
  for(const [x,h] of [[0,.21],[-.105,.14]]){
    candles.spun(m.metal,brass,[x,0,0],[[.051,0],[.056,.009],[.031,.019],[.015,.037],[.012,.099],[.034,.11],[.030,.124]],12);
    candles.rod(m.matte,0xffe9be,[x,.122,0],[x,.122+h,0],.021,10);
    candles.sphere(m.glow,0xffdb99,[x,.147+h,0],[.011,.028,.011],[0,0,-.14],7);
  }
}

export function makeSpruce(m:FinishSet){
  const p=new Parts(),rnd=seededRandom(7183);
  p.spun(m.wood,0xf5d6b1,[0,0,0],[[.17,0],[.17,.04],[.199,.24],[.19,.25]],12);
  p.ring(m.metal,0xc4a37a,[0,.165,0],.191,.012,horizontal,14);
  p.spun(m.wood,0xd3bc93,[0,.20,0],[[.054,0],[.038,1.05],[.014,1.69],[.006,1.93]],8);
  // Every whorl carries hanging side shoots; their height, pitch and azimuth vary independently.
  const card=new T.BufferGeometry();
  card.setAttribute('position',new T.Float32BufferAttribute([-.040,.10,0,.04,.10,0,-.24,.022,.35,.24,.022,.35,-.25,-.105,.72,.25,-.105,.72,-.024,-.06,1,.024,-.06,1],3));
  card.setAttribute('uv',new T.Float32BufferAttribute([.43,0,.57,0,0,.35,1,.35,0,.70,1,.70,.35,1,.65,1],2));
  card.setIndex([0,2,1,1,2,3,2,4,3,3,4,5,4,6,5,5,6,7]);card.computeVertexNormals();
  for(let layer=0;layer<18;layer++){
    const f=layer/18,h=.38+layer*.100,radius=.71*(1-f)**.79+.009,count=Math.round(15-6*f);
    for(let j=0;j<count;j++){
      const a=tau*(j+rnd()*.62)/count+layer*1.77,len=radius*(.82+.24*rnd());
      const b=p.at([0,h+(rnd()-.5)*.13,0],[(rnd()-.4)*.10,a,(rnd()-.5)*.1]);
      const drape=.07+rnd()*.23;
      b.put(card.clone(),m.fir,0xb8c9b4,[0,0,0],[drape,0,(rnd()-.5)*.4],[len*1.35,len,len]);
      for(const side of [-1,1]){
        const v=(.3+rnd()*.2)*len,wing=.58*len;
        b.put(card.clone(),m.fir,rnd()>.66?0xe3e4d3:0xbccdb6,[side*.039,-.025,v],[drape+.20,side*.49,side*(.48+rnd()*.40)],[wing*1.22,wing,wing]);
      }
      if(j%3===0 && layer%3===0){
        const x=(rnd()-.5)*.1;
        b.sphere(m.matte,0xbac1b6,[x,-.052-drape*len*.48,len*.48],[len*.103,.014,len*.19],[drape,0,.14*Math.sin(a)],6);
      }
    }
  }
  card.dispose();
  const lamps=60;
  for(let i=0;i<lamps;i++){
    const f=i/lamps,a=f*tau*5.4,r=.65*(1-f)**.76+.025;
    p.sphere(m.glow,i%3===0?0xffedb5:0xffc077,[Math.sin(a)*r,.39+f*1.64,Math.cos(a)*r],[.014,.019,.014],undefined,6);
  }
  for(let i=0;i<13;i++){
    const f=.04+i*.064,a=i*2.398,r=.64*(1-f)**.78;
    p.spun(m.metal,brass,[Math.sin(a)*r,.35+f*1.59,Math.cos(a)*r],[[.044,0],[.043,.009],[.031,.031],[.026,.052],[.010,.066]],9);
  }
  const star=new T.BufferGeometry(),facets:number[]=[],starY=2.21;
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,c=a+Math.PI/5,r=i%2?.061:.139,next=i%2?.139:.061;
    const px=Math.cos(a)*r,py=Math.sin(a)*r,nx=Math.cos(c)*next,ny=Math.sin(c)*next;
    facets.push(0,0,.052,px,py,0,nx,ny,0,0,0,-.036,nx,ny,0,px,py,0);
  }
  star.setAttribute('position',new T.Float32BufferAttribute(facets,3));star.computeVertexNormals();
  p.put(star,m.metal,0xf7cd83,[0,starY,.008],[0,-.21,.025]);
  p.sphere(m.glow,0xffd7a3,[0,starY,.057],[.019,.023,.009],undefined,7);
  const tree=p.build('Silver fir with brass bells and a gilt star');tree.position.set(3.86,0,-2.31);
  return tree;
}

export function brazier(all:Parts,m:FinishSet,base:V) {
  const p=all.at(base),copper=0xda8857;
  for(let i=0;i<3;i++){
    const a=i*tau/3;
    p.tube(m.metal,iron,[[.20*Math.cos(a),.29,.20*Math.sin(a)],[.15*Math.cos(a),.19,.15*Math.sin(a)],[.24*Math.cos(a),.055,.24*Math.sin(a)],[.29*Math.cos(a),.043,.29*Math.sin(a)]],.026,8);
  }
  p.spun(m.metal,copper,[0,.21,0],[[.102,0],[.161,.006],[.196,.037],[.242,.062],[.287,.115],[.326,.191],[.345,.237],[.342,.253],[.321,.246],[.297,.187],[.223,.083]],32);
  for(const [h,r] of [[.433,.338],[.46,.349],[.278,.24]])p.ring(m.metal,brass,[0,h,0],r,.009,horizontal,30);
  for(let i=0;i<24;i++){
    const a=i*tau/24;p.sphere(m.metal,0xffcb8c,[.338*Math.sin(a),.433,.338*Math.cos(a)],[.009,.009,.009],undefined,5);
  }
  for(const x of [-.33,.33])p.ring(m.metal,brass,[x,.348,0],.08,.013,[0,Math.PI/2,0]);
  p.spun(m.matte,0x3b2119,[0,.413,0],[[.318,0],[.001,0]],26);
  const rnd=seededRandom(981);for(let i=0;i<26;i++){
    const a=i*2.39,r=Math.sqrt(rnd())*.265;
    p.put(new T.IcosahedronGeometry(1,0),i%5===0?m.glow:m.matte,i%5===0?0xff7228:0x43362c,[r*Math.cos(a),.427+.019*rnd(),r*Math.sin(a)],[0,a,.1],[.043,.017,.032]);
  }
  for(let i=0;i<3;i++){
    const a=i*1.48;p.rod(m.wood,0x795b47,[-.21*Math.cos(a),.434+i*.018,-.21*Math.sin(a)],[.21*Math.cos(a),.443+i*.018,.21*Math.sin(a)],.035,7);
  }
}
