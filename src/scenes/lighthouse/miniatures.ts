import * as T from 'three';
import { Workshop, extrude, lathe, starShape, type XYZ } from '../../engine/geometry';
import { artisanPalette, disk, fillet, fireAndPolish, type Palette } from './miniature-finishes';
export { fitChartParcels } from './chart-parcels';

const tau = Math.PI * 2;
type Sculpture = (work: Workshop, m: Palette) => void;

function plinth(s: Workshop, m: Palette, r=.32) {
  s.part('polished walnut foot',lathe([[0,0],[r*.90,0],[r,.018],[r,.045],[r*.95,.059],
    [r*.91,.063],[r*.90,.085],[r*.85,.095],[0,.095]],26),m.walnut,[0,0,0]);
  disk(s,'rolled brass edge',m.brass,.053,r*.95,.006);
  disk(s,'engraved inset lip',m.bronze,.093,r*.79,.004);
}

function eyes(s:Workshop,m:Palette,x:number,y:number,z:number,separation:number,r:number) {
  for(const sign of [-1,1]) {
    const cx=x+sign*separation, cy=y-sign*.007;
    s.oval('black glass inset eye',m.oil,[cx,cy,z],[r,r*1.1,r*.75],[0,sign*.25,0],9);
    s.oval('eye catchlight',m.snow,[cx-r*.22,cy+r*.31,z+r*.61],[r*.25,r*.25,r*.16],[0,0,0],6);
  }
}

