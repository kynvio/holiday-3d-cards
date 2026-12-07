import * as T from 'three';
import { pbr, seededRandom } from '../../engine/geometry';

function maps(width: number, height: number, paint: (x:number, y:number, pixel:number[], random:()=>number)=>void) {
  const canvases = Array.from({length:3}, () => {
    const c=document.createElement('canvas'); c.width=width; c.height=height; return c;
  });
  const contexts=canvases.map(c=>c.getContext('2d')!);
  const images=contexts.map(c=>c.createImageData(width,height));
  const rng=seededRandom(1958), pixel=[0,0,0,0,0];
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    paint(x,y,pixel,rng);
    const i=(y*width+x)*4;
    for(let k=0;k<3;k++){
      const p=images[k].data;
      p[i]=k?pixel[k+2]:pixel[0]; p[i+1]=k?pixel[k+2]:pixel[1]; p[i+2]=k?pixel[k+2]:pixel[2]; p[i+3]=255;
    }
  }
  return canvases.map((c,i)=>{
    contexts[i].putImageData(images[i],0,0);
    const m=new T.CanvasTexture(c);
    if(i===0)m.colorSpace=T.SRGBColorSpace;
    m.anisotropy=8;m.wrapS=m.wrapT=T.RepeatWrapping;return m;
  });
}

/** Grain flows along U. Six adjacent boards each have their own knots and growth rings. */
function walnut() {
  const rng=seededRandom(1844), rows=6, height=384,width=768;
  const knots=Array.from({length:rows},()=>Array.from({length:2},()=>
    ({x:rng()*width,y:(rng()*.8+.1)*64,l:17+rng()*41,h:3.5+rng()*7})));
  const phases=Array.from({length:rows},()=>rng()*12);
  const [map,bumpMap,roughnessMap]=maps(width,height,(x,y,p,random)=>{
    const row=Math.floor(y/64),v=y%64,t=x/width*Math.PI*2,phase=phases[row];
    let f=v+3.4*Math.sin(t+phase)+1.1*Math.sin(3*t-v*.032+phase)+.93*Math.sin(t*4-v*.077),knot=0;
    for(const k of knots[row]){
      let dx=Math.abs(x-k.x);dx=Math.min(dx,width-dx);
      const dy=v-k.y,r=Math.sqrt(dx*dx/(k.l*k.l)+dy*dy/(k.h*k.h));
      f+=Math.sign(dy)*12*Math.exp(-r*r*.64);
      knot+=Math.exp(-r*r*1.4)*(.76+.24*Math.sin(r*19));
    }
    const coarse=Math.sin(.52*f+phase+.25*Math.sin(f*.45+phase));
    const pores=Math.pow(Math.max(0,Math.sin(f*3.67+.47*Math.sin(2*t+v*.11))),7);
    const heartwood=Math.sin(f*.132+Math.sin(t*2.0+phase)*1.7);
    const endgrain=5.7*Math.sin(t+phase)*Math.sin(f*.22+phase);
    const bruises=3.15*Math.cos(6*t+Math.sin(v*.12+phase))*(1.0+Math.sin(f*.087));
    const light=heartwood*6+endgrain+bruises+coarse*7+Math.sin(1.77*f+.6*Math.sin(t*2+phase))*4-pores*15-knot*36
      +4*Math.sin(t*2+phase+f*.033)+(random()-.5)*14+14*Math.sin(phase+row*.44);
    p[0]=116+light; p[1]=79+light*.78; p[2]=49+light*.55;
    p[3]=148+coarse*12-pores*35-knot*25+(random()-.5)*16;p[4]=194-coarse*11+pores*18;
  });
  return new T.MeshStandardMaterial({map,bumpMap,roughnessMap,roughness:.8,bumpScale:.012});
}

function braidedJute(){
  const [map,bumpMap,roughnessMap]=maps(768,768,(x,y,p,rng)=>{
    const nx=(x+0.5-384)/383,ny=(y+0.5-384)/383,r=Math.hypot(nx,ny),a=Math.atan2(ny,nx);
    const course=r*51+.10*Math.sin(3*a+r*8)+.055*Math.sin(a*9+r*2);
    const row=Math.floor(course), s=course-row;
    const along=a/(2*Math.PI)*Math.round(Math.max(6,row*5.4));
    const v=Math.sin(Math.PI*2*(along+Math.abs(s-.5)*1.33));
    const groove=Math.pow(Math.abs(2*s-1),4.5);
    const fiber=Math.sin(Math.PI*2*(along*2+2.4*s))*.2;
    const w=v*12+fiber*8-groove*31+9*Math.sin(row*4.35)+10*(rng()-.5);
    const dyed=(row===39 || row===40 || row===47 || row===48);
    const dark=(row===36 || row===44 || row===49);
    p[0]=(dyed?132:dark?102:178)+w; p[1]=(dyed?64:dark?75:139)+w*.82; p[2]=(dyed?40:dark?48:91)+w*.68;
    p[3]=155+v*20-groove*65+fiber*20;p[4]=218+groove*17;
  });
  return new T.MeshStandardMaterial({map,bumpMap,roughnessMap,bumpScale:.008,roughness:1});
}

