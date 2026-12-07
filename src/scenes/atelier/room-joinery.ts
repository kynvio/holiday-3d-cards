import * as T from 'three';
import { Workshop, type XYZ } from '../../engine/geometry';

export function oakPlank(w:Workshop,name:string,material:T.Material,pos:XYZ,size:XYZ,rot:XYZ=[0,0,0],seed=0) {
  const [sx,sy,sz]=size;
  const axis=sx>sy&&sx>sz?0:sy>sz?1:2, end=(seed*.273601)%1;
  const g=new T.BoxGeometry(sx,sy,sz),p=g.getAttribute('position'),normal=g.getAttribute('normal'),uv=g.getAttribute('uv');
  for(let i=0;i<p.count;i++){
    const v=[p.getX(i),p.getY(i),p.getZ(i)],ns=[normal.getX(i),normal.getY(i),normal.getZ(i)];
    const cross=Math.abs(ns[(axis+1)%3])>.5?(axis+2)%3:(axis+1)%3;
    uv.setXY(i,v[axis]/2.95+end, (Math.floor(seed)%6+.5)/6+v[cross]/Math.max(size[cross],.15)*.153);
  }
  w.part(name,g,material,pos,rot);
}

/** Orient rectangular hewn beams along the line of the roof pitch; U remains along the timber. */
export function brace(w:Workshop,mat:T.Material,a:XYZ,b:XYZ,width:number,depth:number,seed:number){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const length=Math.hypot(dx,dy,dz), rotZ=-Math.atan2(dx,dy),rotX=Math.asin(dz/length);
  oakPlank(w,'hand hewn diagonal brace',mat,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],[width,length,depth],[rotX,0,rotZ],seed);
}
