import * as T from 'three';
import { Workshop, extrude, seededRandom } from '../../engine/geometry';
import type { TrainFinishes } from './train-finishes';

// Longitudinal centres also locate the seven pools of window light on each walkway.
export const coachSpacing=13.4, firstWindow=-5.17, windowSpacing=1.725, windowCount=7;

export function carriageRoof(width:number,shoulder:number,crown:number,length:number) {
  const r=width/2,s=new T.Shape();s.moveTo(-r,shoulder);
  s.quadraticCurveTo(-r+.1,crown,-.21*width,crown+.045);
  s.quadraticCurveTo(.1*width,crown+.09,.21*width,crown+.045);
  s.quadraticCurveTo(r-.1,crown,r,shoulder);
  s.closePath();
  return extrude(s,length,0);
}
function sash(width:number,height:number){
  const w=width/2,cap=.19,shape=new T.Shape();
  shape.moveTo(-w,0);shape.lineTo(w,0);shape.lineTo(w,height-cap);
  shape.quadraticCurveTo(w,height,w-cap,height);shape.lineTo(-w+cap,height);
  shape.quadraticCurveTo(-w,height,-w,height-cap);shape.closePath();
  const geo=new T.ShapeGeometry(shape,5),p=geo.getAttribute('position'),uv=geo.getAttribute('uv');
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+w)/width,p.getY(i)/height);
  return geo;
}
function bogie(w:Workshop,m:TrainFinishes,z:number,scale=1) {
  w.box('suspended truck bolster',m.dark,[0,-.31,z],[2.10,.32,2.75*scale]);
  for(const side of [-1,1]){
    for(const zz of [z-.82*scale,z+.82*scale]){
      w.drum('flanged truck wheel',m.dark,[side*1.085,-.485,zz],.475,.475,.175,[0,0,Math.PI/2],16);
      w.drum('rolled tyre',m.steel,[side*1.173,-.485,zz],.448,.448,.04,[0,0,Math.PI/2],16);
      w.drum('grease box',m.iron,[side*1.215,-.485,zz],.186,.19,.1,[0,0,Math.PI/2],10);
    }
    w.box('cast journal bar',m.dark,[side*1.215,-.42,z],[.15,.12,2.1*scale]);
    for(let j=0;j<3;j++)w.box('laminated leaf spring',m.steel,[side*1.248,-.31+j*.043,z],[.115,.029,(.77+j*.23)*scale]);
  }
}
export function buildCoaches(w:Workshop,windows:Workshop,m:TrainFinishes) {
  for(let car=0;car<3;car++){
    const z=car*coachSpacing,body=car%2===1?m.pine:m.wine,length=12.72;
    w.box('oak and steel coach frame',m.dark,[0,-.04,z],[3.17,.32,length]);
    w.box('varnished saloon panels',body,[0,1.26,z],[3.21,2.43,length], [0,0,0],.065);
    for(const side of [-1,1]) {
      const x=side*1.622,rot:[number,number,number]=[0,side*Math.PI/2,0];
      for(const y of [.16,.22,.93,2.39,2.52])w.box('cast brass beading',m.brass,[x,y,z],[.047,.032,length-.08]);
      for(let j=0;j<windowCount;j++){
        const wz=z+firstWindow+j*windowSpacing;
        w.part('rolled arched brass window surround',sash(1.52,1.28),m.brass,[x,1.025,wz],rot);
        windows.part('lamplit compartment beyond arched glass',sash(1.42,1.19),m.window,[x+side*.012,1.06,wz],rot);
        w.box('transom',m.dark,[x+side*.019,2.06,wz],[.038,.033,1.44]);
        w.box('tall sash mullion',m.brass,[x+side*.027,1.64,wz],[.042,1.1,.035]);
        if(j!==3) {
          w.box('recessed coach panel, gold keyline',m.brass,[x+side*.008,.62,wz],[.023,.41,1.51]);
          w.box('coloured panel field',body,[x+side*.021,.62,wz],[.022,.37,1.455]);
        }
      }
      w.part('railway coach nameplate',new T.PlaneGeometry(3.31,.345),m.nameplate,[x+side*.041,.61,z],rot);
      for(const end of [-1,1]){
        const ze=z+end*6.16;
        for(const dx of [.13,.39])w.rod('vestibule grab rail',m.brass,[side*(1.54+dx*.3),.23,ze-end*dx],[side*(1.54+dx*.3),1.08,ze-end*dx],.021);
        for(let j=0;j<3;j++)w.box('vestibule tread',m.steel,[side*1.52,-.06-j*.15,ze],[.38,.045,.48]);
      }
    }
    w.part('elliptical roof and drainage eaves',carriageRoof(3.43,2.46,2.97,length+.18),m.dark,[0,0,z-length/2-.09]);
    w.part('settled snow over barrel roof',carriageRoof(3.31,2.54,2.998,length+.12),m.snow,[0,0,z-length/2-.06]);
    for(const ze of [z-4.7,z-1.62,z+1.62,z+4.7]){
      w.drum('Torpedo roof vent',m.steel,[0,3.10,ze],.116,.126,.16,[0,0,0],10);
      w.oval('vent mushroom',m.dark,[0,3.20,ze],[.23,.06,.28],[0,0,0],8);
      w.oval('snow on vent',m.snow,[0,3.223,ze],[.205,.057,.24],[0,0,0],8);
    }
    for(const end of [-1,1]) {
      bogie(w,m,z+end*4.55);
      w.box('vestibule bellows',m.dark,[0,1.16,z+end*6.42],[1.35,2.29,.24],[0,0,0],.045);
      w.box('buckeye coupler',m.iron,[0,-.10,z+end*6.59],[.37,.20,.34]);
      for(const x of [-.99,.99])w.drum('buffer head',m.iron,[x,.02,z+end*6.48],.18,.18,.14,[Math.PI/2,0,0],12);
    }
  }
}
export function buildTender(w:Workshop,m:TrainFinishes){
  const z=-10.27;
  w.box('tender frame',m.dark,[0,-.02,z],[3.10,.32,6.15]);
  w.box('tender water tank',m.iron,[0,.80,z],[2.98,1.42,6.1],[0,0,0],.095);
  w.box('coal bunker',m.coal,[0,1.48,z],[2.76,.34,5.62]);
  for(const side of [-1,1]){
    w.box('raked bunker side sheet',m.iron,[side*1.44,1.64,z],[.13,.53,5.91],[0,0,-side*.12]);
    w.box('tender upper coaming',m.steel,[side*1.476,1.93,z],[.10,.08,5.97]);
    for(let i=0;i<6;i++){
      const zz=z-2.65+i*1.05;
      w.box('stiffened tender seam',m.steel,[side*1.5,.82,zz],[.035,1.25,.037]);
      for(const y of [.26,.66,1.07,1.40])w.drum('tank rivet',m.steel,[side*1.534,y,zz],.033,.033,.021,[0,0,Math.PI/2],6);
    }
  }
  const rng=seededRandom(109);
  for(let i=0;i<164;i++){
    const x=(rng()-.5)*2.65,dz=(rng()-.5)*5.56, r=.13+rng()*.24;
    const y=1.70+.49*(1-(x/1.62)**2)+.15*Math.cos(dz*.82)+.10*rng();
    w.part('broken bituminous coal',new T.IcosahedronGeometry(r,0),i%11===0?m.dark:m.coal,[x,y,z+dz],[rng(),rng(),rng()],[1.24,.70,1]);
  }
  bogie(w,m,z-1.74,.83);bogie(w,m,z+1.74,.83);
  for(const x of [-.49,.49])w.rod('tender ladder stile',m.iron,[x,-.04,z+3.11],[x,1.77,z+3.11],.035);
  for(let i=0;i<7;i++)w.rod('ladder rung',m.steel,[-.49,.08+i*.235,z+3.15],[.49,.08+i*.235,z+3.15],.028);
}
