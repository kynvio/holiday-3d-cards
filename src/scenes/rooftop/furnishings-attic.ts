import * as T from 'three';
import { extrude, seededRandom } from '../../engine/geometry';
import { Parts, tau, type FinishSet, type V } from './furnishings-craft';

const brass=0xe7bd7d;
function lantern(p:Parts,m:FinishSet,x:number,y:number,z:number,size:number){
  const l=p.at([x,y,z],undefined,[size,size,size]);
  l.spun(m.metal,0x4e4436,[0,0,0],[[.10,0],[.135,.021],[.103,.044],[.112,.058]],4,[0,.79,0]);
  l.spun(m.glow,0xffc477,[0,.064,0],[[.087,0],[.121,.205],[.114,.212]],4,[0,.79,0]);
  for(const a of [.785,2.356,3.927,5.498])
    l.rod(m.metal,0x755e42,[.101*Math.cos(a),.051,.101*Math.sin(a)],[.139*Math.cos(a),.275,.139*Math.sin(a)],.010,5);
  l.spun(m.metal,0x4d4236,[0,.27,0],[[.142,0],[.154,.013],[.092,.044],[.043,.076],[.024,.087]],4,[0,.79,0]);
  l.ring(m.metal,brass,[0,.389,0],.034,.006);
}

const atticOrigin:V=[-3.30,0,3.72];
export const atticYaw=Math.PI-.12;
const size=.85;
function atticPoint(x:number,y:number,z:number):V {
  return [atticOrigin[0]+size*(Math.cos(atticYaw)*x+Math.sin(atticYaw)*z),
    size*y,atticOrigin[2]+size*(-Math.sin(atticYaw)*x+Math.cos(atticYaw)*z)];
}
export const atticDoor=atticPoint(-.16,.97,.787);
export const atticBell=atticPoint(.452,1.505,.838);

function snowTile(){
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=208;
  const relief=document.createElement('canvas');relief.width=640;relief.height=208;
  const ctx=canvas.getContext('2d')!,height=relief.getContext('2d')!,rnd=seededRandom(6795);
  const color=ctx.createImageData(640,208),bump=height.createImageData(640,208);
  for(let y=0;y<208;y++)for(let x=0;x<640;x++){
    const row=Math.floor(y/35),v=(y%35)/35,s=(x+16*(row%2))/32,u=s-Math.floor(s);
    const glaze=Math.sin(Math.floor(s)*23+row*41)*14+Math.sin(u*Math.PI)*8;
    const gap=Math.min(u,1-u)<.032||v<.061;
    const granules=(rnd()-.5)*15;
    const drift=Math.sin(x*.022+y*.023)*.20+Math.sin(x*.054-y*.031)*.15+Math.cos((x+y)*.18)*.065+Math.sin(s*1.4)*.09;
    const snow=Math.max(0,Math.min(1,((1-v)*.26+drift+(.11-.19*y/208)+(rnd()-.5)*.16)*5.8));
    const glazeRGB=[133+glaze,76+glaze*.70,55+glaze*.62],snowRGB=[192,196,189];
    const i=(y*640+x)*4;
    for(let c=0;c<3;c++)color.data[i+c]=(gap?glazeRGB[c]*.56:glazeRGB[c])*(1-snow)+snowRGB[c]*snow+granules;
    color.data[i+3]=255;
    const h=gap?65:133+Math.sin(Math.PI*u)*11+snow*65+granules;bump.data.set([h,h,h,255],i);
  }
  ctx.putImageData(color,0,0);height.putImageData(bump,0,0);
  const map=new T.CanvasTexture(canvas),bumpMap=new T.CanvasTexture(relief);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const m=new T.MeshStandardMaterial({map,bumpMap,bumpScale:.013,roughnessMap:bumpMap,roughness:.88,vertexColors:true});m.name='wind-scoured terracotta pantiles';return m;
}

