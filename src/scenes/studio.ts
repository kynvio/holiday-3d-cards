import * as T from 'three';
import {Workshop, pbr, lathe, extrude, starShape, seededRandom, disposeGeometryTree, type XYZ} from '../engine/geometry';
import {frostedGlow,stringLights} from '../engine/miniature-kit';
import {surfaceMaterial,createStationery} from '../engine/procedural-textures';
import {createDeckReflection} from '../engine/deck-reflection';
import {scenes} from '../config/scenes.config';
import type {SceneDefinition,SceneBuildContext,BuiltScene,SceneId,DirectorScript,Locale,PostcardPayload,CameraShot} from '../engine/types';

export function finishes(id:SceneId) {
  return {
    wood:surfaceMaterial('walnut'),floor:surfaceMaterial(id==='snowglobe'?'herringboneOak':id==='express'?'walnut':'deck',4),
    brick:surfaceMaterial(id==='lighthouse'?'paintedStone':'stone',2),brass:surfaceMaterial('brass'),rug:surfaceMaterial(id==='lighthouse'?'compass':'rug'),
    pine:pbr('#305546',.83),pineTips:pbr('#49705a',.8),bark:pbr('#523d2e'),snow:pbr('#c2d9df',.82),iron:pbr('#30383a',.55,.42),
    cream:pbr('#e5d5b4',.8),berry:pbr('#9b4a36',.68),blue:pbr('#486776'),lamp:frostedGlow('#ffd798'),
  };
}
export type Palette = ReturnType<typeof finishes>;
export function skyDome(id:SceneId) {
  const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{clock:{value:0},sea:{value:id==='lighthouse'?1:0}},
    vertexShader:'varying vec3 dir;void main(){ dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
    varying vec3 dir; uniform float clock; uniform float sea;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54); }
    float wave(float a){return .48*sin(3.*a)+.26*sin(7.*a+.4)+.15*sin(13.*a+1.)+.07*sin(29.*a)+.035*sin(57.*a);}
    void main(){
      vec3 d=normalize(dir);float u=atan(d.x,-d.z), v=d.y, t=clock*.045;
      vec3 col=mix(vec3(.016,.044,.069),vec3(.0017,.006,.018),smoothstep(-.1,.62,v));
      for(int j=0;j<3;j++){
        float k=float(j);float base=.19+.14*k+.08*sin(2.*u+.7*k+t)+.043*sin(5.*u+k-t);
        float h=v-base;
        float veil=exp(-max(0.,h)*(10.+k*3.))*smoothstep(-.04,.02,h);
        float ribs=.58+.19*sin(81.*u+8.*sin(8.*u)+12.*v+t+k)+.10*sin(219.*u+7.*v+k*4.);
        col+=mix(vec3(.005,.079,.045),vec3(.016,.052,.083),k*.4)*veil*ribs*(.72+.28*cos(2.*u+t));
      }
      vec2 p=vec2(u*116.,v*148.);vec2 cell=floor(p);
      float star=step(.979,hash(cell))*(1.-smoothstep(.035,.19,length(fract(p)-.5)));
      col+=vec3(1.04,1.2,1.5)*star*smoothstep(.02,.3,v);
      float ridge=.051+.098*wave(u+1.2)+.011*wave(u*7.);
      if(v<ridge && sea<.5) col=mix(vec3(.016,.040,.065),vec3(.105,.169,.208),smoothstep(ridge-.042,ridge,v)*(.47+.33*sin(u*71.+v*65.)+.17*cos(u*133.-v*88.)));
      float front=.002+.049*wave(u*1.7);
      if(v<front && sea<.5)col=mix(vec3(.006,.014,.029),vec3(.021,.053,.073),smoothstep(front-.055,front,v));
      if(v<-.14)col=mix(col,vec3(.003,.008,.017),smoothstep(.14,.56,-v));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const sky=new T.Mesh(new T.SphereGeometry(76,36,16),material);
  sky.userData.wireSkip=true;sky.renderOrder=-10;sky.name='auroral night sky';return sky;
}
export function tree(s:Workshop,m:Palette,x:number,y:number,z:number,h:number,decorated=false,snow=false) {
  const rng=seededRandom(314+Math.floor(h*84+x*9));
  s.drum('bark',m.bark,[x,y+h*.21,z],h*.028,h*.044,h*.42,[0,0,0],8);
  const tiers=decorated?11:6, blades=decorated?18:9;
  // Each drooping bough has a raised midrib, two outer sprays and an irregular
  // terminal shoot. Underlapping tiers leave a dense core below the fine tips.
  const dark:number[]=[], midTone:number[]=[], frost:number[]=[];
  for(let j=0;j<tiers;j++) {
    const f=j/tiers,r=h*.285*Math.pow(1-f,.88), low=y+h*(.13+.83*f);
    for(let k=0;k<blades;k++) {
      const a=2*Math.PI*(k+rng()*.35)/blades+j*.956, da=Math.PI/blades*1.55;
      const length=r*(.88+.16*rng()), droop=h*(.027+.023*rng());
      const at=(angle:number,radius:number,height:number)=>[x+Math.sin(angle)*radius,height,z+Math.cos(angle)*radius];
      const center=at(a,0,low+h*.155), ridge=at(a,length*.52,low+h*.08);
      const left=at(a-da,length*.54,low+h*.026), right=at(a+da,length*.54,low+h*.026);
      const ll=at(a-da*.84,length*.93,low-droop*.91), l=at(a-da*.38,length*.84,low-droop*.38);
      const tip=at(a,length,low-droop),rr=at(a+da*.87,length*.89,low-droop*.92), rt=at(a+da*.34,length*.83,low-droop*.32);
      const batch=k%4?dark:midTone;
      batch.push(...center,...left,...ridge,...center,...ridge,...right,...ridge,...ll,...l,...ridge,...l,...tip,...ridge,...tip,...rt,...ridge,...rt,...rr,...ridge,...left,...ll,...ridge,...rr,...right);
      if(snow && rng()>.35){
        const peak=at(a,length*.39,low+h*.115),crown=at(a,length*.78,low+h*.037),side=at(a-da*.68,length*.54,low+h*.064);
        frost.push(...peak,...side,...crown);
      }
    }
  }
  for(const [vertices,mat] of [[dark,m.pine],[midTone,m.pineTips],[frost,m.snow]] as const){
    if(!vertices.length)continue;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));
    geo.computeVertexNormals();
    s.part('fir needle sprays',geo,mat,[0,0,0]);
  }
  if(decorated) {
    const lamps:XYZ[]=[];
    for(let i=0;i<62;i++){
      const f=i/61,a=f*Math.PI*2*4+.36,r=h*(.235-.193*f);
      const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,py=y+h*(.205+.68*f);
      lamps.push([px,py,pz]);
      if(i%3===1)s.oval('handblown ornament',i%2?m.brass:m.berry,[px,py-.057,pz],[.042,.047,.042],[0,0,0],8);
    }
    stringLights(s,lamps,m.brass,m.lamp,.019);
    s.part('gilded star finial',extrude(starShape(h*.078),.036,.007),m.lamp,[x,y+h*1.03,z]);
    s.drum('tree foot',m.wood,[x,y+.086,z],h*.123,h*.143,.172);
  }
}
export function desk(s:Workshop,m:Palette,pos:XYZ,angle=0) {
  const [x,y,z]=pos;
  s.box('writing desk',m.wood,[x,y+.73,z],[1.58,.105,.78],[0,angle,0],.04);
  for(const i of [-1,1])for(const j of [-1,1]) {
    const dx=i*.64,dz=j*.3;
    s.part('turned desk leg',lathe([[.055,0],[.061,.055],[.039,.12],[.041,.54],[.078,.62],[.068,.70]],12),m.wood,[x+dx*Math.cos(angle)+dz*Math.sin(angle),y,z+dz*Math.cos(angle)-dx*Math.sin(angle)]);
  }
}
export function lamp(s:Workshop,m:Palette,pos:XYZ,h:number) {
  const [x,y,z]=pos;
  s.part('turned lamp base',lathe([[0,0],[.22,0],[.24,.04],[.22,.075],[.13,.1],[.07,.14],[.033,.19],[.029,.59],[.072,.63],[.06,.68]],20),m.brass,pos,[0,0,0],[h,h,h]);
  s.drum('opal fluted shade',m.lamp,[x,y+.82*h,z],h*.116,h*.237,h*.31,[0,0,0],14);
  s.ring('shade binding',m.brass,[x,y+.666*h,z],h*.237,h*.013,[Math.PI/2,0,0]);
}
export function door(s:Workshop,m:Palette,z:number) {
  s.box('door surround',m.wood,[0,1.22,z],[1.67,2.44,.19],[0,0,0],.05);
  s.box('painted door',m.pine,[0,1.14,z-.106],[1.35,2.27,.09],[0,0,0],.035);
  for(const x of [-.36,.36])for(const y of [.54,1.51]) {
    s.box('panel molding',m.brass,[x,y,z-.161],[.535,.67,.02]);
    s.box('recessed door panel',m.pine,[x,y,z-.177],[.505,.636,.025]);
  }
  s.ring('pine wreath',m.pineTips,[0,1.71,z-.215],.277,.064);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    s.oval('wreath berries',i%3?m.berry:m.brass,[Math.cos(a)*.28,1.71+Math.sin(a)*.28,z-.26],[.033,.031,.024],[0,0,0],7);
  }
  s.oval('door knob',m.brass,[-.52,.97,z-.215],[.072,.072,.083]);
}
// Bake soft contact occlusion on the floor while keeping its grain visible.
export function contactShadows(parent:T.Group, footprints:[number,number,number,number][]) {
  const image=document.createElement('canvas');image.width=image.height=96;
  const g=image.getContext('2d')!,shade=g.createRadialGradient(48,48,0,48,48,48);
  shade.addColorStop(0,'rgba(30,19,11,.69)');shade.addColorStop(.48,'rgba(34,23,17,.52)');
  shade.addColorStop(.77,'rgba(33,23,17,.18)');shade.addColorStop(1,'rgba(33,23,18,0)');
  g.fillStyle=shade;g.fillRect(0,0,96,96);
  const tex=new T.CanvasTexture(image);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const batch=new Workshop();
  for(const [x,z,w,d] of footprints)batch.part('contact occlusion',new T.PlaneGeometry(w,d),m,[x,.016,z],[-Math.PI/2,0,0]);
  const shades=batch.build('floor occlusion');shades.userData.wireSkip=true;parent.add(shades);
}
export function point(parent:T.Object3D,color:string,power:number,pos:XYZ,distance:number) {
  const light=new T.PointLight(color,power,distance,2);light.position.set(...pos);parent.add(light);return light;
}
export function slots(id:SceneId,coords:[number,number][]) {
  return scenes[id].gifts.map((g,i)=>({id:g.id,position:[coords[i][0],0,coords[i][1]] as XYZ,rotation:[.16,-.24,.13,-.16,.21,-.12][i]}));
}
function cues(duration:number):DirectorScript {
  return [{at:0,action:'gifts'},{at:.65,action:'open'},{at:2.5,action:'open'},{at:4.4,action:'open'},{at:6.1,action:'gravity'},{at:10.3,action:'exterior'},{at:duration-3,action:'wireframe'}];
}
export const directorCues={portrait:cues(22),wide:cues(24)};
export function glassPane(geo:T.BufferGeometry, tint='#b6d9e6') {
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{tint:{value:new T.Color(tint)}},
    vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform vec3 tint;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),3.);gl_FragColor=vec4(tint,.025+.23*f);}'});
  const mesh=new T.Mesh(geo,mat);mesh.userData.wireSkip=true;mesh.name='glazing';return mesh;
}
export function assemble(id:SceneId,ctx:SceneBuildContext,cabin:T.Group,outside:T.Group,windowTarget:T.Object3D,cardPos:XYZ,cardYaw:number,exterior:CameraShot,waypoints:XYZ[],onUpdate?:(t:number)=>void):BuiltScene {
  const root=new T.Group(),sky=skyDome(id),reflection=createDeckReflection(id==='express'?1.4:4,1.9);
  reflection.position.z=1.8;cabin.add(reflection);
  const stationery=createStationery(id,ctx.postcard,ctx.locale);
  const card=new T.Mesh(new T.PlaneGeometry(.63,.36),stationery.material);
  card.rotation.order='YXZ'; card.rotation.set(-Math.PI*.42,cardYaw,0);card.position.set(...cardPos);cabin.add(card);
  let stored=ctx.postcard,locale=ctx.locale,newYear=false,gravity=false;
  const exit=new T.CatmullRomCurve3([...waypoints,exterior.position].map(p=>new T.Vector3(...p)));
  const orbit=new T.CatmullRomCurve3(Array.from({length:8},(_,i)=>new T.Vector3(Math.cos(Math.PI*i/4)*exterior.position[0],exterior.position[1],Math.sin(Math.PI*i/4)*exterior.position[2])),true);
  root.add(sky,cabin,outside);
  return {
    root,cabinGroup:cabin,exteriorGroup:outside,windowTarget,
    interactables:[{id:'stationery',labelKey:'hud.postcard',object:card,onInteract:ctx.openPostcard}],
    update(_dt,t,state){reflection.visible=!state.exterior&&!state.wireframe;sky.material.uniforms.clock.value=t*(gravity?2.2:1);onUpdate?.(t);},
    setGravityMode(value){gravity=value;},
    setWireframeMode(value){sky.visible=!value;},
    setNewYearMode(value){newYear=value;stationery.redraw(stored,locale,newYear);},
    updatePostcardTexture(value:PostcardPayload,lang:Locale){stored=value;locale=lang;stationery.redraw(stored,locale,newYear);},
    getVoyageCurves:()=>({exit,orbit}),
    dispose(){reflection.dispose();disposeGeometryTree(root);root.clear();}
  };
}
export type Definition=SceneDefinition;
