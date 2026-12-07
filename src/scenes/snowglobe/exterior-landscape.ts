import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

const tau=Math.PI*2;
const clamp=T.MathUtils.clamp;

function pineAtlas() {
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=768;
  const g=canvas.getContext('2d')!, random=seededRandom(119);
  const axis=(y:number)=>254+6*Math.sin(y*.006);
  g.fillStyle='#453c32';
  g.beginPath();g.moveTo(axis(17),17);g.lineTo(axis(728)+7,729);g.lineTo(axis(728)-6,729);g.fill();
  for(let i=0;i<60;i++) {
    const y=45+random()*682;
    g.strokeStyle=random()>.5?'#b7b4a2':'#685947';g.lineWidth=1+random()*2;
    g.beginPath();g.moveTo(axis(y)-2,y);g.lineTo(axis(y)-2,y+random()*13+1);g.stroke();
  }
  // Build the lower, rear whorls first. Each individual limb bears drooping secondary
  // sprays. Snow lies on the upper needles and breaks at the tips.
  for(let tier=23;tier>=0;tier--){
    const h=tier/23,y=26+638*h;
    const maxWidth=10+205*Math.pow(h,.80);
    for(let j=0;j<9;j++){
      const angle=j*tau/9+tier*2.39996;
      const dx=Math.cos(angle)*maxWidth*(.74+random()*.29);
      const dy=(28+43*h)*(1+.55*Math.sin(angle));
      const x0=axis(y), x1=x0+dx, y1=y+dy;
      const cpX=x0+dx*.54, cpY=y+dy*.83;
      const behind=Math.sin(angle)<0;
      g.beginPath();g.moveTo(x0,y);g.quadraticCurveTo(cpX,cpY,x1,y1);
      g.strokeStyle=behind?'#182f37':'#415653';g.lineWidth=3+h*3;g.stroke();
      const sprays=10+Math.floor(7*h);
      for(let k=0;k<sprays;k++){
        const f=(k+.30*random())/sprays;
        const px=x0+dx*f,py=(1-f)*(1-f)*y+2*f*(1-f)*cpY+f*f*y1;
        const length=(9+18*h)*(1-.56*f)*(.72+random()*.62),sgn=dx<0?-1:1;
        for(let n=0;n<5;n++){
          const xx=px+sgn*(n*.12+.24)*length, yy=py+length*(.79+.47*random());
          g.beginPath();g.moveTo(px-sgn*2,py-3);g.lineTo(xx,yy);g.lineTo(px+sgn*(5+length*.24),py+2);g.closePath();
          const hue=Math.round(behind?29+random()*14:44+random()*17);
          g.fillStyle='rgb('+hue*.75+','+(hue+15)+','+(hue+17)+')';g.fill();
        }
        if(random()<.10)continue;
        const ww=(3+7*h)*(1-f*.58)*(.6+random()*.8);
        g.beginPath();g.moveTo(px-sgn*ww,py+2);
        g.quadraticCurveTo(px,py-ww*1.2,px+sgn*ww*1.7,py+1);
        g.lineTo(px+sgn*ww*2.1,py+ww*.66);
        g.quadraticCurveTo(px+sgn*ww,py+ww*.45,px-sgn*ww,py+2);
        const light=Math.round((behind?123:167)+random()*52);
        g.fillStyle='rgb('+Math.round(light*.84)+','+Math.round(light*.95)+','+light+')';g.fill();
        if(!behind&&random()<.44){g.fillStyle='#e2e5df';g.fillRect(px,py-ww*.51,ww,.9);}
      }
    }
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture;
}

function firStand(map:T.Texture,trees:number[][]) {
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  for(let k=0;k<3;k++){
    const a=k*Math.PI/3+.17;
    const x=Math.cos(a)*.36,z=Math.sin(a)*.36,b=k*4;
    pos.push(-x,-.03,-z,x,-.03,z,x,1.02,z,-x,1.02,-z);
    uv.push(0,0,1,0,1,1,0,1);idx.push(b,b+1,b+2,b,b+2,b+3);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
  const material=new T.MeshBasicMaterial({map,alphaTest:.32,side:T.DoubleSide});
  const pines=new T.InstancedMesh(geo,material,trees.length), dummy=new T.Object3D(),c=new T.Color();
  for(let i=0;i<trees.length;i++){
    const [x,y,z,height,spin,brightness]=trees[i];
    dummy.position.set(x,y,z);dummy.rotation.y=spin;const girth=height*(.85+.28*Math.sin(i*2.52));dummy.scale.set(girth,height,girth);
    dummy.updateMatrix();pines.setMatrixAt(i,dummy.matrix);pines.setColorAt(i,c.setRGB(brightness*.80,brightness*.91,brightness));
  }
  pines.name='Instanced snow-laden balsam firs';pines.userData.wireframeMode='sparse';
  return pines;
}

// A continuous pair of snow-covered banks joins the roots and the fieldstones.
// The two channels leave open water to the north window and the southern camera.
function bankSurface(x:number,z:number) {
  const r=Math.hypot(x,z);
  const edge=2.72+.39*Math.sin(z*.73)+.38*Math.cos(z*1.41+x*.34);
  const coast=T.MathUtils.smoothstep(Math.abs(x)-edge,-.20,1.45);
  const outskirts=T.MathUtils.smoothstep(r,3.7,5.6);
  const height=.60+.14*Math.cos(.91*z-.34*x)+.11*Math.sin(.98*x+.55*z);
  // Run the snow down into the ice before the perimeter, leaving no open sheet edges.
  const rim=1.-T.MathUtils.smoothstep(r,8.86,9.81);
  return -.40+coast*outskirts*height*rim;
}
function shoreMaterial(noise:T.Texture){
  const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{grain:{value:noise}},vertexShader:`
    varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,fragmentShader:`
    uniform sampler2D grain;varying vec3 p,n;
    void main(){
      float f=texture2D(grain,p.xz*.033).r,h=texture2D(grain,p.xz*.16).g;
      vec3 N=normalize(n);if(N.y<0.)N=-N;
      float moon=clamp(dot(N,normalize(vec3(-.78,.56,.35)))+.17*f,0.,1.);
      float practical=exp(-length((p.xz-vec2(0.,4.1))*vec2(.44,.47)))*.41;
      vec3 color=mix(vec3(.095,.133,.164),vec3(.48,.49,.475),moon);
      float distant=smoothstep(13.,20.,length(p.xz));
      float woodland=texture2D(grain,p.xz*vec2(.026,.013)).r;
      color*=mix(vec3(1.),vec3(.25,.34,.43)*(.71+.39*woodland),distant);
      color=color*(.79+.15*f+.12*h)+practical*vec3(.54,.278,.09);
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  return m;
}
function snowBanks(noise:T.Texture){
  const verts:number[]=[],indices:number[]=[],steps=96,rings=28;
  for(let j=0;j<=rings;j++)for(let i=0;i<=steps;i++){
    const a=i*tau/steps,r=3.6+(9.81-3.6)*j/rings;
    const x=r*Math.sin(a),z=r*Math.cos(a);
    verts.push(x,bankSurface(x,z),z);
    if(i<steps&&j<rings){
      const k=j*(steps+1)+i,l=k+steps+1;
      indices.push(k,l,k+1,k+1,l,l+1);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,shoreMaterial(noise));mesh.name='Scalloped snow banks along the frozen tarn';mesh.userData.wireframeMode='sparse';
  return mesh;
}

function farShoreRadius(a:number){
  return 19.1+2.7*Math.sin(a*3.+.41)+1.45*Math.sin(a*7.-.35)+.68*Math.cos(a*13.+.12);
}
function farShoreHeight(x:number,z:number){
  const r=Math.hypot(x,z),a=Math.atan2(x,z),inland=r-farShoreRadius(a);
  const beach=T.MathUtils.smoothstep(inland,-1.4,1.37);
  return -1.39+beach*(1.18+.15*Math.sin(x*.77+z*.35)+.19*Math.sin(z*.47-x*.23)+.31*T.MathUtils.smoothstep(inland,1.9,12.));
}
function shoreline(noise:T.Texture,lodge:boolean){
  const p:number[]=[],ix:number[]=[],steps=84;
  const rings=lodge?[0,.18,.39,.64,.82,1.]:[-1.7,-.82,.18,1.35,3.6,7.1,17.,35.];
  rings.forEach((v,j)=>{
    for(let k=0;k<=steps;k++){
      const a=k*tau/steps;
      const end=5.77+.27*Math.sin(5.*a)+.23*Math.sin(13.*a+1.);
      const r=lodge?3.85+v*(end-3.85):farShoreRadius(a)+v;
      const x=r*Math.sin(a),z=r*Math.cos(a);
      const h=lodge?.31-.74*v+.19*(1.-v)*Math.sin(a*19.+.6)+.105*Math.sin(a*9.+v*8.):farShoreHeight(x,z);
      p.push(x,h,z-(lodge?.91:0));
      if(j<rings.length-1&&k<steps){const n=j*(steps+1)+k,l=n+steps+1;ix.push(n,l,n+1,n+1,l,l+1);}
    }
  });
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(ix);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,shoreMaterial(noise));mesh.name=lodge?'Snow apron around the cabin foundation':'Far shore and wooded escarpment';mesh.userData.wireframeMode='sparse';
  return mesh;
}

// Hero trees carry folded boughs in addition to needle sprays. The upper faces
// of each whorl hold snow and the staggered undersides remain spruce green.
function sculptedFirs(trees:number[][]){
  const v:number[]=[],c:number[]=[],rng=seededRandom(701);
  const snow=new T.Color(),shade=new T.Color(),needle=new T.Color('#274236'),tip=new T.Color('#5c7267');
  const vertex=(p:number[],color:T.Color)=>{v.push(...p);c.push(color.r,color.g,color.b);};
  for(let layer=0;layer<13;layer++){
    const f=layer/13,y=.086+f*.89,r=.303*(1-f)**.83,count=Math.ceil(9-f*4);
    for(let i=0;i<count;i++){
      const a=i*tau/count+layer*2.37+rng()*.25,w=.26+.12*rng(),l=r*(.83+.26*rng());
      const p=(angle:number,radius:number,height:number)=>[Math.sin(angle)*radius,height,Math.cos(angle)*radius];
      const base=p(a,.009,y+.085),mid=p(a,l*.53,y+.038),end=p(a,l,y-.010);
      const left=p(a-w,l*.57,y+.020),right=p(a+w,l*.60,y+.017);
      const outerL=p(a-w*.81,l*.94,y-.021),innerL=p(a-w*.40,l*.80,y-.006);
      const outerR=p(a+w*.80,l*.91,y-.019),innerR=p(a+w*.36,l*.78,y-.008);
      const value=.78+.20*rng();snow.setRGB(.48*value,.54*value,.56*value);shade.setRGB(.166,.206,.221);
      for(const [first,second,third] of [[base,left,mid],[base,mid,right],[mid,left,outerL],[mid,outerL,innerL],
        [mid,innerL,end],[mid,end,innerR],[mid,innerR,outerR],[mid,outerR,right]]){
        vertex(first,first===mid?snow:shade);vertex(second,second===mid?snow:shade);vertex(third,third===mid?snow:shade);
      }
      for(const q of [outerL,end,outerR]){
        vertex(mid,needle);vertex(q,tip);vertex([q[0]*.87,q[1]-.024*(1-f),q[2]*.87],needle);
      }
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const mesh=new T.InstancedMesh(g,mat,trees.length),d=new T.Object3D();
  trees.forEach(([x,y,z,h,angle],i)=>{
    d.position.set(x,y,z);d.rotation.y=angle;
    d.scale.setScalar(h*.972);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);
  });
  mesh.name='Snow held in the whorls of the nearest firs';mesh.userData.wireframeMode='sparse';return mesh;
}

function frozenLake(noise:T.Texture) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const g=canvas.getContext('2d')!, random=seededRandom(2066);
  g.fillStyle='#3d6175';g.fillRect(0,0,1024,1024);
  // Fissures scatter light in the ice. Each primary crack splits into much finer,
  // intermittent capillaries, with short offset dark edges under the surface.
  function fissure(x:number,y:number,heading:number,length:number,width:number,depth:number) {
    const path=new Path2D();path.moveTo(x,y);
    const points:number[][]=[];
    let angle=heading;
    for(let t=0;t<length;t+=8){
      angle+=(random()-.5)*1.05+(heading-angle)*.27;
      x+=Math.cos(angle)*(5+random()*8);y+=Math.sin(angle)*8;
      path.lineTo(x,y);points.push([x,y,angle]);
    }
    // Keep each fault continuous at the tile edges. The wider, submerged lip
    // and its bright air seam retain their shape at a grazing viewing angle.
    const strength=.35+random()*.37;
    for(const dx of [-1024,0,1024])for(const dy of [-1024,0,1024]){
      g.save();g.translate(dx,dy);
      if(depth===2){
        g.strokeStyle='rgba(142,182,197,.22)';g.lineWidth=width*2.9;g.stroke(path);
        g.translate(-1.3,1.7);g.strokeStyle='rgba(13,39,49,.48)';g.lineWidth=width*1.22;g.stroke(path);
        g.translate(1.3,-1.7);
      }
      g.strokeStyle='rgba(218,241,238,'+strength+')';g.lineWidth=width;g.stroke(path);
      g.restore();
    }
    if(depth)for(let i=2;i<points.length;i+=6+Math.floor(random()*6)){
      const p=points[i];fissure(p[0],p[1],p[2]+(random()<.5?-1:1)*(.58+random()*.7),length*(.11+random()*.21),width*.45,depth-1);
    }
  }
  fissure(154,918,.49,603,3.1,2);
  fissure(771,52,2.67,510,2.8,2);
  for(let i=0;i<40;i++)fissure(random()*1024,random()*1024,random()*tau,80+random()*290,.8+random()*1.65,2);
  for(let i=0;i<2800;i++){g.fillStyle='rgba(206,230,235,'+random()*.26+')';g.fillRect(random()*1024,random()*1024,random()*14+1,.6);}
  const cracks=new T.CanvasTexture(canvas);cracks.colorSpace=T.SRGBColorSpace;cracks.anisotropy=4;cracks.wrapS=cracks.wrapT=T.RepeatWrapping;
  const mat=new T.ShaderMaterial({uniforms:{noiseTex:{value:noise},iceMap:{value:cracks},outside:{value:0},lampTint:{value:new T.Color(1,1,1)}},vertexShader:`
    varying vec3 p;
    void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,fragmentShader:`
    varying vec3 p;uniform sampler2D noiseTex,iceMap;uniform float outside;uniform vec3 lampTint;
    void main(){
      vec2 uv=p.xz*.064+.5;
      vec3 ice=texture2D(iceMap,uv).rgb;
      float grain=texture2D(noiseTex,p.xz*vec2(.018,.11)).g;
      float shard=texture2D(noiseTex,p.xz*vec2(.004,.043)).r;
      float mottling=.39+.24*grain+.19*shard;
      float fog=pow(max(0.,(grain-.61)*2.),2.);
      vec3 iceColor=ice*mottling+vec3(.035,.059,.070)*fog;
      iceColor*=mix(.834,1.01,outside);
      float glimmer=texture2D(noiseTex,p.xz*vec2(.035,.24)+.003*shard).r;
      // Reflect the two leaves of the entry and its lanterns into the horizontal
      // ice. Intersecting the reflected sightline with the facade keeps their
      // images beneath the sources as the camera travels around the cloche.
      vec2 facing=vec2(.1197,.9928),jamb=vec2(facing.y,-facing.x);
      vec2 door=4.57*facing-vec2(0.,.91),toEye=cameraPosition.xz-p.xz;
      float angle=dot(toEye,facing);
      float walk=dot(p.xz-door,facing)/max(angle,.3);
      float pane=dot(p.xz-walk*toEye-door,jamb)+.14*(grain-.5)+.24*(shard-.5);
      float h=p.y+walk*(cameraPosition.y-p.y);
      float windowOffset=abs(pane)-.26,lanternOffset=abs(pane)-.97;
      float leaf=exp(-12.*windowOffset*windowOffset);
      float lamps=exp(-18.*lanternOffset*lanternOffset)*.32;
      float scatter=smoothstep(-.38,.60,h)*(1.-smoothstep(1.75,2.65,h));
      float reflection=(.09*exp(-.62*pane*pane)+leaf*.61+lamps)*scatter;
      reflection*=smoothstep(.08,1.8,angle)*smoothstep(.015,.085,walk);
      float glitter=reflection*(.48+.80*glimmer+.38*grain);
      vec3 fissure=max(ice-vec3(.057,.139,.191),vec3(0.));
      iceColor+=fissure*(.15+outside*1.03);
      iceColor+=vec3(.031,.057,.066)*exp(-abs(p.x+2.7)*.39)*pow(shard,3.);
      iceColor+=vec3(1.,.48,.13)*lampTint*glitter*outside;
      gl_FragColor=vec4(iceColor,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const lake=new T.Mesh(new T.CircleGeometry(9.87,84),mat);lake.rotation.x=-Math.PI/2;lake.position.y=-.27;
  lake.name='Frozen tarn with branching air-filled fissures';return {lake,cracks};
}

function mountainRing(noise:T.Texture) {
  const positions:number[]=[],index:number[]=[];
  const rings=[0,3,7,11,16,21,26,30,34,37,40,43,46,49,52,55,58,61,64,67,70,74,79,87,100,121],segments=158;
  const terrain=(r:number,a:number)=>{
    const x=r*Math.cos(a),z=r*Math.sin(a);
    const dunes=.29*Math.sin(x*.29+z*.11)+.21*Math.sin(z*.34+x*.083)+.11*Math.sin(x*.64+z*.18);
    const crest=63+4.0*Math.sin(a*7)+1.8*Math.cos(a*11);
    const range=Math.exp(-((r-crest)**2)/139);
    const peak=3.3+5.7*Math.abs(Math.sin(a*5+.73*Math.sin(a*3)))+2.0*Math.sin(a*11+1.4)+1.79*Math.sin(a*23)+.72*Math.cos(a*41);
    const fold=.63+.37*Math.sin(a*15+r*.22+1.2*Math.cos(a*8));
    return -8.25+dunes*clamp(r/9,0,2.4)+range*(peak*.76+2.6*fold);
  };
  for(let j=0;j<rings.length;j++){
    for(let i=0;i<=segments;i++){
      const a=i*tau/segments,r=rings[j];positions.push(r*Math.cos(a),terrain(r,a),r*Math.sin(a));
      if(j>0&&i<segments){const b=j*(segments+1)+i,s=segments+1;index.push(b,b+1-s,b-s,b,b+1,b+1-s);}
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(index);geo.computeVertexNormals();
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{noiseTex:{value:noise}},vertexShader:`
    varying vec3 p,n;
    void main(){p=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,fragmentShader:`
    uniform sampler2D noiseTex;varying vec3 p,n;
    void main(){
      vec3 norm=normalize(n);if(norm.y<0.)norm=-norm;
      float coarse=texture2D(noiseTex,p.xz*.0023).r;
      float wind=texture2D(noiseTex,p.xz*vec2(.0062,.018)+.03*coarse).g;
      float small=texture2D(noiseTex,p.xz*.034+.014*wind).r;
      float fine=texture2D(noiseTex,p.xz*.141).g;
      vec3 N=normalize(norm+vec3((coarse-.5)*.24+(small-.5)*.18,0.,(wind-.5)*.28+(fine-.5)*.12));
      float snow=N.y+.12*small+.065*coarse;
      float stone=1.-smoothstep(.78,.986,snow);
      float moon=max(dot(N,normalize(vec3(-.70,.43,.36))),0.);
      vec3 col=mix(vec3(.046,.084,.123),vec3(.416,.458,.489),moon);
      col*=.67+.23*coarse+.13*small+.105*fine;
      col=mix(col,vec3(.029,.040,.047)*(.47+wind*.9),stone);
      float r=length(p.xz);col=mix(col,vec3(.085,.139,.172),smoothstep(34.,125.,r)*.51);
      // Window-side moon projects the contact shadow toward the camera over the snow.
      vec2 shadow=(p.xz-vec2(.88,5.35))*vec2(.109,.225);
      float d2=dot(shadow,shadow);
      float penumbra=exp(-d2*1.12);
      float umbra=1.-smoothstep(.23,1.21,d2);
      col*=max(.065,1.-.32*penumbra-.65*umbra);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const mesh=new T.Mesh(geo,mat);mesh.name='Sastrugi and the northern range';mesh.userData.wireframeMode='skip';return mesh;
}

export function winterLandscape(noise:T.Texture) {
  const group=new T.Group(), interiorDistance=new T.Group(), exteriorDetail=new T.Group();
  const random=seededRandom(723),firMap=pineAtlas(),forest:number[][]=[],far:number[][]=[];
  const disk=frozenLake(noise), mountains=mountainRing(noise);
  group.add(disk.lake,mountains,snowBanks(noise));
  // Side banks leave two sight lines along the lake, toward the north window and the
  // southern hero camera. The eldest firs mark the edges of the house silhouette.
  for(let i=0;i<38;i++) {
    const west=i%2===0;
    const a=(west?-1:1)*(.67+random()*1.73),r=6.6+random()*2.65;
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    const height=1.72+random()*2.68+.54*(z<0?1:0);
    forest.push([x,.14,z,height,random()*tau,.46+random()*.37]);
  }
  forest.push([-6.1,.10,3.7,6.65,1.5,.80],[6.2,.12,2.5,5.6,.4,.79],[-5.1,.18,-5.6,5.45,2.1,.65],[4.7,.13,-5.9,4.4,1.4,.63]);
  for(let i=0;i<480;i++){
    const a=i*tau/480+random()*.11,r=farShoreRadius(a)+1.35+Math.pow(random(),2.2)*24;
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    far.push([x,farShoreHeight(x,z)-.16,z,.86+random()*3.37,random()*tau,.17+random()*.23]);
  }
  for(const tree of forest)tree[1]=Math.max(-.27,bankSurface(tree[0],tree[2]))-.13;
  exteriorDetail.add(sculptedFirs(forest.filter((_tree,i)=>i%5===2||i>=38)),shoreline(noise,true));
  interiorDistance.add(shoreline(noise,false));
  exteriorDetail.visible=false;group.add(exteriorDetail);
  group.add(firStand(firMap,forest));interiorDistance.add(firStand(firMap,far));
  const farLake=disk.lake.clone();farLake.scale.setScalar(5.6);farLake.position.y=-.65;interiorDistance.add(farLake);
  const rocks:T.InstancedMesh[]=[];
  const boulderCount=48;
  const crag=new T.IcosahedronGeometry(1,1);
  for(const isSnow of [false,true]){
    const material=new T.ShaderMaterial({uniforms:{noiseTex:{value:noise},snowCap:{value:isSnow?1:0}},vertexShader:`
      varying vec3 p,n;void main(){vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
        p=world.xyz;n=normalize(mat3(modelMatrix*instanceMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*world;}
      `,fragmentShader:`uniform sampler2D noiseTex;uniform int snowCap;varying vec3 p,n;
      void main(){
        vec3 N=normalize(n);float light=max(0.,dot(N,normalize(vec3(-.60,.65,.27))));
        float a=texture2D(noiseTex,p.xz*.054+p.y*.019).r,b=texture2D(noiseTex,p.xz*.23).g;
        vec3 rock=mix(vec3(.032,.050,.055),vec3(.151,.138,.112),light*(.4+.6*a));
        vec3 snow=mix(vec3(.085,.124,.148),vec3(.51,.53,.51),light*(.72+.28*b));
        float cap=snowCap==1?smoothstep(-.12,.49,N.y+.33*(a-.5)):smoothstep(.80,1.,N.y+.17*a)*.54;
        gl_FragColor=vec4(mix(rock,snow,cap)*(.8+.32*b),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
    const stone=crag.clone(),normals=stone.getAttribute('normal'),positions=stone.getAttribute('position');
    const smooth=new T.Vector3(),facet=new T.Vector3();
    for(let k=0;k<normals.count;k++){
      smooth.fromBufferAttribute(positions,k).normalize();facet.fromBufferAttribute(normals,k).lerp(smooth,isSnow?.91:.43).normalize();
      normals.setXYZ(k,facet.x,facet.y,facet.z);
    }
    const inst=new T.InstancedMesh(stone,material,boulderCount);inst.userData.wireframeMode='sparse';rocks.push(inst);group.add(inst);
  }
  const dummy=new T.Object3D();
  for(let i=0;i<boulderCount;i++){
    const side=i%2===1?-1:1,r=5.4+3.6*random(),a=side*(.55+random()*2.08);
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    const w=.32+random()*1.02,dy=.17+random()*.40,d=.25+random()*.84;
    const rot=random()*tau;
    for(let j=0;j<2;j++){
      dummy.position.set(x,Math.max(-.34,bankSurface(x,z)-.20)+j*dy*.57,z);dummy.rotation.set(.12,rot,.06);
      dummy.scale.set(w*(j?.98:1),dy*(j?.73:1),d*(j?.97:1));dummy.updateMatrix();
      rocks[j].setMatrixAt(i,dummy.matrix);
    }
  }
  crag.dispose();group.add(interiorDistance);
  return {group,lakeLampTint:disk.lake.material.uniforms.lampTint.value,
    setExterior(out:boolean){interiorDistance.visible=!out;exteriorDetail.visible=out;disk.lake.material.uniforms.outside.value=out?1:0;},
    dispose(){disk.cracks.dispose();group.traverse(node=>{if(node instanceof T.InstancedMesh)node.dispose();});}};
}
