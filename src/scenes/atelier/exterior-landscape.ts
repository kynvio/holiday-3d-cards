import * as T from 'three';
import { seededRandom, Workshop } from '../../engine/geometry';

export function canvas(width:number,height:number) {
  const c=document.createElement('canvas');c.width=width;c.height=height;return c;
}
export function texture(c:HTMLCanvasElement) {
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}

// Value noise with a smooth derivative gives continuous cloud edges and erosion at every scale.
const noiseTable=Float32Array.from({length:65536},seededRandom(270491));
export function noise(x:number,y:number) {
  const ix=Math.floor(x),iy=Math.floor(y),j=ix&255,k=(iy&255)<<8,k1=((iy+1)&255)<<8;
  let u=x-ix,v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);
  const a=noiseTable[k+j],b=noiseTable[k+((ix+1)&255)],c=noiseTable[k1+j],d=noiseTable[k1+((ix+1)&255)];
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
function mist(x:number,y:number) {
  return .56*noise(x,y)+.26*noise(x*2.15+11,y*2.15+2)+.12*noise(x*4.45+5,y*4.45)+.06*noise(x*10,y*10+72);
}
function spruce(seed:number) {
  const c=canvas(268,500),g=c.getContext('2d')!,rnd=seededRandom(seed);
  const center=(t:number)=>133+4*Math.sin(t*3+seed)+2*Math.sin(t*6);
  g.strokeStyle='#202c30';g.lineCap='round';
  g.beginPath();g.moveTo(center(1),496);g.quadraticCurveTo(center(.55),220,center(0),7);g.lineWidth=4;g.stroke();
  // Snow weighs down the rachis. The underside remains angular and has loose needles at its tips.
  for(let row=34;row>=1;row--) {
    const t=row/36,cy=4+row*13.25,cx=center(t);
    for(let branch=0;branch<6;branch++){
      const s=branch%2?1:-1,len=(11+117*t**.88)*(.38+.62*rnd()),dy=8+len*(.16+rnd()*.32);
      const shade=rnd(),tier=2+len*.055;
      const p=(f:number)=>[cx+s*len*f,cy+dy*(1.45*f-.54*f*f)+Math.sin(f*10+row*2)*1.9];
      const [endX,endY]=p(1);
      g.lineWidth=tier*1.5;g.strokeStyle=shade>.5?'#172d32':'#253b41';
      g.beginPath();g.moveTo(cx,cy);g.quadraticCurveTo(cx+s*len*.38,cy+dy*.89,endX,endY);g.stroke();
      for(let f=.03;f<=1;f+=.039+rnd()*.015){
        const [x,y]=p(f),l=(3+11*rnd()+tier)*(.5+.5*Math.sin(Math.PI*f));
        g.strokeStyle=['#172b31','#203b40','#344b50','#344953'][Math.floor(rnd()*4)];
        g.lineWidth=1+rnd()*2;g.beginPath();g.moveTo(x,y-1);g.quadraticCurveTo(x+s*l*.58,y+l*.6,x+s*l*.36,y+l);g.stroke();
      }
      if(shade<.27)continue;
      const bright=shade>.7;
      for(let f=.02;f<.98;f+=.047+rnd()*.044){
        const [x,y]=p(f),w=tier*(.63+rnd()*.9)*(1.33-.65*f);
        g.fillStyle=bright?'#7e99aa':'#566f83';g.beginPath();g.ellipse(x,y-1,w*1.9,w*.75,s*.23,0,Math.PI*2);g.fill();
        g.fillStyle=bright?'#c1d0d7':'#94aabb';g.beginPath();g.ellipse(x-w*.19,y-w*.46,w*1.55,w*.33,s*.18,0,Math.PI*2);g.fill();
      }
    }
  }
  return c;
}
const spruceAtlases=new WeakMap<T.Texture,T.Texture[]>();
function firTextures(horizon:T.Texture){
  let maps=spruceAtlases.get(horizon);
  if(!maps){
    maps=[13,39,82].map(seed=>texture(spruce(seed)));spruceAtlases.set(horizon,maps);
  }
  return maps;
}

export function buildWindowLandscape(horizon:T.Texture) {
  const group=new T.Group();group.name='Moon through the clock crystal';group.userData.wireframeMode='skip';
  const mat=new T.MeshBasicMaterial({map:horizon,fog:false,side:T.DoubleSide});
  const pane=new T.PlaneGeometry(8.2,5.52),uv=pane.getAttribute('uv');
  for(let i=0;i<uv.count;i++)uv.setXY(i,.40+.30*uv.getX(i),.018+.920*uv.getY(i));
  const backdrop=new T.Mesh(pane,mat);backdrop.position.set(-.12,2.2,-6.55);group.add(backdrop);
  const near=new Workshop(),materials=firTextures(horizon).map(map=>new T.MeshBasicMaterial({map,alphaTest:.37,side:T.DoubleSide,fog:false,color:'#bbcbd4'}));
  for(const [x,y,z,h,n] of [[-2,-.15,-5.1,4,0],[1.68,-.34,-4.96,3.45,1],[.61,-.6,-5.49,2.67,2],[-.78,-.6,-5.5,2.42,0]]) {
    near.part('Snow-loaded fir beyond the casement',new T.PlaneGeometry(h*.535,h),materials[n],[x,y+h*.5,z]);
  }
  group.add(near.build('Foreground spruce grove'));return group;
}

