import * as T from 'three';
import { Workshop, extrude, lathe, type XYZ } from '../../engine/geometry';
import { wheelFinish, type RoomPalette } from './room-surfaces';

const tau=Math.PI*2;
const front=-3.14, clockY=2.35;
function contour(points:number[][]){
  const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s;
}
function perforation(points:number[][]){
  const p=new T.Path();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p;
}

/** Cycloidal tooth shoulders and separate pierced webs keep the brass train legible in silhouette. */
export function wheel(radius:number, teeth:number, depth:number, bevel=.0025) {
  const root=radius*(1-1.85/teeth), shape=new T.Shape();
  for(let t=0;t<teeth;t++) for(const [fraction,r] of [[-.48,root],[-.31,root],[-.20,radius],[.16,radius],[.26,radius*.991],[.36,root]]){
    const a=(t+fraction)/teeth*tau,x=Math.cos(a)*r,y=Math.sin(a)*r;
    if(t===0 && fraction===-.48)shape.moveTo(x,y);else shape.lineTo(x,y);
  }
  shape.closePath();
  const spokes=teeth>21?6:5;
  for(let i=0;i<spokes;i++){
    const b=i/spokes*tau,e=(i+1)/spokes*tau, ri=radius*.27,ro=radius*.75, hole=new T.Path();
    const pt=(r:number,a:number)=>new T.Vector2(r*Math.cos(a),r*Math.sin(a));
    const a=pt(ri,b+.15),d=pt(ro,e-.08),c=pt(ri,e-.15),f=pt(ro,b+.08);
    hole.moveTo(a.x,a.y);hole.lineTo(f.x,f.y);hole.absarc(0,0,ro,b+.08,e-.08,false);
    hole.lineTo(d.x,d.y);hole.lineTo(c.x,c.y);hole.absarc(0,0,ri,e-.15,b+.15,true);hole.closePath();shape.holes.push(hole);
  }
  const bore=new T.Path();bore.absarc(0,0,radius*.1,0,tau,true);shape.holes.push(bore);
  return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:4});
}

function applique(w:Workshop,m:T.Material,a:number,r:number,points:number[][],z:number){
  const g=extrude(contour(points),.019,0);g.translate(0,r,0);g.rotateZ(-a);
  w.part('raised serif on skeleton chapter ring',g,m,[0,clockY,front+z]);
}
function roman(w:Workshop,m:RoomPalette,i:number){
  const numeral=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i];
  const widths=[...numeral].map(letter=>letter==='I'?.062:.112);
  const spacing=.017,total=widths.reduce((a,b)=>a+b,0)+(numeral.length-1)*spacing;
  // Every numeral follows the radius, including VI at six o’clock.
  const a=i*tau/12,r=1.416,h=.234;
  let cursor=-total/2;
  for(let j=0;j<numeral.length;j++){
    const width=widths[j],left=cursor,right=cursor+width,mid=cursor+width/2;
    const stroke=(x0:number,x1:number,t:number)=>{
      const foot=t+.010,tip=t+.009;
      applique(w,m.brass,a,r,[[x0-foot,0],[x0+foot,0],[x0+foot,.011],[x0+t,.020],[x1+t,h-.020],[x1+tip,h-.011],
        [x1+tip,h],[x1-tip,h],[x1-tip,h-.011],[x1-t,h-.020],[x0-t,.020],[x0-foot,.011]],.056);
    };
    if(numeral[j]==='I')stroke(mid,mid,.016);
    else if(numeral[j]==='V'){stroke(mid,left+.008,.015);stroke(mid,right-.008,.0085);}
    else {stroke(left+.01,right-.01,.009);stroke(right-.01,left+.01,.015);}
    cursor+=width+spacing;
  }
}
function hand(length:number,width:number,m:RoomPalette){
  const w=new Workshop();
  const points=[[-.016,-.19],[-.048,-.12],[-.024,-.035],[-width*.38,.17],[-width*.36,length*.44],[-width,length*.59],[-width*.30,length*.77],[0,length],
    [width*.30,length*.77],[width,length*.59],[width*.36,length*.44],[width*.38,.17],[.024,-.035],[.048,-.12],[.016,-.19]];
  const sh=contour(points);
  sh.holes.push(perforation([[0,length*.49],[-width*.54,length*.59],[0,length*.70],[width*.54,length*.59]]));
  w.part('pierced spear hand',extrude(sh,.020,.004),m.gilt,[0,0,0]);
  w.ring('counterpoise eye',m.gilt,[0,-.194,.014],.043,.011,[0,0,0],18);
  w.rod('polished hand ridge',m.gilt,[0,.13,.025],[0,length*.43,.025],.009,5);
  return w.build('lancet hand with open counterpoise');
}

