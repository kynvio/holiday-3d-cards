import { Color, MathUtils } from 'three';
import { MiniStudio, type Vec } from './mini-studio';

const ink='#302c29', ivory='#f0dfbb', red='#aa4930', gold='#d8ab62', wood='#69503c', jade='#91b4a0';
const pottery='#9d7352';
const lacquer='#392925';

function plinth(s:MiniStudio,r=.42){
  s.turned('foot ring',lacquer,[0,0,0],[[0,0],[r*.87,0],[r*.89,.018],[r,.035],[r,.064],[r*.97,.079],[0,.079]],'glaze',32,[1,1,.86]);
  s.turned('maki-e edge',gold,[0,0,0],[[r*.985,.045],[r*1.003,.047],[r*1.003,.052],[r*.985,.054]],'metal',32,[1,1,.86]);
}
function teaBowl(s:MiniStudio,x:number,y:number,z:number,r:number){
  s.turned('celadon tea bowl',jade,[x,y,z],[[0,0],[r*.47,0],[r*.5,r*.20],[r*.8,r*.32],[r,r*.88],[r*.94,r*.99],[r*.84,r*.92],[r*.72,r*.50],[0,r*.38]]);
  s.turned('roasted tea surface','#5a3621',[x,y,z],[[0,r*.72],[r*.83,r*.72]],'glaze',20);
  s.band('celadon foot',ivory,[x,y+r*.14,z],r*.46,r*.035,'glaze');
}
function lamp(s:MiniStudio,x:number,y:number,z:number,k:number){
  s.turned('illuminated mulberry paper','#f9d08c',[x,y,z],[[.064,0],[.087,.04],[.082,.165],[.061,.184],[0,.184]],'luminous',8,[k,k,k]);
  for(const h of [.006,.179])s.turned('bamboo lantern hoop',wood,[x,y+h*k,z],[[.059,0],[.069,0],[.07,.013],[.058,.013]],'satin',8,[k,k,k]);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,dx=Math.cos(a)*k,dz=Math.sin(a)*k;
    s.sweep('lantern paper seams',gold,[[x+dx*.064,y,z+dz*.064],[x+dx*.087,y+.04*k,z+dz*.087],[x+dx*.082,y+.164*k,z+dz*.082],[x+dx*.061,y+.18*k,z+dz*.061]],[.003*k,.003*k,.003*k,.003*k],1,'satin',4);
  }
  s.oval('candle flame','#ffe5aa',[x,y+.014*k,z],[.015*k,.038*k,.015*k],'luminous',[0,0,-.17],7);
}
function pointedEar(s:MiniStudio,x:number,y:number,z:number,side:number,color:string){
  const outer=[x-side*.08,y,z,x+side*.104,y-.025,z-.012,x+side*.086,y+.195,z-.046,x+side*.016,y+.026,z-.117];
  s.surface('pointed ceramic ear',color,outer,[0,1,2,0,3,1,1,3,2,2,3,0],'glaze');
  s.surface('matte inner ear','#b27b60',[x-side*.045,y+.007,z+.006,x+side*.075,y,z+.002,x+side*.077,y+.138,z-.028],[0,1,2],'satin');
}
function companion(s:MiniStudio,kind:'tanuki'|'shiba'|'fox'){
  const fox=kind==='fox',tan=kind==='tanuki',fur=fox?'#eadbbd':tan?'#a38668':'#c08852',coat=tan?'#374e54':fox?red:'#657350';
  const h=.72,x=.014;
  s.oval('seated glazed body',fur,[0,.355,0],[.212,.253,.154],'glaze',[.04,0,-.065],14);
  if(!fox){
    s.oval('handwoven haori back',coat,[-.008,.377,-.005],[.225,.224,.165],'satin',[0,0,-.06],14);
    s.oval('cream kimono collar',ivory,[0,.47,.125],[.115,.13,.029],'satin',[0,0,-.11]);
    s.stroke('crossed lapel',coat,[-.117,.515,.15],[.052,.346,.167],.029,'satin');
    s.stroke('braided obi cord',gold,[-.126,.323,.127],[.133,.33,.135],.014);
    s.oval('haori toggle',gold,[.017,.368,.17],[.022,.018,.018],'metal');
    for(const sign of [-1,1])for(let j=0;j<3;j++){
      const x=sign*(.177+j*.012),y=.427+j*.025;
      s.sweep('woven sleeve sprig',gold,[[x-.011,y-.011,.155],[x,y,.16],[x+.008,y+.009,.156]],[.002,.006,.001],.5,'satin',4);
    }
  }
  for(const sign of [-1,1]){
    s.oval('seated hind paw',fur,[sign*.136,.148,.045],[.102,.068,.116],'glaze',[.04,sign*.25,-sign*.09]);
    s.oval('cream toe socks',ivory,[sign*.141,.127,.113],[.072,.047,.071]);
    if(!fox)s.oval('folded kimono sleeve',coat,[sign*.173,.416,.065],[.105,.125,.096],'satin',[-.56,0,sign*.26],12);
    s.oval('front paw',fur,[sign*.141,.402,.15],[.064,.071,.069],'glaze',[.18,0,sign*.19]);
  }
  s.oval('tilted glazed head',fur,[x,h,0],[fox?.19:.23,fox?.158:.202,.172],'glaze',[-.035,-.08,-.11],16);
  for(const side of [-1,1]){
    const ex=x+side*(fox?.136:.147),ey=h+.137-side*.012;
    if(tan){
      s.oval('round pottery ear',fur,[ex,ey,-.015],[.083,.08,.054],'glaze');
      s.oval('inner ear',ink,[ex,ey+.008,.025],[.052,.048,.021],'satin');
      s.oval('charcoal tanuki mask','#50483e',[x+side*.106,h+.009-side*.013,.144],[.102,.07,.032],'glaze',[0,side*.34,-side*.28]);
    }else pointedEar(s,ex,ey-.018,.059,side,fur);
    if(!tan){
      s.oval('ivory cheek',ivory,[x+side*.106,h-.051-side*.011,.125],[.086,.066,.05],'glaze',[0,-side*.12,side*.23]);
      s.oval('painted brow',fox?red:ivory,[x+side*.096,h+.057-side*.013,.152],[.036,.015,.012],'glaze',[0,side*.22,side*.33],8);
    }
    const eyeX=x+side*.099,eyeY=h+.016-side*.014;
    s.oval('obsidian eye',ink,[eyeX,eyeY,.17],[fox?.034:.027,fox?.009:.027,.014],'glaze',[0,side*.28,side*.16],9);
    if(!fox)s.oval('eye glint','#fff1cd',[eyeX-.006,eyeY+.009,.184],[.009,.009,.006],'glaze',[0,0,0],6);
    if(fox)s.stroke('vermilion cheek inlay',red,[x+side*.13,h-.055,.158],[x+side*.165,h-.024,.144],.007,'glaze',5);
  }
  s.oval('porcelain muzzle',ivory,[x,h-.048,.156],[.096,.065,.084],'glaze',[.13,0,-.06],12);
  s.oval('ink-painted nose',ink,[x-.003,h-.024,.227],[.033,.021,.018]);
  s.sweep('mouth line',ink,[[x-.038,h-.070,.222],[x-.014,h-.077,.23],[x,h-.064,.231],[x+.017,h-.074,.226],[x+.036,h-.064,.22]],[.004,.004,.006,.004,.003],1,'glaze',5);
  if(fox){
    s.band('vermillion scarf',red,[0,.555,0],.134,.034,'satin',[Math.PI/2,.08,.08]);
    s.sweep('wind-tossed scarf',red,[[-.08,.55,.075],[-.19,.53,.10],[-.24,.44,.10],[-.28,.41,.07]],[.037,.041,.035,.019],.23,'satin');
    for(const side of [-1,1]){
      const z=side>0?-.14:-.18;
      s.sweep('curled porcelain tail',ivory,[[side*.08,.17,z],[side*.22,.21,z],[side*.325,.32,z],[side*.36,.48,z],[side*.325,.585,z],[side*.33,.65,z]],[.041,.068,.088,.078,.043,.002],.80,'glaze',12);
      s.sweep('gilded tail marking',gold,[[side*.358,.47,z+.047],[side*.353,.511,z+.047],[side*.33,.542,z+.041]],[.026,.016,.002],.53,'metal',7);
    }
  }
}
function tanuki(s:MiniStudio){
  plinth(s);companion(s,'tanuki');
  const x=-.116,y=.298,z=.225,n=12;
  for(let i=0;i<n;i++){
    const a=-1.23+i*2.32/n,b=a+2.32/n;
    const p=(angle:number,r:number,zz:number):Vec=>[x+Math.sin(angle)*r,y+Math.cos(angle)*r,zz];
    const za=z+(i%2)*.011,zb=z+((i+1)%2)*.011;
    const tile=[...p(a,.084,za),...p(a,.259,za),...p(b,.259,zb),...p(b,.084,zb)];
    s.surface('pleated sen-su fan',i%2?'#dbba83':'#f0d7a0',tile,[0,1,2,0,2,3],'satin');
    s.stroke('bamboo fan stick',wood,[x,y,z],p(a,.23,za+.004),.0037,'satin',5);
    s.stroke('gold-foil fan rim',gold,p(a,.259,za),p(b,.259,zb),.005);
    const height=.135+.038*Math.sin(i*.77);
    s.sweep('ink mountain on fan',ink,[p(a,height,za+.008),p(b,height+.024*Math.sin(i+.3),zb+.008)],[.004,.002],.37,'satin',4);
  }
  s.oval('fan pivot',gold,[x,y,z+.003],[.012,.013,.009],'metal',[0,0,0],7);
  for(let i=0;i<7;i++)s.stroke('bound bamboo slip',i%2?wood:'#ba9466',[.09+i*.025,.099,.18],[.14+i*.025,.128,.29],.014,'satin');
  for(const t of [.2,.70])s.stroke('bamboo scroll binding',red,[.084+.05*t,.104+.029*t,.18+.11*t],[.251+.05*t,.104+.029*t,.18+.11*t],.007,'satin');
}
function crane(s:MiniStudio){
  plinth(s,.46);
  for(const sign of [-1,1]){
    const a:Vec=[sign*.091,.094,.01],b:Vec=[sign*.064,.34,-.048],c:Vec=[sign*.062,.487,-.01];
    s.sweep('bent crane leg',ink,[a,b,c],[.012,.021,.025],.91,'metal');
    for(let j=-1;j<2;j++)s.stroke('bronze crane toe',gold,a,[a[0]+j*.048,.085,.125-Math.abs(j)*.02],.008);
  }
  s.oval('porcelain crane breast',ivory,[0,.518,0],[.126,.147,.183],'glaze',[-.34,0,.12],14);
  s.sweep('arching crane neck',ivory,[[.016,.55,.10],[-.005,.635,.145],[-.073,.70,.17],[-.117,.788,.164],[-.072,.875,.155],[-.018,.904,.164]],[.070,.064,.046,.038,.042,.050],.94,'glaze',12);
  s.oval('crane head',ivory,[-.012,.906,.174],[.078,.062,.103],'glaze',[-.06,.41,-.11],12);
  s.oval('cinnabar crown',red,[-.023,.953,.179],[.05,.022,.06],'glaze');
  s.sweep('long pointed bill','#bca574',[[.022,.91,.244],[.059,.9,.286],[.11,.891,.356]],[.025,.018,.001],.71,'glaze',8);
  for(const sign of [-1,1]){
    s.oval('painted crane eye',ink,[-.014+sign*.052,.925,.221],[.013,.013,.012]);
    s.sweep('arched open wing',ivory,[[sign*.076,.536,.003],[sign*.17,.59,-.026],[sign*.255,.678,-.045],[sign*.34,.743,-.051],[sign*.415,.76,-.059]],[.098,.098,.079,.048,.004],.43,'glaze',10);
    const base=new Color(ivory),tip=new Color('#3c4140'),pigment=new Color();
    const feather=(x:number,y:number,z:number,u:number)=>pigment.copy(base).lerp(tip,MathUtils.smoothstep(u,.54,.76));
    for(let i=0;i<7;i++){
      const x=.103+i*.037,y=.549+i*.029;
      s.sweep('ink-tipped flight feather',feather,[[sign*x,y,.012],[sign*(x+.035),y+.001,-.033],[sign*(x+.101+i*.009),y-.084+i*.029,-.093]],[.034,.044,.001],.34,'glaze',8,3);
    }
    s.sweep('trailing tail plume',ivory,[[sign*.06,.503,-.128],[sign*.105,.486,-.205],[sign*.15,.464,-.253]],[.039,.04,.001],.39,'glaze');
  }
  s.stroke('bamboo calligraphy brush',wood,[-.18,.848,.345],[.222,.929,.292],.011,'satin');
  s.sweep('ink-charged horsehair',ink,[[-.18,.848,.345],[-.20,.845,.348],[-.259,.824,.35]],[.012,.021,.001],1,'satin');
  s.turned('celadon plum vase',jade,[.264,.08,.05],[[0,0],[.054,.002],[.075,.043],[.055,.098],[.028,.115],[.028,.146],[.019,.146]],'glaze',14);
  const branch:Vec[]=[[.265,.213,.05],[.269,.30,.07],[.221,.347,.056],[.203,.43,.063]];
  s.sweep('winter plum branch',wood,branch,[.009,.008,.006,.003],.88,'satin',6);
  for(let i=0;i<4;i++){
    const p=branch[1+i%3],x=p[0]+(i%2-.5)*.028;
    for(let j=0;j<5;j++){
      const a=j*Math.PI*.4;
      s.oval('porcelain plum blossom',i%2?red:ivory,[x+.014*Math.cos(a),p[1]+.012*Math.sin(a),p[2]+.004],[.011,.009,.006],'glaze',[0,0,a],6);
    }
    s.oval('plum stamen',gold,[x,p[1],p[2]+.011],[.007,.007,.005],'metal',[0,0,0],6);
  }
}
function fox(s:MiniStudio){
  plinth(s,.47);companion(s,'fox');
  s.sweep('bamboo carrying pole',wood,[[.113,.293,.155],[.165,.44,.168],[.225,.79,.14],[.265,1.006,.114],[.405,1.008,.109]],[.014,.016,.014,.012,.009],1,'satin');
  s.stroke('red hanging cord',red,[.392,1.009,.109],[.392,.928,.109],.006,'satin');
  lamp(s,.392,.73,.109,1.07);
  s.sweep('lantern tassel',red,[[.392,.73,.109],[.388,.694,.113],[.398,.661,.123]],[.009,.016,.004],.67,'satin');
}
function shiba(s:MiniStudio){
  plinth(s,.47);companion(s,'shiba');teaBowl(s,0,.343,.193,.115);
  const x=-.29,z=.097;
  s.turned('arare cast iron kettle',ink,[x,.08,z],[[0,.003],[.087,.003],[.116,.038],[.12,.102],[.092,.147],[.064,.158],[0,.16]],'metal');
  s.turned('iron kettle lid','#55473b',[x,.235,z],[[0,.004],[.075,0],[.059,.014],[.021,.024],[.012,.043],[0,.044]],'metal');
  s.sweep('forged iron bail',ink,[[x-.096,.21,z],[x-.101,.272,z],[x-.072,.326,z],[x-.012,.349,z],[x+.047,.337,z],[x+.085,.291,z],[x+.093,.215,z]],[.010,.011,.012,.014,.012,.011,.010],1,'metal');
  s.sweep('cast kettle spout',ink,[[x-.06,.176,z+.039],[x-.11,.189,z+.058],[x-.152,.227,z+.065]],[.031,.025,.017],1,'metal');
  for(let j=0;j<2;j++)for(let i=0;i<11;i++){
    const a=i*2*Math.PI/11+j*.22;
    s.oval('arare iron boss','#594d41',[x+Math.cos(a)*.116,.14+j*.026,z+Math.sin(a)*.116],[.010,.009,.009],'metal',[0,0,0],6);
  }
}
function pavilion(s:MiniStudio){
  plinth(s,.54);
  s.box('cedar foundation',wood,[0,.118,-.046],[.59,.074,.46],'satin',.018);
  s.box('porcelain snow terrace',ivory,[0,.156,-.044],[.62,.036,.465],'glaze',.014);
  for(const x of [-.23,.23])for(const z of [-.211,.108]){
    s.box('cedar colonnade',wood,[x,.306,z],[.042,.29,.042],'satin');
    s.box('brass post shoe',gold,[x,.187,z],[.049,.038,.049],'metal');
    s.box('stepped dougong capital',wood,[x,.443,z],[.086,.047,.079],'satin');
  }
  s.box('warm washi screen','#ecc78c',[0,.314,-.183],[.45,.236,.018],'luminous');
  for(let i=0;i<7;i++)s.box('cedar mullion',wood,[(i-3)*.07,.319,-.169],[.011,.241,.016]);
  for(let i=0;i<3;i++)s.box('cross lattice',wood,[0,.244+i*.068,-.164],[.45,.01,.019]);
  s.box('bracket collar',wood,[0,.463,-.05],[.616,.047,.438]);
  for(const x of [-.267,-.165,.165,.267]){
    s.box('balcony post',wood,[x,.226,.168],[.019,.125,.019]);
    s.box('newel cap',gold,[x,.291,.168],[.026,.013,.027],'metal');
  }
  for(const sign of [-1,1])for(const y of [.22,.266])
    s.box('balcony cedar rail',wood,[sign*.213,y,.168],[.092,.013,.014]);
  for(let i=0;i<3;i++)s.box('stepped stone path','#a6ac9f',[-.127,.121+i*.009,.205+i*.015],[.119,.034,.077],'satin',.005);
  const sizes:[number,number,number,number][]=[[.395,.295,.469,.063],[.318,.237,.497,.03],[.218,.161,.548,.01],[.119,.082,.635,.001],[.019,.015,.701,0]];
  function roof(snow:boolean){
    const vertices:number[]=[],indices:number[]=[];
    const uplift=snow?.017:0;
    for(let r=0;r<sizes.length;r++){
      const [w,d,h,curl]=sizes[r];
      for(let side=0;side<4;side++)for(let step=0;step<=8;step++){
        const t=step/8,cs=[[-w,-d],[w,-d],[w,d],[-w,d]],a=cs[side],b=cs[(side+1)%4];
        const xx=a[0]+(b[0]-a[0])*t,zz=a[1]+(b[1]-a[1])*t;
        vertices.push(xx,h+curl*Math.pow(Math.abs(2*t-1),2.7)+uplift-.05*uplift*Math.sin(step),zz-.05);
        if(r>0&&step>0){const k=r*36+side*9+step;indices.push(k-37,k-36,k,k-37,k,k-1);}
      }
    }
    s.surface(snow?'snow mantle':'upturned green tile roof',snow?'#e2e5d6':'#415d5c',vertices,indices,'glaze');
  }
  roof(false);roof(true);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const locations=sizes.map(([w,d,h,c]):Vec=>[sx*w,h+c+.022,sz*d-.05]);
    s.sweep('ridge tiles',ink,locations,[.012,.015,.011,.008,.006],.87,'glaze');
  }
  s.turned('roof finial',gold,[0,.71,-.05],[[.024,0],[.028,.015],[.013,.025],[.02,.042],[.004,.077],[0,.081]],'metal',12);
  s.oval('mineral pool','#6ba5a3',[.045,.132,.21],[.25,.03,.143],'glaze',[0,0,0],16);
  for(let i=0;i<12;i++){
    const a=i*2*Math.PI/12;
    s.oval('onsen edge stone',i%2?'#8f9586':'#58676a',[.045+.245*Math.cos(a),.127,.21+.122*Math.sin(a)],[.046,.043,.04],'satin',[0,a,i*.7],8);
  }
  s.turned('snow viewing stone lantern',pottery,[-.332,.087,.089],[[0,0],[.051,0],[.032,.035],[.020,.049],[.019,.135],[.045,.143],[.048,.153],[.029,.165]],'satin',8);
  s.box('stone lantern window','#f2ce7f',[-.332,.276,.089],[.05,.051,.05],'luminous');
  s.turned('stone lantern snow cap',ivory,[-.332,.3,.089],[[.065,0],[.069,.014],[.043,.029],[.022,.036],[.015,.053],[0,.057]],'glaze',7);
}
function koi(s:MiniStudio){
  plinth(s,.48);
  s.turned('patinated wave basin','#677f76',[0,.077,0],[[0,0],[.32,0],[.367,.025],[.312,.041],[0,.044]],'metal',28,[1,1,.64]);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.13;
    s.sweep('cast bronze breaking wave',i%2?'#66867b':'#80978b',[[x-.11,.095,.018],[x-.055,.174,.014],[x+.025,.218+i*.015,0],[x+.067,.204+i*.022,.006],[x+.083,.173+i*.023,.014]],[.065,.057,.045,.022,.003],.75,'metal',10);
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.11,y=.148+i*.009;
    s.sweep('incised foam curl',gold,[[x-.079,.105,.065],[x-.039,y,.072],[x+.006,y+.043,.071],[x+.043,y+.05,.058],[x+.055,y+.028,.052]],[.009,.007,.008,.005,.001],.76,'metal',6);
  }
  const nodes:Vec[]=[[-.269,.301,-.046],[-.207,.302,-.032],[-.117,.336,-.014],[-.018,.42,0],[.073,.527,.01],[.117,.633,.031],[.113,.695,.052],[.105,.724,.072]];
  const cream=new Color('#edd5a8'),enamel=new Color('#ae4c30'),mix=new Color();
  function skin(_x:number,_y:number,_z:number,u:number,v:number){
    const t=v*Math.PI*2;
    const edges=Math.sin(16*u+1.7*Math.sin(t+u*8))+.53*Math.sin(27*u-.66*Math.cos(t*3))+.32*Math.cos(t);
    return mix.copy(cream).lerp(enamel,MathUtils.smoothstep(edges,.24,.72));
  }
  s.sweep('leaping porcelain koi',skin,nodes,[.018,.038,.068,.102,.121,.109,.079,.036],.78,'glaze',26,6);
  s.oval('round gilded cheek',gold,[.153,.642,.113],[.025,.036,.009],'metal',[.14,-.13,-.37],8);
  for(const side of [-1,1]){
    s.sweep('forked gilded tail',gold,[[-.235,.308,-.04],[-.295,.328+side*.029,-.03],[-.353,.333+side*.082,-.018],[-.39,.329+side*.122,-.009]],[.023,.034,.027,.001],.43,'metal',9);
    s.sweep('translucent pectoral fin',gold,[[.061,.492,side*.066],[.005,.46,side*.12],[-.045,.48,side*.16],[-.063,.503,side*.19]],[.021,.038,.021,.001],.38,'metal');
    s.oval('dark koi pupil',ink,[.148,.669,.031+side*.068],[.017,.019,.012],'glaze',[0,0,0],8);
    s.sweep('gold barbel',gold,[[.106,.712,.074+side*.017],[.144,.732,.08+side*.03],[.177,.719,.081+side*.043],[.181,.694,.083+side*.043]],[.006,.005,.004,.001],1,'metal',5);
  }
  s.sweep('dorsal lacquer fin',gold,[[-.168,.33,-.021],[-.115,.414,-.017],[-.015,.485,-.014],[.003,.538,-.01]],[.008,.038,.027,.002],.29,'metal');
  for(let i=0;i<8;i++){
    const t=i/7,x=-.131+.208*t,y=.339+.217*t,z=.047+.043*t;
    for(let j=0;j<2;j++){
      const d=j*.023;
      s.sweep('gilt crescent scale',gold,[[x+d-.008,y-d+.005,z+.001],[x+d-.002,y-d-.003,z+.004],[x+d+.006,y-d-.003,z+.003]],[.001,.003,.001],.7,'metal',4);
    }
  }
  s.band('gilded mouth',gold,[.104,.721,.074],.032,.006,'metal',[.98,0,0],12);
  for(let i=0;i<3;i++){
    const x=[-.262,.299,-.121][i],y=[.53,.303,.796][i],z=[-.065,-.014,-.092][i],k=[.85,.70,.55][i];
    s.sweep('gilded lantern support',gold,[[x*.62,.103,z-.053],[x*.83,y*.53,z-.04],[x,y,z]],[.007,.005,.003],1,'metal',5);
    lamp(s,x,y,z,k);
  }
}

const pieces=[
  ['Folding-Fan Tanuki',tanuki],['Ink-Brush Crane',crane],['Lantern Kitsune',fox],
  ['Tea-Master Shiba',shiba],['Mini Onsen Pavilion',pavilion],['Sky-Lantern Koi',koi]
] as const;
export function createMiniature(index:number){
  const [name,make]=pieces[index],studio=new MiniStudio();
  make(studio);return studio.build(name);
}