function chartOtter(s:Workshop,m:Palette) {
  plinth(s,m,.318);
  s.oval('otter tail',m.otter,[-.153,.209,-.095],[.086,.152,.177],[-.65,0,.25],12);
  s.oval('cable knit sweater',m.wool,[0,.395,-.012],[.201,.249,.157],[.1,0,-.035],16);
  for(const side of [-1,1]) {
    s.oval('webbed hind paw',m.otter,[side*.114,.136,.062],[.097,.065,.126],[0,side*.16,0],11);
    s.oval('knitted oversleeve',m.wool,[side*.161,.435,.04],[.073,.122,.081],[-.60,0,side*.39],12);
    s.oval('knitted cuff',m.wool,[side*.192,.39,.113],[.058,.048,.063],[-.6,0,side*.29],10);
    s.oval('small palm on chart',m.otter,[side*.193,.387,.155],[.047,.055,.057],[-.4,0,side*.20],10);
  }
  for(let j=0;j<4;j++) {
    const col=lathe([[.141,.0],[.159,.007],[.157,.016],[.14,.021]],22);
    s.part('fold of ribbed roll neck',col,m.wool,[.002,.546+j*.016,.002],[.03,0,-.045]);
  }
  for(let row=0;row<2;row++)for(let i=0;i<9;i++){
    const a=(i-4)*.29+row*.073;
    const stitch=(ang:number,y:number):XYZ=>[.173*Math.sin(ang),y,.007+.128*Math.cos(ang)];
    const y=.50-row*.021;
    fillet(s,'knit herringbone stitch',m.cheek,[stitch(a-.070,y+.012),stitch(a,y),stitch(a+.056,y+.011)],.0029);
  }
  // Raised wool cables on the shoulders continue around the visible top of the roll neck.
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    s.rod('rib knit column',m.cheek,[.151*Math.cos(a),.548,.151*Math.sin(a)],
      [.149*Math.cos(a+.035),.608,.149*Math.sin(a+.035)],.004,4);
  }
  s.oval('tilted otter head',m.otter,[.012,.702,.011],[.216,.173,.166],[.01,-.07,-.13],18);
  for(const side of [-1,1]) {
    s.oval('round pinna',m.otter,[.012+side*.178,.791-side*.017,-.006],[.055,.055,.039],[0,0,-side*.13],10);
    s.oval('felt ear cup',m.cheek,[.013+side*.181,.794-side*.017,.023],[.030,.032,.012],[0,0,0],8);
    s.oval('ivory muzzle pad',m.cheek,[.012+side*.052,.665,.152],[.070,.052,.047],[0,side*.15,side*.05],11);
    for(let n=0;n<3;n++){
      const y=.666+n*.012;
      fillet(s,'paintbrush whisker',m.walnut,[[side*.083,y,.187],[side*.128,y+.003*n,.184],[side*(.151+n*.008),y+.006*n,.171]],.0023);
    }
  }
  eyes(s,m,.012,.732,.155,.078,.021);
  s.oval('black triangular nose',m.oil,[.014,.689,.197],[.035,.025,.018],[0,0,-.08],8);
  fillet(s,'smiling mouth',m.walnut,[[-.018,.649,.192],[.014,.640,.195],[.037,.650,.191]],.003);
  const body=new T.PlaneGeometry(.33,.17,9,1), pos=body.getAttribute('position');
  for(let i=0;i<pos.count;i++){const u=pos.getX(i)/.165;pos.setZ(i,.019*Math.cos(u*Math.PI)+.008*u);}
  body.computeVertexNormals();s.part('unfurled indigo celestial chart',body,m.navy,[0,.378,.214],[.05,0,-.04]);
  for(const side of [-1,1]){
    s.drum('ivory roll on copper spindle',m.cheek,[side*.169,.376-side*.006,.197],.021,.021,.191,[0,0,-.04],12);
    for(const end of [-1,1])s.oval('turned brass roller finial',m.brass,[side*.169,.376-side*.006+end*.103,.197],[.024,.014,.024],[0,0,0],8);
  }
  for(const [x,y,r] of [[-.080,.390,.042],[.003,.400,.064],[.083,.361,.037]]) {
    const z=.218+.019*Math.cos(x/.165*Math.PI)+.008*x/.165;
    s.ring('meridian on the manuscript',m.bronze,[x,y,z],r,.0014,[.05,.29,0],15);
  }
  let previous:XYZ|undefined;
  for(const [x,y] of [[-.120,.38],[-.085,.408],[-.041,.393],[.007,.431],[.061,.392],[.098,.405],[.132,.362]]) {
    const z=.218+.019*Math.cos(x/.165*Math.PI)+.008*x/.165, point:XYZ=[x,y,z];
    if(previous)s.rod('etched constellation line',m.silver,previous,point,.0026,4);
    s.oval('gilt star in chart',m.light,point,[.006,.006,.003],[0,0,0],6);previous=point;
  }
  s.oval('scallop shell clasp',m.brass,[.088,.551,.129],[.032,.028,.013],[0,0,-.2],9);
  for(let n=-2;n<=2;n++)s.rod('chased shell groove',m.bronze,[.087,.530,.141],[.087+n*.009,.563,.141],.0017,4);
}

