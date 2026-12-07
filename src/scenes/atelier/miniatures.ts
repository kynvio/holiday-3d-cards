import * as T from 'three';
import { extrude, lathe, Workshop } from '../../engine/geometry';
import { cast, clockDial, cog, face, finishes, flat, origin, pedestal, tau, windingKey, type Paint } from './miniature-finishes';

function eyes(s:Workshop,m:Paint,y:number,spacing:number,z:number) {
  for(const side of [-1,1]){
    s.oval('inlaid black glass eye',m.coal,[side*spacing,y-side*.011,z],[.024,.03,.022],origin,10);
    s.oval('ivory catchlight',m.cream,[side*spacing-.006,y+.011-side*.011,z+.02],[.006,.007,.004],origin,6);
  }
}

function owl(s:Workshop,m:Paint) {
  pedestal(s,m,.37);
  s.oval('walnut owl body',m.honey,[0,.43,-.012],[.258,.32,.194],[.03,0,-.045]);
  for(const side of [-1,1]){
    s.oval('carved wing',m.walnut,[side*.214,.43,.00],[.087,.227,.132],[.12,0,side*.21]);
    for(let i=0;i<4;i++)s.oval('incised coverts',i%2?m.honey:m.dark,[side*(.235-i*.012),.36+i*.045,.096],[.034,.060,.020],[0,0,-side*.33],9);
    s.oval('perching foot',m.brass,[side*.12,.137,.09],[.082,.040,.100],origin,10);
    for(let j=-1;j<=1;j++)s.rod('turned toe',m.brass,[side*.12+j*.025,.142,.13],[side*.12+j*.032,.115,.203],.012,6);
  }
  s.oval('tilted owl mask',m.walnut,[.006,.722,.002],[.248,.196,.196],[0,0,-.075]);
  for(const side of [-1,1]){
    s.drum('carved ear tuft',m.walnut,[side*.178,.862,.00],.003,.068,.168,[0,0,-side*.43],5);
    s.oval('facial disk',m.cream,[side*.105,.734-side*.010,.163],[.108,.103,.045],[0,side*.19,-.09]);
    s.oval('amber iris',m.honey,[side*.101,.737-side*.011,.205],[.053,.056,.018],origin,13);
    s.ring('round brass spectacle',m.brass,[side*.106,.737-side*.011,.219],.096,.011,[0,side*.12,-.065],23);
  }
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const x=side*(.058+i*.039),y=.814+i*.008;
      s.oval('incised brow feather',i%2?m.honey:m.dark,[x,y,.162-i*.004],[.025,.070,.017],[.23,0,-side*.72],9);
    }
    for(let i=0;i<3;i++)s.oval('scalloped cheek feather',m.honey,[side*(.122+i*.033),.622+i*.016,.136],[.032,.061,.023],[.18,0,side*.43],8);
  }
  s.rod('spectacle bridge',m.brass,[-.024,.745,.222],[.023,.746,.222],.009,6);
  eyes(s,m,.737,.101,.225);
  s.drum('hooked beak',m.brass,[.005,.674,.207],.043,.002,.078,[-.30,0,-.09],6);
  windingKey(s,m,.02,.885,-.001);
  s.box('flip clock case',m.brass,[0,.410,.154],[.385,.194,.113],origin,.017);
  s.box('recessed dial',m.dark,[0,.410,.216],[.359,.166,.014]);
  for(const y of [.392,.437])s.oval('time separator',m.cream,[0,y,.236],[.004,.006,.004],origin,6);
  for(const x of [-.176,.176])for(const y of [.336,.485])s.oval('clock case screw',m.copper,[x,y,.224],[.006,.006,.004],origin,6);
  const digits=['1','2','2','4'];
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.079+(i>=2?.009:-.009);
    s.box('split-flap number leaf',m.coal,[x,.412,.226],[.074,.144,.010],origin,.004);
    const segs=digits[i]==='1'?[1,2]:digits[i]==='2'?[0,1,6,4,3]:[5,6,1,2];
    for(const seg of segs){
      const horizontal=seg===0||seg===3||seg===6;
      const dx=horizontal?0:(seg===1||seg===2?.019:-.019);
      const dy=seg===0?.051:seg===3?-.051:seg===6?0:(seg===1||seg===5?.026:-.026);
      s.box('ivory numeral inlay',m.cream,[x+dx,.412+dy,.233],[horizontal?.039:.007,horizontal?.007:.046,.004]);
    }
    s.box('flap hinge',m.walnut,[x,.408,.237],[.072,.004,.004]);
  }
}

