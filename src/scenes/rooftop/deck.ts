import * as T from 'three';
import { disposeGeometryTree, lathe, pbr, seededRandom, Workshop, type XYZ } from '../../engine/geometry';
import { makePbrMaps } from '../../engine/procedural-textures';
import type { LampTone } from '../../engine/types';

function sheet(width:number,height:number) {
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas.getContext('2d',{willReadFrequently:true})!;
}

function texture(ctx:CanvasRenderingContext2D,color=false) {
  const t=new T.CanvasTexture(ctx.canvas);
  if(color)t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=8;
  return t;
}

// Interpolated mineral fields retain structure at both slab scale and grain scale.
function noiseField(rand:()=>number) {
  const grid=Float32Array.from({length:128*128},rand);
  return (x:number,y:number)=>{
    const xx=Math.floor(x), yy=Math.floor(y),u=x-xx,v=y-yy;
    const a=u*u*(3-2*u),b=v*v*(3-2*v);
    const idx=(i:number,j:number)=>((j&127)*128)+(i&127);
    return (1-b)*(grid[idx(xx,yy)]*(1-a)+grid[idx(xx+1,yy)]*a)
      +b*(grid[idx(xx,yy+1)]*(1-a)+grid[idx(xx+1,yy+1)]*a);
  };
}

function slate() {
  const w=1024, h=896, c=sheet(w,h),b=sheet(w,h),r=sheet(w,h);
  const rand=seededRandom(19361);
  c.fillStyle='#3e3c38'; c.fillRect(0,0,w,h);
  b.fillStyle='#444'; b.fillRect(0,0,w,h);
  r.fillStyle='#b9b9b9';r.fillRect(0,0,w,h);
  const field=noiseField(rand);
  let y=-20;
  for(let row=0;y<h;row++) {
    const ht=Math.floor(38+rand()*33);
    let x=-25-(row%2)*75;
    while(x<w) {
      const width=Math.floor(76+rand()*120),wear=rand()*24,chip=rand()*6+1;
      const path=new Path2D();
      path.moveTo(x+chip+1,y+2);path.lineTo(x+width*.31,y+1+rand()*4);path.lineTo(x+width*.66,y+rand()*2);
      path.lineTo(x+width-4,y+2);path.lineTo(x+width-2,y+chip+1);
      path.lineTo(x+width-1-rand()*3,y+ht*.47);path.lineTo(x+width-2,y+ht-4);path.lineTo(x+width-7-rand()*3,y+ht-2);
      path.lineTo(x+width*.25,y+ht-1-rand()*2);path.lineTo(x+3,y+ht-2);
      path.lineTo(x+1,y+ht-chip);path.lineTo(x+1,y+chip);path.closePath();
      const shade=c.createLinearGradient(x,y,x+width*.7,y+ht);
      shade.addColorStop(0,'rgb('+[91+wear,96+wear,98+wear].join(' ')+')');
      shade.addColorStop(1,'rgb('+[65+wear,71+wear,75+wear].join(' ')+')');
      c.fillStyle=shade;c.fill(path);
      b.fillStyle='#a1a1a1';b.fill(path);b.strokeStyle='#757575';b.lineWidth=2;b.stroke(path);
      const wet=Math.floor(112+rand()*81);r.fillStyle='rgb('+[wet,wet,wet].join(' ')+')';r.fill(path);
      c.save();c.clip(path);
      for(let i=0;i<15;i++){
        let a=x+rand()*width,v=y+rand()*ht;
        c.beginPath();c.moveTo(a,v);
        for(let j=0;j<4;j++){a+=rand()*8;v+=rand()*3.5-2.2;c.lineTo(a,v);}
        c.strokeStyle=i%3?'rgba(231,227,208,.11)':'rgba(25,35,40,.24)';c.lineWidth=rand()+.35;c.stroke();
      }
      c.restore();x+=width;
    }
    y+=ht;
  }
  const color=c.getImageData(0,0,w,h), bump=b.getImageData(0,0,w,h), gloss=r.getImageData(0,0,w,h);
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++) {
    const i=(xx+yy*w)*4;
    const strata=Math.sin(xx*.047+yy*.13+2*Math.sin(xx*.023-yy*.047));
    const fine=field(xx*.098+strata*.16,yy*.193),vein=field(xx*.021,yy*.053),broad=field(xx*.005,yy*.008);
    const grain=rand(),joint=bump.data[i]<133;
    const wet=Math.min(1,Math.max(0,(broad*.62+vein*.31+fine*.07-.47)*5.6));
    const lip=Math.max(0,1-Math.abs(vein-.57)*44)*Math.max(0,(fine-.49)*2.7);
    const edge=1-Math.min(Math.min(xx,w-xx)/100,Math.min(yy,h-yy)/105,1);
    const snow=Math.max(0,(edge*.39+vein*.26+fine*.21+grain*.21+(joint?.18:0)-.62)*3.7);
    const n=(grain-.5)*12+(fine-.5)*15+(vein-.5)*27+strata*1.5-wet*20+lip*21;
    for(let k=0;k<3;k++){
      const col=color.data[i+k]+n;
      color.data[i+k]=col+(Math.min(1,snow)*(.68+grain*.27))*(195+k*8-col);
      bump.data[i+k]+=n*.41+lip*24+snow*54;
      gloss.data[i+k]=209-wet*111+(fine-.5)*18+snow*22;
    }
  }
  c.putImageData(color,0,0); b.putImageData(bump,0,0);r.putImageData(gloss,0,0);
  return new T.MeshStandardMaterial({map:texture(c,true),roughnessMap:texture(r),roughness:.81,bumpMap:texture(b),bumpScale:.048,metalness:.095});
}