function prismPenguin(s:Workshop,m:Palette) {
  plinth(s,m,.305);
  s.oval('rounded emperor penguin',m.navy,[0,.425,-.01],[.222,.305,.175],[.02,0,.055],18);
  s.oval('ivory breast',m.snow,[0,.411,.079],[.175,.234,.127],[.08,0,.05],16);
  s.oval('dark hood',m.oil,[-.010,.675,0],[.204,.178,.165],[0,0,.085],16);
  for(const sign of [-1,1]){
    s.oval('amber cheek plumage',m.ochre,[sign*.125,.630,.084],[.069,.091,.049],[.1,sign*.40,sign*.33],12);
    s.oval('cream feather cheek',m.cream,[sign*.067,.646,.135],[.091,.087,.050],[0,sign*.24,sign*.25],11);
    s.oval('swept black flipper',m.navy,[sign*.197,.388,.068],[.057,.169,.076],[-.27,0,sign*.32],13);
    s.oval('ochre foot',m.ochre,[sign*.112,.128,.077],[.09,.043,.132],[0,sign*.17,0],11);
    for(let j=0;j<3;j++)s.oval('webbed toe',m.ochre,[sign*.112+(j-1)*.040,.126,.163],[.032,.025,.049],[0,(j-1)*.16,0],7);
  }
  s.ring('leather aviator strap',m.walnut,[-.006,.714,.001],.184,.019,[Math.PI/2,.03,.06],26);
  for(const sign of [-1,1]){
    const x=sign*.087-.009,y=.708+sign*.006;
    s.oval('smoky goggle lens',m.teal,[x,y,.179],[.074,.060,.030],[0,sign*.19,.07],12);
    s.ring('brass goggle bezel',m.brass,[x,y,.193],.069,.009,[0,sign*.22,.09],23);
    s.ring('inset patina bead',m.bronze,[x,y,.180],.080,.007,[0,sign*.22,.09],23);
    s.oval('goggle screw',m.silver,[x+sign*.080,y,.169],[.009,.009,.006],[0,0,0],7);
    s.rod('bright reflection in lens',m.snow,[x-.028,y+.030,.200],[x+.009,y+.040,.208],.0035,5);
  }
  s.rod('goggle bridge',m.brass,[-.03,.707,.193],[.02,.710,.194],.009,7);
  s.oval('upper bill',m.ochre,[0,.602,.158],[.051,.029,.075],[.12,0,0],9);
  s.oval('lower mandible',m.bronze,[.002,.583,.156],[.041,.013,.058],[.12,0,0],8);
  const prism=new T.Shape();prism.moveTo(-.092,-.066);prism.lineTo(.093,-.066);prism.lineTo(0,.12);prism.closePath();
  const glass=extrude(prism,.105,.009);glass.center();
  s.part('chamfered triangular optical prism',glass,m.glass,[.006,.385,.211],[.05,.22,-.16]);
  const prismFrame:XYZ[]=[[-.094,.313,.261],[.092,.312,.270],[-.002,.488,.254]];
  for(let k=0;k<3;k++)s.rod('bright ground edge of prism',m.silver,prismFrame[k],prismFrame[(k+1)%3],.0048,5);
  s.part('glowing prism heart',new T.TetrahedronGeometry(.080),m.light,[.003,.373,.217],[.24,-.3,.06]);
  for(const sign of [-1,1])fillet(s,'brass prism cradle',m.brass,[[sign*.085,.319,.182],[sign*.09,.31,.245],[sign*.064,.317,.263]],.007);
}