export function attic(all:Parts,m:FinishSet,poster:T.Material){
  const p=all.at(atticOrigin,[0,atticYaw,0],[size,size,size]);
  const pale=0xffe8c2,stone=0xc8b8a3,tile=snowTile();
  p.box(m.stone,stone,[0,1.03,0],[2.85,2.06,1.35]);
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      p.box(m.stone,i%2?0xf2ddc0:0xd4c6ae,[side*1.42,.19+i*.337,.637],[i%2?.19:.235,.31,.134]);
      p.box(m.stone,0xc7bca6,[side*1.42,.19+i*.337,-.63],[.20,.312,.13]);
    }
  }
  const roofEnd=new T.Shape();roofEnd.moveTo(-.69,0);roofEnd.lineTo(0,.58);roofEnd.lineTo(.69,0);roofEnd.closePath();
  p.put(extrude(roofEnd,2.83,0),m.stone,stone,[-1.416,2.05,0],[0,Math.PI/2,0]);
  const pitch=.66;
  for(const side of [-1,1]){
    p.box(m.wood,0xccac85,[0,2.322,side*.395],[3.17,.10,.98],[side*pitch,0,0]);
    p.box(tile,0xffffff,[0,2.362,side*.39],[3.18,.08,.99],[side*pitch,0,0]);
    // Snow survives in wind shadows; bare pantiles remain visible between the drifts.
    for(let j=0;j<13;j++){
      const x=-1.44+j*.24,r=.13+.04*Math.sin(j*11);
      p.sphere(m.matte,0xcbd1c9,[x,2.686+.006*Math.sin(j*31),side*.030],[r,.032,.11+.035*Math.cos(j*18)],[side*pitch,0,0],6);
    }
    for(let i=0;i<18;i++){
      const x=-1.49+i*.175;
      p.box(m.matte,i%3?0xa25e49:0xb87554,[x,2.069+Math.sin(i)*.009,side*.778],[.166,.050,.15],[side*pitch,0,0]);
      if(i%5!==2)p.sphere(m.matte,0xd1d4ca,[x,2.093,side*.79],[.100,.029,.080],[side*pitch,0,0],5);
    }
  }
  p.box(m.wood,0xd6bb9b,[0,2.028,.738],[3.02,.11,.10]);
  p.box(m.stone,0xd9c6ab,[-.79,2.56,-.04],[.28,.73,.25]);
  p.box(m.stone,0xaa9881,[-.79,2.932,-.04],[.34,.066,.30]);
  p.box(m.matte,0xc9d1cb,[-.79,2.985,-.04],[.34,.043,.30]);
  // An attic casement faces the reverse camera across the side wall.
  const casement=p.at([-1.433,0,-.037],[0,-Math.PI/2,0]);
  const w=new T.Shape();w.moveTo(-.297,.86);w.lineTo(.297,.86);w.lineTo(.297,1.46);
  w.absarc(0,1.46,.297,0,Math.PI,false);w.lineTo(-.297,.86);
  casement.put(extrude(w,.028,.002),m.wood,0xecc49b);
  const pane=casement.at([0,0,.039]);
  pane.box(m.glow,0xad8b58,[0,1.176,0],[.505,.56,.014]);
  for(let col=-2;col<=2;col++){
    const px=col*.095,cap=.195*Math.sqrt(Math.max(0,1-(px/.25)**2));
    pane.box(m.glow,0xb99868,[px,1.456+cap*.5,0],[.077,cap,.014]);
  }
  for(const x of [-.255,0,.255])pane.box(m.metal,0x69573e,[x,1.186,.018],[.019,.588,.029]);
  for(const y of [.895,1.186,1.464])pane.box(m.wood,0xf5d398,[0,y,.020],[.535,.024,.035]);
  for(let i=0;i<9;i++){
    const a=(i+.5)*Math.PI/9;
    pane.box(m.stone,0xe3cfad,[.294*Math.cos(a),1.46+.294*Math.sin(a),.007],[.108,.061,.063],[0,0,a+Math.PI/2]);
  }
  for(const sign of [-1,1]){
    for(let i=0;i<3;i++)pane.box(m.wood,0x99a28e,[sign*(.35+i*.059),1.202,.023],[.056,.661,.035]);
    for(const y of [.967,1.43])pane.box(m.metal,0x526155,[sign*.41,y,.042],[.17,.027,.017]);
  }
  pane.box(m.stone,0xe1d2b7,[0,.843,.045],[.78,.076,.155]);
  pane.box(m.matte,0xd8d9c8,[-.05,.89,.061],[.62,.023,.124]);
  const door=p.at([-.16,0,.696]);
  const d=new T.Shape();d.moveTo(-.44,.03);d.lineTo(.44,.03);d.lineTo(.44,1.4);d.absarc(0,1.4,.44,0,Math.PI,false);d.lineTo(-.44,.03);
  door.put(extrude(d,.065,.004),m.wood,pale);
  for(let i=0;i<9;i++){
    const x=(i-4)*.088,h=1.39+Math.sqrt(.42**2-x*x);
    door.box(m.wood,i%3===0?0xdfc79f:pale,[x,h/2+.03,.079],[.083,h-.05,.018]);
  }
  for(const x of [-.49,.49])door.box(m.stone,0xf3dcb5,[x,.72,.043],[.105,1.44,.10]);
  for(let i=0;i<11;i++){
    const a=Math.PI*(i+.5)/11;
    door.box(m.stone,i%3===0?0xeedec0:0xcab394,[.484*Math.cos(a),1.41+.484*Math.sin(a),.047],[.143,.103,.11],[0,0,a+Math.PI/2]);
  }
  for(const yy of [.32,1.03])door.box(m.metal,0x53493b,[-.258,yy,.105],[.30,.04,.016]);
  door.sphere(m.metal,brass,[.304,.85,.118],[.036,.042,.049]);
  door.ring(m.matte,0x39503c,[0,1.43,.111],.185,.050);
  for(let i=0;i<21;i++){
    const a=i*2.399;
    door.sphere(m.matte,i%3?0x54705b:0x73816a,[Math.sin(a)*.192,1.43+Math.cos(a)*.19,.139],[.028,.049,.020],[0,0,-a-.6],6);
    if(i%4===0)door.sphere(m.matte,0xa24f39,[.17*Math.sin(a),1.43+.17*Math.cos(a),.158],[.020,.019,.014],undefined,6);
  }
  door.box(m.matte,0x973d2b,[0,1.591,.168],[.109,.043,.022],[0,0,-.17]);
  p.tube(m.metal,brass,[[.452,1.63,.68],[.452,1.71,.76],[.452,1.63,.825]],.014,8);
  p.spun(m.metal,brass,[.452,1.454,.83],[[.075,0],[.073,.018],[.049,.042],[.040,.112],[.023,.139],[.008,.147]],14);
  p.sphere(m.metal,brass,[.452,1.451,.83],[.022,.031,.022],undefined,7);
  p.box(m.stone,0xd7caba,[-.16,.054,.83],[1.11,.105,.32]);
  const frame=p.at([-.976,1.13,.69]);
  frame.box(m.wood,0xf9d2a1,[0,0,0],[.642,.877,.049]);
  frame.box(m.metal,brass,[0,0,.029],[.607,.835,.009]);
  frame.put(new T.PlaneGeometry(.567,.799),poster,0xffffff,[0,0,.044]);
  lantern(p,m,.929,1.08,.845,1.17);
  p.rod(m.metal,0x4c473f,[.93,1.56,.68],[.93,1.56,.85],.024,6);
  // Tin archive cases settle on three open oak shelves.
  const rack=p.at([1.18,0,.99]);
  for(const x of [-.205,.205])for(const z of [-.15,.15])rack.box(m.metal,0x52493b,[x,.46,z],[.027,.92,.028]);
  for(let i=0;i<3;i++){
    const h=.10+i*.31;rack.box(m.wood,pale,[0,h,0],[.44,.041,.36]);
    for(let j=0;j<2;j++){
      const y=h+.029+j*.067;
      rack.spun(m.metal,(i+j)%2?0xaa9e85:0x948d7b,[.01*j,y,0],[[.14,0],[.147,.011],[.145,.042],[.15,.047],[.15,.056],[.131,.059]],14);
    }
  }
  const board=all.at([.12,0,4.09],[0,Math.PI-.07,0]);
  for(const x of [-.47,.47]){
    board.box(m.wood,0xffe4b8,[x,.99,0],[.072,1.97,.081]);
    board.box(m.metal,brass,[x,.103,0],[.080,.19,.091]);
    board.box(m.wood,0xf2d5ad,[x,.054,.012],[.17,.095,.31]);
  }
  board.box(m.wood,0xffdab0,[0,1.19,0],[.95,1.36,.088],undefined,.015);
  board.box(m.metal,brass,[0,1.19,.051],[.884,1.295,.013]);
  board.put(new T.PlaneGeometry(.837,1.237),poster,0xffffff,[0,1.19,.062]);
  board.box(m.wood,0xf4d2a5,[0,1.936,0],[1.077,.12,.155]);
  board.box(m.matte,0xd5d8ce,[0,2.009,0],[1.065,.041,.144]);
  lantern(board,m,-.42,.065,.223,.77);
  const bench=all.at([1.55,0,3.75],[0,Math.PI,0]);
  for(const x of [-.67,.67])for(const z of [-.16,.16])bench.box(m.metal,0x5b5140,[x,.217,z],[.059,.435,.059],[0,0,.064*Math.sign(x)]);
  for(let i=0;i<4;i++)bench.box(m.wood,pale,[0,.462,-.18+i*.105],[1.63,.06,.097]);
  for(const x of [-.67,.67])bench.rod(m.metal,0x575043,[x,.26,-.14],[x,.88,-.264],.026,7);
  for(const [h,z] of [[.67,-.22],[.811,-.252]])bench.box(m.wood,0xf4dab4,[0,h,z],[1.62,.115,.050],[-.13,0,0]);
  bench.box(m.plaid,0xe2ccb0,[-.24,.505,.06],[.46,.049,.36]);
  bench.box(m.plaid,0xe5ceb3,[-.24,.423,.24],[.46,.192,.038],[-.04,0,0]);
  lantern(bench,m,.65,.497,.021,.78);
}

