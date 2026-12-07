// Exercise the real HUD and the versioned iframe integration against the production build.
import assert from 'node:assert/strict';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createServer } from 'node:http';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { buildFingerprint } from './build-fingerprint.mjs';
import { brand } from '../src/config/brand.config.ts';
import { scenes } from '../src/config/scenes.config.ts';
import { t } from '../src/config/i18n.ts';

const root=fileURLToPath(new URL('../',import.meta.url)),out=path.join(root,'artifacts/qa/playability');
const fingerprint=await buildFingerprint(path.join(root,'dist'));
await mkdir(out,{recursive:true});
const server=await preview({root,logLevel:'error',preview:{host:'127.0.0.1',port:0,open:false}});
const source='http://127.0.0.1:'+server.httpServer.address().port;
const parent='http://127.0.0.1:5178';
const events=[],errors=[],checks={};
let browser;
const hostPage=createServer((_req,res)=>{
  res.writeHead(200,{'Content-Type':'text/html'});
  res.end('<!doctype html><style>*{margin:0}iframe{display:block;width:100vw;height:100vh;border:0}</style><iframe title="Winter scene" allow="clipboard-write"></iframe>');
});
try{
  await new Promise((resolve,reject)=>{hostPage.once('error',reject);hostPage.listen(5178,'127.0.0.1',resolve);});
  const system='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const executablePath=process.env.CHROME_PATH??(await access(system).then(()=>system,()=>chromium.executablePath()));
  browser=await chromium.launch({executablePath,args:['--use-gl=angle',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
  const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1});
  const page=await context.newPage();page.setDefaultTimeout(30000);
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text());}});
  await page.exposeFunction('recordEvent',m=>events.push(m));
  // A local parent at a configured development origin. No external site receives the test data.
  await context.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.qaClipboard=text;}}});
  });
  await page.goto(parent+'/host');
  await page.evaluate(origin=>{
    window.holidayEvents=[];window.addEventListener('message',event=>{
      if(event.origin===origin && event.data?.source==='kynvio-holiday-3d'){window.holidayEvents.push(event.data);window.recordEvent(event.data);}
    });
    document.querySelector('iframe').src=origin+'/christmas/snowglobe?play=1&qa=1&embed=1';
  },source);
  const frame=page.frameLocator('iframe');
  const child=()=>page.frames().find(f=>f.url().startsWith(source));
  const waitReady=async(scene)=>{
    await frame.locator('.hud-next').waitFor({timeout:120000});
    await child().waitForFunction(id=>window.__kynvioQA?.getDiagnostics().sceneId===id&&window.__kynvioQA?.getDiagnostics().frame>12,scene);
  };
  const send=(type,payload)=>page.evaluate(({source,type,payload})=>document.querySelector('iframe').contentWindow.postMessage(
    {source:'kynvio-holiday-3d',version:1,type,payload},source),{source,type,payload});
  const eventOf=type=>events.filter(ev=>ev.type===type).at(-1)?.payload;
  const panel=async name=>{
    console.log('Opening',name);
    const b=frame.locator('[data-panel="'+name+'"]');
    if(!await b.isVisible())await frame.locator('[data-menu]').click();
    await b.click();await frame.locator('dialog[open][data-view="'+name+'"]').waitFor();
  };
  const close=()=>frame.locator('dialog[open] header button').click();
  async function clickTrackedLink(locator){
    await locator.evaluate(anchor=>anchor.addEventListener('click',event=>event.preventDefault(),{once:true}));
    await locator.click();
  }
  const photograph=async name=>page.screenshot({path:path.join(out,name+'.png')});
  await waitReady('snowglobe');console.log('Embedded scene ready');
  const area=await frame.locator('.holiday-hud').evaluate(hud=>
    [...hud.querySelectorAll('.hud-brand,.hud-actions,.hud-bottom')].reduce((sum,n)=>{
      const r=n.getBoundingClientRect();return sum+r.width*r.height;
    },0)/(innerWidth*innerHeight));
  assert(area<=.12);checks.default3dArea=1-area;

  await frame.locator('.hud-next').click();
  await frame.locator('.hud-prompt summary').click();
  await frame.locator('.hud-prompt button').click();
  const gift=scenes.snowglobe.gifts[0];
  const prompt=t('en',gift.promptKey);
  assert.equal(await child().evaluate(()=>window.qaClipboard),prompt);
  const giftUrl=new URL(await frame.locator('.hud-collectible a').getAttribute('href'));
  assert.equal(giftUrl.origin,brand.origin);assert.equal(giftUrl.searchParams.get('prompt'),prompt);
  assert.equal(giftUrl.searchParams.get('utm_content'),'snowglobe_'+gift.id);
  await clickTrackedLink(frame.locator('.hud-collectible a'));
  await photograph('gift_prompt');await frame.locator('.hud-collectible .hud-x').click();
  await child().evaluate(()=>{for(let i=0;i<3;i++)window.__kynvioQA.interact('hit.fireplace');});
  await child().waitForFunction(()=>window.__kynvioQA.getDiagnostics().frame>100);
  await child().waitForTimeout(1500);
  await child().evaluate(()=>{for(let i=0;i<6;i++)window.__kynvioQA.interact('hud.candy',0);});
  await panel('passport');
  assert.equal(await frame.locator('.hud-inventory li').count(),36);
  assert.equal(await frame.locator('.hud-tallies dd').allTextContents().then(x=>x.join(',')),'1 / 36,1 / 6,0 / 6');
  await photograph('passport');await close();

  await panel('mixer');
  assert.equal(await frame.locator('.hud-mixer input[type=range]').count(),5);
  for(const id of ['mute','focus','train','tea'])await frame.locator('[data-mix-preset="'+id+'"]').click();
  await frame.locator('[data-track=wind]').fill('36');await frame.locator('.hud-tune select').selectOption('auld');
  await photograph('lofi_mixer');await close();
  await panel('atmosphere');
  for(const value of ['snowfall','glacial'])await frame.locator('[data-value="'+value+'"]').click();
  assert.equal(new URL(child().url()).searchParams.get('lamp'),'glacial');
  assert.equal(new URL(await frame.locator('link[rel=canonical]').getAttribute('href')).search,'');
  await photograph('atmosphere');await close();
  await panel('editor');
  checks.postcardFields=await frame.locator('.hud-form input, .hud-form textarea')
    .evaluateAll(fields=>fields.map(field=>field.name));
  assert.deepEqual(checks.postcardFields,['to','from','msg']);
  for(const tone of ['quiet','vintage','playful','thanks'])await frame.locator('[data-tone="'+tone+'"]').click();
  const req=await (await page.waitForFunction(()=>window.holidayEvents.find(e=>e.type==='request_ai_greeting'&&e.payload.tone==='thanks')?.payload)).jsonValue();
  await send('ai_greeting_result',{requestId:req.requestId,message:'From the host, a warm winter.'});
  await child().waitForFunction(()=>document.querySelector('textarea[name=msg]').value==='From the host, a warm winter.');
  await frame.locator('.hud-share button').first().click();
  const link=new URL(await child().evaluate(()=>window.qaClipboard));
  assert.equal(link.searchParams.get('msg'),'From the host, a warm winter.');
  assert.equal(link.searchParams.get('mood'),'snowfall');assert.equal(link.searchParams.get('lamp'),'glacial');
  await photograph('greeting_editor');await close();
  await frame.locator('canvas').click({position:{x:6,y:95}});
  await page.keyboard.press('p');
  for(const [format,w,h] of [['polaroid',1080,1440],['mobile',1080,1920],['desktop',1920,1080]]){
    await frame.locator('[data-format="'+format+'"]').click();
    await child().waitForFunction(([w,h])=>{
      const img=document.querySelector('.hud-photo-preview');
      return img?.naturalWidth===w&&img.naturalHeight===h&&!document.querySelector('.hud-photo .hud-primary')?.disabled;
    },[w,h]);
    const download=page.waitForEvent('download');
    await frame.locator('.hud-photo .hud-primary').click();assert.equal((await download).suggestedFilename(),'snowglobe-'+format+'.png');
  }
  await photograph('photo');await close();

  const syncedGifts=['snowglobe','express','lighthouse'].flatMap(id=>scenes[id].gifts.map(g=>id+'.'+g.id));
  await send('sync_passport',{version:2,gifts:syncedGifts,stamps:['stamp.snowglobe']});
  await panel('passport');
  const effects=frame.locator('.hud-passport-foot button');
  for(const b of await effects.all())await b.click();
  assert.deepEqual(await effects.evaluateAll(els=>els.map(b=>b.getAttribute('aria-pressed'))),['true','true']);
  const reward=new URL(await frame.locator('.hud-passport-foot a').getAttribute('href'));
  assert.equal(reward.pathname,'/sign-in');assert.equal(reward.searchParams.get('stamps'),'3');
  await clickTrackedLink(frame.locator('.hud-passport-foot a'));
  await close();
  await child().evaluate(()=>window.__kynvioQA.setCameraPreset('exterior'));
  await child().waitForFunction(()=>window.__kynvioQA.settled());
  await child().waitForTimeout(950);
  await photograph('meteor_fireworks');
  await panel('passport');
  const next=frame.locator('.hud-passport-scene').nth(3);
  await next.locator('summary').click();await next.locator('button').click();
  await waitReady('atelier');
  await page.waitForFunction(()=>window.holidayEvents.some(e=>e.type==='ready'&&e.payload.sceneId==='atelier'));
  await panel('passport');
  assert.deepEqual(await frame.locator('.hud-tallies dd').allTextContents(),['18 / 36','1 / 6','3 / 6']);
  await close();
  const tour=[
    ['atelier','hit.cuckoo',2,'hit.door','teahouse'],
    ['teahouse','hit.kettle',2,'nav.toRooftop','rooftop'],
    ['rooftop','hit.projector',2,'nav.toSnowglobe','snowglobe'],
    ['snowglobe','hit.fireplace',3,'hit.door','express'],
    ['express','hit.whistle',2,'hit.door','lighthouse'],
    ['lighthouse','hit.armillary',2,'hit.hatch','atelier']
  ];
  for(const [id,stamp,times,travel,nextScene] of tour){
    const sceneFrame=child();
    await sceneFrame.evaluate(([key,count])=>{
      for(let i=0;i<count;i++)window.__kynvioQA.interact(key);
    },[stamp,times]);
    await sceneFrame.waitForFunction(id=>JSON.parse(localStorage.getItem('kynvio-holiday-passport-v2')).stamps.includes('stamp.'+id),id);
    for(let i=0;i<6;i++)await frame.locator('.hud-next').click();
    await sceneFrame.waitForFunction(()=>window.__kynvioQA.getDiagnostics().openedCount===6);
    await sceneFrame.evaluate(label=>window.__kynvioQA.interact(label),travel);
    await frame.locator('.hud-notice-action').click();
    await waitReady(nextScene);
  }
  await panel('passport');
  assert.deepEqual(await frame.locator('.hud-tallies dd').allTextContents(),['36 / 36','6 / 6','6 / 6']);
  await photograph('complete_passport');await close();
  checks.fullCollection={gifts:36,stamps:6,seals:6,travel:tour.map(stop=>stop[0])};
  await frame.locator('canvas').evaluate(canvas=>canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await frame.locator('.holiday-fallback').waitFor();
  await page.waitForFunction(()=>window.holidayEvents.some(e=>e.type==='error'&&e.payload.code==='webglcontextlost'));
  for(const type of ['cta_click','claim_reward','error','ready','gift_opened','stamp_unlocked','combo_clear','lofi_used','prompt_copied','request_ai_greeting','card_shared','wallpaper_saved','egg_triggered']){
    assert(eventOf(type),'Missing bridge event '+type);
  }
  assert.equal(eventOf('combo_clear').count,6);
  assert.deepEqual(events.filter(e=>e.type==='wallpaper_saved').map(e=>e.payload.format),['polaroid','mobile','desktop']);
  checks.visitorActions=true;checks.crossScenePassport=true;checks.bridgeTypes=[...new Set(events.map(e=>e.type))];

  // Let a portrait take finish on its own. Inspect the downloaded container for both tracks.
  await page.goto(source+'/christmas/rooftop?director=1&qa=1');
  await page.waitForFunction(()=>window.__kynvioQA?.getDiagnostics().frame>=48);
  const toolbar=page.locator('.director-toolbar');
  await toolbar.getByRole('button',{name:t('en','director.portrait'),exact:true}).click();
  const recording=page.waitForEvent('download',{timeout:45000});
  await toolbar.getByRole('button',{name:t('en','director.record'),exact:true}).click();
  const take=await recording;
  assert.equal(take.suggestedFilename(),'rooftop-portrait.webm');
  const bytes=await readFile(await take.path());
  assert.equal(bytes.readUInt32BE(),0x1a45dfa3,'Expected a WebM/EBML header');
  const codec=['V_VP9','V_VP8'].find(id=>bytes.includes(id));
  assert(codec && bytes.includes('A_OPUS'),'Expected both canvas video and synthesized audio');
  checks.directorRecording={filename:take.suggestedFilename(),bytes:bytes.length,video:codec,audio:'A_OPUS'};
  assert.deepEqual(errors,[]);
  await writeFile(path.join(out,'report.json'),JSON.stringify({buildFingerprint:fingerprint,checks,errors,events},null,2)+'\n');
  console.log('Shared playability passed',checks);
}finally{await browser?.close();await server.close();hostPage.close();}
