import * as T from 'three';
import { Workshop, extrude, lathe, pbr, seededRandom, type XYZ } from '../../engine/geometry';
import { createStationery, surfaceMaterial } from '../../engine/procedural-textures';
import type { CollisionBox, InteractableHit, Locale, PostcardPayload, SceneBuildContext } from '../../engine/types';

function tapestry(){
  const canvas=document.createElement('canvas');canvas.width=320;canvas.height=480;
  const g=canvas.getContext('2d')!;
  g.fillStyle='#333d32';g.fillRect(0,0,320,480);
  g.strokeStyle='#bf9d65';g.lineWidth=4;g.strokeRect(15,17,290,443);g.strokeRect(30,32,260,412);
  function flake(x:number,y:number,r:number) {
    g.save();g.translate(x,y);g.strokeStyle='#d4b983';g.lineWidth=Math.max(1,r*.048);g.lineCap='square';
    for(let arm=0;arm<8;arm++){
      g.rotate(Math.PI/4);g.beginPath();g.moveTo(0,0);g.lineTo(0,-r);
      for(let k=1;k<=3;k++){
        const p=-r*(.16+k*.18),s=r*(.26-k*.035);
        g.moveTo(-s,p-s);g.lineTo(0,p);g.lineTo(s,p-s);
      }
      g.stroke();
    }
    g.restore();
  }
  flake(160,234,107);
  for(const y of [74,394])for(let j=0;j<5;j++)flake(61+j*49,y,j%2?13:19);
  const random=seededRandom(22);
  for(let i=0;i<30000;i++){
    const x=random()*320,y=random()*480;
    g.fillStyle=i%2?'rgba(220,195,151,.13)':'rgba(20,16,11,.25)';g.fillRect(x,y,1+random(),2+random()*2);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map:tex,roughness:.97,bumpMap:tex,bumpScale:.002,side:T.DoubleSide});
}

