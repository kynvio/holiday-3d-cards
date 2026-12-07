import * as T from 'three';
import { Workshop, lathe, seededRandom, type XYZ } from '../../engine/geometry';
import { canvas,canvasMap,type Finishes } from './furniture-finishes';

const tau=Math.PI*2;
const firBase:XYZ=[2.17,0,-2.15];
function branchCutting(){
  const g=canvas(240,384),rand=seededRandom(11193);
  // A single cutout contains an entire branched fir spray. Bend the sprays in geometry.
  const stroke=(x:number,y:number,u:number,v:number,tint:string,width:number)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=tint;g.lineWidth=width;g.stroke();
  };
  g.lineCap='round';stroke(116,378,128,15,'#695a3d',4.2);
  function shoot(x:number,y:number,u:number,v:number,size:number){
    const len=Math.hypot(u,v),px=-v/len,py=u/len;
    stroke(x,y,x+u,y+v,'#495039',2.6);
    for(let k=0;k<23;k++)for(const sign of [-1,1]){
      const f=(k+rand()*.55)/23,w=size*(1-.72*f)*(.68+rand()*.53),push=(.071+rand()*.11);
      const shade=Math.floor(rand()*51+f*14+(sign===1?6:0));
      const tone='rgb('+(40+shade)+','+(52+shade)+','+(32+Math.floor(shade*.72))+')';
      stroke(x+u*f,y+v*f,x+u*(f+push)+px*w*sign,y+v*(f+push)+py*w*sign,tone,1.3+rand()*1.45);
    }
  }
  for(let j=0;j<11;j++){const f=j/11;for(const sign of [-1,1])shoot(116+8*f,354-279*f,sign*(.85+rand()*.15)*(86-55*f),-53+f*14,19-6*f);}
  for(let i=0;i<5;i++)shoot(119+i*1.5,296-i*49,3,-57,15-i*1.3);
  return canvasMap(g);
}
function liveFir(){
  const pos:number[]=[],uv:number[]=[],color:number[]=[],idx:number[]=[],rnd=seededRandom(6802);
  const pins:number[]=[],pinColors:number[]=[],randomNeedle=seededRandom(9831),c0=new T.Color(),c1=new T.Color();
  function tips(x:number,y:number,z:number,a:number,len:number,tint:number){
    // Relief needles along the outer shoots stay legible when the cutouts reach their last mip levels.
    const sx=Math.sin(a),sz=Math.cos(a);
    for(let k=0;k<10;k++){
      const f=k/10,bx=x+sx*len*f,by=y+.074*f*f,bz=z+sz*len*f;
      const reach=(.050-.027*f)*(.80+.4*randomNeedle());
      for(const sign of [-1,1]){
        const side=sign*reach,forward=.007+randomNeedle()*.023;
        const n=randomNeedle()*.9+.1;
        c0.setRGB(.018*tint,.032*tint,.018*tint);
        c1.setRGB((.070+.080*n)*tint,(.102+.053*n)*tint,(.046+.029*n)*tint);
        pins.push(bx,by,bz,bx+sz*side+sx*forward,by+.010+randomNeedle()*.020,bz-sx*side+sz*forward);
        pinColors.push(c0.r,c0.g,c0.b,c1.r,c1.g,c1.b);
      }
    }
  }
  function spray(x:number,y:number,z:number,a:number,len:number,w:number,rise:number,roll:number,light:number){
    const offset=pos.length/3,dx=Math.sin(a),dz=Math.cos(a);
    for(let k=0;k<3;k++)for(const sign of [-1,1]){
      const t=k*.5,bend=Math.sin(t*Math.PI)*len*.095,half=w*(1-.2*t)*sign;
      pos.push(x+len*t*dx+half*Math.cos(roll)*dz,y+t*rise-bend+half*Math.sin(roll),z+len*t*dz-half*Math.cos(roll)*dx);
      uv.push((sign+1)/2,t);
      const v=light*(.46+.49*t);color.push(v*.67,v*.89,v*.74);
    }
    idx.push(offset,offset+1,offset+2,offset+1,offset+3,offset+2,offset+2,offset+3,offset+4,offset+3,offset+5,offset+4);
  }
  for(let j=0;j<14;j++){
    const f=j/14,level=.47+2.03*f,max=.88*(1-f)**.9+.06,branches=Math.round(14-6*f);
    for(let i=0;i<branches;i++){
      const a=2.4*j+(i+.41*rnd())*tau/branches,reach=(.86+.22*rnd())*max;
      const h=level+(rnd()-.5)*.09,dy=.074+reach*.17,s=.47+rnd()*.56;
      spray(0,h,0,a,reach,reach*.24,-dy,rnd()-.5,s*.8);
      for(let n=0;n<4;n++)for(const side of [-1,1]){
        const t=.15+.18*n,rl=reach*t;
        spray(Math.sin(a)*rl,h-dy*t,Math.cos(a)*rl,a+side*(.54+rnd()*.30),reach*(.58-.27*t),.052+reach*(.16-.045*t),.025+t*.096+rnd()*.038,side*(.39+rnd()*.73),s);
      }
      spray(Math.sin(a)*reach*.74,h-dy*.73,Math.cos(a)*reach*.74,a,.09+reach*.30,.035+reach*.067,.12,rnd()-.5,s*1.06);
      for(const side of [-1,0,1]){
        const fan=a+side*.52,rl=reach*(side?.58:.80),pl=.07+reach*(side?.31:.25);
        tips(Math.sin(a)*rl+Math.sin(fan)*.035,h-dy*.70+.054,Math.cos(a)*rl+Math.cos(fan)*.035,fan,pl,.63+.39*Math.cos(a-.43));
      }
    }
  }
  const geometry=new T.BufferGeometry();geometry.setIndex(idx);geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(color,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
  const material=new T.MeshStandardMaterial({map:branchCutting(),alphaTest:.34,side:T.DoubleSide,vertexColors:true,roughness:.90,emissive:'#1e3225',emissiveIntensity:.16});
  const foliage=new T.Mesh(geometry,material);foliage.name='Bent evergreen sprays';foliage.userData.wireframeMode='sparse';
  const detail=new T.BufferGeometry();detail.setAttribute('position',new T.Float32BufferAttribute(pins,3));
  detail.setAttribute('color',new T.Float32BufferAttribute(pinColors,3));
  const needles=new T.LineSegments(detail,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.73,depthWrite:false}));
  needles.name='Spruce needle tips';needles.raycast=()=>{};needles.userData.wireframeMode='skip';
  const group=new T.Group();group.add(foliage,needles);return group;
}
function topperGeometry(r:number){
  const pos:number[]=[];for(let i=0;i<16;i++){
    const a=i*tau/16,b=(i+1)*tau/16,s0=i%2?r*.33:(i%4?r*.75:r),s1=(i+1)%2?r*.33:((i+1)%4?r*.75:r);
    const x1=s0*Math.sin(a),y1=s0*Math.cos(a),x2=s1*Math.sin(b),y2=s1*Math.cos(b);
    pos.push(0,0,r*.30,x2,y2,0,x1,y1,0,0,0,-r*.19,x1,y1,0,x2,y2,0);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));geo.computeVertexNormals();return geo;
}
function bell(w:Workshop,m:Finishes,x:number,y:number,z:number,scale:number){
  w.part('turned handbell skirt',lathe([[.003,.097],[.021,.087],[.024,.067],[.028,.044],[.037,.026],[.05,.015],[.052,.006],[.047,.004],[.036,.014],[.025,.032]],9),m.brass,[x,y,z],[0,0,0],[scale,scale,scale]);
  w.oval('handbell clapper',m.brass,[x,y-.001*scale,z],[.011*scale,.012*scale,.011*scale],[0,0,0],6);
}
function key(w:Workshop,m:Finishes,x:number,y:number,z:number){
  for(const s of [-1,1])w.part('winding key bow',new T.RingGeometry(.017,.029,12),m.bright,[x+s*.024,y+.021,z],[.08,0,0]);
  w.rod('winding key barrel',m.brass,[x,y+.015,z],[x,y-.046,z],.008,6);
  w.box('warded key bit',m.brass,[x+.012,y-.038,z],[.025,.015,.012]);
}
function wheel(w:Workshop,m:Finishes,x:number,y:number,z:number,r:number){
  const ctr:XYZ=[x,y,z];w.part('ornament wheel rim',new T.RingGeometry(r-.007,r+.006,16),m.brass,ctr);
  for(let i=0;i<12;i++){const a=tau*i/12;
    w.box('wheel tooth',m.bright,[x+Math.sin(a)*(r+.003),y+Math.cos(a)*(r+.003),z],[.013,.017,.012],[0,0,-a]);
    if(!(i%3))w.rod('crossed spoke',m.brass,ctr,[x+r*Math.sin(a),y+r*Math.cos(a),z],.003,4);
  }
}
export function makeTree(m:Finishes){
  const root=new T.Group();root.position.set(...firBase);root.scale.set(1.13,1.23,1.13);root.name='Clockmaker’s dressed fir';root.add(liveFir());
  const w=new Workshop(),lightPositions:number[]=[],rnd=seededRandom(19241);
  w.part('cast bell-shaped stand',lathe([[.29,0],[.32,.025],[.325,.061],[.28,.083],[.249,.133],[.197,.237],[.16,.256],[.171,.277]],26),m.brass,[0,0,0]);
  for(const [rr,h] of [[.307,.057],[.251,.121],[.17,.26]])w.ring('stand turning',m.bright,[0,h,0],rr,.006,[Math.PI*.5,0,0],24);
  w.drum('spruce bole',m.dark,[0,1.35,0],.016,.076,2.24,[0,0,0],9);
  const string:T.Vector3[]=[],emission=new T.MeshBasicMaterial({color:new T.Color(4.7,2.45,.66)});
  for(let i=0;i<=160;i++){
    const t=i/160,a=t*tau*4.23+.28,r=.87*(1-t)**.88+.034;
    const x=Math.sin(a)*r,z=Math.cos(a)*r,y=.40+t*2.02-.071*Math.sin(a*2.4+.2);
    string.push(new T.Vector3(x,y,z));
    if(i%5===0){
      w.drum('slender dipped wax taper',m.cream,[x,y+.047,z],.010,.012,.087,[0,0,.045*Math.sin(a)],7);
      w.drum('candle saucer',m.brass,[x,y+.01,z],.027,.015,.014,[0,0,0],10);
      w.part('candle flame',new T.OctahedronGeometry(1),emission,[x,y+.108,z],[0,0,.11*Math.sin(a)],[.011,.026,.011]);
      lightPositions.push(x,y+.108,z);
    }else if(i%3===0){lightPositions.push(x,y+.008,z);}
    if(i%5===2&&i<151){
      const drop=.05+.056*rnd(),oy=y-drop;w.rod('ornament suspension',m.brass,[x,y,z],[x,oy,z],.0025,4);
      if(i%15===2)bell(w,m,x,oy-.09,z,.91+rnd()*.25);
      else if(i%15===7)key(w,m,x,oy-.033,z);
      else wheel(w,m,x,oy-.048,z,.037+rnd()*.012);
    }
  }
  w.part('wound copper light cable',new T.TubeGeometry(new T.CatmullRomCurve3(string),103,.0033,3,false),m.brass,[0,0,0]);root.add(w.build('Mechanical tree ornaments'));
  const top=new Workshop();
  top.rod('eight-point star socket',m.brass,[0,2.32,0],[0,2.56,0],.012,8);
  const gildedStar=new T.MeshStandardMaterial({color:'#f9d598',roughness:.23,metalness:.52,emissive:'#ed9c39',emissiveIntensity:.52});
  top.part('folded eight-point star',topperGeometry(.185),gildedStar,[0,2.57,0],[0,-.10,.06]);
  const star=top.build('Star of the atelier');root.add(star);
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(lightPositions,3));
  const glow=new T.ShaderMaterial({uniforms:{hue:{value:new T.Color(1.0,.47,.11)},glow:{value:1}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(109./max(.85,-p.z),4.,58.);}',
    fragmentShader:'uniform vec3 hue;uniform float glow;void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p);float a=exp(-6.5*r)*.26+exp(-37.*r)*.85;gl_FragColor=vec4(hue,a*glow*(1.-smoothstep(.6,1.,r)));}'});
  const points=new T.Points(geometry,glow);points.raycast=()=>{};points.userData.wireframeMode='skip';root.add(points);
  const boughLight=new T.PointLight('#ffc884',1.4,3.6,2);boughLight.position.set(-.19,1.5,1.17);root.add(boughLight);
  const b=new Workshop();bell(b,m,0,0,0,1.13);const exemplar=b.build('Falling handbell');
  const falling=[exemplar,exemplar.clone(),exemplar.clone()];
  return {root,star,falling,emission,glow:glow.uniforms,boughLight};
}
