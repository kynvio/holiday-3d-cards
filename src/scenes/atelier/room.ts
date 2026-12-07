import * as T from 'three';
import { Workshop, seededRandom, type XYZ } from '../../engine/geometry';
import { createDeckReflection } from '../../engine/deck-reflection';
import { contactShadows } from '../studio';
import { roomPalette, windowLight, type RoomPalette } from './room-surfaces';
import { skeletonClock, clockWeights, cuckooNiche, gearTrain } from './room-mechanism';
import { oakPlank, brace } from './room-joinery';
import { quarters } from './room-quarters';

const wallX=3.85, nearZ=-3.35, farZ=4.90, eave=3.76, ridge=5.18;
const roofHeight=(x:number)=>ridge-(ridge-eave)*Math.abs(x)/wallX;

/** Each stave is cut to the curved opening and carries its own continuous lengthwise grain. */
function northStave(w:Workshop,m:T.Material,left:number,right:number,top:(x:number)=>number,bottom:(x:number)=>number,seed:number){
  const points:number[][]=[],steps=left>1.725||right<-1.725?1:4;
  for(let i=0;i<=steps;i++){const x=left+(right-left)*i/steps;points.push([x,bottom(x)]);}
  for(let i=steps;i>=0;i--){const x=left+(right-left)*i/steps;points.push([x,top(x)]);}
  const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:.135,bevelEnabled:false});
  const p=g.getAttribute('position'),uv=g.getAttribute('uv');
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getY(i)/3.26+(seed*.24129)%1,(seed%6)/6+.006+(p.getX(i)-left)/(right-left)*.153);
  w.part('curved edge of tongue and groove walnut gable panel',g,m,[0,0,nearZ-.052]);
}

