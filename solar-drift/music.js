/* Solar Drift music: a generative lo-fi loop made live with Web Audio, so there is nothing to download.
   SolarMusic.create(context, destination) -> {schedule(until), mood(name), level(v), beat(time), chime(...), ...}
   It never repeats exactly: chords rotate through four progressions, drums drop in and out, and a
   small melody is rewritten every eight bars. */
const SolarMusic=(()=>{
'use strict';
const BPM=74, STEP=60/BPM/4, BAR=STEP*16;
const hz=n=>440*2**((n-69)/12);
// Each chord: bass note, then the notes the electric piano plays.
const SONGS=[
  [[41,[57,60,64,67]],[40,[55,59,62,67]],[38,[57,60,64,65]],[36,[55,59,62,64]]],
  [[45,[55,60,64,71]],[41,[57,60,64,69]],[36,[55,59,64,67]],[43,[57,59,62,66]]],
  [[38,[57,60,64,65]],[43,[57,59,64,65]],[36,[55,59,62,64]],[45,[55,61,64,70]]],
  [[41,[57,60,64,71]],[41,[56,60,63,67]],[36,[55,59,62,67]],[46,[57,60,62,65]]]
];
const SCALE=[72,74,76,79,81,84,86,88];
const MOODS={
  flight:{cut:2600,drums:.9,echo:.30},
  map:{cut:950,drums:.45,echo:.42},
  survey:{cut:1500,drums:.6,echo:.46},
  run:{cut:5200,drums:1.15,echo:.24},
  moon:{cut:1900,drums:.35,echo:.55},
  mars:{cut:3400,drums:1,echo:.34},
  earth:{cut:2800,drums:.75,echo:.4},
  ice:{cut:2100,drums:.45,echo:.62},
  fire:{cut:4200,drums:1.1,echo:.3},
  dark:{cut:1500,drums:.4,echo:.66},
  gas:{cut:2500,drums:.55,echo:.72},
  sun:{cut:5200,drums:1.2,echo:.34}
};
function create(ctx,destination,seed=Math.random()*1e9){
  const rand=()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296;};
  const gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;if(to)g.connect(to);return g;};
  const noise=(seconds,fn)=>{
    const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*seconds),ctx.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=fn(i,d.length);
    return b;
  };
  // Master: gentle tape saturation, a warm low-pass, then a limiter.
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-14;limiter.ratio.value=5;limiter.attack.value=.006;limiter.release.value=.22;
  const master=gain(.6,destination);limiter.connect(master);
  const tape=ctx.createWaveShaper(),curve=new Float32Array(1025);
  for(let i=0;i<1025;i++)curve[i]=Math.tanh((i/512-1)*1.5)/Math.tanh(1.5);
  tape.curve=curve;tape.connect(limiter);
  const drive=gain(.62,tape);
  const warm=ctx.createBiquadFilter();warm.type='lowpass';warm.frequency.value=2600;warm.Q.value=.4;warm.connect(drive);
  const drift=ctx.createOscillator(),driftDepth=gain(420,warm.frequency);
  drift.frequency.value=.045;drift.connect(driftDepth);drift.start();
  // Wow and flutter: one slow wobble shared by every tuned voice, in cents.
  const wow=ctx.createOscillator(),wobble=gain(9);wow.frequency.value=.42;wow.connect(wobble);wow.start();
  const flutter=ctx.createOscillator(),flutterDepth=gain(2.5,wobble);flutter.frequency.value=5.3;flutter.connect(flutterDepth);flutter.start();
  const bend=osc=>wobble.connect(osc.detune);
  // Keys run through a slow phaser (the swirly part), and duck when the kick lands.
  const duck=gain(1,warm),phaserMix=gain(1.5,duck),keys=gain(1);
  keys.connect(phaserMix);
  let stage=keys;
  const sweep=ctx.createOscillator();sweep.frequency.value=.085;sweep.start();
  for(const f of [320,620,1100,1900]){
    const all=ctx.createBiquadFilter();all.type='allpass';all.frequency.value=f;all.Q.value=.6;
    const depth=gain(f*.62,all.frequency);sweep.connect(depth);stage.connect(all);stage=all;
  }
  stage.connect(phaserMix);
  // Ping-pong echo and a soft made-up room.
  const send=gain(.3),left=ctx.createDelay(2),right=ctx.createDelay(2),feedback=gain(.42),dull=ctx.createBiquadFilter();
  left.delayTime.value=STEP*3;right.delayTime.value=STEP*3;dull.type='lowpass';dull.frequency.value=1700;
  const pan=p=>{const n=ctx.createStereoPanner?ctx.createStereoPanner():gain(1);if(n.pan)n.pan.value=p;n.connect(warm);return n;};
  send.connect(dull);dull.connect(left);left.connect(right);right.connect(feedback);feedback.connect(dull);
  left.connect(pan(-.75));right.connect(pan(.75));
  const room=ctx.createConvolver();
  const ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*2.4),ctx.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);let low=0;for(let i=0;i<d.length;i++){low+=.22*((rand()*2-1)-low);d[i]=low*(1-i/d.length)**3.2;}}
  room.buffer=ir;const roomSend=gain(.55,room);room.connect(warm);
  const wet=node=>{node.connect(send);node.connect(roomSend);};
  wet(keys);
  const drums=gain(.9,drive);
  const hiss=noise(1,()=>rand()*2-1);
  // Vinyl crackle: quiet hiss plus random pops, looped.
  const crackle=ctx.createBufferSource();
  crackle.buffer=noise(5.3,()=>{const r=rand();return (rand()*2-1)*.012+(r>.99985?(rand()*2-1)*.9:r>.9993?(rand()*2-1)*.18:0);});
  crackle.loop=true;
  const crackleTone=ctx.createBiquadFilter();crackleTone.type='bandpass';crackleTone.frequency.value=2300;crackleTone.Q.value=.35;
  crackle.connect(crackleTone);crackleTone.connect(gain(.34,drive));crackle.start();

  function key(note,t,duration,velocity,out=keys){
    // Two-operator electric piano: bright attack, mellow tail.
    const f=hz(note),carrier=ctx.createOscillator(),mod=ctx.createOscillator(),index=ctx.createGain(),amp=ctx.createGain();
    carrier.frequency.value=f;mod.frequency.value=f*2;bend(carrier);
    index.gain.setValueAtTime(f*1.5*velocity,t);index.gain.exponentialRampToValueAtTime(f*.06,t+.45);
    mod.connect(index);index.connect(carrier.frequency);
    amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(velocity*.16,t+.012);
    amp.gain.exponentialRampToValueAtTime(velocity*.06,t+duration*.55);amp.gain.exponentialRampToValueAtTime(.0004,t+duration+.5);
    carrier.connect(amp);amp.connect(out);
    carrier.start(t);mod.start(t);carrier.stop(t+duration+.55);mod.stop(t+duration+.55);
  }
  function pad(note,t,duration){
    const filter=ctx.createBiquadFilter(),amp=ctx.createGain();
    filter.type='lowpass';filter.frequency.setValueAtTime(260,t);filter.frequency.linearRampToValueAtTime(720,t+duration*.5);filter.frequency.linearRampToValueAtTime(260,t+duration);
    amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(.032,t+duration*.4);amp.gain.linearRampToValueAtTime(0,t+duration+.9);
    filter.connect(amp);amp.connect(keys);
    for(const cents of [-9,8]){
      const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=hz(note)*2**(cents/1200);bend(o);
      o.connect(filter);o.start(t);o.stop(t+duration+1);
    }
  }
  function bass(note,t,duration,velocity){
    const o=ctx.createOscillator(),sub=ctx.createOscillator(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
    o.type='triangle';o.frequency.value=hz(note);sub.frequency.value=hz(note);bend(o);bend(sub);
    filter.type='lowpass';filter.frequency.value=420;
    amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(.17*velocity,t+.02);
    amp.gain.exponentialRampToValueAtTime(.07*velocity,t+duration*.8);amp.gain.linearRampToValueAtTime(0,t+duration);
    o.connect(filter);sub.connect(filter);filter.connect(amp);amp.connect(warm);
    o.start(t);sub.start(t);o.stop(t+duration+.02);sub.stop(t+duration+.02);
  }
  function kick(t,velocity){
    const o=ctx.createOscillator(),amp=ctx.createGain();
    o.frequency.setValueAtTime(125,t);o.frequency.exponentialRampToValueAtTime(46,t+.09);
    amp.gain.setValueAtTime(.5*velocity,t);amp.gain.exponentialRampToValueAtTime(.001,t+.3);
    o.connect(amp);amp.connect(drums);o.start(t);o.stop(t+.32);
    duck.gain.setValueAtTime(.62,t);duck.gain.linearRampToValueAtTime(1,t+.26);
  }
  function hit(t,velocity,frequency,q,decay,type='bandpass'){
    const s=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
    s.buffer=hiss;filter.type=type;filter.frequency.value=frequency;filter.Q.value=q;
    amp.gain.setValueAtTime(velocity,t);amp.gain.exponentialRampToValueAtTime(.0008,t+decay);
    s.connect(filter);filter.connect(amp);amp.connect(drums);s.start(t,rand()*.6,decay+.03);
    return amp;
  }
  function snare(t,velocity){
    hit(t,.75*velocity,1750,.7,.17).connect(roomSend);
    const o=ctx.createOscillator(),amp=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(210,t);o.frequency.exponentialRampToValueAtTime(150,t+.08);
    amp.gain.setValueAtTime(.2*velocity,t);amp.gain.exponentialRampToValueAtTime(.001,t+.12);
    o.connect(amp);amp.connect(drums);o.start(t);o.stop(t+.14);
  }
  let step=0,origin=null,next=0,motif=[],song=0,mood='flight';
  function writeMotif(){
    motif=[];let at=2+Math.floor(rand()*4);
    for(const s of [0,3,6,10,14])if(rand()<.62){at=Math.max(0,Math.min(SCALE.length-1,at+Math.floor(rand()*5)-2));motif.push([s,SCALE[at]]);}
  }
  function play(t){
    const s=step%16,bar=Math.floor(step/16),phrase=Math.floor(bar/8),local=bar%8;
    if(step%128===0){song=phrase%SONGS.length;writeMotif();}
    const [root,notes]=SONGS[song][bar%4];
    const swung=t+(s%2?STEP*.3:0),human=()=>rand()*.012;
    const rest=phrase%4===3&&local<4, intro=bar<2;
    if(s===0){
      notes.forEach((n,i)=>key(n,t+i*.022+human(),BAR*.62,.62+rand()*.12));
      pad(root+12,t,BAR);pad(root+19,t,BAR);
      bass(root,t+.01,STEP*6,1);
    }
    if(s===10&&rand()<.75)notes.slice(1).forEach((n,i)=>key(n,swung+i*.016+human(),STEP*4,.38+rand()*.1));
    if(s===7&&rand()<.55)bass(root+(rand()<.5?12:7),swung,STEP*2,.6);
    if(s===10)bass(root,swung,STEP*4.5,.8);
    if(!intro&&!rest){
      if(s===0||s===10||(s===7&&rand()<.3))kick(swung,s===0?1:.8);
      if(s===4||s===12)snare(t+.014+human(),.9);
      if(s===15&&rand()<.18)snare(swung,.22);
      if(s%2===0||rand()<.22)hit(swung+human(),(s%4===2?.30:.17)*(.7+rand()*.5),7600,.5,s===14&&rand()<.3?.2:.045,'highpass');
    }else if(s%8===4)hit(t+human(),.05,7600,.5,.05,'highpass');
    if(local%2===1||phrase%2===1)for(const [at,n] of motif)if(at===s&&rand()<.86)key(n,swung+human(),STEP*3.5,.36+rand()*.16);
    if(s===8&&rand()<.10)key(SCALE[4+Math.floor(rand()*4)]+12,swung,STEP*6,.18);
  }
  return {
    bpm:BPM,
    // Book every note due before `until` (context time).
    schedule(until){
      if(origin===null||next<ctx.currentTime-.5){
        const start=ctx.currentTime+.08;
        origin=start-step*STEP;next=start;
      }
      while(next<until){play(next);step++;next+=STEP;}
    },
    mood(name){
      if(!MOODS[name]||name===mood&&this.set)return;
      mood=name;this.set=true;const m=MOODS[name],t=ctx.currentTime;
      warm.frequency.setTargetAtTime(m.cut,t,.7);drums.gain.setTargetAtTime(m.drums,t,.5);send.gain.setTargetAtTime(m.echo,t,.5);
    },
    level(v,fade=.25){master.gain.setTargetAtTime(v,ctx.currentTime,fade);},
    // 1 right on the beat, falling to 0 before the next one. Drives the visuals.
    beat(){
      if(origin===null||ctx.state!=='running')return 0;
      const b=(ctx.currentTime-origin)/(STEP*4);return b<0?0:(1-b%1)**2;
    },
    // Notes from the chord that is playing, so game sounds stay in tune.
    tone(i){
      const notes=SONGS[song][Math.floor(Math.max(0,step-1)/16)%4][1];
      return notes[i%notes.length]+12+12*Math.floor(i/notes.length);
    }
  };
}
return {create,hz};
})();
