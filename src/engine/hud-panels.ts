import { buildRewardUrl } from '../config/brand.config.ts';
import { scenes, sceneIds } from '../config/scenes.config.ts';
import type { Carol, HolidayAudio, LofiPreset, LofiTrack } from './audio-synth';
import { button, choice, el, externalLink } from './hud-elements';
import { PostcardQRCapacityError, type Atmosphere, type PhotoFormat } from './postcard';
import type { CameraPresetId, HolidayAnalyticsEvent, Locale, PostcardPayload, SceneId } from './types';

export interface HudPassport {
  gifts:readonly string[];
  stamps:readonly string[];
  seals:readonly SceneId[];
  unlocked:boolean;
}
export interface HudOptions {
  sceneId:SceneId; locale:Locale; postcard:PostcardPayload; embed?:boolean; newYear?:boolean;
  onPreset:(id:CameraPresetId)=>void; onGift:()=>void; onGravity:()=>void; onFireworks:()=>void; getFireworks:()=>boolean;
  onMute:()=>boolean; onLocale:(locale:Locale)=>void; onPostcard:(card:PostcardPayload)=>void;
  onShare:(method:'link'|'polaroid')=>void; onExit:()=>void;
  audio:HolidayAudio;
  getAtmosphere():Atmosphere;
  onAtmosphere(value:Atmosphere):void;
  getPassport():HudPassport;
  getMeteor():boolean;
  onMeteor(enabled:boolean):void;
  onCapturePhoto(format:PhotoFormat,watermark:boolean):Promise<string>;
  emit(type:HolidayAnalyticsEvent['type'],payload:Record<string,unknown>):void;
}
type Translate=(key:string)=>string;

export function passportPanel(options:HudOptions,tr:Translate,visit:(id:SceneId)=>void) {
  const body=el('div','hud-passport'),book=options.getPassport();
  const metrics=el('dl','hud-tallies');
  for(const [key,count,total] of [['gifts',book.gifts.length,36],['stamps',book.stamps.length,6],['seals',book.seals.length,6]] as const){
    const item=el('div');item.append(el('dt','',tr('passport.'+key)),el('dd','',count+' / '+total));metrics.append(item);
  }
  body.append(metrics);
  for(const id of sceneIds){
    const scene=scenes[id],section=el('details','hud-passport-scene'),summary=el('summary');
    const owned=(giftId:string)=>book.gifts.includes(id+'.'+giftId);
    const total=scene.gifts.filter(gift=>owned(gift.id)).length;
    summary.append(el('strong','',tr(scene.titleKey)),el('span','',total+' / 6'));
    const list=el('ul','hud-inventory');
    for(const gift of scene.gifts){
      const found=owned(gift.id),row=el('li',found?'found':'');
      row.append(el('span','',tr(gift.nameKey)),el('small','',tr('passport.'+(found?'found':'locked'))));list.append(row);
    }
    const stamped=book.stamps.includes('stamp.'+id),stamp=el('div','hud-stamp-clue');
    stamp.append(el('strong','',tr('stamp.'+id)),el('span','',tr(stamped?'passport.found':'stamp.'+id+'.clue')));
    if(book.seals.includes(id))stamp.append(el('span','hud-sealed',tr('passport.seal')+' ✓'));
    const go=button(tr('passport.visit')+' ↗',()=>visit(id));go.className='hud-paper-link';
    section.open=id===options.sceneId;section.append(summary,list,stamp,go);body.append(section);
  }
  const rewards=el('footer','hud-passport-foot');
  if(book.unlocked){
    const effects=el('div','hud-choices');
    const meteor=choice(tr('passport.meteor'),options.getMeteor(),()=>{
      options.onMeteor(!options.getMeteor());meteor.setAttribute('aria-pressed',String(options.getMeteor()));
    });
    const fireworks=choice(tr('passport.fireworks'),options.getFireworks(),()=>{
      options.onFireworks();fireworks.setAttribute('aria-pressed',String(options.getFireworks()));
    });
    effects.append(meteor,fireworks);
    const link=externalLink(tr('passport.claim'),buildRewardUrl({stamps:book.seals.length,unlocked:book.unlocked}),()=>{
      options.emit('claim_reward',{stamps:book.seals.length,gifts:book.gifts.length,goldStamps:book.stamps.length});
    });
    rewards.append(effects,link,el('small','',tr('passport.login')));
  }else rewards.append(el('p','',tr('passport.threshold')));
  body.append(rewards);return body;
}

