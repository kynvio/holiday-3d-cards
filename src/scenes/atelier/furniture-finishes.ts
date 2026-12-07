import * as T from 'three';
import { seededRandom } from '../../engine/geometry';
import { makePbrMaps } from '../../engine/procedural-textures';

export function canvas(width:number,height:number) {
  const c=document.createElement('canvas');c.width=width;c.height=height;
  return c.getContext('2d')!;
}
export function canvasMap(c:CanvasRenderingContext2D) {
  const tex=new T.CanvasTexture(c.canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
function frenchPolish() {
  const c=canvas(512,256), rand=seededRandom(8193);
  const grad=c.createLinearGradient(0,0,0,256);
  for(const [y,tint] of [[0,'#583424'],[.32,'#8a5737'],[.62,'#67402a'],[1,'#563622']] as const)grad.addColorStop(y,tint);
  c.fillStyle=grad;c.fillRect(0,0,512,256);
  for(let i=0;i<1450;i++){
    const y=rand()*277-10, x=rand()*657-145, len=25+rand()*420;
    c.strokeStyle=i%5?'rgba(43,20,10,'+(.035+rand()*.17)+')':'rgba(232,168,95,'+(.06+rand()*.21)+')';
    c.lineWidth=.4+rand()*1.5;
    c.beginPath();c.moveTo(x,y);
    for(let k=1;k<20;k++){
      const u=k/19,px=x+len*u;
      c.lineTo(px,y+3*Math.sin(px*.013+y*.030)+1.3*Math.sin(px*.038-y*.052)+.2*(rand()-.5));
    }
    c.stroke();
  }
  for(let i=0;i<7800;i++){c.fillStyle=i%3?'rgba(49,28,17,.18)':'rgba(225,187,111,.14)';c.fillRect(rand()*512,rand()*256,rand()*2.4+.3,rand()+.3);}
  const original=makePbrMaps('walnut');original.map.dispose();
  return new T.MeshStandardMaterial({...original,map:canvasMap(c),roughness:.62,bumpScale:.002});
}

function diagram() {
  // Pen-and-wash construction study, calibrated sections and a cutaway rocking horse.
  const g=canvas(768,512),r=seededRandom(700);
  const wash=g.createRadialGradient(336,208,32,372,242,484);wash.addColorStop(0,'#d2a775');wash.addColorStop(.68,'#b48b5d');wash.addColorStop(1,'#855d40');
  g.fillStyle=wash;g.fillRect(0,0,768,512);
  for(let i=0;i<34500;i++){
    g.fillStyle=i%3?'rgba(89,58,32,.042)':'rgba(255,247,213,.12)';
    g.fillRect(r()*768,r()*512,1+r()*4,.6+r()*1.7);
  }
  g.strokeStyle='#825e3c';g.lineWidth=1.8;g.strokeRect(16,15,736,482);g.lineWidth=.6;g.strokeRect(20,19,728,474);
  function stroke(d:string,width=2.3,ink='#70513a'){g.strokeStyle=ink;g.lineWidth=width;g.stroke(new Path2D(d));}
  function line(x:number,y:number,xx:number,yy:number){g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();}
  function circle(x:number,y:number,radius:number){g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.stroke();}
  function wheel(x:number,y:number,rad:number,n:number){
    g.save();g.translate(x,y);g.strokeStyle='#876341';g.lineWidth=1.3;
    circle(0,0,rad*.83);circle(0,0,rad*.75);circle(0,0,rad*.20);circle(0,0,rad*.13);
    g.beginPath();
    for(let j=0;j<n*4;j++){const a=Math.PI*2*j/(n*4),u=rad*([1,1,.89,.89][j%4]);if(j)g.lineTo(u*Math.cos(a),u*Math.sin(a));else g.moveTo(u,0);}
    g.closePath();g.stroke();
    for(let j=0;j<6;j++){g.save();g.rotate(j*Math.PI/3);stroke('M -5 -12 Q -4 -32 -8 -40 M 5 -12 Q 5 -31 9 -39',1.5);g.restore();}
    g.setLineDash([9,3,2,3]);line(-rad-15,0,rad+15,0);line(0,-rad-14,0,rad+14);g.restore();
  }
  g.save();g.translate(10,30);g.scale(1.07,1.04);
  const outline='M 76 226 Q 70 198 51 213 Q 46 193 67 183 Q 86 174 108 181 C 138 158 156 176 184 173 Q 207 169 224 140 L 239 111 Q 251 79 282 70 L 281 45 Q 295 50 298 67 L 311 49 L 312 75 Q 331 79 330 95 L 359 120 Q 358 133 348 137 L 319 133 Q 314 144 304 138 L 287 130 Q 283 152 298 178 Q 311 191 309 211 L 281 240 L 300 263 L 314 278 L 295 284 L 271 264 L 251 238 Q 246 226 259 211 L 267 200 Q 240 216 223 216 L 216 257 L 238 288 L 224 298 L 197 269 L 196 230 Q 163 229 146 214 L 137 245 L 111 260 L 98 294 L 84 293 L 92 250 L 112 231 L 105 208 Q 92 216 88 242 Q 84 255 67 256 Q 79 247 76 226 Z';
  g.fillStyle='rgba(133,91,48,.17)';g.fill(new Path2D(outline));stroke(outline,2.7);
  stroke('M 118 189 Q 156 177 174 187 Q 185 199 207 194 Q 229 196 246 180 M 138 182 Q 142 205 164 207 Q 194 212 209 198 M 128 179 Q 153 168 178 177 M 283 74 Q 252 94 244 123 Q 234 147 223 155 M 304 93 Q 314 87 322 98 M 286 129 Q 298 128 306 114 M 329 108 L 315 128 M 315 129 L 339 140 M 351 127 L 356 125',2);
  for(let j=0;j<16;j++){const t=j/15;stroke('M '+(282-52*t)+' '+(78+72*t)+' q -14 4 -17 17',1);}
  for(const [x,y,rr] of [[312,97,3],[112,195,4],[251,198,6],[139,290,4],[265,290,4]])circle(x,y,rr);
  stroke('M 59 297 C 111 331 264 340 337 292 Q 339 303 326 314 C 246 357 123 350 67 315 Z M 95 302 Q 95 309 105 313 M 220 296 L 229 326 M 295 285 L 303 312',2.4);
  g.restore();
  wheel(536,158,60,24);wheel(640,182,48,18);wheel(569,254,39,16);wheel(628,379,61,24);wheel(486,367,34,16);
  g.strokeStyle='#916e4a';g.lineWidth=.9;
  for(const yy of [98,213,329,400]){g.setLineDash([12,3,2,3]);line(30,yy,416,yy);}
  g.setLineDash([]);for(const [x,y] of [[49,409],[450,63],[472,450]]){line(x,y,x+257,y);line(x,y-5,x,y+6);line(x+257,y-5,x+257,y+6);}
  for(let i=0;i<6;i++){const x=38+i*60;g.fillStyle='#75543d';g.font='italic 12px Georgia';g.fillText(['1:4','Ø 18','IV','2:1','12.0','VI'][i],x,449);line(x,455,x+34,455);}
  for(const [x,y] of [[33,32],[736,32],[33,479],[737,479]])circle(x,y,4);
  return new T.MeshStandardMaterial({map:canvasMap(g),color:new T.Color().setScalar(.543),roughness:.92,emissive:0xbe8952,emissiveIntensity:.027});
}
export function finishes(){
  const walnut=frenchPolish(),dark=walnut.clone();dark.color.set('#a27854');
  const brass=new T.MeshStandardMaterial({color:'#ba8648',metalness:.54,roughness:.31,emissive:'#965529',emissiveIntensity:.075});
  const metalGrain=canvas(256,128), random=seededRandom(172);
  const burnish=metalGrain.createLinearGradient(0,0,0,128);
  burnish.addColorStop(0,'#e4d9c3');burnish.addColorStop(.32,'#c6b69b');burnish.addColorStop(.55,'#faedd3');burnish.addColorStop(.83,'#c8bba1');burnish.addColorStop(1,'#e0d5bd');
  metalGrain.fillStyle=burnish;metalGrain.fillRect(0,0,256,128);
  for(let i=0;i<1900;i++){metalGrain.fillStyle=i%3?'rgba(48,35,24,.06)':'rgba(255,249,228,.14)';metalGrain.fillRect(random()*256,random()*128,2+random()*31,.4+random()*.8);}
  brass.map=canvasMap(metalGrain);
  const bright=brass.clone();bright.color.set('#efca80');bright.roughness=.22;
  const patina=new T.MeshStandardMaterial({color:'#484338',metalness:.6,roughness:.42});
  const cream=new T.MeshStandardMaterial({color:'#ede1bd',roughness:.76});
  const rust=new T.MeshStandardMaterial({color:'#8a331e',roughness:.46,metalness:.10});
  const forest=new T.MeshStandardMaterial({color:'#324639',roughness:.64});
  const window=new T.MeshStandardMaterial({color:'#c67b3e',emissive:'#ff9b32',emissiveIntensity:.72});
  const sugar=new T.MeshStandardMaterial({color:'#f3e4c4',roughness:.56,emissive:'#e3ae70',emissiveIntensity:.09});
  const glass=new T.MeshStandardMaterial({color:'#a7c0ac',roughness:.14,metalness:.32,transparent:true,opacity:.29,depthWrite:false});
  return {walnut,dark,brass,bright,patina,cream,rust,forest,window,sugar,glass,diagram:diagram()};
}
export type Finishes=ReturnType<typeof finishes>;
