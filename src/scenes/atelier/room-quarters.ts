import * as T from 'three';
import { Workshop, lathe, seededRandom, type XYZ } from '../../engine/geometry';
import { oakPlank } from './room-joinery';
import { wheel,carvingBird } from './room-mechanism';
import type { RoomPalette } from './room-surfaces';

function panel(w:Workshop,m:RoomPalette,x:number,y:number,width:number,height:number,z:number) {
  oakPlank(w,'raised field door panel',m.beam,[x,y,z],[width,height,.037],[0,0,0],2);
  for(const sign of [-1,1]){
    oakPlank(w,'ogee moulding upright',m.wood,[x+sign*width/2,y,z+.018],[.039,height+.042,.041],[0,0,0],3);
    oakPlank(w,'ogee moulding rail',m.wood,[x,y+sign*height/2,z+.018],[width,.042,.041],[0,0,0],4);
  }
}
function rearDoor(m:RoomPalette){
  const w=new Workshop(),r=.665,spring=1.63,path=new T.Shape();
  path.moveTo(-r,0); path.lineTo(r,0);path.lineTo(r,spring);path.absarc(0,spring,r,0,Math.PI,false);path.lineTo(-r,0);
  w.part('arched black forest oak door',new T.ExtrudeGeometry(path,{depth:.11,bevelEnabled:false,curveSegments:20}),m.wood,[0,0,.015]);
  for(let i=0;i<7;i++){
    const x=-.60+i*.20,top=spring+Math.sqrt(r*r-x*x);
    oakPlank(w,'carved vertical stile',m.beam,[x,top/2,.140],[.011,top,.022],[0,0,0],i);
  }
  for(const sign of [-1,1]){
    oakPlank(w,'antique jamb',m.beam,[sign*.718,.82,.087],[.126,1.64,.22],[0,0,0],4);
    for(const y of [.43,.99])panel(w,m,sign*.29,y,.458,.405,.166);
  }
  const arch=new T.TorusGeometry(.715,.071,7,44,Math.PI);
  w.part('arched lintel',arch,m.wood,[0,spring,.11]);
  for(const y of [.37,1.28]){
    w.box('wrought strap hinge',m.iron,[-.45,y,.222],[.47,.036,.017]);
    for(let i=0;i<4;i++)w.drum('hammered hinge pin',m.gilt,[-.64+i*.123,y,.243],.013,.014,.022,[Math.PI/2,0,0],7);
  }
  w.box('brass lockplate',m.brass,[.49,.97,.197],[.101,.247,.045],[0,0,.05],.009);
  w.oval('door pull knob',m.gilt,[.49,1.026,.272],[.050,.050,.054],[0,0,0],12);
  w.ring('split twig wreath hoop',m.wood,[0,1.688,.23],.318,.054,[0,0,0],44);
  const random=seededRandom(824);
  for(let j=0;j<56;j++){
    const a=j/56*Math.PI*2,b=a+.47;
    const baseX=Math.cos(a)*.301,baseY=1.688+Math.sin(a)*.301;
    const radius=.309+random()*.084,x=Math.cos(b)*radius,y=1.688+Math.sin(b)*radius,z=.259+random()*.021;
    w.rod('wreath branch',m.pine,[baseX,baseY,.247],[x,y,z],.009,5);
    for(let k=1;k<4;k++){
      const f=k/4,u=baseX+(x-baseX)*f,v=baseY+(y-baseY)*f;
      const spread=a+Math.PI*.24;
      w.rod('individual pine sprig',m.pine,[u,v,z],[u+Math.cos(spread)*.049,v+Math.sin(spread)*.049,z+.012],.007-k*.0012,4);
      w.rod('individual pine sprig',m.pine,[u,v,z],[u+Math.cos(b+1.98)*.049,v+Math.sin(b+1.98)*.049,z+.012],.007-k*.0012,4);
    }
    if(j%4===0)w.oval('winter berry',m.holly,[x,y,z+.02],[.015,.015,.014],[0,0,0],6);
  }
  const cog=wheel(.081,12,.016,0);
  w.part('gilded maker emblem in wreath',cog,m.brass,[.194,1.91,.309]);
  const bell=lathe([[.008,.075],[.039,.068],[.059,.035],[.055,-.014],[.087,-.087],[.088,-.103],[.079,-.107],[.075,-.09]],18);
  w.part('door chime bell',bell,m.gilt,[0,1.64,.34],[.25,0,-.19]);
  const group=w.build('carved gabled oak door and gear wreath');
  group.rotation.y=Math.PI;group.position.set(.10,0,4.72);return group;
}
function rearLamp(w:Workshop,m:RoomPalette,x:number,y:number){
  w.drum('wall rose',m.brass,[x,y-.16,.078],.114,.136,.057,[Math.PI/2,0,0],16);
  w.rod('curled sconce arm',m.brass,[x,y-.145,.09],[x,y-.246,.26],.018);
  w.rod('curled sconce arm',m.brass,[x,y-.246,.26],[x,y-.167,.331],.018);
  w.part('turning on lantern foot',lathe([[.064,-.018],[.098,.017],[.078,.033],[.042,.076],[.055,.088]],16),m.brass,[x,y-.17,.331]);
  w.part('antique frosted chimney',lathe([[.048,0],[.079,.054],[.086,.122],[.058,.223],[.064,.256]],16),m.light,[x,y-.09,.331]);
  w.ring('upper brass chimney band',m.brass,[x,y+.153,.331],.062,.008,[Math.PI/2,0,0],16);
}
function repairCabinet(w:Workshop,m:RoomPalette){
  const x=-2.22;
  oakPlank(w,'cabinet carcass',m.beam,[x,.626,.128],[1.71,1.25,.61],[0,0,0],4);
  oakPlank(w,'cabinet cornice',m.wood,[x,1.281,.138],[1.82,.082,.68],[0,0,0],4);
  for(let row=0;row<5;row++)for(let col=0;col<5;col++){
    const cx=x+(col-2)*.326,cy=.193+row*.224;
    oakPlank(w,'clock repair drawer face',m.wood,[cx,cy,.458],[.306,.198,.064],[0,0,0],row+col*3);
    w.box('oval pull backplate',m.brass,[cx,cy+.014,.496],[.079,.042,.011]);
    w.ring('hanging cabinet pull',m.gilt,[cx,cy-.011,.511],.028,.006,[0,0,0],12);
  }
  for(const h of [1.57,2.14]){
    oakPlank(w,'bird model hoard wall shelf',m.wood,[x,h,.10],[1.80,.065,.38],[0,0,0],3);
    for(const sign of [-1,1])w.rod('shelf support',m.iron,[x+sign*.69,h-.204,0],[x+sign*.69,h-.037,.216],.021);
    for(let j=0;j<3;j++){
      const xx=x+(j-1)*.50,variant=j+(h>2?1:0);
      if(variant%3===1){
        w.part('unfitted chime bell',lathe([[.084,0],[.091,.018],[.067,.039],[.052,.106],[.024,.127],[.013,.144]],16),m.brass,[xx,h+.037,.105]);
        w.ring('spare chime winding eye',m.gilt,[xx,h+.194,.105],.026,.007,[0,0,0],14);
      }else{
        const birdW=new Workshop();carvingBird(birdW,m,[0,0,0],.67+.17*j);
        const facing=birdW.build('turned specimen study');
        facing.rotation.y=j%2?-.79:.71;facing.updateMatrix();
        for(const child of facing.children){
          const mesh=child as T.Mesh<T.BufferGeometry,T.Material>;
          mesh.geometry.applyMatrix4(facing.matrix);
          w.part('hand carved bird specimen',mesh.geometry,mesh.material,[xx,h+.035,.142]);
        }
      }
    }
  }
}
function gramophone(m:RoomPalette){
  const w=new Workshop(),x=2.18;
  oakPlank(w,'phonograph cabinet top',m.wood,[x,.921,.18],[1.17,.09,.68],[0,0,0],2);
  for(const sign of [-1,1])for(const side of [-1,1]){
    w.part('cabinet turned leg',lathe([[.032,0],[.048,.055],[.036,.13],[.042,.22],[.031,.53],[.053,.67],[.046,.845]],10),m.wood,[x+sign*.477,.02,.16+side*.238]);
  }
  oakPlank(w,'record shelf and apron',m.wood,[x,.218,.16],[1.04,.061,.566],[0,0,0],0);
  for(let i=0;i<9;i++)w.box('record sleeves in rack',i%2?m.iron:m.holly,[x-.361+i*.067,.445,.16],[.019,.40,.35],[0,0,-.07]);
  oakPlank(w,'turntable plinth',m.beam,[x,1.034,.18],[.94,.147,.51],[0,0,0],2);
  w.drum('shellac disc',m.black,[x-.07,1.127,.196],.219,.223,.023,[0,0,0],36);
  for(const r of [.107,.153,.194])w.ring('record groove',m.iron,[x-.07,1.139,.196],r,.0027,[Math.PI/2,0,0],32);
  w.drum('record centre paper label',m.holly,[x-.07,1.139,.196],.062,.062,.004,[0,0,0],24);
  w.rod('bent tonearm',m.brass,[x+.29,1.126,.032],[x+.239,1.191,.221],.018);
  w.rod('tonearm end',m.gilt,[x+.239,1.191,.221],[x+.097,1.143,.246],.012);
  w.rod('horn crook',m.brass,[x+.326,1.094,.027],[x+.375,1.346,-.015],.041);
  const horn=lathe([[.031,0],[.042,.073],[.060,.128],[.098,.20],[.161,.274],[.228,.328],[.25,.344],[.247,.354],[.218,.349],[.15,.294],[.091,.222],[.051,.127],[.029,.069]],22);
  w.part('flared flower horn',horn,m.brass,[x+.374,1.335,-.01],[.70,0,.64]);
  const group=w.build('shellac player and trumpet horn');group.rotation.y=Math.PI;group.position.z=4.67;return group;
}
export function quarters(m:RoomPalette){
  const w=new Workshop();repairCabinet(w,m);rearLamp(w,m,-1.07,1.92);rearLamp(w,m,1.1,1.92);
  // Above the phonograph, an unglazed framed movement displays the work of this particular loft.
  const cx=2.11,cy=2.27;
  oakPlank(w,'movement cabinet velvet back',m.beam,[cx,cy,-.036],[1.02,.69,.16],[0,0,0],5);
  for(const side of [-1,1]){
    oakPlank(w,'inlaid watch case upright',m.wood,[cx+side*.537,cy,.023],[.084,.83,.19],[0,0,0],2);
    oakPlank(w,'inlaid watch case rail',m.wood,[cx,cy+side*.363,.023],[1.08,.074,.19],[0,0,0],3);
    w.rod('brass beading against velvet ground',m.brass,[cx+side*.482,cy-.294,.074],[cx+side*.482,cy+.294,.074],.008,6);
  }
  for(const [dx,dy,r] of [[-.18,.015,.176],[.08,.075,.101],[.235,-.053,.105]]){
    const at:XYZ=[cx+dx,cy+dy,.065];
    w.part('open pocket watch movement',wheel(r,15,.021,0),m.brass,at);
    w.ring('watch rim inset',m.gilt,[at[0],at[1],.092],r*.81,.007,[0,0,0],27);
    w.drum('watch spindle',m.gilt,[at[0],at[1],.079],.024,.04,.044,[Math.PI/2,0,0],9);
  }
  for(let i=0;i<5;i++)w.rod('mainspring winding tools',m.gilt,[cx-.19+i*.09,cy-.225,.081],[cx-.16+i*.09,cy-.149,.080],.010,6);
  const furnishings=w.build('rear instrument cabinets, specimen shelves and wall lanterns');
  furnishings.rotation.y=Math.PI;furnishings.position.z=4.67;
  const light=new T.PointLight('#ffbf7f',3.8,5.6,2);
  light.position.set(.95,2.04,4.04);
  return {furnishings,light,door:rearDoor(m),vinyl:gramophone(m)};
}
