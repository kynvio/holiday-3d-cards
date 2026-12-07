import * as T from 'three';
import { Workshop, extrude, lathe, pbr, type XYZ } from '../../engine/geometry';
import { enamel } from './atelier';

const names = ['Timetable Rabbit','Postcard Ginger Cat','Signal Corgi','Cartographer Badger','Clockwork Mini Loco','Golden Ticket Owl'];
function colors(index:number) {
  const bulb = pbr('#ffbf66',.29); bulb.emissive.set('#ffb863'); bulb.emissiveIntensity=.92;
  return {brass:pbr('#d3a563',.31,.72),antique:pbr('#947248',.38,.63),copper:pbr('#a66443',.38,.56),
    walnut:pbr('#67432d',.49), hide:pbr('#8c5433',.61),ink:pbr('#292a29',.48,.13),eye:pbr('#171a18',.19),
    white:pbr('#f1e3c9',.43),umber:pbr('#694433',.55),red:pbr('#983f30',.73),
    fur:pbr(['#d5bb94','#c88142','#bb8147','#9b9a8d','#34383a','#dcdcd2'][index],.48),
    coat:pbr(['#315044','#96714c','#273e50','#716451','#773e30','#88918a'][index],.77),
    lining:pbr('#bc8b70',.62), paper:pbr('#dcc8a0',.87), shade:pbr('#637471',.68), light:bulb};
}
type Palette=ReturnType<typeof colors>;
const pi=Math.PI;

