import * as T from 'three';
import { seededRandom } from '../../engine/geometry';
import { valleyFloor } from './landscape-forest';

function grain(x: number, z: number) {
  let n = Math.imul(x,374761393) + Math.imul(z,668265263);
  n = Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
}
function noise(x: number, z: number) {
  const i = Math.floor(x), j = Math.floor(z), fx = x-i, fz=z-j;
  const u=fx*fx*(3-2*fx), v=fz*fz*(3-2*fz);
  return (1-u)*((1-v)*grain(i,j) + v*grain(i,j+1)) + u*((1-v)*grain(i+1,j)+v*grain(i+1,j+1));
}
function elevation(x: number, z: number) {
  const r=Math.hypot(x,z), a=Math.atan2(z,x);
  const base=valleyFloor(x)+noise(x*.10,z*.10)*.63-.4;
  const foot=50+6*Math.sin(3*a+.7);
  if (r<foot) return base;
  const fault = 86 + 7*Math.sin(9*a+.7)+6*Math.sin(4*a-1.8);
  const spur = noise(x*.065,z*.065) + .44*noise(x*.15,z*.15);
  const cleft = Math.abs(noise(x*.105+2,z*.105)*2-1);
  const summit = 25 + 11*noise(x*.027,z*.027) + 9*Math.sin(3*a+2) + 8*Math.pow(Math.abs(Math.sin(5*a-1)),3);
  const near = Math.max(0,1-Math.abs(r-fault)/(30+8*spur));
  const far = Math.max(0,1-Math.abs(r-(129+7*Math.cos(5*a)))/34);
  const crest = Math.max(near*summit,far*(33+11*Math.sin(7*a)));
  return base + .82*Math.max(0,crest + (spur-.68)*14 - cleft*4.2)*Math.min(1,(r-foot)/8);
}

