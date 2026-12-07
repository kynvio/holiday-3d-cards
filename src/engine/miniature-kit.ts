import * as T from 'three';
import { Workshop, extrude, lathe, pbr, starShape, type XYZ } from './geometry';

export { extrude, lathe, roundedBox, starShape, Workshop } from './geometry';

// The gradient light stays inside the bulb. It never samples a screen-space texture.
export function frostedGlow(color = '#ffc97c') {
  const mat = pbr(color,.42);
  mat.emissive.set(color); mat.emissiveIntensity=1.25;
  mat.onBeforeCompile = shader => {
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance *= 0.68 + 0.32 * abs(normal.z);');
  };
  return mat;
}
export function stringLights(shop:Workshop, positions:XYZ[], wire:T.Material, lamp:T.Material, radius=.026) {
  positions.forEach((p,i)=>{
    if(i) shop.rod('braided copper lead',wire,positions[i-1],p,radius*.19,5);
    shop.oval('frosted lamp',lamp,p,[radius,radius*1.12,radius],[0,0,0],6);
  });
}
export function ribbon(shop:Workshop, pos:XYZ, material:T.Material, radius=.09) {
  for(const side of [-1,1]) {
    const path = new T.CatmullRomCurve3([[0,0,0],[side*.7,.95,0],[side*1.6,.7,0],[side*1.2,.15,0],[0,0,0]].map(p=>new T.Vector3(p[0]*radius,p[1]*radius,p[2]*radius)));
    shop.part('ribbon loop', new T.TubeGeometry(path,12,radius*.16,4,false),material,pos);
  }
}
export function pinecone(shop:Workshop,pos:XYZ,material:T.Material,r=.11) {
  for(let row=0;row<4;row++)for(let i=0;i<6;i++) {
    const a=(i+row*.5)*Math.PI/3, shell=r*(1-row*.15);
    shop.oval('pinecone scale',material,[pos[0]+shell*Math.cos(a)*.6,pos[1]+row*r*.42,pos[2]+shell*Math.sin(a)*.6],
      [shell*.48,r*.49,shell*.33],[0,-a,.18],6);
  }
}
export function lacquer(brass:string, coat:string, fur:string) {
  return {
    brass:pbr(brass,.34,.74), ink:pbr('#292620',.41,.22), cream:pbr('#f1dfc2',.46),
    coat:pbr(coat,.83),fur:pbr(fur,.45),wood:pbr('#68472f',.55),
    light:frostedGlow(),glass:new T.MeshPhysicalMaterial({color:'#a8d1ce',roughness:.31,metalness:.1,transparent:true,opacity:.34,depthWrite:false})
  };
}
export type Lacquer=ReturnType<typeof lacquer>;
export type Animal='bear'|'fox'|'deer'|'owl'|'squirrel'|'rabbit'|'cat'|'corgi'|'badger'|'otter'|'penguin'|'seal';
export function displayBase(s:Workshop,m:Lacquer,r=.37) {
  s.part('turned walnut plinth',lathe([[0,0],[r*.86,0],[r,.025],[r,.054],[r*.94,.079],[r*.94,.10],[0,.10]],32),m.wood,[0,0,0]);
  s.ring('plinth inlay',m.brass,[0,.062,0],r*.97,.012,[Math.PI/2,0,0]);
}
export function companion(s:Workshop,m:Lacquer,animal:Animal) {
  displayBase(s,m);
  const bird=animal==='penguin'||animal==='owl',ears=!bird && animal!=='seal';
  s.oval('tailored torso',m.coat,[0,.40,0],[.235,.28,.19],[-.06,0,.07]);
  for(const side of [-1,1]) {
    s.oval('foot',bird?m.brass:m.fur,[side*.119,.145,.095],[.108,.074,.14],[0,side*.11,0]);
    s.oval(bird?'folded wing':'forepaw',m.fur,[side*.219,.422,.068],[.087,.153,.084],[-.48,0,side*.23]);
  }
  s.ring('ribbed collar',m.cream,[0,.542,.012],.163,.033,[Math.PI/2,0,.05]);
  for(let i=0;i<3;i++)s.oval('coat button',m.brass,[-.028,.30+i*.074,.183],[.017,.017,.012],[0,0,0],8);
  const h=.714;
  s.oval('tilted glazed head',m.fur,[.014,h,.012],[.222,.203,.186],[.05,0,-.13]);
  for(const side of [-1,1]) {
    const x=side*.15;
    if(ears) {
      if(['fox','cat','corgi','squirrel'].includes(animal)) {
        s.drum('pointed ear',m.fur,[x,h+.156,.001],0,.097,.198,[0,0,-side*.28],3);
        s.oval('ear lining',m.coat,[x,h+.155,.055],[.038,.062,.016],[0,0,-side*.23],8);
      } else {
        const long=animal==='rabbit'?.185:animal==='deer'?.103:.072;
        s.oval('rounded ear',m.fur,[x,h+.15+long*.24,.004],[.071,long,.054],[0,0,-side*.22]);
        s.oval('ear lining',m.cream,[x,h+.15+long*.24,.05],[.035,long*.59,.014],[0,0,-side*.22],8);
      }
    }
    if(bird||animal==='badger')s.oval('face marking',animal==='badger'?m.ink:m.cream,[side*.089,h+.012,.161],[.08,.077,.028],[0,side*.2,side*.22]);
    const z=bird||animal==='badger'?.195:.176;
    s.oval('onyx eye',m.ink,[side*.088,h+.033-side*.012,z],[.025,.029,.015]);
    s.oval('eye glint',m.cream,[side*.088+.007,h+.043-side*.012,z+.012],[.006,.006,.004],[0,0,0],6);
  }
  if(bird) s.drum('beak',m.brass,[0,h-.018,.208],0,.038,.083,[Math.PI/2,0,0],5);
  else {
    s.oval('muzzle',m.cream,[.012,h-.054,.157],[.093,.068,.072]);
    s.oval('nose',m.ink,[.01,h-.028,.22],[.032,.022,.018]);
  }
  if(animal==='deer')for(const side of [-1,1]) {
    s.rod('antler beam',m.brass,[side*.1,.84,0],[side*.22,1.13,-.014],.018);
    s.rod('antler tine',m.brass,[side*.168,1.01,0],[side*.11,1.113,.016],.014);
    s.rod('outer tine',m.brass,[side*.184,1.059,0],[side*.27,1.083,0],.012);
  }
  if(animal==='squirrel'||animal==='fox')s.oval('brush tail',m.fur,[-.24,.49,-.12],[.117,.242,.107],[-.4,0,.42]);
}
export function cap(s:Workshop,m:Lacquer) {
  s.oval('wool cap',m.coat,[.032,.89,.002],[.174,.068,.146],[0,0,-.14]);
  s.oval('peaked brim',m.ink,[.026,.865,.091],[.172,.020,.118],[.06,0,-.12]);
  s.oval('cap badge',m.brass,[.032,.903,.143],[.021,.023,.009]);
}
export function cameraProp(s:Workshop,m:Lacquer,reels:boolean) {
  s.box('camera housing',m.brass,[.018,.408,.225],[.33,.218,.148],[0,-.09,.05],.016);
  s.box('leather faceplate',m.ink,[.018,.408,.296],[.297,.179,.014],[0,-.09,.05]);
  for (const [r,z,mat] of [[.071,.31,m.brass],[.055,.335,m.ink],[.041,.348,m.light]] as const)
    s.drum('objective lens',mat,[.062,.414,z],r,r,.03,[Math.PI/2,0,0]);
  if(reels)for(const x of [-.065,.095]) {
    s.drum('film reel',m.brass,[x,.578,.242],.083,.083,.045,[Math.PI/2,0,0]);
    for (let i=0;i<3;i++)s.oval('reel opening',m.ink,[x+.043*Math.cos(i*2.094),.578+.043*Math.sin(i*2.094),.266],[.018,.018,.006],[0,0,0],8);
  } else {
    s.box('instant print',m.cream,[-.062,.31,.324],[.16,.115,.016],[.28,0,.12]);
    s.box('picture emulsion',m.coat,[-.062,.32,.336],[.132,.072,.008],[.28,0,.12]);
  }
}
export function lanternProp(s:Workshop,m:Lacquer,pos:XYZ=[.18,.27,.235]) {
  const [x,y,z]=pos;
  s.drum('lamp shoe',m.brass,[x,y,z],.078,.089,.046);
  s.oval('opal chimney',m.light,[x,y+.1,z],[.061,.092,.06]);
  for(let i=0;i<4;i++) {const a=i*Math.PI/2;s.rod('lantern guard',m.brass,[x+.061*Math.cos(a),y,z+.061*Math.sin(a)],[x+.061*Math.cos(a),y+.21,z+.061*Math.sin(a)],.008);}
  s.drum('lamp crown',m.brass,[x,y+.202,z],.03,.082,.055);
  s.ring('carry bail',m.ink,[x,y+.257,z],.046,.009);
}
export function lanternTower(s:Workshop,m:Lacquer,baseY:number,h:number) {
  const unit=h/5;
  for(let i=0;i<4;i++)s.drum('painted tower course',i%2?m.coat:m.cream,[0,baseY+unit*(i+.5),0],unit*(1.02-.105*i),unit*(1.12-.105*i),unit);
  s.drum('lantern deck',m.brass,[0,baseY+unit*4,0],unit,unit,.035);
  s.oval('Fresnel lamp',m.light,[0,baseY+unit*4.43,0],[unit*.49,unit*.56,unit*.49]);
  for(let i=0;i<6;i++) {const a=i*Math.PI/3;const x=Math.cos(a)*unit*.74,z=Math.sin(a)*unit*.74;s.rod('lantern mullion',m.brass,[x,baseY+unit*4,z],[x,baseY+unit*4.92,z],unit*.063);}
  s.drum('conical copper cap',m.brass,[0,baseY+h,0],.001,unit,unit*.44);
}