function telescopeSeal(s:Workshop,m:Palette) {
  plinth(s,m,.36);
  s.oval('thick ivory seal pup body',m.snow,[-.073,.299,-.006],[.196,.191,.247],[-.28,.14,-.11],18);
  s.oval('silver spotted haunch',m.cream,[-.075,.207,-.123],[.194,.114,.2],[-.05,0,-.04],13);
  for(const sign of [-1,1]){
    s.oval('hind flipper',m.snow,[-.078+sign*.076,.168,-.244],[.056,.035,.103],[-.32,sign*.32,0],11);
    s.oval('short fore flipper',m.snow,[-.064+sign*.173,.157,.093],[.082,.042,.132],[.04,sign*.41,sign*.13],12);
    for(let k=0;k<2;k++)s.rod('flipper digit crease',m.cheek,[-.064+sign*.17+k*.018,.187,.122],[-.064+sign*.18+k*.015,.17,.181],.0025,4);
  }
  s.oval('seal pup head',m.snow,[-.094,.501,.052],[.177,.156,.15],[0,-.085,.13],17);
  eyes(s,m,-.089,.525,.190,.069,.021);
  for(const sign of [-1,1]){
    s.oval('muzzle lobe',m.cream,[-.088+sign*.036,.47,.188],[.054,.042,.035],[0,0,sign*.12],10);
    for(let k=0;k<3;k++)fillet(s,'seal whisker',m.walnut,[[-.090+sign*.071,.475+k*.008,.211],[-.090+sign*.103,.469+k*.01,.207],[-.090+sign*(.138+k*.007),.464+k*.012,.199]],.0019);
  }
  s.oval('heart shaped nose',m.oil,[-.088,.494,.216],[.026,.020,.015],[0,0,.05],9);
  s.ring('terracotta wool scarf',m.scarlet,[-.076,.394,.041],.142,.030,[Math.PI/2-.13,.01,.14],25);
  s.oval('knotted scarf tail',m.scarlet,[-.20,.330,.137],[.040,.090,.018],[.1,-.1,-.44],11);
  for(let k=0;k<4;k++)s.rod('scarf fringe',m.scarlet,[-.181+k*.012,.266,.136],[-.17+k*.012,.237,.141],.004,5);
  const a:XYZ=[.075,.440,.115],b:XYZ=[.318,.571,.191], c:XYZ=[.210,.487,.166];
  s.rod('objective brass barrel',m.brass,a,b,.041,14);
  s.rod('objective hood',m.bronze,[.262,.541,.172],b,.051,14);
  s.rod('gilt objective bezel',m.brass,[.310,.569,.189],[.324,.576,.194],.055,14);
  s.rod('tinted objective optical glass',m.teal,b,[.328,.578,.196],.047,14);
  s.rod('eyepiece draw tube',m.silver,[.030,.416,.102],a,.029,12);
  s.rod('vulcanite eyepiece',m.oil,[.018,.410,.097],[.042,.422,.107],.031,12);
  s.rod('brass latitude bearing',m.brass,[.205,.448,.165],c,.025);
  s.oval('tilt knob',m.bronze,[.212,.450,.196],[.020,.020,.016],[0,0,0],8);
  for(let i=0;i<3;i++){const a=tau*i/3;
    const foot:XYZ=[.202+.101*Math.cos(a),.096,.151+.090*Math.sin(a)];
    s.rod('folding walnut tripod leg',m.walnut,[.204,.455,.151],foot,.012);
    s.rod('brass ferrule',m.brass,foot,[foot[0]*.91+.018,.145,foot[2]*.91+.014],.012);
  }
}

function armillary(s:Workshop,m:Palette) {
  plinth(s,m,.305);
  s.part('turned walnut baluster',lathe([[.110,0],[.112,.020],[.084,.041],[.079,.067],[.045,.089],
    [.048,.115],[.068,.15],[.074,.17],[.058,.19],[.051,.22],[.098,.238],[.096,.251]],24),m.walnut,[0,.093,0]);
  for(const [r,y] of [[.109,.11],[.080,.157],[.066,.251],[.098,.331]])disk(s,'brass furniture bead',m.brass,y,r,.007);
  const cy=.606, rings:[number,number,XYZ][]=[
    [.277,.034,[.06,.2,-.29]],[.249,.030,[1.14,.25,.48]],[.220,.026,[.32,1.01,-.60]]];
  for(const [r,width,rot] of rings) {
    // A rectangular section gives the circles real engraved faces between rolled lips.
    const face=new T.RingGeometry(r-width*.5,r+width*.5,48);
    s.part('engraved brass circle',face,m.brass,[0,cy,0],rot);
    const q=new T.Quaternion().setFromEuler(new T.Euler(...rot));
    const p=(a:number,rr:number,z:number):XYZ=>{
      const v=new T.Vector3(rr*Math.cos(a),rr*Math.sin(a),z).applyQuaternion(q);return [v.x,v.y+cy,v.z];
    };
    s.ring('rolled circle edge',m.bronze,[0,cy,0],r+width*.5,.006,rot,35);
    s.ring('polished inner circle',m.brass,[0,cy,0],r-width*.5,.006,rot,35);
    const ticks:number[]=[];
    const inc=tau/48;
    for(let j=0;j<48;j++){
      const a=j*inc;
      const r0=r-width*.46, r1=r+width*(j%4 ? -.10 : .32), half=j%4 ? .0032 : .0049;
      ticks.push(...p(a-half,r0,.002),...p(a-half,r1,.002),...p(a+half,r1,.002),
        ...p(a-half,r0,.002),...p(a+half,r1,.002),...p(a+half,r0,.002));
    }
    const scale=new T.BufferGeometry();
    scale.setAttribute('position',new T.Float32BufferAttribute(ticks,3));
    scale.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(ticks.length/3*2),2));
    scale.computeVertexNormals();s.part('hand struck graduations',scale,m.bronze,[0,0,0]);
  }
  s.rod('tilted polar axis',m.bronze,[-.087,.313,.012],[.089,.903,-.012],.011);
  s.oval('gilt fixed star',m.light,[0,cy,0],[.075,.075,.075],[0,0,0],15);
  for(const sign of [-1,1])s.oval('polished pole nut',m.brass,[.089*sign,cy+.299*sign,-.012*sign],[.021,.028,.021],[0,0,-.29],9);
  s.rod('planetary wire',m.brass,[0,cy,0],[.141,.641,.071],.003,5);
  s.oval('blue enamel planet',m.teal,[.141,.641,.071],[.025,.025,.025],[0,0,0],10);
  s.oval('crescent moon counterweight',m.silver,[-.12,.583,-.071],[.020,.020,.020],[0,0,0],9);
}

