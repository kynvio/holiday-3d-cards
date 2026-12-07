import * as T from 'three';
import { pbr, seededRandom } from '../../engine/geometry';
import { surfaceMaterial } from '../../engine/procedural-textures';

type Painter = (c:CanvasRenderingContext2D, w:number, h:number)=>void;
export function texture(w:number,h:number,paint:Painter,color=true) {
  const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
  paint(canvas.getContext('2d')!,w,h);
  const tex=new T.CanvasTexture(canvas);
  if(color) tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
  return tex;
}
function dot(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string) {
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
}
function line(c:CanvasRenderingContext2D, points:number[][], color:string, width:number) {
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
}
function slab(mode:'color'|'height'|'rough') {
  const rng=seededRandom(468);
  return texture(768,512,(c,w,h)=>{
    c.fillStyle=mode==='color'?'#8e7963':mode==='height'?'#656565':'#d1d1d1';c.fillRect(0,0,w,h);
    for(let row=-1;row<9;row++){
      const width=w/5.5,offset=(row%2)*width*.49;
      // A slight irregularity keeps the masonry bond continuous across the cylinder.
      for(let k=-2;k<7;k++){
        const x=k*width+offset, y=row*64,v=Math.floor(rng()*24),j=rng()*3;
        const pts=[[x+5,y+4+j],[x+width-11,y+3],[x+width-3,y+8],[x+width-4,y+58-j],[x+width-11,y+61],[x+9,y+61],[x+3,y+56],[x+4,y+11]];
        c.beginPath();pts.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.closePath();
        c.fillStyle=mode==='color'?`rgb(${177+v},${156+v},${129+v})`:mode==='height'?'#a4a4a4':`rgb(${170+v},${170+v},${170+v})`;c.fill();
        line(c,[pts[7],pts[0],pts[1]],mode==='color'?'#d1bfa4':'#b9b9b9',1.8);
        line(c,[pts[2],pts[3],pts[4],pts[5]],mode==='color'?'#9d876f':'#727272',2);
      }
    }
    for(let i=0;i<33000;i++){
      const x=rng()*w,y=rng()*h,s=rng();c.fillStyle=s>.54?'rgba(255,249,218,.12)':'rgba(48,34,23,.13)';
      c.fillRect(x,y,1+rng()*4,1+rng()*1.7);
    }
    for(let i=0;i<160;i++){
      const x=rng()*w,y=rng()*h;line(c,[[x,y],[x+4,y-1],[x+8,y+1],[x+14,y-2]],'rgba(65,51,38,.18)',.9);
    }
  },mode==='color');
}
function compass(c:CanvasRenderingContext2D,r:number){
  for(let i=0;i<16;i++){
    c.save();c.rotate(i*Math.PI/8);
    const l=r*(i%4===0?1:i%2===0?.73:.45),b=r*(i%2===0?.117:.067);
    for(const sign of [-1,1]){
      c.beginPath();c.moveTo(0,0);c.lineTo(b*sign,-r*.16);c.lineTo(0,-l);c.closePath();
      c.fillStyle=sign===1?i%2?'#6b5141':'#3d3830':i%2?'#ba8b59':'#ae6534';c.fill();
    }
    c.restore();
  }
  dot(c,0,0,r*.080,'#443b30');dot(c,0,0,r*.050,'#b68c56');
}
function rug(){
  const rng=seededRandom(250);
  const map=texture(1024,1024,(c,w,h)=>{
    c.fillStyle='#b58f65';c.fillRect(0,0,w,h);c.translate(512,512);
    for(let i=0;i<154;i++){
      const radius=3+3.3*i;
      c.beginPath();c.strokeStyle=i%3?'rgba(121,85,52,.28)':'rgba(198,160,109,.24)';c.lineWidth=i%3?.95:1.5;c.arc(0,0,radius,0,Math.PI*2);c.stroke();
    }
    for(const [r,th] of [[503,9],[492,2],[481,5],[459,3],[424,4],[405,2],[359,4],[349,1.3],[282,3],[185,1],[88,3]]){
      c.lineWidth=th;c.strokeStyle='#574333';c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
    }
    for(let i=0;i<180;i++){
      c.save();c.rotate(i*Math.PI/90);
      line(c,[[0,-405],[0,-(i%5?412:421)]],'#715337',i%5?1.3:2.7);
      if(i%3===0)line(c,[[-4,-465],[0,-478],[4,-465],[0,-460],[-4,-465]],'#6d4d35',1.8);
      if(i%15===0)line(c,[[0,-350],[0,-189]],'#785a3e',1.3);
      c.restore();
    }
    compass(c,338);
    for(let i=-510;i<=510;i+=3){line(c,[[-512,i],[512,i+.4]],'rgba(64,41,26,.20)',.7);line(c,[[i,-512],[i+.5,512]],'rgba(242,206,152,.23)',.7);}
    for(let i=0;i<66;i++){const a=rng()*Math.PI*2,r=410*Math.sqrt(rng()),x=r*Math.cos(a),y=r*Math.sin(a),g=c.createRadialGradient(x,y,0,x,y,25+rng()*56);g.addColorStop(0,'rgba(84,54,32,.105)');g.addColorStop(1,'rgba(84,54,32,0)');c.fillStyle=g;c.fillRect(x-85,y-85,170,170);}
    for(let i=0;i<34000;i++){c.fillStyle=i%2?'rgba(234,206,159,.17)':'rgba(64,40,29,.14)';c.fillRect(rng()*1024-512,rng()*1024-512,2.2,.9);}
  });
  const m=surfaceMaterial('rug');m.map!.dispose();m.map=map;m.bumpScale=.007;
  return m;
}
function deck(){
  const rng=seededRandom(701),m=surfaceMaterial('deck');
  const map=texture(1024,1024,(c,w,h)=>{
    c.fillStyle='#493325';c.fillRect(0,0,w,h);
    for(let j=0;j<26;j++){
      const y=j*h/26,ht=h/26,x0=-((j*154)%378);
      for(let k=0;k<5;k++){
        const x=x0+k*378,v=Math.floor(rng()*30);
        c.fillStyle=`rgb(${76+v},${52+v*.76},${39+v*.65})`;c.fillRect(x+1,y+1,375,ht-2);
        c.strokeStyle='rgba(223,174,117,.45)';c.lineWidth=1;c.strokeRect(x+2,y+2,373,ht-4);
        c.save();c.beginPath();c.rect(x+2,y+2,373,ht-4);c.clip();
        for(let l=0;l<66;l++){
          const yy=y+4+rng()*(ht-8),wave=rng()*4,start=x+rng()*338,len=9+rng()*145;
          c.beginPath();c.moveTo(start,yy);c.bezierCurveTo(start+len*.43,yy-wave,start+len*.61,yy+wave*1.8,start+len,yy+.2);
          c.strokeStyle=l%3?'rgba(40,26,18,.21)':'rgba(223,174,117,.23)';c.lineWidth=.5+rng();c.stroke();
        }
        const knotX=x+52+rng()*240,knotY=y+ht*(.2+rng()*.5);
        for(let knot=0;knot<5;knot++){c.beginPath();c.ellipse(knotX,knotY,5+knot*4,.8+knot*.84,.033,0,Math.PI*2);c.strokeStyle='rgba(45,28,17,.21)';c.lineWidth=.76;c.stroke();}
        c.restore();
        for(const end of [7,369])for(const dy of [8,ht-9]){
          dot(c,x+end,y+dy,1.68,'#453225');dot(c,x+end-.35,y+dy-.55,.9,'#b28b58');
        }
      }
    }
  });
  m.map!.dispose();m.map=map;m.roughness=.72;m.bumpScale=.008;
  return m;
}
function textile(kind:number) {
  const m=surfaceMaterial('stocking'), rng=seededRandom(280+kind);
  m.map!.dispose();
  m.map=texture(256,256,(c,w,h)=>{
    c.fillStyle=['#303c32','#c6aa83','#7e2522','#e0cdb0'][kind];c.fillRect(0,0,w,h);
    if(kind===0){
      for(let x=0;x<256;x+=60)for(const [width,col] of [[22,'#602f27'],[11,'#1d2b28'],[1,'#d1a366']] as const){
        c.fillStyle=col;c.fillRect(x-width/2,0,width,h);c.fillRect(0,x-width/2,w,width);
      }
    }
    if(kind===1){c.save();c.translate(128,128);compass(c,95);c.restore();}
    if(kind===2)for(let y=16;y<256;y+=22)for(let i=0;i<21;i++){
      const x=i*13;line(c,[[x,y],[x+5,y+5],[x+10,y]],y%3?'#945047':'#c8ab83',2.5);
    }
    for(let i=0;i<2400;i++){
      c.fillStyle=i%2?'rgba(240,228,198,.22)':'rgba(47,32,23,.13)';c.fillRect(rng()*w,rng()*h,kind===3?4:1.8,1);
    }
  });
  m.bumpScale=.008;return m;
}
export function interiorPalette(){
  const brass=surfaceMaterial('brass');brass.color.set('#cbae81');brass.metalness=.69;brass.roughness=.43;brass.bumpScale=.002;
  const stone=new T.MeshStandardMaterial({color:'#d4c4b1',map:slab('color'),bumpMap:slab('height'),roughnessMap:slab('rough'),roughness:.96,bumpScale:.026,side:T.DoubleSide});
  stone.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= 0.85;');
  };
  return {stone,
    deck:deck(),rug:rug(),wood:surfaceMaterial('walnut'),iron:pbr('#2e3333',.63,.47),brass,
    trim:pbr('#80613c',.57,.25),pine:pbr('#354735'),red:pbr('#96382a',.48),lamp:new T.MeshStandardMaterial({color:'#f9c67a',emissive:'#ffb454',emissiveIntensity:.65}),
    paper:pbr('#e0cba6'),plaid:textile(0),embroidered:textile(1),knit:textile(2),fleece:textile(3),ink:pbr('#272a28',.54)};
}
export type InteriorPalette=ReturnType<typeof interiorPalette>;

