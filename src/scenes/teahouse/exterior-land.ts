import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Workshop, seededRandom, type XYZ } from '../../engine/geometry';
import { noise } from './exterior-atmosphere';

function geometry(vertices:number[],indices:number[]){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function stoneShader(field:T.Texture,alps:boolean){
  return new T.ShaderMaterial({
    uniforms:{field:{value:field},farMountain:{value:alps?1:0}},side:T.DoubleSide,
    vertexShader:`varying vec3 wp;varying vec3 vn;
      void main(){wp=(modelMatrix*vec4(position,1.)).xyz;vn=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:`uniform sampler2D field;uniform float farMountain;varying vec3 wp;varying vec3 vn;
      void main(){
        vec3 deriv=normalize(cross(dFdx(wp),dFdy(wp)));vec3 n=normalize(mix(normalize(vn),deriv*(gl_FrontFacing?1.:-1.),.52));
        if(n.y<-.8&&farMountain>.5)n=-n;
        vec2 uv=vec2(wp.x+.49*wp.z,wp.y-.21*wp.x+.32*wp.z);
        vec3 f=texture2D(field,uv*vec2(.112,.045)).rgb;
        float grain=texture2D(field,uv*.37).g;
        float seams=abs(fract(uv.x*.69+uv.y*.24+1.6*f.r+grain*.11)-.5);
        float crack=smoothstep(.02,.12,seams),diff=max(0.,dot(n,normalize(vec3(-.58,.84,-.69))));
        vec3 granite=mix(vec3(.014,.025,.031),vec3(.107,.115,.112),f.r*.61+grain*.39);
        granite*= (.57+.8*diff)*(.63+.37*crack);
        float corr=texture2D(field,uv*vec2(.22,.048)+f.gr*.17).g;
        float snow=smoothstep(.43,.69,n.y+.74*(f.r-.5)+.58*(corr-.5)+.35*(grain-.5)-.04*farMountain);
        float gully=smoothstep(.10,.48,corr+.12*(grain-.5));snow*=.41+.59*gully;
        vec3 frost=mix(vec3(.045,.070,.097),vec3(.26,.335,.397),diff)*(.79+.31*grain);
        vec3 color=mix(granite,frost,snow);
        float haze=farMountain*clamp((length(wp.xz)-43.)/110.,0.,.7);
        gl_FragColor=vec4(mix(color,vec3(.070,.113,.151),haze),1.);
      }`
  });
}

export function mountains(group:T.Group,field:T.Texture){
  const verts:number[]=[],indices:number[]=[],around=228,across=14;
  const ridges=[{r:66,base:-17,amplitude:19},{r:109,base:-13,amplitude:27}];
  for(const [layer,{r,base,amplitude}] of ridges.entries()){
    const offset=verts.length/3;
    for(let j=0;j<=across;j++)for(let i=0;i<around;i++){
      const u=i*2*Math.PI/around,dist=r+(j/across-.5)*36, x=dist*Math.cos(u),z=dist*Math.sin(u);
      const crest=(.32+noise(Math.cos(u)*3+14+layer*9,Math.sin(u)*3+30)*.54
        +.30*noise(Math.cos(u)*10,Math.sin(u)*10+5));
      const axis=.48+.15*Math.sin(u*5+.8)+.12*Math.cos(u*8);
      const spur=1.-Math.min(1.,Math.abs(j/across-axis)*2.3);
      const cut=1.-Math.abs(noise(x*.13+12,z*.13)*2-1);
      const jag=noise(x*.37+48,z*.37)*1.18;
      const peakAdd=3*Math.pow(Math.abs(Math.cos(u*4+.24)),9);
      const y=base+spur*spur*(amplitude*crest+peakAdd)+cut*2.4+jag;
      verts.push(x,y,z);
    }
    for(let j=0;j<across;j++)for(let i=0;i<around;i++){
      const a=offset+j*around+i,b=offset+j*around+(i+1)%around,c=a+around,d=b+around;
      indices.push(a,b,c,b,d,c);
    }
  }
  const mesh=new T.Mesh(geometry(verts,indices),stoneShader(field,true));
  mesh.name='月光雪岭与冰蚀山脊';mesh.userData.wireframeMode='skip';group.add(mesh);
}

export function crag(group:T.Group,field:T.Texture){
  const verts:number[]=[],indices:number[]=[],angles=92;
  const profiles=[
    [0,-.91],[.74,-.94],[.96,-1.64],[1.015,-2.7],[.98,-4.0],[1.03,-5.9],[1.00,-7.6],[1.04,-9.5],
    [1.02,-11.2],[1.12,-13.6],[1.28,-16.8],[1.55,-19.5],[1.82,-23.8],[2.35,-30.],
  ];
  for(let j=0;j<profiles.length;j++)for(let i=0;i<angles;i++){
    const a=i*Math.PI*2/angles,c=Math.cos(a),s=Math.sin(a),[size,level]=profiles[j];
    const erosion=Math.min(1.,Math.max(0.,(j-2)/4.));
    const flute=.94+(.13+.14*erosion)*(noise(c*4+.08*j+10,s*4+42)-.5)+(.022+.047*erosion)*Math.sin(a*13+.23*j);
    const ridge=Math.pow(Math.max(c*.48+s*.85,0),5)*Math.max(0.,j-5)*2.1;
    verts.push(size*c*(9.5*flute+ridge)+.17*Math.min(j,10),
      level+(j>1?(noise(c*8+j*.48,s*8+10)-.5)*(j<4?.68:2.1):0.),
      -3.8+size*s*(11.9*flute+ridge));
  }
  for(let j=0;j<profiles.length-1;j++)for(let i=0;i<angles;i++){
    const a=j*angles+i,b=j*angles+(i+1)%angles,c=a+angles,d=b+angles;
    indices.push(a,b,c,b,d,c);
  }
  const mat=stoneShader(field,false);
  const base=new T.Mesh(geometry(verts,indices),mat);base.name='茶亭花岗岩峰顶与连脊';group.add(base);
  const rng=seededRandom(5832),faces:T.BufferGeometry[]=[];
  // Embed each jointed outcrop into an actual face of the same radial mesh.
  for(let i=0;i<72;i++){
    const j=4+Math.floor(rng()*8),k=Math.floor(rng()*angles);
    const loc=(j*angles+k)*3,a=k*2*Math.PI/angles;
    const sx=.63+rng()*.95,sy=.96+2.3*rng(),sz=.64+rng()*.99;
    const rock=new T.DodecahedronGeometry(1,0);
    rock.scale(sx,sy,sz).rotateZ((rng()-.5)*.42).rotateY(a)
      .translate(verts[loc]-.55*sx*Math.cos(a),verts[loc+1]-.55,verts[loc+2]-.55*sz*Math.sin(a));
    faces.push(rock);
  }
  const sides=new T.Mesh(mergeGeometries(faces)!,mat);faces.forEach(g=>g.dispose());sides.name='断裂岩柱和积雪台肩';group.add(sides);

  // Glacial arêtes climb out of the valleys, join under the house, and continue
  // down into the ranges. The first spine is intentionally visible from the north porch.
  const ridgeVerts:number[]=[],ridgeIndices:number[]=[];
  for(let chain=0;chain<3;chain++){
    const offset=ridgeVerts.length/3,long=65,cross=14;
    for(let i=0;i<=long;i++)for(let j=0;j<=cross;j++){
      const t=i/long,u=2*j/cross-1;
      let x,z,spine,width;
      if(chain===0){
        x=3+t*62;z=-2-t*9+4*Math.sin(t*6.2);
        spine=-2.7-17.4*Math.pow(t,.73)+3.1*Math.sin(6.9*t)-2.*Math.sin(18.*t);
        width=6.3+8.4*t;
      }else if(chain===1){
        x=-11-t*52;z=18+8*Math.sin(t*5.1);
        spine=-22+10*Math.sin(t*3.4)+3*Math.sin(t*8.2);width=8+6*t;
      }else{
        x=12+t*63;z=25+7*Math.cos(t*3.8);
        spine=-25+13*Math.sin(t*3.3)+3*Math.sin(t*9.7);width=8+5*t;
      }
      const side=Math.abs(u),crumple=noise(x*.13+5,u*4+.8)*2.8-1.4;
      z+=u*(width+1.65*crumple);
      const y=spine-side**.8*(width*.69+3)+crumple+1.1*noise(x*.42,z*.41);
      ridgeVerts.push(x,y,z);
    }
    for(let i=0;i<long;i++)for(let j=0;j<cross;j++){
      const a=offset+i*(cross+1)+j,b=a+1,c=a+cross+1,d=c+1;
      if(chain===1)ridgeIndices.push(a,c,b,b,c,d);else ridgeIndices.push(a,b,c,b,d,c);
    }
  }
  const ridge=new T.Mesh(geometry(ridgeVerts,ridgeIndices),mat);ridge.name='连接山巅与谷底的三条冰蚀山脊';group.add(ridge);
}

// The pool stones have irregular crowns and broadly rounded shoulders. The same
// slope-sensitive granite surface deposits snow only on the upward-facing facets.
export function poolStoneMaterial(field:T.Texture){return stoneShader(field,false);}
export function poolStones(group:T.Group,material:T.Material){
  const rng=seededRandom(17494),geos:T.BufferGeometry[]=[];
  for(let i=0;i<39;i++){
    const a=i*2*Math.PI/39;
    if(Math.sin(a)>.55 && Math.abs(Math.cos(a))<.60)continue;
    const x=Math.cos(a)*(5.4+.25*rng()),z=-9.36+Math.sin(a)*(3.65+.2*rng());
    const rock=new T.DodecahedronGeometry(1,1);
    const pos=rock.getAttribute('position');
    for(let j=0;j<pos.count;j++){
      const px=pos.getX(j),py=pos.getY(j),pz=pos.getZ(j);
      const distortion=.80+.32*noise(px*2+i+py,pz*2+py*.8);
      pos.setXYZ(j,px*distortion,py*distortion,pz*distortion);
    }
    rock.computeVertexNormals();rock.scale(.69+.64*rng(),.36+rng()*.59,.56+rng()*.55).rotateY(a)
      .translate(x,-.45,z);
    geos.push(rock);
  }
  const rim=new T.Mesh(mergeGeometries(geos)!,material);geos.forEach(g=>g.dispose());rim.name='覆雪露天池青石';group.add(rim);
}

export function alpinePines(group:T.Group,sites:XYZ[],near:boolean){
  const rng=seededRandom(near?81:604),wood=new Workshop();
  const bark=new T.MeshStandardMaterial({color:'#4b3a28',roughness:1,emissive:'#241b13',emissiveIntensity:.68});
  const trianglePositions:number[]=[],tints:number[]=[];
  const green=new T.Color(),snow=new T.Color();
  function tri(a:XYZ,b:XYZ,c:XYZ,color:T.Color){
    trianglePositions.push(...a,...b,...c);for(let i=0;i<3;i++)tints.push(color.r,color.g,color.b);
  }
  function tuft(x:number,y:number,z:number,r:number){
    const sides=10,edge:XYZ[]=[],inner:XYZ[]=[],top:XYZ=[x-.09*r,y+.23*r,z+.05*r];
    for(let i=0;i<sides;i++){
      const a=i*6.2832/sides,radius=r*(.73+.37*rng());
      edge.push([x+Math.cos(a)*radius,y+(rng()-.5)*.19*r,z+Math.sin(a)*radius*.66]);
      inner.push([x+Math.cos(a)*radius*.66,y+(.09+.085*rng())*r,z+Math.sin(a)*radius*.50]);
    }
    for(let i=0;i<sides;i++){
      const a=edge[i],b=edge[(i+1)%sides];
      snow.setRGB(.15+.054*rng(),.19+.053*rng(),.22+.06*rng());
      green.setRGB(.013+.021*rng(),.035+.025*rng(),.028+.013*rng());
      const ia=inner[i],ib=inner[(i+1)%sides];tri(ib,ia,top,snow);tri(ia,ib,a,i%5===0?snow:green);tri(a,ib,b,green);tri(a,b,[x,y-r*.13,z],green);
      for(let j=0;j<3;j++){
        const t=rng(),xx=mix(a[0],b[0],t),zz=mix(a[2],b[2],t);
        tri([xx,y+.074*r,zz],[xx+.11*r,y,zz+.085*r],[x+(xx-x)*1.18,y-(.08+.12*rng())*r,z+(zz-z)*1.22],green);
      }
    }
  }
  for(const [x,y,z] of sites){
    const h=near?3.9:2.5+rng()*1.1,sign=x<0?1:-1;
    const trunk:XYZ[]=[[x,y,z],[x-.19*sign*h,y+h*.34,z+.13*h],[x+.10*sign*h,y+h*.57,z+.09*h],[x+.31*sign*h,y+h*.76,z],[x+.18*sign*h,y+h,z-.07*h]];
    trunk.slice(1).forEach((b,i)=>wood.rod('扭转松干',bark,trunk[i],b,h*(.082-.016*i),7));
    for(let i=0;i<13;i++){
      const a=i*2.39996+.2,ratio=i/13,idx=ratio<.24?1:ratio<.74?2:3;
      const origin=trunk[idx],length=h*(.88-.54*ratio);
      const b:XYZ=[origin[0]+Math.cos(a)*length*.50,origin[1]-.07*h,origin[2]+Math.sin(a)*length*.45];
      const c:XYZ=[origin[0]+Math.cos(a)*length,origin[1]+.08*h,origin[2]+Math.sin(a)*length*.78];
      wood.rod('苍松水平侧枝',bark,origin,b,h*(.040-.013*ratio),5);
      wood.rod('回锋小枝',bark,b,c,h*.018,5);
      for(let j=0;j<3;j++){
        tuft(c[0]+(rng()-.5)*length*.44,c[1]+rng()*.22,c[2]+(rng()-.5)*length*.39,h*(.11+.085*rng()));
      }
    }
    tuft(trunk[4][0],trunk[4][1],trunk[4][2],h*.26);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(trianglePositions,3));g.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  const canopy=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));canopy.name='雪压轮生松针簇';canopy.userData.wireframeMode='sparse';
  group.add(wood.build('迎客古松虬干'),canopy);
}
function mix(a:number,b:number,t:number){return a+(b-a)*t;}
