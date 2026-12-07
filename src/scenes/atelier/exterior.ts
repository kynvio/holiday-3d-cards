import * as T from 'three';
import { Workshop, extrude, lathe, seededRandom, type XYZ } from '../../engine/geometry';
import { exteriorValley, noise, canvas, texture } from './exterior-landscape';
import { brassBob, dialMaterial, exteriorFinishes, snowBough, splitSandstone, type ExteriorFinishes } from './exterior-finishes';
export {buildWindowLandscape} from './exterior-landscape';

const pi=Math.PI, rnd=()=>seededRandom(196118);
function silhouette(points:number[][],depth:number,bevel=0){
  const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return extrude(s,depth,bevel);
}
function leaf(){
  const s=new T.Shape();s.moveTo(0,0);s.bezierCurveTo(-.28,.12,-.46,.57,-.22,.82);s.quadraticCurveTo(-.13,.65,-.05,1);
  s.quadraticCurveTo(.16,.87,.22,.69);s.quadraticCurveTo(.67,.73,.38,.4);s.quadraticCurveTo(.17,.12,0,0);return extrude(s,.07,.009);
}
function scroll(w:Workshop,mat:T.Material,x:number,y:number,z:number,d:number,scale:number,angle=0) {
  const path:number[][]=[];
  for(let i=0;i<=22;i++){
    const f=i/22,a=-pi*.58+f*pi*2.02,r=.58*(1-f)**1.15+.047;
    const u=d*(.33+Math.cos(a)*r),v=.49+Math.sin(a)*r;
    path.push([x+scale*(u*Math.cos(angle)-v*Math.sin(angle)),y+scale*(u*Math.sin(angle)+v*Math.cos(angle)),z]);
  }
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p as XYZ)));
  w.part('Chisel-cut volute',new T.TubeGeometry(curve,18,.047*scale,5,false),mat,[0,0,0]);
}
function lantern(w:Workshop,m:ExteriorFinishes,x:number,y:number,z:number,s:number){
  w.rod('Wrought lantern hanger',m.iron,[x,y+.38*s,z-.16],[x,y+.39*s,z],.024*s);
  w.drum('Chased lantern canopy',m.iron,[x,y+.22*s,z],.04*s,.24*s,.22*s,[0,pi/4,0],4);
  const glazing=new T.CylinderGeometry(.192*s,.144*s,.32*s,4),uv=glazing.getAttribute('uv');
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*4);
  w.part('Hammered amber lantern panes',glazing,m.glow,[x,y,z],[0,pi/4,0]);
  w.drum('Pierced lantern shoe',m.iron,[x,y-.2*s,z],.18*s,.055*s,.115*s,[0,pi/4,0],4);
  for(let k=0;k<4;k++){const a=pi/4+k*pi*.5;
    w.rod('Lantern mullion',m.bronze,[x+Math.sin(a)*.193*s,y+.16*s,z+Math.cos(a)*.193*s],[x+Math.sin(a)*.147*s,y-.16*s,z+Math.cos(a)*.147*s],.014*s,5);}
}
function buildHouse(m:ExteriorFinishes) {
  let w=new Workshop();const random=rnd(),z=.83,eave=2.14,ridge=4.22,span=1.69;
  w.part('Solid gabled walnut clock case',silhouette([[-1.51,.03],[1.51,.03],[1.51,eave],[0,ridge],[-1.51,eave]],1.72),m.dark,[0,0,-.9]);
  for(let i=0;i<29;i++) {
    const x=(i-14)*.105,top=eave+(ridge-eave)*(1-Math.abs(x)/1.51),h=top-.023;
    w.box('Tongue and groove case board',i%6?m.wood:m.dark,[x,h*.5+.025,z+.011*random()],[.099,h,.06]);
  }
  // The stiles along the gable and the cut foliage extend past the silhouette to catch raking light.
  for(const side of [-1,1]) {
    w.box('Case corner pilaster',m.cut,[side*1.45,1.08,z+.096],[.14,2.02,.13]);
    w.rod('Gable cornice',m.cut,[side*1.76,1.98,z+.19],[0,4.31,z+.19],.094,7);
    w.rod('Gable inset fillet',m.bronze,[side*1.46,2.15,z+.214],[0,4.1,z+.214],.021,6);
    for(let i=0;i<8;i++){
      const f=i/8;w.part('Notched bargeboard pendant',silhouette([[-.082,0],[.082,0],[.062,-.14],[0,-.2],[-.054,-.11]],.09),m.cut,[side*(.19+1.48*f),3.96-1.84*f,z+.13]);
    }
    for(const [dx,dy,angle,sz] of [[.02,3.58,.32,.46],[.075,3.47,.65,.41],[.08,3.49,1.04,.33],[.12,3.55,1.32,.26]]){
      w.part('Acanthus fan under the roof finial',leaf(),m.cut,[side*dx,dy,z+.187],[0,0,-side*angle],[.20,sz,.9]);
    }
    for(let i=0;i<5;i++){
      const y=.44+i*.277,xx=1.21*side,sz=(1.1-i*.16);
      for(const d of [-1,1])w.part('Carved spreading fir bough',leaf(),i%2?m.cut:m.wood,[xx,y,z+.13],[0,0,d*.82],[.19*sz,.42*sz,.48]);
      w.part('Spruce crown carving',leaf(),m.cut,[xx,y+.04,z+.16],[0,0,side*.03],[.16*sz,.4*sz,.45]);
    }
    w.box('Tree carving trunk',m.cut,[side*1.215,.7,z+.138],[.047,1.24,.067]);
    for(const [x,y,angle,sz] of [[1.38,1.82,-.49,.57],[.83,2.11,.32,.53],[.66,2.36,.23,.46],[.27,3.58,-.37,.39],[1.28,.05,1.22,.47],[.32,-.25,-.76,.45]]){
      scroll(w,m.cut,x*side,y,z+.17,side,sz,angle*side);
      w.part('Gouged acanthus leaf',leaf(),m.cut,[x*side,y,z+.145],[0,0,side*(angle+.62)],[sz*.36,sz*.68,sz]);
    }
  }
  for(const [y,width,h,depth] of [[-.016,3.28,.13,1.97],[-.115,3.39,.105,2.03],[-.213,3.12,.12,1.87]]){
    w.box('Stepped clock plinth',m.cut,[0,y,-.01],[width,h,depth]);
  }
  for(let i=-3;i<=3;i++)w.part('Sub-base scalloped finial',leaf(),m.wood,[i*.38,-.21,.78],[0,0,pi+i*.13],[.27,.28-.018*Math.abs(i),.9]);
  for(let side=-1;side<=1;side+=2) {
    w.rod('Cast-iron tree bracket',m.iron,[-2.67,.04,side*.56],[1.31,.04,side*.56],.105);
    w.rod('Braced corbel',m.dark,[-2.31,-1.07,side*.5],[-.43,-.13,side*.5],.12);
    for(const y of [-.21,1.41]){
      w.box('Forged fixing strap',m.iron,[-1.86,y,.7],[1.17,.18,.14]);
      for(let j=0;j<3;j++)w.drum('Forged hexagonal bolt head',m.bronze,[-1.5-j*.34,y,.79],.06,.06,.045,[pi/2,0,0],6);
    }
  }
  // Shingles follow both roof slopes. Irregular snow caps adhere to the top edge of each shingle.
  const roofLen=Math.hypot(span,ridge-eave),angle=Math.atan2(ridge-eave,span);
  for(const side of [-1,1]){
    const angleZ=-side*angle;
    w.box('Rough sawn roof soffit',m.dark,[side*span*.515,(ridge+eave)*.5,-.04],[roofLen+.43,.11,2.48],[0,0,angleZ]);
    for(let row=0;row<12;row++){
      const f=(row+.26)/11.1,xx=side*span*f,yy=ridge-(ridge-eave)*f+.11;
      for(let col=0;col<9;col++){
        const zz=-1.19+(col+.28+row%2*.23)*.266,jitter=random()*.021;
        w.box('Split larch roof shingle',row%4===0?m.dark:m.tile,[xx,yy+jitter,zz],[.32,.066,.256],[0,0,angleZ]);
        if(random()>.20 || row===0){
          const breadth=.13+random()*.12;
          w.oval('Wind-packed snow on tile',m.snow,[xx+side*.028,yy+.061+jitter,zz],[.159,.035+random()*.026,breadth*.6],[0,0,angleZ],7);
        }
      }
    }
    for(let i=0;i<15;i++) {
      const zz=-1.21+i*.168,len=.08+random()**1.7*.27;
      w.drum('Tapered eave icicle',m.ice,[side*1.79,1.98-len*.5,zz],.02+random()*.028,.003,len,[0,0,side*.035],6);
    }
  }
  // A masonry chimney rises through the far slope.
  const cx=.92,cz=-.54,stone=splitSandstone();
  const stones=[stone,stone.clone(),stone.clone()];stones[1].color.set('#cbbda3');stones[2].color.set('#919399');
  const mortar=new T.MeshStandardMaterial({color:'#817666',roughness:1});
  w.box('Lime mortar behind chimney stones',mortar,[cx,3.57,cz],[.434,1.18,.435]);
  for(let course=0;course<6;course++){
    const cuts=course%2?[-.24,-.11,.126,.24]:[-.24,.023,.24];
    for(let i=0;i<cuts.length-1;i++){
      const width=cuts[i+1]-cuts[i]-.009,h=.162+random()*.013,d=.449+random()*.026,cr=.015+random()*.015;
      const block=silhouette([[-width/2+cr,-h/2],[width/2-cr,-h/2+.005],[width/2,-h/2+cr],[width/2-.002,h/2-cr],[width/2-cr,h/2],[-width/2+cr*.73,h/2-.006],[-width/2,h/2-cr],[-width/2,-h/2+cr]],d,.007);
      w.part('Split sandstone in a staggered mortar bed',block,stones[(i+course)%3],[cx+(cuts[i]+cuts[i+1])*.5,3.04+course*.181,cz-d*.5],[0,(random()-.5)*.032,(random()-.5)*.036]);
    }
  }
  w.box('Snow on chimney cope',m.snow,[cx,4.1,cz],[.58,.095,.6]);
  w.box('Open chimney throat',m.shadow,[cx,4.15,cz],[.31,.012,.32]);
  // Galerie along the return wall, with mullioned lozenge glazing and a turned balustrade.
  w.box('Balcony gallery floor',m.cut,[1.67,.12,-.06],[.91,.13,2.19]);
  w.box('Cap of gallery rail',m.cut,[2.035,.61,-.06],[.085,.095,2.19]);
  w.box('Snow on gallery rail',m.snow,[2.037,.669,-.08],[.092,.035,2.16]);
  w.box('Balcony front return',m.cut,[1.75,.615,.99],[.65,.091,.09]);
  const baluster:[[number,number],...[number,number][]]=[[.029,0],[.053,.055],[.043,.116],[.022,.19],[.057,.265],[.034,.361],[.049,.412]];
  for(let j=0;j<17;j++)w.part('Turned walnut gallery baluster',lathe(baluster,8),m.wood,[2.029,.153,-1.03+.121*j]);
  for(let j=0;j<5;j++)w.part('Turned front gallery baluster',lathe(baluster,8),m.wood,[1.49+j*.119,.152,.987]);
  for(let i=0;i<3;i++){
    const zz=-.57+i*.55;
    w.box('Amber diamond-paned side window',m.glow,[1.524,1.3,zz],[.042,1.23,.485]);
    for(let j=0;j<3;j++)for(const d of [-1,1]){
      const y=.81+j*.36;
      w.rod('Diamond glazing bar',m.dark,[1.554,y,zz-d*.223],[1.554,y+.32,zz+d*.223],.017,5);
    }
    for(const d of [-1,1])w.box('Side window stile',m.cut,[1.557,1.31,zz+.258*d],[.089,1.34,.055]);
  }
  for(const zz of [-1.08,.948])w.part('Balcony support column',lathe([[.104,0],[.11,.1],[.06,.22],[.083,.39],[.055,.8],[.065,1.12],[.105,1.22],[.08,1.31]],12),m.cut,[2.03,.62,zz]);
  // The projecting oriel folds the side glazing towards the dial. All three panes
  // retain a readable luminous area from both the front porch and a three-quarter orbit.
  const bay=new Workshop(),az=.68;
  bay.box('Projecting walnut oriel backing',m.dark,[0,1.265,-.060],[1.05,1.41,.113]);
  for(let i=-1;i<=1;i++){
    const x=i*.327;bay.box('Bright amber oriel pane',m.glow,[x,1.29,.012],[.28,1.09,.043]);
    for(const dx of [-1,1])for(let j=0;j<3;j++)
      bay.rod('Latticed oriel light',m.bronze,[x-dx*.14,.752+j*.354,.048],[x+dx*.14,1.106+j*.354,.048],.012,5);
    bay.box('Turned mullion',m.cut,[x-.154,1.28,.063],[.037,1.2,.056]);
  }
  for(const y of [.709,1.87])bay.box('Oriel moulding',m.cut,[0,y,.045],[1.14,.091,.117]);
  for(const node of bay.build('Oriel window').children){
    if(!(node instanceof T.Mesh))continue;
    w.part('Carved diamond window bay',node.geometry,node.material,[1.766,0,.52],[0,az,0]);
  }
  for(let row=0;row<4;row++)for(let j=0;j<8;j++){
    const x=1.49+row*.165,yy=2.4-row*.16,zz=-.96+j*.279;
    w.box('Bay roof larch shingle',m.tile,[x,yy,zz],[.255,.069,.274],[0,0,-.75]);
    if(random()>.16)w.oval('Snow banked on bay roof',m.snow,[x,yy+.07,zz],[.118,.053,.16],[0,0,-.75],7);
  }
  for(const side of [-1,1])lantern(w,m,side*.75,2.38,z+.285,1.08);
  const portal=new T.Shape();portal.moveTo(-.371,0);portal.lineTo(-.371,.4);portal.absarc(0,.4,.371,pi,0,true);portal.lineTo(.371,0);portal.closePath();
  w.part('Shadow inside the arched cuckoo hatch',extrude(portal,.05),m.shadow,[0,2.43,z+.051]);
  for(let i=0;i<13;i++){
    const a=i*pi/12;w.box('Keystone around cuckoo hatch',m.cut,[.412*Math.cos(a),2.83+.409*Math.sin(a),z+.132],[.097,.099,.095],[0,0,a]);
  }
  w.box('Cuckoo balcony ledge',m.cut,[0,2.413,z+.239],[1.01,.083,.51]);
  w.rod('Cuckoo balcony brass rail',m.bronze,[-.47,2.569,z+.484],[.47,2.569,z+.484],.024);
  for(let i=0;i<9;i++)w.drum('Cuckoo balcony brass spindle',m.gold,[-.435+i*.109,2.496,z+.484],.019,.023,.123,[0,0,0],7);
  const wideCase=w.build('Gabled case, hand-cut bay and larch roof');wideCase.scale.x=1.187;
  w=new Workshop();
  w.ring('Outer stepped cast brass chapter ring',m.bronze,[0,1.08,.964],1.012,.065,[0,0,0],90);
  w.ring('Gold inner bezel lip',m.gold,[0,1.08,.999],.953,.024,[0,0,0],90);
  w.ring('Crystal moulding',m.bronze,[0,1.08,1.011],.636,.016,[0,0,0],80);
  const romans=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  romans.forEach((label,hour)=>{
    const a=hour*pi/6,cx=.795*Math.sin(a),cy=1.08+.795*Math.cos(a),tilt=-a+(hour>3&&hour<9?pi:0);
    const point=(u:number,v:number):XYZ=>[cx+u*Math.cos(tilt)-v*Math.sin(tilt),cy+u*Math.sin(tilt)+v*Math.cos(tilt),1.009];
    for(let k=0;k<label.length;k++){
      const u=(k-(label.length-1)/2)*.057,ch=label[k],r=.068;
      const stroke=(x:number,y:number,xb:number,yb:number)=>w.rod('Raised Roman numeral',m.shadow,point(u+x,y),point(u+xb,yb),.0095,4);
      if(ch==='I')stroke(0,r,0,-r);
      else {stroke(-.021,r,.021,-r);stroke(.021,r,ch==='X'?-.021:.021,-r);}
      stroke(-.024,r,.025,r);stroke(-.02,-r,.024,-r);
    }
  });
  for(let i=0;i<24;i++){const a=i*pi/12;w.drum('Bezel fixing pin',m.gold,[.998*Math.sin(a),1.08+.998*Math.cos(a),1.024],.018,.018,.014,[pi/2,0,0],6);}
  const casework=new T.Group();casework.name='The carver’s gabled case and gallery';casework.add(wideCase,w.build('Round bezel and hour chapter'));return casework;
}
function oldSpruce(m:ExteriorFinishes){
  const wood=new Workshop(),needles=new Workshop(),random=seededRandom(442899),sprays=snowBough();
  const trunk=new T.CylinderGeometry(.61,1.02,24,41,74,true);
  const pos=trunk.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),a=Math.atan2(x,z);
    const fluting=1+.081*Math.sin(a*13+Math.sin(y*.48))+.047*Math.sin(a*27+y*.13)+.052*noise(x*3+y*.19,z*4);
    pos.setXYZ(i,x*fluting+.094*Math.sin(y*.38),y,z*fluting+.09*Math.cos(y*.31));
  }
  trunk.computeVertexNormals();wood.part('Ancient fluted spruce bole',trunk,m.bark,[-2.23,.1,-.37]);
  // Broken, overlapping bark scales wind around the bole. Individual creases reflect
  // the moon at different angles; sparse lichen catches on the exposed shoulders.
  const positions:number[]=[],colors:number[]=[],barkFaces:number[]=[];
  const barkColors=['#302d28','#4a4234','#5b523f','#74654e','#424636','#5b5945'].map(v=>new T.Color(v));
  for(let i=0;i<3300;i++){
    const a=random()*pi*2,y=-10+random()*21,len=.095+random()**1.5*.47;
    const cx=-2.23+.094*Math.sin(y*.38),cz=-.37+.09*Math.cos(y*.31);
    const mean=.815-.41*y/24,r=mean*(1+.081*Math.sin(a*13+Math.sin(y*.48))+.047*Math.sin(a*27+y*.13)+.052*noise(Math.sin(a)*3+y*.19,Math.cos(a)*4));
    const da=.019+.084*random(),col=barkColors[Math.floor(random()*6)],k=positions.length/3;
    for(const [aa,yy,rr,lit] of [[a,y+len,r-.006,1],[a-da,y+len*.49,r+.024,.81],[a-.45*da,y+len*.22,r+.049,1.24],[a+.65*da,y,r+.014,.71],[a+da,y+len*.52,r+.008,.65]]){
      positions.push(cx+Math.sin(aa)*rr,yy,cz+Math.cos(aa)*rr);colors.push(col.r*lit,col.g*lit,col.b*lit);
    }
    barkFaces.push(k,k+1,k+2,k,k+2,k+4,k+4,k+2,k+3);
  }
  const flakes=new T.BufferGeometry();flakes.setAttribute('position',new T.Float32BufferAttribute(positions,3));flakes.setAttribute('color',new T.Float32BufferAttribute(colors,3));flakes.setIndex(barkFaces);flakes.computeVertexNormals();
  const scales=new T.Mesh(flakes,new T.MeshStandardMaterial({vertexColors:true,roughness:.97,side:T.DoubleSide}));scales.userData.wireframeMode='skip';

  // Separate sprays fork downwards from each irregularly rising primary bough. The
  // winding lines of snow follow the thinner side shoots and leave their needles exposed.
  const blades:number[]=[],bladeColors:number[]=[],snowCaps:number[]=[],snowIndices:number[]=[];
  const spruceColors=['#223b36','#2a423d','#394940','#4a5341','#1d3435'].map(v=>new T.Color(v));
  for(let i=0;i<43;i++){
    const y=-7.9+i*.47,theta=i*2.4+.45*random(),side=(i%5===0&&y>4.2)?1:-1;
    if((i%4===0&&y>1&&y<3.5)|| (side>0&&y>-.98&&y<4.4))continue;
    const zdir=Math.sin(theta),stretch=.86+2.27*random(),rise=.29+(random()-.28)*1.55;
    const start:XYZ=[-2.29+side*.48,y,-.39+zdir*.42];
    const mid:XYZ=[-2.25+side*stretch*.62,y+rise*.59,zdir*(.81+random()*.37)-.4];
    const end:XYZ=[-2.26+side*stretch*1.51,y+rise,zdir*(1.13+random())-.29];
    wood.rod('Buttressed bough collar',m.bark,start,mid,.085+random()*.075,9);
    wood.rod('Tapering spruce bough',m.bark,mid,end,.037+random()*.031,7);
    for(let j=0;j<13;j++){
      const f=Math.min(.96,.17+j*.063),xx=start[0]+(end[0]-start[0])*f,yy=start[1]+(end[1]-start[1])*f,zz=start[2]+(end[2]-start[2])*f;
      const d=j%2?1:-1,l=(.54+random()*.78)*(1-.49*f);
      const tx=xx+side*(.30+random()*.62)*l,ty=yy-l*(.15+random()*.5),tz=zz+d*l*(.3+random()*.65);
      const k=snowCaps.length/3;
      for(let h=0;h<=8;h++){
        const t=h/8,b=Math.sin(t*pi)**.58*(.061+random()*.047);
        const px=xx+(tx-xx)*t,py=yy+(ty-yy)*t+.16*Math.sin(t*pi),pz=zz+(tz-zz)*t;
        snowCaps.push(px,py+.012,pz-b,px,py+.042+b*.32,pz,px,py+.004,pz+b);
        if(h){const n=k+h*3;snowIndices.push(n-3,n-2,n,n,n-2,n+1,n-2,n-1,n+1,n+1,n-1,n+2);}
        for(let ii=0;ii<10;ii++){
          const s=ii%2?1:-1,c=spruceColors[(random()*5)|0],length=.093+random()*.17;
          const x=px+(random()-.5)*.12,z=pz+(random()-.5)*.079,y=py-.007;
          blades.push(x-.019,y,z,x+.019,y-.011,z+.014,x+side*length*(.32+random()*.6),y-length*(.43+random()*.72),z+s*length);
          for(let t=0;t<3;t++)bladeColors.push(c.r,c.g,c.b);
        }
      }
      if(j%3===0)needles.part('Snow-laden fir branchlets',new T.PlaneGeometry(l*1.24,l*.55),sprays,[(xx+tx)/2,(yy+ty)/2-.059,(zz+tz)/2],[.14,side<0?pi:0,(ty-yy)*.4]);
    }
  }
  const leafGeometry=new T.BufferGeometry();leafGeometry.setAttribute('position',new T.Float32BufferAttribute(blades,3));leafGeometry.setAttribute('color',new T.Float32BufferAttribute(bladeColors,3));leafGeometry.computeVertexNormals();
  const needles3D=new T.Mesh(leafGeometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));needles3D.userData.wireframeMode='skip';
  const snowGeometry=new T.BufferGeometry();snowGeometry.setAttribute('position',new T.Float32BufferAttribute(snowCaps,3));snowGeometry.setIndex(snowIndices);snowGeometry.computeVertexNormals();
  const snowyTwigs=new T.Mesh(snowGeometry,m.snow);snowyTwigs.material.side=T.DoubleSide;snowyTwigs.userData.wireframeMode='skip';
  // Two near boughs enter across the top of the lens. The larger main stem stays
  // above the crop, letting just the tips and the thick snow shelves frame the gable.
  const canopy:XYZ[][]=[
    [[7.41,4.74,1.47],[5.21,4.36,.97],[3.93,4.23,1.34]],
    [[-4.88,5.29,.91],[-3.35,4.88,1.52],[-2.86,4.49,1.86]]
  ];
  for(const [start,mid,end] of canopy){
    const side=end[0]>start[0]?1:-1;
    wood.rod('Overhead snow branch',m.bark,start,mid,.094,7);wood.rod('Overhead bough tip',m.bark,mid,end,.048,6);
    for(let j=0;j<13;j++){
      const f=j/13,x=start[0]+(end[0]-start[0])*f,y=start[1]+(end[1]-start[1])*f,z=start[2]+(end[2]-start[2])*f,l=.79+.65*random();
      const tip:XYZ=[x+side*(.38+random()*.39),y-.16-random()*.35,z+(j%2?1:-1)*.35];
      wood.rod('Frosted canopy twig',m.bark,[x,y,z],tip,.021,6);
      wood.oval('Powder clinging to a spray',m.snow,[(x+tip[0])*.5,(y+tip[1])*.5+.06,(z+tip[2])*.5],[l*.38,.086,l*.18],[.08,(j%2?1:-1)*.34,-side*.26],8);
      needles.part('Curtain of snow-laden needles',new T.PlaneGeometry(l*1.24,l*.55),sprays,[(x+tip[0])*.5,(y+tip[1])*.5-.061,(z+tip[2])*.5+.051],[.15,side<0?pi:0,-side*.31]);
    }
  }
  const root=wood.build('Bark and snow of the ancient spruce');root.userData.wireframeMode='sparse';
  // The blueprint retains continuous growth contours and cross sections of the load-bearing
  // bole. Normal rendering already shows the corresponding fluted bark beneath its scales.
  const outline:number[]=[];
  const profile=(a:number,y:number):XYZ=>{
    const r=(.815-.41*y/24)*(1+.081*Math.sin(a*13+Math.sin(y*.48))+.047*Math.sin(a*27+y*.13)+.052*noise(Math.sin(a)*3+y*.19,Math.cos(a)*4));
    return [-2.23+.094*Math.sin(y*.38)+r*Math.sin(a),y,-.37+.09*Math.cos(y*.31)+r*Math.cos(a)];
  };
  for(let i=0;i<13;i++){
    const a=i*pi*2/13;for(let j=0;j<50;j++)outline.push(...profile(a,-9+j*.36),...profile(a,-9+(j+1)*.36));
  }
  for(const y of [-3.5,-1.09,.037,1.4,4.0])for(let j=0;j<36;j++)outline.push(...profile(j*pi/18,y),...profile((j+1)*pi/18,y));
  const outlineGeo=new T.BufferGeometry();outlineGeo.setAttribute('position',new T.Float32BufferAttribute(outline,3));
  const engraving=new T.LineSegments(outlineGeo,new T.LineBasicMaterial({visible:false}));
  engraving.userData.wireframeMode='edges';root.add(engraving);
  const leaves=needles.build('Spruce needle sprays');leaves.userData.wireframeMode='skip';root.add(leaves,scales,needles3D,snowyTwigs);return root;
}
function birdAssembly(m:ExteriorFinishes) {
  const w=new Workshop(),body=new T.Group();
  // Bird faces out from its wooden arch; the turned breast and head overlap at the throat.
  w.oval('Ochre linden cuckoo belly',m.bird,[0,.18,.011],[.136,.148,.236],[-.20,-.27,.02]);
  w.oval('Painted cuckoo upper breast',m.ivory,[-.012,.189,.108],[.116,.126,.142]);
  w.oval('Linden cuckoo head',m.bird,[-.048,.329,.133],[.115,.113,.128],[-.1,-.27,-.05]);
  w.drum('Whittled pointed bill',m.gold,[-.092,.33,.281],.005,.047,.13,[pi/2,-.25,0],7);
  for(const d of [-1,1]){w.oval('Polished jet eye',m.shadow,[-.047+d*.101,.35,.18],[.018,.017,.017],[0,0,0],7);
    w.oval('Scalloped wing coverts',m.wood,[d*.113,.203,-.034],[.042,.093,.178],[-.21,d*.12,-d*.22]);
    for(let i=0;i<4;i++)w.oval('Carved primary wing feathers',i%2?m.cut:m.bird,[d*(.11+i*.007),.177+i*.009,-.12+i*.024],[.017,.018,.115],[-.25,d*.055,0],7);
    w.rod('Brass cuckoo foot',m.gold,[d*.063,.075,.038],[d*.07,.012,.09],.014);
    w.rod('Spread cuckoo claws',m.gold,[d*.068,.015,.091],[d*.09,.009,.153],.009);
  }
  for(let j=-1;j<=1;j++)w.oval('Feathered tail fan',j?m.wood:m.iron,[j*.044,.204,-.249],[.042,.028,.173],[-.51,j*.14,0],9);
  body.add(w.build('Polychrome wooden cuckoo'));
  const shutters:T.Group[]=[];
  for(const side of [-1,1]){
    const s=new Workshop(),width=.345;
    s.part('Carved arched hatch door',silhouette([[0,0],[width,0],[width,.46],[width*.8,.625],[width*.41,.72],[0,.744]],.055,.008),m.wood,[side>0?-width:0,0,0]);
    for(let i=0;i<3;i++)s.box('Carved hatch raised panel',m.cut,[side*(i*.078-.19),.287,.061],[.026,.414,.023]);
    s.drum('Hatch latch rosette',m.bronze,[side*-.22,.319,.073],.026,.033,.025,[pi/2,0,0],8);
    const group=s.build('Side-hinged hatch shutter');group.position.set(side*.426,2.43,.96);group.scale.x=1.14;shutters.push(group);
  }
  return {body,shutters};
}
function weights(m:ExteriorFinishes){
  const w=new Workshop();
  for(const [x,y] of [[-.98,-1.42],[.75,-2.02],[1.42,-1.52]]){
    const z=.56,top=y+.33,n=Math.round((-.18-top)/.075);
    for(let i=0;i<n;i++)w.part('Alternating oval iron chain link',new T.TorusGeometry(.040,.008,4,10),m.gold,[x,-.18-(i+.5)*(-.18-top)/n,z],[0,(i%2)*1.16,0],[.78,1.24,1]);
    w.ring('Hook eye',m.bronze,[x,top-.012,z],.058,.014,[0,0,0],12);
    w.part('Cast pine-cone weight',lathe([[.019,-.455],[.10,-.307],[.164,-.08],[.179,.10],[.144,.218],[.06,.291],[.031,.313]],14),m.iron,[x,y,z]);
    for(let row=0;row<7;row++){
      const f=row/6,radius=.052+Math.sin((f*.89+.045)*pi)*.105;
      for(let j=0;j<8;j++){
        const a=(j+row*.48)*pi/4;
        w.oval('Overlapping pine-cone scale',row%3?m.iron:m.bronze,[x+Math.sin(a)*radius,y-.342+row*.091,z+Math.cos(a)*radius],[.065,.093,.039],[-.24,a,0],6);
      }
    }
  }
  const p=new Workshop();p.box('Polished pendulum suspension',m.gold,[0,-.63,0],[.073,1.23,.043]);
  p.drum('Machined brass bob',m.gold,[0,-1.36,.011],.317,.317,.093,[pi/2,0,0],48);
  p.part('Sunburst-turned dial of the pendulum bob',new T.CircleGeometry(.298,64),brassBob(),[0,-1.36,.064]);
  p.ring('Pendulum engine-turned rim',m.gold,[0,-1.36,.056],.301,.014,[0,0,0],48);
  p.drum('Rating nut at bottom of bob',m.gold,[0,-1.72,.026],.042,.038,.072,[0,0,0],10);
  const pendulum=p.build('Rate-adjustable brass disk pendulum');pendulum.position.set(-.12,-.18,.79);
  return {cones:w.build('Three individually suspended pine weights'),pendulum};
}
function hand(length:number,m:ExteriorFinishes,minute:boolean){
  const w=new Workshop(),wid=minute?.8:1.1;
  const g=silhouette([[0,length],[-.052,length*.72],[-.028,length*.61],[-.023,length*.39],[-.051,length*.27],[-.023,.025],[-.028,-.13],[.028,-.13],[.023,.025],[.051,length*.27],[.023,length*.39],[.028,length*.61],[.052,length*.72]],.024,.003);
  w.part('Pierced spade clock hand',g,m.shadow,[0,0,0],[0,0,0],[wid,1,1]);
  w.ring('Hand openwork',m.bronze,[0,length*.50,.017],.039*wid,.009,[0,0,0],12);
  const o=w.build('Clock escapement hand');o.position.set(0,1.08,minute?1.066:1.035);return o;
}
function smokePlume(){
  const c=canvas(96,96),g=c.getContext('2d')!,d=g.createImageData(96,96);
  for(let y=0;y<96;y++)for(let x=0;x<96;x++){
    const f=Math.hypot((x-48)/45,(y-48)/47),a=Math.max(0,1-f);
    const i=(x+y*96)*4;d.data[i]=181;d.data[i+1]=198;d.data[i+2]=209;d.data[i+3]=255*a*a*(.23+.72*noise(x*.11,y*.13));
  }
  g.putImageData(d,0,0);const map=texture(c);
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.35,side:T.DoubleSide});
  const inst=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,13);inst.userData.wireframeMode='skip';inst.frustumCulled=false;
  return inst;
}
export function buildExterior(horizon:T.Texture){
  const root=new T.Group();root.name='Clockwork chalet in an alpine spruce';root.position.set(0,0,-32);root.rotation.y=pi;
  const m=exteriorFinishes(),house=buildHouse(m),spruce=oldSpruce(m),valley=exteriorValley(horizon);root.add(valley,spruce,house);
  const windowTarget=new T.Mesh(new T.CircleGeometry(.978,96),dialMaterial());windowTarget.position.set(0,1.08,.99);
  windowTarget.name='Amber clock window and Roman chapter ring';root.add(windowTarget);
  const stack=new Workshop();stack.drum('Arbor sleeve',m.bronze,[0,1.08,1.091],.076,.076,.04,[pi/2,0,0],20);
  stack.oval('Bearing cabochon',m.gold,[0,1.08,1.117],[.046,.046,.025],[0,0,0],12);root.add(stack.build('Clock arbor bearing'));
  const hour=hand(.641,m,false),minute=hand(.856,m,true);root.add(hour,minute);
  const {cones,pendulum}=weights(m);root.add(cones,pendulum);
  const {body,shutters}=birdAssembly(m);
  const bird=new T.Group();bird.name='Spring-actuated shutters and cuckoo';bird.add(body,...shutters);root.add(bird);
  const glow=new T.PointLight('#ffd3a0',19,8,2);glow.position.set(-2.2,2.87,3.49);root.add(glow);
  const moonlight=new T.PointLight('#a8cde4',20,12,2);moonlight.position.set(3.9,5.3,-1.35);root.add(moonlight);
  const smoke=smokePlume();root.add(smoke);
  const scratch=new T.Object3D();
  let aperture=.47,phase=.4,handSeconds=0;
  function update(dt:number,elapsed:number,drive:{cuckoo:number,push:number,gravity:boolean}){
    phase+=dt*(drive.gravity?2.55:1.67);
    pendulum.rotation.z=Math.sin(phase)*(.092+.175*Math.min(1,drive.push));
    aperture+=(.58+.42*Math.min(1,drive.cuckoo)-aperture)*(1-Math.exp(-dt*12));
    shutters[0].rotation.y=-aperture*1.71;shutters[1].rotation.y=aperture*1.71;
    body.position.set(0,2.44+.015*Math.sin(elapsed*2.3),.97+.14*aperture);
    body.rotation.x=.034*Math.sin(elapsed*1.6)+.27*drive.cuckoo*Math.sin(elapsed*13);
    body.rotation.y=-.92+.052*Math.sin(elapsed*1.9);
    handSeconds+=dt;hour.rotation.z=pi/3.1-handSeconds*pi/21600;minute.rotation.z=-pi/3.6-handSeconds*pi/1800;
    for(let i=0;i<smoke.count;i++){
      const f=(elapsed*.123+i/smoke.count)%1,a=f*5.13+i*.34,sz=.2+f*.74;
      scratch.position.set(1.092+.39*f+.1*f*Math.sin(a),4.12+f*1.46,-.54+f*.14);scratch.rotation.set(0,0,f*1.7+i);
      scratch.scale.set(sz,sz*.87,1);scratch.updateMatrix();smoke.setMatrixAt(i,scratch.matrix);
    }
    smoke.instanceMatrix.needsUpdate=true;
  }
  update(0,0,{cuckoo:0,push:0,gravity:false});
  // All textures, surfaces and lights are under root and released by the scene's shared geometry-tree disposer.
  function dispose(){smoke.dispose();glow.dispose();moonlight.dispose();}
  return {root,bird,pendulum,windowTarget,update,dispose};
}
