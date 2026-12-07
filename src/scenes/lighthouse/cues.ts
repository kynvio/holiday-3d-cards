import { CatmullRomCurve3, Vector3 } from 'three';
import type { CameraShot, DirectorScript, Point3 } from '../../engine/types';

export const overview:CameraShot={position:[.12,1.66,3.68],target:[-.12,2.12,-2.15]};
export const gifts:CameraShot={position:[.08,1.12,1.68],target:[-.03,.39,-1.07]};
export const card:CameraShot={position:[1.53,1.44,.71],target:[2.67,1.14,-.02]};
// Match the host's portrait lens. The floating ring needs additional distance
// on a narrow film gate, while the wide hero keeps the island tall in frame.
export const exterior:CameraShot={
  get position():Point3 {
    const viewport=document.querySelector('.holiday-viewport');
    const aspect=viewport?.clientHeight ? viewport.clientWidth/viewport.clientHeight : 16/9;
    const yFov=aspect<1?Math.min(105*Math.PI/180,2*Math.atan(Math.tan(Math.PI/7)/aspect)):Math.PI/3;
    const distance=Math.max(21.1,14.6/(Math.tan(yFov/2)*aspect)+2.8);
    const k=distance/21.1;
    return [6.3*k,.65+3.2*k,20.1*k];
  },
  target:[0,.65,0]
};

export function voyageCurves() {
  // Leave through the centre of a pane, pass the far side of the inclined orbit,
  // then bank around its eastern limb to the keeper's porch and both beams.
  const waypoints:Point3[]=[overview.position,[.49,1.81,-.88],[.65,2.15,-4.38],
    [2.35,3.55,-8.9],[11.7,5.55,-11.5],[19.4,6.0,-.8],[15.5,5.45,12.9],exterior.position];
  const exit=new CatmullRomCurve3(waypoints.map(p=>new Vector3(...p)));
  const orbit=new CatmullRomCurve3(Array.from({length:14},(_,i)=>{
    const a=Math.atan2(exterior.position[0],exterior.position[2])+i*Math.PI/7;
    return new Vector3(Math.sin(a)*23.1,4.2+Math.sin(i*Math.PI/7)*1.4,Math.cos(a)*23.1);
  }),true);
  return {exit,orbit};
}

const portrait:DirectorScript=[
  {at:0,action:'camera',shot:{position:[-.63,.91,.91],target:[-.54,.36,-.70]},duration:.38},
  {at:.47,action:'open'},{at:1.95,action:'gifts',duration:.95},{at:2.55,action:'open'},
  {at:4.15,action:'open'},{at:5.45,action:'gravity'},
  {at:6.08,action:'camera',shot:{position:[.62,1.45,1.49],target:[-.44,2.75,-2.6]},duration:1.9},
  {at:8.7,action:'voyage',duration:4.75},
  {at:13.53,action:'camera',shot:{position:[8.5,4.9,29.8],target:[0,.75,0]},duration:1.5},
  {at:15.08,action:'fireworks'},{at:17.4,action:'fireworks'},{at:19,action:'wireframe'}
];
const wide:DirectorScript=[
  {at:0,action:'gifts',duration:.51},{at:.55,action:'open'},{at:2.35,action:'open'},
  {at:3.88,action:'open'},{at:5.12,action:'camera',shot:{position:[1.48,1.36,.73],target:[2.7,1.15,-.06]},duration:1.15},
  {at:6.8,action:'gravity'},{at:7,action:'overview',duration:1.5},
  {at:9.35,action:'voyage',duration:5.1},{at:14.65,action:'fireworks'},
  {at:15.8,action:'camera',shot:{position:[2.45,3.24,22.1],target:[0,.72,0]},duration:4.4},
  {at:17.9,action:'fireworks'},{at:21,action:'wireframe'}
];
export const directorCues={portrait,wide};
