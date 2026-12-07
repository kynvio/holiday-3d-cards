import * as T from 'three';
import { disposeGeometryTree, roundedBox } from '../../engine/geometry';
import type { LampTone, Locale } from '../../engine/types';
import { Parts, createFinishes, posterArt, type V } from './furnishings-craft';
import { barDetail, brazier, chair, makeSpruce, type ChairConfig } from './furnishings-decor';
import { attic, atticBell, atticDoor, atticYaw, westMasonry } from './furnishings-attic';
import { heatEffects } from './furnishings-effects';

export function buildFurnishings(locale:Locale){
  const root=new T.Group(),m=createFinishes(),p=new Parts();
  root.name='Rooftop theatre furniture';
  const poster=posterArt();poster.draw(locale);let posterLocale=locale;
  const print=new T.MeshStandardMaterial({map:poster.tex,vertexColors:true,roughness:.92,emissive:0x473a24,emissiveMap:poster.tex,emissiveIntensity:.48});
  print.name='hand-printed winter programme';
  const fireBase:V=[-2.23,.004,.72];
  const chairs:ChairConfig[]=[{pos:[-2.84,.001,-.08],yaw:.80},{pos:[-3.42,.001,1.65],yaw:1.38}];
  for(const config of chairs)chair(p,m,config);
  brazier(p,m,fireBase);barDetail(p,m);attic(p,m,print);westMasonry(p,m);
  root.add(p.build('Furniture and attic masonry'));
  const tree=makeSpruce(m);root.add(tree);

  const proxies=new T.MeshBasicMaterial({visible:false});
  function target(name:string,pos:V,size:V,parent:T.Object3D=root,angle=0){
    const hit=new T.Mesh(new T.BoxGeometry(...size),proxies);
    hit.name=name;hit.position.fromArray(pos);hit.rotation.y=angle;hit.userData.wireframeMode='skip';parent.add(hit);
    return hit;
  }
  // Both pillow meshes share one interaction root. Translate the contact to the nearer chair.
  const cushions=new T.Group();root.add(cushions);
  const pillows=chairs.map(config=>{
    const seat=new T.Group();seat.position.fromArray(config.pos);seat.rotation.y=config.yaw;cushions.add(seat);
    const pillow=new T.Mesh(roundedBox(.47,.30,.146,.058),m.plaid);
    const attr=pillow.geometry.attributes.position;
    const ink=new Float32Array(attr.count*3);ink.fill(1);
    pillow.geometry.setAttribute('color',new T.BufferAttribute(ink,3));pillow.name='plaid pillow';
    pillow.position.set(.036,.645,-.153);pillow.rotation.set(-.47,.04,-.105);seat.add(pillow);
    target('chair throw and armrests',[0,.555,.031],[.68,.69,.72],seat);
    return {pillow,contact:new T.Vector3(),rest:new Float32Array(attr.array),normals:new Float32Array(pillow.geometry.attributes.normal.array),age:1,center:new T.Vector3(...config.pos)};
  });
  const targets={
    fire:target('copper charcoal basin',[-2.23,.39,.72],[.71,.77,.71]),
    kettle:target('mulled wine and hammered kettle',[3.20,1.17,-.40],[.62,.47,.70],root,-.21),
    vinyl:target('gramophone horn',[2.49,1.27,-.57],[.56,.66,.50],root,-.21),
    tree:target('silver fir',[0,1.06,0],[1.03,1.91,1.03],tree),
    star:target('star finial',[0,2.21,0],[.34,.34,.19],tree),
    door:target('wreathed attic door',atticDoor,[.83,1.60,.16],root,atticYaw),
    doorBell:target('brass pull bell',atticBell,[.15,.22,.185],root,atticYaw),
    cushion:cushions
  };
  const effects=heatEffects(fireBase);root.add(effects.root);
  const loose=new Parts();
  loose.spun(m.metal,0xe5b76d,[0,0,0],[[.044,0],[.044,.011],[.031,.025],[.021,.057],[.009,.062]],12);
  const bell=loose.build('loose brass bell');
  const bells=[bell,bell.clone(),bell.clone()];bells.forEach(b=>{b.visible=false;root.add(b);});
  let treeAge=4,steamFlash=0,tone:LampTone='amber';
  const lamps={amber:[2.6,1.85,1.15],champagne:[2.7,2.28,1.63],glacial:[1.54,1.91,2.12]} as const;
  function poke(kind:'fire'|'kettle'|'tree'|'cushion',contact?:T.Vector3){
    if(kind==='fire')effects.stoke();
    if(kind==='kettle'){effects.boil();steamFlash=1.6;}
    if(kind==='tree'){treeAge=0;bells.forEach(b=>{b.visible=true;});}
    if(kind==='cushion'){
      const picked=contact&&contact.distanceToSquared(pillows[1].center)<contact.distanceToSquared(pillows[0].center)?pillows[1]:pillows[0];
      if(contact){picked.pillow.worldToLocal(picked.contact.copy(contact));picked.contact.x=T.MathUtils.clamp(picked.contact.x,-.14,.14);picked.contact.y=T.MathUtils.clamp(picked.contact.y,-.08,.08);}
      else picked.contact.set(0,0,0);
      picked.age=0;
    }
  }
  function update(dt:number,t:number){
    effects.update(dt,t);
    steamFlash=Math.max(0,steamFlash-dt);
    const [r,g,b]=lamps[tone];const pulse=1+steamFlash*.041*(.4+.6*Math.sin(t*6.4));m.glow.color.setRGB(r*pulse,g*pulse,b*pulse);
    if(treeAge<4){
      treeAge+=dt;tree.rotation.z=Math.sin(treeAge*13)*Math.exp(-treeAge*3.1)*.055;
      for(let i=0;i<bells.length;i++){
        const bell=bells[i],a=.8+i*.93,y=1.46-i*.19-.5*4.9*treeAge*treeAge;
        const impact=Math.sqrt((1.46-i*.19-.032)/2.45),since=treeAge-impact;
        const bounce=y>.032?y:.032+.23*Math.abs(Math.sin(since*11))*Math.exp(-since*4.5);
        const d=.46+Math.min(treeAge,1)*.35;
        bell.position.set(tree.position.x+Math.cos(a)*d,bounce,tree.position.z+Math.sin(a)*d);bell.rotation.z=treeAge*(i+1)*1.4;
        if(treeAge>3.5)bell.visible=false;
      }
    }
    for(const cushion of pillows){
      if(cushion.age>=1)continue;
      cushion.age=Math.min(1,cushion.age+dt);const age=cushion.age;
      const depth=age===1?0:.079*Math.exp(-age*5)*Math.sin(age*14);
      const attributes=cushion.pillow.geometry.attributes;
      const pos=attributes.position,normal=attributes.normal,base=cushion.rest;
      // Inverse-transpose of the local compression gradient, with no transient geometry.
      const restNormals=cushion.normals;
      for(let i=0;i<pos.count;i++){
        const x=base[i*3],y=base[i*3+1],z=base[i*3+2];
        const dx=x-cushion.contact.x,dy=y-cushion.contact.y;
        const taper=depth*Math.exp(-38*(dx*dx+dy*dy))/.15,press=taper*(z+.075);
        pos.setXYZ(i,x,y-.14*press,z-press);
        const nx=restNormals[i*3],ny=restNormals[i*3+1],nz=restNormals[i*3+2];
        const gx=-76*dx*press,gy=-76*dy*press;
        const k=(.14*ny+nz)/(1-.14*gy-taper);
        const a=nx+k*gx,b=ny+k*gy,c=nz+k*taper,inv=1/Math.hypot(a,b,c);
        normal.setXYZ(i,a*inv,b*inv,c*inv);
      }
      pos.needsUpdate=true;normal.needsUpdate=true;
    }
  }
  return {root,targets,poke,update,setLampTone(value:LampTone){tone=value;},setLocale(value:Locale){if(value!==posterLocale){poster.draw(value);posterLocale=value;}},dispose(){disposeGeometryTree(root);}};
}