/** Fair Isle stitch charts across the front of three stockings: cable, snowflake and spruce. */
export function stockingYarn(kind:number,m:InteriorPalette) {
  const yarn=m.fleece.clone();
  const charts=[
    ['.###...###.','..###.###..','...#####...','....###....','...#####...','..###.###..','.###...###.'],
    ['.....#.....','..#..#..#..','...#.#.#...','#...###...#','.##..#..##.','###########','.##..#..##.','#...###...#','...#.#.#...','..#..#..#..','.....#.....'],
    ['.....#.....','....###....','...#####...','....###....','...#####...','..#######..','....###....','..#######..','.#########.','....###....','....###....']
  ];
  const colours=[['#b59573','#f1daba'],['#632923','#efcb99'],['#d9bd96','#2e503c']][kind];
  const map=texture(240,280,(c,w,h)=>{
    c.fillStyle=colours[0];c.fillRect(0,0,w,h);
    for(let v=0;v<h;v+=5)for(let u=-3;u<w;u+=5){
      const x=u+(v%10?.7:0);
      line(c,[[x-2,v-1.2],[x,v+2.2],[x+1.7,v-1.7]],'rgba(239,212,172,.19)',.95);
    }
    const pattern=charts[kind],step=7.8;
    const sew=(x:number,y:number)=>line(c,[[x-step*.45,y-step*.35],[x,y+step*.29],[x+step*.46,y-step*.36]],colours[1],3.1);
    for(let v=0;v<pattern.length;v++)for(let u=0;u<pattern[v].length;u++){
      if(pattern[v][u]==='#')sew(165+(u-5)*step,81+v*step);
    }
    for(const y of [61,67,180,186])for(let u=0;u<w;u+=step)sew(u,y);
  });
  yarn.map=map;yarn.roughness=.95;return yarn;
}

