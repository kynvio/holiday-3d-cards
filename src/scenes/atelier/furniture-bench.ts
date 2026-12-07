import * as T from 'three';
import { Workshop, lathe, seededRandom, type XYZ } from '../../engine/geometry';
import { canvas,canvasMap,type Finishes } from './furniture-finishes';

const halfPi=Math.PI/2;
function thinStar(w:Workshop,m:T.Material,cx:number,cy:number,cz:number,r:number){
  let prev:XYZ=[cx,cy,cz+r];
  for(let j=1;j<=10;j++){const a=j*Math.PI/5,reach=j%2?r*.46:r;
    const p:XYZ=[cx+Math.sin(a)*reach,cy,cz+Math.cos(a)*reach];w.rod('bent copper star cutter',m,prev,p,.006,4);prev=p;}
}
function flour(){
  const c=canvas(512,192),random=seededRandom(8813);
  for(let i=0;i<17000;i++){
    const x=random()*512,y=random()*192,weight=.45+.31*Math.sin(x*.021+y*.042)+.22*Math.cos(x*.038-y*.021);
    if(random()>.08+.81*weight**2)continue;
    const size=.5+random()**3*2.4;c.fillStyle='rgba(244,226,186,'+(.16+random()*.66)+')';
    c.fillRect(x,y,size,size*.77);
  }
  return new T.MeshStandardMaterial({map:canvasMap(c),transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1});
}
function piping(w:Workshop,mat:T.Material,points:XYZ[],radius=.008){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  w.part('royal icing piping',new T.TubeGeometry(curve,Math.max(4,Math.ceil(points.length*1.4)),radius,4,false),mat,[0,0,0]);
}