export function skeletonClock(m:RoomPalette){
  const w=new Workshop();
  const surround=lathe([[1.648,-.07],[1.80,-.07],[1.81,.005],[1.795,.023],[1.711,.054],[1.685,.061],[1.648,.028],[1.648,-.07]],88);
  w.part('turned brass window rebate',surround,m.brass,[0,clockY,front],[Math.PI/2,0,0]);
  for(const [radius,tube,z] of [[1.816,.035,.004],[1.679,.018,.067],[1.422,.016,.072],[.106,.02,.19]]){
    w.part('polished circular bezel',new T.TorusGeometry(radius,tube,5,radius<.2?24:88),m.gilt,[0,clockY,front+z]);
  }
  for(let i=0;i<60;i++){
    const a=i*tau/60,big=i%5===0,r=1.647;
    w.box('engraved circular minute division',m.iron,[Math.sin(a)*r,clockY+Math.cos(a)*r,front+.062],[big?.015:.007,big?.064:.037,.016],[0,0,-a]);
    if(i%2===0){
      const x=Math.sin(a)*1.754,y=clockY+Math.cos(a)*1.754;
      w.drum('slotted bezel screw',m.iron,[x,y,front+.034],.014,.014,.012,[Math.PI/2,0,0],8);
    }
  }
  for(let i=0;i<12;i++)roman(w,m,i);
  for(const a of [0,Math.PI/2]){
    w.box('slender central structural glazing bar',m.iron,[0,clockY,front-.033],[.015,3.295,.024],[0,0,a]);
  }
  w.drum('concentric escapement boss',m.brass,[0,clockY,front+.11],.115,.132,.18,[Math.PI/2,0,0],36);
  w.drum('end of keyed axle',m.gilt,[0,clockY,front+.241],.049,.07,.046,[Math.PI/2,0,0],24);
  const base=w.build('skeleton Roman clock aperture'),minute=hand(1.315,.054,m),hour=hand(1.036,.079,m);
  hour.position.set(0,clockY,front+.132);minute.position.set(0,clockY,front+.169);base.add(hour,minute);
  const windowTarget=new T.Mesh(new T.CircleGeometry(1.646,56),new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}));
  windowTarget.visible=false;windowTarget.userData.wireframeMode='skip';windowTarget.position.set(0,clockY,front);base.add(windowTarget);
  return {base,windowTarget,update(t:number){minute.rotation.z=-(9.1+t/60)*tau/60;hour.rotation.z=-(10.15167+t/3600)*tau/12;}};
}

export function gearTrain(m:RoomPalette){
  const group=new T.Group();group.name='two exposed compound gear trains';
  const gears:{node:T.Group; teeth:number;direction:number;angle:number}[]=[];
  const hardware=new Workshop(),oiledBronze=wheelFinish(m.brass);
  const module=.034, pitch=(teeth:number)=>teeth*module, z=front+.17;
  for(const sign of [-1,1]){
    let x=sign*2.98,y=2.85;
    const teeth=sign<0?[19,13,17]:[18,13,16];
    const angles=sign<0?[.78,.44]:[2.34,2.70];
    let phase=sign<0?.13:.075;
    for(let j=0;j<teeth.length;j++){
      const n=teeth[j],w=new Workshop(),rr=pitch(n);
      if(j){
        const a=angles[j-1],previous=teeth[j-1];
        const lastX=x,lastY=y;
        x+=(pitch(n)+pitch(previous))*Math.cos(a);
        y+=(pitch(n)+pitch(previous))*Math.sin(a);
        const span=Math.hypot(x-lastX,y-lastY);
        hardware.box('visible clockwork bearing rail',m.iron,[(x+lastX)/2,(y+lastY)/2,z-.109],[span+.10,.114,.069],[0,0,a]);
        hardware.rod('brass lip on the escapement bridge',m.brass,[lastX,lastY+.047,z-.071],[x,y+.047,z-.071],.010,6);
        // At the shared line of centres the preceding tip meets the following valley.
        phase=a+Math.PI-(Math.PI-previous*(a-phase))/n;
      }
      w.part('toothed wheel with pierced spokes',wheel(rr+module*.7,n,.07,j===0?.0032:0),oiledBronze,[0,0,0]);
      for(let k=0;k<6;k++){
        const a=k*tau/6,pos:XYZ=[rr*.70*Math.cos(a),rr*.70*Math.sin(a),.079];
        w.drum('peened spoke rivet',m.gilt,pos,.015,.016,.009,[Math.PI/2,0,0],6);
      }
      w.part('hobbed rim bead',new T.TorusGeometry(rr*.86,.008,3,36),m.gilt,[0,0,.074]);
      w.drum('bearing shoulder',oiledBronze,[0,0,.069],rr*.20,rr*.245,.091,[Math.PI/2,0,0],16);
      w.drum('square keyed centre',m.gilt,[0,0,.147],rr*.061,rr*.078,.046,[Math.PI/2,0,0],6);
      const node=w.build('working wheel '+n);node.position.set(x,y,z);node.rotation.z=phase;
      group.add(node);gears.push({node,teeth:n,direction:j%2?-1:1,angle:phase});
      hardware.drum('old iron axle',m.iron,[x,y,front-.06],.065,.09,.53,[Math.PI/2,0,0],12);
      hardware.ring('axle wall plate',m.iron,[x,y,front-.074],rr*.38,.037,[0,0,0],16);
    }
  }
  group.add(hardware.build('bearing plates'));
  let turn=0;
  return {group,update(dt:number,speed:number,gravity:boolean){
    turn+=(gravity?-2.2:1)*(1+speed*10)*dt*.47;
    for(const g of gears)g.node.rotation.z=g.angle+g.direction*turn/g.teeth;
  }};
}

