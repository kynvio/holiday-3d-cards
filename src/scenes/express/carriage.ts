import * as T from 'three';
import {createDeckReflection} from '../../engine/deck-reflection';
import {disposeGeometryTree,lathe,seededRandom,Workshop,type XYZ} from '../../engine/geometry';
import type {InteractableHit,LampTone,RuntimeState,SceneBuildContext} from '../../engine/types';
import {carriageFinishes,type CarriageFinishes} from './carriage-finishes';
import {buildJoinery,surface} from './carriage-joinery';

type MovingPillow={object:T.Group;since:number};
type ReadingLight={light:T.PointLight;silk:T.MeshStandardMaterial;strength:number;goal:number};
const tableHeight=.79;
const signedPow=(x:number,p:number)=>Math.sign(x)*Math.abs(x)**p;

function bench(s:Workshop,m:CarriageFinishes,side:number,z:number,length:number) {
  s.box('walnut divan plinth',m.walnut,[side*1.251,.216,z],[.729,.362,length-.045],[0,0,0],.054);
  s.box('brass foot skirting',m.brass,[side*1.239,.091,z],[.742,.032,length-.021],[0,0,0],.019);
  s.box('rounded velvet seat cushion',m.velvet,[side*1.237,.432,z],[.817,.222,length],[0,0,0],.099);
  s.rod('seat welt',m.goldSilk,[side*.842,.456,z-length*.485],[side*.842,.456,z+length*.485],.006,5);
  s.box('reclining divan back',m.velvet,[side*1.50,.756,z],[.168,.60,length],[0,0,side*-.103],.067);
  // The flutes are one continuous upholstered face with broad pillowed channels.
  const count=Math.round(length/.137);
  const back=surface(count*4,4,(u,v)=>{
    const bulge=(1-Math.cos(u*count*2*Math.PI))**.46;
    const rolledEnd=Math.pow(Math.sin(Math.PI*v),.45)*Math.pow(Math.sin(Math.PI*u),.16);
    return [side*(1.362+.086*v-.052*bulge*rolledEnd),.474+v*.57+.018*bulge*v**6,z+(u-.5)*length];
  });
  if(side<0){const i=back.getIndex()!;for(let j=0;j<i.count;j+=3){const a=i.getX(j);i.setX(j,i.getX(j+1));i.setX(j+1,a);}back.computeVertexNormals();}
  s.part('channel stitched fluted velvet',back,m.velvet,[0,0,0]);
  const crown=surface(count*4,4,(u,v)=>{
    const channel=(1-Math.cos(u*count*2*Math.PI))**.46;
    return [side*(1.448+.005*Math.cos(v*2*Math.PI)),1.045+.018*channel+.005*Math.sin(v*2*Math.PI),z+(u-.5)*length];
  });
  s.part('welt following the fluted crown',crown,m.goldSilk,[0,0,0]);
  for(const end of [-1,1]){
    const ez=z+end*(length/2-.035);
    s.rod('armrest front support',m.brass,[side*.903,.380,ez],[side*.904,.544,ez],.016,8);
    s.rod('curved velvet divan arm',m.velvet,[side*.903,.548,ez],[side*1.396,.678,ez],.043,10);
    s.oval('upholstered rolled arm end',m.velvet,[side*.903,.548,ez],[.047,.045,.044],[0,0,0],7);
  }
}
function makePillow(m:CarriageFinishes,side:number,z:number,tilt:number){
  const k=new Workshop();
  const coord=(u:number,v:number):XYZ=>{
    const a=-u*2*Math.PI,b=(v-.5)*Math.PI;
    const c=v===0||v===1?0:Math.cos(b);
    return [.098*signedPow(Math.sin(b),.75),.195*signedPow(Math.sin(a),.48)*c**.30,
      .236*signedPow(Math.cos(a),.48)*c**.30];
  };
  k.part('soft burgundy bolster',surface(26,7,coord),m.burgundy,[0,0,0]);
  const seam=surface(28,3,(u,v)=>{
    const [x,y,z0]=coord(u,.5),b=v*2*Math.PI;
    return [x+.0042*Math.cos(b),y*(1+.022*Math.sin(b)),z0*(1+.018*Math.sin(b))];
  });
  k.part('braided gold piping',seam,m.goldSilk,[0,0,0]);
  const obj=k.build('wine velvet pillow');obj.rotation.set(tilt,.17*side,side*-.22);obj.position.set(side*1.295,.735,z);
  return obj;
}
function lampMat(){
  const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d')!;
  const pixels=g.createImageData(256,64);
  for(let y=0;y<64;y++)for(let x=0;x<256;x++){
    const fold=.5+.5*Math.cos((x+.45)*Math.PI/4),
      profile=1-.18*Math.abs(y/63-.63), value=profile*(.78+.22*fold);
    pixels.data.set([249*value,199*value,142*value,255],(y*256+x)*4);
  }
  g.putImageData(pixels,0,0);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({color:0xbdab8e,map,roughness:.84,emissive:'#ffe7d3',emissiveMap:map,emissiveIntensity:1.13,side:T.DoubleSide});
}
function table(s:Workshop,m:CarriageFinishes,side:number,z:number){
  const x=side*1.17;
  s.part('turned table pedestal',lathe([[.19,0],[.187,.018],[.13,.045],[.105,.066],[.052,.107],[.034,.154],[.042,.188],[.032,.249],[.043,.59],[.078,.68],[.11,.711]],16),m.brass,[x,.017,z]);
  s.drum('walnut circular tabletop',m.walnut,[x,tableHeight-.033,z],.36,.345,.066,[0,0,0],38);
  for(const y of [tableHeight-.052,tableHeight-.010])s.part('brass table lip',new T.TorusGeometry(.353,.006,3,28),m.brass,[x,y,z],[-Math.PI/2,0,0]);
}
function readingLamp(m:CarriageFinishes,side:number,z:number,silk:T.MeshStandardMaterial) {
  const k=new Workshop();
  k.part('turned brass lamp pedestal',lathe([[.081,0],[.095,.009],[.087,.018],[.067,.026],[.054,.039],[.051,.065],[.036,.074],[.026,.098],[.019,.119],[.017,.267],[.028,.284],[.041,.291],[.041,.313],[.025,.327],[.018,.358]],16),m.brass,[0,0,0]);
  const hood=surface(64,2,(u,v)=>{
    const a=-u*2*Math.PI,r=(.185-.091*v)*(1+.036*Math.cos(32*a));
    return [r*Math.cos(a),.329+v*.229,r*Math.sin(a)];
  });
  k.part('pleated silk reading lamp shade',hood,silk,[0,0,0]);
  for(const [r,y] of [[.181,.33],[.093,.557]])k.part('bound silk shade edge',new T.TorusGeometry(r,.005,3,24),m.goldSilk,[0,y,0],[Math.PI/2,0,0]);
  k.oval('acorn shade finial',m.brass,[0,.57,0],[.014,.021,.014],[0,0,0],8);
  const obj=k.build('independent brass reading lamp');obj.position.set(side*1.33,tableHeight,z-.04);return obj;
}