export function westMasonry(all:Parts,m:FinishSet){
  const p=all.at([-4.70,0,-1.60],[0,Math.PI/2,0],[1,1.18,1]);
  p.box(m.stone,0xbfb09a,[0,1.09,0],[2.49,2.18,.25]);
  p.box(m.stone,0xcec2a9,[0,2.177,.02],[2.59,.103,.33]);
  p.box(m.matte,0xe3e6dd,[0,2.25,.022],[2.6,.067,.334]);
  const rnd=seededRandom(6104);
  for(let j=0;j<5;j++){
    const x=-1.18+j*.54;
    const pts:V[]=[];
    for(let k=0;k<=7;k++)pts.push([x+.12*Math.sin(k*1.53+j),2.22-k*.17*(.47+j%3*.22),.151]);
    p.tube(m.matte,0x55452c,pts,.014,12);
    for(let k=0;k<16;k++){
      const f=k/15*7,a=Math.floor(f),b=Math.min(a+1,7),q=f-a;
      const dx=T.MathUtils.lerp(pts[a][0],pts[b][0],q)+(rnd()-.5)*.19;
      const yy=T.MathUtils.lerp(pts[a][1],pts[b][1],q);
      p.sphere(m.matte,k%3===0?0x83906d:0x596d4f,[dx,yy,.161],[.046,.060,.014],[0,0,(rnd()-.5)*2],5);
    }
  }
  const lamp=p.at([.51,0,0]);
  lamp.box(m.metal,0x443e32,[0,1.76,.13],[.098,.32,.044]);
  lamp.tube(m.metal,0x55483a,[[0,1.79,.15],[0,1.91,.24],[0,1.94,.37],[0,1.86,.43]],.018,13);
  lantern(lamp,m,0,1.26,.431,1.44);
}
