import * as T from 'three';
import { filmProjection } from './exhibit-effects/film';
import { kettleSteam } from './exhibit-effects/kettle-steam';
import { t } from '../config/i18n';
import { Workshop, lathe, type XYZ } from '../engine/geometry';
import { lacquer, stringLights } from '../engine/miniature-kit';
import type { Sound } from '../engine/audio-synth';
import type { SceneDefinition, InteractableHit, CameraShot, SceneId } from '../engine/types';
import { finishes, desk, door, lamp, tree, assemble, glassPane, slots, point, directorCues } from './studio';
import { cuckoo, kettle, screen, projector, cog, type ExhibitId } from './exhibit-props';

const overview:CameraShot={position:[.22,1.60,2.57],target:[0,1.10,-1.52]};
const gifts:CameraShot={position:[.18,1.26,1.65],target:[0,.23,-.92]};
const card:CameraShot={position:[1.79,1.53,.15],target:[2.23,.80,-1.01]};
const hero:CameraShot={position:[8.9,5.4,-10.2],target:[0,1.18,0]};
const stops:Record<ExhibitId,SceneId>={atelier:'teahouse',teahouse:'rooftop',rooftop:'snowglobe'};

export function exhibitScene(id:ExhibitId,createMiniature:SceneDefinition['createMiniature']):SceneDefinition{
  return {
    id,eyeHeight:1.66,crouchHeight:.78,spawn:overview,presets:{overview,gifts,card,exterior:hero},directorCues,
    collisionBounds:{x:[-2.87,2.87],z:[-2.9,2.92]},
    collisionBoxes:[[-2.95,-1.61,-2.6,-1.56],[1.36,2.96,-1.59,-.50],[-2.86,-1.86,1.48,2.78]],
    giftSlots:slots(id,[[-.87,-.40],[.05,-1.50],[.95,-.30],[-1.17,-1.48],[.12,-.24],[1.05,-1.45]]),
    createMiniature,
    async build(ctx){
      const m=finishes(id),enamel=lacquer('#bc985c',id==='rooftop'?'#4a616c':id==='teahouse'?'#486b56':'#843f33','#dab988');
      const cabin=new T.Group(), outside=new T.Group(),room=new Workshop(),land=new Workshop();
      const tea=id==='teahouse',roof=id==='rooftop';
      const frame=roof?m.iron:m.wood,paint=tea?m.pine:roof?m.blue:m.berry;
      ctx.world.environmentIntensity=.14;ctx.lights.hemi.intensity=.44;ctx.lights.hemi.groundColor.set('#69503b');
      ctx.lights.sun.color.set('#b3d5df');ctx.lights.sun.intensity=1.48;ctx.lights.sun.position.set(-4,8,-5);
      room.box('bevelled timber deck',m.floor,[0,-.096,0],[6.48,.191,6.53],[0,0,0],.045);
      room.box('woven centre runner',m.rug,[0,.006,-.93],[3.28,.012,2.22],[0,0,0],.014);
      for(const sign of [-1,1]){
        const back=sign===1;
        room.box('window seat back',paint,[0,.40,sign*3.22],[6.55,.80,.15],[0,0,0],.026);
        room.box('parapet cap',m.brass,[0,.824,sign*3.20],[6.53,.045,.19]);
        room.box('side base board',paint,[sign*3.17,.40,0],[.17,.80,6.42]);
        room.box('side sash sill',m.wood,[sign*3.16,.825,0],[.23,.06,6.42]);
        room.box('side fascia',frame,[sign*3.13,2.96,0],[.19,.27,6.56]);
        room.box('gable header',frame,[0,3.00,sign*3.16],[6.52,.24,.21]);
        for(const z of [-3.11,-1.53,0,1.53,3.11]){
          room.box('side mullion',frame,[sign*3.16,1.85,z],[.15,2.16,.11],[0,0,0],.014);
          room.box('post capital',m.brass,[sign*3.16,2.80,z],[.19,.078,.17]);
        }
        for(const x of [-2.13,-1.52,1.52,2.13])room.box('sash bar',frame,[x,1.82,sign*3.20],[.070,1.96,.09]);
        if(back)room.box('entrance panel',m.brick,[0,1.73,3.23],[2.16,2.20,.15]);
      }
      // Overhead snow roof, underside ribs, cornice and an exterior sill on all four sides.
      for(let i=0;i<9;i++){
        const z=-3.08+i*.77;room.box('ceiling rafter',frame,[0,3.01,z],[6.55,.12,.089]);
      }
      room.box('ceiling lining',roof?m.blue:m.floor,[0,3.17,0],[6.62,.14,6.70]);
      land.box('snow covered roof',m.snow,[0,3.295,0],[6.78,.12,6.86],[0,0,0],.05);
      land.box('rock foundation',m.brick,[0,-.46,0],[6.94,.74,7.06],[0,0,0],.12);
      const base=roof?-5.39:-.83;
      if(roof){
        land.box('building under the cinema',m.brick,[0,-3.0,0],[6.79,4.83,6.98]);
        for(let floor=0;floor<3;floor++)for(let x=-2;x<=2;x++){
          land.box('lit apartment window',m.lamp,[x*1.18,-4.52+floor*1.47,-3.51],[.53,.68,.030]);
          land.box('window crossbar',m.iron,[x*1.18,-4.52+floor*1.47,-3.54],[.54,.04,.03]);
        }
      }
      land.drum('snow terrace',m.snow,[0,base-.23,0],10.25,10.37,.46,[0,0,0],56);
      for(let i=0;i<22;i++){
        const a=i*2.39996,r=6.25+(i%4)*1.1,x=r*Math.sin(a),z=r*Math.cos(a);
        if(roof){
          const h=1.5+(i%7)*.77;
          land.box('neighbouring rooftops',i%2?m.blue:m.iron,[x,base+h/2,z],[.9,h,.83]);
          land.box('snow coping',m.snow,[x,base+h+.046,z],[.98,.09,.90]);
          for(let j=0;j<3;j++)land.box('distant window',m.lamp,[x-.21+j*.20,base+h-.32,z+.42],[.073,.15,.02]);
        }else tree(land,m,x,base,z,1.5+(i%5)*.56,false,true);
      }
      door(room,m,3.08);
      desk(room,m,[2.23,0,-1.0]);lamp(room,m,[2.44,.79,-1.24],.64);
      desk(room,m,[-2.28,0,-2.1]);
      for(const x of [-2.25,2.25]){
        const pts:XYZ[]=[];
        for(let i=0;i<=12;i++)pts.push([x,2.91-.36*Math.sin(i*Math.PI/12),-3.02+i*.50]);
        stringLights(room,pts,m.brass,m.lamp,.033);
      }
      tree(room,m,-2.37,0,2.30,1.95,true);
      cabin.add(room.build(id+' room'));outside.add(land.build(id+' winter exterior'));
      const windowTarget=glassPane(new T.PlaneGeometry(2.96,1.94));windowTarget.position.set(0,1.81,-3.20);cabin.add(windowTarget);
      for(const sign of [-1,1]){
        const side=glassPane(new T.PlaneGeometry(6.23,1.94));
        side.position.set(sign*3.165,1.81,0);side.rotation.y=Math.PI/2;cabin.add(side);
      }
      const benchLight=point(cabin,'#ffc387',15,[-1.86,1.81,-1.12],5.1);
      point(cabin,'#f7cb8e',3.6,[2.44,1.45,-1.24],3.7);
      point(cabin,'#b0d3dc',5,[0,2.55,1.95],5.6);
      let clockRuns=true,clockTime=0,boiling=true,projecting=true;
      let steam:Awaited<ReturnType<typeof kettleSteam>>|undefined,film:ReturnType<typeof filmProjection>|undefined;
      let pendulumBob:T.Group|undefined,cuckooWheel:T.Group|undefined;
      const hits:InteractableHit[]=[],motions:{object:T.Group;movement:'turn'|'tilt'|'slide';rest:number;phase:number}[]=[];
      const handle=(name:string,s:Workshop,pos:XYZ,scale:number,sound:Sound,movement:'turn'|'tilt'|'slide',stamp=false,toggle?:()=>void)=>{
        const object=s.build(name);object.position.set(...pos);object.scale.setScalar(scale);cabin.add(object);
        const motion={object,movement,rest:pos[0],phase:0};motions.push(motion);
        hits.push({id:name,labelKey:'hit.'+name,object,onInteract(p){
          motion.phase=1;toggle?.();ctx.audio.play(sound);ctx.sparkFX.flash(p,0xffcf8d,1.9);
          if(stamp)ctx.unlockStamp();
        }});
        return object;
      };
      if(id==='atelier'){
        const wind=()=>{clockRuns=!clockRuns;};
        const kit=new Workshop();cuckoo(kit,enamel);handle('cuckoo',kit,[-2.24,.79,-2.13],1.43,'bell','tilt',true,wind);
        const wheel=new Workshop();cog(wheel,enamel,0,0,0,.285);cuckooWheel=handle('gears',wheel,[-1.79,1.03,-1.83],.80,'tick','turn',true,wind);
        const pendulum=new Workshop();pendulum.rod('pendulum rod',m.brass,[0,0,0],[0,-.49,0],.012);
        pendulum.drum('pendulum bob',m.brass,[0,-.50,0],.092,.092,.034,[Math.PI/2,0,0]);pendulumBob=handle('pendulum',pendulum,[-2.25,.81,-1.64],1,'tick','tilt');
        const tray=new Workshop();tray.box('baking tray',m.iron,[0,.01,0],[.52,.026,.29],[0,0,0],.018);
        for(let i=0;i<4;i++)tray.oval('iced biscuit',m.cream,[-.175+i*.113,.039,0],[.05,.021,.08]);
        handle('workbench',tray,[-2.70,.797,-1.91],1,'drawer','slide');
      }else if(tea){
        steam=await kettleSteam(ctx);
        const shade=m.lamp.clone();let lit=true;
        const lightLantern=()=>{lit=!lit;shade.emissiveIntensity=lit?1.25:.045;benchLight.intensity=lit?15:7;};
        const addCoal=()=>{boiling=!boiling;};
        const kit=new Workshop();kettle(kit,enamel);handle('kettle',kit,[-2.16,.79,-2.06],1.65,'fire','tilt',true,addCoal);
        const coals=new Workshop();coals.part('charcoal brazier',lathe([[.13,0],[.19,.04],[.21,.17],[.19,.18]],24),m.iron,[0,0,0]);
        for(let i=0;i<3;i++)coals.rod('smouldering incense',m.bark,[0,.16,0],[-.11+i*.1,.40,.06],.011);
        handle('incense',coals,[-2.76,.78,-1.97],1,'fire','tilt');
        const shoji=new Workshop();shoji.box('washi paper',m.cream,[0,.59,0],[.78,1.14,.038]);
        for(let i=0;i<4;i++)shoji.box('cedar lattice',m.wood,[-.39+i*.26,.59,.03],[.027,1.16,.024]);
        for(let i=0;i<6;i++)shoji.box('paper screen lattice',m.wood,[0,.02+i*.23,.031],[.82,.019,.025]);
        handle('shoji',shoji,[-2.12,.84,-3.04],1,'drawer','slide');
        const scroll=new Workshop();scroll.box('painted hanging scroll',m.cream,[0,.42,0],[.39,.76,.018]);
        for(const y of [.028,.80])scroll.drum('scroll roller',m.brass,[0,y,0],.025,.025,.44,[0,0,Math.PI/2]);
        for(let i=0;i<6;i++)scroll.rod('painted plum branch',m.pine,[-.14,.19+i*.07,.02],[.10,.28+i*.056,.02],.011);
        handle('scroll',scroll,[2.51,1.37,-3.03],1,'drawer','tilt');
        const lantern=new Workshop();lantern.oval('ribbed rice-paper lantern',shade,[0,0,0],[.20,.29,.20]);
        for(const y of [-.14,0,.14])lantern.ring('lantern rib',m.brass,[0,y,0],y===0?.201:.175,.01,[Math.PI/2,0,0]);
        lantern.rod('suspension cord',m.iron,[0,.26,0],[0,.81,0],.009);
        handle('lanterns',lantern,[-1.43,2.20,-2.23],1,'bell','tilt',true,lightLantern);
      }else{
        const toggleFilm=()=>{projecting=!projecting;};
        film=filmProjection();
        const kit=new Workshop();projector(kit,enamel);handle('projector',kit,[-2.29,.79,-2.03],1.52,'rail','tilt',true,toggleFilm);
        const cinema=new Workshop();screen(cinema,enamel,false);const silverScreen=handle('screen',cinema,[.18,.001,-2.96],3.30,'tick','tilt',false,toggleFilm);silverScreen.add(film.mesh);
        const cup=new Workshop();cup.part('mulled wine goblet',lathe([[.07,0],[.073,.017],[.017,.037],[.017,.10],[.062,.12],[.079,.22]],20),m.brass,[0,0,0]);
        cup.drum('spiced wine',m.berry,[0,.22,0],.074,.074,.009);cup.rod('cinnamon stick',m.bark,[-.025,.21,0],[.05,.30,0],.009);
        handle('mulledwine',cup,[-2.83,.79,-1.89],1.48,'bell','tilt');
        const bell=new Workshop();bell.part('cast midnight bell',lathe([[.14,0],[.14,.023],[.125,.036],[.096,.11],[.077,.19],[.024,.20]],28),m.brass,[0,-.21,0]);
        bell.rod('bell hanger',m.iron,[0,.0,0],[0,.34,0],.015);bell.oval('clapper',m.iron,[0,-.217,0],[.031,.038,.031]);
        handle('belltower',bell,[-1.72,2.45,-2.85],1.55,'bell','tilt',true);
        const brazier=new Workshop();brazier.part('charcoal fire bowl',lathe([[.24,0],[.21,.10],[.32,.18],[.39,.42]],27),m.iron,[0,0,0]);
        for(let i=0;i<5;i++)brazier.oval('live ember',i%2?m.lamp:m.berry,[-.23+i*.1,.4,.05*Math.sin(i*2)],[.075,.045,.07]);
        handle('fireplace',brazier,[-2.33,0,.02],1,'fire','tilt');
      }
      const ticket=new Workshop();
      ticket.box('enamel travel pass',paint,[0,0,0],[.37,.029,.21],[0,0,0],.017);
      ticket.box('embossed ticket border',m.brass,[0,.017,0],[.29,.005,.16]);
      ticket.box('ticket face',m.cream,[0,.022,0],[.27,.005,.14]);
      ticket.rod('stamped arrow',m.iron,[-.066,.029,0],[.077,.029,0],.006);
      for(const sign of [-1,1])ticket.rod('arrow tip',m.iron,[.078,.029,0],[.032,.029,sign*.041],.006);
      const token=ticket.build('travel pass');token.position.set(1.70,.80,-1.02);token.rotation.y=-.21;cabin.add(token);
      const next=stops[id],navKey='nav.to'+next[0].toUpperCase()+next.slice(1);
      hits.push({id:'travel-pass',object:token,labelKey:navKey,onInteract(){ctx.audio.play('tick');ctx.notify(navKey,{label:t(ctx.locale,'nav.go'),onClick:()=>ctx.navigateScene(next)});}});
      const built=assemble(id,ctx,cabin,outside,windowTarget,[2.21,.800,-.98],.06,hero,
        [[.22,1.60,2.57],[0,1.64,-1],[0,1.75,-3.40],[1.25,2.90,-6.1]]);
      built.interactables.push(...hits);
      const tick=built.update;
      built.update=(dt,time,state)=>{
        tick(dt,time,state);
        if(clockRuns)clockTime+=dt;
        if(pendulumBob)pendulumBob.rotation.z=.19*Math.sin(clockTime*2.6);
        if(cuckooWheel)cuckooWheel.rotation.z=clockTime*.16;
        steam?.update(time,boiling&&!state.wireframe);film?.update(time,projecting&&!state.wireframe);
        for(const m of motions){
          if(m.phase===0)continue;
          m.phase=Math.max(0,m.phase-dt*.85);
          const wave=Math.sin((1-m.phase)*Math.PI*2)*m.phase;
          if(m.movement==='slide')m.object.position.x=m.rest+.3*Math.sin((1-m.phase)*Math.PI);
          else if(m.movement==='tilt')m.object.rotation.z=.11*wave;
          else m.object.rotation.z=2*Math.PI*(1-m.phase);
        }
      };
      // The centre cluster includes both the left workbench and the writing table.
      // Give the standing overview a wider horizontal lens on a phone, while retaining
      // the close-up, exterior, reflected and print cameras' own projection.
      const beforeRender=ctx.world.onBeforeRender;
      ctx.world.onBeforeRender=function(...args){
        beforeRender.call(this,...args);
        const camera=args[2];
        if(!(camera instanceof T.PerspectiveCamera) || !camera.layers.isEnabled(2) || camera.aspect>=.85)return;
        const p=camera.position;
        const overviewWeight=T.MathUtils.smoothstep(p.z,1.70,2.50)
          *(1-T.MathUtils.smoothstep(Math.abs(p.x),.5,1.6))
          *(1-T.MathUtils.smoothstep(Math.abs(p.y-1.60),.35,.80));
        const defaultFov=Math.min(105,T.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI/7)/camera.aspect)));
        const wideFov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI*.20)/camera.aspect));
        const fov=T.MathUtils.lerp(defaultFov,wideFov,overviewWeight);
        if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix();}
      };
      const release=built.dispose;
      built.dispose=()=>{
        ctx.world.onBeforeRender=beforeRender;release();
        // Finishes are shared between furnishings. Release also any unused optional finishes.
        for(const material of [...Object.values(m),...Object.values(enamel)])material.dispose();
      };
      return built;
    }
  };
}