// Warp and weft are drawn after the dye pattern, so the fine yarn is continuous
// through the medallions and their field. Both narrow ends have loose tassels.
function kilim() {
  const w=1000,h=648,c=sheet(w,h),relief=sheet(w,h),rough=sheet(w,h),rand=seededRandom(7331);
  c.fillStyle='#b69b77';c.fillRect(0,0,w,h);
  function diamond(x:number,y:number,rx:number,ry:number,color:string) {
    c.fillStyle=color;c.beginPath();c.moveTo(x,y-ry);c.lineTo(x+rx,y);c.lineTo(x,y+ry);c.lineTo(x-rx,y);c.closePath();c.fill();
  }
  for(const [inset,width,color] of [[5,5,'#775a45'],[13,3,'#c6ad89'],[21,7,'#967955'],[48,3,'#ad835d'],[56,4,'#765f4a'],[69,2,'#cbb895']] as const){
    c.strokeStyle=color;c.lineWidth=width;c.strokeRect(inset,inset,w-2*inset,h-2*inset);
  }
  for(let x=37;x<w-28;x+=23)for(const y of [35,h-35]) {
    diamond(x,y,9,6,'#8d6c50');diamond(x,y,4,2.5,'#bca382');
  }
  for(let y=57;y<h-47;y+=23)for(const x of [35,w-35])diamond(x,y,6,8,'#8d6c50');
  for(let row=0;row<7;row++)for(let col=0;col<11;col++){
    const x=94+col*77+(row%2)*36,y=89+row*77;
    if(x>w-82||y>h-80)continue;
    diamond(x,y,20,13,'#a38a6a');diamond(x,y,14,8,'#b69b78');
    diamond(x,y,4,3,'#977c5c');
    for(const side of [-1,1]){diamond(x+side*22,y,4,3,'#9c805e');diamond(x,y+side*16,3,4,'#b2946e');}
  }
  const field=noiseField(rand);
  const image=c.getImageData(0,0,w,h),b=relief.createImageData(w,h),r=rough.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const i=4*(y*w+x),thread=Math.sin(y*2.12+.9*Math.sin(x*.22))*5+Math.sin(x*2.7+(y%3))*2.8;
    const lay=field(x*.025,y*.027),wear=field(x*.005,y*.009),warp=Math.sin(y*1.03+.55*Math.sin(x*.19))*(5.2+lay*4);
    const fiber=thread*1.2+warp+(rand()-.5)*20+(lay-.5)*10+(wear-.5)*14;
    for(let k=0;k<3;k++){image.data[i+k]+=fiber;b.data[i+k]=129+fiber*3.2;r.data[i+k]=205+fiber*1.4;}
    b.data[i+3]=r.data[i+3]=255;
  }
  c.putImageData(image,0,0);relief.putImageData(b,0,0);rough.putImageData(r,0,0);
  return new T.MeshStandardMaterial({map:texture(c,true),bumpMap:texture(relief),roughnessMap:texture(rough),bumpScale:.003,roughness:.98});
}

