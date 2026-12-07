import * as T from 'three';
import {lathe, seededRandom, Workshop} from '../../engine/geometry';
import {texture, type InteriorPalette} from './interior-surfaces';

const turn = Math.PI * 2;

function circle(c:CanvasRenderingContext2D, x:number, y:number, r:number) {
  c.beginPath();
  c.arc(x, y, r, 0, turn);
}

// Each face follows the flat masonry bay between two of the eighteen upright ribs.
function hang(w:Workshop, name:string, bay:number, height:number, offset=0) {
  const angle = -Math.PI / 3.1 + (bay + .5) * turn / 18;
  const radius = 4.2 * Math.cos(Math.PI / 18) - .005;
  const group = w.build(name);
  group.position.set(radius*Math.sin(angle) + offset*Math.cos(angle), height,
    -radius*Math.cos(angle) + offset*Math.sin(angle));
  group.rotation.y = -angle;
  return group;
}

function printedFace(map:T.Texture) {
  return new T.MeshStandardMaterial({map, roughness:.85, emissive:'#fff0d5', emissiveMap:map, emissiveIntensity:.085});
}

function polarChart(m:InteriorPalette) {
  const map = texture(640, 376, (c, w, h) => {
    const rng = seededRandom(1897);
    const paper = c.createLinearGradient(0, 0, w, h);
    paper.addColorStop(0, '#c8b48e');
    paper.addColorStop(.48, '#e7d8b4');
    paper.addColorStop(1, '#c3a67d');
    c.fillStyle = paper;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#846842';
    for (const inset of [9,15,21]) c.strokeRect(inset,inset,w-2*inset,h-2*inset);

    // An engraved pair of polar hemispheres with a latitude graticule and graduated limb.
    for (const [cx, twist] of [[172,-.22],[468,.42]]) {
      c.save();
      c.translate(cx,188);
      c.rotate(twist);
      circle(c,0,0,128);
      c.fillStyle = '#30464a';
      c.fill();
      c.strokeStyle = '#775a3c';
      c.lineWidth = 2;
      for (const r of [131,137]) {circle(c,0,0,r); c.stroke();}
      for (let i=0;i<120;i++) {
        c.save();
        c.rotate(turn*i/120);
        c.strokeStyle = '#816d4d';
        c.beginPath(); c.moveTo(0,131); c.lineTo(0,i%5?134:137); c.stroke();
        if (i%10===0) {
          c.strokeStyle = '#708583'; c.lineWidth = .8;
          c.beginPath(); c.moveTo(0,0); c.lineTo(0,127); c.stroke();
        }
        c.restore();
      }
      c.strokeStyle = '#92a19a';
      c.lineWidth = .8;
      for (const r of [30,59,85,108]) {circle(c,0,0,r); c.stroke();}
      for (let i=0;i<140;i++) {
        const angle = turn*rng(), r = 125*Math.sqrt(rng());
        circle(c, r*Math.cos(angle), r*Math.sin(angle), .65+1.1*rng());
        c.fillStyle = '#e3d9b9'; c.fill();
      }
      // Short connected asterisms are laid out on separate sectors of each plate.
      for (let j=0;j<5;j++) {
        const start = turn*(j+.2*rng())/5;
        const nodes = Array.from({length:5}, (_, k) => {
          const angle = start+.13*k+.10*rng(), r = 45+58*rng();
          return [r*Math.cos(angle),r*Math.sin(angle)];
        });
        c.strokeStyle = '#e1c594'; c.lineWidth = 1.7; c.beginPath();
        nodes.forEach(([x,y],k)=>k?c.lineTo(x,y):c.moveTo(x,y)); c.stroke();
        for (const [x,y] of nodes) {circle(c,x,y,2.2); c.fill();}
      }
      c.restore();
    }
    for (let i=0;i<5200;i++) {
      c.fillStyle = i%2?'rgba(68,49,33,.11)':'rgba(248,228,190,.13)';
      c.fillRect(rng()*w,rng()*h,1+rng()*2.5,.8);
    }
  });
  const w = new Workshop(), width = 1.00, height = width * 376/640;
  w.box('walnut chart backing',m.wood,[0,0,.021],[width+.095,height+.095,.052],[0,0,0],.012);
  w.part('engraved celestial navigation plate',new T.PlaneGeometry(width,height),printedFace(map),[0,0,.050]);
  for (const side of [-1,1]) {
    w.box('moulded walnut stile',m.wood,[side*(width+.046)/2,0,.050],[.051,height+.098,.058],[0,0,0],.013);
    w.box('moulded walnut rail',m.wood,[0,side*(height+.046)/2,.050],[width+.014,.052,.058],[0,0,0],.013);
    w.box('gilt sight edge',m.trim,[side*width/2,0,.069],[.011,height+.013,.015]);
    w.box('gilt sight edge',m.trim,[0,side*height/2,.069],[width,.011,.015]);
  }
  return hang(w,'framed polar navigation chart',10,1.81,-.06);
}