function beacon(s:Workshop,m:Palette,base:number,h:number,gilded:boolean) {
  const unit=h/6;
  for(let i=0;i<4;i++) {
    const radius=(1.13-i*.10)*unit;
    s.drum('tapered lighthouse course',gilded?(i%2?m.bronze:m.brass):(i%2?m.scarlet:m.snow),[0,base+(i+.5)*unit,0],radius-.10*unit,radius,unit,[0,0,0],16);
  }
  s.drum('cast balcony gallery',m.bronze,[0,base+4.04*unit,0],1.15*unit,unit,.15*unit,[0,0,0],16);
  const y=base+4.61*unit;
  s.oval('stepped opal beacon',m.light,[0,y,0],[.55*unit,.63*unit,.55*unit],[0,0,0],10);
  for(let i=0;i<6;i++){
    const a=tau*i/6, x=.76*unit*Math.cos(a),z=.76*unit*Math.sin(a);
    s.rod('six sided lantern mullion',m.brass,[x,base+4.12*unit,z],[x,base+5.21*unit,z],unit*.057,5);
  }
  disk(s,'lantern top cornice',m.brass,base+5.23*unit,.94*unit,.070*unit);
  s.drum('copper lantern roof',m.bronze,[0,base+5.48*unit,0],unit*.10,unit*1.07,.49*unit,[0,0,0],12);
  s.rod('lightning conductor',m.brass,[0,base+5.64*unit,0],[0,base+h,0],.053*unit,6);
  for(let i=0;i<2;i++){
    const cy=base+unit*(1.30+i*1.64),z=(1.08-i*.14)*unit;
    s.oval('arched window reveal',m.bronze,[0,cy,z],[.22*unit,.37*unit,.069*unit],[0,0,0],8);
    s.oval('lit window',m.light,[0,cy,z+.055*unit],[.14*unit,.27*unit,.024*unit],[0,0,0],8);
  }
}

