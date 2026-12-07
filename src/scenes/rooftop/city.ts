import * as T from 'three';
import { seededRandom, disposeGeometryTree } from '../../engine/geometry';
import { cityAtlas, cityTiles as tile, uvTile } from './city-atlas';
import { citySky } from './city-sky';

type V=[number,number,number];
type UV=[number,number];
const up:V=[0,1,0],road=-8.7,waterLevel=-9.42;
const riverCenter=(z:number)=>12.9+3.1*Math.sin(z*.069+.5)+1.9*Math.sin(z*.12);
const riverWidth=(z:number)=>5.3+.7*Math.cos(z*.077);

class Masonry {
  private points:number[]=[];private coords:number[]=[];private tints:number[]=[];private indices:number[]=[];
  private vertex(p:V,t:number,uv:UV,tint:number){
    this.points.push(...p);this.coords.push(...uvTile(t,...uv));this.tints.push(tint,tint,tint);return this.points.length/3-1;
  }
  quad(a:V,b:V,c:V,d:V,t:number,shade=1,range:[number,number,number,number]=[0,0,1,1]){
    const [u,v,U,V]=range;
    const i=this.vertex(a,t,[u,v],shade);this.vertex(b,t,[U,v],shade);this.vertex(c,t,[U,V],shade);this.vertex(d,t,[u,V],shade);
    this.indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  tri(a:V,b:V,c:V,t:number,shade=1){
    const i=this.vertex(a,t,[0,0],shade);this.vertex(b,t,[1,0],shade);this.vertex(c,t,[.5,1],shade);this.indices.push(i,i+1,i+2);
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,wall:number,top=wall,shade=1){
    const l=x-w/2,r=x+w/2,b=y+h,n=z-d/2,s=z+d/2;
    this.quad([l,y,s],[r,y,s],[r,b,s],[l,b,s],wall,shade);
    this.quad([r,y,n],[l,y,n],[l,b,n],[r,b,n],wall,shade*.86);
    this.quad([r,y,s],[r,y,n],[r,b,n],[r,b,s],wall,shade*.94);
    this.quad([l,y,n],[l,y,s],[l,b,s],[l,b,n],wall,shade*.85);
    this.quad([l,b,s],[r,b,s],[r,b,n],[l,b,n],top,shade);
  }
  roof(x:number,y:number,z:number,w:number,d:number,h:number,roofTile:number,gableTile=tile.gable){
    const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
    this.quad([l,y,s],[r,y,s],[r,y+h,z],[l,y+h,z],roofTile,.96);
    this.quad([r,y,n],[l,y,n],[l,y+h,z],[r,y+h,z],roofTile,.80);
    this.tri([r,y,s],[r,y,n],[r,y+h,z],gableTile,.88);
    this.tri([l,y,n],[l,y,s],[l,y+h,z],gableTile,.77);
  }
  hips(x:number,y:number,z:number,w:number,d:number,h:number,t:number){
    const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2,hip=w*.26,Y=y+h;
    this.quad([l,y,s],[r,y,s],[r-hip,Y,z],[l+hip,Y,z],t);
    this.quad([r,y,n],[l,y,n],[l+hip,Y,z],[r-hip,Y,z],t,.80);
    this.tri([r,y,s],[r,y,n],[r-hip,Y,z],t,.83);
    this.tri([l,y,n],[l,y,s],[l+hip,Y,z],t,.77);
  }
  /** Polygon column also supplies tapered stone buttresses and the copper steeple. */
  shaft(x:number,y:number,z:number,r:number,R:number,h:number,sides:number,t:number,phase=0,shade=1){
    for(let k=0;k<sides;k++){
      const a=phase+Math.PI*2*k/sides,b=phase+Math.PI*2*(k+1)/sides;
      this.quad([x+Math.sin(a)*r,y,z+Math.cos(a)*r],[x+Math.sin(b)*r,y,z+Math.cos(b)*r],
        [x+Math.sin(b)*R,y+h,z+Math.cos(b)*R],[x+Math.sin(a)*R,y+h,z+Math.cos(a)*R],t,shade);
    }
  }
  branch(a:V,b:V,r:number,t:number){
    const d=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const x=new T.Vector3().crossVectors(d,new T.Vector3(...up));
    if(x.lengthSq()<.001)x.set(1,0,0);else x.normalize();
    const z=new T.Vector3().crossVectors(d,x).normalize();
    const corner=(p:V,angle:number,rad:number):V=>[p[0]+rad*(x.x*Math.cos(angle)+z.x*Math.sin(angle)),
      p[1]+rad*(x.y*Math.cos(angle)+z.y*Math.sin(angle)),p[2]+rad*(x.z*Math.cos(angle)+z.z*Math.sin(angle))];
    if(r<=.026){
      this.quad(corner(a,0,r),corner(a,Math.PI,r),corner(b,Math.PI,r*.68),corner(b,0,r*.68),t);
      return;
    }
    for(let k=0;k<3;k++){const a0=k*Math.PI*2/3,a1=(k+1)*Math.PI*2/3;
      this.quad(corner(a,a0,r),corner(a,a1,r),corner(b,a1,r*.68),corner(b,a0,r*.68),t);}
  }
  geometry(){
    const g=new T.BufferGeometry();
    for(const [name,data,size] of [['position',this.points,3],['uv',this.coords,2],['color',this.tints,3]] as const)
      g.setAttribute(name,new T.Float32BufferAttribute(data,size));
    g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
}

function houseTemplate(style:number,distant=false){
  const m=new Masonry(),wall=style%4,roof=style%2?tile.slate:tile.red;
  const h=1,d=1,rise=[.33,.39,.43,.32][style];
  m.box(0,0,0,1,h,d,wall,tile.stone);
  if(!distant)m.box(0,.975,0,1.035,.03,1.045,tile.carved,tile.snow);
  if(style===2){
    m.hips(0,1,0,1.07,1.065,rise,roof);
  }else if(style===3){
    const h0=.22;
    for(const side of [-1,1]){
      const a:V=[-.525,1,side*.529],b:V=[.525,1,side*.529],c:V=[.48,1+h0,side*.34],d:V=[-.48,1+h0,side*.34];
      m.quad(a,b,c,d,roof);m.tri([side*.525,1,-.529],[side*.525,1,.529],[side*.48,1+h0,0],tile.gable);
    }
    m.hips(0,1+h0,0,.961,.685,rise-h0,roof);
  }else{
    m.roof(0,1,0,1.07,1.065,rise,roof);
  }
  if(!distant)m.box(0,1+rise-.01,0,style>1?.49:1.075,.013,.022,tile.snow);
  for(const side of distant?[1]:[1,-1]){
    // The dormer's front lies just below mid-slope; its side walls intersect the roof.
    const count=distant?1:style===0?2:style===2&&side<0?0:1;
    for(let j=0;j<count;j++){
      const x=(j-(count-1)/2)*.48,z=side*.34;
      m.box(x,1.07,z,.15,.135,.205,side===1||style===1?tile.dormer:tile.stone,tile.slate);
      // A hip cap slopes into the main roof, with a snowy leading cornice.
      m.roof(x,1.205,z,.181,.23,.057,roof,tile.stone);
    }
  }
  m.box(.29,1+rise*.55,-.08,.107,.25,.10,tile.stone);
  if(!distant)m.box(.29,1+rise*.55+.24,-.08,.127,.029,.12,tile.carved,tile.snow);
  if(style%2===0&&!distant){
    m.box(-.35,1+rise*.64,.04,.068,.19,.072,tile.stone);
    m.box(-.35,1+rise*.64+.18,.04,.084,.023,.094,tile.carved,tile.snow);
  }
  return m.geometry();
}

function towerArchitecture(){
  const a=new Masonry(),x=-11.7,z=-21;
  a.box(x,road,z,3.42,8.13,3.42,tile.carved);
  a.box(x,-.58,z,2.78,5.25,2.78,tile.carved);
  a.box(x,4.61,z,2.66,2.29,2.66,tile.carved);
  for(const [y,w,h] of [[-.72,3.6,.2],[-.52,3.3,.17],[2.13,3.07,.16],[4.42,3.0,.26],[4.68,2.88,.10],[6.79,2.99,.17],[6.93,2.77,.13]]){
    a.box(x,y,z,w,h,w,tile.carved,tile.snow);
  }
  const directions=[[0,1],[1,0],[0,-1],[-1,0]];
  for(const [dx,dz] of directions){
    const face=(distance:number,offset:number,y:number):V=>[x+dx*distance+dz*offset,y,z+dz*distance-dx*offset];
    for(const offset of [-.66,0,.66]){
      const w=.37,base=2.44,shoulder=3.66,tip=4.08,front=1.411;
      a.quad(face(front,offset-w/2,base),face(front,offset+w/2,base),face(front,offset+w/2,shoulder),face(front,offset-w/2,shoulder),tile.lantern,.62);
      a.tri(face(front,offset-w/2,shoulder),face(front,offset+w/2,shoulder),face(front,offset,tip),tile.lantern,.62);
      for(const sign of [-1,1]){
        a.branch(face(front+.015,offset+sign*w*.55,base-.08),face(front+.018,offset+sign*w*.55,shoulder),.047,tile.carved);
        a.branch(face(front+.018,offset+sign*w*.55,shoulder),face(front+.02,offset,tip+.045),.053,tile.carved);
      }
      a.branch(face(front+.012,offset,base),face(front+.012,offset,shoulder+.1),.026,tile.iron);
    }
    a.quad(face(1.344,-.76,5.03),face(1.344,.76,5.03),face(1.344,.76,6.55),face(1.344,-.76,6.55),tile.clock);
    // The cast bezel and spade hands stand proud of the dial, and survive the E drawing.
    for(let i=0;i<40;i++){
      const start=i*Math.PI/20,end=(i+1)*Math.PI/20,r=.720;
      a.branch(face(1.362,r*Math.cos(start),5.79+r*Math.sin(start)),
        face(1.362,r*Math.cos(end),5.79+r*Math.sin(end)),.018,tile.gold);
    }
    for(const [angle,h] of [[-.12,.445],[-.49,.295]])a.branch(face(1.368,0,5.79),face(1.368,Math.sin(angle)*h,5.79+Math.cos(angle)*h),.012,tile.iron);
    // Projected triangular pediment below each clock.
    a.tri(face(1.40,-1.08,4.75),face(1.40,1.08,4.75),face(1.40,0,5.06),tile.carved);
  }
  for(const dx of [-1,1])for(const dz of [-1,1]){
    const X=x+dx*1.48,Z=z+dz*1.48;
    a.box(X,road,Z,.77,6.9,.77,tile.carved);
    a.box(X,-1.84,Z,.58,4.24,.58,tile.carved);
    a.shaft(X,2.39,Z,.42,.25,.85,4,tile.slate,Math.PI/4);
    a.shaft(X,3.24,Z,.26,.0,.83,4,tile.slate,Math.PI/4);
    const xx=x+dx*1.18,zz=z+dz*1.18;
    a.shaft(xx,4.57,zz,.23,.21,2.55,6,tile.carved);
    a.shaft(xx,7.1,zz,.32,.14,.46,6,tile.carved);
    a.shaft(xx,7.56,zz,.18,.015,.85,6,tile.slate);
    a.shaft(xx,8.4,zz,.045,0,.19,5,tile.gold);
  }
  a.shaft(x,7.05,z,1.52,.77,.91,4,tile.slate,Math.PI/4);
  a.shaft(x,7.95,z,.76,.65,.73,8,tile.carved,Math.PI/8);
  a.shaft(x,8.65,z,.82,.31,1.03,8,tile.slate,Math.PI/8);
  a.shaft(x,9.68,z,.31,.04,.87,8,tile.slate,Math.PI/8);
  a.shaft(x,10.54,z,.068,.008,.35,6,tile.gold);
  // A transept gives the silhouette a visible base among the neighbouring roofs.
  a.box(x-2.6,road,z-1.4,4.4,7.7,3.15,2);
  a.roof(x-2.6,-1.0,z-1.4,4.47,3.38,1.65,tile.slate);
  return a.geometry();
}

function bridge(a:Masonry,z:number){
  const x=riverCenter(z),half=riverWidth(z)+.8,span=(half-.64)/2;
  const segments=z===-31?8:12;
  const crown=(dx:number)=>waterLevel+2.25+.42*(1-Math.pow(dx/half,2));
  for(const dz of [-.85,.85]){
    const Z=z+dz;
    for(const side of [-1,1]){
      const cx=x+side*half/2;
      for(let k=0;k<segments;k++){
        const arc=(i:number,r:number)=>{const ang=i*Math.PI/segments;return [cx+Math.cos(ang)*r,waterLevel+.24+Math.sin(ang)*r*.56] as const;};
        const [ax,ay]=arc(k,span),[bx,by]=arc(k+1,span),[Ax,Ay]=arc(k,span+.24),[Bx,By]=arc(k+1,span+.24);
        const face=(v0:V,v1:V,v2:V,v3:V,t:number,s=1)=>{
          if(dz>0)a.quad(v3,v2,v1,v0,t,s);else a.quad(v0,v1,v2,v3,t,s);
        };
        face([Ax,Ay,Z],[Bx,By,Z],[Bx,crown(Bx-x),Z],[Ax,crown(Ax-x),Z],tile.stone);
        face([ax,ay,Z+Math.sign(dz)*.018],[bx,by,Z+Math.sign(dz)*.018],[Bx,By,Z+Math.sign(dz)*.018],[Ax,Ay,Z+Math.sign(dz)*.018],tile.carved,k%3===0?.71:.97);
        if(dz>0)a.quad([ax,ay,z-.85],[bx,by,z-.85],[bx,by,z+.85],[ax,ay,z+.85],tile.stone,.52);
      }
    }
    for(let j=0;j<24;j++){const l=x-half+j*half/12,r=l+half/12+.012,h=crown((l+r)*.5-x);
      a.box((l+r)/2,h,Z,r-l,.115,.17,tile.carved,tile.snow);
      a.box((l+r)/2,h+.59,Z,r-l,.087,.115,tile.carved,tile.snow);
      a.box((l+r)/2,h+.075,Z,.094,.52,.09,tile.iron);
      if(j%6===0)a.box(l,h,Z,.21,.72,.21,tile.carved,tile.snow);
      if(dz>0)a.quad([l,h,z+.85],[r,h,z+.85],[r,h,z-.85],[l,h,z-.85],tile.quay);
    }
  }
  for(const i of [-1,0,1]){
    const X=x+half*i,deck=crown(half*i);
    a.box(X,waterLevel-.08,z,.66,deck-waterLevel+.08,1.71,tile.stone);
    for(const sign of [-1,1]){
      const Z=z+sign*.87;
      // Cutwaters peel the current away from the springing of each arch.
      a.shaft(X,waterLevel-.09,Z,.46,.39,.96,4,tile.quay);
      a.shaft(X,waterLevel+.87,Z,.44,.045,.53,4,tile.carved);
      a.box(X,deck-.20,Z,.54,.15,.23,tile.carved,tile.snow);
      a.box(X,deck-.85,Z,.34,.64,.12,tile.carved);
    }
    if(i===0)continue;
    const end=X+i*3.35,lo=road+.15,hi=deck+.02;
    a.quad([X,hi,z+.85],[end,lo,z+.85],[end,lo,z-.85],[X,hi,z-.85],tile.quay);
    for(const side of [-1,1]){
      const Z=z+side*.85;
      a.quad([X,road-.03,Z],[end,road-.03,Z],[end,lo,Z],[X,hi,Z],tile.stone);
      for(let k=0;k<6;k++){
        const u=k/6,v=(k+1)/6,A=X+(end-X)*u,B=X+(end-X)*v;
        const Y=hi+(lo-hi)*u,H=hi+(lo-hi)*v;
        a.quad([A,Y+.36,Z],[B,H+.36,Z],[B,H+.46,Z],[A,Y+.46,Z],tile.carved);
        a.box(A,Y,Z,.083,.42,.081,tile.iron);
      }
    }
  }
}

function riverScene(){
  const a=new Masonry(),water=new Masonry(),rng=seededRandom(964);
  for(let z=-90;z<91;z+=2){
    const l=riverCenter(z)-riverWidth(z),r=riverCenter(z)+riverWidth(z);
    const L=riverCenter(z+2)-riverWidth(z+2),R=riverCenter(z+2)+riverWidth(z+2);
    water.quad([L,waterLevel,z+2],[R,waterLevel,z+2],[r,waterLevel,z],[l,waterLevel,z],tile.iron);
    for(const [X,Y,side] of [[l,L,-1],[r,R,1]]){
      a.quad([Y,waterLevel-.1,z+2],[X,waterLevel-.1,z],[X,road+.14,z],[Y,road+.14,z+2],tile.quay,.8);
      a.quad([Y,road+.15,z+2],[Y+side*.26,road+.15,z+2],[X+side*.26,road+.15,z],[X,road+.15,z],tile.snow);
      a.quad([Y+side*.26,road+.13,z+2],[Y+side*2.2,road+.13,z+2],[X+side*2.2,road+.13,z],[X+side*.26,road+.13,z],tile.quay,.91);
      a.quad([Y+side*2.2,road+.08,z+2],[Y+side*5.2,road+.08,z+2],[X+side*5.2,road+.08,z],[X+side*2.2,road+.08,z],tile.quay,.72);
      a.quad([Y+side*5.2,road,z+2],[side*100,road,z+2],[side*100,road,z],[X+side*5.2,road,z],tile.iron,.51);
    }
  }
  for(const z of [-8,-31,19])bridge(a,z);
  function lamp(x:number,y:number,z:number){
    const far=Math.hypot(x,z)>29;
    if(!far)a.shaft(x,y,z,.14,.10,.26,5,tile.iron);
    a.shaft(x,y+(far?0:.26),z,.08,.045,far?1.7:1.44,4,tile.iron);
    if(!far)a.shaft(x,y+1.69,z,.09,.17,.08,4,tile.iron,Math.PI/4);
    a.shaft(x,y+1.77,z,.145,.191,.31,4,tile.lantern,Math.PI/4);
    if(!far)for(const dx of [-1,1])for(const dz of [-1,1])
      a.branch([x+dx*.102,y+1.77,z+dz*.102],[x+dx*.135,y+2.08,z+dz*.135],.012,tile.iron);
    a.shaft(x,y+2.08,z,.22,.045,.15,4,tile.iron,Math.PI/4);
    if(!far)a.shaft(x,y+2.23,z,.039,.0,.085,4,tile.gold);
  }
  for(let z=-57;z<=46;z+=6.1){
    for(const side of [-1,1]){
      const x=riverCenter(z)+side*(riverWidth(z)+.46);lamp(x,road+.14,z);
      if(Math.abs(z+8)<3 || Math.abs(z+31)<3 || Math.abs(z-19)<3)continue;
      const X=x+side*.72,Z=z+.91,h=1.4+rng()*.7;
      a.shaft(X,road,Z,.115,.044,h,5,tile.iron);
      for(let k=0;k<(Math.abs(z)<28?6:4);k++){const az=k*2.399+rng(),sz=.46+rng()*.61;
        const p:V=[X,road+h*(.51+rng()*.38),Z];
        const q:V=[X+Math.sin(az)*sz,road+h+.5+rng()*.55,Z+Math.cos(az)*sz];
        a.branch(p,q,.052,tile.iron);
        const tip:V=[q[0]+Math.sin(az+.6)*.46,q[1]+.52+rng()*.47,q[2]+Math.cos(az+.6)*.48];
        a.branch(q,tip,.024,tile.snow);
        a.branch(tip,[tip[0]+.26*Math.sin(az+.31),tip[1]+.33,tip[2]+.34*Math.cos(az+.31)],.014,tile.snow);
        if(k%2===0)a.branch(tip,[tip[0]-.23*Math.sin(az+1.),tip[1]+.25,tip[2]-.23*Math.cos(az+1.)],.012,tile.iron);
        a.branch(q,[q[0]+Math.sin(az-.8)*.39,q[1]+.52,q[2]+Math.cos(az-.8)*.32],.021,tile.iron);
      }
    }
  }
  for(const z of [-8,-31,19])for(const dx of [-1,0,1])for(const dz of [-.85,.85])
    lamp(riverCenter(z)+dx*(riverWidth(z)+.8),waterLevel+2.33+.43*(1-dx*dx),z+dz);
  return {embankments:a.geometry(),water:water.geometry()};
}

function canalMaterial(){
  return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:{value:0}},vertexShader:`
    varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`varying vec3 w;uniform float time;
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    float river(float z){return 12.9+3.1*sin(z*.069+.5)+1.9*sin(z*.12);}
    float lampStreak(vec2 lamp,float height,float ripple){
      vec2 eye=cameraPosition.xz;
      vec2 reflected=mix(lamp,eye,height/(height+max(cameraPosition.y+9.42,.5)));
      vec2 axis=normalize(eye-lamp+vec2(.0001));
      vec2 q=w.xz-reflected;
      float lengthwise=dot(q,axis);
      float lateral=dot(q,vec2(-axis.y,axis.x))+.12*ripple;
      float spread=.15+.044*abs(lengthwise);
      return exp(-abs(lengthwise)*.48)*exp(-lateral*lateral/(spread*spread));
    }
    void main(){
      float width=5.3+.7*cos(w.z*.077),u=(w.x-river(w.z))/width;
      float sx=sin(w.z*13.+w.x*2.1+time*.78)+sin(w.z*18.7-w.x*3.2-time*.57);
      float grain=hash(floor(vec2(w.x*5.,w.z*15.+.35*time)));
      float wave=.5+.25*sx,shimmer=pow(wave,2.7)*smoothstep(.23,.79,grain);
      float zLamp=mod(w.z+57.+3.05,6.1)-3.05;
      float pools=exp(-max(abs(zLamp+.38*sx)-.09,0.)*2.6)*pow(abs(u),1.5);
      float front=exp(-abs(w.z+7.)*.33)*exp(-abs(abs(u)-.78+.065*sx)*5.);
      float eddy=.5+.5*sin(w.z*.76+w.x*1.65+sin(w.z*.91+w.x*1.2));
      vec3 ink=mix(vec3(.009,.021,.034),vec3(.018,.043,.062),.65*eddy+.35*wave);
      float reflections=0.;
      float nearQuay=-57.+6.1*floor((w.z+57.)/6.1+.5);
      for(int s=-1;s<=1;s++){
        float Z=nearQuay+float(s)*6.1,W=5.3+.7*cos(Z*.077)+.46;
        reflections+=lampStreak(vec2(river(Z)-W,Z),2.84,sx);
        reflections+=lampStreak(vec2(river(Z)+W,Z),2.84,sx);
      }
      float bridgeZ=abs(w.z-19.)<abs(w.z+8.)?19.:-8.;
      if(abs(w.z+31.)<abs(w.z-bridgeZ))bridgeZ=-31.;
      float bridgeW=5.3+.7*cos(bridgeZ*.077)+.8;
      for(int k=-1;k<=1;k++){
        float X=river(bridgeZ)+float(k)*bridgeW;
        reflections+=1.17*lampStreak(vec2(X,bridgeZ+.85),4.35,sx);
        reflections+=.63*lampStreak(vec2(X,bridgeZ-.85),4.35,sx);
      }
      vec3 glint=vec3(1.00,.44,.095)*((pools+front)*.33*shimmer+reflections*(.035+2.5*shimmer));
      gl_FragColor=vec4(ink*.70+glint,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
}

export function buildCity(){
  const root=new T.Group();root.name='Snowy canal district and the midnight campanile';
  const atlas=cityAtlas();
  const material=new T.MeshStandardMaterial({...atlas,side:T.DoubleSide,vertexColors:true,roughness:.91,
    metalness:.045,emissive:0xffe9cf,emissiveIntensity:.31});
  const locations:Array<Array<{matrix:T.Matrix4,tint:number}>>=Array.from({length:16},()=>[]);
  const rng=seededRandom(7931),chimneys:number[]=[];
  const dummy=new T.Object3D(),swatch=new T.Color();
  for(let row=-8;row<=7;row++){
    for(let col=-9;col<=9;col++){
      const z=row*7.65+(rng()-.5)*1.75;
      const x=col*5.78+(row%2)*1.8+(rng()-.5)*1.18;
      if(Math.abs(x)<7.6 && Math.abs(z)<7.35 || Math.abs(x-riverCenter(z))<riverWidth(z)+2.85 ||
        Math.abs(x+11.7)<3.7&&Math.abs(z+21)<4.5 || Math.hypot(x,z)>66 || rng()<.082)continue;
      const distance=Math.hypot(x,z);
      const terrace=Math.max(0,distance-21)*.064+.93*Math.cos(x*.21+z*.11);
      const w=3.1+rng()*2.4,dep=3.5+rng()*3.18;
      const height=3.89+rng()*2.88+terrace;
      const style=Math.floor(rng()*4);
      const angle=((row*3+col+style)%4===0?Math.PI/2:0)+(rng()-.5)*.26;
      dummy.position.set(x+(rng()-.5)*.67,road-.04,z+(rng()-.5)*.82);dummy.scale.set(w,height,dep);dummy.rotation.set(0,angle,0);dummy.updateMatrix();
      const sector=(distance>32?2:0)+(z<-4?0:1);
      locations[sector*4+style].push({matrix:dummy.matrix.clone(),tint:.75+.25*rng()});
      if(distance<36&&rng()>.43){
        const p=new T.Vector3(.29,1+[.33,.39,.43,.32][style]*.55+.269,-.08).applyMatrix4(dummy.matrix);
        chimneys.push(p.x,p.y,p.z);
      }
    }
  }
  const archetypes=Array.from({length:8},(_,i)=>houseTemplate(i%4,i>=4));
  let dwellings=0;
  locations.forEach((batch,k)=>{
    if(!batch.length)return;
    const instances=new T.InstancedMesh(archetypes[k%4+(k>=8?4:0)],material,batch.length);
    batch.forEach(({matrix,tint},i)=>{instances.setMatrixAt(i,matrix);swatch.setRGB(tint*.96,tint,tint*1.02);instances.setColorAt(i,swatch);});
    dwellings+=batch.length;instances.name='Snow-loaded gables, slate dormers and arched window bays';
    instances.userData.wireframeMode='edges';instances.computeBoundingSphere();root.add(instances);
  });
  root.userData.buildingCount=dwellings;
  const foreground=new Masonry();
  // Lower, denser streets fade into the hills; these gables also close the canal's distant bend.
  for(const [radius,base,count] of [[62,-2.45,132],[76,-1.2,172],[94,.2,208]]){
    for(let i=0;i<count;i++){
      const a=2*Math.PI*(i+rng()*.53)/count,sa=Math.sin(a),ca=Math.cos(a);
      const radiusHere=radius+(rng()-.5)*5;
      const x=sa*radiusHere,z=ca*radiusHere,half=.85+rng()*1.2;
      const y=base+1.12*Math.cos(a*4.+radius*.07)+.98*Math.cos(a*7.2)+rng()*.98;
      const h=.62+rng()*1.35,style=i%4;
      const P=(u:number,v:number,depth:number):V=>[x+u*ca+depth*sa,v,z-u*sa+depth*ca];
      foreground.quad(P(half,y-4,0),P(-half,y-4,0),P(-half,y,0),P(half,y,0),style,.73);
      foreground.quad(P(half,y,0),P(-half,y,0),P(-half*.9,y+h,.92),P(half*.9,y+h,.92),i%3===0?tile.red:tile.slate,.76);
      if(i%5===0){
        foreground.tri(P(-half*.46,y+.04,-.035),P(-half*.07,y+.04,-.035),P(-half*.28,y+h*.92,-.035),tile.stone,.76);
        foreground.quad(P(half*.6,y+h*.7,.76),P(half*.43,y+h*.7,.76),P(half*.43,y+h+.29,.76),P(half*.6,y+h+.29,.76),tile.stone,.76);
      }
    }
  }
  // Domes, lanterns and flèches break the horizontal line of terraced roofs.
  for(const [x,z,h,r] of [[-31,-41,2.3,1.7],[17,-53,3,1.5],[-46,-18,1.5,1.38],[44,7,1.2,1.25],[10,50,1.7,1.58]]){
    foreground.shaft(x,-2,z,r*.88,r*.88,h+2.0,8,tile.carved);
    foreground.shaft(x,h,z,r*.93,r,.32,12,tile.carved);
    foreground.shaft(x,h+.32,z,r,r*.88,.72,12,tile.iron);
    foreground.shaft(x,h+1.04,z,r*.88,r*.39,.77,12,tile.iron);
    foreground.shaft(x,h+1.81,z,r*.39,r*.19,.24,8,tile.carved);
    foreground.shaft(x,h+2.05,z,r*.14,r*.14,.52,6,tile.lantern);
    foreground.shaft(x,h+2.57,z,r*.22,0,.61,6,tile.iron);
  }
  foreground.box(0,road,0,9.58,-road-.20,8.62,3,tile.quay);
  for(const [y,w,h,d] of [[-.72,9.75,.10,8.8],[-.61,9.85,.12,8.9],[-.46,9.94,.14,9.02],[-.32,9.96,.18,9.04],[-3.30,9.75,.13,8.83],[-6.16,9.7,.13,8.8]]){
    foreground.box(0,y,0,w,h,d,tile.carved,tile.snow);
  }
  for(const dx of [-1,1])for(const dz of [-1,1]){
    foreground.box(dx*4.69,road,dz*4.22,.32,-road-.31,.34,tile.carved);
    for(let j=0;j<10;j++)foreground.box(dx*4.7,-.96-j*.76,dz*4.22,.39,.14,.41,tile.carved,tile.snow);
  }
  // The terrace stands on a full, windowed old theatre, including the canal-facing return.
  const facades=new T.Mesh(foreground.geometry(),material);facades.name='Carved cornice and warm arched theatre windows';root.add(facades);
  const towerMaterial=material.clone();towerMaterial.emissiveIntensity=.90;
  const tower=new T.Mesh(towerArchitecture(),towerMaterial);tower.name='Four-face Gothic campanile';root.add(tower);
  const river=riverScene(),banks=new T.Mesh(river.embankments,material),surfaceMaterial=canalMaterial(),water=new T.Mesh(river.water,surfaceMaterial);
  banks.name='Twin-span masonry bridges, riverside trees, parapets and lamps';water.name='Canal with broken gold lamp reflections';water.userData.wireframeMode='skip';
  root.add(banks,water);
  const sky=citySky(chimneys);root.add(sky.root);
  let party=false,newYear=false,meteor=false,exterior=false;
  return {root,tower,update(_dt:number,elapsed:number){
    surfaceMaterial.uniforms.time.value=elapsed;sky.update(elapsed,party||newYear||exterior?1:0,meteor);
  },setCelebration(value:boolean){party=value;},setMeteorShower(value:boolean){meteor=value;},
  setExterior(value:boolean){exterior=value;},setNewYearMode(value:boolean){newYear=value;towerMaterial.emissiveIntensity=value?1.15:.90;},
  dispose(){root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();});disposeGeometryTree(root);root.removeFromParent();}};
}
