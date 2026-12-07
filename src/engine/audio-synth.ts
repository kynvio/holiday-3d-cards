/** Original arrangements of public-domain tunes. Pitch in MIDI notes, duration in beats. */
const tunes = {
  jingle: [[76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],[77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],[76,1],[74,1],[74,1],[76,1],[74,2],[79,2]],
  silent: [[67,1.5],[69,.5],[67,1],[64,3],[67,1.5],[69,.5],[67,1],[64,3],[74,2],[74,1],[71,3],[72,2],[72,1],[67,3],[69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3]],
  wish: [[67,1],[72,1],[72,.5],[74,.5],[72,.5],[71,.5],[69,1],[69,1],[69,1],[74,1],[74,.5],[76,.5],[74,.5],[72,.5],[71,1],[67,1],[67,1],[76,1],[76,.5],[77,.5],[76,.5],[74,.5],[72,1],[69,1],[67,.5],[67,.5],[69,1],[74,1],[71,1],[72,3]],
  auld: [[67,1],[72,1.5],[72,.5],[72,1],[76,1],[74,1.5],[72,.5],[74,1],[76,1],[72,1.5],[72,.5],[76,1],[79,1],[81,3],[81,1],[79,1.5],[76,.5],[76,1],[72,1],[74,1.5],[72,.5],[74,1],[76,1],[72,1.5],[69,.5],[69,1],[67,1],[72,3]]
} as const;
export type Carol = keyof typeof tunes;
export type Sound = 'step'|'burst'|'candy'|'bell'|'fire'|'whistle'|'rail'|'drawer'|'tick'|'launch'|'firework';
export const lofiTracks = ['music','hearth','wind','rails','kettle'] as const;
export type LofiTrack = typeof lofiTracks[number];
export type LofiPreset = 'mute'|'focus'|'train'|'tea';
export type LofiLevels = Record<LofiTrack,number>;
const presets: Record<LofiPreset,LofiLevels> = {
  mute: { music:0, hearth:0, wind:0, rails:0, kettle:0 },
  focus: { music:22, hearth:72, wind:13, rails:0, kettle:0 },
  train: { music:18, hearth:0, wind:26, rails:66, kettle:0 },
  tea: { music:16, hearth:18, wind:24, rails:0, kettle:73 },
};
export function cleanLofiLevel(percent: unknown): number {
  return typeof percent === 'number' && Number.isFinite(percent) ? Math.round(Math.max(0,Math.min(100,percent))) : 0;
}
type AudioWindow = Window & {__kynvioAudioStream?: MediaStream};

export class HolidayAudio {
  private ctx?: AudioContext;
  private mix?: GainNode;
  private stream?: MediaStreamAudioDestinationNode;
  private noiseBuffer?: AudioBuffer;
  private levels: LofiLevels = { ...presets.mute };
  private gains = new Map<LofiTrack,GainNode>();
  private beds = new Map<LofiTrack,()=>void>();
  private nextRail = 0;
  private nextCrackle = 0;
  private voices = new Map<AudioScheduledSourceNode,()=>void>();
  private timer?: number;
  private song: Carol|null = null;
  private note = 0;
  private nextBeat = 0;
  private muted = false;
  private paused = false;
  private dead = false;
  private director: boolean;
  constructor(director = false) { this.director = director; }