function feather(){
  const s=new T.Shape();s.moveTo(0,0);s.bezierCurveTo(-.055,.14,-.044,.23,.065,.31);
  s.bezierCurveTo(.080,.245,.048,.15,.017,.103);s.lineTo(.035,.110);s.quadraticCurveTo(.021,.074,0,0);
  return extrude(s,.002,0);
}
function pleatedShade(){
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  for(let i=0;i<=72;i++){
    const a=Math.PI*2*i/72;
    for(let l=0;l<2;l++){
      const r=(l?.136:.26)*(i%2?.922:1);
      pos.push(r*Math.cos(a),l*.282,r*Math.sin(a));uv.push(i/72,l);
    }
    const k=i*2;if(i<72)idx.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
  const flat=geo.toNonIndexed();geo.dispose();flat.computeVertexNormals();return flat;
}
const tableX=2.91,tableZ=.07,deckY=.904;
export function buildWritingDesk(ctx:SceneBuildContext) {
  const group=new T.Group(),structure=new Workshop();
  group.position.set(tableX,0,tableZ);group.rotation.y=-Math.PI/2;
  const walnut=surfaceMaterial('walnut'), brass=pbr('#bd8e55',.34,.68), ink=pbr('#262d29',.34,.28);
  walnut.roughness=.55;walnut.bumpScale=.005;
  const paper=pbr('#dccba7',.87), green=pbr('#364e40',.79), oxblood=pbr('#873f2c',.66);
  const shade=new T.MeshStandardMaterial({color:'#d6a66c',emissive:'#ef9f47',emissiveIntensity:.88,roughness:.75,side:T.DoubleSide});
  const surface=(name:string,mat:T.Material,pos:XYZ,dim:XYZ,bevel=.009)=>structure.box(name,mat,pos,dim,[0,0,0],bevel);
  surface('ogee writing top',walnut,[0,.862,0],[1.98,.066,.81],.021);
  surface('lipped brass inset',brass,[0,.889,0],[1.953,.009,.785]);
  surface('bookmatched desktop',walnut,[0,.898,0],[1.94,.012,.777],.006);
  const leg:[number,number][]=[[.055,0],[.070,.028],[.070,.065],[.043,.10],[.034,.23],[.055,.36],[.060,.405],[.047,.429],[.045,.55],[.079,.636],[.065,.674],[.091,.70],[.082,.85]];
  for(const x of [-.838,.838])for(const z of [-.29,.29]){
    structure.part('turned baluster',lathe(leg,16),walnut,[x,0,z]);
    for(const h of [.079,.417,.66])structure.drum('turned leg gilding',brass,[x,h,z],h>.5?.069:.055,h>.5?.069:.055,.011,[0,0,0],12);
  }
  surface('carved apron',walnut,[0,.758,.275],[1.72,.16,.083]);
  surface('desk cabinet back',walnut,[.52,.51,-.26],[.68,.64,.06]);
  for(const x of [.17,.86])surface('cabinet stile',walnut,[x,.51,.018],[.061,.65,.56]);
  for(let i=0;i<4;i++)surface('drawer rail',walnut,[.515,.214+i*.19,.27],[.72,.027,.08]);
  for(let i=0;i<16;i++){
    const a=i/15,x=-.81+a*.94;
    structure.rod('incised apron bead',brass,[x,.753+Math.sin(a*Math.PI*4)*.023,.322],[x+.045,.753+Math.sin((a+.049)*Math.PI*4)*.023,.322],.007,5);
  }
  for(let i=0;i<3;i++){
    const x=-.68+i*.009,y=.926+i*.048, rot:XYZ=[0,.11-i*.07,0];
    structure.box('book leaves',paper,[x,y,-.16],[.28,.032,.194],rot);
    for(const sign of [-1,1])structure.box('bound end board',i%2?green:oxblood,[x,y+sign*.019,-.16],[.291,.008,.208],rot);
  }
  const lx=-.56,lz=-.06;
  structure.part('reading light bronze foot',lathe([[.115,0],[.128,.013],[.114,.035],[.091,.04],[.079,.056],[.046,.075],[.027,.135],[.017,.285],[.032,.321],[.038,.35],[.024,.38]],24),brass,[lx,1.065,lz]);
  structure.part('radially pleated silk and brass shade',pleatedShade(),shade,[lx,1.402,lz]);
  for(const [h,r] of [[1.406,.257],[1.683,.134]])structure.ring('rolled lamp rim',brass,[lx,h,lz],r,.007,[Math.PI/2,0,0],48);
  const warm=new T.SpotLight('#ffca8b',2.0,3.3,.92,.79,2);
  warm.position.set(lx,1.43,lz);warm.target.position.set(.05,.7,.25);group.add(warm,warm.target);
  const spill=new T.PointLight('#ffc084',1.75,3.9,2);spill.position.set(lx,1.54,lz);group.add(spill);
  structure.part('octagonal inkwell',lathe([[.044,0],[.048,.016],[.048,.071],[.029,.080],[.029,.10]],8),ink,[.16,deckY,-.22]);
  structure.ring('ink bottle neck',brass,[.16,deckY+.095,-.22],.03,.005,[Math.PI/2,0,0],12);
  structure.part('cut goose quill',feather(),paper,[.16,1.032,-.22],[.08,.11,-.24]);
  structure.rod('quill shaft',brass,[.155,deckY+.085,-.22],[.287,1.31,-.22],.0035,5);
  for(let i=0;i<3;i++)structure.box('unanswered envelope',paper,[.57,.909+i*.004,-.11],[.32,.003,.20],[0,.1+i*.04,0]);
  // A spindle chair faces the writing leaf, clear of the drawer pedestal.
  const chairX=-.56,chairZ=.72,chair=new Workshop();
  const linen=new T.MeshStandardMaterial({color:'#b89c74',roughness:.97});
  chair.oval('stuffed linen saddle',linen,[0,.448,0],[.256,.065,.224],[-.02,0,0],16);
  chair.oval('walnut seat frame',walnut,[0,.408,0],[.259,.043,.225],[0,0,0],14);
  for(const side of [-1,1]){
    for(const back of [-1,1]){
      const x=side*.167,z=back*.144;
      chair.part('splayed spindle leg',lathe([[.023,0],[.029,.016],[.021,.055],[.016,.23],[.032,.27],[.024,.32],[.036,.40]],10),walnut,[x*1.21,0,z*1.21],[-back*.10,0,side*.10]);
    }
    chair.rod('side stretcher',walnut,[side*.18,.186,-.158],[side*.18,.186,.158],.014,8);
    chair.rod('raked back post',walnut,[side*.205,.414,.153],[side*.217,.969,.235],.023,10);
  }
  chair.rod('foot rail',walnut,[-.178,.17,-.158],[.178,.17,-.158],.014,8);
  for(let k=-2;k<=2;k++)chair.part('turned back spindle',lathe([[.011,0],[.014,.066],[.010,.176],[.019,.23],[.012,.294],[.011,.422]],8),
    walnut,[k*.069,.462,.16+.018*(1-Math.abs(k)/2)],[.15,0,k*-.016]);
  const crest=new T.CatmullRomCurve3([new T.Vector3(-.222,.923,.224),new T.Vector3(-.153,.974,.226),
    new T.Vector3(0,.997,.232),new T.Vector3(.153,.974,.226),new T.Vector3(.222,.923,.224)]);
  chair.part('bent crest rail',new T.TubeGeometry(crest,18,.031,8,false),walnut,[0,0,0]);
  const seat=chair.build('writing chair');seat.rotation.y=-.24;seat.position.set(chairX,0,chairZ);group.add(seat);
  // Warp and weft hang vertically from the curved east wall.
  const tapestryMat=tapestry();
  structure.part('woven snow-crystal sampler',new T.PlaneGeometry(.76,1.04),tapestryMat,[-.23,2.12,-1.06]);
  structure.rod('tapestry hanging rod',brass,[-.68,2.665,-1.055],[.22,2.665,-1.055],.018,8);
  for(let j=0;j<29;j++){
    const x=-.6+j*.026;
    structure.rod('cotton fringe',paper,[x,1.605,-1.05],[x+.008,1.53-.025*Math.sin(j*1.7),-1.045],.0055,4);
  }
  group.add(structure.build('cabinetmaker writing desk'));
  const stationery=createStationery('snowglobe',ctx.postcard,ctx.locale);
  const card=new T.Mesh(new T.PlaneGeometry(.65,.35),stationery.material);
  card.position.set(-.087,.911,.13);card.rotation.order='YXZ';card.rotation.set(-Math.PI/2,-.085,0);
  group.add(card);
  const seal=new Workshop();
  seal.oval('vermilion beeswax',oxblood,[.165,.918,.258],[.049,.006,.043],[0,.3,0],12);
  seal.ring('intaglio impression',brass,[.165,.925,.258],.022,.0025,[Math.PI/2,0,0],10);group.add(seal.build('sealed postcard'));
  const interactables:InteractableHit[]=[{id:'writing-card',labelKey:'hud.postcard',object:card,onInteract:()=>ctx.openPostcard()}];
  const drawers=Array.from({length:3},(_,i)=>{
    const s=new Workshop(),y=.702-i*.19;
    s.box('dovetailed drawer front',walnut,[0,0,.29],[.627,.159,.057],[0,0,0],.012);
    s.box('raised figured panel',walnut,[0,0,.324],[.552,.119,.013],[0,0,0],.008);
    for(const x of [-.077,.077])s.drum('ring backplate',brass,[x,.012,.34],.028,.031,.011,[Math.PI/2,0,0],10);
    s.rod('bronze bail',brass,[-.077,.01,.35],[-.05,-.022,.372],.008,7);
    s.rod('bronze bail',brass,[-.05,-.022,.372],[.05,-.022,.372],.008,7);
    s.rod('bronze bail',brass,[.05,-.022,.372],[.077,.01,.35],.008,7);
    s.box('drawer floor',walnut,[0,-.062,.014],[.60,.021,.51]);
    for(const x of [-.293,.293])s.box('drawer sides',walnut,[x,-.006,.016],[.023,.115,.526]);
    s.box('drawer back',walnut,[0,-.006,-.25],[.60,.113,.023]);
    if(i===0){
      for(let j=0;j<3;j++){
        const x=-.15+j*.137,rot:XYZ=[0,.16-j*.16,0];
        s.box('instant photo border',paper,[x,-.040+j*.005,.024],[.133,.005,.158],rot);
        s.box('winter photograph',green,[x,-.035+j*.005,.017],[.116,.003,.115],rot);
        s.oval('snow-covered hill in exposure',paper,[x-.008,-.031+j*.005,.024],[.053,.002,.019],rot,6);
      }
    }else if(i===1){
      const path=new T.CatmullRomCurve3([[-.14,0,.16],[-.14,0,-.088],[-.12,0,-.128],[-.075,0,-.123],[-.064,0,-.082]].map(p=>new T.Vector3(...p)));
      s.part('bent candy cane',new T.TubeGeometry(path,20,.015,7,false),paper,[0,-.027,0]);
      for(let j=0;j<8;j++)s.drum('red candy stripe',oxblood,[-.14,-.027,.135-j*.03],.0153,.0153,.013,[Math.PI/2+.16,0,0],9);
      s.part('walnut seal handle',lathe([[.035,0],[.029,.025],[.016,.055],[.014,.097],[.028,.105]],13),walnut,[.12,-.04,.08],[-Math.PI/2,0,0]);
      s.drum('engraved seal die',brass,[.12,-.026,.10],.036,.034,.032,[Math.PI/2,0,0],12);
    }else{
      s.box('holiday benefit envelope',green,[0,-.037,.04],[.39,.014,.215],[0,-.12,0]);
      s.box('gilt invitation',paper,[-.022,-.026,.008],[.315,.004,.147],[0,-.12,0]);
      s.oval('envelope wax seal',oxblood,[.104,-.018,.038],[.028,.005,.028],[0,0,0],8);
    }
    const body=s.build('pull-out drawer '+(i+1));body.position.set(.515,y,0);group.add(body);
    const drawer={body,open:false,pos:0,velocity:0};
    interactables.push({id:'writing-drawer-'+i,labelKey:'hit.drawer',object:body,onInteract(){
      drawer.open=!drawer.open;ctx.audio.play('drawer');if(i===2&&drawer.open)ctx.notify('egg.drawerCard');
    }});
    return drawer;
  });
  const boxes=drawers.map(()=>[0,0,0,0] as [number,number,number,number]);
  return {group,interactables,redraw(payload:PostcardPayload,locale:Locale,newYear:boolean){stationery.redraw(payload,locale,newYear);},
    update(dt:number){
      drawers.forEach((drawer,i)=>{
        // Exact solution of a critically damped spring holds at variable frame times.
        const target=drawer.open?.418:0, delta=drawer.pos-target,decay=Math.exp(-12*dt);
        const derivative=drawer.velocity+12*delta;
        drawer.pos=target+(delta+derivative*dt)*decay;
        drawer.velocity=(drawer.velocity-12*derivative*dt)*decay;drawer.body.position.z=drawer.pos;
        const b=boxes[i];b[0]=tableX-.42-drawer.pos;b[1]=tableX-.17;b[2]=tableZ+.13;b[3]=tableZ+.91;
      });
    },dispose(){warm.dispose();spill.dispose();},collisionBoxes():readonly CollisionBox[]{return boxes;}};
}