export function exteriorValley(horizon:T.Texture) {
  const root=new T.Group();root.userData.wireframeMode='skip';root.name='Moonlit tiers of the Black Forest';
  const m=new T.MeshBasicMaterial({map:horizon,fog:false,side:T.DoubleSide,depthWrite:false});
  const p:number[]=[],uv:number[]=[],ix:number[]=[];
  for(let j=0;j<2;j++)for(let i=0;i<=128;i++){
    const a=(i/128-.5)*Math.PI*2;p.push(74*Math.sin(a),j?48:-45,-74*Math.cos(a));uv.push(i/128,j);
    if(j&&i){const k=j*129+i;ix.push(k,k-1,k-130,k,k-130,k-129);}
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(ix);
  const distant=new T.Mesh(geometry,m);m.color.setScalar(1.136);distant.rotation.y=.16;distant.position.y=-2.0;distant.renderOrder=-7;root.add(distant);
  for(const [y,color] of [[48,0x162633],[-45,0x253c49]]){
    const cap=new T.Mesh(new T.CircleGeometry(75,80),new T.MeshBasicMaterial({color,side:T.DoubleSide,fog:false,depthWrite:false}));cap.rotation.x=Math.PI/2;cap.position.y=y;cap.renderOrder=-8;root.add(cap);
  }
  // A continuous bowl, with all spruce roots sampled against the very same height field.
  const ground=(x:number,z:number)=>{
    const forestBank=6.2*Math.min(1,Math.abs(x+.16*z)/19);
    return -22.4+forestBank+3.4*Math.sin(.14*x+.092*z)+4.8*noise(x*.089+4,z*.073+3)+1.4*noise(x*.24,z*.28);
  };
  const terrain=new T.PlaneGeometry(151,151,70,70);terrain.rotateX(-Math.PI*.5);
  const xyz=terrain.getAttribute('position'),colors:number[]=[],color=new T.Color();
  for(let i=0;i<xyz.count;i++){
    const x=xyz.getX(i),z=xyz.getZ(i),y=ground(x,z);
    const f=.16+.52*noise(x*.49,z*.35)+.22*(ground(x+1,z)-y);
    xyz.setY(i,y);color.setRGB(.022+.048*f,.049+.082*f,.070+.111*f);colors.push(color.r,color.g,color.b);
  }
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  root.add(new T.Mesh(terrain,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})));
  const woods=new Workshop(),rnd=seededRandom(291);
  const mats=firTextures(horizon).flatMap(map=>['#7999a9','#697f8f','#576d78'].map(color=>new T.MeshBasicMaterial({map,color,fog:false,alphaTest:.39,side:T.DoubleSide})));
  for(let i=0;i<1370;i++){
    const a=rnd()*Math.PI*2,r=12.4+Math.sqrt(rnd())*43,x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(noise(x*.10,z*.085)<.38)continue;
    const h=(4.1+6.1*rnd()**1.3)*(1+Math.min(1,Math.abs(x)/30)*.22),y=ground(x,z);
    woods.part('Near valley spruce',new T.PlaneGeometry(h*(.37+rnd()*.14),h),mats[i%9],[x,y+h*.46,z],[0,a,0]);
  }
  // A broken inversion hangs in the valley underneath the chalet; the crest depends on
  // azimuth, and tapers gradually into the surrounding spruce crowns with distance.
  const fogCanvas=canvas(1200,164),fg=fogCanvas.getContext('2d')!,fogPixels=fg.createImageData(1200,164);
  for(let x=0;x<1200;x++)for(let y=0;y<164;y++){
    const phase=x*Math.PI/600,v=y/163,n=mist(19+9*Math.cos(phase)+v*1.2,11+9*Math.sin(phase)+v*1.6),band=.5+.18*Math.sin(phase*4+.9)+.12*Math.cos(phase*7);
    const alpha=Math.exp(-Math.pow((v-band)*3.4,2))*(.17+.83*n)**1.75;
    const i=(x+y*1200)*4;fogPixels.data[i]=93+n*22;fogPixels.data[i+1]=120+n*25;fogPixels.data[i+2]=139+n*22;fogPixels.data[i+3]=alpha*152;
  }
  fg.putImageData(fogPixels,0,0);
  const fog=new T.MeshBasicMaterial({map:texture(fogCanvas),transparent:true,opacity:.82,side:T.DoubleSide,depthWrite:false,fog:false});
  for(const [radius,y,height] of [[23,-7.5,8.9],[42,-6.8,11.6]]){
    const layer=new T.Mesh(new T.CylinderGeometry(radius,radius,height,60,1,true),fog);layer.position.y=y;layer.renderOrder=1;root.add(layer);
  }
  root.add(woods.build('Fir-covered valley slopes'));return root;
}
