import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

const CELL=320;
export const cityTiles={red:4,slate:5,gable:6,stone:7,snow:8,iron:9,gold:10,clock:11,dormer:12,lantern:13,carved:14,quay:15};
export const uvTile=(tile:number,u:number,v:number)=>[
  (tile%4+(2+(CELL-4)*u)/CELL)/4,
  1-(Math.floor(tile/4)+(2+(CELL-4)*(1-v))/CELL)/4
];

function sheet(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=CELL*4;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('Rooftop masonry canvas unavailable');
  return {canvas,ctx};
}

/** Hand-drawn, paired daylight and practical-light plates for the old town's façades. */
export function cityAtlas(){
  const color=sheet(),light=sheet(),rand=seededRandom(4627);
  light.ctx.fillStyle='#000';light.ctx.fillRect(0,0,CELL*4,CELL*4);
  const rect=(c:CanvasRenderingContext2D,ink:string,x:number,y:number,w:number,h:number)=>{
    c.fillStyle=ink;c.fillRect(x,y,w,h);
  };
  function dressedStone(c:CanvasRenderingContext2D,base:string,course:number,width:number){
    rect(c,base,0,0,CELL,CELL);
    for(let j=0;j<CELL/course;j++){
      for(let x=-(j%2)*width*.55;x<CELL;){
        const w=width*(.74+.5*rand());
        rect(c,'rgba(7,14,19,0.38)',x,j*course,w,1.5);
        rect(c,'rgba(9,15,20,0.31)',x,j*course,1.3,course);
        rect(c,'rgba(240,218,179,0.15)',x+2,j*course+2,w-3,1.25);
        rect(c,rand()>.5?'rgba(239,207,163,.07)':'rgba(7,14,24,.06)',x+2,j*course+3,w-3,course-3);
        x+=w;
      }
    }
  }
  function arch(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
    c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+r);
    c.quadraticCurveTo(x,y,x+w*.5,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h);c.closePath();
  }
  function windowPair(c:CanvasRenderingContext2D,e:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,lit:boolean){
    const r=w*.44;
    const glow=c.createRadialGradient(x+w*.5,y+h*.68,1,x+w*.5,y+h*.68,w*1.1);
    glow.addColorStop(0,'rgba(250,159,63,.32)');glow.addColorStop(1,'rgba(226,142,54,0)');
    if(lit){c.fillStyle=glow;c.fillRect(x-w*.75,y-w*.8,w*2.5,h+w*1.65);}
    arch(c,x-5,y-5,w+10,h+7,r+5);c.fillStyle='#a29986';c.fill();c.lineWidth=2;c.strokeStyle='#383431';c.stroke();
    arch(c,x-2,y-2,w+4,h+3,r+2);c.fillStyle='#353532';c.fill();
    for(const g of [c,e]){
      if(g===e&&!lit)continue;
      g.save();arch(g,x,y,w,h,r);g.clip();
      const panes=g.createLinearGradient(x,y+h,x+w,y);
      if(lit){panes.addColorStop(0,'#6b4426');panes.addColorStop(.4,'#edb462');panes.addColorStop(.72,'#cb9350');panes.addColorStop(1,'#795334');}
      else{panes.addColorStop(0,'#28303a');panes.addColorStop(1,'#465059');}
      g.fillStyle=panes;g.fillRect(x,y,w,h);
      if(lit&&g===c){
        rect(g,'rgba(248,226,181,.48)',x+1,y+2,2.5,h-3);
        rect(g,'rgba(73,40,27,.55)',x+w*.76,y,3,h);
        rect(g,'rgba(223,205,169,.34)',x+w*.08,y,w*.18,h*.61);
        rect(g,'rgba(60,40,28,.52)',x+w*.07,y+h*.78,w*.21,h*.22);
      }
      const bars=g===e?'#090909':'#3b342a';
      rect(g,bars,x+w*.47,y,Math.max(1.6,w*.065),h);rect(g,bars,x,y+h*.29,w,2.1);rect(g,bars,x,y+h*.68,w,1.5);
      g.restore();
    }
    rect(c,'#3e403d',x-7,y+h+2,w+14,5);rect(c,'#b9b6a5',x-6,y+h+1,w+12,2.3);
    // Shallow voussoirs cut across the limestone architrave.
    for(let i=1;i<7;i++){const a=Math.PI*i/7; const px=x+w*.5+Math.cos(a)*(w*.5+2),py=y+r-Math.sin(a)*(r+3);
      rect(c,'#675f52',px,py,1.5,3);}
  }
  for(let tile=0;tile<16;tile++){
    const c=color.ctx,e=light.ctx;for(const g of [c,e]){
      g.save();g.translate(tile%4*CELL,Math.floor(tile/4)*CELL);g.beginPath();g.rect(0,0,CELL,CELL);g.clip();
    }
    if(tile<4){
      const base=['#79786f','#93816e','#777f82','#8e8270'][tile];
      dressedStone(c,base,tile===2?9:13,tile===2?25:38);
      const rows=tile===0?4:3,cols=[5,4,6,7][tile],margin=13,step=(CELL-2*margin)/cols;
      for(let row=0;row<rows;row++){
        const y=12+row*(306/rows);
        rect(c,'#474847',0,y-8,CELL,4);rect(c,'#b7afa0',0,y-6,CELL,2);
        for(let j=0;j<cols;j++){
          const w=step*[.37,.40,.46,.53][tile],h=(tile===3?63:52)*(3/rows);
          windowPair(c,e,margin+(j+.5)*step-w/2,y+12,w,h,rand()>[.76,.71,.78,.5][tile]);
        }
      }
      for(let i=0;i<4;i++){
        const y=2+i*4;rect(c,i%2?'#c3bdad':'#55534a',0,y,CELL,3);
      }
      for(const x of [3,CELL-10]){rect(c,'#746d5f',x,0,7,CELL);
        for(let y=0;y<CELL;y+=19){rect(c,'#c0b39b',x-3,y,12,3);}}
    } else if(tile===4||tile===5){
      const red=tile===4;
      rect(c,red?'#675447':'#485766',0,0,CELL,CELL);
      for(let y=-12,row=0;y<CELL;y+=12,row++){
        for(let x=row%2?-8:0;x<CELL;x+=18){
          const k=Math.floor(rand()*22);
          rect(c,red?'rgb('+(89+k)+','+(61+k)+','+(48+k)+')':'rgb('+(54+k)+','+(66+k)+','+(75+k)+')',x,y,17,11);
          rect(c,'rgba(214,223,219,.25)',x+1,y+1,16,1);
          rect(c,'#353c40',x,y+10,17,1);
          // Powder gathers above tile noses before the larger drifts cover them.
          if(rand()<.58)rect(c,'rgba(148,166,171,.55)',x+1,y+9,9+rand()*6,1.35);

        }
      }
      const roofPixels=c.getImageData((tile%4)*CELL,Math.floor(tile/4)*CELL,CELL,CELL);
      // Diffuse skylight on the north slopes, baked separately from the warm window plate.
      // Tile and snow retain different albedos under the same broad winter sky.
      const skylight=e.createImageData(CELL,CELL);
      const bare=red?[76,83,87]:[113,150,199],powder=[77,117,156];
      const grains=Float32Array.from({length:64*64},()=>rand());
      const smooth=(x:number,y:number)=>{
        const X=Math.floor(x),Y=Math.floor(y);
        let u=x-X,v=y-Y;u=u*u*(3-2*u);v=v*v*(3-2*v);
        const at=(i:number,j:number)=>grains[((Y+j)&63)*64+((X+i)&63)];
        return (at(0,0)*(1-u)+at(1,0)*u)*(1-v)+(at(0,1)*(1-u)+at(1,1)*u)*v;
      };
      for(let py=0;py<CELL;py++)for(let px=0;px<CELL;px++){
        const j=(py*CELL+px)*4;
        const shape=.48*smooth(px/38,py/64)+.32*smooth(px/16,py/23)+.20*smooth(px/4.4,py/8.1);
        const exposed=(red?.48:.39)+.1*(py/CELL)-.047*Math.cos(px*.022);
        const frost=Math.max(0,Math.min(1,(shape-exposed)*15+(rand()-.5)*.7));
        const relief=rand()*13+12*smooth(px/4.8,py/10)-5*(py%12)/12;
        for(let k=0;k<3;k++){
          const before=roofPixels.data[j+k],snow=[160,178,188][k]+relief;
          roofPixels.data[j+k]=before*(1-frost)+snow*frost;
          skylight.data[j+k]=(bare[k]*(1-frost)+powder[k]*frost)*(.94+.12*shape)+(relief-6)*.22;
        }
        skylight.data[j+3]=255;
      }
      e.putImageData(skylight,(tile%4)*CELL,Math.floor(tile/4)*CELL);
      c.putImageData(roofPixels,(tile%4)*CELL,Math.floor(tile/4)*CELL);
    } else if(tile===6||tile===12){
      dressedStone(c,tile===6?'#9c9c91':'#817c6f',14,48);
      if(tile===6){
        for(const x of [-13,14,293])rect(c,'#514d43',x,0,8,CELL);
        windowPair(c,e,140,164,40,67,false);
      }else{
        windowPair(c,e,101,69,118,174,true);
      }
    } else if(tile===7||tile===14||tile===15){
      dressedStone(c,tile===14?'#ae9979':tile===7?'#8d8879':'#7c807a',tile===15?23:16,53);
      if(tile===14){
        for(let i=0;i<8;i++)rect(c,i%2?'#9b8a6e':'#6b6251',i*6+5,0,3,CELL);
        const g=c.createLinearGradient(0,0,CELL,0);g.addColorStop(0,'rgba(237,191,119,.36)');g.addColorStop(.28,'rgba(229,180,117,.03)');g.addColorStop(1,'rgba(16,22,33,.3)');
        c.fillStyle=g;c.fillRect(0,0,CELL,CELL);
      }
    } else if(tile===11){
      rect(c,'#393a36',0,0,CELL,CELL);
      for(const g of [c,e]){
        for(const [radius,ink] of [[157,'#544630'],[151,'#cba261'],[145,'#322f26'],[139,'#ffb13b']] as const){
          g.beginPath();g.arc(160,160,radius,0,Math.PI*2);g.fillStyle=ink;g.fill();
        }
        for(let p=0;p<60;p++){
          g.save();g.translate(160,160);g.rotate(p*Math.PI/30);
          rect(g,'#584126',p%5?-1.25:-2.5,-136,p%5?2.5:5,p%5?6:12);g.restore();
        }
        g.fillStyle='#473827';g.font='bold 26px Georgia, serif';g.textAlign='center';g.textBaseline='middle';
        ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].forEach((s,i)=>{
          const a=Math.PI*i/6;g.fillText(s,160+Math.sin(a)*103,160-Math.cos(a)*103);
        });
        g.translate(160,160);for(const [angle,length] of [[-.12,94],[-.49,63]]){
          g.save();g.rotate(angle);g.beginPath();g.moveTo(0,-length);g.lineTo(5.2,-length*.47);g.lineTo(2,14);g.lineTo(-2,14);g.lineTo(-5.2,-length*.47);g.closePath();g.fill();g.restore();
        }
      }
    } else {
      rect(c,tile===8?'#afbec4':tile===9?'#424b50':tile===10?'#aa8961':'#ffcd80',0,0,CELL,CELL);
      if(tile===13)rect(e,'#edaf5e',0,0,CELL,CELL);
    }
    c.restore();e.restore();
  }
  const d=color.ctx.getImageData(0,0,CELL*4,CELL*4);
  for(let i=0;i<d.data.length;i+=4){
    const noise=(rand()-.5)*10;for(let j=0;j<3;j++)d.data[i+j]+=noise;
  }
  color.ctx.putImageData(d,0,0);
  const texture=(canvas:HTMLCanvasElement)=>{
    const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  };
  return {map:texture(color.canvas),emissiveMap:texture(light.canvas)};
}
