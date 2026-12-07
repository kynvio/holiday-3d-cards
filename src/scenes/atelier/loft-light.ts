import * as T from 'three';

/** Soft indirect occlusion in the seams where broad boards meet. The clock aperture
 * still admits the actual shadow-mapped moon, including its spokes and clock hands. */
export function finishLoft(cabin:T.Group) {
  const materials=new Set<T.MeshStandardMaterial>();
  cabin.traverse(o=>{
    if(!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial) || o.material.transparent)return;
    o.castShadow=true;
    if(o.material.map || o.material.metalness<.75)materials.add(o.material);
  });
  for(const material of materials){
    const previous=material.onBeforeCompile,cacheKey=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>cacheKey+':walnut-joinery';
    material.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer);
      shader.vertexShader='varying vec3 joineryPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\njoineryPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='varying vec3 joineryPosition;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 jp=joineryPosition;
        float wall=min(3.85-abs(jp.x),min(jp.z+3.35,4.90-jp.z));
        float seam=exp(-2.5*max(wall,0.))*exp(-2.6*max(jp.y,0.));
        vec2 bench=(jp.xz-vec2(-2.85,-1.2))/vec2(.69,1.42);
        vec2 desk=(jp.xz-vec2(2.6,-.48))/vec2(.76,.97);
        vec2 fir=(jp.xz-vec2(2.22,-2.22))/vec2(.77,.8);
        float contact=max(exp(-1.1*dot(bench,bench)),max(exp(-1.62*dot(desk,desk)),exp(-1.64*dot(fir,fir))));
        float loft=1.-.30*smoothstep(2.7,4.4,jp.y);
        outgoingLight*=loft*(1.-.40*seam)*(1.-.57*contact*(1.-smoothstep(.08,.88,jp.y)));
        #include <opaque_fragment>`);
    };
  }
}