function shipClock(m:InteriorPalette) {
  const face = texture(320,320,c=>{
    c.translate(160,160);
    c.fillStyle = '#dbcba5'; c.fillRect(-160,-160,320,320);
    c.strokeStyle = '#63563e'; c.lineWidth = 2;
    for (const r of [146,137,123]) {circle(c,0,0,r); c.stroke();}
    for (let i=0;i<60;i++) {
      c.save(); c.rotate(i*turn/60);
      c.fillStyle = '#3d3930';
      c.fillRect(i%5?-1.2:-3.2,-137,i%5?2.4:6.4,i%5?8:24);
      c.restore();
    }
    circle(c,0,67,28); c.lineWidth = 1.5; c.stroke();
    for (let i=0;i<24;i++) {
      c.save(); c.translate(0,67); c.rotate(turn*i/24);
      c.fillRect(-1,-26,2,i%2?3:6); c.restore();
    }
    c.beginPath(); c.moveTo(0,67); c.lineTo(13,51); c.lineWidth=2; c.stroke();
    for (const x of [-45,45]) {
      circle(c,x,37,7); c.fillStyle = '#a27c48'; c.fill();
      circle(c,x,37,4); c.fillStyle = '#554838'; c.fill();
    }
    // Blued spade hands set at the two opposing shoulders of the dial.
    for (const [angle,length] of [[-.94,82],[.96,111]]) {
      c.save(); c.rotate(angle); c.fillStyle = '#29382f'; c.beginPath();
      c.moveTo(0,19); c.lineTo(-4,-45); c.lineTo(-7,-length+17); c.lineTo(0,-length);
      c.lineTo(7,-length+17); c.lineTo(4,-45); c.closePath(); c.fill(); c.restore();
    }
    circle(c,0,0,8); c.fillStyle='#977349'; c.fill();
    circle(c,0,0,3); c.fillStyle='#39382c'; c.fill();
  });
  const w = new Workshop();
  w.part('stepped brass bulkhead clock case',lathe([[.235,0],[.241,.008],[.241,.024],[.212,.032],
    [.202,.083],[.216,.092],[.218,.109],[.203,.119],[.191,.112]],48),
    m.brass,[0,0,0],[Math.PI/2,0,0]);
  w.part('ivory marine dial',new T.CircleGeometry(.193,48),printedFace(face),[0,0,.111]);
  for (let i=0;i<4;i++) {
    const a = turn*(i+.5)/4;
    w.drum('flange screw',m.iron,[.228*Math.cos(a),.228*Math.sin(a),.025],.008,.009,.005,[Math.PI/2,0,0],8);
  }
  return hang(w,'brushed brass ship clock',13,2.49,-.09);
}

function lintelPlate(m:InteriorPalette) {
  const w = new Workshop();
  const polished = m.brass.clone();
  polished.roughness = .35;
  polished.emissive.set('#c9a36a');
  polished.emissiveIntensity = .14;
  w.box('cast brass lintel plate',polished,[0,0,.018],[.45,.13,.038],[0,0,0],.018);
  w.box('patinated recessed field',m.trim,[0,0,.037],[.405,.095,.009],[0,0,0],.012);
  for (const side of [-1,1]) {
    w.drum('rivet head',polished,[side*.19,0,.046],.008,.010,.008,[Math.PI/2,0,0],8);
    w.box('engraved parallel rule',polished,[side*.112,.014,.044],[.086,.007,.004]);
    w.box('engraved parallel rule',polished,[side*.103,-.013,.044],[.068,.007,.004]);
  }
  const outline = new T.Shape();
  outline.moveTo(0,.042); outline.lineTo(.028,.017); outline.lineTo(.018,.013);
  outline.lineTo(.023,-.028); outline.lineTo(.034,-.035); outline.lineTo(-.034,-.035);
  outline.lineTo(-.023,-.028); outline.lineTo(-.018,.013); outline.lineTo(-.028,.017); outline.closePath();
  w.part('lighthouse relief',new T.ShapeGeometry(outline),polished,[0,0,.046]);
  return hang(w,'keeper’s lintel plate',11,2.40,-.19);
}

export function hangWatchInstruments(m:InteriorPalette) {
  return [polarChart(m),shipClock(m),lintelPlate(m)];
}
