import { CatmullRomCurve3, Vector3 } from 'three';
import type { CameraShot, DirectorScript } from '../../engine/types';

export const overview:CameraShot={position:[0,1.51,3.58],target:[0,1.46,-2.62]};
export const gifts:CameraShot={position:[.15,1.11,2.35],target:[-.02,.31,-.53]};
export const card:CameraShot={position:[1.42,1.85,.40],target:[2.40,1.22,-.43]};
// The full-size dial and its miniature exterior occupy the same physical threshold.
export const exteriorOffset=[0,1.27,29.59] as const;
export const exterior:CameraShot={position:[-3.1,3.40,-10.49],target:[0,2.12,-2.41]};
export const directorCues:{portrait:DirectorScript;wide:DirectorScript}={
  portrait:[
    {at:0,action:'camera',shot:{position:[-.32,1.49,2.93],target:[.02,1.56,-3.3]},duration:1.8},
    {at:2,action:'gifts',duration:1.4},{at:3.1,action:'open'},{at:4.1,action:'open'},
    {at:4.9,action:'open'},{at:5.8,action:'open'},{at:6.5,action:'open'},{at:7.2,action:'open'},
    {at:8.2,action:'gravity'},{at:9.6,action:'camera',shot:{position:[0,1.56,.74],target:[0,2.28,-3.35]},duration:2},
    {at:12,action:'voyage',duration:4.9},{at:19,action:'wireframe'}],
  wide:[
    {at:0,action:'camera',shot:{position:[-.24,1.53,2.99],target:[-.12,1.58,-3.35]},duration:2.3},
    {at:2.4,action:'gifts',duration:1.6},{at:3.7,action:'open'},{at:4.55,action:'open'},{at:5.4,action:'open'},
    {at:6.25,action:'open'},{at:7.1,action:'open'},{at:7.95,action:'open'},{at:9.2,action:'gravity'},
    {at:10.6,action:'camera',shot:{position:[-.22,1.55,.85],target:[0,2.35,-3.35]},duration:2.0},
    {at:13.1,action:'voyage',duration:5.3},
    {at:18.5,action:'camera',shot:{position:[-1.95,2.61,-10.46],target:[0,2.09,-2.41]},duration:2.1},
    {at:21,action:'wireframe'}],
};
export function voyageCurves() {
  const exit=new CatmullRomCurve3([new Vector3(...overview.position),new Vector3(0,2.35,-3.35),
    new Vector3(-.29,2.73,-4.7),new Vector3(-1.8,3.12,-6.6),
    new Vector3(-3.2,3.15,-8.7),new Vector3(...exterior.position)]);
  const orbit=new CatmullRomCurve3(Array.from({length:12},(_,i)=>new Vector3(8.4*Math.sin(i*Math.PI/6),3.02,-2.41-8.4*Math.cos(i*Math.PI/6))),true);
  return {exit,orbit};
}
