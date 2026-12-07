import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

function nightPanorama(){
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=512;
  const c=canvas.getContext('2d');if(!c)throw new Error('Rooftop night panorama unavailable');
  const rand=seededRandom(581);
  const noise=Float32Array.from({length:256*64},()=>rand());
  function value(x:number,y:number){
    const ix=Math.floor(x),iy=Math.floor(y);let sx=x-ix,sy=y-iy;
    sx=sx*sx*(3-2*sx);sy=sy*sy*(3-2*sy);
    const at=(dx:number,dy:number)=>noise[((iy+dy)&63)*256+((ix+dx)&255)];
    return (at(0,0)*(1-sx)+at(1,0)*sx)*(1-sy)+(at(0,1)*(1-sx)+at(1,1)*sx)*sy;
  }
  const image=c.createImageData(canvas.width,canvas.height);
  for(let y=0;y<512;y++){
    const horizon=Math.exp(-Math.pow((y-249)/49,2));
    for(let x=0;x<2048;x++){
      const c1=value(x/64,y/17),c2=value(x/16+c1*2,y/8+c1*2);
      const cloud=Math.max(0,c1*.7+c2*.3-.33)*(.24+horizon*.8);
      const grain=(rand()-.5)*1.8,i=4*(y*2048+x);
      image.data[i]=5+14*horizon+cloud*40+grain;
      image.data[i+1]=13+21*horizon+cloud*48+grain;
      image.data[i+2]=23+23*horizon+cloud*48+grain;
      image.data[i+3]=255;
    }
  }
  c.putImageData(image,0,0);
  for(let i=0;i<590;i++){
    const y=rand()*229,x=rand()*2048,r=rand();
    c.fillStyle='rgba(211,219,214,'+(.07+r*r*.44)+')';c.fillRect(x,y,r>.98?1.45:.6+rand()*.4,r>.98?1.45:.8);
  }
  // Atmospheric valleys softened into the horizon beyond the three-dimensional district.
  const horizon=c.createLinearGradient(0,231,0,287);
  horizon.addColorStop(0,'rgba(37,53,66,0)');horizon.addColorStop(.63,'rgba(38,55,65,.6)');horizon.addColorStop(1,'#273a47');
  c.fillStyle=horizon;c.fillRect(0,231,2048,56);c.fillStyle='#273a47';c.fillRect(0,287,2048,225);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping;
  const sky=new T.Mesh(new T.SphereGeometry(145,32,18),new T.MeshBasicMaterial({map:texture,side:T.BackSide,fog:false,depthWrite:false,toneMapped:false}));
  sky.userData.wireframeMode='skip';sky.renderOrder=-12;sky.name='Winter cloud banks and lamplit distant ridgelines';
  return sky;
}

