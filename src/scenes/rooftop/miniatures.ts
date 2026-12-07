import * as T from 'three';
import { lathe, pbr, starShape, Workshop, type XYZ } from '../../engine/geometry';

const names=['Clapperboard Frenchie','Film-Roll Cat','Projectionist Bear','Stargazer Dachshund','Mini Rooftop Screen','Midnight Bell Dove'];
function finishes(index:number) {
  const light=pbr('#ffdf9b',.28,.1);light.emissive.set('#ffc064');light.emissiveIntensity=1.2;
  return {
    fur:pbr(['#ead3a7','#8196a0','#a76c43','#a76031','#879698','#faf1dc'][index],.44),
    ivory:pbr('#f4e2be',.34),wood:pbr('#67412b',.54), ink:pbr('#282c2b',.30,.14),
    cloth:pbr(['#83503d','#963e34','#42576a','#3c635e','#374e55','#6d7655'][index],.91),
    brass:pbr('#cba06a',.29,.68), light,
  };
}
type M=ReturnType<typeof finishes>;
type Mat=T.Material;
const zero:XYZ=[0,0,0],horizontal:XYZ=[Math.PI/2,0,0];

function oval(s:Workshop,n:string,m:Mat,p:XYZ,size:XYZ,rot:XYZ=zero,detail=8) {
  // Keep small fittings smooth without spending eye-level tessellation on pinheads.
  const r=Math.max(...size);
  const segments=r<=.027?Math.min(6,detail):detail;
  s.part(n,new T.SphereGeometry(1,segments,Math.max(3,Math.round(segments*.56))),m,p,rot,size);
}
function stroke(s:Workshop,n:string,m:Mat,path:XYZ[],r:number,sides=4) {
  const points=path.map(v=>new T.Vector3(...v));
  s.part(n,new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(4,path.length*2),r,sides,false),m,zero);
}
function cutout(s:Workshop,n:string,m:Mat,out:readonly [number,number][],at:XYZ,depth:number,rot:XYZ=zero) {
  const shape=new T.Shape();out.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  s.part(n,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),m,at,rot);
}
function foot(s:Workshop,m:M,r=.37) {
  s.part('turned walnut socle',lathe([[0,0],[r*.88,0],[r,.021],[r,.043],[r*.94,.057],[r*.94,.077],[0,.077]],20),m.wood,zero);
  s.part('brass gallery moulding',lathe([[r*.99,.026],[r*1.005,.031],[r*1.005,.039],[r*.99,.042]],20),m.brass,zero);
}
function eyes(s:Workshop,m:M,center:XYZ,spacing:number,size:number) {
  for(const sign of [-1,1]){
    const p:XYZ=[center[0]+sign*spacing,center[1]-.012*sign,center[2]];
    oval(s,'domed jet eye',m.ink,p,[size,size*1.04,size*.61],zero,9);
    oval(s,'fired enamel catchlight',m.ivory,[p[0]-.005,p[1]+size*.28,p[2]+size*.50],[size*.25,size*.26,size*.18],zero,6);
  }
}
function collar(s:Workshop,m:M,y:number) {
  oval(s,'folded scarf around neck',m.cloth,[0,y,0],[.171,.055,.145],[.06,0,-.1],10);
  s.box('folded scarf tail',m.cloth,[.106,y-.091,.122],[.073,.175,.025],[-.07,-.1,.17]);
  for(let i=0;i<4;i++)s.rod('knotted silk tassel',m.ivory,[.077+i*.015,y-.166,.135],[.074+i*.015,y-.186,.138],.004,4);
}
function seated(s:Workshop,m:M) {
  foot(s,m);
  oval(s,'seated haunches',m.fur,[0,.282,-.018],[.192,.214,.158],[.09,0,.035],10);
  for(const side of [-1,1]){
    oval(s,'hind paw',m.fur,[side*.131,.134,.119],[.087,.057,.11],[0,side*.16,0]);
    oval(s,'crooked foreleg',m.fur,[side*.177,.348,.091],[.066,.139,.069],[-.32,.12,side*.23]);
  }
}