  async unlock() {
    if (this.dead || this.paused) return;
    if (!this.ctx) {
      const ctx = this.ctx = new AudioContext();
      this.mix = ctx.createGain();
      this.mix.gain.value = this.muted ? 0 : .48;
      this.mix.connect(ctx.destination);
      for(const track of lofiTracks){
        const gain=ctx.createGain();
        gain.gain.value=this.levels[track]/100;
        gain.connect(this.mix);
        this.gains.set(track,gain);
      }
      if (this.director) {
        this.stream = ctx.createMediaStreamDestination();
        this.mix.connect(this.stream);
        (window as AudioWindow).__kynvioAudioStream = this.stream.stream;
      }
      const buffer = this.noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
    }
    if (this.ctx.state === 'suspended') await this.transition(false);
    if(this.dead||this.paused)return;
    for(const track of lofiTracks)this.updateBed(track);
    this.schedule();
  }
  getLevels(): LofiLevels { return {...this.levels}; }
  getCarol() { return this.song; }
  setLevel(track:LofiTrack, percent:number) {
    if(!lofiTracks.includes(track))return;
    const level=this.levels[track]=cleanLofiLevel(percent);
    if(track==='music' && level>0 && !this.song)this.song='silent';
    const gain=this.gains.get(track);
    if(gain && this.ctx)gain.gain.setTargetAtTime(level/100,this.ctx.currentTime,.06);
    this.updateBed(track);this.schedule();
  }
  setPreset(preset:LofiPreset) {
    if(!Object.hasOwn(presets,preset))return;
    for(const track of lofiTracks)this.setLevel(track,presets[preset][track]);
  }
  private updateBed(track:LofiTrack) {
    const ctx=this.ctx;
    if(!ctx || !this.noiseBuffer || this.dead || track==='rails' || track==='music')return;
    if(this.beds.has(track) || this.levels[track]===0)return;
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),trim=ctx.createGain();
    source.loop=true;
    if(track==='hearth'){
      // Pinking filter on a dedicated buffer, followed by a low-pass for the coal bed.
      const white=this.noiseBuffer.getChannelData(0),pink=ctx.createBuffer(1,white.length,ctx.sampleRate);
      const out=pink.getChannelData(0);
      let low=0,mid=0,high=0;
      for(let i=0;i<out.length;i++){
        low=.99765*low+.099046*white[i];mid=.963*mid+.2965164*white[i];high=.57*high+1.0526913*white[i];
        out[i]=(low+mid+high+.1848*white[i])*.15;
      }
      source.buffer=pink;filter.type='lowpass';filter.frequency.value=600;trim.gain.value=.5;
    }else{
      source.buffer=this.noiseBuffer;
      filter.type='bandpass';filter.Q.value=track==='wind'?.72:.95;
      filter.frequency.value=track==='wind'?600:2500;trim.gain.value=track==='wind'?.43:.14;
    }
    const lfo=ctx.createOscillator(),depth=ctx.createGain();
    lfo.frequency.value=track==='wind'?.063:track==='kettle'?.19:.28;
    depth.gain.value=track==='wind'?275:track==='kettle'?290:60;
    lfo.connect(depth).connect(filter.frequency);
    source.connect(filter).connect(trim).connect(this.gains.get(track)!);
    lfo.start();source.start();
    this.beds.set(track,()=>{
      source.stop();lfo.stop();
      for(const node of [lfo,depth,source,filter,trim])node.disconnect();
    });
  }
  setMuted(on: boolean) {
    this.muted = on;
    if (this.mix && this.ctx) this.mix.gain.setTargetAtTime(on ? 0 : .48,this.ctx.currentTime,.015);
  }
  setPaused(on: boolean) {
    this.paused = on;
    if (!this.ctx || this.dead) return;
    if (on)this.stopTimer();
    void this.transition(on);
  }
  private async transition(pause:boolean) {
    const ctx=this.ctx;
    if(!ctx||this.dead||ctx.state==='closed')return;
    try{
      if(pause)await ctx.suspend();else await ctx.resume();
    }catch(error){
      // Closing a context during unmount can reject its outstanding resume promise.
      if(!this.dead)throw error;
      return;
    }
    if(!pause && !this.dead && !this.paused)this.schedule();
  }
  music(song: Carol|null) {
    this.stopTimer();
    if(song!==null && !Object.hasOwn(tunes,song))return;
    this.song = song; this.note = 0; this.nextBeat = this.ctx?.currentTime ?? 0;
    this.setLevel('music',song===null?0:this.levels.music||65);
    this.schedule();
  }
  /** Each press selects the next tune; one further press winds down the music box. */
  toggleCarols(list:readonly Carol[]) {
    const current=this.song===null?-1:list.indexOf(this.song);
    this.music(list[current+1]??null);
  }
  isPlaying(){return this.song!==null && this.levels.music>0 && !this.muted && !this.dead && !this.paused;}
  private stopTimer() { window.clearTimeout(this.timer); this.timer = undefined; }
  private schedule() {
    if (!this.ctx || this.paused || this.dead || this.timer !== undefined) return;
    const clock = this.ctx.currentTime;
    this.nextBeat = Math.max(this.nextBeat,clock);
    if(this.levels.hearth>0 && this.nextCrackle<clock+.2){
      const at=Math.max(clock,this.nextCrackle);
      this.noise(1700+Math.random()*2600,460,.027+Math.random()*.05,.22,at,this.gains.get('hearth'));
      this.nextCrackle=at+.18+Math.random()*1.5;
    }
    if(this.levels.rails>0 && this.nextRail<clock+.2){
      const at=Math.max(clock,this.nextRail);
      for(const offset of [0,.105]){
        this.tone(74,36,.17,.20,'sine',at+offset,this.gains.get('rails'));
        this.noise(390,130,.10,.20,at+offset,this.gains.get('rails'));
      }
      this.nextRail=at+.86;
    }
    const score=this.song?tunes[this.song]:null;
    while (score && this.levels.music>0 && this.nextBeat < clock+.25) {
      const [pitch,duration] = score[this.note++ % score.length];
      const beat = this.song === 'silent' ? .54 : .38;
      const hz=440*2**((pitch-69)/12);
      this.tone(hz,hz,beat*duration+.65,.15,'sine',this.nextBeat,this.gains.get('music'));
      this.tone(hz*2.006,hz*2,beat*.9,.035,'sine',this.nextBeat,this.gains.get('music'));
      this.nextBeat += duration*beat;
    }
    if(!this.levels.music && !this.levels.hearth && !this.levels.rails)return;
    this.timer = window.setTimeout(()=>{this.timer=undefined; this.schedule();},120);
  }
  private route(source: AudioScheduledSourceNode, nodes: AudioNode[], start: number, length: number) {
    const release = () => {
      this.voices.delete(source);source.onended=null;
      source.disconnect(); for (const node of nodes) node.disconnect();
    };
    this.voices.set(source,release);source.onended=release;
    source.start(start);source.stop(start+length);
  }
  private tone(startHz: number, endHz: number, duration: number, level: number, type: OscillatorType, at: number, bus?:GainNode) {
    const ctx=this.ctx!;
    const source=ctx.createOscillator(), amp=ctx.createGain();
    source.type=type;
    source.frequency.setValueAtTime(startHz,at);
    source.frequency.exponentialRampToValueAtTime(endHz,at+duration);
    amp.gain.setValueAtTime(.0001,at);
    amp.gain.exponentialRampToValueAtTime(level,at+Math.min(.018,duration*.15));
    amp.gain.exponentialRampToValueAtTime(.0001,at+duration);
    source.connect(amp).connect(bus??this.mix!);
    this.route(source,[amp],at,duration);
  }
  private noise(low: number, high: number, duration: number, level: number, at: number, bus?:GainNode) {
    const ctx=this.ctx!, source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), amp=ctx.createGain();
    source.buffer=this.noiseBuffer!; source.loop=true;
    filter.type='bandpass'; filter.Q.value=.8;
    filter.frequency.setValueAtTime(low,at); filter.frequency.exponentialRampToValueAtTime(high,at+duration);
    amp.gain.setValueAtTime(level,at); amp.gain.exponentialRampToValueAtTime(.0001,at+duration);
    source.connect(filter).connect(amp).connect(bus??this.mix!);
    this.route(source,[filter,amp],at,duration);
  }
  playCandyCombo(count:number) {
    if(!this.ctx||this.paused||this.dead||this.muted)return;
    const pitches=[72,74,76,79,81,84,86,88];
    const midi=pitches[Math.min(pitches.length-1,Math.max(0,Math.floor(count)-1))];
    const hz=440*2**((midi-69)/12),at=this.ctx.currentTime;
    this.tone(hz,hz,.46,.25,'sine',at);
    this.tone(hz*2.001,hz*2,.24,.07,'sine',at+.009);
  }
  play(sound: Sound) {
    if (!this.ctx || this.dead || this.paused || this.muted) return;
    const t = this.ctx.currentTime;
    switch(sound) {
      case 'step': this.noise(450,120,.13,.28,t); this.tone(88,46,.12,.14,'sine',t); break;
      case 'burst': this.noise(3100,260,.45,.58,t); this.tone(130,48,.24,.23,'triangle',t); break;
      case 'candy': this.tone(1460,1425,.19,.22,'sine',t); this.tone(2460,2420,.14,.09,'sine',t+.018); break;
      case 'bell': for(const [ratio,gain] of [[1,.2],[2.41,.08],[3.15,.04],[5.24,.015]]) this.tone(590*ratio,588*ratio,1.6/ratio,gain,'sine',t); break;
      case 'fire': for(let i=0;i<6;i++) this.noise(800+Math.random()*3500,520,.08,.2,t+i*.075); break;
      case 'whistle': this.tone(350,403,1.15,.15,'triangle',t); this.tone(490,555,1.12,.13,'sine',t+.03); this.noise(2100,950,1.3,.2,t); break;
      case 'rail': for(const d of [0,.085,.41,.495]) this.noise(920,130,.12,.32,t+d); break;
      case 'drawer': this.noise(380,900,.36,.26,t); this.tone(82,40,.09,.2,'triangle',t+.34); break;
      case 'tick': this.noise(2800,1230,.035,.09,t); this.tone(1050,820,.042,.08,'triangle',t); break;
      case 'launch': this.tone(320,1760,.62,.12,'sine',t); this.noise(1300,3900,.55,.12,t); break;
      case 'firework': this.noise(2100,95,.95,.65,t); this.tone(110,38,.49,.35,'sine',t); break;
    }
  }
  dispose() {
    if (this.dead) return;
    this.dead=true; this.stopTimer();
    for (const [voice,release] of this.voices){voice.stop();release();}
    this.voices.clear();
    for(const stop of this.beds.values())stop();
    this.beds.clear();
    for(const gain of this.gains.values())gain.disconnect();
    this.gains.clear();
    const global=window as AudioWindow;
    if (this.stream && global.__kynvioAudioStream===this.stream.stream) delete global.__kynvioAudioStream;
    this.stream?.stream.getTracks().forEach(track=>track.stop());
    this.stream?.disconnect(); this.mix?.disconnect();
    if(this.ctx&&this.ctx.state!=='closed')void this.ctx.close();
    this.noiseBuffer=undefined;this.stream=undefined;this.mix=undefined;this.ctx=undefined;
  }
}
