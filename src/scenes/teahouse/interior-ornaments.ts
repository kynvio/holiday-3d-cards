import * as T from 'three';
import { lathe, seededRandom, Workshop, type XYZ } from '../../engine/geometry';
import { type RoomFinishes } from './interior-finishes';
import { board, pottery, stand, andon } from './interior-joinery';

function bough(s:Workshop,m:T.Material,path:XYZ[],radii:number[]){
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
  const n=path.length*3,geo=new T.TubeGeometry(curve,n,1,7,false),p=geo.attributes.position;
  const v=new T.Vector3();
  for(let i=0;i<=n;i++){
    const ctr=curve.getPointAt(i/n),q=(radii.length-1)*i/n,k=Math.floor(q);
    const r=T.MathUtils.lerp(radii[k],radii[Math.min(k+1,radii.length-1)],q-k);
    for(let j=0;j<8;j++){v.fromBufferAttribute(p,i*8+j).sub(ctr).multiplyScalar(r*(.95+.11*Math.sin(j*4.7+i*.31)+.085*Math.cos(j*2.61-i*.19))).add(ctr);p.setXYZ(i*8+j,v.x,v.y,v.z);}
  }
  geo.computeVertexNormals();s.part('wind-shaped bough',geo,m,[0,0,0]);
}
function starGeometry(r:number){
  const verts:number[]=[],uv:number[]=[];
  function tri(a:XYZ,b:XYZ,c:XYZ){verts.push(...a,...b,...c);uv.push(0,0,1,0,.5,1);}
  const ring:XYZ[]=[];
  for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,rr=i%2?r*.42:r;ring.push([rr*Math.cos(a),rr*Math.sin(a),i%2?-.020:0]);}
  for(let i=0;i<10;i++){const j=(i+1)%10;tri([0,0,r*.37],ring[i],ring[j]);tri([0,0,-r*.26],ring[j],ring[i]);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
export function bonsai(m:RoomFinishes){
  const s=new Workshop(),r=seededRandom(1167);
  s.part('unglazed oval pot',lathe([[.45,0],[.54,.04],[.58,.09],[.70,.41],[.72,.43],[.72,.48],[.66,.49],[.60,.43]],32),m.clay,[0,0,0],[0,0,0],[1,1,.7]);
  s.part('pot rim',lathe([[.67,.42],[.73,.44],[.73,.47],[.67,.49]],28),m.lacquer,[0,0,0],[0,0,0],[1,1,.70]);
  s.oval('moss and earth',m.pine,[0,.45,0],[.64,.083,.43],[0,0,0],13);
  const bark=m.blackwood.clone();bark.roughness=1;bark.bumpScale=.028;bark.color.set('#887c62');
  const trunk:XYZ[]=[[-.34,.46,.02],[-.18,.55,.03],[.11,.71,0],[.35,.89,-.04],[.38,1.12,-.02],[.22,1.32,-.03],[-.06,1.48,-.06],[-.16,1.62,-.04],[.02,1.82,.02],[.18,2.06,.04],[.13,2.27,.02],[.23,2.42,0]];
  bough(s,bark,trunk,[.15,.18,.15,.13,.12,.10,.085,.077,.067,.05,.043,.018]);
  for(let i=0;i<7;i++){const a=i*2.4;bough(s,bark,[trunk[1],[-.19+.19*Math.cos(a),.5,.12*Math.sin(a)],[-.23+.48*Math.cos(a),.46,.34*Math.sin(a)]],[.078,.057,.009]);}
  const foliage:number[]=[],colors:number[]=[];
  const col=new T.Color(),normal=new T.Vector3();
  function needle(a:XYZ,b:XYZ,c:XYZ,light:number){
    col.setRGB(.016*light,.035*light,.019*light);
    foliage.push(...a,...b,...c);colors.push(col.r*.68,col.g*.68,col.b*.68,col.r,col.g,col.b,col.r*1.17,col.g*1.17,col.b*1.17);
  }
  function tuft(x:number,y:number,z:number,w:number,d:number,h:number){
    // Short radial needle fans fray the outline around overlapping foliage pads.
    const pads:XYZ[]=[];
    for(let k=0;k<9;k++){
      const a=k*2.3999,rr=Math.sqrt(k/9);
      pads.push([x+Math.cos(a)*rr*w*.77,y+(1-rr)*h*.43+(r()-.5)*h*.34,z+Math.sin(a)*rr*d*.77]);
    }
    for(const [px,py,pz] of pads){
      const dwarf=.05+r()*.06;
      if(r()<.43)s.rod('twig through needles',m.blackwood,[x,y-.038,z],[px,py,pz],.009,5);
      // Faceted dark interior between needle sprays. Tuck each crown into its own twig.
      s.part('needle clump',new T.IcosahedronGeometry(1,0),m.pine,[px,py,pz],[0,r()*6,.12],[w*.42,dwarf*.47,d*.46]);
    }
    for(let i=0;i<99;i++){
      const pad=pads[i%9],rr=Math.sqrt(r()),a=r()*Math.PI*2;
      const px=pad[0]+Math.cos(a)*rr*w*.46,pz=pad[2]+Math.sin(a)*rr*d*.47;
      const py=pad[1]+h*.48*(1-rr*rr)+(r()-.5)*.022,spread=.038+.031*r();
      for(let j=0;j<3;j++){
        const theta=a+(r()-.5)*2.2,ls=.036+.068*r();
        const tip:XYZ=[px+ls*Math.cos(theta),py-.016+r()*.054,pz+ls*Math.sin(theta)];
        normal.set(-Math.sin(theta),0,Math.cos(theta)).multiplyScalar(spread*.23);
        needle([px+normal.x,py,pz+normal.z],[px-normal.x,py,pz-normal.z],tip,.6+r()*2.8);
      }
    }
  }
  const ends:XYZ[]=[[-1.18,1.14,.12],[-.76,1.49,.10],[.91,1.42,.09],[.77,1.79,-.04],[-.91,1.85,-.02],[-.52,2.14,.04],[.67,2.11,.1],[.15,2.51,-.02],[.12,1.56,.48],[.32,1.90,-.36]];
  ends.forEach((end,i)=>{
    const source=trunk[[4,5,4,6,7,8,9,10,6,8][i]];
    const mid:XYZ=[source[0]*.3+end[0]*.7,end[1]-.11,(source[2]+end[2])*.5];
    bough(s,bark,[source,[source[0]*.66+end[0]*.34,source[1]-.035,source[2]],mid,end],[.063,.051,.032,.013]);
    tuft(...end,i===7?.40:.32+r()*.12,.26+r()*.09,.12+r()*.05);
    const tip:XYZ=[mid[0]+(r()-.5)*.24,mid[1]+.12,mid[2]-.18];s.rod('twig',m.blackwood,mid,tip,.019,6);tuft(...tip,.24,.23,.10);
  });
  for(const [x,y,z] of [[-.93,1.08,.23],[.75,1.69,.16],[-.34,2.1,.22]]){
    s.rod('lantern cord',m.brass,[x,y,z],[x,y-.17,z],.008,5);
    s.drum('little paper lamp',m.shade,[x,y-.25,z],.075,.075,.155,[0,0,0],8);
    for(const yy of [y-.167,y-.331])s.drum('lamp cap',m.brass,[x,yy,z],.077,.077,.018,[0,0,0],8);
  }
  const group=s.build('old mountain pine');
  const leafGeom=new T.BufferGeometry();leafGeom.setAttribute('position',new T.Float32BufferAttribute(foliage,3));leafGeom.setAttribute('color',new T.Float32BufferAttribute(colors,3));leafGeom.computeVertexNormals();
  const needles=new T.Mesh(leafGeom,new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide}));needles.userData.wireframeMode='skip';group.add(needles);
  const stars=new Workshop();
  for(const [x,y,z,sz] of [[-.71,1.37,.36,.147],[.6,1.94,.27,.145],[.02,2.27,.33,.119]]){
    stars.rod('paper star tie',m.brass,[x,y+.20,z],[x,y+.105,z],.006,5);
    stars.part('folded five-point star',starGeometry(sz),m.ivory,[x,y,z],[.08,x*.22,.17*x]);
  }
  const origami=stars.build('origami constellations');group.add(origami);
  const bells=new Workshop();
  for(const [x,y,z] of [[-.80,1.09,.11],[.69,1.83,.10],[-.12,2.25,.3]]){
    bells.part('tiny wind bell',lathe([[.043,-.067],[.049,-.06],[.039,-.029],[.033,.008],[.016,.025]],8),m.brass,[x,y,z]);
    bells.rod('hanging thread',m.brass,[x,y+.089,z],[x,y+.024,z],.003,5);
  }
  const chimes=bells.build('three brass bells');group.add(chimes);
  return {group,origami,chimes};
}
export function flowerVase(s:Workshop,m:RoomFinishes,pos:XYZ){
  const [x,y,z]=pos;pottery(s,m.ceramic,pos,.249,.61,'vase');
  for(const yy of [.07,.45,.52])s.ring('glaze trailing',m.clay,[x,y+yy,z],yy===.45?.194:yy===.52?.137:.196,.006,[Math.PI/2,0,0],16);
  const r=seededRandom(392);
  for(let i=0;i<6;i++){
    const angle=i*2.4,w=.26+r()*.30,h=1.10+r()*.63;
    const stem:XYZ[]=[[x,y+.55,z],[x+w*Math.cos(angle)*.35,y+.88,z+w*Math.sin(angle)*.36],[x+w*Math.cos(angle),y+h,z+w*Math.sin(angle)]];
    bough(s,m.blackwood,stem,[.018,.014,.005]);
    for(let j=0;j<4;j++){
      const rate=.22+j*.21,sg=j%2?-1:1,a:XYZ=[T.MathUtils.lerp(stem[1][0],stem[2][0],rate),T.MathUtils.lerp(stem[1][1],stem[2][1],rate),T.MathUtils.lerp(stem[1][2],stem[2][2],rate)];
      const b:XYZ=[a[0]+sg*(.065+r()*.09),a[1]+.05+r()*.12,a[2]+.077*Math.sin(j+i)];
      s.rod('plum twig',m.blackwood,a,b,.007,5);
      for(let k=0;k<5;k++){const t=k*2*Math.PI/5;s.oval('plum petal',i%3===1?m.vermilion:m.ivory,[b[0]+.029*Math.cos(t),b[1]+.026*Math.sin(t),b[2]],[.024,.021,.017],[0,0,t],5);}
      s.oval('golden anthers',m.brass,[b[0],b[1],b[2]+.013],[.014,.014,.009],[0,0,0],5);
    }
  }
}