function frenchie(s:Workshop,m:M) {
  seated(s,m);collar(s,m,.425);
  oval(s,'square forehead',m.fur,[-.012,.619,.008],[.244,.191,.179],[0,0,-.083],15);
  for(const side of [-1,1]){
    const x=side*.161-.012,y=.790-side*.017;
    oval(s,'erect bat ear',m.fur,[x,y,-.022],[.081,.140,.055],[-.08,0,-side*.24],9);
    oval(s,'warm inner ear',m.wood,[x,y+.016,.018],[.048,.09,.023],[-.08,0,-side*.24]);
    oval(s,'ear fold',m.fur,[x-.014*side,y-.033,.034],[.035,.029,.016]);
  }
  for(const side of [-1,1]){
    oval(s,'wrinkled brow',m.fur,[side*.092-.006,.696,.145],[.069,.026,.023],[0,side*.29,-side*.12],9);
    stroke(s,'jowl crease',m.wood,[[side*.012,.566,.225],[side*.036,.538,.22],[side*.074,.536,.22]],.0038);
  }
  oval(s,'fawn brindle eye patch',m.wood,[-.087,.651,.137],[.096,.085,.036],[0,-.3,.17],9);
  eyes(s,m,[-.009,.638,.170],.096,.031);
  for(const side of [-1,1]){
    oval(s,'cream jowl',m.ivory,[side*.067-.009,.562,.159],[.097,.07,.073],[0,side*.17,side*.12],9);
    for(let i=0;i<3;i++)oval(s,'painted whisker follicle',m.wood,[side*(.039+i*.025)-.009,.552+(i%2)*.012,.227-i*.003],[.005,.006,.003],zero,5);
  }
  oval(s,'upturned black nose',m.ink,[-.011,.601,.229],[.053,.032,.029],zero,9);
  oval(s,'wool director beret',m.wood,[.018,.789,.017],[.156,.059,.144],[0,.04,-.24],10);
  s.drum('beret stalk',m.wood,[.022,.841,.012],.01,.011,.035,[0,0,-.23],6);
  s.box('ebony clapper slate',m.ink,[0,.298,.182],[.305,.16,.025],[0,0,-.035],.009);
  s.box('hinged jaw',m.ink,[-.004,.419,.19],[.3,.035,.023],[0,0,.182]);
  s.box('clapper rail',m.ivory,[0,.388,.189],[.301,.034,.025],zero);
  for(let j=0;j<4;j++){
    s.box('ivory diagonal slate mark',m.ivory,[-.103+j*.064,.397+j*.0118,.205],[.031,.033,.003],[0,0,-.28]);
    s.box('dark diagonal slate mark',m.ink,[-.098+j*.064,.389,.202],[.031,.036,.003],[0,0,-.37]);
  }
  s.drum('hand-set hinge rivet',m.brass,[-.137,.391,.215],.013,.013,.013,horizontal,8);
  for(const y of [.268,.309,.343])s.box('engraved ruled slate',m.ivory,[.011,y,.197],[.231,.004,.002]);
  for(const side of [-1,1])oval(s,'paw gripping slate',m.fur,[side*.148,.32,.2],[.044,.045,.039],zero,7);
}

