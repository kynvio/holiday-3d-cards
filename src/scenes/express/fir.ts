import * as T from 'three';
import { Workshop, extrude, lathe, pbr, seededRandom, starShape, type XYZ } from '../../engine/geometry';
import { enamel } from './atelier';
import { printedStock } from './letterpress';

function evergreen() {
  return printedStock(192,256,g=>{
    const rng=seededRandom(572);g.lineCap='round';
    const line=(a:number,b:number,c:number,d:number,color:string,width:number)=>{
      g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();
    };
    const needles=['#133528','#254634','#41644a','#20412c','#557452','#355c42'];
    line(96,256,96,8,'#544831',3);
    for(let j=0;j<18;j++)for(const side of [-1,1]){
      const y=27+j*12,len=9+Math.sin((j+1)/21*Math.PI*.68)*77,tipX=96+side*len,tipY=y-len*.6;
      line(96,y,tipX,tipY,'#34482e',2);
      for(let k=0;k<24;k++){
        const f=k/24,x=96+(tipX-96)*f,yy=y+(tipY-y)*f,n=(6+8*rng())*(1-.45*f);
        line(x,yy,x+side*n*.69,yy-n,needles[Math.floor(rng()*6)],1.75);
        line(x,yy,x+side*n,yy+n*.22,needles[Math.floor(rng()*6)],1.45);
      }
    }
  }).texture;
}
export function winterTree(){
  const group=new T.Group(),branches=new T.Group(),rng=seededRandom(243);
  group.add(branches);
  const s=new Workshop(),gold=pbr('#bf904b',.29,.69),red=pbr('#932d23',.25,.45),pine=pbr('#322d20'),light=pbr('#ffcd81');
  light.emissive.set('#ffd18d');light.emissiveIntensity=2.65;
  s.part('anchored brass pedestal',lathe([[0,0],[.35,0],[.36,.04],[.32,.08],[.29,.2],[.33,.23],[.32,.27],[0,.27]],28),gold,[0,0,0]);
  s.drum('fir trunk',pine,[0,.81,0],.027,.075,1.2,[0,0,0],9);
  const pos:number[]=[],uv:number[]=[],ix:number[]=[];
  for(let j=0;j<22;j++){
    const f=j/22,h=.29+f*1.52,r=.59*(1-f)**.82+.022;
    const count=18-Math.floor(f*9);
    for(let i=0;i<count;i++){
      const a=(i+rng()*.7)*2*Math.PI/count+j*2.39,span=r*(.82+.23*rng()),width=span*(.32+.1*rng());
      const start=pos.length/3,dx=Math.sin(a),dz=Math.cos(a);
      for(let k=0;k<=2;k++){
        const u=k*.5,len=span*(.09+u*.97),yy=h+.15-(.16+.10*(1-f))*u+.045*Math.sin(u*Math.PI);
        for(const side of [-1,1]){
          pos.push(dx*len+side*dz*width*(1-.18*u),yy+side*width*.22,dz*len-side*dx*width*(1-.18*u));
          uv.push((side+1)/2,u);
        }
      }
      ix.push(start,start+2,start+1,start+1,start+2,start+3,start+2,start+4,start+3,start+3,start+4,start+5);
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({map:evergreen(),alphaTest:.27,side:T.DoubleSide,roughness:.93});
  branches.add(new T.Mesh(geo,mat));
  let last:XYZ|undefined;
  for(let i=0;i<115;i++){
    const f=i/114,a=f*Math.PI*12+.2,r=.6*(1-f)**.86+.018;
    const p:XYZ=[Math.cos(a)*r,.32+f*1.50,Math.sin(a)*r];
    if(last)s.rod('twisted lamp cable',gold,last,p,.002,4);
    s.oval('rice bulb',light,p,[.009,.014,.009],[0,0,.4],5);last=p;
    if(i%3===0){const size=.034+rng()*.032;
      s.oval('mercury-glass bauble',i%2?gold:red,[p[0],p[1]-.057,p[2]],[size,size*1.05,size],[0,0,0],8);
      s.drum('bauble cap',gold,[p[0],p[1]-.056+size,p[2]],.013,.012,.018,[0,0,0],6);
    }
  }
  branches.add(enamel(s,'fir stand, ornaments and fairy lights'));
  const rays=new Workshop();
  const points:number[]=[],uvStar:number[]=[];
  for(let j=0;j<10;j++){
    const a=Math.PI/2+j*Math.PI/5,b=a+Math.PI/5;
    const r=j%2?.061:.151,rr=j%2?.151:.061;
    points.push(0,0,.061,r*Math.cos(a),r*Math.sin(a),0,rr*Math.cos(b),rr*Math.sin(b),0);uvStar.push(0,0,0,1,1,0);
  }
  const facet=new T.BufferGeometry();facet.setAttribute('position',new T.Float32BufferAttribute(points,3));facet.setAttribute('uv',new T.Float32BufferAttribute(uvStar,2));facet.computeVertexNormals();
  rays.part('hammered star ridges',facet,gold,[0,0,.025]);
  rays.part('illuminated star bevel',extrude(starShape(.154,5,.4),.022,.003),light,[0,0,0]);
  const star=enamel(rays,'tree topper');star.position.y=1.81;branches.add(star);
  for(const material of [gold,red,pine,light])material.dispose();
  group.position.set(0,0,-5.48);
  return {group,branches,star};
}
