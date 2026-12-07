import * as T from 'three';
import { Workshop, lathe, pbr, seededRandom, type XYZ } from '../../engine/geometry';
import { pinecone } from '../../engine/miniature-kit';
import type { InteractableHit, RuntimeState, SceneBuildContext } from '../../engine/types';
import { enamel } from './atelier';
import { printedStock } from './letterpress';

function illustratedPage(edition:number){
  return printedStock(384,256,g=>{
    g.fillStyle='#dfc697';g.fillRect(0,0,384,256);g.strokeStyle='#9a7749';g.strokeRect(9,9,366,238);
    const random=seededRandom(82+edition);
    for(let layer=0;layer<4;layer++){
      g.fillStyle=['#a6a499','#878d83','#637971','#465d51'][layer];g.beginPath();g.moveTo(16,207);
      for(let j=0;j<=45;j++){const x=16+j*7.83,y=90+layer*20-20*Math.sin(j*.24+edition+layer)+random()*16;g.lineTo(x,y);}
      g.lineTo(368,207);g.fill();
    }
    g.strokeStyle='#f3dbac';g.lineWidth=2;g.beginPath();g.moveTo(25,179);g.bezierCurveTo(148,134,155,203,335,142);g.stroke();
    g.strokeStyle='#6f563c';for(let j=0;j<5;j++){g.beginPath();g.moveTo(26+j*63,224);g.lineTo(68+j*63,224);g.stroke();}
  }).texture;
}