export function clockWeights(m:RoomPalette){
  const root=new T.Group();root.name='pair of hanging brass descending weights';
  const nodes:T.Group[]=[];
  for(const [i,x,len] of [[0,-2.28,1.36],[1,-1.99,1.03]]){
    const w=new Workshop(); const count=Math.round(len/.083),step=len/count;
    for(let j=0;j<count;j++){
      const geo=new T.TorusGeometry(.032,.0075,3,8);geo.scale(.66,1.33,1);
      w.part('alternating forged chain link',geo,m.brass,[0,-(.03+j*step),0],[0,j%2?1.17:0,0]);
    }
    w.ring('forged suspension eye',m.gilt,[0,-len-.028,0],.037,.009,[0,0,0],14);
    w.part('lathe cut falling barrel',lathe([[.014,-.49],[.063,-.476],[.08,-.447],[.081,-.420],[.065,-.409],[.069,-.10],[.08,-.094],[.081,-.067],[.061,-.05],[.040,-.029],[.019,-.014]],24),m.brass,[0,-len-.036,0]);
    const barrel=w.build('suspended barrel '+i);barrel.position.set(x,3.87,-2.91);nodes.push(barrel);root.add(barrel);
  }
  return {root,update(t:number,push:number){nodes.forEach((o,i)=>o.rotation.z=Math.sin(t*2.38+i*.43)*(.007+.139*push));}};
}

export function carvingBird(w:Workshop,m:RoomPalette,pos:XYZ,scale=1){
  const [x,y,z]=pos,s=scale;
  w.oval('carved cuckoo breast',m.wood,[x,y+.14*s,z],[.105*s,.115*s,.175*s],[.20,0,0],12);
  w.oval('carved cuckoo head',m.wood,[x,y+.235*s,z+.10*s],[.075*s,.076*s,.077*s],[0,0,.12],10);
  w.part('small pointed beak',new T.ConeGeometry(.029*s,.078*s,6),m.gilt,[x,y+.229*s,z+.191*s],[Math.PI/2,0,0]);
  for(const sign of [-1,1]){
    w.oval('chiseled individual wing',m.brass,[x+sign*.077*s,y+.154*s,z-.018*s],[.034*s,.071*s,.14*s],[-.22,sign*.16,0],10);
    w.oval('onyx bird eye',m.black,[x+sign*.051*s,y+.247*s,z+.143*s],[.012*s,.012*s,.012*s],[0,0,0],7);
    w.rod('bird claws',m.iron,[x+sign*.044*s,y+.009*s,z+.058*s],[x+sign*.047*s,y+.074*s,z+.031*s],.008*s,5);
    w.oval('split tail feather',m.wood,[x+sign*.027*s,y+.134*s,z-.176*s],[.038*s,.024*s,.116*s],[.35,sign*.11,0],8);
  }
}

export function cuckooNiche(m:RoomPalette){
  const box=new Workshop(), hinge:T.Group[]=[],root=new T.Group(),birdW=new Workshop();
  root.name='cuckoo automaton';
  root.position.set(-2.43,1.88,-3.055);
  box.box('carved small door niche',m.beam,[0,0,0],[.55,.49,.18],[0,0,0],.012);
  box.box('shadow in projecting niche',m.black,[0,-.010,.099],[.36,.33,.045]);
  box.box('balcony projecting lip',m.wood,[0,-.211,.117],[.67,.052,.42],[0,0,0],.013);
  for(const sign of [-1,1]){
    box.box('gable cap',m.wood,[sign*.152,.29,.025],[.387,.087,.36],[0,0,-sign*.45],.015);
    box.drum('niche fluted jamb',m.gilt,[sign*.235,-.01,.10],.023,.029,.39);
    const shutter=new Workshop(),node=new T.Group();
    shutter.box('raised paneled walnut shutter',m.wood,[-sign*.09,0,0],[.178,.345,.041],[0,0,0],.009);
    shutter.box('raised shutter field',m.brass,[-sign*.09,.008,.021],[.121,.246,.012],[0,0,0],.005);
    shutter.box('recessed panel field',m.beam,[-sign*.09,.008,.029],[.100,.21,.009]);
    node.add(shutter.build('little hinged shutter'));node.position.set(sign*.184,0,.136);
    hinge.push(node);root.add(node);
  }
  carvingBird(birdW,m,[0,-.189,0],.85);
  const bird=birdW.build('mechanical wooden cuckoo');root.add(box.build('carved bird house'),bird);
  return {root,update(t:number,k:number){
    for(let j=0;j<2;j++)hinge[j].rotation.y=(j?1:-1)*(.26+k*1.42);
    bird.position.z=.011+k*.36;bird.rotation.x=k*Math.sin(t*11)*.12;
  }};
}
