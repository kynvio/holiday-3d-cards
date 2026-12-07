import * as T from 'three';
import { Workshop, type XYZ } from '../../engine/geometry';
import { createDeckReflection } from '../../engine/deck-reflection';

// The floor receives broad occlusion underneath furnishings. Small moving objects
// keep the independent contact shadows maintained by the gift system.
export function shadeGround(room:T.Group){
  for(const name of ['waxed herringbone parquet','braided wool']){
    const ground=room.getObjectByName(name) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
    ground.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 floorXZ;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nfloorXZ=(modelMatrix*vec4(transformed,1.)).xz;');
      shader.fragmentShader=`
        varying vec2 floorXZ;
        float footprint(vec2 at,vec2 axes){
          vec2 d=(floorXZ-at)/axes;return exp(-dot(d,d)*2.2);
        }
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float shade=.73*footprint(vec2(-2.08,-1.69),vec2(.81,.72))
                   +.72*footprint(vec2(2.08,-1.40),vec2(.64,.67))
                   +.73*footprint(vec2(2.92,.07),vec2(.64,1.57))
                   +.48*footprint(vec2(-3.3,-1.),vec2(.87,1.02))
                   +.65*footprint(vec2(-1.57,-2.62),vec2(.48,.46));
        outgoingLight*=1.-min(shade,.82);
        #include <opaque_fragment>`);
    };
  }
}
export function floorReflection(ctx:{lights:{sun:T.Light;hemi:T.Light}},root:T.Group,subjects:{hearth:T.Group;chair:T.Group}){
  const mirror=createDeckReflection(6.3,4.05),layer=3;
  mirror.position.set(0,.0065,1.35);mirror.camera.layers.set(layer);
  // The virtual camera samples only the silhouettes that occupy more than a
  // pixel in the 256×144 varnish pass. Keep the sources in the main pass too.
  const joinery=new Workshop(),walnut=new T.MeshBasicMaterial({color:'#402c21'});
  for(let i=0;i<16;i++){
    const a=(i+.5)*Math.PI/8, x=4.25*Math.sin(a),z=-4.25*Math.cos(a);
    const foot:XYZ=[x,.33,z],eave:XYZ=[x,2.12,z],mid:XYZ=[x*.74,3.42,z*.74-.23];
    joinery.rod('reflected mullion',walnut,foot,eave,.066,4);
    joinery.rod('reflected lower rib',walnut,eave,mid,.061,4);
    joinery.rod('reflected upper rib',walnut,mid,[x*.08,4.01,z*.08-.85],.05,4);
  }
  const proxy=joinery.build('low resolution reflected joinery');
  proxy.userData.wireframeMode='skip';proxy.traverse(o=>{o.layers.set(layer);o.userData.wireSkip=true;});root.add(proxy);
  // Draw the two actual fire sheets and the chair's broad upholstery in the varnish.
  // A 144px reflection cannot resolve the masonry, rivets or individual strands.
  subjects.hearth.traverse(o=>{if(o instanceof T.Mesh&&o.material instanceof T.ShaderMaterial)o.layers.enable(layer);});
  for(const o of subjects.chair.children){
    if(o instanceof T.Mesh&&o.material instanceof T.MeshStandardMaterial&&o.material.map)o.layers.enable(layer);
  }
  root.traverse(o=>{
    if(o instanceof T.Light||o.name==='Three luminous auroral curtains and Milky Way')o.layers.enable(layer);
  });
  ctx.lights.sun.layers.enable(layer);ctx.lights.hemi.layers.enable(layer);
  const mat=mirror.material as T.ShaderMaterial;
  mat.fragmentShader=mat.fragmentShader.replace('0.09 )','0.045 )');
  return mirror;
}