function bottle(s:Workshop,m:Palette) {
  plinth(s,m,.270);
  const vessel=lathe([[.020,0],[.186,0],[.217,.013],[.243,.040],[.249,.066],[.249,.456],
    [.247,.493],[.237,.526],[.213,.559],[.155,.607],[.112,.626],[.109,.654],[.107,.689],
    [.123,.699],[.126,.715],[.122,.729],[.105,.735],[.088,.729],[.091,.698]],30);
  s.part('blown glass vessel',vessel,m.glass,[0,.094,0]);
  disk(s,'thick rolled rim',m.glass,.817,.111,.010);
  s.part('tapered cork bung',lathe([[.082,0],[.098,.02],[.108,.073],[.103,.09],[0,.092]],19),m.cork,[0,.793,0]);
  disk(s,'captive brass neck band',m.brass,.788,.111,.007);
  fillet(s,'pendant cord',m.walnut,[[.103,.80,.030],[.155,.726,.056],[.136,.670,.091],[.122,.658,.097]],.004);
  s.part('compass wax tag',extrude(starShape(.024,4,.36),.004,.001),m.brass,[.123,.650,.094],[.1,-.2,.2]);
  s.part('basalt skerry',new T.IcosahedronGeometry(1,0),m.oil,[0,.196,0],[.1,-.4,.18],[.21,.108,.183]);
  s.oval('snow cap of the reef',m.snow,[0,.236,0],[.187,.054,.158],[.02,.18,-.05],13);
  for(let j=0;j<4;j++){const a=j*tau/4+.32;s.drum('skerry icicle',m.teal,[.15*Math.cos(a),.172,.13*Math.sin(a)],.014,.001,.065,[0,0,0],5);}
  beacon(s,m,.262,.352,false);
  for(let i=0;i<3;i++){
    const x=-.133,z=(i-1)*.045;
    s.drum('tiny bottlebrush fir',m.teal,[x,.297,z],.001,.034,.108,[0,0,.07],7);
    s.drum('snowy bottlebrush tip',m.snow,[x,.322,z],.001,.025,.070,[0,0,.07],7);
  }
}

/** Eccentric sections produce a blunt baleen rostrum and a raised, tapering tailstock. */
function whaleSkin() {
  const rings=[
    [-.455,.415,.012,.014],[-.404,.429,.045,.044],[-.325,.404,.065,.059],[-.238,.366,.112,.082],
    [-.131,.348,.161,.115],[.018,.359,.184,.145],[.153,.367,.177,.142],[.258,.373,.145,.113],[.325,.375,.093,.071],[.355,.374,.020,.025]
  ];
  const pos:number[]=[], uv:number[]=[], idx:number[]=[], n=18;
  for(let i=0;i<rings.length;i++) for(let j=0;j<=n;j++) {
    const [x,y,zr,yr]=rings[i],a=tau*j/n;
    pos.push(x,y+yr*Math.sin(a),zr*Math.cos(a));uv.push(i/(rings.length-1),j/n);
    if(i&&j){const h=i*(n+1)+j;idx.push(h-n-2,h-1,h,h-n-2,h,h-n-1);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}

function finPolygon(outline:[number,number][], height:number, camber:number) {
  // Hand-carved swept blades are thick at their root and taper to a knife edge at the tip.
  const p:number[]=[], index:number[]=[], count=outline.length;
  const cx=outline.reduce((a,v)=>a+v[0],0)/count,cz=outline.reduce((a,v)=>a+v[1],0)/count;
  for(let i=0;i<count;i++)p.push(outline[i][0],height+camber*Math.abs(outline[i][1]),outline[i][1]);
  p.push(cx,height+.021+camber*Math.abs(cz),cz,cx,height-.012+camber*Math.abs(cz),cz);
  for(let i=0;i<count;i++){const j=(i+1)%count;index.push(i,count,j,j,count+1,i);}
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.length/3*2),2));
  geo.setIndex(index);geo.computeVertexNormals();return geo;
}