function envelope(m:RoomPalette){
  const wall=new Workshop(),truss=new Workshop(),deck=new Workshop();
  const columns=32,step=2*wallX/columns,aperture=1.722;
  for(let j=0;j<columns;j++){
    const l=-wallX+j*step+.002,r=l+step-.004;
    const arc=(x:number)=>Math.sqrt(Math.max(0,aperture**2-x*x));
    const bottom=(x:number)=>2.35-arc(x),top=(x:number)=>2.35+arc(x);
    if(l>=aperture||r<=-aperture)northStave(wall,m.wood,l,r,roofHeight,()=>0,j);
    else {
      northStave(wall,m.wood,l,r,bottom,()=>0,j);
      northStave(wall,m.wood,l,r,roofHeight,top,j);
    }
    const h=roofHeight((l+r)/2);
    oakPlank(wall,'rear gable vertical plank',m.wood,[(l+r)/2,h/2,farZ],[r-l,h,.15],[0,0,0],j);
  }
  // Seal the open joints behind each row of shiplap; only the round dial admits moonlight.
  const backing=new T.Shape();
  backing.moveTo(-wallX,0);backing.lineTo(wallX,0);backing.lineTo(wallX,eave);
  backing.lineTo(0,ridge+.025);backing.lineTo(-wallX,eave);backing.closePath();
  const hole=new T.Path();hole.absarc(0,2.35,aperture+.005,0,Math.PI*2,true);backing.holes.push(hole);
  wall.part('tongue backing behind front boards',new T.ShapeGeometry(backing,48),m.beam,[0,0,nearZ-.054]);
  backing.holes.length=0;
  wall.part('rear gable sheathing',new T.ShapeGeometry(backing),m.beam,[0,0,farZ+.079],[0,Math.PI,0]);
  for(const sign of [-1,1]){
    wall.box('continuous side wall sheathing',m.beam,[sign*(wallX+.084),eave/2,(nearZ+farZ)/2],[.019,eave,farZ-nearZ]);
    for(let j=0;j<32;j++){
      const z=nearZ+(j+.5)*(farZ-nearZ)/32;
      oakPlank(wall,'side wall boarded with vertical walnut',m.wood,[sign*wallX,eave*.5,z],[.14,eave,(farZ-nearZ)/32-.004],[0,0,0],j+(sign+1));
    }
    for(let row=0;row<14;row++){
      const x=sign*(row+.5)*wallX/14,y=roofHeight(x);
      oakPlank(wall,'tongue and groove ceiling board',m.wood,[x,y+.03,(nearZ+farZ)/2],[wallX/14*1.077,.115,farZ-nearZ+.20],[0,0,-sign*.354],row+2);
    }
    oakPlank(truss,'side wall crown beam',m.beam,[sign*(wallX-.082),eave-.125,(nearZ+farZ)/2],[.20,.23,farZ-nearZ],[0,0,0],4);
    oakPlank(truss,'skirting rail',m.beam,[sign*(wallX-.067),.104,(nearZ+farZ)/2],[.21,.207,farZ-nearZ],[0,0,0],5);
    for(const z of [nearZ+.14,-.96,1.77,farZ-.14]){
      oakPlank(truss,'mortised oak post',m.beam,[sign*(wallX-.13),eave*.5,z],[.22,eave,.24],[0,0,0],3);
      brace(truss,m.beam,[sign*(wallX-.13),eave-.14,z],[0,ridge-.13,z],.23,.23,4);
      brace(truss,m.beam,[sign*(wallX-.14),eave-.79,z],[sign*(wallX-.77),roofHeight(wallX-.77)-.12,z],.175,.19,0);
      for(const y of [.285,eave-.49,eave-.21]){
        truss.drum('blackened truss peg',m.iron,[sign*(wallX-.253),y,z],.029,.029,.022,[0,0,Math.PI/2],8);
      }
    }
    for(const z of [nearZ+.158,farZ-.152]){
      brace(truss,m.beam,[sign*3.57,2.04,z],[sign*1.46,4.48,z],.204,.201,2);
      oakPlank(truss,'gable sill',m.beam,[0,.13,z],[7.63,.235,.23],[0,0,0],4);
    }
  }
  oakPlank(truss,'ridge purlin',m.beam,[0,ridge-.194,(nearZ+farZ)/2],[.27,.23,farZ-nearZ],[0,0,0],2);
  // The notched sills and riveted oak jambs carry the clock bearings back into the timber frame.
  for(const sign of [-1,1]){
    const x=sign*2.07;
    for(const [centerY,h] of [[.29,.50],[3.67,1.02]]){
      oakPlank(truss,'clock casing jamb',m.beam,[x,centerY,nearZ+.111],[.143,h,.156],[0,0,0],sign+4);
      for(const end of [-1,1])truss.drum('forged square jamb peg',m.brass,[x,centerY+h*.34*end,nearZ+.194],.020,.020,.014,[Math.PI/2,0,0],6);
    }
    for(const y of [.40,2.63,3.12]){
      truss.box('cast iron anchor strap',m.iron,[sign*3.63,y,nearZ+.126],[.26,.056,.061]);
      for(const dx of [-.079,.079])truss.drum('strap pin',m.brass,[sign*3.63+dx,y,nearZ+.166],.012,.014,.019,[Math.PI/2,0,0],6);
    }
    for(const z of [nearZ+.16,farZ-.15]){
      oakPlank(truss,'gable knee wall baseboard',m.wood,[sign*2.80,.52,z],[1.88,.077,.101],[0,0,0],4);
      for(let i=0;i<5;i++)oakPlank(truss,'wainscot raised fillet',m.beam,[sign*(2.07+i*.34),.33,z],[.031,.34,.089],[0,0,0],i);
    }
  }
  const rng=seededRandom(1392),width=.303;
  for(let col=0;col<26;col++){
    const x= -wallX+.5*width+col*width;
    let z=nearZ-.091;
    while(z<farZ+.056){
      const len=Math.min(farZ+.063-z,1.26+rng()*2.03);
      if(len<=.006)break;
      oakPlank(deck,'individually nailed broad floorboards',m.floor,[x,-.041,z+len/2],[width-.004,.081,Math.max(.003,len-.004)],[0,0,0],col*3+Math.floor(z+8));
      if(len>.22)for(const sign of [-1,1]){
        deck.part('paired flush square cut nails',new T.CircleGeometry(.0065,5),m.iron,[x+sign*width*.31,.0004,z+.048],[-Math.PI/2,0,0]);
      }
      z+=len;
    }
  }
  // A dark substrate closes the fine expansion joints between individually cut boards.
  wall.box('dark underfloor',m.beam,[0,-.107,(nearZ+farZ)/2],[7.95,.05,8.44]);
  return {walls:wall.build('boarded cabin and notched circular opening'),truss:truss.build('exposed timber roof frame'),deck:deck.build('antique walnut plank floor')};
}

function rug(m:RoomPalette){
  const w=new Workshop(),rx=2.4,rz=1.58,cz=.14;
  const top=new T.CircleGeometry(1,100);top.rotateX(-Math.PI/2);top.scale(rx,1,rz);
  w.part('braided elliptical workroom rug',top,m.rug,[0,.021,cz]);
  const rim=new T.TorusGeometry(1,.0068,5,100);rim.rotateX(-Math.PI/2);rim.scale(rx,.87,rz);
  w.part('stitched rolled binding',rim,m.wood,[0,.016,cz]);
  return w.build('coiled jute rug with russet welts');
}

