'use strict';
const TAU = 2*Math.PI;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function rng(seed) {
  return ()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
}
// A two-velocity Kawai grand. Consecutive 2.6s slots have 100ms guards.
// Decode off the interaction path, without starting a live audio context.
const melody=[50,52,54,57,59,62,64,66,69,71,74];
const captions=['D3','E3','F♯3','A3','B3','D4','E4','F♯4','A4','B4','D5'];
let samples, padding=0;
async function prepare(){
  try{
    const bytes=await (await fetch('piano.mp3')).arrayBuffer();
    const Decoder=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    const decoder=new Decoder(1,1,24000);
    const bank=await decoder.decodeAudioData(bytes);
    const c=bank.getChannelData(0);
    let start=0;
    while(start<c.length && Math.abs(c[start])<.023)start++;
    padding=clamp(start/bank.sampleRate-.104,-.02,.09);
    samples=bank;
  }catch{/* A quiet synthesized hammer still plays if decoding is unavailable. */}
}
prepare();
let audio,mix,damp,suspendTimer,roomLevel;
const dice=rng((Date.now()^116992)>>>0);
function listen(){
  clearTimeout(suspendTimer);
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;
  try{
    if(!audio){
      audio=new AC();
      mix=audio.createGain();
      mix.gain.value=.77;
      const limit=audio.createDynamicsCompressor();
      limit.threshold.value=-13;limit.knee.value=10;
      limit.ratio.value=4;limit.attack.value=.004;limit.release.value=.29;
      damp=audio.createBiquadFilter();
      damp.Q.value=-4;damp.frequency.value=3600;
      mix.connect(damp).connect(limit).connect(audio.destination);
      const rand=rng(881), hz=audio.sampleRate;
      const ir=audio.createBuffer(2,Math.floor(hz*3.9),hz);
      for(let c=0;c<2;c++){
        const channel=ir.getChannelData(c);
        let memory=0;
        for(let i=Math.floor(.018*hz);i<channel.length;i++){
          memory=.78*memory+.22*(rand()-.5);
          channel[i]=memory*Math.exp(-i/(hz*.69))*(1-i/channel.length);
        }
      }
      const room=audio.createConvolver();
      room.buffer=ir;
      roomLevel=audio.createGain();roomLevel.gain.value=.41;
      damp.connect(room).connect(roomLevel).connect(limit);
      // A single soft reflection in the opposite channel.
      const delay=audio.createDelay(), reflection=audio.createGain();
      delay.delayTime.value=.343;reflection.gain.value=.095;
      damp.connect(delay).connect(reflection).connect(room);
    }
    if(audio.state!=='running')audio.resume().catch(()=>{});
  }catch{mix=null}
}
function sound(note,level,pan,delay=0,touch=.27,swell=false){
  if(!mix)return;
  const t=audio.currentTime+.005+delay;
  const channel=audio.createStereoPanner?audio.createStereoPanner():audio.createGain();
  if(channel.pan)channel.pan.value=clamp(pan,-.72,.72);
  const env=audio.createGain(),g=env.gain;
  env.connect(channel).connect(mix);
  const volume=level*(note<48?.81:note>71?1.06:1);
  const root=clamp(Math.round((note-42)/6),0,7);
  const rate=2**((note-42-6*root+(dice()-.5)*.034)/12);
  g.setValueAtTime(0,t);
  g.linearRampToValueAtTime(volume,t+(swell?.52:.006));
  g.setTargetAtTime(0,t+(swell?.61:.24+touch*.2),swell?.29:.45+touch*.27);
  if(samples){
    const hit=audio.createBufferSource();
    hit.buffer=samples;
    const bright=!swell && touch>.48+.13*dice();
    const offset=(root*2+Number(bright))*2.6+.09+padding+(swell?.24:0);
    hit.playbackRate.value=rate;
    hit.connect(env);
    hit.start(t,offset);
    hit.stop(t+(swell?2.19:2.43)/rate);
  }else{
    for(const [multiple,gain] of [[1,.26],[2.001,.07],[3.004,.025]]){
      const partial=audio.createOscillator(),weight=audio.createGain();
      partial.frequency.value=440*2**((note-69)/12)*multiple;
      weight.gain.value=gain;
      partial.connect(weight).connect(env);
      partial.start(t);partial.stop(t+3.7);
    }
  }
}
// A softly fingerpicked string, shared by all replies. Render each pitch
// once. Upper partials stretch very slightly and die out before the root.
const strings=new Map();
function stringBuffer(note){
  if(strings.has(note))return strings.get(note);
  const hz=24000,buf=audio.createBuffer(1,Math.floor(3.6*hz),hz);
  const wave=buf.getChannelData(0),freq=440*2**((note-69)/12),noise=rng(9184+note);
  for(let k=1;k<=19&&k*freq<10800;k++){
    const theta=TAU*freq*k*(1+.000015*k*k)/hz;
    const gain=Math.sin(.22*k*Math.PI)*Math.cos(.12*k*Math.PI)/k**1.27;
    const fall=Math.exp(-(1.08+.35*k+.016*k*k)/hz);
    const c=2*fall*Math.cos(theta),d=fall*fall;
    let b=gain*Math.sin(.17*k-theta)/fall,a=gain*Math.sin(.17*k);
    for(let i=0;i<wave.length;i++){
      wave[i]+=a;
      const next=c*a-d*b;b=a;a=next;
    }
  }
  let peak=.001,fuzz=0;
  for(let i=0;i<wave.length;i++){
    const sec=i/hz;
    fuzz=.55*fuzz+.45*(noise()-.5);
    wave[i]=(wave[i]+.11*fuzz*Math.exp(-sec*78))*(1-Math.exp(-sec*840))*clamp((3.6-sec)*4);
    peak=Math.max(peak,Math.abs(wave[i]));
  }
  for(let i=0;i<wave.length;i++)wave[i]/=peak;
  strings.set(note,buf);
  return buf;
}
function guitar(note,level,pan,bus){
  const src=audio.createBufferSource(),env=audio.createGain();
  src.buffer=stringBuffer(note);
  const t=audio.currentTime;
  src.playbackRate.setValueAtTime(1.004,t);
  src.playbackRate.setTargetAtTime(1,t+.005,.032);
  env.gain.value=level;
  if(audio.createStereoPanner){
    const side=audio.createStereoPanner();
    side.pan.value=pan;
    src.connect(env).connect(side).connect(bus);
  }else src.connect(env).connect(bus);
  src.start(t+.005);
}
// Open voicings share common tones with the melody. The answer to a phrase
// depends on the direction of the hand, the register and the previous bass.
const chords=[
  [38,45,54,61,64,69,76], [35,42,50,57,64,66,74],
  [43,50,54,59,62,69,76], [40,47,54,59,62,69,78],
  [45,52,55,59,62,66,76], [42,49,57,61,64,71,76],
  [43,50,57,61,66,71,74], [45,52,59,62,64,71,78]
];
const nextChord=[[2,1,5],[3,2,6],[0,4,5],[7,4,1],[0,1,5],[1,6,3],[7,0,3],[0,2,1]];
// Very slow, slightly detuned voices fill the space between piano attacks.
function bloom(notes,energy,pan){
  if(!mix)return;
  const t=audio.currentTime;
  for(let i=0;i<3;i++){
    const node=audio.createGain(),g=node.gain;
    const stereo=audio.createStereoPanner?audio.createStereoPanner():audio.createGain();
    if(stereo.pan)stereo.pan.value=pan*.55+(i-1)*.36;
    node.connect(stereo).connect(mix);
    g.setValueAtTime(0,t);
    g.linearRampToValueAtTime((.006+.009*energy)*(1-.19*i),t+.7+.19*i);
    g.exponentialRampToValueAtTime(.00003,t+6.2+i*.41);
    for(const detune of [-3.7,3.7]){
      const o=audio.createOscillator();
      o.frequency.value=440*2**((notes[i]-69+detune*.01)/12);
      o.connect(node);o.start(t);o.stop(t+7.2);
    }
  }
}
let chord=0,motif=[],released=-Infinity,answerTimers=[],answerBus;
function stopAnswer(){
  for(const timer of answerTimers)clearTimeout(timer);
  answerTimers=[];
  if(answerBus){
    answerBus.gain.setTargetAtTime(0,audio.currentTime,.09);
    answerBus=null;
  }
}
function begin(){
  // Nearby taps can make a single sentence before the guitar enters.
  if(performance.now()-released>650||answerBus)motif=[];
  stopAnswer();

  listen();
}
// Keep the rhythm and reverse the direction of each interval. The guitar
// walks back along the trail, resolving onto a tone of the current harmony.
function compose(call){
  const last=call[call.length-1],end=last.key;
  const steps=call.length===1?[last,last]:call.length===2?[...call,last]:call;
  let key=clamp(end+(end>=5?-2:2),2,8),delay=735;
  const landing=melody.map((n,i)=>i).filter(i=>i>=1&&i<=8&&
    chords[chord].slice(0,4).some(n=>(n-melody[i])%12===0));
  return steps.map((p,i)=>{
    const final=i===steps.length-1;
    const point=steps[steps.length-1-i];
    if(i){
      const prior=steps[i-1],interval=p.key-prior.key;
      const width=clamp(Math.round(interval*.84),-3,3);
      const move=width||((key>=5)?1:-1);
      let next=key-move;
      if(next<1||next>9)next=key+move;
      const beat=p.time-prior.time;
      delay+=beat?clamp(beat*1.12+95,265,1080):520;
      if(final){
        delay+=135;
        const choices=landing.filter(k=>k!==key);
        if(choices.length)next=choices.sort((a,b)=>Math.abs(a-next)-Math.abs(b-next))[0];
      }
      key=next;
    }
    return {delay:Math.round(delay),key,point,level:(.054+.06*p.touch)*(final?.84:1)};
  });
}
function answer(){
  released=performance.now();
  if(!mix||!motif.length||document.hidden)return;
  const bus=audio.createGain();
  bus.connect(mix);
  for(const note of compose(motif)){
    answerTimers.push(setTimeout(()=>{
      if(pointer!==null||document.hidden)return;
      answerBus=bus;
      const {key,point,level}=note;
      const pan=clamp(.84*(point.x-.5)+.13,-.52,.52);
      guitar(melody[key],level,pan,bus);

    },note.delay));
  }
}
function rest(){
  if(!audio)return;
  clearTimeout(suspendTimer);
  suspendTimer=setTimeout(()=>audio.suspend().catch(()=>{}),13000);
}