function willowTrails(){
  const rng=seededRandom(8742);
  const origins=[[-37,12,-44],[-18,12,-55],[2,13,-48],[19,10,-41],[37,14,-32],[44,12,-15],[-40,8,-12],[-31,12,20],[14,12,42]];
  const pos:number[]=[],rays:number[]=[],colors:number[]=[],timing:number[]=[];
  origins.forEach(([x,y,z],i)=>{
    const n=i%3===0?54:43,scale=2.4+rng()*1.9;
    for(let j=0;j<n;j++){
      const longitude=j*2.39996+rng()*.15,angle=Math.acos(2*(j+rng()*.5)/n-1);
      const ray=[scale*Math.cos(longitude)*Math.sin(angle),scale*(.35+Math.cos(angle)),scale*Math.sin(longitude)*Math.sin(angle)];
      const light=new T.Color(i%5===2?0x92c58c:i%3===1?0xf8d8a8:0xffb052).multiplyScalar(.65+rng()*1.2),seed=rng();
      for(let k=0;k<14;k++){
        for(const u of [k/14,(k+1)/14]){
          pos.push(x,y,z);rays.push(...ray);colors.push(light.r,light.g,light.b);
          timing.push(u,(i*.631+.19)%1,seed,i);
        }
      }
    }
  });
  const meteors=[[-24,18,-43],[7,22,-51],[31,16,-32],[-45,17,11],[18,20,42]];
  meteors.forEach(([x,y,z],i)=>{
    for(let k=0;k<9;k++){
      for(const u of [k/9,(k+1)/9]){
        pos.push(x,y,z);rays.push(4.7,-2.6,.75);colors.push(.88,.84,.70);
        timing.push(u,(i*.193+.09)%1,0,12);
      }
    }
  });
  const geom=new T.BufferGeometry();
  for(const [name,array,size] of [['position',pos,3],['ray',rays,3],['color',colors,3],['timing',timing,4]] as const){
    geom.setAttribute(name,new T.Float32BufferAttribute(array,size));
  }
  const mat=new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:{value:0},activity:{value:0},meteors:{value:0}},vertexShader:`
      attribute vec3 ray; attribute vec4 timing;
      uniform float time,activity,meteors; varying float light; varying vec3 tint;
      void main(){
        float age=fract(time*.15+timing.y+0.17),u=timing.x;
        float life=clamp(age*1.24,0.,1.), travel=life*(.10+.90*u);
        vec3 w=position+ray*(1.86*travel-.57*travel*travel);
        w.y+=1.74*travel-4.8*travel*travel+sin(timing.z*23.+travel*8.)*.065*travel;
        float decay=1.-smoothstep(.56,.92,age);
        float gap=mix(.19,1.,smoothstep(.12,.48,fract(u*3.5+timing.z*7.-time*.32)));
        float ignition=activity*step(timing.w,9.);
        light=ignition*smoothstep(.015,.14,age)*decay*(.035+.91*pow(u,1.55))*gap;
        if(timing.w>10.){
          float m=fract(time*.12+timing.y),f=clamp(m/.20,0.,1.);
          w=position+ray*(2.*f-.62*(1.-u));
          light=meteors*(1.-smoothstep(.13,.20,m))*smoothstep(0.,.025,m)*u*u;
        }
        tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);
      }`,fragmentShader:`
      varying float light;varying vec3 tint;
      void main(){ if(light<.008)discard;gl_FragColor=vec4(tint*2.4,light);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  const lines=new T.LineSegments(geom,mat);lines.name='Champagne, ivory and willow-green midnight fireworks';
  lines.frustumCulled=false;lines.userData.wireframeMode='skip';
  return {lines,material:mat};
}

export function citySky(chimneys:number[]){
  const group=new T.Group(),sky=nightPanorama(),willows=willowTrails();
  group.add(sky,willows.lines);
  const rand=seededRandom(434),smoke:number[]=[],phase:number[]=[];
  for(let i=0;i<chimneys.length;i+=3){
    for(let j=0;j<5;j++){
      smoke.push(chimneys[i],chimneys[i+1],chimneys[i+2]);phase.push(j/5,rand(),rand());
    }
  }
  const smokeGeo=new T.BufferGeometry();
  smokeGeo.setAttribute('position',new T.Float32BufferAttribute(smoke,3));
  smokeGeo.setAttribute('phase',new T.Float32BufferAttribute(phase,3));
  const smokeMat=new T.ShaderMaterial({uniforms:{time:{value:0}},transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 phase;uniform float time;varying float a;
      void main(){float t=fract(time*.095+phase.x+phase.y*.14);
      vec3 p=position+vec3(.92*t*t+sin(6.*t+phase.z)*.09,1.75*t,sin(t*4.+phase.y)*.15);
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp((.12+.77*t)*390./max(1.,-mv.z),1.,42.);
      a=sin(3.14159*t)*.15;}`,
    fragmentShader:`varying float a;void main(){vec2 q=gl_PointCoord-.5;float d=dot(q,q);
      if(d>.25)discard;gl_FragColor=vec4(.30,.36,.40,a*(1.-smoothstep(.003,.25,d)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  const wisps=new T.Points(smokeGeo,smokeMat);wisps.name='Woodsmoke rising from the chimney pots';wisps.userData.wireframeMode='skip';group.add(wisps);
  return {root:group,update(time:number,activity:number,meteors:boolean){
    smokeMat.uniforms.time.value=time;willows.material.uniforms.time.value=time;willows.material.uniforms.activity.value=activity;willows.material.uniforms.meteors.value=meteors?1:0;
  }};
}
