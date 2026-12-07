import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const fade=(x:number)=>x*x*(3-2*x);
const random=seededRandom(112763);
const table=Float32Array.from({length:256*256},random);
export function noise(x:number,y:number) {
  const i=Math.floor(x),j=Math.floor(y),u=fade(x-i),v=fade(y-j);
  const at=(a:number,b:number)=>table[((b&255)<<8)+(a&255)];
  return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v);
}

export function fieldTexture(){
  const size=512, bytes=new Uint8Array(size*size*4);
  // All octaves tile exactly. The broad cloud density and fine rock grain occupy separate channels.
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const k=(x+y*size)*4;
    const sample=(freq:number,offset:number)=>{
      const u=x*freq/size,v=y*freq/size,i=Math.floor(u),j=Math.floor(v);
      const at=(a:number,b:number)=>table[(((b%freq+offset)&255)<<8)+((a%freq+offset)&255)];
      return mix(mix(at(i,j),at(i+1,j),fade(u-i)),mix(at(i,j+1),at(i+1,j+1),fade(u-i)),fade(v-j));
    };
    const a=sample(8,13),b=sample(16,37),c=sample(32,9),d=sample(64,81),e=sample(128,107);
    bytes[k]=255*(.44*a+.27*b+.16*c+.085*d+.045*e);
    bytes[k+1]=255*(.48*c+.3*d+.15*e+.07*sample(256,43));
    bytes[k+2]=255*(.68*sample(4,127)+.32*sample(8,14));bytes[k+3]=255;
  }
  const texture=new T.DataTexture(bytes,size,size);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;return texture;
}

const vertex=`
varying vec3 wp;
void main(){vec4 p=modelMatrix*vec4(position,1.); wp=p.xyz; gl_Position=projectionMatrix*viewMatrix*p;}`;

export function buildSky(group:T.Group,field:T.Texture){
  const sky=new T.Mesh(new T.SphereGeometry(178,36,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{field:{value:field}},vertexShader:vertex,
    fragmentShader:`uniform sampler2D field;varying vec3 wp;
    float hash(vec2 p){return fract(sin(dot(p,vec2(23.31,46.17)))*23514.619);}
    float stars(vec2 st,float freq,float threshold){
      vec2 c=st*freq,i=floor(c),f=fract(c)-vec2(hash(i),hash(i+311.1));
      float h=hash(i+31.17),d=length(f),rad=.035+.13*pow(h,12.);
      return (1.-smoothstep(rad*.12,rad+max(fwidth(c.x),fwidth(c.y))*.27,d))*step(threshold,h)*h;
    }
    void main(){
      vec3 dir=normalize(wp);vec2 uv=vec2(atan(dir.z,dir.x)/6.2831853,asin(dir.y)/3.14159265);
      float height=clamp(dir.y,0.,1.);
      vec3 col=mix(vec3(.034,.073,.113),vec3(.0014,.006,.017),smoothstep(-.05,.48,dir.y));
      float gal=exp(-abs(dir.y-.38-.29*sin(uv.x*6.28+1.))*12.);
      float dust=texture2D(field,uv*vec2(3.,5.)).r;
      col+=vec3(.017,.027,.039)*gal*smoothstep(.3,.69,dust);
      float star=stars(uv*vec2(1.,.5),940.,.66)*.26+stars(uv*vec2(1.,.5),340.,.86)*.76;
      col+=vec3(.66,.82,.99)*star*clamp(height*3.7+.2,.0,1.);
      // Where the foreground cumulus parts, the lowest, distant stratus is still
      // visible below the ridge. Anchor this layer to world space during an orbit.
      vec3 viewRay=normalize(wp-cameraPosition);
      if(viewRay.y<-.06){
        vec2 valley=cameraPosition.xz+viewRay.xz*(-35.-cameraPosition.y)/viewRay.y;
        float strata=texture2D(field,valley*.013).r;
        vec3 low=mix(vec3(.032,.045,.063),vec3(.116,.144,.162),strata);
        col=mix(col,low,smoothstep(.06,.22,-viewRay.y));
      }
      float m=distance(dir,normalize(vec3(.13,.171,-1.)));
      col+=vec3(.19,.26,.31)*exp(-m*54.);
      col+=vec3(1.5,1.57,1.53)*(1.-smoothstep(.0115,.013,m))*(.65+.45*texture2D(field,dir.xy*11.).g);
      gl_FragColor=vec4(col,1.);
    }`
  }));
  sky.renderOrder=-12;sky.name='月夜星河';sky.userData.wireframeMode='skip';group.add(sky);
}

