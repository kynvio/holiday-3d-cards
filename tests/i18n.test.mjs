import test from 'node:test';
import assert from 'node:assert/strict';
import { i18n,t } from '../src/config/i18n.ts';

test('English and Simplified Chinese have non-empty values and identical interpolation contracts',()=>{
  assert.deepEqual(Object.keys(i18n.en).sort(),Object.keys(i18n.zh).sort());
  for(const [key,en] of Object.entries(i18n.en)){
    const zh=t('zh',key);assert(en.trim()&&zh.trim(),key);
    const slots=value=>[...value.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
    assert.deepEqual(slots(en),slots(zh),key);
    assert(!/undefined|\[missing:/.test(en+zh),key);
  }
});
test('interpolation preserves names as text and missing translations fail loudly',()=>{
  assert(t('zh','hud.received',{name:'Kai'}).includes('Kai'));
  assert.throws(()=>t('en','missing.test'),/Missing translation/);
});

test('six stamp clues, scene travel prompts and all shell interactions translate in both languages',()=>{
 const scenes=['snowglobe','express','lighthouse','atelier','teahouse','rooftop'];
 const hits=['gears','cuckoo','workbench','pendulum','kettle','shoji','incense','scroll','lanterns','projector','screen','mulledwine','belltower','fireplace'];
 for(const lang of ['en','zh']){
  for(const id of scenes)for(const key of ['stamp.'+id,'stamp.'+id+'.clue','nav.to'+id[0].toUpperCase()+id.slice(1)])assert(t(lang,key).trim());
  for(const hit of hits)assert(t(lang,'hit.'+hit).trim());
  for(const tone of ['quiet','vintage','playful','thanks']){
   const greetings=[1,2,3].map(n=>t(lang,'greeting.'+tone+'.'+n));
   assert.equal(new Set(greetings).size,3);
   greetings.forEach(greeting=>assert([...greeting].length<=120));
  }
 }
});