export function rearGallery(s:Workshop,m:RoomFinishes,structure:Workshop){
  board(structure,m.wood,[0,1.87,4.97],[3.24,3.74,.13]);
  for(const side of [-1,1]){
    board(structure,m.blackwood,[side*1.54,1.89,4.80],[.14,3.78,.17]);
    structure.box('rear shoji washi',m.shoji,[side*.766,2.09,4.882],[1.39,2.37,.03]);
    for(let j=0;j<9;j++)board(structure,m.blackwood,[side*(.08+j*.168),2.08,4.82],[.043,2.47,.062]);
    for(const yy of [.17,.86,1.46,2.60,3.30,3.63])board(structure,m.blackwood,[side*.79,yy,4.80],[1.57,.077,.10]);
  }
  // Shimenawa, pine sprigs and folded paper shide above the exit.
  s.ring('straw hoop',m.clay,[0,2.68,4.72],.396,.065,[0,0,0],34);
  for(let j=0;j<48;j++){
    const a=j*2*Math.PI/48,b=a+.065;
    s.rod('twisted rice straw',m.clay,[.355*Math.cos(a),2.68+.355*Math.sin(a),4.669],[.436*Math.cos(b),2.68+.436*Math.sin(b),4.665],.009,5);
  }
  const rng=seededRandom(220);
  for(const sign of [-1,1]){
    const start:XYZ=[sign*.09,2.33,4.65],tip:XYZ=[sign*.60,2.52,4.59];
    bough(s,m.blackwood,[start,[sign*.29,2.36,4.63],[sign*.47,2.40,4.61],tip],[.014,.012,.009,.004]);
    for(let j=0;j<7;j++){
      const x=sign*(.13+j*.06),y=2.36+j*j*.0033,z=4.63-j*.006;
      const ex=x+sign*(.032+.04*rng()),ey=y+(j%2?1:-1)*(.063+.024*rng());
      s.rod('sacred pine twig',m.blackwood,[x,y,z],[ex,ey,z-.02],.007,5);
      for(let k=0;k<9;k++){
        const phase=rng(),px=x+(ex-x)*phase,py=y+(ey-y)*phase;
        s.rod('paired pine needles',m.pine,[px,py,z-.015],[px+sign*(.024+.044*rng()),py+(rng()-.45)*.103,z-.054*rng()],.004,4);
      }
    }
    bough(s,m.vermilion,[[sign*.014,2.34,4.63],[sign*.052,2.25,4.60],[sign*.082,2.15,4.62],[sign*.143,2.02,4.61]],[.017,.015,.012,.007]);
    for(let j=0;j<4;j++)s.rod('cord tassel',m.vermilion,[sign*.139,2.028,4.60],[sign*.139+(rng()-.5)*.048,1.97-rng()*.03,4.59],.005,5);
    s.box('folded shide upper',m.ivory,[sign*.26,2.27,4.62],[.069,.12,.015],[0,0,.25*sign]);
    s.box('folded shide tip',m.ivory,[sign*.28,2.17,4.61],[.065,.10,.015],[0,0,-.31*sign]);
  }
  // Tea storage, ceramic silhouettes and a folded bamboo fan.
  const x=-3.53,z=4.54;stand(s,m,x,z,2.91,.73,.59);
  for(let j=0;j<3;j++)board(s,m.wood,[x,.80+j*.77,z],[2.82,.083,.65]);
  for(const side of [-1,1])board(s,m.blackwood,[x+side*1.36,1.49,z],[.091,2.15,.65]);
  for(let j=0;j<4;j++){
    pottery(s,j%2?m.clay:m.ceramic,[x-1+j*.54,.844,z-.045],.16+j*.012,.36+j%2*.09,'jar');
    pottery(s,j%2?m.ivory:m.ceramic,[x-.92+j*.5,1.613,z-.10],.177,.180+j%2*.05,'cup');
  }
  pottery(s,m.clay,[x-.59,2.382,z-.02],.23,.27,'jar');
  s.rod('teapot spout',m.clay,[x-.43,2.54,z],[x-.24,2.68,z],.047,9);
  s.ring('teapot handle',m.clay,[x-.81,2.56,z+.014],.13,.029,[0,0,0],16);
  const fanGeo=new T.CircleGeometry(.57,16,.08*Math.PI,.84*Math.PI);
  s.part('open tea fan',fanGeo,m.ivory,[x+.62,2.40,z-.16],[0,Math.PI,0]);
  for(let j=0;j<=10;j++){const a=.09*Math.PI+j*.082*Math.PI;s.rod('fan rib',m.clay,[x+.62,2.40,z-.178],[x+.62+.53*Math.cos(a),2.4+.53*Math.sin(a),z-.178],.009,5);}
  stand(s,m,3.21,4.37,2.72,.94,.74);andon(s,m,4.28,4.29,.74,.83);
}