export function roomPalette(){
  const wood=walnut(),beam=wood.clone(),floor=wood.clone();
  beam.color.set('#b09b81');beam.roughness=.84;
  floor.color.set('#d5c1a4');floor.roughness=.67;
  const [map,bumpMap,roughnessMap]=maps(256,128,(x,y,p,rng)=>{
    const streak=Math.sin(y*2.83+.26*Math.sin(x*Math.PI/64))*3+(rng()-.5)*7;
    const tarnish=19*Math.sin(x*.018+Math.sin(y*.055))*Math.sin(y*.066)+8*Math.sin(y*.058+x*.03);
    p[0]=189+streak+tarnish;p[1]=140+streak+tarnish;p[2]=74+streak+tarnish*.7;p[3]=128+streak;p[4]=142+streak*2+tarnish*2;
  });
  return {wood,beam,floor,rug:braidedJute(),
    brass:new T.MeshStandardMaterial({map,bumpMap,roughnessMap,bumpScale:.0007,metalness:.58,roughness:.54}),
    gilt:pbr('#cf9d52',.34,.61), iron:pbr('#493b2d',.53,.54),black:pbr('#302a23',.56,.39),
    pine:pbr('#476045',.92), holly:pbr('#803827',.71),
    ivory:pbr('#d1bda0',.68),light:new T.MeshStandardMaterial({color:'#ffdc94',emissive:'#ffb65b',emissiveIntensity:1.28,roughness:.5})
  };
}
export type RoomPalette=ReturnType<typeof roomPalette>;

/** Directional moonlight seen through the clock, applied to the floor's own wood BRDF. */
export function windowLight(floor:T.MeshStandardMaterial) {
  const hands={value:new T.Vector4()};
  floor.onBeforeCompile=shader=>{
    shader.uniforms.atelierHands=hands;
    shader.vertexShader='varying vec2 atelierBoard;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n atelierBoard=position.xz;');
    shader.fragmentShader='varying vec2 atelierBoard;\nuniform vec4 atelierHands;\n'+shader.fragmentShader.replace(
      '#include <lights_fragment_end>',`#include <lights_fragment_end>
      // Inverse oblique projection from the floor back to the round opening.
      float depth=(atelierBoard.y+1.74)/1.09;
      vec2 dial=vec2((atelierBoard.x+.28-depth*.32)/1.66,depth);
      float radius=length(dial);
      float lightThroughGlass=1.0-smoothstep(.92,1.055,radius);
      float mullion=min(abs(dial.x),abs(dial.y));
      lightThroughGlass*=mix(.31,1.0,smoothstep(.002,.022,mullion));
      lightThroughGlass*=mix(.54,1.0,smoothstep(.004,.022,abs(radius-.848)));
      float handA=length(dial-atelierHands.xy*clamp(dot(dial,atelierHands.xy),0.0,.76));
      float handB=length(dial-atelierHands.zw*clamp(dot(dial,atelierHands.zw),0.0,.59));
      lightThroughGlass*=mix(.34,1.0,smoothstep(.004,.027,min(handA,handB)));
      reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.18,.39,.70)*lightThroughGlass;
      `);
  };
  return (t:number)=>{
    const minute=(9.1+t/60)*Math.PI/30,hour=(10.15167+t/3600)*Math.PI/6;
    hands.value.set(Math.sin(minute),Math.cos(minute),Math.sin(hour),Math.cos(hour));
  };
}

/** A warm grazing reflection on the wheel train from the workshop's overhead lantern. */
export function wheelFinish(base:T.MeshStandardMaterial) {
  const finish=base.clone();
  finish.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      vec3 lantern=(viewMatrix*vec4(-.36,4.69,-1.78,1.)).xyz+vViewPosition;
      float falloff=1.0/(1.0+.58*dot(lantern,lantern));
      vec3 incoming=normalize(lantern);
      float face=max(dot(normal,incoming),0.0);
      float glint=pow(max(dot(normal,normalize(incoming+normalize(vViewPosition))),0.0),33.);
      reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.68,.48,.25)*face*falloff;
      reflectedLight.directSpecular+=vec3(.95,.63,.29)*glint*falloff*.75;
    `);
  };
  return finish;
}
