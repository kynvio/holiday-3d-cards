import * as T from 'three';
import { lathe, type XYZ } from '../../engine/geometry';
import { Carver, makerEnamel, type Finish } from './miniature-craft';

const front:XYZ=[Math.PI/2,0,0], level:XYZ=[0,0,0];
function feet(c:Carver,skin:Finish,spread=.13){
  for(const side of [-1,1]){
    c.frame([side*spread,0,.06],[0,side*.22,0],()=>{
      c.form('sitting hind paw',skin,[[0,.071,.076,0,.053],[.018,.098,.111,0,.049],[.07,.103,.122,0,.042],[.116,.087,.105],[.154,.036,.051,0,-.018],[.16,0,0]],10);
      for(const offset of [-.024,.023])c.wire('carved toe seam','biscuit',[[offset,.056,.161],[offset*.96,.075,.151],[offset*.88,.085,.144]],.003,3);
    });
  }
}
function seatedBody(c:Carver,skin:Finish){
  c.form('pear-shaped seated torso',skin,[[.052,.055,.065],[.082,.138,.119],[.16,.194,.151,0,-.018],
    [.29,.196,.158,0,-.023],[.41,.154,.129,-.006,-.014],[.50,.108,.104,-.009],[.55,.06,.061],[.557,0,0]],16);
}
function eyes(c:Carver,x:number,y:number,z:number,size=.027){
  for(const side of [-1,1]){
    c.oval('polished inset eye','onyx',[side*x,y+(side>0?.003:0),z],[size,size*1.1,size*.52],[0,side*.23,0],10);
    c.oval('painted catchlight','snow',[side*x-.006,y+.009,z+size*.49],[.0065,.007,.003],level,7);
  }
}
function faceEmbroidery(c:Carver,y:number,z:number){
  c.wire('philtrum','chestnut',[[0,y+.018,z],[0,y,z+.002],[-.018,y-.013,z-.004],[-.034,y-.005,z-.009]],.0035,6);
  c.wire('smiling lip','chestnut',[[0,y,z+.002],[.016,y-.012,z-.004],[.033,y-.006,z-.01]],.0035,4);
}
function roundEars(c:Carver,skin:Finish,inset:Finish){
  for(const side of [-1,1]){
    c.oval('rounded ear',skin,[side*.151,.102,-.018],[.076,.08,.049],[0,side*.24,side*-.15],12);
    c.oval('recessed ear carving',inset,[side*.155,.105,.019],[.041,.046,.015],[0,side*.24,side*-.15],10);
  }
}
function bearFace(c:Carver,skin:'pear'|'ivory'){
  roundEars(c,skin,skin==='pear'?'walnut':'biscuit');
  c.form('carved cheek and crown',skin,[[-.152,.017,.018],[-.137,.101,.092],[-.1,.17,.133],[-.038,.203,.153],
    [.044,.199,.161],[.11,.158,.132],[.143,.086,.074],[.151,0,0]],16);
  c.oval('raised muzzle',skin==='pear'?'biscuit':'snow',[0,-.053,.133],[.098,.073,.064],[.07,0,0],12);
  c.form('triangular lacquer nose','onyx',[[-.051,.008,.009,0,.195],[-.035,.039,.017,0,.199],[-.018,.042,.019,0,.192],[-.01,.014,.006,0,.188]],10);
  eyes(c,.084,.021,.145);faceEmbroidery(c,-.077,.194);
}
function lapPaws(c:Carver,skin:Finish,sleeve:Finish|undefined,width=.15,y=.295){
  for(const side of [-1,1]){
    c.oval('upper arm',sleeve??skin,[side*.151,.345,.04],[.067,.118,.068],[-.52,0,side*.35],11);
    c.oval('paw curled around instrument',skin,[side*width,y,.175],[.061,.056,.075],[.16,side*.35,side*.18],10);
  }
}
function scarf(c:Carver,f:Finish){
  c.turned('ribbed wool muffler',f,[0,.474,0],[[.094,-.045],[.147,-.033],[.15,.012],[.134,.042],[.100,.037]],
    [1,1,.94],[.035,.08,-.09],16);
  c.form('hanging scarf end',f,[[.306,.039,.016,-.108,.133],[.321,.044,.02,-.1,.142],
    [.387,.044,.02,-.091,.145],[.451,.03,.016,-.078,.12]],10);
  for(let i=0;i<5;i++)c.rod('knotted scarf tassel',f,[-.141+i*.016,.316,.137],[-.142+i*.016,.29+(i%2)*.008,.15],.004,.003,4);
}
function reel(c:Carver,x:number,y:number,z:number,r:number){
  c.ring('open brass film reel','brass',[x,y,z],r,.008,level,[1,1,1],15);
  c.oval('film reel axle','iron',[x,y,z],[r*.29,r*.29,.014],level,8);
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3+.3;
    c.rod('pierced reel spoke','brass',[x,y,z],[x+Math.cos(a)*r,y+Math.sin(a)*r,z],.006,.012,5);
  }
}
function cineCamera(c:Carver,projector:boolean){
  const body:Finish=projector?'brass':'iron';
  c.frame([.037,.276,.161],[.02,-.24,-.04],()=>{
    c.box('die-cast film gate',body,[0,0,0],[.217,.118,.1],level,.015);
    c.box('enameled access hatch','iron',[-.026,-.002,.052],[.119,.089,.012],level,.006);
    c.box('film gate nameplate','gold',[-.027,.018,.061],[.06,.01,.005]);
    for(let i=0;i<4;i++)c.box('cooling fin',body,[-.056+i*.017,-.014,.062],[.006,.02,.006]);
    for(const side of [-1,1])reel(c,side*.061,.105,.014,projector?.051:.055);
    c.rod('film feed','walnut',[-.057,.061,.004],[-.061,.11,.004],.009);
    c.rod('take-up spindle','walnut',[.067,.05,.004],[.062,.113,.004],.008);
    c.turned('stepped optical barrel','brass',[.066,-.003,.05],[[.033,0],[.033,.011],[.025,.015],[.027,.043],[.04,.045],[.04,.059]], [1,1,1],front,14);
    c.oval('convex coated lens',projector?'amber':'teal',[.066,-.003,.112],[.031,.031,.009],level,12);
    c.wire('camera crank','brass',[[.105,-.03,-.01],[.135,-.03,-.01],[.138,-.057,.015]],.006,4);
    c.oval('turned crank handle','walnut',[.138,-.059,.019],[.009,.012,.015],level,8);
  });
}
function projectorBear(c:Carver){
  feet(c,'pear');seatedBody(c,'pear');
  c.frame([-.012,.625,.003],[.035,-.077,.11],()=>bearFace(c,'pear'));
  scarf(c,'pine');lapPaws(c,'pear',undefined);cineCamera(c,true);
  c.frame([-.232,0,-.056],[0,.28,-.04],()=>{
    c.turned('brass screen-stand foot','brass',[0,0,0],[[0,0],[.068,0],[.068,.012],[.033,.022],[.019,.03]], [1,1,.7],level,12);
    c.rod('folding screen standard','brass',[0,.02,0],[0,.38,0],.008);
    c.box('linen projector screen','paper',[0,.337,.004],[.157,.119,.008]);
    for(const y of [.274,.400])c.rod('wooden screen roller','walnut',[-.087,y,.007],[.087,y,.007],.009);
  });
}

