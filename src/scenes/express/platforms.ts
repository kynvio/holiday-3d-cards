import * as T from 'three';
import { Workshop, extrude, lathe, pbr, seededRandom, starShape, type XYZ } from '../../engine/geometry';
import { surfaceMaterial } from '../../engine/procedural-textures';
import { t } from '../../config/i18n';
import type { InteractableHit, Locale, PostcardPayload, SceneBuildContext } from '../../engine/types';
import { enamel } from './atelier';
import { boardingPass, engravedPlate, printedStock, serif } from './letterpress';
import { winterTree } from './fir';

export function buildPlatforms(ctx:SceneBuildContext,whistle:()=>void){
  const group=new T.Group(), hits:InteractableHit[]=[], rear=new T.Group(), front=new T.Group();
  const wood=surfaceMaterial('walnut'), gold=pbr('#bc945b',.31,.69),dark=pbr('#282724',.49,.28),copper=pbr('#aa6543',.35,.54);
  const pine=pbr('#244032',.85),leaf=pbr('#406747',.77),wine=pbr('#742a22',.47),leather=pbr('#704129',.61),ivory=pbr('#e0cba2',.72);
  const bulb=pbr('#ffce88',.33);bulb.emissive.set('#ffcb84');bulb.emissiveIntensity=1.65;
  group.add(rear,front);rear.position.z=6.1;rear.rotation.y=Math.PI;
  const on=(id:string,labelKey:string,object:T.Object3D,run:()=>void)=>hits.push({id,labelKey,object,onInteract:run});
  const s=new Workshop(),rx=-.98,rz=-4.61,oy=.93;
  // The inspector's desk leans toward the aisle. Its front has fluted stiles and a marquetry rosette.
  s.box('lectern plinth',wood,[rx,.055,rz],[.91,.11,.64],[0,0,0],.024);
  s.box('cabinet',wood,[rx,.49,rz],[.79,.88,.53],[0,0,0],.035);
  s.box('raised field',gold,[rx,.46,rz+.275],[.57,.60,.018]);
  s.box('walnut inset field',wood,[rx,.46,rz+.29],[.549,.58,.017]);
  for(const side of [-1,1]){
    for(let j=0;j<4;j++)s.rod('carved stile',j===2?gold:wood,[rx+side*(.305+j*.015),.13,rz+.272],[rx+side*(.305+j*.015),.81,rz+.272],.009,6);
  }
  s.ring('cabinet compass rose',gold,[rx,.5,rz+.306],.102,.006,[0,0,0],32);
  s.part('marquetry sun',extrude(starShape(.092,8,.31),.005,0),gold,[rx,.5,rz+.309]);
  s.box('sloping lectern',wood,[rx,oy,rz],[.94,.085,.62],[.42,0,0],.028);
  s.box('ledging',gold,[rx,oy-.076,rz+.272],[.9,.022,.035],[.42,0,0]);
  const ticket=boardingPass(ctx.postcard,ctx.locale);
  const card=new T.Mesh(new T.PlaneGeometry(.70,.344),ticket.material);
  card.rotation.x=-Math.PI/2+.42;card.position.set(rx,oy+.051,rz+.018);front.add(card);
  on('boarding-pass','hud.postcard',card,ctx.openPostcard);
  // A station clock with a raised bezel, glass face, and blued-steel hands.
  const dial=printedStock(320,320,g=>{
    g.translate(160,160);g.fillStyle='#e7d4ab';g.beginPath();g.arc(0,0,159,0,Math.PI*2);g.fill();
    for(let j=0;j<60;j++){g.save();g.rotate(j*Math.PI/30);g.fillStyle='#513921';g.fillRect(-1,-145,j%5?1.5:4,j%5?6:12);g.restore();}
    g.fillStyle='#442c1d';g.textAlign='center';g.textBaseline='middle';g.font='30px '+serif;
    for(let j=1;j<=12;j++){const a=j*Math.PI/6;g.fillText(String(j),Math.sin(a)*115,-Math.cos(a)*115);}
    g.font='13px '+serif;g.fillText('K Y N V I O',0,38);
  });
  const clockX=1.09,clockZ=-5.39,clockY=1.51;
  s.part('clock pillar',lathe([[.20,0],[.21,.055],[.12,.09],[.062,.17],[.059,1.1],[.10,1.18],[.085,1.34]],18),gold,[clockX,.01,clockZ]);
  s.drum('clock casing',copper,[clockX,clockY,clockZ],.264,.25,.12,[Math.PI/2,0,0],36);
  s.ring('rolled clock rim',gold,[clockX,clockY,clockZ+.08],.23,.018);
  const clock=new T.Mesh(new T.CircleGeometry(.23,40),new T.MeshStandardMaterial({map:dial.texture,roughness:.65}));
  clock.position.set(clockX,clockY,clockZ+.078);front.add(clock);
  for(const [a,l] of [[.79,.13],[-1.02,.17]])s.rod('clock hand',dark,[clockX,clockY,clockZ+.086],[clockX+l*Math.sin(a),clockY+l*Math.cos(a),clockZ+.086],.005,5);
  s.oval('clock arbor',gold,[clockX,clockY,clockZ+.092],[.014,.014,.008],[0,0,0],7);
  // The trunk lid pivots about the back hinge. The souvenirs stay in a recessed tray.
  const caseRoot=new T.Group();caseRoot.position.set(.99,0,-4.34);caseRoot.rotation.y=-.24;front.add(caseRoot);
  const shell=new Workshop(),lidKit=new Workshop();shell.box('trunk bottom',leather,[0,.055,0],[.73,.11,.50],[0,0,0],.027);
  for(const side of [-1,1]){
    shell.box('leather rim',leather,[0,.215,side*.241],[.728,.34,.034],[0,0,0],.014);
    shell.box('rounded trunk end',leather,[side*.348,.215,0],[.038,.34,.47],[0,0,0],.013);
    shell.box('front brass lock plate',gold,[side*.226,.335,.263],[.078,.07,.017],[0,0,0],.008);
    lidKit.box('brass strap',gold,[side*.228,.118,.248],[.042,.012,.49]);
  }
  shell.box('velvet jewellery tray',wine,[0,.15,0],[.665,.018,.428]);
  shell.box('instant print',ivory,[-.174,.170,.01],[.19,.012,.21],[0,.27,0]);
  shell.box('silver gelatin landscape',pine,[-.174,.180,.0],[.147,.006,.138],[0,.27,0]);
  shell.drum('snow globe stand',gold,[.13,.19,-.03],.065,.076,.07);
  const dome=new T.Mesh(new T.SphereGeometry(.075,12,8),new T.MeshPhysicalMaterial({color:'#bfd9d8',metalness:.12,roughness:.15,transparent:true,opacity:.36,depthWrite:false}));
  dome.position.set(.13,.274,-.03);caseRoot.add(dome);
  shell.drum('globe fir',pine,[.13,.259,-.03],0,.045,.091,[0,0,0],8);
  shell.box('gilded courtesy card',gold,[.02,.181,.089],[.144,.009,.071],[0,-.17,0]);
  lidKit.box('cambered lid',leather,[0,.053,.246],[.744,.112,.505],[0,0,0],.045);
  for(const side of [-1,1])lidKit.box('wrapped rolled end',copper,[side*.34,.05,.247],[.052,.109,.501],[0,0,0],.023);
  const trunk=enamel(shell,'portmanteau tray'), lid=enamel(lidKit,'hinged portmanteau lid');
  lid.position.set(0,.381,-.245);caseRoot.add(trunk,lid);
  const clasps=new Workshop();for(const x of [-.226,.226])clasps.box('hinged brass catch',gold,[x,-.01,0],[.038,.075,.019],[0,0,0],.006);
  const catchLever=enamel(clasps,'brass catches');catchLever.position.set(0,.39,.264);caseRoot.add(catchLever);
  let opened=false,caseMotion=0;
  on('portmanteau','hit.suitcase',caseRoot,()=>{opened=!opened;ctx.audio.play('drawer');if(opened)ctx.notify('egg.drawerCard');});
  const tree=winterTree();front.add(tree.group);
  let shake=8,fall=8;
  const bellKit=new Workshop();
  bellKit.part('loose brass sleigh bell',lathe([[.056,0],[.056,.009],[.045,.025],[.039,.062],[.023,.080],[.012,.09]],14),gold,[0,0,0]);
  bellKit.ring('suspension loop',gold,[0,.104,0],.018,.005,[0,0,0],12);
  const bell=enamel(bellKit,'fallen sleigh bell');front.add(bell);bell.visible=false;
  on('norway-spruce','hit.tree',tree.branches,()=>{shake=0;fall=0;bell.visible=true;ctx.audio.play('bell');});
  on('gilded-star','hit.star',tree.star,ctx.toggleGravity);
  // Rear vestibule, seen facing +Z. Local +Z faces the passengers.
  const wall=new Workshop(),door=new Workshop();
  door.box('solid vestibule leaf',wood,[0,1.16,.04],[1.17,2.30,.12],[0,0,0],.042);
  for(const side of [-1,1]){
    wall.box('fluted jamb',wood,[side*.679,1.17,.068],[.15,2.35,.17],[0,0,0],.028);
    wall.box('jamb fillet',gold,[side*.618,1.18,.167],[.019,2.29,.019]);
    door.box('recessed bottom veneer',gold,[side*.254,.49,.107],[.427,.61,.019],[0,0,0],.024);
    door.box('bevelled lower panel',wood,[side*.254,.49,.123],[.404,.582,.018],[0,0,0],.02);
  }
  wall.box('overdoor transom',wood,[0,2.39,.087],[1.49,.17,.16],[0,0,0],.03);
  door.box('glazing bead',gold,[0,1.63,.121],[.91,1.0,.026],[0,0,0],.10);
  const pane=printedStock(256,320,g=>{
    const fade=g.createLinearGradient(0,0,220,320);fade.addColorStop(0,'#647b84');fade.addColorStop(.34,'#29434c');fade.addColorStop(.76,'#142e39');fade.addColorStop(1,'#455e65');g.fillStyle=fade;g.fillRect(0,0,256,320);
    const r=seededRandom(721);for(let i=0;i<2400;i++){g.fillStyle='#bfdee71d';g.fillRect(r()*256,r()*320,1,.5+r()*3);}
    g.strokeStyle='#cbb789';g.lineWidth=1.5;
    for(let j=0;j<3;j++){g.strokeRect(9+j*4,9+j*4,238-j*8,302-j*8);}
    g.beginPath();g.moveTo(128,18);g.bezierCurveTo(156,104,211,103,237,160);g.bezierCurveTo(186,204,150,231,128,302);g.bezierCurveTo(96,228,57,201,19,160);g.bezierCurveTo(53,110,106,93,128,18);g.stroke();
  });
  const glass=new T.Mesh(new T.PlaneGeometry(.858,.94),new T.MeshPhysicalMaterial({map:pane.texture,roughness:.17,metalness:.17,clearcoat:1}));
  glass.position.set(0,1.63,.141);rear.add(glass);
  const rng=seededRandom(836);
  for(let i=0;i<60;i++){
    const a=i*Math.PI*2/60,r=.273+.023*rng(),x=r*Math.cos(a),y=1.71+r*Math.sin(a);
    door.oval('spruce sprig',i%4?pine:leaf,[x,y,.179+rng()*.019],[.034,.081,.031],[.3,0,a-.71],6);
    if(i%3===0)door.oval('holly berry',wine,[x,y,.219],[.024,.022,.020],[0,0,0],7);
  }
  for(const side of [-1,1])door.oval('velvet bow',wine,[side*.052,1.993,.21],[.072,.033,.026],[0,0,side*.41],8);
  const latchKit=new Workshop();
  latchKit.box('bolt',gold,[0,0,0],[.29,.033,.041],[0,0,0],.012);
  latchKit.rod('lever',gold,[.022,0,0],[.022,-.09,.048],.013);
  const latch=enamel(latchKit,'mechanical latch');latch.position.set(.328,.93,.173);rear.add(latch);
  let latchTime=8,whistleTime=8;
  const lockedPlate=engravedPlate(832,128,'#e0c088','#39342a',()=>ctx.locale==='en'?'CAR 2027 · LOCKED':'CAR 2027 · 已锁');
  function plaque(map:T.Texture,w:number,h:number,pos:XYZ){
    const plate=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.48,metalness:.21}));plate.position.set(...pos);rear.add(plate);return plate;
  }
  const plate=plaque(lockedPlate.texture,.882,.136,[0,1.099,.159]);
  const lock=()=>{latchTime=0;ctx.audio.play('tick');ctx.notify('nav.toLighthouse',{label:t(ctx.locale,'nav.go'),onClick:()=>ctx.navigateScene('lighthouse')});};
  const doorLeaf=enamel(door,'car 2027');rear.add(doorLeaf);
  for(const [id,obj] of [['door',doorLeaf],['door-glass',glass],['door-bolt',latch],['door-plate',plate]] as const)on(id,'hit.door',obj,lock);
  // Mechanical gramophone, including its curled horn and scalloped bell.
  const gramKit=new Workshop();
  gramKit.box('soundbox cabinet',wood,[0,.081,0],[.45,.154,.345],[0,0,0],.025);
  gramKit.drum('shellac record',dark,[-.025,.17,.025],.143,.143,.01);
  gramKit.drum('record label',wine,[-.025,.178,.025],.037,.037,.006);
  gramKit.rod('tone arm',gold,[.143,.231,.055],[.021,.197,.105],.009);
  const path=new T.CatmullRomCurve3([new T.Vector3(.14,.15,-.13),new T.Vector3(.17,.34,-.17),new T.Vector3(.08,.42,-.13),new T.Vector3(.006,.5,-.08),new T.Vector3(-.078,.62,.007)]);
  const hornPos:number[]=[],hornUV:number[]=[],indices:number[]=[];
  for(let i=0;i<=14;i++){
    const u=i/14,p=path.getPoint(u),tan=path.getTangent(u),normal=tan.clone().cross(new T.Vector3(0,0,1)).normalize(),bin=tan.clone().cross(normal);
    for(let j=0;j<=40;j++){
      const a=j*Math.PI/20,r=(.022+.18*u**3)*(.969+.031*Math.cos(a*10)*u);
      const v=p.clone().addScaledVector(normal,r*Math.cos(a)).addScaledVector(bin,r*Math.sin(a));hornPos.push(v.x,v.y,v.z);hornUV.push(j/40,u);
      if(i&&j){const k=i*41+j;indices.push(k-42,k-1,k,k-42,k,k-41);}
      if(i===14 && j%4===0)gramKit.rod('hammered horn seam',gold,[p.x,p.y-.10,p.z-.06],[v.x,v.y,v.z],.003,4);
    }
  }
  const horn=new T.BufferGeometry();horn.setAttribute('position',new T.Float32BufferAttribute(hornPos,3));horn.setAttribute('uv',new T.Float32BufferAttribute(hornUV,2));horn.setIndex(indices);horn.computeVertexNormals();
  const hornBrass=gold.clone();hornBrass.side=T.DoubleSide;gramKit.part('flower horn',horn,hornBrass,[0,0,0]);
  const gram=gramKit.build('cabinet gramophone');gram.position.set(.985,.92,.416);gram.rotation.y=-.54;rear.add(gram);
  on('gramophone','hit.vinyl',gram,()=>ctx.audio.toggleCarols(['jingle','wish','silent']));
  for(const x of [-1.03,1.03]){
    wall.box('equipment shelf',wood,[x,.87,.336],[.72,.091,.65],[0,0,0],.023);
    for(const side of [-1,1])wall.rod('shelf bracket',gold,[x+side*.24,.605,.09],[x+side*.24,.838,.546],.018,7);
  }
  const x=-1.05,z=.379;
  wall.part('guard lantern shoe',lathe([[.124,0],[.133,.021],[.116,.077],[.092,.091]],18),copper,[x,.92,z]);
  wall.oval('opal chimney',bulb,[x,1.136,z],[.087,.143,.088]);
  for(const side of [-1,1]){
    wall.rod('lantern hoop',copper,[x+side*.116,1.006,z],[x+side*.122,1.295,z],.013,6);
    wall.rod('cross-wire',gold,[x+side*.081,1.023,z+.051],[x-side*.081,1.244,z+.057],.005,5);
  }
  wall.drum('spun vent cap',copper,[x,1.296,z],.065,.126,.086);
  wall.ring('lantern handle',copper,[x,1.395,z],.086,.008);
  const route=engravedPlate(768,160,'#f0d4a1','#2e4039',()=>t(ctx.locale,'express.title')+'   ·   KYN-1225');
  plaque(route.texture,.793,.165,[-1.124,1.87,.146]);
  const pullKit=new Workshop();pullKit.rod('braided pull cord',ivory,[0,.4,0],[0,0,0],.009,6);
  pullKit.ring('whistle pull',gold,[0,-.06,0],.064,.013,[0,0,0],18);
  const pull=enamel(pullKit,'whistle cord');pull.position.set(.68,2.23,.6);rear.add(pull);
  let whistlePulls=0;
  on('steam-whistle','hit.whistle',pull,()=>{
    whistleTime=0;ctx.audio.play('whistle');whistle();
    if(++whistlePulls===2)ctx.unlockStamp('stamp.express');
  });
  rear.add(enamel(wall,'rear vestibule joinery'));front.add(enamel(s,'inspection desk and clock'));
  function update(dt:number){
    shake+=dt;fall+=dt;latchTime+=dt;whistleTime+=dt;
    tree.branches.rotation.z=.062*Math.exp(-shake*3.1)*Math.sin(shake*17);
    if(bell.visible){const tt=Math.min(2.4,fall);bell.position.set(-.22+tt*.22,.007+Math.abs(Math.cos(tt*5.4))*Math.max(0,1-tt/2.4)**2*.77,-5.1+tt*.19);bell.rotation.z=tt*4.2;}
    caseMotion=T.MathUtils.damp(caseMotion,opened?1:0,6,dt);lid.rotation.x=-caseMotion*1.86;catchLever.rotation.x=caseMotion*.83;
    latch.position.x=.328+.048*Math.exp(-latchTime*4.6)*Math.sin(latchTime*25);
    pull.position.y=2.23-.132*Math.exp(-whistleTime*3.7)*Math.sin(whistleTime*12);
  }
  return {group,hits,update,redraw(payload:PostcardPayload,locale:Locale,season:boolean){ticket.update(payload,locale,season);route.redraw();lockedPlate.redraw();},
    dispose(){for(const m of [gold,dark,copper,pine,leaf,wine,leather,ivory,bulb])m.dispose();}};
}
