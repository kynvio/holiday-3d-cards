import test from 'node:test';
import assert from 'node:assert/strict';
import { createPassport, readPassport, passportKey } from '../src/engine/passport.ts';
import { scenes } from '../src/config/scenes.config.ts';
import { brand, buildWorkbenchUrl, buildRewardUrl } from '../src/config/brand.config.ts';
import { createBridge } from '../src/engine/bridge.ts';

const first = 'gift_01_slides';
function memory() {
  const entries = new Map();
  return {getItem: key => entries.get(key) ?? null, setItem: (key,value) => entries.set(key,value)};
}

test('passport only derives seals and perks from distinct registered gifts and stamps', () => {
  for (const bad of ['{', null, 'hello', {version:1, gifts:[], stamps:[]}, { version:2, stamps:'stamp.express', gifts:[] }]) {
    assert.deepEqual(readPassport(bad), {version:2, stamps:[], gifts:[], seals:[], unlocked:false});
  }
  const value = readPassport({version:2, unlocked:true, seals:['snowglobe'], gifts:['unknown', 'express.'+first, 'express.'+first],
    stamps:['stamp.fake', 8, 'stamp.express','stamp.express']});
  assert.deepEqual(value, {version:2,gifts:['express.'+first], stamps:['stamp.express'], seals:[], unlocked:false});
});

test('duplicate openings, other tabs and a stale host snapshot never erase progress', () => {
  const store = memory();
  const left = createPassport(store), right = createPassport(store);
  left.openGift('snowglobe',first);
  right.openGift('express',first);
  left.merge({version:2, stamps:['stamp.atelier'], gifts:[]});
  assert.equal(left.get().gifts.length,2);
  assert.equal(left.openGift('express',first),false);
  assert.equal(left.unlockStamp('snowglobe','stamp.teahouse'),false);
  assert(left.unlockStamp('snowglobe'));
  const reconstructed=createPassport(store);
  assert.deepEqual(reconstructed.get(), left.get());
  assert.deepEqual(readPassport(store.getItem(passportKey)),left.get());
  assert.equal(reconstructed.unlockStamp('snowglobe'),false);
  left.dispose();right.dispose();reconstructed.dispose();
});

test('six registered slots stamp a scene, 18 unique gifts or three scene seals unlock the two sky effects', () => {
  const book = createPassport(memory());
  for(const scene of ['atelier','teahouse','rooftop']) {
    for (const item of scenes[scene].gifts) {
      assert.equal(book.get().unlocked,false);
      book.openGift(scene,item.id);
    }
    assert(book.get().seals.includes(scene));
  }
  assert.equal(book.get().gifts.length,18);
  assert(book.get().unlocked);
  const other = createPassport(memory());
  for (const id of ['express','lighthouse','snowglobe']) other.unlockStamp(id);
  assert.equal(other.get().gifts.length,0);
  assert.equal(other.get().unlocked,false);
  const split = createPassport(memory());
  for(const [index,scene] of Object.keys(scenes).entries()) {
    for(const gift of scenes[scene].gifts.slice(index%2,3+index%2)) split.openGift(scene,gift.id);
  }
  assert.equal(split.get().seals.length,0);
  assert(split.get().unlocked);
  book.dispose();other.dispose();split.dispose();
});

test('an unavailable or full localStorage still permits collecting during the visit',()=>{
  for(const name of ['SecurityError','QuotaExceededError']){
    const save=createPassport({getItem:()=>null,setItem(){throw new DOMException('Unavailable',name);}});
    save.unlockStamp('lighthouse');
    assert.deepEqual(save.get().stamps,['stamp.lighthouse']);
    save.dispose();
  }
});

test('Kynvio workbench links preserve Unicode prompts and do not let prompt content add fields',()=>{
  const input={scene:'image',prompt:'以冬景为题 & keep + gold #1',template:'holiday-atelier-image',contentTag:'atelier_gift_02_image'};
  const url=new URL(buildWorkbenchUrl(input));
  assert.equal(url.origin,brand.origin);assert.equal(url.searchParams.get('scene'),'media');assert.equal(url.searchParams.get('mode'),'image');
  assert.equal(url.searchParams.get('prompt'),input.prompt);assert.equal(url.searchParams.get('utm_content'),input.contentTag);
  assert.equal(url.searchParams.get('template'),input.template);assert.equal(url.searchParams.get('utm_source'),'holiday3d');
  const reward=new URL(buildRewardUrl({stamps:4,unlocked:true}));
  assert.equal(reward.pathname,'/sign-in');assert.equal(reward.searchParams.get('stamps'),'4');assert.equal(reward.searchParams.get('unlocked'),'1');
});

test('host sync and greeting replies share the parent, origin and protocol validation',()=>{
  const surface=Object.assign(new EventTarget(),{parent:{postMessage(){}}});
  globalThis.window=surface;globalThis.document={referrer:brand.origin+'/holiday'};
  const accepted=[],book=createPassport(memory());
  const bridge=createBridge('teahouse',{},undefined,{syncPassport:value=>book.merge(value),acceptGreeting:(...args)=>accepted.push(args)});
  const deliver=(type,payload,version=1,origin=brand.origin)=>{
    surface.dispatchEvent(Object.assign(new Event('message'),{source:surface.parent,origin,data:{source:'kynvio-holiday-3d',version,type,payload}}));
  };
  try {
    const stamp={version:2,gifts:[],stamps:['stamp.teahouse']};
    deliver('sync_passport',stamp,2);assert.deepEqual(book.get().stamps,[]);
    deliver('sync_passport',stamp);assert.deepEqual(book.get().stamps,stamp.stamps);
    deliver('ai_greeting_result',{requestId:'w1',message:'Winter https://example.invalid/'});
    deliver('ai_greeting_result',{requestId:'w2',message:'Ignored'},1,'https://example.invalid');
    deliver('ai_greeting_result',{message:'Missing request'});
    assert.deepEqual(accepted,[['w1','Winter']]);
  }finally{book.dispose();bridge.dispose();delete globalThis.window;delete globalThis.document;}
});