function cupVapour(){
  const time={value:0};
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{uTime:time},
    vertexShader:`
      varying vec2 vUv;
      varying float vPhase;
      void main(){
        vUv=uv;
        vec4 center=modelMatrix*vec4(0.,0.,0.,1.);
        vPhase=dot(center.xz,vec2(3.81,1.43));
        // Pin the base to the cocoa even as the cup lifts or the viewer crouches.
        center.y+=position.y;
        vec4 viewPosition=viewMatrix*center;
        viewPosition.x+=position.x;
        gl_Position=projectionMatrix*viewPosition;
      }`,
    fragmentShader:`
      varying vec2 vUv;
      varying float vPhase;
      uniform float uTime;
      float filament(float distanceFromCenter,float width){
        float d=distanceFromCenter/width;
        return exp(-d*d);
      }
      void main(){
        float h=vUv.y;
        float advected=h*9.4-uTime*1.4+vPhase;
        float curl=sin(advected)+.30*sin(advected*1.73+vPhase);
        float drift=(.035+.14*h)*curl;
        float x=vUv.x-.5-drift;
        float width=.032+.086*h;
        float first=filament(x,width);
        float second=filament(x+.09+.06*sin(advected+1.8),width*1.4);
        float envelope=smoothstep(.0,.09,h)*(1.-smoothstep(.31,1.,h));
        float pulse=.81+.19*sin(advected*1.42);
        float alpha=(.23*first+.095*second)*envelope*pulse;
        gl_FragColor=vec4(.86,.80,.67,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(.14,.215).translate(0,.1075,0),material);
  mesh.position.y=.111;mesh.userData.wireframeMode='skip';
  return {mesh,time};
}

export function buildRefreshments(ctx:SceneBuildContext){
  const group=new T.Group(),s=new Workshop(),hits:InteractableHit[]=[];
  const gold=pbr('#c6a06a',.29,.66),cream=pbr('#d8ccb4',.28),cocoa=pbr('#45271b',.22),ginger=pbr('#a46231',.85);
  const red=pbr('#86382b',.72),hide=pbr('#513428',.63),ivory=pbr('#e6ddc4',.82),bronze=pbr('#694531',.77);
  const cups:T.Group[]=[],book=new Workshop(),mobilePage=new T.Group();
  const texture=illustratedPage(0),next=illustratedPage(1);
  const paper=new T.MeshStandardMaterial({map:texture,roughness:.87,side:T.DoubleSide});
  const leaf=new T.Mesh(new T.PlaneGeometry(.120,.163),paper);leaf.rotation.x=-Math.PI/2;leaf.position.x=.06;mobilePage.add(leaf);
  book.box('pebbled leather binding',hide,[0,.008,0],[.257,.017,.181],[0,0,0],.003);
  book.box('gilt-edged pages',ivory,[0,.023,0],[.246,.015,.17]);
  for(const sign of [-1,1])book.box('brass corner',gold,[sign*.115,.021,.081],[.025,.011,.012]);
  const journal=enamel(book,'leather travel journal');
  journal.add(mobilePage);mobilePage.position.y=.032;
  journal.position.set(-1.00,.791,1.77);journal.rotation.y=-.63;group.add(journal);
  let turn=2,edition=0;
  hits.push({id:'journey-journal',object:journal,labelKey:'hit.journal',onInteract(){
    if(turn<1)return;turn=0;edition++;ctx.audio.play('tick');
  }});
  const cupGeometry=new Workshop();
  cupGeometry.part('flared china cup',lathe([[0,0],[.042,0],[.042,.012],[.047,.018],[.078,.097],[.079,.111],[.074,.111],[.072,.102],[.065,.068]],20),cream,[0,0,0]);
  cupGeometry.drum('hot cocoa',cocoa,[0,.099,0],.073,.071,.004);
  cupGeometry.ring('gilded lip',gold,[0,.111,0],.076,.002,[-Math.PI/2,0,0],24);
  cupGeometry.ring('loop handle',cream,[.076,.060,0],.031,.008,[0,0,-.34],14);
  const marshmallows:XYZ[]=[[.028,.108,0],[-.024,.109,.01],[-.009,.11,-.032]];
  for(const p of marshmallows)cupGeometry.box('marshmallow',ivory,p,[.023,.017,.019],[0,p[0]*18,.1],.004);
  const original=enamel(cupGeometry,'cocoa cup');
  const steam=cupVapour(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  original.add(steam.mesh);
  for(const side of [-1,1])for(const z of [-2.55,1.70]){
    const x=side*1.15,cz=z+.154;
    s.part('cocoa saucer',lathe([[.042,0],[.094,0],[.109,.013],[.11,.019],[.103,.02],[.055,.011],[0,.011]],20),cream,[x,.792,cz]);
    s.ring('gilt rim',gold,[x,.810,cz],.102,.002,[Math.PI/2,0,0],20);
    const cup=cups.length?original.clone():original;cup.position.set(x,.805,cz);cup.rotation.y=side*.48;group.add(cup);cups.push(cup);
    if(side<0&&z>0)continue;
    s.drum('gingerbread dish',cream,[side*1.04,.803,z-.125],.097,.081,.022,[0,0,0],20);
    for(let i=0;i<2;i++){
      const px=side*1.04-.033+i*.062,pz=z-.122;
      s.oval('iced biscuit',ginger,[px,.827,pz],[.037,.011,.057],[0,.25,0],9);
      for(let j=0;j<3;j++)s.oval('icing pearl',ivory,[px,.838,pz-.023+j*.018],[.004,.003,.005],[0,0,0],5);
    }
  }
  for(const [i,x,z] of [[0,.64,1.18],[1,-.68,2.65],[2,.73,-3.7]]){
    pinecone(s,[x,.013,z],bronze,.048);
    s.box('discarded coupon',ivory,[x*.74,.014,z+.18],[.108,.003,.054],[0,z,0]);
    const ribbon=new T.CatmullRomCurve3(Array.from({length:10},(_,j)=>new T.Vector3(x+.058*Math.sin(j*.9),.014+.010*(1+Math.sin(j*1.3)),z+.1+j*.018)));
    s.part('curl of silk ribbon',new T.TubeGeometry(ribbon,18,.004,4,false),i%2?red:gold,[0,0,0]);
  }
  group.add(enamel(s,'dining china and aisle ephemera'));
  let lift=0;
  return {group,hits,update(dt:number,time:number,state:RuntimeState){
    if(!reduced&&!state.exterior)steam.time.value=time;
    lift=T.MathUtils.damp(lift,state.gravity?1:0,3.4,dt);
    for(let i=0;i<cups.length;i++){
      const cup=cups[i];cup.position.y=.805+lift*(.16+.032*Math.sin(time*1.3+i));cup.rotation.z=lift*.15*Math.sin(time+i);
      cup.rotation.y=(i<2?-.48:.48)+lift*.45*Math.sin(time*.65+i);
    }
    if(turn<1){
      const prev=turn;turn=Math.min(1,turn+dt*1.45);
      if(turn>=.5&&prev<.5)paper.map=edition%2?next:texture;
      mobilePage.rotation.z=.86*Math.PI*Math.sin(turn*Math.PI);
    }
  },dispose(){next.dispose();texture.dispose();for(const m of [gold,cream,cocoa,ginger,red,hide,ivory,bronze])m.dispose();}};
}