function ear(c:Carver,side:number,skin:Finish,lining:Finish,height:number,x=.139,lean=.044){
  c.form('pointed outer ear',skin,[[.058,.071,.051,side*x,-.01],[.096,.079,.052,side*(x+.005),-.009],
    [.13,.063,.039,side*(x+.015),-.016],[height-.024,.019,.012,side*(x+lean),-.024],[height,0,0,side*(x+lean+.004),-.028]],10);
  c.form('hand-painted ear lining',lining,[[.099,.041,.013,side*(x+.002),.033],[.123,.036,.011,side*(x+.015),.027],
    [height-.033,.004,.003,side*(x+lean),-.008]],8);
}
function fox(c:Carver){
  c.plume('sweeping curled porcelain brush','ivory',
    [[-.061,.188,-.087],[-.128,.124,-.12],[-.225,.113,-.103],[-.297,.168,-.06],[-.315,.233,-.004],[-.293,.278,.047],[-.241,.289,.093]],
    [[.024,.032],[.063,.074],[.094,.094],[.084,.089],[.059,.071],[.029,.04],[.001,.002]]);
  feet(c,'ivory',.11);seatedBody(c,'ivory');
  c.frame([-.011,.616,.013],[.045,.10,-.12],()=>{
    for(const side of [-1,1])ear(c,side,'ivory','biscuit',.239);
    c.form('fox high cheekbones','ivory',[[-.16,.015,.029,0,.054],[-.137,.077,.079,0,.037],[-.084,.176,.129,0,.012],[-.024,.216,.143],
      [.05,.176,.146,0,-.006],[.102,.136,.111],[.132,.061,.067],[.138,0,0]],16);
    for(const side of [-1,1])c.oval('flared cheek ruff','snow',[side*.106,-.065,.096],[.112,.055,.047],[0,side*.48,side*.22],10);
    c.oval('tapered cream muzzle','snow',[0,-.083,.126],[.086,.062,.075]);
    c.oval('black nose','onyx',[0,-.065,.192],[.030,.019,.015]);eyes(c,.085,.013,.13,.024);
    c.turned('slanted felt beret','claret',[.009,.111,0],[[.085,0],[.143,.01],[.145,.032],[.114,.061],[.045,.081],[0,.082]],
      [1,1,.82],[.13,-.07,-.29],16);
    c.rod('beret stalk','claret',[.029,.174,.008],[.047,.205,.009],.011,.008);
  });
  scarf(c,'claret');lapPaws(c,'ivory',undefined);
  c.frame([.01,.296,.185],[.055,-.085,-.038],()=>{
    c.box('instant camera leather body','iron',[0,-.014,0],[.205,.109,.102],level,.016);
    c.box('cream enamel top plate','paper',[0,.029,.006],[.206,.066,.105],level,.009);
    c.turned('instant camera focusing ring','iron',[-.008,.005,.044],[[.038,0],[.041,.015],[.039,.027],[.036,.032]], [1,1,1],front,16);
    c.oval('convex lens','teal',[-.008,.005,.077],[.027,.027,.008]);
    c.box('eyepiece bezel','brass',[.073,.041,.062],[.026,.021,.009]);
    c.box('eyepiece glass','teal',[.074,.042,.068],[.017,.013,.003]);
    c.box('red shutter release','cherry',[-.073,.039,.061],[.023,.012,.008]);
    c.box('mechanical print slot','onyx',[0,-.052,.054],[.156,.015,.01]);
    c.frame([0,-.044,.06],[.63,0,.085],()=>{
      c.box('ejected print paper','paper',[0,-.045,.001],[.131,.105,.004]);
      c.piece('Christmas landscape emulsion','print',new T.PlaneGeometry(.115,.077),[0,-.038,.004]);
    });
  });
}
function deer(c:Carver){
  feet(c,'chestnut',.116);seatedBody(c,'tweed');lapPaws(c,'chestnut','tweed');
  for(const side of [-1,1])c.oval('folded wool lapel','pine',[side*.072,.429,.104],[.038,.099,.016],[0,side*.39,side*-.50],9);
  for(const y of [.33,.391])c.oval('brass coat button','brass',[0,y,.141],[.012,.012,.005],level,8);
  c.frame([-.012,.616,.017],[.062,.10,.09],()=>{
    c.form('long terracotta face','chestnut',[[-.148,.033,.054,0,.054],[-.12,.091,.105,0,.052],[-.037,.144,.133,0,.021],
      [.066,.153,.13],[.122,.102,.101],[.142,0,0]],16);
    c.oval('pale deer muzzle','biscuit',[0,-.082,.138],[.075,.062,.069]);c.oval('black muzzle tip','onyx',[0,-.056,.2],[.038,.027,.019]);
    eyes(c,.086,.023,.126,.023);
    for(const side of [-1,1]){
      c.oval('cupped deer ear','chestnut',[side*.157,.073,-.007],[.109,.05,.039],[0,side*.18,side*.46]);
      c.oval('cream ear interior','biscuit',[side*.172,.077,.024],[.069,.027,.013],[0,side*.18,side*.46]);
      const antler=(x:number,y:number,z:number):XYZ=>[side*x,y,z];
      c.wire('swept brass antler beam','brass',[antler(.095,.109,-.012),antler(.131,.203,-.033),antler(.182,.267,-.044),antler(.20,.348,-.066)],.016,8,6);
      for(const [x,y,tx,ty] of [[.13,.206,.097,.283],[.168,.251,.215,.284],[.19,.293,.157,.334]]){
        c.rod('tapering antler tine','brass',antler(x,y,-.044),antler(tx,ty,-.052),.011,.003);
      }
      for(let i=0;i<3;i++)c.oval('ivory brow dappling','biscuit',[side*(.035+i*.026),.083+i%2*.012,.109-i*.006],[.006,.007,.003],level,6);
    }
  });
  cineCamera(c,false);
  c.frame([-.182,.183,.191],[.10,-.21,-.2],()=>{
    c.box('film slate','iron',[0,0,0],[.154,.096,.02],level,.006);
    c.box('hinged clapstick','paper',[0,.06,0],[.158,.025,.019],[0,0,.105]);
    for(let j=0;j<4;j++)c.box('diagonal clapstick inlay','iron',[-.061+j*.037,.052+j*.0038,.011],[.014,.019,.002],[0,0,-.47]);
    for(const y of [.010,-.015])c.box('slate rule','paper',[0,y,.011],[.105,.003,.001]);
  });
}

