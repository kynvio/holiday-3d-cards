import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

export function makeNebulaSky() {
  const rnd=seededRandom(204712), bytes=new Uint8Array(256*256);
  for(let i=0;i<bytes.length;i++) bytes[i]=Math.floor(rnd()*256);
  const dust=new T.DataTexture(bytes,256,256,T.RedFormat);
  dust.magFilter=T.LinearFilter; dust.minFilter=T.LinearFilter;
  dust.wrapS=dust.wrapT=T.RepeatWrapping; dust.needsUpdate=true;
  const material=new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, fog:false, uniforms:{grain:{value:dust}},
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D grain; varying vec3 ray;
    float cloud(vec2 p){
      float s=0.,a=.53;
      for(int i=0;i<5;i++){s+=a*texture2D(grain,p/256.).r;p=mat2(1.61,-1.35,1.35,1.61)*p+vec2(12.7,19.3);a*=.49;}
      return s;
    }
    void main(){
      vec3 d=normalize(ray);vec2 p=vec2(atan(d.x,-d.z),asin(d.y));
      vec2 v=p*10.+vec2(98.4,23.);
      float f=cloud(v*.73);float w=cloud(v*1.55+3.5*f);
      float belt=exp(-2.35*abs(p.y-p.x*.22-.48*sin(1.6*p.x)-.48*(f-.5)+.06));
      float structure=smoothstep(.34,.79,w*.72+f*.28);
      float filament=pow(max(0.,1.-abs(.515-cloud(v*1.53+w*2.7))*10.),3.);
      float lace=cloud(v*18.+f*5.);
      float gas=belt*structure*(.45+filament*.65);
      vec3 c=mix(vec3(.0024,.0035,.006),vec3(.004,.014,.018),.7+f*.3);
      c+=vec3(.008,.035,.047)*gas;
      c+=vec3(.012,.029,.034)*filament*belt*structure*lace;
      c+=vec3(.10,.067,.024)*pow(smoothstep(.53,.78,lace)*filament*belt,2.);
      // Two cold molecular clouds catch starlight off-axis, leaving the optic in clear sky.
      float corners=smoothstep(.86,.994,max(dot(d,vec3(-.80,.24,-.55)),dot(d,vec3(.31,-.41,-.857))));
      float dustVeil=corners*(.18+.82*filament)*smoothstep(.39,.73,lace*.55+w*.45);
      c+=vec3(.054,.036,.016)*dustVeil;
      gl_FragColor=vec4(c,1.);
    }`
  });
  const sky = new T.Group();sky.name='Deep teal nebula and fixed stars';sky.userData.wireframeMode='skip';
  const dome=new T.Mesh(new T.SphereGeometry(135,48,24),material);dome.renderOrder=-10;sky.add(dome);
  const coords:number[]=[], colors:number[]=[], sizes:number[]=[];
  const cool=new T.Color('#a9cdda'),gold=new T.Color('#e5bd7b'), ivory=new T.Color('#edeada');
  for(let i=0;i<12500;i++) {
    const y=rnd()*2-1,a=rnd()*Math.PI*2,r=119+4*rnd(),h=Math.sqrt(1-y*y);
    coords.push(Math.sin(a)*h*r,y*r,-Math.cos(a)*h*r);
    const col=i%11===0?gold:i%4===0?ivory:cool;
    const luminance=.21+1.25*Math.pow(rnd(),2);
    colors.push(col.r*luminance,col.g*luminance,col.b*luminance); sizes.push(.55+2.6*Math.pow(rnd(),6));
  }
  // A sparse veil of amber grains is fixed in sky coordinates as the camera orbits.
  const mote=new T.Vector3(), tangent=new T.Vector3(), north=new T.Vector3();
  for(const center of [new T.Vector3(-.80,.24,-.55).normalize(),new T.Vector3(.31,-.41,-.857).normalize()]){
    tangent.set(-center.z,0,center.x).normalize();north.crossVectors(center,tangent);
    for(let i=0;i<950;i++){
      const a=rnd()*Math.PI*2, radius=Math.sqrt(-2*Math.log(Math.max(.0001,rnd())));
      const u=radius*Math.cos(a)*.127, v=radius*Math.sin(a)*.053+.45*u;
      mote.copy(center).addScaledVector(tangent,u).addScaledVector(north,v).normalize().multiplyScalar(122);
      coords.push(mote.x,mote.y,mote.z);
      const l=.10+.55*rnd()**3; colors.push(gold.r*l,gold.g*l,gold.b*l); sizes.push(.58+1.12*rnd()**3);
    }
  }
  const stars=new T.BufferGeometry();
  stars.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  stars.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  stars.setAttribute('kSize',new T.Float32BufferAttribute(sizes,1));
  const starMat=new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute float kSize;varying vec3 tint;void main(){tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=kSize;}`,
    fragmentShader:`varying vec3 tint;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(tint,1.-smoothstep(.12,1.,r));}`
  });
  const points=new T.Points(stars,starMat);points.renderOrder=-8;sky.add(points);
  return {sky,dispose:()=>dust.dispose()};
}
