import * as T from 'three';
import { Workshop, pbr, seededRandom } from '../../engine/geometry';
import { enamel } from './atelier';
import { printedStock, serif } from './letterpress';

function wrapping(paper:boolean){
  return printedStock(256,256,g=>{
    const random=seededRandom(paper?328:247),image=g.createImageData(256,256);
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const i=(y*256+x)*4;
      const grain=(random()-.5)*(paper?15:25);
      const worn=8*Math.sin(x*.079+Math.sin(y*.051)) + 5*Math.sin((y+.32*x)*.13);
      const weave=paper?0:4*Math.sin(y*Math.PI*.5)+5*Math.cos(x*Math.PI*.66);
      const v=paper?211:194;
      image.data.set([v+grain+worn+weave,v+grain+worn+weave,v+grain+worn+weave,255],i);
    }
    g.putImageData(image,0,0);
    if(paper){
      for(let i=0;i<35;i++){const x=random()*256,y=random()*256;g.strokeStyle=i%2?'#51362416':'#fff3cf42';g.lineWidth=random()*1.1;g.beginPath();g.moveTo(x,y);g.lineTo(x+random()*42,y+random()*10);g.stroke();}
      g.save();g.translate(187,77);g.rotate(-.19);g.strokeStyle=g.fillStyle='#5e372a8f';g.lineWidth=2;g.strokeRect(-36,-23,72,46);
      g.font='12px '+serif;g.textAlign='center';g.fillText('KYN-1225',0,-4);g.font='9px '+serif;g.fillText('12 · 2027',0,13);g.restore();
    }
  }).texture;
}

/** Dress the host's working gift anchors so reveal, manifest upgrades and contact probes still share one model. */
export function tailorParcels(cabin:T.Group){
  const host=cabin.getObjectByName('gift-workshop');
  if(!host)return false;
  const paper=wrapping(true),velvet=wrapping(false);
  const colors=['#81322b','#294b3c','#ba9362','#75332d','#345042','#bf9868'];
  const wax=pbr('#873628',.34,.12),gold=pbr('#bd985c',.43,.55);
  const boxes:T.Object3D[]=[];
  host.traverse(obj=>{if(obj.name==='wrapped gift')boxes.push(obj);});
  for(const [i,box] of boxes.entries()){
    const skin=(box.children[0] as T.Mesh).material as T.MeshStandardMaterial;
    skin.color.set(colors[i]);skin.map=i%3===2?paper:velvet;skin.roughness=i%3===2?.91:.83;
    skin.bumpScale=.002;skin.needsUpdate=true;
    if(i%3!==2)continue;
    const width=[.48,.54,.46,.51,.44,.50][i],height=[.35,.30,.42,.28,.40,.36][i];
    const waxKit=new Workshop();
    waxKit.oval('postal wax impression',wax,[width*.19,height*.64,width*.43+.024],[.026,.025,.006],[0,0,.19],9);
    waxKit.ring('impressed seal',gold,[width*.19,height*.64,width*.43+.03],.013,.0018,[0,0,0],10);
    box.add(enamel(waxKit,'postal wax seal'));
  }
  wax.dispose();gold.dispose();return true;
}