function runnerLamplight(carpet:T.MeshStandardMaterial,lamps:ReadingLight[]){
  // Warm bounce off the table aprons reaches only the nearer edge of the cloth.
  const centers=lamps.map(({light})=>new T.Vector2(Math.sign(light.position.x)*.77,light.position.z));
  const strengths=new T.Vector4(1,1,1,1),tint=new T.Color('#ffd39a');
  carpet.onBeforeCompile=shader=>{
    shader.uniforms.runnerCenters={value:centers};
    shader.uniforms.runnerStrengths={value:strengths};
    shader.uniforms.runnerTint={value:tint};
    shader.vertexShader='varying vec2 vRunnerXZ;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvRunnerXZ=position.xz;');
    shader.fragmentShader=`
      varying vec2 vRunnerXZ;
      uniform vec2 runnerCenters[4];
      uniform vec4 runnerStrengths;
      uniform vec3 runnerTint;
    `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float pool=0.0;
      for(int i=0;i<4;i++){
        vec2 d=(vRunnerXZ-runnerCenters[i])*vec2(4.0,1.22);
        pool+=exp(-dot(d,d))*runnerStrengths[i];
      }
      totalEmissiveRadiance+=.27*pool*runnerTint*diffuseColor.rgb;
    `);
  };
  return {strengths,tint};
}
function ephemera(s:Workshop,m:CarriageFinishes){
  const rnd=seededRandom(16);
  for(const [x,z] of [[-.72,1.05],[.758,-2.21],[.79,3.18],[-.685,-4.29]]){
    s.box('discarded brass stamped rail ticket',m.kraft,[x,.019,z],[.065,.002,.118],[0,x*2,0]);
    for(let k=0;k<3;k++)s.box('ticket letterpress rule',m.rubbed,[x-.015+k*.014,.021,z],[.003,.001,.068],[0,x*2,0]);
  }
  for(const [x,z] of [[.72,.58],[-.752,-1.51],[-.75,2.22]]){
    for(let i=0;i<14;i++){
      const a=i*2.4,dy=i*.0038,rad=.032*Math.sin(Math.PI*(i+2)/18);
      s.oval('woody pinecone scale',m.hide,[x+Math.cos(a)*rad,.029+dy,z+Math.sin(a)*rad],[.018,.012,.018],[rnd(),a,rnd()],5);
    }
    const g=surface(14,1,(u,v)=>[x-.021-.16*u,.022+.031*Math.sin(u*Math.PI)**2,z+.25*u+(v-.5)*.01+.033*Math.sin(u*8)]);
    s.part('discarded curled gilt ribbon',g,m.goldSilk,[0,0,0]);
  }
}

export function buildCarriage(ctx:SceneBuildContext) {
  const group=new T.Group();group.name='Pullman observation saloon';
  const m=carriageFinishes(),s=new Workshop(),hits:InteractableHit[]=[],pillows:MovingPillow[]=[],lamps:ReadingLight[]=[];
  const lampSilk=lampMat();
  buildJoinery(s,m);ephemera(s,m);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let elapsed=0;
  for(const side of [-1,1]){
    for(const [i,[z,length]] of [[-1.22,1.67],[.40,1.38],[3.05,1.83]].entries()){
      bench(s,m,side,z,length);
      const cushion=makePillow(m,side,z+(i===1?.14:-.28)*side,.14*Math.sin(i+side*2));
      const p={object:cushion,since:-10};pillows.push(p);group.add(cushion);
      hits.push({id:'cushion-'+side+'-'+i,labelKey:'hit.cushion',object:cushion,onInteract(){p.since=elapsed;}});
    }
    for(const z of [-2.55,1.70]){
      table(s,m,side,z);const silk=lamps.length===0?lampSilk:lampSilk.clone(),obj=readingLamp(m,side,z,silk);
      group.add(obj);
      const light=new T.PointLight('#ffd39a',4.6,4.4,2);light.position.set(side*1.19,1.22,z-.035);
      group.add(light);
      const l={light,silk,strength:1,goal:1};lamps.push(l);
      hits.push({id:'lamp-'+side+'-'+z,labelKey:'hit.lamp',object:obj,onInteract(){l.goal=l.goal>.5?.08:1;}});
    }
  }
  for(const [z,intensity] of [[-3.65,6.2],[.27,5.3],[4.08,4.85]]){
    const light=new T.PointLight('#ffdaac',intensity,6.9,2);light.position.set(0,2.64,z);group.add(light);
  }
  const spill=runnerLamplight(m.carpet,lamps);
  const fittings=s.build('cabinetry and fixed furnishings');group.add(fittings);
  const reflection=createDeckReflection(3.30,12.69);reflection.position.y=.003;reflection.userData.wireframeMode='skip';
  // At this resolution only the large walnut panels and lamp images contribute.
  // Layer filtering avoids a second forest, snow, gifts and hardware pass.
  reflection.camera.layers.set(7);
  fittings.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return;
    obj.castShadow=obj.material===m.walnut||obj.material===m.vault;
    if([m.walnut,m.vault,m.velvet,m.opal].includes(obj.material))obj.layers.enable(7);
  });
  group.traverse(obj=>{if(obj instanceof T.PointLight || (obj instanceof T.Mesh && lamps.some(l=>l.silk===obj.material)))obj.layers.enable(7);});
  ctx.lights.hemi.layers.enable(7);ctx.lights.sun.layers.enable(7);
  group.add(reflection);
  // The host animates the light and emission colours. Local filters describe the
  // transmission of each shade and the matching secondary reflection on the runner.
  const transmission=new T.Vector3(1,1,1);
  for(const shade of [m.opal,...lamps.map(lamp=>lamp.silk)]){
    shade.onBeforeCompile=shader=>{
      shader.uniforms.shadeTransmission={value:transmission};
      shader.fragmentShader='uniform vec3 shadeTransmission;\n'+shader.fragmentShader
        .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=shadeTransmission;')
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=shadeTransmission;');
    };
  }
  const filters={
    amber:{silk:0xbdab8e,opal:0xefd2a3,spill:0xffd39a},
    champagne:{silk:0xc7bc9f,opal:0xf2e3bb,spill:0xffe1ad},
    glacial:{silk:0xb4c8c8,opal:0xc2dce0,spill:0x9cd7e4}
  };
  return {group,hits,setLampTone(tone:LampTone){
    const filter=filters[tone];
    // Champagne light passing through the amber-dyed pleats otherwise loses its pale gold.
    if(tone==='champagne')transmission.set(1,1.19,1.74);
    else transmission.set(1,1,1);
    m.opal.color.setHex(filter.opal);spill.tint.setHex(filter.spill);
    for(const lamp of lamps)lamp.silk.color.setHex(filter.silk);
  },update(dt:number,time:number,state:RuntimeState){
    elapsed=time;
    if(state.exterior)return;
    for(const p of pillows){
      const t=time-p.since;
      if(t>1.2 || reduced){if(p.object.scale.x!==1)p.object.scale.setScalar(1);continue;}
      const squeeze=.17*Math.sin(t*15)*Math.exp(-t*5.5);
      p.object.scale.set(1-squeeze,1+squeeze*.13,1+squeeze*.16);
    }
    for(let i=0;i<lamps.length;i++){
      const l=lamps[i];
      if(l.strength===l.goal)continue;
      l.strength=T.MathUtils.damp(l.strength,l.goal,9,dt);if(Math.abs(l.strength-l.goal)<.002)l.strength=l.goal;
      l.light.intensity=4.6*l.strength;l.silk.emissiveIntensity=1.13*l.strength;
      spill.strengths.setComponent(i,l.strength);
    }
  },dispose(){
    reflection.dispose();disposeGeometryTree(group);group.removeFromParent();
  }};
}
