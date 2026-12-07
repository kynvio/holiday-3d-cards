import * as T from 'three';
import {createDeckReflection} from '../../engine/deck-reflection';

/** Only the fixed architecture and practical lights contribute to this small varnish pass. */
export function cabinReflection(shell:T.Group,lights:T.Light[],lantern:T.Group) {
  const reflector=createDeckReflection(6,6);
  const reflectionLayer=12;
  reflector.camera.layers.set(reflectionLayer);
  shell.traverse(o=>o.layers.enable(reflectionLayer));lantern.traverse(o=>o.layers.enable(reflectionLayer));
  lights.forEach(o=>o.layers.enable(reflectionLayer));
  return reflector;
}