function gingerbread(w:Workshop,m:Finishes){
  const cx=.45,cz=.10,y=1.07;
  w.part('cake stand foot',lathe([[.09,0],[.135,.012],[.12,.025],[.045,.045],[.035,.084],[.06,.113],[.198,.13],[.215,.151],[.21,.16]],22),m.brass,[cx,y,cz],[0,0,0],[1.45,1,1.25]);
  const base=y+.17,wall=.27,top=base+wall;
  w.box('biscuit plinth',m.cream,[cx,base,cz],[.53,.025,.41],[0,0,0],.01);
  const biscuit=new T.Shape();
  biscuit.moveTo(-.217,0);biscuit.lineTo(.217,0);biscuit.lineTo(.217,wall);
  biscuit.lineTo(0,wall+.19);biscuit.lineTo(-.217,wall);biscuit.closePath();
  w.part('spiced gable walls',new T.ExtrudeGeometry(biscuit,{depth:.32,bevelEnabled:false}),m.walnut,[cx,base,cz-.16]);
  const slope=Math.atan2(.19,.217),ridge=top+.19;
  for(const sign of [-1,1]){
    w.box('ginger-snap roof',m.rust,[cx+sign*.113,top+.1,cz],[.319,.032,.395],[0,0,-sign*slope],.008);
    for(let j=0;j<5;j++){
      const x=cx+sign*(.031+j*.046),height=ridge-(.031+j*.046)*Math.tan(slope)+.028;
      const strand:XYZ[]=[];
      for(let k=0;k<=10;k++)strand.push([x+sign*.012*Math.cos(k*Math.PI*.9),height+.009*Math.cos(k*Math.PI*.9),cz-.194+.0388*k]);
      piping(w,m.sugar,strand,.007);
    }
    for(let j=0;j<=7;j++){
      const z=cz-.19+j*.053;w.oval('scalloped icing eave',m.sugar,[cx+sign*.233,top+.011,z],[.017,.018+.008*(j%3),.02],[0,0,0],6);
    }
    for(let j=0;j<3;j++){
      const z=cz-.113+j*.111;
      w.box('glazed sugar window',m.window,[cx+sign*.219,base+.142,z],[.008,.091,.064]);
      for(const dz of [-.034,0,.034])w.rod('iced mullion',m.sugar,[cx+sign*.225,base+.09,z+dz],[cx+sign*.225,base+.194,z+dz],.005,5);
      for(const yy of [.09,.15,.196])w.rod('iced sill',m.sugar,[cx+sign*.225,base+yy,z-.037],[cx+sign*.225,base+yy,z+.037],.005,5);
    }
  }
  for(const sign of [-1,1]){
    const z=cz+sign*.165;
    piping(w,m.sugar,[[cx-.23,top,z],[cx,top+.202,z],[cx+.23,top,z]],.012);
    for(const x of [-.14,.14]){
      w.box('honey-glass pane',m.window,[cx+x,base+.151,z],[.082,.09,.008]);
      for(const dx of [-.042,0,.042])w.rod('icing lattice',m.sugar,[cx+x+dx,base+.099,z+sign*.008],[cx+x+dx,base+.20,z+sign*.008],.005,5);
      for(const yy of [.103,.15,.197])w.rod('icing lattice bar',m.sugar,[cx+x-.045,base+yy,z+sign*.008],[cx+x+.045,base+yy,z+sign*.008],.005,5);
    }
    w.box('biscuit front door',m.dark,[cx,base+.082,z],[.084,.164,.012]);
    piping(w,m.sugar,[[cx-.045,base+.007,z+sign*.01],[cx-.045,base+.14,z+sign*.01],[cx,base+.175,z+sign*.01],[cx+.045,base+.14,z+sign*.01],[cx+.045,base+.007,z+sign*.01]],.007);
    w.ring('round gingerbread attic window',m.sugar,[cx,top+.048,z+sign*.014],.03,.006,[0,0,0],12);
    for(let k=0;k<7;k++)w.oval('icing pearls',m.sugar,[cx-.17+.057*k,top-.011,z+sign*.012],[.009,.012,.005],[0,0,0],6);
  }
  w.rod('icing roof ridge',m.sugar,[cx,ridge+.028,cz-.20],[cx,ridge+.028,cz+.20],.013,7);
  w.box('gingerbread chimney',m.rust,[cx+.082,ridge+.035,cz-.08],[.052,.12,.055],[0,0,0],.007);
}
function musicBox(w:Workshop,m:Finishes,cylinder:T.MeshStandardMaterial){
  const x=-.48,y=1.065,z=-.035;
  w.box('music box feet',m.brass,[x,y+.02,z],[.48,.029,.285],[0,0,0],.011);
  w.box('music box marquetry case',m.walnut,[x,y+.097,z],[.50,.14,.3],[0,0,0],.018);
  w.box('music box lip',m.brass,[x,y+.171,z],[.508,.012,.308]);
  w.box('raised instrument lid',m.walnut,[x,y+.316,z-.152],[.50,.29,.036],[-.12,0,0],.014);
  w.box('inner lid gold border',m.brass,[x,y+.315,z-.128],[.452,.24,.012],[-.12,0,0],.006);
  w.box('mirror in lid',m.patina,[x,y+.316,z-.117],[.435,.223,.012],[-.12,0,0],.007);
  for(let i=0;i<21;i++){const u=i/20;w.rod('graduated steel music comb',m.bright,[x-.16+u*.32,y+.183,z+.12],[x-.16+u*.32,y+.213,z+.057-u*.017],.003,4);}
  for(const sign of [-1,1])w.box('cylinder pillow block',m.brass,[x+sign*.181,y+.22,z],[.028,.083,.09],[0,0,0],.008);
  w.ring('case key escutcheon',m.bright,[x,y+.096,z+.152],.023,.004,[0,0,0],12);
  const pins=new Workshop();
  pins.drum('pinned brass musical cylinder',cylinder,[0,0,0],.054,.054,.32,[0,0,halfPi],16);
  for(let i=0;i<63;i++){const a=2*Math.PI*((i*13)%31)/31; const px=-.15+(i%23)*.013;
    pins.box('pinned musical note',m.patina,[px,.054*Math.cos(a),.054*Math.sin(a)],[.011,.007,.009],[a,0,0]);}
  const drum=pins.build('pinned drum axle');drum.position.set(x,y+.24,z);return drum;
}