function folio(c:Carver,f:Finish,index:number){
  c.frame([0,index*.092,0],[0,index?-.14:.085,0],()=>{
    for(const y of [.011,.075])c.box('leather book board',f,[0,y,0],[.41,.022,.269],level,.006);
    c.box('gilt-edged page block','paper',[0,.042,.002],[.384,.054,.248]);
    c.box('rounded leather spine',f,[0,.043,.129],[.412,.079,.034],level,.012);
    for(const x of [-.169,-.14,.14,.169])c.box('raised gilt spine band','brass',[x,.044,.145],[.008,.064,.006]);
    c.box('tooled spine label','walnut',[0,.046,.148],[.174,.043,.005]);
    for(const x of [-.076,.076])c.box('small gold spine stamp','gold',[x,.046,.151],[.006,.019,.002]);
  });
}
function owl(c:Carver){
  folio(c,'leaves',0);folio(c,'cherry',1);
  for(const side of [-1,1]){
    c.oval('owl foot','brass',[side*.071,.19,.04],[.055,.021,.061],level,9);
    for(let j=0;j<3;j++)c.rod('claw curled over book','brass',[side*.071+(j-1)*.021,.203,.061],[side*.071+(j-1)*.026,.185,.107],.008,.003,5);
  }
  c.frame([0,.178,0],[0,-.026,-.038],()=>{
    c.form('snowy owl breast','ivory',[[.006,.049,.064],[.041,.108,.099],[.14,.171,.136],[.26,.178,.149],
      [.337,.151,.127],[.369,0,0]],16);
    for(const side of [-1,1]){
      c.oval('folded owl wing','biscuit',[side*.147,.186,-.009],[.07,.159,.093],[.17,side*.16,side*.23],12);
      for(let j=0;j<4;j++){
        const x=.133+(j%2)*.030,z=-.069+j*.038;
        c.oval('overlapping wing primary','ivory',[side*x,.154+(j%2)*.027,z],[.046,.097,.033],[-.12,0,side*.24],9);
      }
    }
    for(const [x,y] of [[-.06,.203],[.052,.21],[-.011,.165],[.061,.124],[-.071,.125]])
      c.wire('painted breast chevron','tan',[[x-.015,y+.005,.135],[x,y-.004,.143],[x+.015,y+.006,.136]],.003,3);
    c.frame([.008,.375,.006],[-.018,.05,-.096],()=>{
      c.form('owl crown','ivory',[[-.104,.071,.089],[-.081,.149,.127],[.014,.184,.152],[.101,.151,.116],[.127,.081,.069],[.132,0,0]],16);
      for(const side of [-1,1]){
        c.oval('heart-shaped facial disc','snow',[side*.073,.008,.121],[.093,.09,.038],[0,side*.32,-side*.23],12);
        c.oval('gold eye iris','brass',[side*.073,.018,.154],[.045,.045,.011],level,10);
        c.ring('wire spectacle rim','brass',[side*.078,.017,.176],.064,.0065,[0,side*.14,0]);
        c.wire('spectacle temple','brass',[[side*.137,.026,.170],[side*.16,.031,.122],[side*.177,.020,.042]],.005,5);
      }
      eyes(c,.072,.02,.164,.026);
      c.wire('spectacle saddle bridge','brass',[[-.019,.026,.174],[0,.041,.186],[.019,.026,.174]],.005,4);
      c.form('curved beak','brass',[[-.044,.002,.006,0,.172],[-.018,.022,.021,0,.177],[.005,.028,.02,0,.16],[.016,.011,.009,0,.146]],9);
    });
  });
  c.frame([.197,.283,.098],[0,.2,.055],()=>{
    c.turned('lantern foot','brass',[0,0,0],[[0,0],[.068,0],[.072,.01],[.049,.032]], [1,1,1],level,8);
    c.turned('glowing lantern chimney','amber',[0,0,0],[[.038,.026],[.048,.048],[.042,.125],[.034,.142]], [1,1,1],level,8);
    c.turned('lantern ventilator','brass',[0,0,0],[[.065,.132],[.068,.141],[.038,.164],[.018,.166],[.012,.18]], [1,1,1],level,8);
    for(let j=0;j<4;j++){
      const a=(j+.5)*Math.PI/2,px=.048*Math.cos(a),pz=.048*Math.sin(a);
      c.rod('lantern cage pillar','brass',[px,.021,pz],[px,.144,pz],.005);
    }
    c.wire('lantern carrying bail','brass',[[-.047,.149,0],[-.052,.205,0],[0,.228,0],[.052,.206,0],[.047,.149,0]],.006,8);
  });
}
function squirrel(c:Carver){
  c.plume('sculpted high curling squirrel plume','russet',
    [[-.075,.102,-.059],[-.19,.146,-.079],[-.25,.266,-.107],[-.274,.398,-.109],[-.293,.49,-.113],[-.26,.573,-.108],
      [-.206,.598,-.093],[-.16,.576,-.068],[-.147,.538,-.046]],
    [[.031,.042],[.084,.096],[.103,.112],[.088,.097],[.077,.084],[.061,.06],[.043,.052],[.022,.029],[.001,.001]]);
  for(let j=0;j<3;j++){
    const dx=j*.029;
    c.wire('plume carved fluting','chestnut',[[-.158-dx,.145,.008],[-.21-dx,.266,-.001],[-.236-dx,.395,-.019],[-.252-dx,.496,-.036],[-.226-dx*.7,.56,-.052]],
      .0035,8);
  }
  feet(c,'russet',.115);seatedBody(c,'wool');
  c.turned('sweater ribbing','wool',[0,.132,-.009],[[.173,-.018],[.181,-.012],[.185,.016],[.178,.022]],[1,1,.73],level,14);
  c.turned('rolled sweater neck','wool',[0,.457,0],[[.116,-.019],[.135,-.013],[.134,.023],[.11,.037]],[1,1,.89],[.02,0,.045]);
  lapPaws(c,'russet','wool',.144,.293);
  c.frame([.006,.595,.021],[.052,-.081,-.10],()=>{
    for(const side of [-1,1]){
      ear(c,side,'russet','biscuit',.229,.11,.027);
      c.rod('ear tuft','chestnut',[side*.133,.181,-.02],[side*.153,.261,-.043],.019,.001,7);
    }
    c.form('red squirrel face','russet',[[-.146,.038,.039,0,.038],[-.106,.115,.095,0,.032],[-.061,.173,.128],
      [.031,.16,.145],[.1,.124,.113],[.126,.051,.059],[.13,0,0]],15);
    for(const side of [-1,1])c.oval('cream cheek','biscuit',[side*.053,-.067,.115],[.069,.056,.049],[0,side*.23,side*.14]);
    c.oval('squirrel nose','onyx',[0,-.032,.16],[.028,.020,.015]);eyes(c,.087,.032,.121,.025);
    c.box('tiny incisor','snow',[0,-.099,.157],[.023,.019,.01],[.16,0,.03],.003);
  });
  c.frame([.011,.256,.193],[0,-.12,-.03],()=>{
    c.turned('architectural model plinth','walnut',[0,0,0],[[0,0],[.129,0],[.139,.01],[.138,.024],[.122,.029]], [1,1,.87],level,18);
    c.turned('etched model nameplate rim','brass',[0,0,0],[[.136,.009],[.141,.011],[.139,.016]], [1,1,.87],level,18);
    c.turned('miniature house sill','walnut',[0,.028,0],[[.098,0],[.101,.008],[.096,.015]], [1,1,.86],level,14);
    c.box('illuminated model pavilion','amber',[0,.069,-.012],[.075,.074,.064],level,.006);
    c.turned('tiny pitched canopy','leaves',[0,.125,-.012],[[.067,-.021],[.011,.017]],[1,1,.87],[0,Math.PI/4,0],4);
    c.rod('miniature chimney','iron',[.021,.104,-.026],[.021,.14,-.026],.006);
    const dome=lathe([[.109,.029],[.111,.064],[.099,.107],[.074,.144],[.036,.165],[.006,.171]],18);
    const glass=new T.MeshStandardMaterial({color:0xc5dfdb,metalness:.18,roughness:.22,transparent:true,opacity:.24,depthWrite:false});
    c.piece('curved frosted glass panes','ivory',dome,[0,0,0],level,[1,1,.87],glass);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4, points:XYZ[]=[];
      for(let k=0;k<=6;k++){
        const theta=k*Math.PI/12;
        points.push([.112*Math.cos(a)*Math.cos(theta),.06+.116*Math.sin(theta),.099*Math.sin(a)*Math.cos(theta)]);
      }
      c.wire('brass dome mullion','brass',points,.004,6);
    }
    c.box('little arched entry','walnut',[0,.055,.092],[.044,.057,.014],level,.007);
    c.box('lit doorway','amber',[0,.052,.101],[.029,.041,.005]);
  });
  c.frame([.16,.237,.122],[.05,-.23,-.19],()=>{
    c.wire('open brass set square','brass',[[0,0,0],[.079,0,0],[0,.098,0],[0,0,0]],.007,3,5);
  });
}
function facetedStar(){
  const vertices:number[]=[],indices:number[]=[];
  for(const z of [.04,-.022]){
    vertices.push(0,0,z);
    for(let i=0;i<10;i++){
      const a=Math.PI/2+i*Math.PI/5,r=i%2?.056:.131;
      vertices.push(r*Math.cos(a),r*Math.sin(a),.002);
    }
  }
  for(let i=0;i<10;i++){
    const a=1+i,b=1+(i+1)%10;
    indices.push(0,a,b,11,b+11,a+11);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(vertices.flatMap((v,i)=>i%3===2?[]:[v*3+.5]),2));
  geometry.setIndex(indices);
  const faceted=geometry.toNonIndexed();geometry.dispose();faceted.computeVertexNormals();return faceted;
}
function musicBox(c:Carver){
  c.turned('carved walnut music box case','walnut',[0,0,0],[[0,0],[.195,0],[.221,.012],[.225,.027],[.215,.036],[.196,.045],[.199,.089],
    [.216,.102],[.221,.115],[.214,.125],[.207,.135],[0,.135]], [1,1,1],level,28);
  for(const [y,r] of [[.026,.225],[.045,.200],[.09,.205],[.117,.223]]){
    c.turned('chased gold band','brass',[0,y,0],[[r-.003,-.003],[r+.002,0],[r+.002,.003],[r-.004,.005]],[1,1,1],level,26);
  }
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7,x=Math.cos(a),z=Math.sin(a);
    c.oval('brass marquetry lozenge','brass',[x*.199,.069,z*.199],[.018,.01,.005],[0,Math.PI/2-a,.04],7);
  }
  c.rod('winding arbor','brass',[.193,.068,0],[.287,.068,0],.013);
  for(const y of [-.023,.023])c.ring('butterfly key loop','brass',[.294,.069+y,0],.025,.007,level,[.65,1,1],12);
}
function polarBear(c:Carver){
  c.turned('revolving brass stage','brass',[0,0,0],[[0,0],[.191,0],[.198,.008],[.184,.019],[0,.019]], [1,1,1],level,24);
  c.frame([0,.017,0],[0,0,0],()=>{
    feet(c,'ivory',.099);seatedBody(c,'ivory');
    c.frame([-.009,.617,.008],[.063,-.09,.13],()=>bearFace(c,'ivory'));
    scarf(c,'tweed');
    c.frame([0,.335,.186],[-.08,-.22,-.12],()=>c.piece('faceted champagne crystal','amber',facetedStar()));
    lapPaws(c,'ivory',undefined,.103,.332);
  });
}

const designs=[projectorBear,fox,deer,owl,squirrel,musicBox];
const names=['Brass Projector Bear','Polaroid Arctic Fox','Cinema Reindeer','Lantern Scholar Owl','Architect Squirrel','Aurora Music-Box Bear'];
const turntableName='music-box rotating stage';
export const findMusicBoxTurntable=(root:T.Object3D)=>root.getObjectByName(turntableName);
export function createMiniature(index:number):T.Group{
  if(!designs[index])throw new RangeError('Unknown snowglobe keepsake '+index);
  const enamel=makerEnamel(),work=new Carver(enamel);
  designs[index](work);
  const result=work.finish(names[index]);
  if(index===5){
    const bear=new Carver(enamel);polarBear(bear);
    const stage=bear.finish(turntableName);stage.position.y=.133;result.add(stage);
    result.userData.parts.push(...stage.userData.parts);
  }
  // Ground the exact vertices, including the tilted display frames and curled toes.
  const minY=new T.Box3().setFromObject(result,true).min.y;
  for(const obj of result.children)obj.position.y-=minY;
  return result;
}