function offcuts(m:RoomPalette){
  const w=new Workshop(),rng=seededRandom(1208);
  // Tails cut from the wrapped parcels keep their creases and turn up from the floor.
  for(let i=0;i<5;i++){
    const a=i*1.32+.24;
    const radius=2.11+rng()*.39,x=Math.cos(a)*radius,z=Math.sin(a)*radius*.72;
    const parts=23,verts:number[]=[],uv:number[]=[],index:number[]=[];
    const yaw=rng()*6.28,len=.21+rng()*.16;
    for(let j=0;j<=parts;j++){
      const f=j/parts,phase=f*Math.PI*3.25,xx=f*len;
      const yy=.006+(1-Math.cos(phase))*.009,zz=Math.sin(phase)*.044+Math.sin(f*Math.PI)*.014;
      for(const edge of [-1,1]){
        const side=zz+edge*.011;
        verts.push(x+xx*Math.cos(yaw)-side*Math.sin(yaw),yy+edge*.001,z+xx*Math.sin(yaw)+side*Math.cos(yaw));uv.push(f,(edge+1)/2);
      }
      if(j){const k=j*2;index.push(k-2,k,k-1,k-1,k,k+1);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();w.part('copper foil and velvet ribbon offcuts',g,i%3?m.holly:m.gilt,[0,0,0]);
  }
  for(let j=0;j<4;j++){
    const x=(j%2?-1:1)*(2.39+rng()*.46),z=(rng()-.6)*2.87;
    w.oval('pine cone core',m.beam,[x,.044,z],[.037,.044,.079],[0,0,0],8);
    for(let row=0;row<4;row++)for(let i=0;i<7;i++){
      const a=i/7*Math.PI*2+row*.36;
      w.part('pine cone scales',new T.OctahedronGeometry(1),m.wood,[x+.039*Math.cos(a),.046+.036*Math.sin(a),z-.047+.024*row],[.41*Math.sin(a),-.49*Math.cos(a),0],[.016,.014,.026]);
    }
  }
  return w.build('fallen pine cones and tails of ribbon');
}

function datePlaque(m:RoomPalette){
  const board=document.createElement('canvas');board.width=256;board.height=80;
  const c=board.getContext('2d')!;c.fillStyle='#463826';c.fillRect(0,0,256,80);
  c.textAlign='center';c.fillStyle='#ebce8d';c.font='49px Georgia, serif';c.fillText('2027',128,58);
  c.strokeStyle='#cead6f';c.strokeRect(6,6,244,68);
  const tex=new T.CanvasTexture(board);tex.colorSpace=T.SRGBColorSpace;
  const text=new T.Mesh(new T.PlaneGeometry(.45,.142),new T.MeshStandardMaterial({map:tex,roughness:.66,metalness:.25}));
  text.position.set(0,.375,-3.136);text.visible=false;
  const w=new Workshop();w.box('year maker cartouche',m.brass,[0,.372,-3.185],[.506,.172,.067],[0,0,0],.013);
  for(const sign of [-1,1])w.drum('cartouche key',m.iron,[sign*.214,.369,-3.146],.013,.013,.015,[Math.PI/2,0,0],8);
  return {text,trim:w.build('winter date cartouche')};
}

export interface RoomDrive {speed:number; cuckoo:number; push:number; gravity:boolean}
export function buildRoom(){
  const m=roomPalette(),root=new T.Group();root.name='Black Forest clockmaker loft';
  const shell=envelope(m),clock=skeletonClock(m),train=gearTrain(m),weights=clockWeights(m),bird=cuckooNiche(m),back=quarters(m),date=datePlaque(m);
  const traceMoonlight=windowLight(m.floor);traceMoonlight(0);
  const reflection=createDeckReflection(7.62,8.09);
  reflection.position.z=.772;reflection.camera.layers.set(12);reflection.userData.wireframeMode='skip';
  for(const part of [shell.walls,shell.truss])part.traverse(node=>node.layers.enable(12));
  // The few-pixel reflection resolves the dial silhouette, never its fine minute divisions and serifs.
  const proxy=new Workshop();
  proxy.part('reflected face ring',new T.RingGeometry(1.646,1.81,56),m.brass,[0,2.35,-3.13]);
  proxy.part('reflected inner ring',new T.RingGeometry(1.409,1.433,48),m.brass,[0,2.35,-3.08]);
  proxy.box('reflected minute hand',m.gilt,[.52,2.72,-3.025],[1.305,.021,.012],[0,0,.63]);
  proxy.box('reflected hour hand',m.gilt,[-.44,2.55,-3.04],[.942,.031,.014],[0,0,-.47]);
  const reflectedFace=proxy.build('polished deck reflection of the dial');
  reflectedFace.traverse(node=>node.layers.set(12));reflectedFace.userData.wireframeMode='skip';
  back.light.layers.enable(12);
  root.add(shell.walls,shell.truss,shell.deck,clock.base,train.group,weights.root,bird.root,back.furnishings,back.door,back.vinyl,
    back.light,rug(m),offcuts(m),date.trim,date.text,reflection,reflectedFace);
  contactShadows(root,[[2.22,4.31,2.25,1.08],[-2.18,4.32,1.51,.92],[.10,4.67,1.70,.56]]);
  return {root,gears:train.group,cuckoo:bird.root,weights:weights.root,door:back.door,vinyl:back.vinyl,
    reflection,windowTarget:clock.windowTarget,
    update(dt:number,elapsed:number,d:RoomDrive){clock.update(elapsed);traceMoonlight(elapsed);train.update(dt,d.speed,d.gravity);weights.update(elapsed,d.push);bird.update(elapsed,d.cuckoo);},
    setYear(value:boolean){date.text.visible=value;},dispose(){reflection.dispose();}
  };
}
