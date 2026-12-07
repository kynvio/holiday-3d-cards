import assert from 'node:assert/strict';
import test from 'node:test';
import { HolidayAudio, cleanLofiLevel, lofiTracks } from '../src/engine/audio-synth.ts';
import { CandyCombo } from '../src/engine/candy-combo.ts';

test('mixer levels are finite, rounded, bounded and independent',()=>{
  assert.deepEqual([undefined,NaN,Infinity,-14,16.7,1000,'50'].map(cleanLofiLevel),[0,0,0,0,17,100,0]);
  const mixer=new HolidayAudio();
  mixer.setLevel('wind',37);mixer.setLevel('rails',Infinity);mixer.setLevel('not-a-track',88);
  assert.deepEqual(mixer.getLevels(),{music:0,hearth:0,wind:37,rails:0,kettle:0});
  mixer.getLevels().wind=90;
  assert.equal(mixer.getLevels().wind,37);
});

test('each Lofi preset replaces the five-track mix, and all four public domain carols can play',()=>{
  const mixer=new HolidayAudio();
  const oldWindow=globalThis.window;
  globalThis.window={clearTimeout};
  try{
    for(const [preset,foreground] of [['focus','hearth'],['train','rails'],['tea','kettle']]){
      mixer.setPreset(preset);const levels=mixer.getLevels();
      assert.deepEqual(Object.keys(levels),lofiTracks);
      assert.equal(Math.max(...Object.values(levels)),levels[foreground]);
      assert(levels[foreground]>0);
    }
    for(const song of ['silent','jingle','wish','auld']){
      mixer.music(song);assert.equal(mixer.getCarol(),song);assert(mixer.isPlaying());
    }
    mixer.setPreset('mute');
    assert(Object.values(mixer.getLevels()).every(n=>n===0));assert(!mixer.isPlaying());
    mixer.setLevel('music',38);assert.equal(mixer.getCarol(),'auld');assert(mixer.isPlaying());
    mixer.setPaused(true);assert(!mixer.isPlaying());
    mixer.dispose();
  }finally{if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;}
});

test('six consecutive grounded beads award one celebration through the end of a chain',()=>{
  const combo=new CandyCombo();
  for(let i=1;i<=8;i++){
    assert.deepEqual(combo.pop(i*300,8-i),{count:i,cleared:i===8,celebrate:i===6});
  }
  assert.deepEqual(combo.pop(2700,0),{count:1,cleared:true,celebrate:true});
});

test('a five-second interval preserves the combo and a longer gap starts a new phrase',()=>{
  const combo=new CandyCombo();
  assert.equal(combo.pop(0,10).count,1);
  assert.equal(combo.pop(5000,9).count,2);
  assert.equal(combo.pop(10001,8).count,1);
  combo.reset();assert.equal(combo.pop(10002,7).count,1);
});

test('native source buffers are assigned once, and release disconnects a running mix and recorder',async()=>{
  // Web Audio allows exactly one non-null buffer assignment per source, even before start().
  const allNodes=[],sources=[],contexts=[];
  const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}});
  function node(){
    const n={connected:false,connect(target){this.connected=true;return target;},disconnect(){this.connected=false;}};
    allNodes.push(n);return n;
  }
  class Context {
    state='running';sampleRate=64;currentTime=1;destination=node();
    constructor(){contexts.push(this);}
    createGain(){return Object.assign(node(),{gain:param()});}
    createBuffer(){const data=new Float32Array(64);return {getChannelData:()=>data};}
    createOscillator(){return Object.assign(node(),{frequency:param(),start(){},stop(){}});}
    createBiquadFilter(){return Object.assign(node(),{frequency:param(),Q:param()});}
    createBufferSource(){
      const source=Object.assign(node(),{writes:0,stopped:false,start(){},stop(){this.stopped=true;}});
      Object.defineProperty(source,'buffer',{set(){assert.equal(++source.writes,1);}});
      sources.push(source);return source;
    }
    createMediaStreamDestination(){return Object.assign(node(),{stream:{getTracks:()=>[]}});}
    async suspend(){this.state='suspended';}
    async resume(){this.state='running';}
    async close(){this.state='closed';}
  }
  const oldWindow=globalThis.window,oldAudio=globalThis.AudioContext;
  globalThis.window={setTimeout,clearTimeout};
  globalThis.AudioContext=Context;
  const mixer=new HolidayAudio(true);
  try{
    await mixer.unlock();assert(window.__kynvioAudioStream);
    for(const id of ['focus','tea','train','mute','focus'])mixer.setPreset(id);
    assert(sources.length>=3);
    mixer.setPaused(true);assert.equal(contexts[0].state,'suspended');
    mixer.setPaused(false);assert.equal(contexts[0].state,'running');
    mixer.dispose();assert.equal(contexts[0].state,'closed');
    assert(sources.every(s=>s.stopped && s.writes===1));
    assert(allNodes.every(n=>!n.connected));
    assert.equal(window.__kynvioAudioStream,undefined);
  }finally{
    mixer.dispose();
    if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;
    if(oldAudio===undefined)delete globalThis.AudioContext;else globalThis.AudioContext=oldAudio;
  }
});