function icingHouse(s:Workshop,m:Paint,x:number,z:number) {
  const y=.100;
  s.box('gingerbread cottage',m.honey,[x,y+.104,z],[.218,.208,.188],origin,.015);
  for(const side of [-1,1]){
    s.box('biscuit roof tile',m.walnut,[x+side*.062,y+.232,z],[.165,.033,.235],[0,0,-side*.55],.008);
    s.rod('piped roof seam',m.cream,[x,y+.286,z+.12],[x+side*.137,y+.203,z+.12],.014,7);
    for(let k=0;k<6;k++)s.oval('buttercream scallop',m.cream,[x+side*.128,y+.198,z+(k-2.5)*.04],[.019,.018,.024],origin,7);
    s.box('sugar pane',m.glow,[x+side*.068,y+.110,z+.098],[.039,.044,.008],origin,.004);
  }
  s.box('toffee door',m.dark,[x,y+.05,z+.101],[.056,.102,.009],origin,.008);
  for(let i=0;i<6;i++)s.oval('icing around door',m.cream,[x+(i%2-.5)*.066,y+.017+Math.floor(i/2)*.029,z+.109],[.009,.016,.010],origin,6);
}
function bear(s:Workshop,m:Paint) {
  pedestal(s,m,.392);
  s.oval('honey biscuit belly',m.honey,[-.052,.375,-.024],[.217,.265,.176],[0,0,-.092]);
  for(const side of [-1,1]){
    s.oval('padded paw',m.walnut,[-.05+side*.110,.157,.028],[.088,.067,.118]);
    s.oval('baker sleeve',m.cream,[-.041+side*.165,.45,.076],[.081,.133,.085],[-.41,0,side*.25]);
    s.oval('brown wrist',m.honey,[-.041+side*.187,.365,.12],[.055,.064,.057]);
  }
  s.oval('linen apron',m.cream,[-.045,.371,.137],[.169,.219,.040],[.065,0,-.06]);
  s.box('apron pocket',m.teal,[-.060,.320,.173],[.103,.061,.012],origin,.012);
  s.rod('embroidered bib edge',m.red,[-.156,.486,.164],[.084,.492,.164],.010);
  s.oval('glazed bear head',m.honey,[-.017,.648,.002],[.202,.173,.173],[0,0,-.10]);
  for(const side of [-1,1]){
    s.oval('round bear ear',m.walnut,[side*.161,.758-side*.018,.007],[.071,.069,.053]);
    s.oval('inner ear',m.honey,[side*.161,.758-side*.018,.052],[.044,.042,.020]);
  }
  eyes(s,m,.666,.077,.158);
  s.oval('short muzzle',m.cream,[0,.602,.153],[.077,.051,.051]);
  s.oval('chocolate nose',m.coal,[.006,.621,.201],[.028,.018,.015]);
  s.drum('starched toque band',m.cream,[-.038,.815,0],.12,.126,.072,[0,0,.12],16);
  for(let i=0;i<6;i++){
    const a=i*tau/6;
    s.oval('chef hat pleat',m.cream,[-.049+.083*Math.cos(a),.893+.016*Math.cos(a),.076*Math.sin(a)],[.084,.08,.078],origin,10);
  }
  s.part('paper piping bag',lathe([[0,-.148],[.014,-.126],[.046,-.036],[.072,.049],[.058,.089],[.012,.106],[.039,.130]],12),
    m.cream,[.155,.399,.159],[.14,0,.53]);
  s.drum('copper piping nozzle',m.copper,[.223,.263,.146],.020,.005,.067,[0,0,.53],9);
  icingHouse(s,m,.247,.060);
}

