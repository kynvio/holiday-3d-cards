import * as T from 'three';
import { Workshop, type XYZ } from '../../engine/geometry';
import { surfaceMaterial } from '../../engine/procedural-textures';

const halfX=7.15,halfZ=6.42;
function roofPoint(face:number,u:number,t:number):XYZ{
  const peak=1.92;
  const y=4.69+3.14*Math.pow(Math.max(0,1-t),1.72)+1.19*Math.pow(Math.abs(u),4.2)*Math.pow(t,1.55)+.16*u*u*t;
  if(face<2)return [u*(peak+(halfX-peak)*t),y,(face===0?-1:1)*halfZ*t];
  return [(face===2?-1:1)*(peak+(halfX-peak)*t),y,u*halfZ*t];
}

export function buildPavilion(group:T.Group,field:T.Texture){
  const workshop=new Workshop(),timber=surfaceMaterial('walnut'), tile=new T.MeshStandardMaterial({
    color:'#324542',roughness:.55,metalness:.25,emissive:'#28332d',emissiveIntensity:.68,
  }), brass=new T.MeshStandardMaterial({color:'#ac8750',roughness:.55,metalness:.46,emissive:'#41321a',emissiveIntensity:.60});
  timber.emissive.set('#352113');timber.emissiveIntensity=.54;
  const snow=new T.MeshStandardMaterial({color:'#b6c8cf',roughness:.9,emissive:'#586876',emissiveIntensity:.55});
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  const roofmat=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{field:{value:field}},vertexShader:`varying vec2 vUv;varying vec3 wp;
      void main(){vUv=uv;wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;varying vec3 wp;uniform sampler2D field;
      void main(){
        float t=vUv.y,course=fract(vUv.x);float barrel=.5+.5*cos(course*6.283);
        vec3 normal=normalize(cross(dFdx(wp),dFdy(wp)));if(normal.y<0.)normal=-normal;
        float diff=clamp(dot(normal,normalize(vec3(-.55,.77,-.73))),.0,1.);
        float noise=texture2D(field,wp.xz*.072).r,gran=texture2D(field,wp.xz*.93).g;
        float ridge=sin(t*74.+.8*noise+floor(vUv.x)*.23);
        float across=texture2D(field,wp.xz*vec2(.17,.26)).g;
        float winter=noise+.075*barrel-.074*t*t+.21*(across-.5)+.024*ridge;
        float cover=smoothstep(.36,.55,winter);
        cover*=.91+.09*smoothstep(.06,.32,barrel+noise*.34);
        vec3 glaze=mix(vec3(.010,.018,.020),vec3(.048,.081,.085),barrel*diff);
        float joint=1.-smoothstep(.016,.093,abs(fract(t*13.+floor(vUv.x)*.41)-.48));
        glaze*=1.-.53*joint;
        vec3 white=mix(vec3(.050,.083,.104),vec3(.37,.47,.53),diff*.61+.18*barrel)*(.84+.27*gran);
        gl_FragColor=vec4(mix(glaze,white,cover),1.);
      }`
  });
  const across=56,down=12;
  for(let f=0;f<4;f++){
    const offset=pos.length/3;
    for(let j=0;j<=down;j++)for(let i=0;i<=across;i++){
      const u=i/across*2-1,t=j/down,p=roofPoint(f,u,t);
      p[1]+=(i%2)*.035*t;pos.push(...p);uv.push(i/across*33,t);
      if(i>0&&j>0){
        const a=offset+(j-1)*(across+1)+i-1,b=a+1,c=a+across+1,d=c+1;
        idx.push(a,b,c,b,d,c);
      }
    }
    for(let i=0;i<26;i++){
      const a=roofPoint(f,-1+2*i/26,1),b=roofPoint(f,-1+2*(i+1)/26,1);
      workshop.rod('弧形檐口',tile,a,b,.126,7);
    }
    for(let i=0;i<=33;i++){
      const u=i/33*2-1,a=roofPoint(f,u,.967),b=roofPoint(f,u,1.008);
      a[1]-=.045;b[1]-=.045;workshop.rod('青釉圆瓦当',tile,a,b,.085,8);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  const roof=new T.Mesh(g,roofmat);roof.name='四坡翘角积雪筒瓦';group.add(roof);
  // The roof's gentle curvature falls below the hard-edge detector's angle. Trace
  // the physical tile courses so that E also describes the four swept roof planes.
  const courses:number[]=[];
  const elevated=(f:number,u:number,t:number):XYZ=>{const p=roofPoint(f,u,t);p[1]+=.043;return p;};
  for(let f=0;f<4;f++){
    for(let row=1;row<17;row++){
      const u=row/8.5-1;
      for(let k=0;k<9;k++)courses.push(...elevated(f,u,k/9),...elevated(f,u,(k+1)/9));
    }
    for(const t of [.42,.75])for(let k=0;k<16;k++)
      courses.push(...elevated(f,-1+k/8,t),...elevated(f,-1+(k+1)/8,t));
  }
  const survey=new T.BufferGeometry();
  survey.setAttribute('position',new T.Float32BufferAttribute(courses,3));
  const ruling=new T.LineSegments(survey,new T.LineBasicMaterial({visible:false}));
  ruling.name='四坡筒瓦测绘墨线';ruling.userData.wireframeMode='edges';group.add(ruling);
  for(const f of [0,1])for(const u of [-1,1]){
    for(let i=0;i<12;i++){
      const a=roofPoint(f,u,i/12),b=roofPoint(f,u,(i+1)/12);
      a[1]+=.12;b[1]+=.12;workshop.rod('覆雪垂脊',snow,a,b,.124,8);
    }
    const end=roofPoint(f,u,1),dirZ=f===0?-1:1;
    const middle:XYZ=[end[0]+u*.24,end[1]+.31,end[2]+dirZ*.18],tip:XYZ=[end[0]+u*.29,end[1]+.72,end[2]+dirZ*.29];
    workshop.rod('戗脊角吻',tile,end,middle,.16);workshop.rod('上翘兽首',brass,middle,tip,.067);
  }
  workshop.rod('雪覆正脊',snow,[-2.04,7.95,0],[2.04,7.95,0],.145,12);
  for(const x of [-1.88,0,1.88]){
    workshop.drum('宝顶葫芦座',tile,[x,8.03,0],.23,.28,.15,[0,0,0],12);
    workshop.oval('葫芦宝顶',brass,[x,8.23,0],[.15,.21,.15],[0,0,0],12);
    workshop.drum('塔尖',brass,[x,8.49,0],.014,.094,.37,[0,0,0],10);
  }
  for(const x of [-5.85,5.85])for(const z of [-5.46,5.46]){
    workshop.drum('柱础',tile,[x,-.04,z],.29,.37,.31,[0,0,0],10);
    workshop.drum('檐柱',timber,[x,2.22,z],.155,.20,4.55,[0,0,0],12);
    for(let i=0;i<3;i++){
      workshop.box('柱上栌斗与叠拱',timber,[x,4.12+i*.19,z],[.47+i*.35,.21,.43+i*.27]);
    }
  }
  // Project the lattice onto amber fibres as an exterior-facing window. Physical
  // mullions preserve the timber structure and the architectural wireframe.
  const litPaper=new T.ShaderMaterial({
    uniforms:{field:{value:field},warmth:{value:new T.Color('#ffd094')}},side:T.DoubleSide,
    vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D field;uniform vec3 warmth;varying vec2 p;
      void main(){vec2 grid=p*vec2(17.,6.);
        vec2 lattice=abs(fract(grid+.5)-.5),aa=max(fwidth(grid)*.54,vec2(.012));
        vec2 cut=1.-smoothstep(vec2(.056)-aa,vec2(.056)+aa,lattice);
        float lit=(1.-cut.x)*(1.-cut.y);
        float vignette=clamp(1.09-length((p-.5)*vec2(.85,1.04)),.22,1.);
        vec3 col=mix(vec3(.041,.017,.006),warmth*(.45+.85*vignette)*(.62+.53*texture2D(field,p*2.4).r),lit);
        gl_FragColor=vec4(col,1.);
      }`
  });
  for(const side of [-1,1]){
    workshop.part('侧墙障子透光',new T.PlaneGeometry(8.78,2.47),litPaper,[side*5.67,2.6,0],[0,side*Math.PI/2,0]);
    for(let j=-2;j<=2;j++)workshop.box('外墙窗柱',timber,[side*5.76,2.36,j*2.21],[.16,4.36,.13]);
    for(const y of [1.31,3.88,4.37])workshop.box('外墙窗缘',timber,[side*5.76,y,0],[.17,.15,9.65]);
  }
  for(const x of [-6.04,6.04]){
    for(let j=0;j<=9;j++)workshop.box('廊台望柱',timber,[x,.42,-5.3+j*1.17],[.13,.97,.13]);
    for(const y of [.35,.76])workshop.box('临崖廊栏',timber,[x,y,0],[.115,.105,11.11]);
  }
  for(const z of [5.66,-5.66])for(const side of [-1,1]){
    const x=side*4.64;
    workshop.box('北廊短栏',timber,[x,.78,z],[2.76,.105,.11]);
    workshop.box('北廊短栏腰枋',timber,[x,.36,z],[2.76,.085,.10]);
    for(const offset of [-1.30,0,1.30])workshop.box('端柱',timber,[x+offset,.4,z],[.12,.93,.12]);
  }
  group.add(workshop.build('茶亭外檐与榫卯廊台'));
  return litPaper.uniforms.warmth.value as T.Color;
}

export function buildDeckAndLamp(group:T.Group){
  const wood=surfaceMaterial('deck'),stone=new T.MeshStandardMaterial({color:'#687a7d',roughness:.97,emissive:'#54616a',emissiveIntensity:.46});
  wood.roughness=.58;wood.emissive.set('#2b211a');wood.emissiveIntensity=.53;
  const snow=new T.MeshStandardMaterial({color:'#c4d1d3',emissive:'#71818e',emissiveIntensity:.53,roughness:.93});
  const warm=new T.MeshBasicMaterial({color:new T.Color().setRGB(1.65,.54,.105)});
  const w=new Workshop();
  for(let i=0;i<8;i++)w.box('抛光宽板檐廊',wood,[0,-.11,-5.03-i*.21],[12.18,.17,.203]);
  for(const x of [-5.77,5.77])w.box('侧廊木步道',wood,[x,-.12,0],[.81,.19,10.4]);
  w.box('后檐木台',wood,[0,-.13,5.34],[12.24,.18,.68]);
  w.box('石砌茶亭基座',stone,[0,-.59,0],[11.85,.82,10.9]);
  for(let i=0;i<7;i++){
    w.box('青石阶踏步',stone,[3.77+.20*i,-.19-i*.082,-6.36-i*.52],[1.34,.28,.57],[0,-.21,0]);
  }
  const x=-3.5,z=-9.37;
  for(const dx of [-.29,.29])for(const dz of [-.21,.21])
    w.drum('雪见灯笼石足',stone,[x+dx,-.18,z+dz],.115,.146,.68,[0,0,0],8);
  w.drum('中台',stone,[x,.18,z],.45,.5,.13,[0,Math.PI/8,0],8);
  w.box('火袋琥珀灯',warm,[x,.48,z],[.46,.49,.46]);
  for(const dx of [-.27,.27])for(const dz of [-.27,.27])
    w.box('火袋石柱',stone,[x+dx,.51,z+dz],[.11,.57,.11]);
  w.drum('雪见灯笠',stone,[x,.88,z],.22,.71,.32,[0,.22,0],8);
  w.drum('积雪帽檐',snow,[x,1.01,z],.19,.62,.18,[0,.22,0],8);
  w.oval('宝珠',snow,[x,1.20,z],[.12,.17,.12],[0,0,0],10);
  group.add(w.build('木廊石级雪见灯笼'));
}