export function mixerPanel(options:HudOptions,tr:Translate){
  const {audio}=options,body=el('div','hud-mixer'),presets=el('div','hud-choices');
  const inputs=new Map<LofiTrack,[HTMLInputElement,HTMLOutputElement]>();
  const presetButtons=new Map<LofiPreset,HTMLButtonElement>();
  const change=(payload:Record<string,unknown>)=>options.emit('lofi_used',payload);
  const levels=audio.getLevels();
  for(const id of ['mute','focus','train','tea'] as const){
    const b=button(tr('mixer.'+id),()=>{
      audio.setPreset(id);const next=audio.getLevels();
      for(const [track,[input,out]] of inputs){input.value=String(next[track]);out.value=next[track]+'%';}
      for(const [preset,b] of presetButtons)b.setAttribute('aria-pressed',String(preset===id));
      select.value=audio.getCarol()??'mute';change({preset:id});
    });b.dataset.mixPreset=id;presetButtons.set(id,b);presets.append(b);
  }
  body.append(presets);
  for(const name of ['music','hearth','wind','rails','kettle'] as const){
    const label=el('label','hud-fader'),caption=el('span','',tr('mixer.'+name)),output=el('output');
    const input=el('input');input.type='range';input.min='0';input.max='100';input.step='1';
    input.value=String(levels[name]);input.dataset.track=name;input.setAttribute('aria-label',tr('mixer.'+name));
    output.value=input.value+'%';input.oninput=()=>{
      audio.setLevel(name,input.valueAsNumber);output.value=input.value+'%';
      if(name==='music')select.value=audio.getCarol()??'mute';
      for(const b of presetButtons.values())b.setAttribute('aria-pressed','false');
    };
    input.onchange=()=>change({track:name,percent:input.valueAsNumber});
    inputs.set(name,[input,output]);label.append(caption,output,input);body.append(label);
  }
  const tuneLabel=el('label','hud-tune',tr('mixer.tune')),select=el('select');
  for(const id of ['mute','silent','jingle','wish','auld'] as const){
    const opt=el('option','',tr('mixer.'+id));opt.value=id;opt.selected=(audio.getCarol()??'mute')===id;select.append(opt);
  }
  select.onchange=()=>{
    const selected=select.value as Carol|'mute';audio.music(selected==='mute'?null:selected);
    const [fader,readout]=inputs.get('music')!;
    fader.value=String(audio.getLevels().music);readout.value=fader.value+'%';
    for(const b of presetButtons.values())b.setAttribute('aria-pressed','false');
    change({tune:selected});
  };
  tuneLabel.append(select);body.append(tuneLabel);return body;
}

export function atmospherePanel(options:HudOptions,tr:Translate){
  const body=el('div','hud-atmosphere');
  const groups={mood:['quiet','snowfall','celebration'],lamp:['amber','champagne','glacial']} as const;
  for(const key of ['mood','lamp'] as const){
    const group=el('fieldset','hud-choice-group'),buttons=el('div','hud-choices');
    group.append(el('legend','',tr('atmosphere.'+key)));
    for(const id of groups[key]){
      const control=choice(tr('atmosphere.'+id),options.getAtmosphere()[key]===id,()=>{
        options.onAtmosphere({...options.getAtmosphere(),[key]:id});
        for(const b of buttons.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===control));
      });
      control.dataset.value=id;buttons.append(control);
    }
    group.append(buttons);body.append(group);
  }
  return body;
}

export function savePhoto(data:string,format:PhotoFormat,options:HudOptions) {
  const link=el('a');link.href=data;link.download=options.sceneId+'-'+format+'.png';link.click();
  options.emit('wallpaper_saved',{sceneId:options.sceneId,format});
  if(format==='polaroid')options.onShare('polaroid');
}
export function photoPanel(options:HudOptions,tr:Translate,openEditor:()=>void){
  const panel=el('div','hud-photo'),view=el('img','hud-photo-preview'),controls=el('div','hud-photo-controls');
  view.alt=tr('photo.preview');
  const formatGroup=el('div','hud-choices'),label=el('label','hud-photo-mark'),check=el('input');
  check.type='checkbox';label.append(check,document.createTextNode(tr('photo.watermark')));
  let format:PhotoFormat='polaroid',data='',revision=0;
  const save=button(tr('photo.save'),()=>{if(data)savePhoto(data,format,options);});
  save.className='hud-primary';save.disabled=true;
  const status=el('output','hud-photo-status');status.setAttribute('aria-live','polite');
  async function update(){
    const ticket=++revision;
    save.disabled=true;data='';status.textContent=tr('photo.working');label.hidden=format==='polaroid';
    let capture:string;
    try{capture=await options.onCapturePhoto(format,check.checked);}
    catch(error){
      if(!(error instanceof PostcardQRCapacityError))throw error;
      if(ticket!==revision||!panel.isConnected)return;
      view.removeAttribute('src');
      status.replaceChildren(document.createTextNode(tr('photo.qrLimit')+' '),button(tr('photo.openEditor'),openEditor));return;
    }
    if(ticket!==revision||!panel.isConnected)return;
    data=capture;view.src=capture;save.disabled=false;status.textContent='';
  }
  for(const item of ['polaroid','mobile','desktop'] as const){
    const choose=choice(tr('photo.'+item),item===format,()=>{
      if(format===item)return;
      format=item;for(const b of formatGroup.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===choose));void update();
    });
    choose.dataset.format=item;formatGroup.append(choose);
  }
  check.onchange=()=>void update();
  controls.append(formatGroup,label,save,status);panel.append(view,controls);
  // The modal is attached and painted before initiating a full-resolution GPU capture.
  requestAnimationFrame(()=>{if(panel.isConnected)void update();});
  return panel;
}
