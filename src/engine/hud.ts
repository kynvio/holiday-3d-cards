import { brand, buildWorkbenchUrl } from '../config/brand.config.ts';
import { canonicalPath, sceneIds, scenes } from '../config/scenes.config.ts';
import { i18n, t } from '../config/i18n.ts';
import { makeCardUrl, PostcardQRCapacityError, sanitizePostcard } from './postcard.ts';
import { button, choice, copyText, el, externalLink } from './hud-elements.ts';
import { atmospherePanel, mixerPanel, passportPanel, photoPanel, savePhoto, type HudOptions } from './hud-panels.ts';
import type { CameraPresetId, Locale, PostcardPayload, SceneId } from './types.ts';
import './hud.css';

type Panel='editor'|'reader'|'passport'|'mixer'|'photo'|'atmosphere';
type NoticeAction={label:string;onClick:()=>void};
const titleKeys={editor:'landing.edit',reader:'card.readHeading',passport:'passport.title',mixer:'mixer.title',photo:'photo.title',atmosphere:'atmosphere.title'};
const tones=['quiet','vintage','playful','thanks'] as const;
type Tone=typeof tones[number];

export function createHud(container:HTMLElement,options:HudOptions) {
  const id=options.sceneId;
  let locale=options.locale,card=options.postcard,muted=false,current:CameraPresetId='overview';
  let giftIndex:number|null=null,hintKey:string|null=null,stats:{triangles:number;splats:number}|null=null;
  let unread=!!(card.to||card.msg),dead=false,newYear=!!options.newYear;
  let notice:{message:string;action?:NoticeAction}|undefined;
  let noticeTimer:number|undefined;
  let panel:Panel='editor',pendingGreeting:string|undefined,selectedTone:Tone|undefined;
  let returnFocus:HTMLElement|null=null;
  const lastGreetings=new Map<Tone,number>(),abort=new AbortController();
  const tr=(key:string,values?:Record<string,string|number>)=>t(locale,key,values);
  const root=el('div','holiday-hud'),top=el('div','hud-top'),bottom=el('nav','hud-bottom hud-glass');
  const hint=el('div','hud-hint hud-glass'),plate=el('aside','hud-collectible'),wire=el('div','hud-wire');
  const inbox=el('div','hud-inbox'),tools=el('div','hud-tools'),dialog=el('dialog','hud-dialog');
  root.append(top,bottom,hint,plate,wire,inbox,tools,dialog);container.append(root);tools.hidden=true;

  function switchScene(next:SceneId,editor=false){
    const shared=new URL(makeCardUrl(next,locale,card,options.getAtmosphere()));
    const url=new URL(canonicalPath(locale,next),location.origin);url.search=shared.search;
    url.searchParams.set('play','1');if(editor)url.searchParams.set('edit','1');
    const query=new URLSearchParams(location.search);
    for(const key of ['embed','newyear','director','qa'])if(query.get(key)==='1')url.searchParams.set(key,'1');
    location.assign(url);
  }
  function setTools(open:boolean){
    tools.hidden=!open;top.querySelector('[data-menu]')?.setAttribute('aria-expanded',String(open));
  }
  function panelButton(view:Panel,symbol?:Parameters<typeof button>[2],compact=false){
    const b=button(tr(titleKeys[view]),()=>openPanel(view),symbol,compact);
    b.dataset.panel=view;b.setAttribute('aria-haspopup','dialog');return b;
  }
  function drawBar(){
    root.lang=locale==='zh'?'zh-Hans':'en';root.setAttribute('aria-label',tr('hud.controls'));
    const left=el('div','hud-brand hud-glass');
    if(!options.embed)left.append(el('strong','',brand.name),el('i',''));
    left.append(el('span','',tr(scenes[id].titleKey)));
    const right=el('div','hud-actions hud-glass');
    const passport=panelButton('passport','passport',true),count=el('span','hud-passport-count',options.getPassport().seals.length+'/6');
    passport.append(count);
    const menu=button(tr('hud.more'),()=>{drawTools();setTools(tools.hidden);},'more',true);menu.dataset.menu='';
    menu.setAttribute('aria-expanded',String(!tools.hidden));
    right.append(button(tr('hud.back'),options.onExit,'back',true),passport,panelButton('photo','camera',true),menu);
    top.replaceChildren(left,right);bottom.setAttribute('aria-label',tr('hud.navigation'));bottom.replaceChildren();
    for(const p of ['overview','gifts','card','exterior'] as const){
      const b=button(tr(p==='gifts'?'hud.gifts':id+'.'+p),()=>{setTools(false);options.onPreset(p);});
      b.dataset.preset=p;b.setAttribute('aria-pressed',String(current===p));bottom.append(b);
    }
    const gift=button(tr('hud.gift'),options.onGift,'gift',true);gift.className='hud-next';bottom.append(gift);
  }
  function drawTools(){
    const grid=el('div','hud-tool-grid');
    grid.append(panelButton('editor','pen'),panelButton('mixer','sliders'),panelButton('atmosphere','lamp'));
    const row=el('div','hud-tool-row');
    row.append(button(tr(muted?'hud.unmute':'hud.mute'),()=>{muted=options.onMute();drawTools();},muted?'silent':'sound'),
      button(tr(locale==='en'?'nav.zh':'nav.enShort'),()=>options.onLocale(locale==='en'?'zh':'en')),
      button(tr('hud.fx'),()=>{setTools(false);options.onGravity();}));
    if((newYear&&id!=='express')||options.getPassport().unlocked)row.append(choice(tr('hud.fireworks'),options.getFireworks(),()=>{options.onFireworks();drawTools();}));
    const destinations=el('details','hud-destinations');destinations.append(el('summary','',tr('hud.next')));
    for(const s of sceneIds)if(s!==id)destinations.append(button(tr(scenes[s].titleKey)+' ↗',()=>switchScene(s)));
    tools.replaceChildren(grid,row,destinations,el('p','hud-help',tr(matchMedia('(pointer:coarse)').matches?'hud.controlsTouch':'hud.guide')));
  }
  function giftUrl(index:number){
    const gift=scenes[id].gifts[index];
    return buildWorkbenchUrl({scene:gift.workbenchScene,prompt:tr(gift.promptKey),template:gift.template,contentTag:id+'_'+gift.id});
  }
  function drawGift(){
    plate.replaceChildren();plate.hidden=giftIndex===null;
    if(giftIndex===null)return;
    const index=giftIndex,gift=scenes[id].gifts[index],prompt=tr(gift.promptKey);
    const close=button(tr('hud.close'),()=>{giftIndex=null;drawGift();},'close',true);close.className='hud-x';
    const label=el('small','hud-collectible-label');
    label.append(el('span','',String(index+1).padStart(2,'0')+' / 06'),el('span','',tr(index===5?'gift.special':gift.capabilityKey)));
    const details=el('details','hud-prompt'),status=el('output');status.setAttribute('aria-live','polite');
    const copy=button(tr('gift.copy'),()=>void copyText(prompt,status,tr('gift.prompt'),tr('gift.copied'),()=>{
      options.emit('prompt_copied',{giftId:gift.id,template:gift.template,locale});
    }));copy.className='hud-paper-link';
    details.append(el('summary','',tr('gift.prompt')),el('blockquote','',prompt),copy,status);
    const url=giftUrl(index),link=externalLink(tr('gift.open'),url,()=>options.emit('cta_click',{giftId:gift.id,url}));
    plate.append(close,label,el('h3','',tr(gift.nameKey)),el('p','',tr(gift.deliverableKey)),details,link);
  }
  function drawInbox(){
    inbox.replaceChildren();inbox.hidden=!notice&&!unread;inbox.classList.toggle('hud-notice',!!notice);
    if(notice){
      const translate=(value:string)=>Object.hasOwn(i18n[locale],value)?tr(value):value;
      const text=el('span','',translate(notice.message));text.setAttribute('role','status');inbox.append(text);
      const {action}=notice;
      if(action){
        const go=button(translate(action.label),()=>{dismissNotice();action.onClick();});
        go.className='hud-notice-action';inbox.append(go);
      }
      const close=button(tr('hud.close'),dismissNotice,'close',true);close.className='hud-notice-close';inbox.append(close);return;
    }
    if(unread)inbox.append(button(tr('hud.received',{name:card.from||tr('hud.anonymous')}),()=>{
      unread=false;drawInbox();options.onPreset('card');openPanel('reader');
    }));
  }
  function dismissNotice(){window.clearTimeout(noticeTimer);noticeTimer=undefined;notice=undefined;drawInbox();}
  function notify(messageOrKey:string,action?:NoticeAction){
    if(dead)return;
    window.clearTimeout(noticeTimer);notice={message:messageOrKey,action};setTools(false);drawInbox();
    if(!action)noticeTimer=window.setTimeout(dismissNotice,3000);
  }
  function setHint(key:string|null){
    if(key===hintKey && hint.hidden===!key)return;
    hintKey=key;hint.hidden=!key;hint.textContent=key?tr(key):'';
  }
  function updateWire(next:typeof stats){
    stats=next;wire.hidden=!next;wire.textContent=next?tr('hud.wire',{triangles:next.triangles,splats:next.splats}):'';
  }
  function editor(){
    const form=el('form','hud-form');form.onsubmit=e=>e.preventDefault();
    const fields=new Map<keyof PostcardPayload,HTMLInputElement|HTMLTextAreaElement>();
    function field(key:'to'|'from'|'msg',heading:string,wide=false){
      const label=el('label',wide?'wide':'',tr(heading)),input=key==='msg'?el('textarea'):el('input');
      input.name=key;input.value=card[key];input.autocomplete='off';
      if(key==='msg')input.placeholder=tr(newYear?'card.newYear':'card.default');
      input.oninput=()=>{
        pendingGreeting=undefined;
        options.onPostcard(sanitizePostcard(Object.fromEntries(Array.from(fields,([k,v])=>[k,v.value]))));
      };
      input.onblur=()=>{input.value=card[key];};
      fields.set(key,input);label.append(input);form.append(label);
    }
    field('to','card.to');field('from','card.from');field('msg','card.message',true);
    const toneGroup=el('fieldset','hud-choice-group wide'),toneRow=el('div','hud-choices');
    toneGroup.append(el('legend','',tr('card.tone')));
    for(const tone of tones){
      const choose=choice(tr('card.'+tone),selectedTone===tone,()=>{
        const previous=lastGreetings.get(tone);
        const alternatives=[1,2,3].filter(v=>v!==previous);
        const index=alternatives[Math.floor(Math.random()*alternatives.length)];lastGreetings.set(tone,index);
        const msg=tr('greeting.'+tone+'.'+index);
        selectedTone=tone;options.onPostcard(sanitizePostcard({...card,msg}));fields.get('msg')!.value=card.msg;
        for(const b of toneRow.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===choose));
        pendingGreeting=Array.from(crypto.getRandomValues(new Uint32Array(4)),value=>value.toString(16).padStart(8,'0')).join('');
        options.emit('request_ai_greeting',{requestId:pendingGreeting,tone,locale,to:card.to,from:card.from,message:card.msg});
      });choose.dataset.tone=tone;toneRow.append(choose);
    }
    toneGroup.append(toneRow);form.append(toneGroup);
    const sceneLabel=el('label','',tr('card.scene')),choose=el('select');
    for(const s of sceneIds){const opt=el('option','',tr(scenes[s].titleKey));opt.value=s;opt.selected=s===id;choose.append(opt);}
    choose.onchange=()=>switchScene(choose.value as SceneId,true);sceneLabel.append(choose);form.append(sceneLabel);
    const langLabel=el('label','',tr('nav.language')),languages=el('select');
    for(const lang of ['en','zh'] as const){
      const opt=el('option','',tr('nav.'+lang));opt.value=lang;opt.selected=lang===locale;languages.append(opt);
    }
    languages.onchange=()=>options.onLocale(languages.value as Locale);langLabel.append(languages);form.append(langLabel);
    const share=el('div','hud-share wide'),status=el('output','wide');status.setAttribute('aria-live','polite');
    const copy=button(tr('card.copy'),()=>void copyText(makeCardUrl(id,locale,card,options.getAtmosphere()),status,
      tr('card.link'),tr('card.copied'),()=>options.onShare('link')));copy.className='hud-primary';
    const save=button(tr('card.save'),async()=>{
      save.disabled=true;
      try{
        const photo=await options.onCapturePhoto('polaroid',false);if(!dead)savePhoto(photo,'polaroid',options);
      }catch(error){
        if(!(error instanceof PostcardQRCapacityError))throw error;
        status.textContent=tr('photo.qrLimit');
      }finally{save.disabled=false;}
    });
    const foot=el('div','wide hud-companion');
    for(const [key,mode,slot] of [['poster','image',1],['film','video',2]] as const){
      const companion=externalLink(tr('card.'+key),'',()=>options.emit('cta_click',{url:companion.href}));
      function refreshLink(){
        companion.href=buildWorkbenchUrl({scene:mode,template:'holiday-companion-'+key,contentTag:id+'_postcard_'+key,
          prompt:[tr(scenes[id].gifts[slot].promptKey),card.msg||tr(newYear?'card.newYear':'card.default')].join('\n')});
      }
      refreshLink();companion.addEventListener('focus',refreshLink);companion.addEventListener('pointerdown',refreshLink);
      foot.append(companion);
    }
    share.append(copy,save);form.append(share,status,foot);return form;
  }
  function reader(){
    const body=el('div','hud-letter');
    if(card.to)body.append(el('small','',tr('card.to')+' '+card.to));
    body.append(el('p','',card.msg||tr(newYear?'card.newYear':'card.default')));
    if(card.from)body.append(el('small','',tr('card.from')+' '+card.from));
    const reply=button(tr('card.reply'),()=>{options.onPostcard({to:card.from,from:card.to,msg:''});openPanel('editor');});
    reply.className='hud-primary';body.append(reply);return body;
  }
  function openPanel(view:Panel){
    if(!dialog.open){
      const active=document.activeElement;
      returnFocus=active instanceof HTMLElement&&root.contains(active)&&!tools.contains(active)?active:
        top.querySelector(view==='photo'?'[data-panel=photo]':'[data-menu]');
    }
    panel=view;setTools(false);pendingGreeting=undefined;
    if(document.pointerLockElement)document.exitPointerLock();
    dialog.dataset.view=view;
    const head=el('header','hud-dialog-head'),title=el('h2','',tr(titleKeys[view]));
    title.id='holiday-panel-title';head.append(title,button(tr('hud.close'),()=>dialog.close(),'close',true));
    const panels={
      editor,reader,mixer:()=>mixerPanel(options,tr),atmosphere:()=>atmospherePanel(options,tr),
      photo:()=>photoPanel(options,tr,()=>openPanel('editor')),passport:()=>passportPanel(options,tr,next=>{
        if(next===id){dialog.close();options.onPreset('gifts');}else switchScene(next);
      })
    };
    dialog.replaceChildren(head,panels[view]());dialog.setAttribute('aria-labelledby',title.id);
    if(!dialog.open)dialog.showModal();
  }
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    pendingGreeting=undefined;dialog.replaceChildren();
    if(!dead&&!root.hidden){
      const previous=returnFocus?.isConnected?returnFocus:top.querySelector<HTMLElement>('[data-menu]');
      previous?.focus({preventScroll:true});
    }
    returnFocus=null;
  });
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
  container.addEventListener('pointerdown',e=>{
    if(!tools.hidden&&e.target instanceof Element&&!e.target.closest('.hud-tools,[data-menu]'))setTools(false);
  },{signal:abort.signal});
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!tools.hidden)setTools(false);},{signal:abort.signal});
  function setLocale(next:Locale){
    const changed=locale!==next;locale=next;drawBar();drawTools();drawGift();drawInbox();
    if(hintKey)hint.textContent=tr(hintKey);updateWire(stats);
    if(dialog.open)openPanel(panel);
    if(changed)container.dispatchEvent(new CustomEvent('holiday-locale',{bubbles:true,detail:{locale}}));
  }
  drawBar();drawTools();drawGift();setHint(null);drawInbox();updateWire(null);
  return {
    element:root,setLocale,setHint,setWireframe:updateWire,notify,navigateScene:(target:SceneId)=>switchScene(target),
    setNewYear(enabled:boolean){newYear=enabled;drawTools();if(dialog.open)openPanel(panel);},
    setHidden(value:boolean){if(value&&dialog.open)dialog.close();root.hidden=value;},
    setPreset(p:CameraPresetId){current=p;for(const b of bottom.querySelectorAll<HTMLButtonElement>('[data-preset]'))b.setAttribute('aria-pressed',String(p===b.dataset.preset));},
    setPostcard(next:PostcardPayload){
      if(next.from!==card.from||next.to!==card.to||next.msg!==card.msg)unread=false;
      card=next;drawInbox();if(dialog.open&&panel==='reader')openPanel('reader');
    },
    showGift(index:number){if(!scenes[id].gifts[index])throw new RangeError('Invalid collectible slot');giftIndex=index;drawGift();},
    clearTransient(){window.clearTimeout(noticeTimer);giftIndex=null;unread=false;notice=undefined;setTools(false);drawGift();drawInbox();setHint(null);if(dialog.open)dialog.close();},
    openPostcard:()=>openPanel('editor'),openPhoto:()=>openPanel('photo'),
    refreshPassport(){
      const count=top.querySelector('.hud-passport-count');
      if(count)count.textContent=options.getPassport().seals.length+'/6';
      if(dialog.open&&panel==='passport')openPanel('passport');drawTools();
    },
    acceptGreeting(requestId:string,message:string){
      if(!dialog.open||panel!=='editor'||requestId!==pendingGreeting)return;
      pendingGreeting=undefined;const next=sanitizePostcard({...card,msg:message});if(!next.msg)return;
      options.onPostcard(next);const field=dialog.querySelector('textarea[name=msg]') as HTMLTextAreaElement|null;
      if(field)field.value=next.msg;
    },
    dispose(){dead=true;abort.abort();window.clearTimeout(noticeTimer);notice=undefined;inbox.replaceChildren();if(dialog.open)dialog.close();root.remove();},
  };
}