function horizontal(w:number,h:number) {
  return new T.PlaneGeometry(w,h).rotateX(-Math.PI/2);
}

function strip(positions:number[],indices:number[]) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

function fringe(shop:Workshop,linen:T.Material) {
  const pos:number[]=[],idx:number[]=[],rand=seededRandom(631);
  for(const sign of [-1,1])for(let i=0;i<101;i++){
    const z=-.242+i*2.833/100, x=2.19*sign, l=.035+rand()*.046,d=(rand()-.5)*.024;
    for(let j=0;j<3;j++){
      const n=pos.length/3,pz=z+j*.0034;
      pos.push(x,.016,pz,x,.016,pz+.0032,x+sign*(l+.005*j),.005,pz+d+j*.0023);
      idx.push(n,n+1,n+2);
    }
  }
  shop.part('unbleached knotted wool fringe',strip(pos,idx),linen,[0,0,0]);
}

function balustrade(shop:Workshop,iron:T.Material,stone:T.Material,snow:T.Material,brass:T.Material) {
  const rand=seededRandom(8140);
  for(const [ax,az,bx,bz] of [[-4.76,-4.26,4.76,-4.26],[4.76,-4.26,4.76,4.26],[4.76,4.26,-4.76,4.26],[-4.76,4.26,-4.76,-4.26]]) {
    const length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length;
    const point=(u:number,y:number,n=0):XYZ=>[ax+u*dx-n*dz,y,az+u*dz+n*dx];
    const oriented:XYZ=[0,-Math.atan2(dz,dx),0];
    shop.box('weathered parapet base',stone,point(length/2,.123),[length+.15,.246,.23],oriented);
    shop.box('stepped stone coping',stone,point(length/2,.241),[length+.15,.055,.29],oriented);
    for(const y of [.33,.66,.84])shop.box('wrought iron rail',iron,point(length/2,y),[length,y===.84?.036:.024,y===.84?.051:.021],oriented);
    const count=Math.floor(length/.54),w=length/count;
    for(let j=0;j<=count;j++){
      const u=j*w,pier=j%5===0;
      shop.box('picket stile',iron,point(u,.57),[pier?.041:.022,.59,pier?.041:.022],oriented);
      if(pier){
        shop.drum('cast collar',iron,point(u,.845),.035,.051,.048,[0,0,0],6);
        shop.drum('lance finial',brass,point(u,.895),0,.029,.072,[0,0,0],5);
      }
    }
    const p:number[]=[],ix:number[]=[];
    for(let j=0;j<count;j++)for(const side of [-1,1]) {
      // A pair of curled acanthus tendrils grows out of each lower diamond.
      const start=(j+.5)*w;
      const coords:[[number,number],[number,number],[number,number],[number,number]]=[
        [0,.32],[side*.20*w,.46],[side*.54*w,.566],[side*.275*w,.654]];
      const curve=new T.CubicBezierCurve(...coords.map(([x,y])=>new T.Vector2(x,y)) as [T.Vector2,T.Vector2,T.Vector2,T.Vector2]);
      const xy=curve.getPoints(5);
      for(let k=1;k<=7;k++){
        const a=k/7*Math.PI*1.7,rad=.055*(1-k/9);
        xy.push(new T.Vector2(side*(.275*w-rad*Math.sin(a)),.599+rad*Math.cos(a)));
      }
      const first=p.length/3;
      for(let k=0;k<xy.length;k++){
        const at=xy[k],prev=xy[Math.max(0,k-1)],next=xy[Math.min(k+1,xy.length-1)];
        const dx=next.x-prev.x,dy=next.y-prev.y,norm=Math.hypot(dx,dy)||1,r=.007;
        p.push(...point(start+at.x+dy/norm*r,at.y-dx/norm*r),...point(start+at.x-dy/norm*r,at.y+dx/norm*r));
        if(k){const v=first+k*2;ix.push(v-2,v-1,v,v,v-1,v+1);}
      }
    }
    const scroll=strip(p,ix);shop.part('paired forged scrolls',scroll,iron,[0,0,0]);
    // Wind compacts snow onto the coping and pushes drifts against its inner foot.
    for(const [inner,baseY,depth] of [[0,.272,.13],[.19,.006,.10]]){
      const p:number[]=[],ix:number[]=[],steps=Math.ceil(length/.25);
      for(let j=0;j<=steps;j++){
        const u=length*j/steps,wave=.64+.48*rand(),top=baseY+(.012+rand()*.032)*wave;
        const widths=[-depth,0,depth+rand()*.036];
        for(let k=0;k<3;k++)p.push(...point(u,k===1?top:baseY-.003,inner+widths[k]*wave));
        if(j)for(let k=0;k<2;k++){const v=j*3+k;ix.push(v-3,v-2,v,v,v-2,v+1);}
      }
      shop.part('wind-worked snow cap',strip(p,ix),snow,[0,0,0]);
    }
  }
}

