import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizePostcard,readPostcard,makeCardUrl,readAtmosphere,sanitizeAtmosphere,photoRenderSize,makePrintUrl } from '../src/engine/postcard.ts';

test('recipient, sender and message strip controls, bidi overrides, markup and links',()=>{
 const result=sanitizePostcard({to:'A\u202e\u2067lice\u0001',from:'<b>Bob</b>',msg:'Snow https://bad.example/q www.fake.example short.ly/x hello'});
 assert.deepEqual(result,{to:'Alice',from:'Bob',msg:'Snow hello'});
 assert.deepEqual(readPostcard('?to=%3Cimg+src%3Dx%3EA&msg=Hello+example.invalid'),{to:'A',from:'',msg:'Hello'});
});
test('Unicode limits apply before serialization without partial emoji clusters',()=>{
 const card=sanitizePostcard({to:'雪'.repeat(40),from:'a'.repeat(23)+'👩‍💻',msg:'🌲'.repeat(121)});
 assert.equal(card.to.length,24);assert.equal(card.from,'a'.repeat(23)+'👩‍💻');assert.equal(Array.from(card.msg).length,120);
 const url=new URL(makeCardUrl('express','zh',card));assert.equal(url.pathname,'/zh/christmas/express');assert.deepEqual(readPostcard(url.search),card);
});
test('link cleanup covers full-width punctuation, short domains and IPv4',()=>{
 assert.deepEqual(sanitizePostcard({msg:'a．example 127.0.0.1/s → 好'}),{to:'',from:'',msg:'→ 好'});
 assert.deepEqual(sanitizePostcard({to:42,from:null,msg:[]}),{to:'',from:'',msg:''});
});
test('card and atmosphere use allowlists when reading and sharing a decorated URL',()=>{
 const legacy='?ref=old&code=ignored&to=Winter&mood=snowfall&lamp=glacial';
 const card=readPostcard(legacy),settings=readAtmosphere(legacy);
 assert.deepEqual(card,{to:'Winter',from:'',msg:''});
 assert.deepEqual(settings,{mood:'snowfall',lamp:'glacial'});
 const shared=new URL(makeCardUrl('rooftop','zh',{...card,extra:'unused'},settings));
 assert.deepEqual(Object.fromEntries(shared.searchParams),{mood:'snowfall',lamp:'glacial',to:'Winter'});
 assert.equal(shared.pathname,'/zh/christmas/rooftop');
});
test('invalid and default ambience never add parameters to a clean card URL',()=>{
 for(const settings of [{mood:'quiet',lamp:'amber'},{mood:['celebration'],lamp:'external.example'},{}]){
   assert.deepEqual(sanitizeAtmosphere(settings),{mood:'quiet',lamp:'amber'});
   assert.equal(new URL(makeCardUrl('atelier','en',readPostcard(''),settings)).search,'');
 }
 assert.equal(readAtmosphere('?mood=celebration&lamp=champagne').lamp,'champagne');
});
test('native photo framebuffers match the three export proportions',()=>{
 assert.deepEqual(photoRenderSize('mobile'),{width:1080,height:1920});
 assert.deepEqual(photoRenderSize('desktop'),{width:1920,height:1080});
 assert.deepEqual(photoRenderSize('polaroid'),{width:972,height:920});
});

test('maximum-length emoji greetings and inscriptions survive a scannable offline print link',()=>{
 const family='👨‍👩‍👧‍👦',card={to:family.repeat(24),from:'👩🏽‍💻'.repeat(24),msg:family.repeat(120)};
 const atmosphere={mood:'snowfall',lamp:'glacial'};
 const print=new URL(makePrintUrl('lighthouse','zh',card,atmosphere));
 assert(print.href.length<=2953);
 assert.deepEqual(readPostcard(print.search),card);
 assert.deepEqual(readAtmosphere(print.search),atmosphere);
 assert.deepEqual(readPostcard('?postcard=v1.damaged'),{to:'',from:'',msg:''});
});