function filmStrip(s:Workshop,m:M) {
  // Leave open sprocket holes between the two rails and the narrow teeth.
  const verts:number[]=[],indices:number[]=[];
  function pt(t:number,side:number):XYZ{
    return [-.081+t*.30,.281-.084*Math.sin(t*Math.PI*1.2)+.048*t+side*.042,.249+.039*Math.sin(t*Math.PI*1.5)];
  }
  function quad(l:number,r:number,b:number,t:number){
    const i=verts.length/3;verts.push(...pt(l,b),...pt(r,b),...pt(r,t),...pt(l,t));indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  for(let i=0;i<12;i++){
    const l=i/12,r=(i+1)/12;
    quad(l,r,-.68,.68);quad(l,r,-1,-.88);quad(l,r,.88,1);
    quad(l,l+.031,-.88,-.68);quad(l,l+.031,.68,.88);
    if(i%3===0){
      const a=pt(l,-.56),b=pt(l,.56);a[2]+=.001;b[2]+=.001;s.rod('frame divider',m.brass,a,b,.0024,4);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(verts.length/3*2),2));g.setIndex(indices);g.computeVertexNormals();
  s.part('unwound perforated film stock',g,m.ink,zero);
}
function cat(s:Workshop,m:M) {
  seated(s,m);collar(s,m,.444);
  oval(s,'blue grey tabby head',m.fur,[.007,.619,.009],[.212,.182,.164],[0,0,.11],12);
  for(const side of [-1,1]){
    const x=side*.137+.006;
    cutout(s,'sculpted pointed ear',m.fur,[[-.073,-.031],[-.047,.121],[.069,.008],[.075,-.032]],[x,.755-side*.013,-.043],.085,[0,side*.18,-side*.17]);
    cutout(s,'hand painted ear lining',m.cloth,[[-.045,-.016],[-.027,.076],[.043,.002]],[x,.773-side*.013,.044],.004,[0,side*.18,-side*.17]);
    oval(s,'cream whisker pad',m.ivory,[side*.046+.007,.563,.151],[.066,.048,.031],zero,8);
    for(let k=0;k<3;k++)s.rod('fine wire whisker',m.ivory,[side*.084,.57-k*.013,.168],[side*(.224+k*.011),.583-k*.026,.173],.0028,4);
    for(let k=0;k<2;k++)oval(s,'painted mackerel stripe',m.ink,[side*(.157+k*.004),.622-k*.038,.107],[.038,.009,.007],[0,side*.7,side*.18],6);
  }
  eyes(s,m,[.01,.643,.157],.081,.026);
  oval(s,'rosewood cat nose',m.wood,[.008,.590,.184],[.024,.017,.015],zero,7);
  stroke(s,'curled tabby tail',m.fur,[[-.129,.119,-.03],[-.242,.137,-.08],[-.268,.221,-.10],[-.232,.265,-.07],[-.201,.25,-.05]],.031,6);
  s.drum('35 mm rolled emulsion',m.ink,[-.104,.336,.195],.086,.086,.078,horizontal,14);
  for(const z of [.148,.237])s.drum('metal spool flange',m.brass,[-.104,.336,z],.094,.094,.009,horizontal,14);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    oval(s,'spool pressing',m.ink,[-.104+.053*Math.sin(a),.336+.053*Math.cos(a),.244],[.019,.019,.004],zero,6);
  }
  s.drum('central spool axle',m.brass,[-.104,.336,.246],.021,.021,.018,horizontal,8);
  filmStrip(s,m);
  s.drum('round metal film tin',m.ink,[.233,.107,.057],.087,.087,.047,zero,16);
  s.drum('engraved tin lid',m.brass,[.233,.137,.057],.089,.089,.016,zero,16);
  for(const side of [-1,1])oval(s,'felt paw holding film',m.fur,[side*.143,.350,.195],[.051,.048,.034],zero,7);
}
function bear(s:Workshop,m:M) {
  foot(s,m);
  oval(s,'sugar brown bear body',m.fur,[-.054,.306,-.025],[.179,.22,.156],[.05,0,-.05],10);
  oval(s,'indigo overalls',m.cloth,[-.055,.215,.002],[.181,.134,.157],zero,9);
  s.box('indigo bib front',m.cloth,[-.061,.355,.123],[.215,.171,.032],[.04,0,-.06],.013);
  for(const side of [-1,1]){
    s.box('woven shoulder strap',m.cloth,[-.057+side*.092,.415,.10],[.033,.122,.027],[-.31,0,-side*.17]);
    oval(s,'brass bib button',m.brass,[-.057+side*.083,.388,.145],[.011,.011,.007],zero,6);
    oval(s,'stubby boot',m.wood,[-.054+side*.124,.128,.069],[.079,.051,.11],zero,8);
    oval(s,'short work sleeve',m.fur,[-.056+side*.159,.352,.058],[.058,.108,.063],[-.33,0,side*.19]);
  }
  oval(s,'tilted bear head',m.fur,[-.060,.612,-.011],[.201,.182,.162],[0,.04,.1],11);
  for(const side of [-1,1]){
    oval(s,'round bear ear',m.fur,[-.061+side*.149,.753+side*.012,-.021],[.069,.073,.044]);
    oval(s,'velvet inner ear',m.wood,[-.061+side*.151,.755+side*.012,.017],[.036,.037,.015],zero,7);
  }
  eyes(s,m,[-.058,.630,.136],.076,.024);
  oval(s,'porcelain muzzle',m.ivory,[-.059,.579,.142],[.088,.067,.051]);
  oval(s,'brown button nose',m.ink,[-.06,.608,.185],[.032,.025,.02]);
  oval(s,'projectionist flat cap',m.cloth,[-.051,.768,-.002],[.151,.053,.141],[.02,0,.17],9);
  oval(s,'felt cap peak',m.ink,[-.061,.752,.095],[.136,.018,.096],[0,0,.12],8);
  s.box('projector tripod foot',m.wood,[.117,.123,.147],[.263,.049,.13],zero,.012);
  s.box('wrinkle-black projector case',m.ink,[.122,.269,.156],[.234,.18,.13],zero,.017);
  s.box('film gate inspection hatch',m.brass,[.122,.270,.224],[.16,.126,.008]);
  for(let i=0;i<4;i++)s.box('ventilation grille',m.ink,[.079+i*.027,.269,.233],[.011,.067,.005]);
  for(const x of [.058,.196]){
    s.rod('reel spindle bracket',m.brass,[.123,.336,.17],[x,.413,.165],.010,5);
    s.drum('wound black film core',m.ink,[x,.429,.171],.057,.057,.046,horizontal,12);
    s.ring('spoked reel rim',m.brass,[x,.429,.201],.061,.007,zero,12);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+.21;s.rod('pressed brass reel spoke',m.brass,[x,.429,.20],[x+.057*Math.sin(a),.429+.057*Math.cos(a),.20],.005,4);
    }
  }
  s.drum('knurled focusing barrel',m.brass,[.253,.288,.161],.041,.044,.063,[0,0,Math.PI/2],10);
  oval(s,'lit optical lens',m.light,[.287,.288,.161],[.008,.033,.033],zero,8);
}
function dachshund(s:Workshop,m:M) {
  foot(s,m,.40);
  for(const x of [-.222,.108])for(const z of [-.076,.087]){
    oval(s,'short russet hock',z>0?m.fur:m.wood,[x,.164,z],[.042,.083,.041],zero,7);
    oval(s,'burnished paw',m.fur,[x+.018,.113,z+.006],[.064,.034,.046],zero,7);
  }
  oval(s,'elongated low-slung body',m.fur,[-.062,.27,-.004],[.265,.119,.126],[0,-.10,-.03],11);
  oval(s,'bottle-green knitted sweater',m.cloth,[-.061,.273,.001],[.199,.127,.131],[0,-.09,-.03],10);
  for(let i=0;i<12;i++){
    const x=-.207+i*.025,y=.255+.013*Math.cos(i*.4);
    s.rod('Fair Isle knit stitch',m.ivory,[x,y+.016,.117],[x+.008,y,.119],.0042,4);
    s.rod('Fair Isle returning stitch',m.ivory,[x+.008,y,.119],[x+.017,y+.022,.119],.0042,4);
  }
  stroke(s,'raised tail',m.fur,[[-.267,.281,-.024],[-.336,.31,-.021],[-.373,.378,-.029],[-.365,.412,-.034]],.017);
  oval(s,'raised narrow head',m.fur,[.168,.436,-.002],[.122,.141,.121],[-.15,.19,-.12],11);
  oval(s,'long tapering muzzle',m.fur,[.233,.409,.108],[.071,.061,.123],[.03,.53,-.08],10);
  oval(s,'soft leather nose',m.ink,[.285,.418,.209],[.035,.029,.028],zero,8);
  for(const side of [-1,1]){
    oval(s,'velvet pendant ear',m.wood,[.157+side*.086,.39,-.007],[.049,.141,.069],[-.12,-.1,side*.13]);
    oval(s,'watchful hound eye',m.ink,[.198+side*.048,.477,.09],[.018,.023,.015],zero,8);
  }
  stroke(s,'opera glass neck cord',m.wood,[[.105,.412,.071],[.103,.307,.132],[.163,.271,.175],[.230,.315,.146],[.246,.414,.042]],.006);
  for(const i of [-1,1]){
    const x=.175+i*.041,y=.278,z=.17;
    s.part('turned brass binocular barrel',lathe([[.026,-.058],[.036,-.052],[.036,-.030],[.024,.014],[.019,.048],[.026,.056]],10),m.brass,[x,y,z],[1.17,0,.08]);
    s.drum('objective rim',m.ink,[x,y-.022,z-.052],.027,.031,.014,[1.17,0,.08],10);
    s.drum('polished eyepiece',m.brass,[x,y+.022,z+.052],.026,.025,.015,[1.17,0,.08],10);
    oval(s,'optical glass',m.cloth,[x,y+.024,z+.057],[.018,.013,.011]);
  }
  s.rod('binocular hinge',m.brass,[.133,.28,.17],[.218,.28,.17],.009,6);
  const x=-.229,z=.199;
  s.drum('paper popcorn carton',m.ivory,[x,.15,z],.067,.047,.136,zero,10);
  for(let k=0;k<5;k++) {
    const a=k*Math.PI*2/5;
    s.rod('copper carton pinstripe',m.wood,[x+.047*Math.sin(a),.091,z+.047*Math.cos(a)],[x+.065*Math.sin(a),.212,z+.065*Math.cos(a)],.005,4);
  }
  for(let k=0;k<9;k++){
    const a=k*2.4,r=.047*Math.sqrt(k/9);
    oval(s,'popped corn kernel',m.ivory,[x+r*Math.cos(a),.226+(1-k/9)*.023,z+r*Math.sin(a)],[.022,.019,.022],[0,a,.3],6);
  }
}
function screen(s:Workshop,m:M) {
  s.box('bluestone plinth',m.fur,[0,.035,0],[.82,.07,.43],zero,.018);
  s.box('polished stone sill',m.ink,[0,.079,.00],[.78,.025,.399],zero,.009);
  for(const side of [-1,1]){
    const x=side*.228;
    s.box('mortised walnut shoe',m.wood,[x,.108,0],[.075,.04,.244],zero,.008);
    s.box('walnut screen post',m.wood,[x,.346,0],[.036,.469,.05],zero,.005);
    s.rod('screen tension brace',m.brass,[x,.119,.096],[x,.260,.018],.009,6);
  }
  s.box('broadcloth screen binding',m.wood,[0,.422,.003],[.48,.306,.042],zero,.007);
  s.box('backlit muslin screen',m.ivory,[0,.425,.029],[.43,.267,.013]);
  for(const y of [.301,.548])s.rod('gilded screen moulding',m.brass,[-.21,y,.039],[.21,y,.039],.004,4);
  s.drum('projected winter moon',m.light,[.119,.489,.04],.030,.030,.003,horizontal,14);
  cutout(s,'projected alpine horizon',m.fur,[[-.21,0],[-.21,.037],[-.145,.066],[-.074,.037],[-.014,.084],[.055,.041],[.107,.067],[.209,.033],[.209,0]],[0,.307,.037],.002);
  for(let k=0;k<8;k++){
    const x=-.183+k*.048,r=.012+.004*Math.cos(k*3);
    cutout(s,'projected spruce silhouettes',m.cloth,[[-r,0],[-r*.44,.018],[-r*.74,.018],[0,.044],[r*.74,.018],[r*.44,.018],[r,0]],[x,.307,.042],.002);
  }
  for(const side of [-1,1])s.rod('festoons mounting mast',m.brass,[side*.325,.092,-.10],[side*.325,.608,-.1],.008,6);
  stroke(s,'miniature lamp festoon',m.ink,[[-.325,.607,-.10],[-.158,.573,-.07],[0,.562,-.064],[.161,.573,-.07],[.325,.607,-.1]],.004);
  for(let k=0;k<9;k++){
    const x=(k-4)*.0715,y=.563+.04*(x/.32)**2;
    s.rod('miniature lamp socket',m.brass,[x,y,-.072],[x,y-.018,-.072],.005,4);
    oval(s,'miniature Edison bulb',m.light,[x,y-.025,-.072],[.010,.014,.010],zero,6);
  }
  const x=.302,z=.068;
  s.drum('spruce trunk',m.wood,[x,.119,z],.012,.016,.059,zero,6);
  for(let k=0;k<4;k++)s.drum('tiers of carved evergreen',m.cloth,[x,.158+k*.05,z],0,.077-k*.014,.128-k*.013,[0,k*.4,0],9);
  for(const [xx,yy] of [[.28,.182],[.33,.201],[.308,.236]])oval(s,'miniature tree bauble',m.brass,[xx,yy,z+.043],[.012,.012,.012],zero,6);
  s.part('gold star treetop',new T.ShapeGeometry(starShape(.021)),m.light,[x,.366,z]);
  s.box('miniature projector body',m.ink,[-.29,.172,.09],[.103,.098,.071],zero,.007);
  for(const dx of [-.028,.033])s.drum('pocket film reel',m.brass,[-.29+dx,.240,.093],.033,.033,.022,horizontal,9);
}
// Cambered quills have a broad enamel leading edge and a narrow gilt point.
function feather(s:Workshop,m:M,pos:XYZ,rot:XYZ,width:number,length:number,gilt:boolean) {
  const rings=[[0,.03],[.18,.70],[.47,1],[.75,.72],[.89,.42],[1,0]];
  for(const tip of (gilt?[false,true]:[false])){
    const vertices:number[]=[],indices:number[]=[],slice=gilt?(tip?rings.slice(-2):rings.slice(0,-1)):rings;
    for(let k=0;k<slice.length;k++){
      const [u,r]=slice[k];
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5;
        vertices.push(width*(r*Math.cos(a)+.16*u*u),length*(u-.42),width*(r*.37*Math.sin(a)-.29*u*u));
        if(k){const j=k*5+i,next=k*5+(i+1)%5;indices.push(j-5,j,next-5,j,next,next-5);}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));
    g.setIndex(indices);g.computeVertexNormals();
    s.part(tip?'gilt feather tip':'carved porcelain quill',g,tip?m.brass:m.fur,pos,rot);
  }
}
function dove(s:Workshop,m:M) {
  s.part('carved bell foot',lathe([[0,0],[.28,0],[.306,.025],[.304,.046],[.276,.071],[0,.071]],20),m.wood,zero);
  s.part('cast New Year bell',lathe([[.285,.052],[.291,.069],[.282,.085],[.265,.10],[.224,.147],[.177,.24],[.152,.281],[.117,.30],[.087,.305]],20),m.brass,zero);
  for(const [y,r] of [[.089,.274],[.113,.249],[.257,.167]])s.part('bell engraved moulding',lathe([[r,y],[r+.003,y+.004],[r,y+.008]],16),m.ink,zero);
  for(let k=0;k<11;k++){
    const a=k*Math.PI*2/11;
    oval(s,'embossed laurel on bell waist',m.brass,[.197*Math.sin(a),.203,.197*Math.cos(a)],[.023,.052,.01],[-.37,a,-.38],6);
  }
  s.drum('bell crown ferrule',m.wood,[0,.309,0],.08,.095,.023,zero,14);
  s.ring('cast bell suspension ring',m.brass,[0,.35,0],.052,.015,zero,14);
  for(const side of [-1,1]){
    s.rod('gilded talon',m.brass,[side*.043,.359,-.015],[side*.06,.422,.007],.009,6);
    s.rod('curved gold toe',m.brass,[side*.043,.36,-.015],[side*.03,.352,.039],.006,5);
  }
  oval(s,'glazed porcelain breast',m.fur,[0,.49,.007],[.104,.135,.170],[-.38,.04,-.10],11);
  oval(s,'arched porcelain neck',m.fur,[.012,.583,.086],[.071,.099,.067],[-.27,.09,-.12],9);
  oval(s,'inclined dove head',m.fur,[.023,.645,.109],[.075,.077,.079],[-.08,.1,-.17],10);
  for(const side of [-1,1]){
    oval(s,'inlaid onyx eye',m.ink,[.025+side*.057,.653,.15],[.011,.012,.011],zero,6);
    oval(s,'arched wing shoulder',m.fur,[side*.117,.536,-.003],[.111,.086,.061],[.12,0,side*.51],9);
    // Separate rounded primaries overlap like fired porcelain feathers, climbing
    // from the elbow toward the slender gilt outer tip.
    for(let k=0;k<6;k++){
      const x=side*(.111+k*.031),y=.551+k*.024,z=-.029+k*.006;
      const rot:XYZ=[-.11,-side*.11,-side*(.65-k*.045)];
      feather(s,m,[x,y,z],rot,.036,.25+k*.013,true);
    }
    for(let k=0;k<2;k++)feather(s,m,[side*(.104+k*.055),.532+k*.042,.013],[-.1,0,-side*.69],.036,.174,false);
  }
  for(let i=0;i<5;i++)oval(s,'flared porcelain tail',m.fur,[(i-2)*.024,.458,-.145],[.029,.018,.102],[.09,(2-i)*.10,0],7);
  s.drum('gilded tapered bill',m.brass,[.037,.634,.196],0,.024,.065,horizontal,7);
  stroke(s,'olive branch stem',m.brass,[[-.06,.616,.236],[.033,.629,.222],[.105,.654,.218],[.153,.692,.202]],.005);
  for(let i=0;i<6;i++){
    const x=.047+i*.016,sign=i%2?1:-1;
    oval(s,'illuminated olive leaf',i===5?m.light:m.brass,[x,.638+i*.009+sign*.009,.221],[.018,.007,.005],[0,0,sign*.57],7);
  }
  s.part('midnight sparkle',new T.ShapeGeometry(starShape(.022,4,.26)),m.light,[.155,.697,.205]);
}

export function createMiniature(index:number) {
  const sculpt=[frenchie,cat,bear,dachshund,screen,dove][index];
  if(!sculpt)throw new RangeError('Unknown rooftop miniature '+index);
  const s=new Workshop(),m=finishes(index);sculpt(s,m);
  const root=s.build(names[index]);
  const used=new Set(root.children.map(child=>(child as T.Mesh).material));
  for(const mat of Object.values(m))if(!used.has(mat))mat.dispose();
  return root;
}