export function makeBench(m:Finishes){
  const w=new Workshop(),r=seededRandom(3833);
  w.box('laminated top',m.walnut,[0,.964,0],[2.9,.176,1.0],[0,0,0],.026);
  w.box('woodworkers tool well',m.dark,[0,1.057,-.43],[2.80,.02,.102]);
  w.part('scattered flour',new T.PlaneGeometry(2.8,.85),flour(),[0,1.055,.023],[-halfPi,0,0]);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    w.box('massive through-tenoned leg',m.walnut,[sx*1.21,.456,sz*.345],[.152,.91,.145],[0,0,0],.012);
    w.box('exposed end grain tenon',m.dark,[sx*1.21,.235,sz*.424],[.09,.065,.015]);
  }
  for(const sign of [-1,1]){
    w.box('mortised bench rail',m.dark,[0,.25,sign*.35],[2.51,.12,.080],[0,0,0],.008);
    w.box('short end rail',m.dark,[sign*1.21,.25,0],[.095,.12,.75]);
    w.box('skirt',m.dark,[0,.821,sign*.38],[2.65,.14,.082]);
  }
  for(let j=0;j<11;j++)w.drum('brass bench dog',m.brass,[-1.26+j*.25,1.057,.381],.018,.017,.008,[0,0,0],8);
  w.box('vise cheek',m.walnut,[-.91,.858,.55],[.47,.236,.14],[0,0,0],.022);
  w.drum('cast iron vise boss',m.patina,[-.91,.847,.652],.063,.063,.093,[halfPi,0,0],12);
  w.rod('vise sliding tommy bar',m.brass,[-1.044,.99,.70],[-.766,.69,.70],.013);
  for(const [xx,yy] of [[-1.044,.99],[-.766,.69]])w.oval('vise stop bead',m.walnut,[xx,yy,.70],[.028,.028,.028],[0,0,0],8);
  w.part('maple rolling pin',lathe([[.012,-.27],[.028,-.263],[.028,-.21],[.018,-.16],[.049,-.14],[.057,-.12],[.057,.12],[.048,.14],[.019,.16],[.026,.21],[.027,.258],[.012,.27]],16),m.walnut,[-1.00,1.114,.207],[0,.15,1.46]);
  for(const [x,z] of [[-.13,.282],[.04,.213],[.201,.305]])thinStar(w,m.bright,x,1.067,z,.064);
  // Articulated magnifier with parallel links, worm-adjuster knuckles and a spun shade.
  const lampX=-.14,lampZ=-.22;
  w.part('weighted lamp base',lathe([[.18,0],[.188,.014],[.17,.041],[.112,.053],[.078,.067],[.052,.077],[.040,.095]],24),m.brass,[lampX,1.056,lampZ]);
  const shoulder:XYZ=[lampX,1.20,lampZ],elbow:XYZ=[lampX-.43,2.13,lampZ-.012],knuckle:XYZ=[lampX+.15,2.035,lampZ+.17];
  for(const side of [-1,1]){
    const p=side*.027;
    for(const [a,b] of [[shoulder,elbow],[elbow,knuckle]])w.rod('paired brass stay',m.brass,[a[0]+p,a[1],a[2]],[b[0]+p,b[1],b[2]],.011,8);
  }
  for(const a of [shoulder,elbow,knuckle]){
    w.drum('lamp knuckle',m.brass,a,.048,.048,.066,[halfPi,0,0],14);
    w.drum('slotted screw',m.patina,[a[0],a[1],a[2]+.037],.025,.025,.009,[halfPi,0,0],10);
  }
  w.rod('shade neck',m.brass,knuckle,[knuckle[0]+.025,1.945,knuckle[2]+.06],.021);
  const shade:XYZ=[knuckle[0]+.034,1.79,knuckle[2]+.075];
  w.part('hammered bell shade',lathe([[.198,0],[.207,.009],[.203,.026],[.181,.06],[.139,.108],[.088,.145],[.050,.154],[.047,.17],[.029,.18]],28),m.brass,shade,[-.15,0,-.13]);
  w.ring('brass magnifier rim',m.bright,shade,.203,.009,[halfPi-.15,0,-.13],32);
  const diffuser=m.window.clone();
  w.drum('frosted diffuser',diffuser,[shade[0],shade[1]+.015,shade[2]],.193,.195,.006,[-.15,0,-.13],28);
  // The paper is fixed to a timber backing; the glass jars stand on its cap shelf.
  for(const xx of [-.88,.89])w.box('rack upright',m.dark,[xx,1.92,-.48],[.058,1.75,.059]);
  w.box('drafting pinboard',m.dark,[0,1.97,-.46],[2.17,.853,.049],[0,0,0],.013);
  w.part('rocking horse engineering plate',new T.PlaneGeometry(1.29,.78),m.diagram,[-.20,1.96,-.427],[0,0,-.027]);
  const detailPage=new T.PlaneGeometry(.56,.63);
  const uv=detailPage.getAttribute('uv');
  for(let i=0;i<uv.count;i++)uv.setXY(i,.555+uv.getX(i)*.43,.025+uv.getY(i)*.96);
  w.part('gear disassembly study',detailPage,m.diagram,[.72,1.91,-.420],[0,0,.045]);
  for(const xx of [-.8,.39,.48,.96])w.drum('tarnished push pin',m.brass,[xx,2.277,-.404],.010,.010,.013,[halfPi,0,0],8);
  w.box('spice shelf',m.walnut,[0,2.44,-.433],[2.49,.074,.31],[0,0,0],.011);
  for(const x of [-1.03,1.03])w.rod('shelf knee',m.dark,[x,2.22,-.54],[x,2.411,-.31],.025,4);
  for(let i=0;i<8;i++){
    const x=-1.08+.22*i,rad=.054+r()*.027,h=.185+r()*.123;
    w.part('blown spice jar',lathe([[rad*.7,0],[rad,.014],[rad,h*.72],[rad*.75,h*.83],[rad*.72,h],[rad*.78,h*1.03]],11),m.glass,[x,2.479,-.408]);
    w.drum('jar preserves',i%3===0?m.cream:i%3===1?m.rust:m.walnut,[x,2.492+h*.31,-.408],rad*.913,rad*.913,h*.60,[0,0,0],12);
    w.drum('slightly oxidized cap',m.brass,[x,2.489+h,-.408],rad*.83,rad*.79,.027,[0,0,0],14);
    w.box('cream jar label',m.cream,[x,2.50+h*.36,-.408+rad],[rad,.052,.003],[0,r()*.18,0]);
  }
  for(let j=0;j<5;j++){
    const x=.67+j*.081,h=.26+(j%3)*.055;
    w.box('sewn book',j%3===0?m.forest:j%3===1?m.rust:m.dark,[x,2.482+h/2,-.428],[.075,h,.208],[0,0,j*.022],.004);
    for(const band of [.036,h-.047])w.box('book spine tooling',m.brass,[x,2.483+band,-.318],[.060,.009,.004]);
  }
  gingerbread(w,m);const cylinder=m.bright.clone(),drum=musicBox(w,m,cylinder);
  const root=w.build('Confectioner’s joinery bench');root.position.set(-2.74,0,-1.43);root.rotation.y=1.04;root.add(drum);
  const lamp=new T.PointLight('#ffbd75',1.35,2.85,2);lamp.position.set(shade[0],shade[1]-.045,shade[2]+.02);
  const paperLight=new T.PointLight('#ffc78c',.32,1.8,2);paperLight.position.set(-.36,2.06,.19);root.add(lamp,paperLight);
  root.traverse(obj=>{if(obj instanceof T.Mesh && [m.glass].includes(obj.material as typeof m.glass))obj.userData.wireframeMode='skip';});
  return {root,drum,cylinder,diffuser,lamp,paperLight};
}
