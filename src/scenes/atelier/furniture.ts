import * as T from 'three';
import type { LampTone,MoodPreset,SceneBuildContext } from '../../engine/types';
import { finishes } from './furniture-finishes';
import { makeBench } from './furniture-bench';
import { makeTree } from './furniture-tree';
import { makeDesk } from './furniture-desk';

interface Drive {workbench:number;tree:number;gravity:boolean}

export function buildFurniture(ctx:SceneBuildContext) {
  const m=finishes(),bench=makeBench(m),fir=makeTree(m),desk=makeDesk(ctx,m);
  const root=new T.Group();root.add(bench.root,fir.root,desk.root);
  const falling=fir.falling.map((mesh,i)=>{
    const a=.53+i*1.8,r=.39+.063*i;
    const initial=new T.Vector3(fir.root.position.x+Math.sin(a)*r,1.01+.29*i,fir.root.position.z+Math.cos(a)*r);
    mesh.position.copy(initial);root.add(mesh);
    return {mesh,initial,pos:initial.clone(),velocity:new T.Vector3(),loose:false};
  });
  let prevShake=0,hover=0,bright=1;
  const colors={amber:new T.Color(1,.45,.10),champagne:new T.Color(1,.78,.43),glacial:new T.Color(.48,.82,1)};
  const lampColors={
    amber:[bench.lamp.color.clone(),bench.paperLight.color.clone(),bench.diffuser.emissive.clone()],
    champagne:[new T.Color('#ffe1b6'),new T.Color('#ffe8cc'),new T.Color('#ffcf89')],
    glacial:[new T.Color('#b4dce9'),new T.Color('#c6e3ec'),new T.Color('#b9e2f0')]
  };
  const brassGlow=bench.cylinder.emissiveIntensity;
  let tone:LampTone='amber';const hdr=new T.Color();
  return {root,workbench:bench.root,tree:fir.root,star:fir.star,drawers:desk.drawers,postcard:desk.postcard,
    openDrawer:desk.openDrawer,dynamicCollisionBoxes:desk.dynamicCollisionBoxes,updatePostcard:desk.updatePostcard,
    setMood(mood:MoodPreset){bright=mood==='celebration'?1.22:mood==='snowfall'?.94:1;},
    setLampTone(value:LampTone){tone=value;},
    update(dt:number,t:number,drive:Drive){
      desk.update(dt);bench.drum.rotation.x+=dt*(.13+drive.workbench*7);
      m.window.emissiveIntensity=.72+drive.workbench*(.65+.35*Math.sin(t*22));
      bench.cylinder.emissiveIntensity=brassGlow+drive.workbench*(1.4+.36*Math.cos(t*13));
      const blend=1-Math.exp(-4*dt),target=colors[tone],lamp=lampColors[tone];
      bench.lamp.color.lerp(lamp[0],blend);bench.paperLight.color.lerp(lamp[1],blend);bench.diffuser.emissive.lerp(lamp[2],blend);
      hdr.copy(target).multiplyScalar(4.1);fir.emission.color.lerp(hdr,blend);
      // The point glow has independent HDR gain; its hue follows the selected lamp temperature.
      fir.glow.hue.value.lerp(target,1-Math.exp(-5*dt));fir.glow.glow.value=T.MathUtils.damp(fir.glow.glow.value,bright+.055*Math.sin(t*3.1),4,dt);
      fir.root.rotation.z=drive.tree*.058*Math.sin(t*18);fir.root.rotation.x=drive.tree*.025*Math.cos(t*16);
      if(drive.tree>prevShake+.001){
        for(let i=0;i<falling.length;i++){const b=falling[i];b.loose=true;b.pos.copy(b.initial);
          b.velocity.set(-.40+.23*i,.26+.055*i,.55+.09*i);b.mesh.rotation.set(0,0,0);}
      }
      prevShake=drive.tree;hover=T.MathUtils.damp(hover,drive.gravity?1:0,3.6,dt);
      for(let i=0;i<falling.length;i++){const b=falling[i];if(!b.loose)continue;
        b.velocity.y-=dt*4.2;b.pos.addScaledVector(b.velocity,dt);
        if(b.pos.y<.033){b.pos.y=.033;b.velocity.y=b.velocity.y<-.19?-b.velocity.y*.41:0;b.velocity.x*=Math.exp(-8*dt);b.velocity.z*=Math.exp(-8*dt);}
        b.mesh.position.copy(b.pos);b.mesh.position.y+=hover*(.25+.075*Math.cos(t*1.65+i));
        if(b.pos.y>.034)b.mesh.rotation.z+=dt*(2+i*.25);
      }
    },
    dispose(){/* Static furniture geometry and textures share the room's root disposer. */}
  };
}
