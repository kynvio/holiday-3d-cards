import * as T from 'three';
import { Workshop, lathe, type XYZ } from '../../engine/geometry';
import type { LampTone } from '../../engine/types';
import type { IslandFinishes } from './island-finishes';

const TAU=Math.PI*2;
const tones={
  amber:     {glass:0xffdb96,glint:0xffc282,beam:[.89,.42,.133]},
  champagne: {glass:0xf9e9c6,glint:0xffe1aa,beam:[.74,.52,.29]},
  glacial:   {glass:0xd8edf0,glint:0xcae8ec,beam:[.31,.53,.65]}
} as const;
export function makeBeacon(w:Workshop,m:IslandFinishes,origin:XYZ) {
  const [x,y,z]=origin;
  const lens=new Workshop(), focus=new T.MeshStandardMaterial({color:tones.amber.glass,emissive:0xffce73,emissiveIntensity:2.65,roughness:.19,metalness:.16});
  const rib=new T.MeshStandardMaterial({color:0xdca867,emissive:0xb9742d,emissiveIntensity:.57,roughness:.17,metalness:.28});
  const cage=(r:number,h:number,a:number):XYZ=>[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r];
  w.part('arris and cantilevered balcony',lathe([[1.31,-1.27],[1.45,-1.18],[1.50,-1.02],[1.81,-.96],[1.84,-.83],[1.79,-.76],[1.23,-.76]],48),m.iron,origin);
  for(let i=0;i<24;i++){
    const a=TAU*i/24;
    w.rod('balcony stanchion',m.bronze,cage(1.77,-.82,a),cage(1.77,-.18,a),.026,7);
    if(i%2===0)w.rod('balcony diagonal corbel',m.iron,cage(1.28,-1.44,a),cage(1.76,-.91,a),.055,6);
    if(i%3===0) {
      w.rod('lantern glazing bar',m.bronze,cage(1.27,-.76,a),cage(1.27,.89,a),.052,9);
      w.rod('glazing bead',m.iron,cage(1.28,-.58,a+.002),cage(1.28,.82,a+.002),.023,6);
    }
  }
  for(const [r,h,g] of [[1.77,-.18,.035],[1.77,-.48,.02],[1.29,-.67,.06],[1.29,.18,.022],[1.32,.89,.075]])w.ring('turned lantern molding',m.bronze,[x,y+h,z],r,g,[Math.PI/2,0,0],48);
  w.part('spun copper ogee cap',lathe([[1.47,.84],[1.54,.93],[1.51,1.02],[1.38,1.07],[1.22,1.19],[1.,1.36],[.71,1.52],[.38,1.60],[.18,1.63],[.095,1.76]],40),m.iron,origin);
  for(let i=0;i<12;i++){
    const a=i*TAU/12, pts=[[1.48,1.0],[1.22,1.2],[.74,1.5],[.19,1.66]];
    for(let j=1;j<pts.length;j++)w.rod('standing seam',m.bronze,cage(pts[j-1][0],pts[j-1][1],a),cage(pts[j][0],pts[j][1],a),.018,5);
  }
  w.oval('lightning finial',m.bronze,[x,y+1.78,z],[.145,.17,.145]);
  w.drum('lightning rod',m.bronze,[x,y+2.09,z],.009,.034,.56);
  const profile:[number,number][]=[];
  for(let i=0;i<=16;i++) {
    const h=-.67+i*.081, r=.48+.15*Math.cos(h*2.15);
    profile.push([r-.035,h],[r+.035,h+.017],[r+.025,h+.032]);
  }
  lens.part('stepped annular Fresnel prism',lathe(profile,48),rib,[0,0,0]);
  lens.oval('central luminous mantle',focus,[0,0,0],[.48,.57,.48],[0,0,0],22);
  for(let f=0;f<4;f++){
    const a=f*Math.PI/2;
    for(let j=1;j<6;j++)lens.ring('concentric bullseye optic',j%2?focus:rib,[Math.sin(a)*.605,.02,Math.cos(a)*.605],j*.095,.026,[0,a,0],32);
  }
  const rotor=lens.build('rotating four-panel Fresnel optic');rotor.position.set(...origin);
  const glassMat=new T.MeshPhysicalMaterial({color:0xc9dad1,roughness:.14,metalness:.12,opacity:.075,transparent:true,depthWrite:false,side:T.DoubleSide});
  const glass=new T.Mesh(new T.CylinderGeometry(1.275,1.275,1.59,8,1,true),glassMat);
  glass.name='exterior lantern glass';glass.position.set(x,y+.055,z);glass.userData.wireframeMode='skip';
  const beamTint=new T.Color(...tones.amber.beam),glint=new T.Color(tones.amber.glint);
  const beamMat=new T.ShaderMaterial({
    uniforms:{beamTint:{value:beamTint}},
    side:T.DoubleSide, transparent:true, depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 vUv;void main(){
      vUv=uv;vec3 pivot=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
      vec3 axis=normalize((modelMatrix*vec4(1.,0.,0.,0.)).xyz);
      vec3 across=normalize(cross(axis,normalize(cameraPosition-pivot)));
      vec3 p=pivot+axis*(uv.x*14.)+across*((uv.y-.5)*2.*(.27+uv.x*3.28));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`uniform vec3 beamTint;varying vec2 vUv;void main(){
      float t=vUv.x,h=abs(2.*vUv.y-1.);
      float edge=exp(-2.9*h*h)*(1.-smoothstep(.55,1.,h));
      float rays=.98+.02*cos(h*28.+t*2.);
      float a=edge*exp(-5.78*t)*rays*(1.-smoothstep(.68,1.,t));
      gl_FragColor=vec4(beamTint,a*.84);
    }`,
  });
  const sweep=new T.Group();sweep.name='paired lighthouse sweep';sweep.position.set(...origin);sweep.userData.wireframeMode='skip';
  const beamGeo=new T.PlaneGeometry(1,1,56,1);
  for(let i=0;i<2;i++) {
    const beam=new T.Mesh(beamGeo,beamMat);beam.rotation.y=i*Math.PI;
    beam.frustumCulled=false;sweep.add(beam);
  }
  const glassTarget=focus.color.clone(),beamTarget=beamTint.clone(),glintTarget=glint.clone();
  let lampTone:LampTone='amber',transition=0;
  return {rotor,sweep,glass,glint,
    setLampTone(tone:LampTone){
      if(tone===lampTone)return;
      lampTone=tone;
      const tint=tones[tone];
      glassTarget.setHex(tint.glass);beamTarget.fromArray(tint.beam);glintTarget.setHex(tint.glint);
      transition=1;
    },
    updateTone(dt:number){
      if(transition<=0)return;
      // Match the host's one-second emissive transition on the optical surfaces.
      transition-=dt;
      const weight=transition<=0?1:1-Math.exp(-6*dt);
      focus.color.lerp(glassTarget,weight);beamTint.lerp(beamTarget,weight);glint.lerp(glintTarget,weight);
    }
  };
}
