import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Workshop, lathe, extrude, type XYZ } from '../../engine/geometry';

export const tau = Math.PI * 2;
export const flat: XYZ = [Math.PI / 2, 0, 0];
export const face: XYZ = [Math.PI / 2, 0, 0];
export const origin: XYZ = [0, 0, 0];
type Surface = 'timber'|'porcelain'|'metal'|'luminous';
function finish(color: string, surface: Surface) {
  const m = new T.MeshStandardMaterial({color}); m.userData.finish = surface; return m;
}
export function finishes() {
  return {
    walnut:finish('#844c29','timber'), honey:finish('#bb8754','timber'), dark:finish('#482d20','timber'),
    cream:finish('#efdbb6','porcelain'), coal:finish('#252b29','porcelain'), red:finish('#9e4029','porcelain'),
    teal:finish('#47665d','porcelain'), brass:finish('#d5aa65','metal'), copper:finish('#ad7344','metal'),
    glow:finish('#ffca73','luminous'),
  };
}
export type Paint = ReturnType<typeof finishes>;

/** Use per-vertex lacquer colours. Fine turning striations travel with the cut piece. */
export function cast(s:Workshop, name:string) {
  const raw=s.build(name), result=new T.Group();
  result.name=name; result.userData.parts=raw.userData.parts;
  const bins = new Map<Surface,T.BufferGeometry[]>();
  for (const item of raw.children as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]) {
    const kind=item.material.userData.finish as Surface, geo=item.geometry;
    const n=geo.getAttribute('position').count, rgb=new Float32Array(n*3);
    for(let i=0;i<n;i++)item.material.color.toArray(rgb,i*3);
    geo.setAttribute('color',new T.BufferAttribute(rgb,3));
    const parts=bins.get(kind)??[]; parts.push(geo); bins.set(kind,parts);
  }
  for(const [kind,parts] of bins) {
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:kind==='metal'?.34:kind==='timber'?.49:.40,
      metalness:kind==='metal'?.67:kind==='timber'?.03:0, side:T.FrontSide});
    if(kind==='luminous'){mat.emissive.set('#ffbd63');mat.emissiveIntensity=.86;}
    if(kind==='timber'){
      mat.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 carvingPt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncarvingPt=position;');
        shader.fragmentShader='varying vec3 carvingPt;\n'+shader.fragmentShader.replace('#include <color_fragment>',
          '#include <color_fragment>\nfloat g=carvingPt.y+0.034*sin(17.*carvingPt.x+carvingPt.z*7.); diffuseColor.rgb*=.90+.09*sin(g*240.)+.05*cos(110.*g+carvingPt.x*13.);');
      };
    }
    const geo=parts.length===1?parts[0]:mergeGeometries(parts);
    if(parts.length>1)parts.forEach(p=>p.dispose());
    const mesh=new T.Mesh(geo,mat); mesh.castShadow=mesh.receiveShadow=true; result.add(mesh);
  }
  return result;
}
export function pedestal(s:Workshop,m:Paint,r=.36) {
  s.part('lathe-cut walnut foot',lathe([[0,0],[r*.88,0],[r*.97,.012],[r,.027],[r,.049],[r*.94,.058],[r*.90,.084],[r*.89,.094],[0,.094]],28),m.walnut,origin);
  s.ring('brass fillet',m.brass,[0,.054,0],r*.955,.008,flat,30);
  s.drum('inset velvet bed',m.teal,[0,.096,0],r*.85,r*.85,.008,origin,28);
}
export function cog(s:Workshop,m:T.Material,pos:XYZ,r:number,teeth=12) {
  const outline=new T.Shape();
  for(let i=0;i<teeth*4;i++){
    const a=(i+.1)*tau/(teeth*4),k=(i%4===1||i%4===2)?r:r*.81;
    if(i)outline.lineTo(k*Math.cos(a),k*Math.sin(a));else outline.moveTo(k*Math.cos(a),k*Math.sin(a));
  }
  outline.closePath();
  const bore=new T.Path();bore.absarc(0,0,r*.40,0,tau,true);outline.holes.push(bore);
  s.part('hollow toothed wheel',extrude(outline,.013,0),m,pos);
}
export function clockDial(s:Workshop,m:Paint,x:number,y:number,z:number,r:number) {
  s.drum('ivory enamel chapter ring',m.cream,[x,y,z],r,r,.024,face,32);
  s.ring('polished clock bezel',m.brass,[x,y,z+.015],r,.013,origin,32);
  for(let i=0;i<12;i++){
    const a=i*tau/12,roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i];
    const tx=x+Math.sin(a)*r*.78,ty=y+Math.cos(a)*r*.78;
    for(let c=0;c<roman.length;c++) {
      const dx=(c-(roman.length-1)/2)*r*.115,l=r*.093;
      const point=(u:number,v:number):XYZ=>[tx+u*Math.cos(a)+v*Math.sin(a),ty-u*Math.sin(a)+v*Math.cos(a),z+.016];
      const stroke=(u:number,v:number,end:number,h:number)=>s.rod('Roman numeral stroke',m.coal,point(dx+u,v),point(dx+end,h),r*.016,4);
      if(roman[c]==='I')stroke(0,-l,0,l);
      else{stroke(-l*.51,l,l*.46,-l);stroke(l*.51,l,roman[c]==='V'?l*.46:-l*.46,-l);}
    }
  }
  s.rod('minute lancet',m.coal,[x,y,z+.026],[x+r*.49,y+r*.46,z+.026],.007,6);
  s.rod('hour spade',m.coal,[x,y,z+.031],[x-r*.44,y+r*.25,z+.031],.010,6);
  s.oval('pivot cap',m.brass,[x,y,z+.035],[.017,.017,.012],origin,8);
}
export function windingKey(s:Workshop,m:Paint,x:number,y:number,z:number) {
  s.rod('square winding stem',m.brass,[x,y,z],[x,y+.09,z],.015,6);
  for(const d of [-1,1])s.ring('pierced key bow',m.brass,[x+d*.044,y+.12,z],.045,.012,origin,14);
}