// A little original oil sketch, the hull, sails, rigging and whitecaps stay legible from the daybed.
export function marinePainting(){
  return new T.MeshStandardMaterial({map:texture(512,384,(c,w,h)=>{
    const rng=seededRandom(807), sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#667778');sky.addColorStop(.61,'#cfbb92');sky.addColorStop(.62,'#627773');sky.addColorStop(1,'#283e40');c.fillStyle=sky;c.fillRect(0,0,w,h);
    for(let i=0;i<1100;i++){
      const x=rng()*w,y=rng()*h;line(c,[[x,y],[x+5+rng()*30,y+rng()*3]],y>234?'rgba(218,216,183,.28)':'rgba(244,220,170,.16)',2+rng()*3);
    }
    c.fillStyle='#41362a';c.beginPath();c.moveTo(119,271);c.quadraticCurveTo(236,290,376,247);c.lineTo(337,277);c.quadraticCurveTo(221,308,145,286);c.fill();
    for(const [x,y,len] of [[212,73,168],[265,45,180],[306,101,116]]){
      line(c,[[x+13,275],[x,y]],'#4c4130',4);
      for(let j=0;j<3;j++){
        const v=y+20+j*len*.29,halfw=18+j*6;
        c.fillStyle=['#e2ceb0','#d2b993','#bea383'][j];c.beginPath();c.moveTo(x-halfw,v);c.lineTo(x+halfw,v-9);c.quadraticCurveTo(x+halfw+12,v+16,x+halfw+4,v+len*.23);c.quadraticCurveTo(x,v+len*.24,x-halfw-5,v+len*.18);c.fill();
        line(c,[[x-halfw,v],[x+halfw,v-9]],'#64513b',2);
      }
      line(c,[[144,275],[x,y+4],[346,266]],'#71614d',1.4);
    }
  }),roughness:.86});
}
export function starChart(){
  return new T.MeshStandardMaterial({map:texture(640,384,(c,w,h)=>{
    const rng=seededRandom(531);c.fillStyle='#d8bd8b';c.fillRect(0,0,w,h);
    c.strokeStyle='#967847';for(let i=0;i<3;i++)c.strokeRect(9+i*3,9+i*3,w-18-i*6,h-18-i*6);
    c.save();c.translate(w*.39,h*.5);
    for(const r of [53,91,124,145,150]){c.strokeStyle='#8c7856';c.lineWidth=1;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();}
    for(let i=0;i<24;i++){c.rotate(Math.PI/12);line(c,[[0,-143],[0,-(i%2?94:53)]],'#aa926b',1);}
    c.restore();
    for(let i=0;i<15;i++){
      let x=34+rng()*490,y=56+rng()*233;
      for(let j=0;j<4;j++){
        const nx=x+rng()*42-12,ny=y+rng()*34-17;line(c,[[x,y],[nx,ny]],'#836c45',1.15);dot(c,x,y,2.1,'#574a37');x=nx;y=ny;
      }
    }
    c.save();c.translate(510,120);compass(c,52);c.restore();
  }),roughness:.89});
}
