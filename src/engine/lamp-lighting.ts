import { Color, Mesh, MeshStandardMaterial, PointLight, SpotLight, type Group } from 'three';
import type { LampTone, MoodPreset } from './types';

// Keep each artist's amber lighting as the reference, including the different
// intensities of dimmed reading lamps, filaments, lanterns and firelight.
export function createLampLighting(root: Group) {
  const lamps = new Map<Color, { original: Color; target: Color }>();
  function enroll(color: Color) {
    if (color.r <= color.b || color.r <= .02 || lamps.has(color)) return;
    lamps.set(color, { original: color.clone(), target: color.clone() });
  }
  root.traverse(object => {
    if (object instanceof PointLight || object instanceof SpotLight) enroll(object.color);
    if (object instanceof Mesh) {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (material instanceof MeshStandardMaterial && material.emissiveIntensity > 0) enroll(material.emissive);
      }
    }
  });
  const hues = { amber: new Color('#ffbc78'), champagne: new Color('#ffe1ad'), glacial: new Color('#9cd7e4') };
  let transition = 0;
  return {
    set(mood: MoodPreset, tone: LampTone) {
      for (const { original, target } of lamps.values()) {
        target.copy(original);
        if (tone !== 'amber') target.copy(hues[tone]).multiplyScalar(original.r / hues[tone].r);
        if (mood === 'celebration') {
          target.r *= 1.16;
          target.g *= 1.075;
        }
      }
      transition = 1;
    },
    update(dt: number) {
      if (transition <= 0) return;
      transition -= dt;
      const weight = transition <= 0 ? 1 : 1 - Math.exp(-dt * 6);
      for (const [color, lamp] of lamps) color.lerp(lamp.target, weight);
    },
  };
}
