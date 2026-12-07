import type { CameraShot, DirectorScript } from '../../engine/types';

export const saloon:CameraShot={position:[0,1.56,4.28],target:[0,1.17,-4.55]};
export const parcels:CameraShot={position:[.03,1.40,1.95],target:[-.02,.32,-2.13]};
export const inspectionDesk:CameraShot={position:[-.63,1.43,-3.78],target:[-.98,.97,-4.63]};
export const locomotive:CameraShot={position:[7.8,2.18,-26.4],target:[0,.9,-18.2]};
export const approach:CameraShot={position:[7.9,3.4,-32.4],target:[0,.1,-18.6]};

export const directorCues:{portrait:DirectorScript;wide:DirectorScript}={
  portrait:[
    {at:0,action:'camera',shot:{position:[0,1.39,2.68],target:[0,.81,-3.9]},duration:2.1},
    {at:2.1,action:'gifts',duration:.9},{at:2.8,action:'open'},{at:3.65,action:'open'},{at:4.6,action:'open'},
    {at:5.2,action:'camera',shot:{position:[-.12,.89,.75],target:[-.47,.38,-1.32]},duration:1.25},
    {at:6.1,action:'gravity'},{at:8.1,action:'overview',duration:1.12},
    {at:10.2,action:'voyage',duration:3.5},{at:13.72,action:'camera',shot:approach,duration:2.1},
    {at:17.3,action:'wireframe'},{at:20.25,action:'wireframe'}
  ],
  wide:[
    {at:0,action:'camera',shot:{position:[.08,1.43,3.14],target:[0,1.05,-5.25]},duration:2.5},
    {at:2.6,action:'gifts',duration:1.2},{at:3.22,action:'open'},{at:4.05,action:'open'},{at:4.89,action:'open'},
    {at:5.6,action:'open'},{at:6.34,action:'open'},{at:7,action:'open'},{at:7.6,action:'gravity'},
    {at:9.1,action:'camera',shot:{position:[.04,1.58,1.65],target:[1.37,1.56,-.14]},duration:1.6},
    {at:11.2,action:'voyage',duration:3.9},
    {at:15.2,action:'camera',shot:{position:[10.8,2.07,-27.5],target:[0,.63,-16.7]},duration:3.5},
    {at:20.4,action:'wireframe'},{at:23.2,action:'wireframe'}
  ]
};
