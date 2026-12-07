import * as T from 'three';
import { Workshop, lathe, type XYZ } from '../../engine/geometry';
import type { InteriorPalette } from './interior-surfaces';

export const lampCenter:XYZ=[-1.55,4.4,-2.55];

export function buildLantern(m:InteriorPalette) {
  const fixed=new Workshop(),turn=new Workshop();
  const ring=(w:Workshop,n:string,r:number,y:number,wire:number)=>w.ring(n,m.brass,[0,y,0],r,wire,[Math.PI/2,0,0],42);
  fixed.part('cast oil reservoir',lathe([[.01,.01],[.69,.01],[.68,.08],[.52,.15],[.5,.23],[.61,.28],[.55,.36],[.50,.39]],36),m.iron,[0,0,0]);
  for(const [r,y] of [[.66,.08],[.57,.23],[.63,.34],[.63,1.37],[.66,1.41],[.59,1.47]])ring(fixed,'rolled gallery bead',r,y,.025);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,x=.61*Math.sin(a),z=.61*Math.cos(a);
    fixed.rod('lantern glazing bar',m.iron,[x,.32,z],[x,1.43,z],.025);
    for(const y of [.37,.40,1.34])fixed.drum('bar collar',m.brass,[x,y,z],.038,.037,.033,[0,0,0],8);
    fixed.rod('crown leaf',m.brass,[x*.94,1.48,z*.94],[x*.7,1.77,z*.7],.018);
    fixed.oval('crown pearl',m.brass,[x*.72,1.76,z*.72],[.031,.047,.031],[0,0,0],6);
  }
  fixed.part('spun copper hood',lathe([[.67,1.42],[.63,1.47],[.49,1.53],[.38,1.62],[.31,1.68],[.12,1.72],[.09,1.77],[.03,1.82]],48),m.trim,[0,0,0]);
  fixed.oval('maritime finial',m.brass,[0,1.85,0],[.071,.10,.071]);
  // A stepped dioptric drum with a separate bullseye on each of its four optical panels.
  const profile:[number,number][]=[[.01,.36],[.42,.36]];
  for(let i=0;i<23;i++){
    const y=.36+i*.043, r=.395+.09*Math.sin(i/22*Math.PI);
    profile.push([r,y+.004],[r+.031,y+.031],[r+.01,y+.041]);
  }
  const amber=new T.ShaderMaterial({
    uniforms:{opticalTint:{value:new T.Color(1,1,1)}},
    vertexShader:'varying vec3 p; varying vec3 n; varying vec3 v; void main(){p=position;n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=-mv.xyz;gl_Position=projectionMatrix*mv;}',
    fragmentShader:`uniform vec3 opticalTint;varying vec3 p;varying vec3 n;varying vec3 v;void main(){
      float groove=fract((p.y-.36)/.043);float band=smoothstep(.11,.29,groove)*(1.-smoothstep(.61,.91,groove));
      float caustic=pow(max(dot(normalize(n),normalize(v)),0.),2.2);
      vec3 amber=mix(vec3(.31,.096,.015),vec3(1.37,.63,.16),band);
      gl_FragColor=vec4((amber+vec3(.28,.14,.043)*caustic)*opticalTint,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  turn.part('prismatic glass drum',lathe(profile,44),amber,[0,0,0]);
  const glass=new T.MeshBasicMaterial({color:new T.Color(2.02,.88,.28)});
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,axis:XYZ=[Math.sin(a)*.475,.845,Math.cos(a)*.475];
    for(let j=0;j<8;j++)turn.ring('bullseye annulus',j%3===0?m.brass:glass,axis,.055+j*.047,.013,[0,a,0],36);
    turn.oval('bullseye optic',glass,axis,[.073,.073,.043],[0,a,0]);
  }
  const stand=fixed.build('Fresnel lantern and brass crown'),lens=turn.build('rotating dioptric assembly');
  const sweep=new T.SpotLight('#ffd08d',3.75,8,.47,.85,2);
  sweep.position.set(0,.845,0);sweep.target.position.set(0,-1.25,4.7);
  sweep.name='rotating Fresnel return on masonry';lens.add(sweep,sweep.target);
  stand.position.set(...lampCenter);stand.add(lens);
  const mantle=glass.color.clone();
  return {stand,update(dt:number){lens.rotation.y+=.13*dt;},
    setOpticalTint(gain:T.Color){amber.uniforms.opticalTint.value.copy(gain);glass.color.copy(mantle).multiply(gain);}
  };
}