let activeKey=null,played=-Infinity,bassTime=-Infinity;
function playFrame(reel,index,pan,pressure,first){
  const now=performance.now();
  const {id,notes}=reels[reel];
  const key=notes[index];
  // Let the upper partials recede with the last glimpse of the sky.
  // The same filter carries the guitar reply after the hand lifts.
  const depth=id==='below'?.64+.045*index:id==='plunge'?clamp((index-5)/5):0;
  if(mix){
    damp.frequency.setTargetAtTime(3600*Math.pow(.16,depth),audio.currentTime,.085);
    roomLevel.gain.setTargetAtTime(.41+.19*depth,audio.currentTime,.15);
  }
  if(!mix||(!first&&(now-played<200||key===activeKey)))return;
  const touch=clamp(.23+pressure*.34);
  chord=reels[reel].chord;
  if(now-bassTime>3450){
    const c=chords[chord];
    bloom([c[0],c[2],c[4]],.24,0);
    sound(c[0],.068,-.17,.042,.21);
    bassTime=now;
  }
  sound(melody[key],.098+.116*touch,(pan-.5)*.82,0,touch,depth>.6);
  if(now-played>2100)motif=[];
  motif.push({key,x:pan,time:now,touch});
  if(motif.length>5)motif.shift();
  activeKey=key;played=now;
}

