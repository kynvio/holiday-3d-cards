import * as T from 'three';
import {Workshop,lathe,seededRandom,extrude,starShape,type XYZ} from '../../engine/geometry';
import type {SceneBuildContext} from '../../engine/types';
import {interiorPalette,type InteriorPalette} from './interior-surfaces';
import {buildLantern,lampCenter} from './interior-lamp';
import {buildInstruments} from './instruments';
import {buildQuarters} from './keepers-quarters';
import {cabinReflection} from './deck-reflection';
import {contactShadows} from '../studio';

const R=4.2,TAU=2*Math.PI;
function polar(r:number,a:number,y:number):XYZ{return [r*Math.sin(a),y,-r*Math.cos(a)];}
function surface(a:XYZ,b:XYZ,c:XYZ,d:XYZ,uv:number[]=[0,0,1,0,1,1,0,1]){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return g;
}
function revet(w:Workshop,m:T.Material,a:number,b:number,y0:number,y1:number,y2=y1,y3=y0){
  // Bottom and top rows use the same metre scale around every bay.
  const u0=a*R/2.2,u1=b*R/2.2;
  const region=surface(polar(R,a,y0),polar(R,b,y3),polar(R,b,y2),polar(R,a,y1),
    [u0,y0/1.42,u1,y3/1.42,u1,y2/1.42,u0,y1/1.42]);
  w.part('limewashed warm stone masonry',region,m,[0,0,0]);
}
function trimmings(w:Workshop,m:InteriorPalette,a:number,b:number,open:boolean){
  for(const [y,r] of open?[[.69,.043],[.765,.023],[1.49,.022],[3.66,.035],[4.40,.032]]:[[.21,.035],[4.40,.044],[5.85,.058]]){
    w.rod('rolled moulding course',open?m.brass:m.trim,polar(R-.07,a,y),polar(R-.07,b,y),r,8);
  }
  w.rod('cast mullion',m.iron,polar(R-.06,a,.002),polar(R-.06,a,5.91),open?.045:.059);
  w.rod('bronze astragal',m.brass,polar(R-.117,a,.70),polar(R-.117,a,5.91),.018);
  for(const y of [.72,1.49,3.66,4.4,5.78])w.drum('mullion ferrule',m.trim,polar(R-.059,a,y),.081,.078,.082,[0,0,0],10);
}
function architecture(m:InteriorPalette){
  const w=new Workshop(),v=new Workshop(),n=18,roofSpring=5.86;
  const glassMat=new T.MeshBasicMaterial({color:'#76a7ab',transparent:true,opacity:.026,depthWrite:false,side:T.DoubleSide});
  const base=-Math.PI/3.1;
  for(let j=0;j<n;j++){
    const a=base+j*TAU/n,b=a+TAU/n,mid=(a+b)/2,open=j<7;
    if(!open)revet(w,m.stone,a,b,0,roofSpring);
    else{
      revet(w,m.stone,a,b,0,.70);
      // Individually laid wedge stones follow the aperture rather than covering the head with a rectangle.
      const spring=4.05,rise=.94;
      for(let k=0;k<10;k++){
        const f=k/10,g=(k+1)/10,aa=a+(b-a)*f,bb=a+(b-a)*g;
        const ya=spring+rise*Math.sin(Math.PI*f),yb=spring+rise*Math.sin(Math.PI*g);
        revet(w,m.stone,aa,bb,ya,roofSpring,roofSpring,yb);
        const ri=R-.044,yo=.117;
        w.part('beveled radial brick voussoir',surface(polar(ri,aa+.003,ya+.019),polar(ri,bb-.003,yb+.019),polar(ri,bb-.003,yb+yo),polar(ri,aa+.003,ya+yo)),m.trim,[0,0,0]);
        w.rod('copper arch bead',m.brass,polar(ri-.02,aa,ya),polar(ri-.02,bb,yb),.024);
      }
      // The tripartite fanlight leaves the long lower panes free to frame the meteor belt.
      for(const f of [.26,.5,.74]){
        const aa=a+(b-a)*f;
        w.rod('fanlight astragal',m.brass,polar(R-.033,aa,3.67),polar(R-.033,aa,spring+rise*Math.sin(f*Math.PI)),.012);
      }
      v.part('one bay of the observing window',surface(polar(R-.025,a,.75),polar(R-.025,b,.75),polar(R-.025,b,4.26),polar(R-.025,a,4.26)),glassMat,[0,0,0]);
    }
    trimmings(w,m,a,b,open);
    // Balcony around the outer circumference, opening over the main observation floor.
    const inner=open?3.99:3.68;
    const soffit=4.31;
    w.part('cast gallery deck',surface(polar(inner,a,4.4),polar(inner,b,4.4),polar(R,b,4.4),polar(R,a,4.4)),m.iron,[0,0,0]);
    w.part('gallery soffit',surface(polar(R,a,soffit),polar(R,b,soffit),polar(inner,b,soffit),polar(inner,a,soffit)),m.iron,[0,0,0]);
    w.part('rolled gallery fascia',surface(polar(inner,a,soffit),polar(inner,b,soffit),polar(inner,b,4.4),polar(inner,a,4.4)),m.trim,[0,0,0]);
    if(!open){
      for(let k=0;k<4;k++){
        const aa=a+(b-a)*k/4;w.rod('upper gallery baluster',m.brass,polar(inner,aa,4.39),polar(inner,aa,4.96),.012);
      }
      w.rod('outer gallery handrail',m.brass,polar(inner,a,4.97),polar(inner,b,4.97),.025);
      const chord=Math.cos((b-a)/2),wall=R*chord,lip=inner*chord;
      w.box('bolted gallery wall plate',m.iron,polar(wall-.026,mid,4.12),[.145,.42,.064],[0,-mid,0],.012);
      w.rod('gallery bracket seat',m.iron,polar(wall-.04,mid,soffit-.022),polar(lip+.024,mid,soffit-.022),.034,6);
      w.rod('diagonal bracket brace',m.iron,polar(wall-.055,mid,3.99),polar(lip+.035,mid,soffit-.025),.032,6);
      for(const y of [3.986,4.247])w.oval('anchor bolt head',m.brass,polar(wall-.066,mid,y),[.021,.021,.014],[0,-mid,0],6);
    }
    // Board-lined polygonal vault separated by bent shipwright's knees.
    const roofR=[4.2,3.63,2.59,1.34,.13],roofY=[5.86,6.63,7.34,7.89,8.16];
    for(let k=0;k<4;k++){
      const p=polar(roofR[k],a,roofY[k]),q=polar(roofR[k+1],a,roofY[k+1]);
      w.part('boarded vault',surface(p,polar(roofR[k],b,roofY[k]),polar(roofR[k+1],b,roofY[k+1]),q,[0,0,1.8,0,1.5,.93,0,.93]),m.wood,[0,0,0]);
      w.rod('bent timber vault rib',m.wood,[p[0]*.985,p[1]-.07,p[2]*.985],[q[0]*.985,q[1]-.07,q[2]*.985],.075,8);
    }
    w.rod('cast rib knee',m.iron,polar(R-.08,a,5.45),polar(3.82,a,6.29),.058);
  }
  w.drum('crown cap',m.wood,[0,8.15,0],.18,.18,.1);
  const glass=v.build('astronomical windows');glass.userData.wireframeMode='skip';
  return {shell:w.build('observatory stonework and radial vault'),glass};
}
function stairwell(m:InteriorPalette){
  const w=new Workshop(),cx=-2.65,cz=-1.34,n=25,style=.73,span=2*Math.PI*1.16,end=-.88,start=end-span;
  const at=(r:number,a:number,y:number):XYZ=>[cx+Math.cos(a)*r,y,cz+Math.sin(a)*r];
  w.drum('bolted foundation shoe',m.iron,[cx,.026,cz],.179,.186,.052,[0,0,0],12);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;w.drum('newel anchor bolt',m.trim,at(.15,a,.054),.018,.018,.018,[0,0,0],6);}
  w.part('sectional cast iron newel',lathe([[.15,0],[.15,.064],[.093,.098],[.076,.155],[.073,4.69],[.09,4.72],[.073,4.81]],14),m.iron,[cx,0,cz]);
  for(let j=0;j<n;j++){
    const a=start+j*span/(n-1),b=a+span/(n-1),y=(j+1)*4.4/n;
    // Open grating within a sector-shaped cast frame, with concentric and radial ribs.
    const tread=new T.Shape(),sweep=b-a+.041;
    tread.moveTo(.108,0);tread.lineTo(style,0);tread.absarc(0,0,style,0,sweep,false);tread.lineTo(.108*Math.cos(sweep),.108*Math.sin(sweep));tread.absarc(0,0,.108,sweep,0,true);tread.closePath();
    for(let k=0;k<4;k++){
      const rr=.204+k*.128,inner=sweep*.18,outer=sweep*.77,p=new T.Path();
      p.moveTo(rr*Math.cos(inner),rr*Math.sin(inner));p.absarc(0,0,rr,inner,outer,false);p.lineTo((rr+.080)*Math.cos(outer),(rr+.080)*Math.sin(outer));p.absarc(0,0,rr+.08,outer,inner,true);p.closePath();tread.holes.push(p);
    }
    const g=new T.ExtrudeGeometry(tread,{depth:.035,bevelEnabled:false,curveSegments:4});g.rotateX(Math.PI/2);g.rotateY(-a);
    w.part('pierced cast stair tread',g,m.iron,[cx,y,cz]);
    w.rod('burnished stair nosing',m.trim,at(.11,a,y+.001),at(style,a,y+.001),.017,6);
    w.rod('baluster spindle',m.iron,at(style,a,y-.012),at(style,a,y+.63),.015,6);
    for(const h of [.108,.465])w.drum('cast baluster collar',m.brass,at(style,a,y+h),.028,.024,.028,[0,0,0],6);
    if(j<n-1){
      w.rod('continuous curved handrail',m.brass,at(style,a,y+.63),at(style,b,y+.63+4.4/n),.025,8);
      w.rod('helical stringer',m.iron,at(style-.04,a,y-.04),at(style-.04,b,y+.13),.025,6);
    }
  }
  // A cutout in the upper rail opens at the final tread and a small bridge meets the gallery.
  const [lx,ly,lz]=lampCenter,pr=1.05;
  w.drum('lantern gallery landing',m.iron,[lx,ly-.067,lz],pr,pr-.08,.134,[0,0,0],48);
  for(let i=0;i<44;i++){
    const a=i/44*TAU,b=(i+1)/44*TAU,px=lx+pr*Math.cos(a),pz=lz+pr*Math.sin(a),
      qx=lx+pr*Math.cos(b),qz=lz+pr*Math.sin(b);
    if(a>1.85&&a<2.89)continue;
    w.rod('landing gallery spindle',m.iron,[px,ly,pz],[px,ly+.62,pz],.016,6);
    w.rod('gallery crown rail',m.brass,[px,ly+.62,pz],[qx,ly+.62,qz],.024,6);
    w.rod('gallery lower rail',m.brass,[px,ly+.19,pz],[qx,ly+.19,qz],.010,5);
    if(i%2===0)w.oval('deck plate rivet',m.brass,[px,ly-.045,pz],[.021,.021,.021],[0,0,0],5);
  }
  for(const x of [lx-.58,lx+.45]){
    const back=-Math.sqrt((R-.04)**2-x*x);
    w.box('lantern bracket wall shoe',m.iron,[x,4.02,back+.035],[.14,.4,.13],[0,0,0],.012);
    w.rod('forged lantern platform bracket',m.iron,[x,3.88,back+.06],[x,4.31,lz+.44],.046,7);
  }
  w.box('tower wall landing bridge',m.iron,[lx-.31,4.334,lz-.72],[.65,.133,1.13],[0,-.38,0]);
  return w.build('spiral stair and lantern gallery');
}
function deck(m:InteriorPalette){
  const w=new Workshop();
  const floor=new T.CircleGeometry(R+.025,96);floor.rotateX(-Math.PI/2);floor.rotateY(Math.PI*.47);
  w.part('copper-nailed quarter sawn deck',floor,m.deck,[0,0,0]);
  const carpet=new T.CircleGeometry(1.67,80);carpet.rotateX(-Math.PI/2);
  w.part('woven windrose carpet',carpet,m.rug,[0,.013,-.59]);
  w.ring('bound carpet edge',m.trim,[0,.014,-.59],1.674,.012,[Math.PI/2,0,0],72);
  const rng=seededRandom(1006);
  for(let i=0;i<20;i++){
    const a=rng()*TAU,r=1.23+rng()*.62,x=r*Math.cos(a),z=-.59+r*Math.sin(a);
    if(i%3===0){
      w.oval('fallen pine cone core',m.wood,[x,.052,z],[.032,.054,.036],[.38,0,.19],7);
      for(let j=0;j<16;j++){const h=j/16,b=j*2.4,rr=.029*Math.sin(Math.sqrt(h)*Math.PI);w.oval('seed scale',m.trim,[x+rr*Math.cos(b),.018+h*.074,z+rr*Math.sin(b)],[.017,.012,.015],[.37,0,0],5);}
    }else if(i%3===1)w.part('small brass compass star',extrude(starShape(.039,4,.37),.003,0),m.brass,[x,.024,z],[-Math.PI/2,0,a]);
    else{for(let j=0;j<5;j++)w.rod('curl of gift ribbon',m.red,[x+.027*j,.024+.012*Math.sin(j),z+.02*Math.sin(j)],[x+.027*(j+1),.024+.012*Math.sin(j+1),z+.02*Math.sin(j+1)],.004,4);}
  }
  return w.build('maritime deck and compass carpet');
}
export function buildTowerInterior(ctx:SceneBuildContext){
  const m=interiorPalette(),group=new T.Group();group.name='double-height circular chart room';
  const {shell,glass}=architecture(m),lamp=buildLantern(m),instruments=buildInstruments(ctx,m),quarters=buildQuarters(ctx,m);
  const ironwork=stairwell(m);group.add(shell,glass,deck(m),ironwork,lamp.stand,instruments.group,quarters.group);
  const key=new T.PointLight('#ffd195',14,10,2);key.position.set(-1.06,4.84,-1.39);
  const sconce=new T.PointLight('#f6bf86',4.2,6,2);sconce.position.set(-3.10,2.21,-.85);
  const chartLight=new T.PointLight('#f6ca90',2.75,6.8,2);chartLight.position.set(2.43,2.14,-.37);
  // A warm return from the instrument table grazes the mortar below the panoramic window.
  const sillBounce=new T.PointLight('#ffdaa8',2.88,4.4);sillBounce.position.set(1.81,1.22,-2.46);
  group.add(key,sconce,chartLight,sillBounce);
  contactShadows(group,[[-2.65,-1.34,.96,.89],[-3.26,.19,1.04,2.85],[2.75,-.20,1.27,2.28],[-.92,3.68,.87,.76],[2.29,2.76,.98,.92]]);
  const reflector=cabinReflection(shell,[key,sconce,chartLight,ctx.lights.hemi,ctx.lights.sun],lamp.stand);group.add(reflector);
  return {group,windowGlass:glass,interactables:[...instruments.interactables,...quarters.interactables],dynamicCollisionBoxes:instruments.dynamicCollisionBoxes,
    update(dt:number,time:number){lamp.update(dt);instruments.update(dt);quarters.update(dt,time);},
    updatePostcardTexture:instruments.updatePostcardTexture,setOpticalTint:lamp.setOpticalTint,
    setNewYearMode(enabled:boolean){instruments.setNewYearMode(enabled);quarters.setNewYearMode(enabled);},
    dispose(){reflector.dispose();}};
}