function noiseMap() {
  const size=128, data=new Uint8Array(size*size);
  const rand=seededRandom(1984);
  for(let i=0;i<data.length;i++)data[i]=Math.floor(rand()*256);
  const map=new T.DataTexture(data,size,size,T.RedFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

function createStars() {
  const c=document.createElement('canvas');c.width=2048;c.height=512;
  const g=c.getContext('2d')!, rand=seededRandom(3870);
  g.fillStyle='black';g.fillRect(0,0,c.width,c.height);
  for(let i=0;i<2600;i++) {
    const x=rand()*c.width,y=rand()*c.height, v=rand();
    const radius=.25+.62*v*v + (i%73===0?.37:0);
    g.fillStyle=`rgba(205,220,234,${.26+v*.71})`;
    g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.fill();
  }
  const map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function createRanges(time:{value:number}, leap:{value:number}, exterior:{value:number}, snowfall:{value:number}, celebration:{value:number}) {
  const group=new T.Group(); group.name='Moonlit alpine cirque';
  const detail=noiseMap(), stars=createStars();
  const skyMaterial=new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, uniforms:{detail:{value:detail},stars:{value:stars},clock:time,leap,snowfall,celebration},
    vertexShader:`varying vec3 direction; void main(){ direction=position;
      vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,
    fragmentShader:`uniform sampler2D detail,stars; uniform float clock,leap,snowfall,celebration; varying vec3 direction;
    void main(){
      vec3 d=normalize(direction);
      vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);
      float height=clamp(d.y,0.,1.);
      vec3 sky=mix(vec3(.030,.055,.097),vec3(.0029,.009,.021),smoothstep(-.05,.54,height));
      float haze=texture2D(detail,uv*vec2(2.,3.)).r*.55+texture2D(detail,uv*vec2(7.,14.)).r*.29+texture2D(detail,uv*43.).r*.16;
      sky+=vec3(.012,.018,.028)*(haze-.36)*smoothstep(-.10,.12,d.y);
      float field=texture2D(stars,vec2(uv.x,(uv.y-.43)*2.9)).r;
      sky+=vec3(.56,.69,.80)*field*smoothstep(-.02,.26,d.y);
      float a=atan(d.z,d.x), wander=clock*.026;
      float row=.38+.075*sin(a*3.+wander)+.034*sin(a*8.-wander*.7);
      float above=d.y-row;
      float fibers=.20+.80*texture2D(detail,vec2(uv.x*4.5+sin(d.y*5.)*.020+wander*.018,.71)).r;
      float arc=exp(-abs(above)*23.)*smoothstep(-.07,.015,above)*fibers;
      float upper=exp(-abs(above-.08)*12.)*smoothstep(-.01,.07,above)*pow(fibers,3.5);
      vec3 curtain=mix(vec3(.043,.235,.165),vec3(.030,.164,.190),.5+.5*sin(a*4.));
      // A lower fold can be seen between the window valance and the near ridgeline.
      float foldHeight=.19+.044*sin(2.*a-.85+wander*.3)+.025*cos(5.*a+wander*.24);
      float fold=d.y-foldHeight;
      float lower=exp(-abs(fold-.016)*25.)*smoothstep(-.042,.012,fold);
      float pleats=texture2D(detail,vec2(uv.x*1.9+.026*sin(d.y*4.+a),.34)).r;
      float foldFace=cos(a-1.65);
      float folds=lower*(.28+.72*pleats)*(.45+.55*foldFace*foldFace);
      vec3 aurora=(curtain*arc+mix(curtain,vec3(.247,.276,.161),.27)*upper)*(.68+.32*cos(a*3.));
      aurora+=vec3(.028,.168,.111)*folds;
      sky+=aurora*(.85+.42*leap+.27*celebration-.16*snowfall);
      vec3 moonDirection=normalize(vec3(.66,.255,-.95));
      float dist=length(d-moonDirection);
      float disk=1.-smoothstep(.0182,.0192,dist);
      float craters=texture2D(detail,d.xz*3.).r*.43+texture2D(detail,d.xz*12.).r*.57;
      sky+=vec3(.30,.38,.53)*exp(-dist*68.)+vec3(.94,1.17,1.45)*disk*(.77+craters*.23);
      gl_FragColor=vec4(max(sky,0.),1.);
    }`
  });
  const skyGeometry=new T.SphereGeometry(1,48,24);
  const sky=new T.Mesh(skyGeometry,skyMaterial);
  sky.frustumCulled=false;sky.renderOrder=8;sky.name='Auroral curtains and moon';
  group.add(sky);

  const segments=176;
  const radii=[.01,6,12,20,30,40,46,52];
  for(let r=56;r<=158;r+=3.2) radii.push(r);
  const xyz:number[]=[],indices:number[]=[];
  for(let j=0;j<radii.length;j++)for(let i=0;i<segments;i++) {
    const a=(i+(j%2)*.46)/segments*Math.PI*2, r=radii[j];
    const x=r*Math.cos(a),z=r*Math.sin(a);
    xyz.push(x,elevation(x,z),z);
    if(j) {
      const q=j*segments+i, next=j*segments+(i+1)%segments;
      indices.push(q-segments,next-segments,q, next-segments,next,q);
    }
  }
  const groundGeometry=new T.BufferGeometry();
  groundGeometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));groundGeometry.setIndex(indices);groundGeometry.computeVertexNormals();
  const groundMaterial=new T.ShaderMaterial({
    uniforms:{detail:{value:detail},exterior},
    vertexShader:`varying vec3 p;varying vec3 n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D detail; uniform float exterior; varying vec3 p;varying vec3 n;
      void main(){
        vec3 norm=normalize(n);vec3 facing=normalize(vec3(-.66,.74,-.23));
        // Broad snow aprons gather between long, exposed buttresses. Fine
        // rock grain only modulates reflectance; it never decides snow cover.
        vec2 rockUV=vec2(p.x*.54+p.z*.76,p.y*.79+p.z*.15);
        float basin=texture2D(detail,rockUV*.0012).r;
        float fold=texture2D(detail,rockUV*vec2(.0035,.00069)).r;
        float band=texture2D(detail,rockUV*vec2(.0011,.013)).r;
        float grit=texture2D(detail,rockUV*.029).r;
        float flank=clamp(dot(norm,facing),0.,1.);
        float slope=norm.y+norm.x*.14;
        float snow=smoothstep(.58,.89,slope+(basin-.46)*.38 + (fold-.5)*.32);
        float alp=smoothstep(-4.,7.,p.y);
        vec3 ice=mix(vec3(.025,.048,.079),vec3(.111,.160,.222),flank)*(.82+.25*basin);
        vec3 slate=mix(vec3(.008,.016,.028),vec3(.040,.064,.088),flank)*(.75+.32*band+.11*grit);
        vec3 rock=mix(slate,ice,snow);
        // Wind-scoured bare ribs separate strings of brighter snow pockets.
        // Domain warping bends the discontinuous deposits down the gullies.
        vec2 chute=vec2(p.x*.0052+p.z*.0038,p.y*.0018+p.z*.00071);
        chute.x += (basin-.5)*.031 + (fold-.5)*.011;
        float pockets=texture2D(detail,chute).r;
        float broken=texture2D(detail,chute*2.71+vec2(.23,.41)).r;
        float chips=texture2D(detail,rockUV*vec2(.024,.008)).r;
        float cover=smoothstep(.51,.65,pockets*.56+broken*.27+chips*.17+(slope-.65)*.23);
        float bedrock=smoothstep(.62,.76,.64*pockets+.36*broken)*(1.-smoothstep(.53,.84,slope));
        rock*=1.-.19*bedrock;
        rock+=vec3(.065,.086,.112)*cover*(.46+.69*flank)*smoothstep(-1.,10.,p.y);

        float drift=texture2D(detail,p.xz*vec2(.0019,.0012)).r;
        float ripple=texture2D(detail,p.xz*vec2(.004,.012)).r;
        vec3 valley=mix(vec3(.036,.065,.105),vec3(.094,.141,.199),.76*drift+.24*ripple);
        float channel=p.x-8.*sin(p.z*.040+.9)-3.*cos(p.z*.109);
        float stream=1.-smoothstep(1.4,2.9,abs(channel)+drift*.65);
        float iceVeins=pow(1.-abs(ripple-.54),12.);
        valley=mix(valley,vec3(.016,.039,.066)+vec3(.019,.037,.047)*iceVeins,stream*.84);
        valley*=.77+.23*smoothstep(1.,10.,abs(p.x));
        rock=mix(valley,rock,alp);
        float fog=smoothstep(45.,160.,distance(cameraPosition,p))*.18;
        rock=mix(rock,vec3(.051,.080,.118),fog);
        // Moonlit suspended powder between the glazing and the valley floor.
        float bankAir=(1.-exterior)*(1.-smoothstep(-1.,12.,p.y))*.35;
        gl_FragColor=vec4(mix(rock,vec3(.097,.147,.195),bankAir),1.);
      }`
  });
  const land=new T.Mesh(groundGeometry,groundMaterial);land.name='Granite cirque, hanging snowfields and glacial valley';group.add(land);
  return {group,dispose(){detail.dispose();stars.dispose();skyGeometry.dispose();skyMaterial.dispose();groundGeometry.dispose();groundMaterial.dispose();}};
}