function rabbit(s:Workshop,m:Paint) {
  pedestal(s,m,.37);
  s.oval('ivory rabbit body',m.cream,[-.074,.425,-.062],[.181,.251,.161],[0,0,.08]);
  s.oval('velvet waistcoat',m.teal,[-.061,.437,.020],[.167,.176,.126]);
  s.oval('white cottontail',m.cream,[-.116,.309,-.199],[.084,.080,.074]);
  for(const side of [-1,1]){
    s.oval('porcelain hind paw',m.cream,[-.046+side*.117,.144,.027],[.077,.049,.113]);
    s.oval('white forepaw',m.cream,[-.054+side*.142,.449,.128],[.047,.089,.044],[-.49,0,side*.22]);
    s.oval('upright glazed ear',m.cream,[-.049+side*.076,.870+side*.015,-.028],[.066,.177,.047],[.09,0,-side*.19+.08]);
    s.oval('blush ear lining',m.honey,[-.049+side*.076,.892+side*.015,.015],[.032,.123,.010],[.09,0,-side*.19+.08],10);
  }
  s.oval('rabbit head',m.cream,[-.024,.665,.015],[.164,.139,.151],[.035,0,.086]);
  eyes(s,m,.684,.067,.146);
  s.oval('little nose',m.copper,[0,.642,.169],[.023,.016,.012]);
  for(const side of [-1,1])for(let i=0;i<2;i++)
    s.rod('fine copper whisker',m.copper,[side*.019,.625,.163],[side*(.099+i*.013),.625+i*.015,.174],.0027,4);
  s.rod('zoetrope spindle',m.brass,[.109,.096,.179],[.109,.375,.179],.021);
}
function zoetrope(m:Paint) {
  const s=new Workshop(),r=.154;
  s.drum('disk under the drum',m.copper,[0,-.076,0],r,r*.93,.024,origin,28);
  for(const y of [-.069,-.022,.084])s.ring('brass turned binding',m.brass,[0,y,0],r,.008,flat,28);
  s.drum('optical narrative strip',m.teal,[0,-.045,0],r,r,.045,origin,32);
  for(let i=0;i<14;i++){
    const a=i*tau/14; const x=Math.sin(a),z=Math.cos(a);
    s.box('slotted optical vane',m.brass,[r*x,.031,r*z],[.049,.105,.012],[0,a,0],.002);
    s.oval('enameled galloping frame',m.cream,[r*x*1.02,-.041,r*z*1.02],[.017,.006,.005],[0,a,.12*Math.sin(a)],7);
  }
  s.oval('internal amber lamp',m.glow,[0,-.006,0],[.074,.055,.074],origin,12);
  const drum=cast(s,'Rotating zoetrope');drum.name='atelier-zoetrope';drum.position.set(.11,.303,.174);return drum;
}
function hedgehog(s:Workshop,m:Paint) {
  pedestal(s,m,.385);
  s.oval('hedgehog back',m.walnut,[-.031,.376,-.041],[.228,.270,.186],[.12,0,.12]);
  for(let row=0;row<4;row++)for(let j=0;j<8;j++){
    const a=1.0+(tau-2)*j/7+.12*(row%2),r=.19*(1-.15*row),x=Math.sin(a),z=Math.cos(a);
    s.drum('tapered carved spine',j%3?m.dark:m.honey,[-.04+x*r,.32+row*.082,z*r-.044],.001,.046,.155,[.48*z,0,-.66*x],5);
  }
  for(let i=0;i<=12;i++){
    const a=(i-6)*.205,x=Math.sin(a),y=Math.cos(a);
    s.drum('tall silhouette quill',i%3?m.dark:m.honey,[-.035+x*.221,.439+y*.209,-.005],.001,.031,.102,[.12,0,-a],5);
  }
  s.oval('carved forehead',m.honey,[-.035,.508,.087],[.181,.161,.153],[.04,0,.12]);
  s.oval('tapered snout',m.cream,[.015,.469,.199],[.106,.082,.109],[-.11,0,.09]);
  s.oval('jet nose',m.coal,[.034,.483,.288],[.031,.026,.030]);
  eyes(s,m,.529,.094,.210);
  for(const side of [-1,1]){
    s.oval('rounded ear',m.honey,[-.034+side*.149,.599,.080],[.042,.052,.035]);
    s.oval('leather shoe',m.dark,[side*.127,.144,.063],[.083,.046,.12]);
    s.oval('paw around blueprint',m.honey,[side*.155,.305,.155],[.047,.068,.051]);
  }
  for(let i=0;i<3;i++)cog(s,i%2?m.copper:m.brass,[-.128+i*.092,.64+.035*Math.sin(i),-.034-i*.033],.061-i*.007,10);
  s.box('unrolled drafting paper',m.cream,[-.012,.224,.18],[.312,.021,.157],[.25,.04,-.040]);
  for(const side of [-1,1])s.drum('rolled parchment edge',m.honey,[-.01+side*.15,.238,.18],.025,.025,.169,face,13);
  s.ring('inked pitch circle',m.teal,[0,.244,.16],.036,.0025,[1.78,0,0],17);
  for(const side of [-1,1])s.rod('dividers leg',m.brass,[.201,.379,.037],[.207+side*.057,.110,.101],.008);
  s.ring('dividers hinge',m.copper,[.201,.380,.037],.018,.006,origin,12);
}
function cuckooCase(s:Workshop,m:Paint) {
  pedestal(s,m,.34);
  for(const x of [-.174,.174])s.part('mantel foot',lathe([[.029,0],[.038,.012],[.021,.041],[.028,.173]],10),m.brass,[x,.094,-.058]);
  s.box('walnut clock cabinet',m.walnut,[0,.48,-.03],[.414,.43,.214],origin,.017);
  const gable=new T.Shape();gable.moveTo(-.225,0);gable.lineTo(0,.20);gable.lineTo(.225,0);gable.closePath();
  s.part('carved gable',extrude(gable,.209,.004),m.honey,[0,.674,-.138]);
  for(const side of [-1,1]){
    s.box('overhanging roof slate',m.dark,[side*.120,.772,-.028],[.33,.045,.295],[0,0,-side*.71],.008);
    s.rod('scalloped fascia',m.brass,[0,.903,.134],[side*.257,.678,.134],.012);
    s.box('hinged cuckoo hatch',m.walnut,[side*.073,.720,.104],[.052,.090,.018],[0,side*.64,0],.008);
    s.ring('weight hanger',m.brass,[side*.103,.272,.022],.019,.005,origin,12);
    s.rod('hanging chain',m.brass,[side*.103,.27,.02],[side*.103,.183,.02],.004,6);
    s.oval('pendant pinecone',m.dark,[side*.103,.151,.026],[.026,.045,.026],origin,9);
    for(let i=0;i<3;i++)s.ring('pinecone scale row',m.copper,[side*.103,.136+i*.013,.026],.021,.004,flat,9);
    for(let i=0;i<3;i++)s.oval('side leaf carving',m.honey,[side*.187,.39+i*.080,.095],[.021,.052,.014],[0,0,-side*.38],8);
  }
  clockDial(s,m,0,.494,.092,.153);
  s.rod('pendulum leader',m.brass,[0,.31,.082],[0,.175,.082],.009);
  s.drum('miniature pendulum disk',m.brass,[0,.154,.085],.047,.047,.018,face,20);
  s.oval('cuckoo bird',m.cream,[.004,.721,.136],[.037,.036,.051],[-.20,0,-.08]);
  s.drum('singing beak',m.brass,[.006,.726,.190],.001,.016,.035,face,6);
  eyes(s,m,.741,.022,.162);
}
function goldBird(s:Workshop,m:Paint) {
  pedestal(s,m,.372);
  s.part('marquetry musical box',lathe([[.314,.093],[.33,.116],[.328,.156],[.302,.175],[.303,.29],[.331,.304],[.322,.337],[.299,.353],[0,.353]],32),m.walnut,origin);
  for(const y of [.135,.181,.29,.331])s.ring('gilt brass wire',m.brass,[0,y,0],y===.181||y===.29?.304:.323,.006,flat,34);
  for(let i=0;i<18;i++){
    const a=i*tau/18;s.oval('oval marquetry lozenge',i%2?m.honey:m.copper,[.303*Math.sin(a),.234,.303*Math.cos(a)],[.022,.034,.006],[0,a,.24],8);
  }
  for(const side of [-1,1]){
    s.rod('cuckoo leg',m.brass,[side*.063,.356,-.022],[side*.061,.487,-.005],.015,7);
    for(let i=-1;i<=1;i++)s.rod('talon',m.brass,[side*.061,.36,-.006],[side*.061+.024*i,.356,.063],.008,6);
  }
  s.oval('gilt bird breast',m.brass,[0,.560,-.031],[.133,.148,.183],[-.34,0,-.08]);
  s.oval('turned cuckoo head',m.brass,[.011,.709,.069],[.093,.098,.101],[-.15,0,-.14]);
  for(const side of [-1,1]){
    s.oval('jet eye inset',m.coal,[side*.076,.736,.123],[.013,.015,.014],origin,8);
    s.oval('swept shoulder',m.copper,[side*.154,.583,-.052],[.125,.063,.109],[0,0,side*.37]);
    for(let i=0;i<7;i++){
      const t=i/6;
      s.oval('engraved primary feather',i%2?m.brass:m.copper,[side*(.170+.129*t),.622+.116*t,-.142+.176*t],
        [.033,.174-.038*t,.023],[-.42+.47*t,side*.25,-side*(.92-.40*t)],10);
    }
    for(let i=0;i<4;i++)s.oval('wing covert',m.brass,[side*(.144+i*.026),.62+.017*i,-.012],[.031,.082,.028],[-.24,0,-side*.91],9);
  }
  for(let row=0;row<3;row++)for(let i=-2;i<=2;i++){
    const x=i*.030,y=.511+row*.029;
    s.oval('barred breast engraving',m.copper,[x,y,.130+.012*Math.cos(i*.7)-.008*row],[.015,.0035,.004],[0,0,.18*i],6);
  }
  s.drum('songbird bill',m.copper,[.010,.704,.188],.001,.025,.079,face,7);
  for(let i=-1;i<=1;i++)s.oval('gilded tail quill',m.brass,[i*.032,.596,-.219],[.033,.137,.021],[.99,0,.14*i],10);
  for(const side of [-1,1])s.box('cylinder brass bearing',m.brass,[side*.141,.407,.159],[.030,.096,.051],origin,.006);
  for(let i=0;i<12;i++)s.rod('tuned steel comb tooth',m.copper,[(i-5.5)*.020,.359,.25],[(i-5.5)*.020,.396,.198],.004,4);
}
function musicBarrel(m:Paint){
  const s=new Workshop();
  s.drum('luminous pinned barrel',m.brass,origin,.044,.044,.249,[0,0,Math.PI/2],21);
  for(let i=0;i<42;i++){
    const a=i*.91;
    s.oval('music cylinder pin',i%4?m.copper:m.glow,[(i%11-5)*.021,.045*Math.cos(a),.045*Math.sin(a)],[.005,.006,.005],origin,6);
  }
  const cylinder=cast(s,'atelier-music-barrel');cylinder.position.set(0,.420,.161);return cylinder;
}
const carvers=[owl,bear,rabbit,hedgehog,cuckooCase,goldBird];
const names=['Flip-Clock Owl','Icing Pastry Bear','Zoetrope Rabbit','Blueprint Hedgehog','Mini Cuckoo Clock','Golden Cuckoo Box'];
export function createMiniature(index:number) {
  const s=new Workshop(),m=finishes();
  carvers[index](s,m);
  const piece=cast(s,names[index]);
  if(index===2)piece.add(zoetrope(m));
  if(index===5)piece.add(musicBarrel(m));
  for(const mat of Object.values(m))mat.dispose();
  return piece;
}