// Bake periodic Perlin–Worley density once. Marching the shallow cloud deck in
// world coordinates gives passing ridges real occlusion and lit cumulus shoulders.
function cloudVolume(){
  const side=64,carriers=new Uint8Array(side**3),rng=seededRandom(37691);
  const cells=8,seeds=Float32Array.from({length:cells**3*3},rng);
  const at=(x:number,y:number,z:number)=>3*((x&7)+cells*((y&7)+cells*(z&7)));
  for(let z=0;z<side;z++)for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const px=x/8,py=y/8,pz=z/8,ix=px|0,iy=py|0,iz=pz|0;
    let nearest=2;
    for(let dz=-1;dz<2;dz++)for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){
      const c=at(ix+dx,iy+dy,iz+dz);
      const xx=ix+dx+seeds[c]-px,yy=iy+dy+seeds[c+1]-py,zz=iz+dz+seeds[c+2]-pz;
      nearest=Math.min(nearest,xx*xx+yy*yy+zz*zz);
    }
    carriers[x+side*(y+side*z)]=Math.min(255,255*Math.max(0,1.-Math.sqrt(nearest)*.80));
  }
  const texture=new T.Data3DTexture(carriers,side,side,side);
  texture.format=T.RedFormat;texture.type=T.UnsignedByteType;
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.wrapS=texture.wrapT=texture.wrapR=T.RepeatWrapping;texture.unpackAlignment=1;
  texture.needsUpdate=true;return texture;
}
export function buildClouds(group:T.Group,field:T.Texture){
  const volume=cloudVolume(),t={value:0};
  const material=new T.ShaderMaterial({
    glslVersion:T.GLSL3,transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{field:{value:field},volume:{value:volume},t},
    vertexShader:`out vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:`precision highp sampler3D;
      uniform sampler2D field;uniform sampler3D volume;uniform float t;in vec3 wp;out vec4 outColor;
      float density(vec3 p){
        vec2 xz=p.xz+vec2(t*.022,t*.011);
        float band=texture(field,xz*.009+vec2(.06,.38)).r;
        float top=-26.+band*10.7+2.8*sin(xz.x*.088+xz.y*.032);
        vec3 uv=vec3(xz.x,p.y*1.19,xz.y)*.017;
        float body=texture(volume,uv).r*.68+texture(volume,uv*2.81+vec3(.21,.1,.77)).r*.32;
        float height=top+body*6.8-p.y;
        float d=clamp(height*.39,0.,1.)*smoothstep(.27,.69,body+band*.24);
        float channel=smoothstep(.23,.65,texture(field,xz*.009+vec2(.36,.19)).b);
        float trail=abs(p.x-(24.+6.8*sin((p.z-14.)*.130)+3.1*sin((p.z-14.)*.303)));
        return d*smoothstep(-30.,-26.,p.y)*(.24+.76*channel)*(.19+.81*smoothstep(.0,7.,trail));
      }
      void main(){
        vec3 eye=cameraPosition,dir=normalize(wp-eye);
        if(dir.y>-.025)discard;
        float begin=max(0.,(-11.4-eye.y)/dir.y);
        float end=min((-30.-eye.y)/dir.y,begin+150.);
        float stepLength=(end-begin)/24.;
        float jitter=fract(sin(dot(floor(gl_FragCoord.xy),vec2(34.19,71.03)))*15632.51);
        vec3 p=eye+dir*(begin+(.36+jitter*.23)*stepLength);
        vec3 light=normalize(vec3(-.65,.61,-.43)),accum=vec3(0);float opacity=0.;
        for(int i=0;i<24;i++){
          float depth=clamp((-p.y-9.)/18.,0.,1.);
          vec2 foot=(p.xz-vec2(1.25,-3.8))/(vec2(10.2,12.3)*(1.+depth*.61));
          if(length(foot)<.81)break;
          float ridgeT=(p.x-3.)/62.;
          if(ridgeT>0.&&ridgeT<1.){
            float centerZ=-2.-ridgeT*9.+4.*sin(ridgeT*6.2),width=6.3+8.4*ridgeT;
            float top=-2.7-17.4*pow(ridgeT,.73)+3.1*sin(6.9*ridgeT)-2.*sin(18.*ridgeT);
            float flank=abs(p.z-centerZ)/width;
            if(flank<.81&&p.y<top-pow(flank,.8)*(width*.69+3.)-1.6)break;
          }
          float den=density(p);
          if(den>.012){
            float shade=clamp(.18+(den-density(p+light*2.45))*.89+(den-density(p+light*5.2))*.38,.0,1.);
            float alt=smoothstep(-26.,-13.,p.y);
            vec3 col=mix(vec3(.016,.028,.049),vec3(.190,.219,.248),clamp(shade*.77+alt*.28,0.,1.));
            float a=1.-exp(-den*stepLength*.40);
            accum+=(1.-opacity)*a*col;opacity+=(1.-opacity)*a;
            if(opacity>.981)break;
          }
          p+=dir*stepLength;
        }
        float farFade=1.-smoothstep(100.,153.,length(wp.xz));
        outColor=vec4(accum/max(opacity,.0001),opacity*farFade*.88);
      }`
  });
  const cloud=new T.Mesh(new T.PlaneGeometry(275,275).rotateX(-Math.PI/2),material);
  cloud.position.y=-11.4;cloud.name='月光层积云海';cloud.userData.wireframeMode='skip';cloud.renderOrder=1;
  group.add(cloud);return {t,volume};
}
