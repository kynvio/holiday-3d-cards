import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile,access,mkdtemp,mkdir,rm,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { refreshModelManifest } from '../scripts/model-manifest.ts';
import { assetPath, scenes, sceneIds } from '../src/config/scenes.config.ts';
import { brand } from '../src/config/brand.config.ts';
import { t } from '../src/config/i18n.ts';
test('six independent scene definitions each own six local upgrade slots and translated capabilities',async()=>{
 assert.deepEqual(sceneIds,['snowglobe','express','lighthouse','atelier','teahouse','rooftop']);
 const manifest=JSON.parse(await readFile('public/models/manifest.json','utf8'));
 assert.equal(manifest.version,1);assert(brand.allowedOrigins.includes(brand.origin));
 for(const id of sceneIds){
  await access('src/scenes/'+id+'/miniatures.ts');await access('src/scenes/'+id+'/index.ts');
  assert(manifest.scenes[id]);assert.equal(scenes[id].gifts.length,6);
  assert.equal(new Set(scenes[id].gifts.map(g=>g.id)).size,6);
  for(const [n,gift] of scenes[id].gifts.entries()){
   for(const lang of ['en','zh'])for(const key of ['nameKey','capabilityKey','deliverableKey','ctaKey','promptKey'])assert(t(lang,gift[key]).trim());
   const url=new URL(gift.cta);assert.equal(url.origin,brand.origin);assert.equal(url.searchParams.get('utm_source'),'holiday3d');
   assert.equal(gift.modelUrl,assetPath('/models/'+id+'/'+gift.id+'.glb'));
   if(n===5){assert.equal(url.pathname,'/sign-in');assert.equal(url.searchParams.get('campaign'),'christmas');}
  }
 }
});

test('36 bilingual prompts give each workbench template a distinct, usable creative brief', () => {
 const gifts = Object.values(scenes).flatMap(scene => scene.gifts);
 assert.equal(gifts.length,36);
 assert.equal(new Set(gifts.map(gift=>gift.template)).size,36);
 for(const lang of ['en','zh']){
   const briefs=gifts.map(gift=>t(lang,gift.promptKey));
   assert.equal(new Set(briefs).size,36);
   for(const prompt of briefs)assert(prompt.length>=30 && prompt.length<=350, prompt);
 }
});

test('dev and production manifests discover only registered local upgrades and handle replacements',async ctx=>{
 const folder=await mkdtemp('.model-manifest-test-');
 ctx.after(()=>rm(folder,{recursive:true,force:true}));
 const path=join(folder,'rooftop');
 await mkdir(path);
 const gift=scenes.rooftop.gifts[0].id;
 for(const file of [gift+'.spz', gift+'.glb','not-a-slot.glb'])await writeFile(join(path,file),'');
 const scan=async()=>{
   refreshModelManifest(folder);
   return JSON.parse(await readFile(join(folder,'manifest.json'),'utf8')).scenes;
 };
 let manifest=await scan();
 assert.deepEqual(Object.keys(manifest),sceneIds);
 assert.deepEqual(manifest.rooftop,{[gift]:assetPath('/models/rooftop/'+gift+'.glb')});
 await rm(join(path,gift+'.glb'));
 manifest=await scan();
 assert.deepEqual(manifest.rooftop,{[gift]:assetPath('/models/rooftop/'+gift+'.spz')});
 await rm(join(path,gift+'.spz'));
 assert.deepEqual((await scan()).rooftop,{});
});

test('embedded host accepts versioned commands only from its configured parent and replies to its exact origin',async()=>{
 const {createBridge}=await import('../src/engine/bridge.ts');
 const received=[],sent=[];
 const parent={postMessage:(message,target)=>sent.push({message,target})};
 const surface=Object.assign(new EventTarget(),{parent});
 globalThis.window=surface;globalThis.document={referrer:brand.origin+'/studio'};
 const api={setLocale:locale=>received.push(locale),dispose(){}};
 const bridge=createBridge('lighthouse',api);
 try{
   const send=(origin,source,version,payload)=>{
     const event=Object.assign(new Event('message'),{origin,source,data:{source:'kynvio-holiday-3d',version,type:'set_locale',payload}});
     surface.dispatchEvent(event);
   };
   send(brand.origin,parent,1,{locale:'zh'});send('https://unlisted.invalid',parent,1,{locale:'en'});
   send(brand.origin,{},1,{locale:'en'});send(brand.origin,parent,2,{locale:'en'});send(brand.origin,parent,1,{locale:'unknown'});
   assert.deepEqual(received,['zh']);bridge.emit('ready',{webgl2:true});
   assert.equal(sent[0].target,brand.origin);assert.equal(sent[0].message.payload.sceneId,'lighthouse');
   bridge.dispose();send(brand.origin,parent,1,{locale:'en'});assert.deepEqual(received,['zh']);
 }finally{bridge.dispose();delete globalThis.window;delete globalThis.document;}
});

test('embedded host permits its own origin and rejects unlisted and opaque origins', async () => {
 const { createBridge } = await import('../src/engine/bridge.ts');
 for (const { origin, parentOrigin, accepted } of [
   { origin: 'https://preview.example', parentOrigin: 'https://preview.example', accepted: true },
   { origin: 'https://preview.example', parentOrigin: 'https://unlisted.invalid', accepted: false },
   { origin: 'null', parentOrigin: 'null', accepted: false },
 ]) {
   const received = [], targets = [];
   const parent = { postMessage: (_message, target) => targets.push(target) };
   const surface = Object.assign(new EventTarget(), { parent, location: { origin } });
   globalThis.window = surface;
   globalThis.document = { referrer: '' };
   const bridge = createBridge('lighthouse', { setLocale: locale => received.push(locale) });
   try {
     surface.dispatchEvent(Object.assign(new Event('message'), {
       origin: parentOrigin,
       source: parent,
       data: { source: 'kynvio-holiday-3d', version: 1, type: 'set_locale', payload: { locale: 'zh' } },
     }));
     bridge.emit('ready', { webgl2: true });
     assert.deepEqual(received, accepted ? ['zh'] : [], parentOrigin);
     assert.deepEqual(targets, accepted ? [parentOrigin] : [], parentOrigin);
   } finally {
     bridge.dispose();
     delete globalThis.window;
     delete globalThis.document;
   }
 }
});
