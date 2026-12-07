import * as T from 'three';
import type { CameraShot, DirectorScript, Point3 } from '../../engine/types';

export const overview:CameraShot={position:[.015,1.55,3.72],target:[-.015,1.46,-2.4]};
export const hero:CameraShot={position:[5.5,3.4,27.6],target:[.35,4.05,0]};
export const gifts:CameraShot={position:[.12,1.13,1.98],target:[0,.37,-1.07]};
export const card:CameraShot={position:[1.96,1.53,-.02],target:[2.82,.92,.03]};
export function voyageCurves(){
  const path:Point3[]=[overview.position,[.18,2.16,1.18],[.65,3.89,-.57],[1.4,5.7,-1.4],
    [4.80,10.1,1.7],[8.9,11.4,8.25],[8.4,9.32,19.4],hero.position];
  const exit=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
  const orbit=new T.CatmullRomCurve3(Array.from({length:16},(_,i)=>{
    const a=.196+i*Math.PI/8;return new T.Vector3(28.75*Math.sin(a),7.65+1.5*Math.sin(a-.196),28.75*Math.cos(a));
  }),true);
  return {exit,orbit};
}
function edit(portrait:boolean):DirectorScript{
  const end=portrait?22:24;
  const first:CameraShot=portrait?{position:[-.22,1.24,1.97],target:[-.29,.40,-1.1]}:gifts;
  const glide:CameraShot=portrait?{position:[.35,1.03,1.75],target:[.16,.42,-1.10]}:
    {position:[.43,.87,1.59],target:[.05,.38,-1.09]};
  const angle:CameraShot=portrait?{position:[-4.6,4.4,36.0],target:[.50,5.0,0]}:
    {position:[-6.4,4.0,27.5],target:[.35,5.1,0]};
  return [
    {at:0,action:'camera',shot:first,duration:.45},
    {at:.48,action:'open'},{at:1.53,action:'open'},{at:2.59,action:'open'},
    {at:2.9,action:'camera',shot:glide,duration:3.30},
    {at:3.71,action:'open'},{at:4.85,action:'open'},{at:6.03,action:'open'},
    {at:7.18,action:'gravity'},{at:9.15,action:'camera',shot:overview,duration:1.95},
    {at:11.25,action:'voyage',duration:4.1},{at:15.4,action:'camera',shot:angle,duration:end-18.8},
    {at:end-4.5,action:'fireworks'},{at:end-3,action:'wireframe'}
  ];
}
export const directorCues={portrait:edit(true),wide:edit(false)};