function festoons(shop:Workshop,iron:T.Material,brass:T.Material,glass:T.Material,filament:T.Material) {
  const bulbLocations:XYZ[]=[];
  const corners:XYZ[]=[[-4.42,3.85,-3.91],[4.42,3.82,-3.91],[4.42,3.95,3.91],[-4.42,3.87,3.91]];
  for(const [x,y,z] of corners){
    shop.box('bolted stanchion shoe',iron,[x,.035,z],[.20,.07,.20],[0,0,0],.013);
    shop.part('tapered fluted standard',lathe([[.083,.046],[.092,.08],[.063,.18],[.044,.25],[.03,y-.08],[.047,y-.07],[.046,y],[.014,y+.07]],8),iron,[x,0,z]);
    shop.drum('brass stanchion band',brass,[x,y-.067,z],.047,.047,.026,[0,0,0],8);
  }
  for(const [a,b,sag,count] of [[0,1,.47,9],[0,3,.34,5],[1,2,.34,5],[3,2,.42,7],[0,2,.47,8],[3,1,.68,8]]){
    const p=corners[a],q=corners[b],dy=q[1]-p[1];
    const loc=(u:number):XYZ=>[p[0]+(q[0]-p[0])*u,p[1]+dy*u+sag*(Math.cosh((u-.5)*2)-Math.cosh(1))/.54308,p[2]+(q[2]-p[2])*u];
    const pts=Array.from({length:25},(_,j)=>new T.Vector3(...loc(j/24)));
    shop.part('suspended braided festoon',new T.TubeGeometry(new T.CatmullRomCurve3(pts),25,.009,4,false),iron,[0,0,0]);
    for(let j=0;j<count;j++){
      const [x,y,z]=loc((j+.54)/count),drop=.073+.016*Math.sin(j*6.3+a);
      shop.part('pendant socket',new T.CylinderGeometry(.025,.027,drop,6,1,true),iron,[x,y-drop*.5,z]);
      shop.part('socket ferrule',new T.CylinderGeometry(.025,.024,.016,6,1,true),brass,[x,y-drop,z]);
      shop.part('blown Edison pear',lathe([[.014,-.004],[.023,-.036],[.039,-.076],[.03,-.102],[0,-.112]],7),glass,[x,y-drop,z]);
      const hp:number[]=[],hi:number[]=[];
      for(const a of [0,Math.PI/2]){
        const v=hp.length/3,sx=Math.cos(a),sz=Math.sin(a);
        for(const [u,vv] of [[-.005,-.021],[-.012,-.079],[0,-.084],[.012,-.079],[.005,-.021]]){
          hp.push((u-.0026)*sx,vv,(u-.0026)*sz,(u+.0026)*sx,vv,(u+.0026)*sz);
        }
        for(let k=0;k<4;k++){const n=v+k*2;hi.push(n,n+1,n+2,n+1,n+3,n+2);}
      }
      shop.part('incandescent hairpin',strip(hp,hi),filament,[x,y-drop,z]);
      bulbLocations.push([x,y-drop-.071,z]);
    }
  }
  return bulbLocations;
}