function whale(s:Workshop,m:Palette) {
  plinth(s,m,.332);
  for(const [x,z,h] of [[-.11,-.065,.18],[.068,.036,.167],[-.168,.065,.20],[.122,-.057,.148]]) {
    fillet(s,'curl of the gilt breaking wave',m.brass,[[x-.073,.091,z],[x-.024,.13,z+.011],[x+.022,h,z+.02],
      [x+.018,h+.062,z+.027],[x-.014,h+.069,z+.032],[x-.025,h+.052,z+.035]],.021);
  }
  s.oval('foam on swell',m.silver,[-.06,.220,.012],[.177,.045,.109],[0,0,.10],12);
  s.part('glazed humpback mantle',whaleSkin(),m.denim,[0,0,0]);
  s.oval('pale pleated whale throat',m.cream,[.098,.311,.001],[.233,.098,.151],[0,0,.05],16);
  for(const sign of [-1,1]){
    const blade=(outline:[number,number][],y:number,camber:number)=>{
      const geometry=finPolygon(outline,y,camber);
      if(sign<0){geometry.scale(1,1,-1);const ix=geometry.index!;
        for(let f=0;f<ix.count;f+=3){const i=ix.getX(f);ix.setX(f,ix.getX(f+1));ix.setX(f+1,i);}}
      return geometry;
    };
    s.part('swept scalloped pectoral fin',blade([[.096,.128],[.075,.175],[-.007,.257],[-.146,.344],[-.217,.350],
      [-.167,.286],[-.115,.249],[-.089,.211],[-.041,.189],[-.046,.154]],.355,-.26),m.denim,[0,0,0]);
    s.part('raised notched fluke lobe',blade([[-.365,.007],[-.374,.078],[-.433,.160],[-.537,.227],[-.553,.223],
      [-.506,.155],[-.504,.122],[-.486,.105],[-.484,.070],[-.450,.047],[-.448,.010]],.425,.41),m.denim,[0,0,0]);
    s.oval('whale black eye',m.oil,[.177,.386,sign*.166],[.018,.019,.009],[0,0,0],9);
    s.oval('eye catchlight',m.snow,[.184,.394,sign*.170],[.006,.006,.004],[0,0,0],6);
    fillet(s,'engraved jaw line',m.navy,[[.341,.362,sign*.04],[.288,.351,sign*.105],[.229,.34,sign*.151],[.162,.335,sign*.164]],.0034);
    for(let k=0;k<4;k++)fillet(s,'ventral pleat',m.cheek,[[.280,.331,sign*(.087-.012*k)],[.156,.269-k*.006,sign*(.129-.014*k)],
      [.041,.251-k*.006,sign*(.113-.009*k)],[-.044,.270-k*.005,sign*(.105-.01*k)]],.0025);
    for(let n=0;n<4;n++)s.oval('rostral tubercle',m.teal,[.23+n*.028,.44-n*.012,sign*(.095-n*.016)],[.011,.005,.009],[0,0,0],6);
  }
  s.oval('dorsal hump',m.denim,[-.171,.444,0],[.066,.058,.038],[0,0,-.48],11);
  for(let k=0;k<7;k++) {
    const x=.012+Math.cos(k*1.85)*.116,y=.397+.024*Math.sin(k*1.69),z=.171;
    s.part('gold constellation in porcelain',extrude(starShape(k===3?.019:.010,4,.32),.002,0),m.brass,[x,y,z],[0,0,.12*k]);
  }
  s.oval('lighthouse saddle',m.brass,[.015,.494,0],[.104,.027,.09],[0,0,0],13);
  beacon(s,m,.506,.270,true);
}

// A rivet can be only a couple of pixels across in the shared gift camera.
class CollectorWorkshop extends Workshop {
  override oval(name:string,mat:T.Material,pos:XYZ,radii:XYZ,rot:XYZ=[0,0,0],segments=14) {
    const radius=Math.max(...radii);
    const count=radius<.035 ? 6 : Math.max(8,Math.round(segments*.9));
    return this.part(name,new T.SphereGeometry(1,count,Math.max(4,Math.ceil(count*.54))),mat,pos,rot,radii);
  }
  override ring(name:string,mat:T.Material,pos:XYZ,r:number,gauge:number,rot:XYZ=[0,0,0],segments=32) {
    return this.part(name,new T.TorusGeometry(r,gauge,4,segments),mat,pos,rot);
  }
}

const designs: [string,Sculpture][]=[
  ['Star-Scroll Otter',chartOtter],['Prism Penguin',prismPenguin],['Telescope Seal',telescopeSeal],
  ['Mini Armillary Sphere',armillary],['Lighthouse in a Bottle',bottle],['Starlight Whale',whale]
];

export function createMiniature(index:number) {
  const design=designs[index];
  if(!design)throw new RangeError('Unknown lighthouse keepsake '+index);
  const shop=new CollectorWorkshop(), materials=artisanPalette();
  design[1](shop,materials);return fireAndPolish(shop,materials,design[0]);
}