function ground(s:Workshop,m:Palette,r:number){
  s.part('turned walnut foot',lathe([[0,0],[r*.91,0],[r,.018],[r,.041],[r*.94,.052],[r*.92,.07],[0,.07]],24),m.walnut,[0,0,0]);
  s.drum('antique brass footing band',m.antique,[0,.044,0],r*.979,r*.979,.012,[0,0,0],24);
  s.drum('top leather field',m.hide,[0,.07,0],r*.875,r*.875,.006,[0,0,0],24);
}
function tinyEye(s:Workshop,m:Palette,x:number,y:number,z:number,r=.027){
  s.oval('glossy dark eye',m.eye,[x,y,z],[r,r*1.08,r*.65],[0,0,0],10);
  s.oval('painter’s catchlight',m.white,[x-r*.23,y+r*.32,z+r*.53],[r*.23,r*.23,r*.1],[0,0,0],6);
}
function triangularEar(s:Workshop,m:Palette,x:number,y:number,size:number,angle:number){
  const shape = new T.Shape();
  shape.moveTo(-.88,0);shape.quadraticCurveTo(-.92,.67,-.06,1.88);shape.quadraticCurveTo(.08,2.01,.2,1.82);
  shape.quadraticCurveTo(.91,.82,.89,0);shape.quadraticCurveTo(0,-.23,-.88,0);
  s.part('tapered ceramic ear',extrude(shape,.38,.060),m.fur,[x,y,-.008],[.10,0,angle],[size,size,size]);
  s.part('warm ear well',extrude(shape,.05,.025),m.lining,[x,y+.012,.039],[.10,0,angle],[size*.62,size*.70,size*.52]);
}
function headPose(body:Workshop,face:Workshop,pos:XYZ,rot:XYZ){
  const parts=face.build('hand-painted face');
  for(const part of parts.children){
    const mesh=part as T.Mesh<T.BufferGeometry,T.Material>;
    body.part('assembled face',mesh.geometry,mesh.material,pos,rot);
  }
  return parts.userData.parts as string[];
}
function muzzle(s:Workshop,m:Palette,y:number,z:number,breadth:number){
  for(const sign of [-1,1]) {
    s.oval('ivory muzzle lobe',m.white,[sign*breadth*.36,y,z],[breadth*.66,.046,.047],[0,sign*.1,sign*.06],12);
    for(let i=0;i<3;i++)s.oval('whisker follicle',m.umber,[sign*breadth*(.39+.16*i),y+.006*(i%2),z+.044-.006*i],[.004,.003,.002],[0,0,0],6);
  }
  s.oval('glazed button nose',m.ink,[0,y+.028,z+.043],[.030,.020,.016],[0,0,0],10);
  s.rod('mouth crease',m.umber,[0,y+.019,z+.045],[0,y-.012,z+.047],.0028,5);
}
function jacket(s:Workshop,m:Palette){
  s.oval('fitted uniform',m.coat,[0,.323,0],[.203,.238,.158],[-.08,0,.054],14);
  for(const sign of [-1,1]){
    s.oval('rear boot',m.umber,[sign*.112,.106,.09],[.085,.057,.115],[0,sign*.12,0],10);
    s.oval('coat sleeve',m.coat,[sign*.172,.354,.067],[.066,.123,.066],[-.5,0,sign*.29],12);
    s.oval('sleeve cuff',m.antique,[sign*.190,.290,.118],[.056,.032,.055],[-.40,0,sign*.24],8);
    s.oval('curled paw',m.fur,[sign*.184,.283,.147],[.052,.044,.05],[-.30,0,0],10);
    s.rod('lapel piping',m.antique,[sign*.080,.480,.101],[sign*.026,.419,.152],.006,6);
  }
  for(let i=0;i<3;i++)s.drum('uniform button',m.brass,[.005,.25+.063*i,.150+.007*i],.011,.011,.008,[pi/2,0,0],8);
}
function peakedCap(s:Workshop,m:Palette,y:number){
  s.oval('dark patent visor',m.ink,[.015,y-.020,.079],[.135,.017,.095],[-.03,0,-.10],13);
  s.oval('peaked railway crown',m.coat,[.014,y+.012,.012],[.150,.063,.123],[0,0,-.09],14);
  s.oval('gold cap band',m.brass,[.015,y-.010,.028],[.145,.011,.115],[0,0,-.10],14);
  s.oval('cap cockade',m.brass,[.019,y+.016,.128],[.023,.026,.007],[0,0,-.10],8);
}
function timetableRabbit(s:Workshop,m:Palette){
  ground(s,m,.286);jacket(s,m);
  s.oval('cottontail',m.white,[.025,.26,-.17],[.083,.078,.065],[0,0,0],12);
  const h=new Workshop(); h.oval('rabbit ceramic mask',m.fur,[0,0,0],[.174,.164,.148],[0,0,0],16);
  for(const sign of [-1,1]){
    const lean=sign<0?.30:-.15;
    h.oval('long upright ear',m.fur,[sign*.102,.206,-.029],[.047,.164,.043],[.12,0,lean],12);
    h.oval('ochre inner ear',m.lining,[sign*.103,.211,.012],[.027,.127,.010],[.12,0,lean],10);
    tinyEye(h,m,sign*.077,.025,.135,.024);
  }
  muzzle(h,m,-.037,.132,.087);peakedCap(h,m,.105);
  const parts=headPose(s,h,[0,.57,0],[-.04,-.13,-.12]);
  s.drum('pocket watch bezel',m.brass,[.123,.334,.194],.069,.073,.024,[pi/2,0,0],24);
  s.drum('enamel watch dial',m.white,[.123,.334,.209],.059,.059,.009,[pi/2,0,0],24);
  for(let i=0;i<12;i++){const a=i*pi/6;s.rod('minute index',m.ink,[.123+.048*Math.cos(a),.334+.048*Math.sin(a),.215],[.123+.055*Math.cos(a),.334+.055*Math.sin(a),.215],.0024,4);}
  s.rod('blue minute hand',m.ink,[.123,.334,.216],[.151,.358,.216],.0034,5);
  s.rod('short hour hand',m.ink,[.123,.334,.217],[.100,.344,.217],.0042,5);
  s.ring('watch bow',m.brass,[.124,.411,.194],.016,.003,[0,0,0],13);
  for(let i=0;i<7;i++)s.ring('curb chain',m.brass,[.119-i*.011,.432-.008*Math.sin(i*pi/6),.188-i*.006],.006,.002,[0,i%2*.68,0],8);
  s.box('station indicator frame',m.walnut,[-.118,.276,.167],[.226,.137,.035],[0,.04,-.04],.008);
  for(let i=0;i<4;i++){
    const x=-.197+i*.051;
    s.box('black split-flap',m.ink,[x,.28,.190],[.044,.087,.008]);
    s.box('ivory arrival indicator',m.paper,[x,.282,.197],[.020,.042,.004]);
    s.box('flap hinge',m.ink,[x,.282,.199],[.044,.007,.002]);
  }
  return parts;
}
function gingerCat(s:Workshop,m:Palette){
  ground(s,m,.286);jacket(s,m);
  const tail = new T.CatmullRomCurve3([[.12,.17,-.10],[.23,.19,-.13],[.28,.31,-.08],[.242,.35,-.044]].map(a=>new T.Vector3(...a)));
  s.part('upturned ginger tail',new T.TubeGeometry(tail,12,.035,8,false),m.fur,[0,0,0]);
  const head=new Workshop();head.oval('broad ginger cheeks',m.fur,[0,0,0],[.190,.154,.148],[0,0,0],16);
  for(const sign of [-1,1]){
    triangularEar(head,m,sign*.112,.090,.074,-sign*.18);
    tinyEye(head,m,sign*.081,.020,.135,.025);
    for(let i=0;i<2;i++)head.oval('tabby cheek stripe',m.umber,[sign*(.143+i*.015),-.015-i*.023,.101-i*.013],[.027,.006,.010],[0,sign*.50,-sign*.26],8);
  }
  for(let i=-1;i<=1;i++)head.oval('tabby brow stripe',m.umber,[i*.034,.10,.107],[.007,.040,.008],[-.32,0,i*.20],8);
  muzzle(head,m,-.039,.137,.091);
  head.oval('slouched wool beret',m.red,[-.032,.124,-.010],[.156,.063,.139],[0,0,.22],14);
  head.drum('beret stalk',m.umber,[-.065,.186,-.014],.010,.014,.033,[0,0,.26],8);
  head.ring('monocle brass rim',m.brass,[.082,.027,.160],.044,.0067,[0,.12,0],20);
  head.rod('lens reflection',m.paper,[.099,.055,.166],[.112,.039,.166],.002,5);
  for(let i=0;i<7;i++)head.ring('monocle links',m.antique,[.125+.024*Math.sin(i*.45),.009-.016*i,.151-.006*i],.005,.0018,[0,i%2*.53,0],7);
  const parts=headPose(s,head,[0,.564,.002],[-.06,.17,.12]);
  s.rod('crossbody leather strap',m.hide,[-.138,.497,.084],[.121,.231,.167],.013,6);
  s.box('embossed mail satchel',m.hide,[.057,.266,.174],[.255,.163,.080],[0,.07,-.14],.015);
  for(let i=0;i<3;i++){
    const x=.008+i*.036,y=.356+i*.009,z=.175+i*.010;
    s.box('addressed postcard',m.paper,[x,y,z],[.142,.091,.006],[-.13,0,(i-1)*.20]);
    s.drum('vermilion wax seal',m.red,[x,y,z+.006],.015,.016,.007,[pi/2,0,0],10);
  }
  s.box('buckled satchel flap',m.umber,[.064,.285,.222],[.245,.077,.013],[0,.07,-.14],.006);
  s.box('brass clasp',m.brass,[.061,.264,.233],[.037,.031,.012],[0,0,-.14],.003);
  return parts;
}
function signalCorgi(s:Workshop,m:Palette){
  ground(s,m,.291);jacket(s,m);
  const h=new Workshop(); h.oval('blunt corgi head',m.fur,[0,0,0],[.186,.157,.143],[0,0,0],16);
  for(const sign of [-1,1]){
    triangularEar(h,m,sign*.129,.094,.085,-sign*.22);
    tinyEye(h,m,sign*.080,.026,.128,.025);
    h.oval('arched eyebrow',m.white,[sign*.082,.054,.119],[.037,.014,.009],[0,sign*.19,-sign*.20],9);
  }
  h.oval('blaze from brow to snout',m.white,[.003,.015,.144],[.028,.088,.015],[-.19,0,.03],11);
  muzzle(h,m,-.047,.154,.102);peakedCap(h,m,.123);
  const parts=headPose(s,h,[0,.555,0],[-.06,-.15,.11]);
  s.oval('knotted red scarf',m.red,[.005,.455,.020],[.16,.049,.137],[0,0,.07],14);
  s.oval('fluttering scarf end',m.red,[-.094,.394,.141],[.049,.090,.016],[0,0,-.35],12);
  const x=.125,z=.209;
  s.part('copper lamp foot',lathe([[0,0],[.082,0],[.087,.018],[.064,.035],[.056,.050],[0,.05]],16),m.copper,[x,.158,z]);
  s.oval('glowing amber lamp globe',m.light,[x,.263,z],[.051,.069,.049],[0,0,0],14);
  s.drum('perforated hood',m.copper,[x,.336,z],.025,.073,.048,[0,0,0],16);
  s.ring('hinged signal handle',m.ink,[x,.372,z],.043,.006,[0,.10,0],18);
  for(const sign of [-1,1]){
    s.rod('copper storm cage',m.copper,[x+sign*.057,.198,z+.025],[x+sign*.050,.326,z+.025],.006,6);
    s.oval('colored signal shutter',sign<0?m.red:m.coat,[x+sign*.059,.254,z-.009],[.006,.030,.022],[0,0,0],8);
  }
  return parts;
}
function cartographer(s:Workshop,m:Palette){
  ground(s,m,.309);jacket(s,m);
  // Narrow woven stripes cross each other over the waistcoat front.
  for(let i=-2;i<=2;i++){
    const x=i*.035, z=.163-x*x*.92;
    s.rod('tweed warp',m.umber,[x-.012,.247,z],[x+.012,.443,z-.015],.003,4);
    s.rod('tweed weft',m.antique,[-.122,.339+i*.034,.139],[.122,.353+i*.034,.141],.0025,4);
  }
  const h=new Workshop();h.oval('tapered badger mask',m.fur,[0,0,-.008],[.174,.140,.157],[0,0,0],16);
  h.oval('long ivory badger snout',m.white,[0,-.028,.134],[.093,.067,.108],[.07,0,0],14);
  for(const sign of [-1,1]){
    h.oval('round black-edged ear',m.ink,[sign*.132,.100,-.030],[.051,.055,.040],[0,0,-sign*.33],11);
    h.oval('ear enamel centre',m.fur,[sign*.134,.104,.006],[.033,.037,.012],[0,0,-sign*.33],9);
    h.oval('badger facial stripe',m.ink,[sign*.082,.038,.117],[.042,.088,.029],[-.34,sign*.25,-sign*.39],12);
    tinyEye(h,m,sign*.079,.027,.148,.019);
    h.rod('whisker',m.paper,[sign*.065,-.041,.195],[sign*.143,-.047,.203],.0024,4);
  }
  h.oval('badger nose leather',m.ink,[0,-.020,.229],[.036,.022,.013],[0,0,0],10);
  const parts=headPose(s,h,[0,.556,.004],[.10,-.18,-.09]);
  const x=-.038,y=.319,z=.213;
  s.box('open chart field',m.paper,[x,y,z],[.227,.136,.009],[0,0,0]);
  for(const sign of [-1,1]){
    s.drum('rolled chart edge',m.paper,[x+sign*.117,y,z],.019,.019,.147,[0,0,0],10);
    s.drum('brass map spindle',m.brass,[x+sign*.117,y+.08,z],.011,.011,.015,[0,0,0],8);
  }
  const stars:XYZ[]=[[-.117,.333,.221],[-.080,.307,.221],[-.030,.339,.221],[.005,.317,.221],[.040,.346,.221]];
  stars.forEach((pt,i)=>{s.oval('charted star',m.umber,pt,[.008,.008,.003],[0,0,0],6);if(i)s.rod('constellation line',m.shade,stars[i-1],pt,.0024,4);});
  s.ring('magnifier bezel',m.brass,[.139,.408,.202],.047,.007,[0,.13,.14],20);
  s.rod('magnifier handle',m.hide,[.133,.361,.199],[.112,.293,.188],.009,6);
  s.rod('optical glass glint',m.white,[.151,.439,.208],[.167,.425,.208],.0024,4);
  s.box('traveler’s case',m.hide,[-.180,.128,.071],[.174,.111,.112],[0,0,0],.013);
  for(const dx of [-.051,.051])s.box('case binding',m.antique,[-.180+dx,.128,.073],[.013,.113,.113]);
  s.ring('case handle',m.ink,[-.181,.188,.072],.022,.004,[0,0,0],12);
  return parts;
}
function clockwork(s:Workshop,m:Palette){
  s.box('polished walnut railway bed',m.walnut,[0,.034,0],[.66,.068,.304],[0,0,0],.021);
  s.box('brass bedplate',m.brass,[0,.062,0],[.635,.011,.291],[0,0,0],.004);
  for(let i=0;i<8;i++)s.box('walnut sleeper',m.walnut,[-.274+i*.077,.078,0],[.036,.025,.269]);
  for(const sign of [-1,1])s.rod('nickel rail',m.antique,[-.31,.092,sign*.116],[.31,.092,sign*.116],.012,6);
  s.box('red chassis',m.coat,[0,.200,0],[.568,.063,.214],[0,0,0],.011);
  s.drum('riveted boiler',m.fur,[.063,.321,0],.098,.098,.329,[0,0,pi/2],20);
  for(const x of [-.047,.084,.214])s.ring('boiler belt',m.antique,[x,.321,0],.097,.006,[0,pi/2,0],20);
  for(const sign of [-1,1]){
    for(const x of [-.198,-.020,.158]){
      s.ring('tyre',m.ink,[x,.160,sign*.122],.062,.011,[0,0,0],16);
      s.ring('turned wheel rim',m.brass,[x,.160,sign*.132],.059,.0045,[0,0,0],16);
      for(let i=0;i<4;i++){
        const a=i*pi/4,dx=.052*Math.cos(a),dy=.052*Math.sin(a);
        s.rod('wheel spoke',m.antique,[x-dx,.160-dy,sign*.125],[x+dx,.160+dy,sign*.125],.0045,5);
      }
      s.drum('crank boss',m.brass,[x,.160,sign*.133],.014,.014,.018,[pi/2,0,0],8);
    }
    s.rod('coupling bar',m.antique,[-.202,.145,sign*.147],[.167,.145,sign*.147],.0085,6);
    s.rod('boiler hand rail',m.brass,[-.084,.345,sign*.100],[.192,.345,sign*.100],.0055,6);
  }
  s.box('cab back',m.coat,[-.244,.322,0],[.030,.190,.198]);
  for(const x of [-.252,-.115])for(const sign of [-1,1])s.rod('cab post',m.antique,[x,.239,sign*.099],[x,.430,sign*.099],.0095,6);
  s.oval('arched cab roof',m.ink,[-.183,.435,0],[.118,.026,.141],[0,0,0],13);
  s.part('flared brass stack',lathe([[0,0],[.032,0],[.024,.052],[.042,.090],[.041,.103],[.026,.103],[.018,.091],[0,.091]],16),m.brass,[.149,.4,0]);
  s.oval('steam dome',m.copper,[.017,.410,0],[.048,.062,.048],[0,0,0],11);
  s.drum('headlamp casing',m.brass,[.241,.347,0],.036,.036,.04,[0,0,pi/2],16);
  s.drum('headlight lens',m.light,[.263,.347,0],.029,.029,.011,[0,0,pi/2],16);
  s.rod('winding spindle',m.brass,[-.169,.297,-.108],[-.169,.297,-.183],.009,6);
  for(const sign of [-1,1])s.ring('clockwork key bow',m.brass,[-.169+sign*.024,.298,-.184],.023,.006,[0,.23,0],13);
  return [];
}
function ticketOwl(s:Workshop,m:Palette){
  s.part('spun brass railway bell',lathe([[0,0],[.202,0],[.209,.024],[.207,.045],[.167,.061],[.141,.096],[.113,.171],[.101,.189],[.068,.200],[.055,.213],[0,.213]],24),m.antique,[0,0,0]);
  s.ring('hammered bell lip',m.brass,[0,.047,0],.194,.009,[pi/2,0,0],24);
  s.oval('bell finial',m.brass,[0,.214,0],[.062,.035,.055],[0,0,0],11);
  s.oval('porcelain snowy breast',m.fur,[0,.399,0],[.163,.201,.145],[.09,0,.06],16);
  for(const sign of [-1,1])for(let k=0;k<3;k++)s.rod('gilded curved talon',m.brass,[sign*.065,.240,.042],[sign*(.048+k*.014),.218,.094+Math.sin(k)*.015],.008,6);
  for(let level=0;level<3;level++)for(let j=0;j<4-level;j++){
    const x=(j-(3-level)/2)*.044,y=.396-level*.043,z=.147-Math.abs(x)*.19;
    s.oval('slate breast fleck',m.shade,[x,y,z],[.014,.005,.004],[0,x*.6,x*3],8);
  }
  for(const sign of [-1,1]){
    const lift=sign<0?.045:0;
    s.oval('lifted wing shoulder',m.fur,[sign*.181,.473+lift,-.031],[.082,.138,.070],[.15,0,-sign*.62],13);
    for(let k=0;k<6;k++){
      const x=sign*(.219+.026*k),y=.486+lift+.035*k;
      s.oval('flight feather',k%3===0?m.fur:m.white,[x,y,-.055-.008*k],[.035,.119+.009*k,.023],[.28,sign*.07,-sign*(.48+.024*k)],11);
      s.oval('primary feather barring',m.shade,[x+sign*.036,y+.046,-.035-.009*k],[.022,.004,.005],[.20,0,-sign*.30],7);
    }
    for(let k=0;k<4;k++)s.oval('short covert feathers',m.white,[sign*(.18+k*.029),.461+lift+k*.038,.014],[.038,.068,.024],[.08,0,-sign*.64],10);
  }
  const h=new Workshop();h.oval('owl crown',m.fur,[0,0,0],[.169,.130,.132],[0,0,0],16);
  for(const sign of [-1,1]){
    h.oval('porcelain facial disc',m.white,[sign*.068,-.012,.098],[.081,.082,.043],[0,sign*.12,sign*.16],12);
    h.oval('amber iris',m.brass,[sign*.067,.005,.137],[.038,.040,.013],[0,sign*.13,0],10);
    tinyEye(h,m,sign*.066,.005,.148,.023);
    h.oval('arched snowy brow',m.fur,[sign*.073,.050,.119],[.073,.018,.023],[0,sign*.15,sign*.16],11);
  }
  h.drum('hooked beak',m.ink,[0,-.042,.152],.026,.005,.069,[.29,0,0],8);
  const parts=headPose(s,h,[.010,.591,.003],[-.03,-.07,-.11]);
  s.box('foil Christmas ticket',m.brass,[.027,.519,.174],[.187,.079,.010],[0,0,-.13],.006);
  s.box('embossed ticket field',m.antique,[.027,.519,.182],[.161,.062,.003],[0,0,-.13]);
  s.box('golden hot-stamped cartouche',m.light,[.028,.519,.186],[.090,.024,.003],[0,0,-.13]);
  for(const sign of [-1,1])for(let j=0;j<4;j++)s.oval('ticket perforation',m.umber,[.027+sign*.068,.495+.013*j-sign*.007,.184],[.0028,.003,.002],[0,0,0],6);
  return parts;
}

export function createMiniature(index:number) {
  const sculptors=[timetableRabbit,gingerCat,signalCorgi,cartographer,clockwork,ticketOwl];
  if(!sculptors[index])throw new RangeError('Invalid Polar Express keepsake '+index);
  const shop=new Workshop(),palette=colors(index);
  const faceParts=sculptors[index](shop,palette);
  const miniature=enamel(shop,names[index]);
  miniature.userData.parts.push(...faceParts);
  for(const material of Object.values(palette))material.dispose();
  return miniature;
}