function lampBloom(locations:XYZ[]) {
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(locations.flat(),3));
  const material=new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color('#ffa544')}},
    vertexShader:`void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(218./max(1.,-mv.z),5.,59.);
    }`,
    fragmentShader:`uniform vec3 tint;
    void main(){float d=length(gl_PointCoord-.5)*2.;
      float a=(.68*exp(-18.*d*d)+.17*exp(-4.8*d*d))*(1.-smoothstep(.76,1.,d));
      gl_FragColor=vec4(tint,a);
      #include <colorspace_fragment>
    }`,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,
  });
  const points=new T.Points(geo,material);
  points.name='halation around incandescent glass';points.userData.wireframeMode='skip';return points;
}

function scatter(shop:Workshop,wood:T.Material,gold:T.Material,red:T.Material) {
  const rand=seededRandom(6483);
  for(const [x,z] of [[-2.24,.38],[1.95,2.43],[-1.44,-.63],[1.51,-.34]]){
    const y=z>0&&Math.abs(x)<2.2?.04:.026;
    shop.oval('alpine pinecone core',wood,[x,y+.028,z],[.038,.035,.074],[.03,.47,.02],7);
    for(let j=0;j<12;j++){
      const a=j*2.39996,q=j/12,r=.033*Math.sin(Math.PI*q);
      shop.oval('overlapping pinecone scales',wood,[x+r*Math.cos(a),y+.028+r*.76*Math.sin(a),z+(q-.5)*.115],[.018,.016,.022],[.45,0,a],5);
    }
  }
  for(let i=0;i<32;i++){
    const x=(rand()-.5)*5.8,z=rand()*4.5-1.2,angle=rand()*Math.PI*2;
    const y=Math.abs(x)<2.2&&z>=-.25&&z<=2.6?.022:.005;
    shop.box('crimped curling ribbon',i%3?gold:red,[x,y+.006,z],[.012,.002,.04+rand()*.04],[.13,angle,0]);
  }
}

export function buildDeck() {
  const shop=new Workshop();
  const iron=pbr('#504a41',.53,.59);iron.side=T.DoubleSide;
  const brass=pbr('#b39259',.38,.58),masonry=new T.MeshStandardMaterial({...makePbrMaps('stone'),roughness:.92,bumpScale:.019});
  const snow=pbr('#bfcfd3',.86);snow.side=T.DoubleSide;
  const linen=pbr('#d9bd92',.92);linen.side=T.DoubleSide;
  const glass=new T.MeshStandardMaterial({color:'#f09a43',emissive:'#ff942f',emissiveIntensity:.85,roughness:.23,metalness:.10,transparent:true,opacity:.35,depthWrite:false});
  const filament=new T.MeshBasicMaterial({color:new T.Color('#ffce83').multiplyScalar(2.5),side:T.DoubleSide});
  shop.part('hand-split slate paving',horizontal(9.6,8.6),slate(),[0,0,0]);
  shop.part('wool cinema carpet',horizontal(4.4,2.85),kilim(),[0,.018,1.175]);
  fringe(shop,linen);balustrade(shop,iron,masonry,snow,brass);
  const bulbs=festoons(shop,iron,brass,glass,filament);
  scatter(shop,pbr('#614730',.89),brass,pbr('#883f32',.52));
  const root=shop.build('Snowbound roof terrace'),glow=lampBloom(bulbs);
  root.add(glow);
  for(const child of root.children)if(child instanceof T.Mesh && child.material===glass)child.userData.wireframeMode='skip';
  return {root,setLampTone(tone:LampTone){
    const color=tone==='glacial'?'#d7ecdf':tone==='champagne'?'#ffe3a1':'#ffbb65';
    glass.emissive.set(color);
    filament.color.set(color).multiplyScalar(2.5);glow.material.uniforms.tint.value.set(color);
  },dispose(){disposeGeometryTree(root);root.clear();}};
}
