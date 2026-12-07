import { type Object3D, PlaneGeometry, ShaderMaterial } from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

/** A thin varnish layer. The wood beneath it supplies colour, grain and roughness. */
export function createDeckReflection(width: number, depth: number) {
  const floor = new PlaneGeometry(width, depth);
  const mirror = new Reflector(floor,{textureWidth:256,textureHeight:144,multisample:0,clipBias:.003,color:0xa39580});
  mirror.rotation.x = -Math.PI/2;
  mirror.position.y = .006;
  mirror.name = 'deck-varnish';
  mirror.userData.wireSkip=true;
  const material = mirror.material as ShaderMaterial;
  material.transparent=true; material.depthWrite=false;
  material.fragmentShader=material.fragmentShader.replace('vec4( blendOverlay( base.rgb, color ), 1.0 )','vec4( blendOverlay( base.rgb, color ), 0.09 )');
  const reflect=mirror.onBeforeRender.bind(mirror);
  let frame=0;
  let presents:Object3D|undefined;
  mirror.onBeforeRender=(...args)=>{
    if(frame++ % 3 !== 0)return;
    // Keep the architecture, lamps and window scenery in this small varnish reflection.
    // Spark draws on the main camera's exclusive layer; avoid re-drawing 6 keepsakes and up to 123 tiny beads.
    presents??=args[1].getObjectByName('gift-workshop');
    const visible=presents?.visible;
    try {
      if(presents)presents.visible=false;
      reflect(...args);
    }finally{
      if(presents && visible!==undefined)presents.visible=visible;
    }
  };
  const release=mirror.dispose.bind(mirror);
  mirror.dispose=()=>{release();floor.dispose();mirror.removeFromParent();};
  return mirror;
}
