/* Solar Drift: the song for each run, written as notes and played live with Web Audio. Nothing is downloaded.

   TRACKS[kind].write(S, I) returns the notes for one sixteenth-step: [[voice, delay in steps, ...settings], ...]
     S  where we are: {name: section, s: step in the section, bar, b: step in the bar, u: 0-1 through the section, level}
     I  what the run is like: {full: 0-1 from speed, tense: last shield}
   It is a pure function, so the course, the lights and the sound all read the same notes, even with music off.

   Conductor plays those notes. The run owns the clock (run.pos, in steps); the sound follows it. */
'use strict';
const songHz=n=>440*2**((n-69)/12);
const HIGH=new Set(['arp','bell','lead','xylo','kazoo','clang']), LOW=new Set(['bass','reese','wob','tuba','sub']);
// Repeatable random numbers for patterns: the same inputs always give the same answer.
const songDice=(a,b=0)=>{const v=Math.sin(a*127.1+b*311.7+74.7)*43758.5453;return v-Math.floor(v);};
const hits=(pattern,b)=>pattern[b%pattern.length]!=='.';

const TRACKS={
  /* ---- Driving synthwave in A minor. Sections follow the place on the course. ---- */
  'saturn-sprint':{
    title:'Perihelion Drive',style:'Synthwave',bpm:112,count:8,
    mix:{level:.70,drums:.95,bass:.55,keys:1.9,room:.34,echo:.30,duck:.5,drive:1.2},
    chords:[[57,60,64,71],[53,57,60,64],[60,64,67,71],[55,59,62,69]],roots:[33,29,36,31],
    write(S,I){
      const n=[],e=(...x)=>n.push(x),{name,s,b,bar,u}=S,up=name==='finale'||name==='finish'?2:0;
      const c=TRACKS['saturn-sprint'].chords[bar%4].map(k=>k+up),root=TRACKS['saturn-sprint'].roots[bar%4]+up,f=I.full;
      if(name==='count'){if(b%4===0)e('kick',0,.7,150,48,.2);e('bass',0,root+(s%2?12:0),.8,.35,260);return n;}
      if(name==='finish'){
        if(s===0){e('impact',0,1);e('kick',0,1,160,42,.5);[47,59,63,66,71,75].forEach(k=>e('saw',0,k,26,.12,3200));e('bass',0,35,24,.9,900);}
        if(s<16)e('arp',0,[71,75,78,83,87,90,95,99][s%8],2.4,.32*(1-s/18),5200);
        if(s===4||s===8)e('snare',0,.7,1);
        return n;
      }
      const drop=name==='drop'||name==='finale',build=name==='build';
      // Drums: four on the floor, big gated snare.
      const openAir=build&&u>.9;
      if(b%4===0&&!openAir&&(name!=='launch'||b%8===0||u>.5))e('kick',0,drop?1:.85,155,46,.26);
      if((b===4||b===12)&&name!=='launch'&&!openAir)e('snare',0,drop?1:.75,1);
      if(build&&u>.45&&(u>.75||s%2===0)&&!openAir)e('snare',0,.16+.42*u,0);
      if(b%4===2)e('hat',0,name==='launch'?.12:.26,.09);
      if((f>.45||drop)&&b%2===1)e('hat',0,.10+.08*f,.03);
      if(name==='finale'&&bar%2===1&&b>=12)e('tom',0,.7,[190,160,130,105][b-12]);
      // Rolling octave bass, opening up with speed.
      const cut=name==='launch'?240+500*u:build?420+1900*u*u:drop?1100+1500*f:520+900*f;
      if(name!=='launch'||s%2===0||u>.5)if(b%4!==0||drop)e('bass',0,root+(hits('..x...x...x..xx.',b)?12:0),.82,drop?.78:.6,cut);
      if(openAir&&s%2===0)e('rise',0,u,.5);else if(build&&u>.3)e('rise',0,u,.22+.2*u);
      if(b===0&&!drop)e('pad',0,c,16,name==='launch'?.5:.42,600+1400*u);
      if(b===0&&drop)c.forEach(k=>e('saw',0,k,15,.066,1500+2200*f));
      if(drop&&hits('x..x..x.....x.x.',b))c.slice(0,3).forEach(k=>e('saw',0,k+12,1.1,.06,3600));
      // The faster you fly, the more there is: arpeggio, then its echo, then the harmony.
      if((name!=='launch'&&f>.12)||drop){const k=c[[0,1,2,3,2,1,2,3][s%8]]+12+(s%16>7?12:0);e('arp',0,k,1.3,.13+.14*f,1400+3600*f);}
      if(drop||name==='verse'&&u>.5){
        const tune=[[0,76,3],[3,74,3],[6,72,2],[8,71,4],[12,72,2],[14,74,2],[16,72,3],[19,71,3],[22,69,2],[24,67,6],[30,69,2],
          [32,76,3],[35,79,3],[38,76,2],[40,74,4],[44,72,2],[46,74,2],[48,74,3],[51,71,3],[54,74,2],[56,79,8]].find(t=>t[0]===s%64);
        if(tune&&(drop||tune[2]>2)){e('lead',0,tune[1]+up,tune[2]*.92,drop?.30:.15,2200+2400*f);if(drop&&f>.5)e('lead',0,tune[1]+up-5,tune[2]*.92,.11,2200);}
      }
      if(s===0&&drop){e('impact',0,1);e('crash',0,.8);}
      return n;
    }
  },
  /* ---- Drum and bass in minor. Every drop gets its own key, break and bassline. ---- */
  'asteroid-run':{
    title:'Break Belt',style:'Drum and bass',bpm:174,count:8,
    mix:{level:.80,drums:1.05,bass:.62,keys:1.7,room:.26,echo:.34,duck:.62,drive:1.5},
    write(S,I){
      const n=[],e=(...x)=>n.push(x),{name,s,b,bar,u,level:L}=S;
      const root=[41,44,39,46,43,37][L%6],scale=[0,2,3,5,7,8,10],deg=(i,o=0)=>root+12*o+scale[((i%7)+7)%7]+12*Math.floor(i/7);
      if(name==='count'){if(b%8===0)e('hat',0,.3,.05);if(b===0)e('reese',0,root-12,15,.4,160,600,.2);return n;}
      if(name==='finish'){if(s===0){e('impact',0,1);e('reese',0,root-12,14,.6,900,140,0);}return n;}
      // Last shield: pads go, a heartbeat and a slow siren come in.
      if(I.tense){if(b===0||b===3)e('heart',0,.95);if(b===0)e('siren',0,root+(bar%2?25:24),14,.11);}
      const K=['x.........x.....','x.....x...x.....','x..x......x.....','x.........x..x..','x.x.......x.....'][L%5];
      const G=['.......x.x.....x','......x..x....x.','.x.....x.x.....x','...x...x..x....x'][Math.floor(songDice(L,3)*4)];
      if(name==='calm'){
        if(b===0&&bar%2===0&&!I.tense){const m=bar%4?5:0;e('pad',0,[deg(m,1),deg(m+2,1),deg(m+4,1),deg(m+6,1),deg(m+8,1)],31,.55,700+1500*u);}
        if(b===0&&bar%2===0)e('sub',0,deg(bar%4?5:0,-1),28,.55);
        const bells=[0,4,2,7,4,9,6,4];if(s%3===0&&s%32<27)e('bell',0,deg(bells[(s/3+L*3)%8],2),5,.20);
        if(b%4===2)e('hat',0,.12+.1*u,.04);
        if(u>.5||L>0&&u>.25){if(hits(K,b))e('kick',0,.6,150,48,.16);if(b===4||b===12)e('snare',0,.32,2);}
        return n;
      }
      if(name==='build'){
        const last=S.bars-1-bar;
        if(last===0&&b>=12){if(b===12)e('stop',0,deg(0,1));return n;}
        const every=u<.25?4:u<.55?2:1;if(s%every===0)e('snare',0,.22+.5*u,2,1+u*.6);
        if(b%8===0)e('kick',0,.8,150,48,.16);
        if(b%2===0)e('bass',0,deg(0)+Math.floor(u*12),1.4,.4,300+2600*u*u);
        e('rise',0,u,.24+.3*u);
        if(b===0&&!I.tense)e('pad',0,[deg(0,1),deg(2,1),deg(4,1)],15,.35,800+3000*u);
        if(s%2===0)e('bell',0,deg([0,2,4,7][(s/2)%4]+Math.floor(u*4),2),2,.10+.12*u);
        return n;
      }
      // The drop.
      const fill=bar%4===3&&b>=10;
      if(s===0){e('impact',0,1);e('crash',0,.8);}
      if(hits(K,b)&&!fill)e('kick',0,1,165,50,.17);
      if(b===4||b===12)e('snare',0,1,2);
      else if(fill&&(b%2===0||L>1))e('snare',0,.5,2,1+(b-10)*.07);
      else if(hits(G,b))e('snare',0,.20,2,1.08);
      if(s%2===0)e('hat',0,s%4===2?.30:.17,.035);else if(L>0)e('hat',0,.09,.02);
      if(L>1&&b%4===2)e('crash',0,.13);
      const half=bar%4,line=[0,0,-2,2][half];
      if(L%4===0){if(hits('x.....x...x.....',b))e('reese',0,deg(line+(b===10?1:0),-1),b===10?5.5:b?3.6:5.6,.80,320,1500+I.full*900,.5);}
      else if(L%4===1){if(b%2===0&&b!==4&&b!==12)e('wob',0,deg(line+(b>9?2:0),-1),1.9,.66,[3,1.5,0,2,4,3,0,6][b/2]||3,2300);}
      else if(L%4===2){if(hits('x..x..x...x.x.x.',b))e('wob',0,deg(line+[0,0,0,3,0,0,4,0,0,0,2,0,-1,0,0,0][b],-1),1.2,.72,1,3200);}
      else if(b!==4&&b!==12)e('bass',0,deg(line,0)+(songDice(b,L)<.3?12:songDice(b,L)>.85?3:0)-12,.9,.6,500+2600*Math.abs(Math.sin(s*.11)));
      if(b===0)e('sub',0,deg(line,-1),12,.42);
      if(hits(['x.....x.....x...','..x..x....x..x..','x...........x.x.'][L%3],b)&&bar%2===1)[0,2,4].forEach(i=>e('saw',0,deg(i+line,2),1.3,.07,3400));
      if(bar>=4&&s%2===0){const k=[7,9,11,9,7,4,6,4,7,9,12,11,9,7,6,2];if(songDice(s%32,L)<.62)e('bell',0,deg(k[(s/2+L*5)%16],1),3,.17);}
      return n;
    }
  },
  /* ---- Heavy and urgent: half-time, growling bass, alarms and scrap metal. ---- */
  shower:{
    title:'Iron Rain',style:'Heavy bass',bpm:140,count:4,
    mix:{level:.46,drums:1.0,bass:.66,keys:1.35,room:.40,echo:.12,duck:.5,drive:2.6},
    write(S,I){
      const n=[],e=(...x)=>n.push(x),{name,s,b,bar,u}=S,D=26;
      if(name==='count'){if(b%4===0)e('siren',0,62,3,.16);if(b%2===0)e('tom',0,.6,82);return n;}
      if(name==='finish'){if(s===0){e('impact',0,1);e('wob',0,D,12,.8,.5,900);e('clang',0,310,.5);}return n;}
      if(name==='build'){
        e('tom',0,(s%4===0?.95:s%2===0?.55:u>.6?.45:0),[74,98,74,82][Math.floor(s/4)%4]);
        if(b%8===0)e('kick',0,1,140,38,.3);
        if(b%8===0)e('siren',0,62+(bar*2)+(b?1:0),7,.15+.06*u);
        if(u>.35)e('snare',0,.18+.5*u,3,1+u*.5);
        e('rise',0,u,.3+.34*u);if(b===0)e('wob',0,D,15,.4,.5,300+700*u);
        return n;
      }
      if(s===0){e('impact',0,1);e('crash',0,1);}
      if(hits(bar%2?'x.....x...x..x..':'x..x......x.....',b))e('kick',0,1.1,150,36,.34);
      if(b===8)e('snare',0,1.2,3);if(bar%2===1&&b>12)e('snare',0,.5,3,1.2);
      if(b%4===2)e('hat',0,.3,.05);
      const rate=[[2,3,1,6],[4,4,1.5,3],[1,6,2,8],[3,3,6,6]][bar%4][Math.floor(b/4)],note=D+[0,0,1,-2][bar%4]+(b>=12?[0,3,6,1][bar%4]:0);
      if(b%4===0&&b!==8)e('wob',0,note,b===4?3.4:3.8,1,rate,2700);else if(b===10)e('wob',0,note+12,1.8,.8,rate,3600);
      if(b%4===0)e('sub',0,note,3.2,.45);
      if(hits('...x..x....x..x.',b))e('clang',0,[233,311,277,415][(b+bar)%4],.34);
      if(b===0&&bar%2===0)[50,51,57].forEach(k=>e('saw',0,k,3,.12,1900));
      if(b===4||b===12)e('siren',0,b===4?74:73,3,.08);
      return n;
    }
  },
  /* ---- Goofy and bouncy: tuba, toy xylophone, kazoo, slide whistles and boings. In F major. ---- */
  junk:{
    title:'Wobble Cargo',style:'Space polka',bpm:128,count:4,
    mix:{level:.60,drums:.9,bass:.62,keys:1.7,room:.20,echo:.10,duck:.15,drive:1},
    write(S,I){
      const n=[],e=(...x)=>n.push(x),{name,s,b,bar,u}=S;
      const chord=[[65,69,72],[70,74,77],[67,70,76],[65,69,72]][bar%4],root=[41,46,36,41][bar%4],lazy=s%2?.28:0;
      if(name==='count'){if(b%4===0)e('wood',0,.6,s===0?900:1200);return n;}
      if(name==='finish'){if(s===0){e('tuba',0,41,3,1);[65,69,72,77].forEach(k=>e('pluck',0,k,3,.22));e('crash',0,.4);}if(s===4)e('boing',0,.6);if(s===8){e('tuba',0,29,4,1);e('wood',0,.7,900);}return n;}
      const drop=name==='drop';
      if(b%8===0)e('tuba',0,root,3,.95);if(b%8===4)e('tuba',0,root-5+(bar%4===2?12:0),3,.85);
      if(drop&&b===14)e('tuba',0,root+(bar%2?2:-1),1.6,.7);
      if(b%4===2)chord.forEach(k=>e('pluck',0,k,1.1,.16));
      if(b%4===0)e('kick',0,drop?.9:.55,120,58,.16);
      if(drop&&b%8===4)e('clap',0,.6);
      if(b%2===0)e('wood',lazy,b%4?.16:.28,b%8===6?1500:1050);else if(drop)e('hat',lazy,.10,.03);
      const tune=['5.3.1.3.5.5.5...','6.4.2.4.6.6.8...','7.5.4.2.4.5.7.9.','8.5.3.5.1...1...'][bar%4][b];
      const notes=[0,65,67,69,70,72,74,76,77,79];
      if(tune&&tune!=='.'){const k=notes[+tune];e('xylo',0,k+12,1.8,drop?.28:.34);if(drop)e('kazoo',0,k,1.7,.22);}
      if(!drop&&S.bars-1===bar&&b===4)e('whistle',0,600,1900,11,.16);
      if(drop&&s===0){e('crash',0,.5);e('boing',0,.5);}
      if(drop&&bar%2===1&&b===12)e('boing',0,.45);
      if(drop&&bar%4===2&&b===8)e('whistle',0,1700,700,5,.12);
      return n;
    }
  }
};

/* ---- the instruments ---- */
const songBuffers=new WeakMap();
function buffersFor(ctx){
  if(songBuffers.has(ctx))return songBuffers.get(ctx);
  const make=(seconds,channels,fill)=>{const b=ctx.createBuffer(channels,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate);for(let c=0;c<channels;c++)fill(b.getChannelData(c));return b;};
  const set={
    noise:make(2,1,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}),
    room:make(1.5,2,d=>{let low=0;for(let i=0;i<d.length;i++){low+=.35*(Math.random()*2-1-low);d[i]=low*(1-i/d.length)**2.6;}})
  };
  songBuffers.set(ctx,set);return set;
}
function makeStage(ctx,destination,track){
  const mix=track.mix,{noise,room}=buffersFor(ctx);
  const gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;if(to)g.connect(to);return g;};
  const out=gain(0,destination),limit=ctx.createDynamicsCompressor(),tone=ctx.createBiquadFilter();
  limit.threshold.value=-13;limit.ratio.value=7;limit.attack.value=.003;limit.release.value=.14;limit.connect(out);
  tone.type='lowpass';tone.frequency.value=18000;tone.Q.value=.6;tone.connect(limit);
  const drums=gain(mix.drums,tone),duck=gain(1,tone),keys=gain(mix.keys,duck),bassOut=gain(mix.bass,duck);
  const dirt=ctx.createWaveShaper(),curve=new Float32Array(513);
  for(let i=0;i<513;i++)curve[i]=Math.tanh((i/256-1)*mix.drive)/Math.tanh(mix.drive);
  dirt.curve=curve;dirt.connect(bassOut);
  const verb=ctx.createConvolver();verb.buffer=room;const wet=gain(mix.room,verb);verb.connect(gain(1.5,tone));
  const step=60/track.bpm/4,delay=ctx.createDelay(1.5),back=gain(.38),echo=gain(mix.echo,delay);
  delay.delayTime.value=step*3;delay.connect(back);back.connect(delay);delay.connect(gain(.8,duck));
  // One note: an oscillator or noise burst, through an optional filter, with a quick attack and a decay.
  const shape=(t,attack,peak,length,to)=>{const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(Math.max(.0002,peak),t+attack);g.gain.exponentialRampToValueAtTime(.0004,t+attack+length);g.connect(to);return g;};
  const hold=(t,attack,peak,length,release,to)=>{const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+attack);g.gain.setValueAtTime(peak,t+Math.max(attack,length));g.gain.linearRampToValueAtTime(0,t+Math.max(attack,length)+release);g.connect(to);return g;};
  const osc=(type,f,t,length,to,cents=0)=>{const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(cents)o.detune.value=cents;o.connect(to);o.start(t);o.stop(t+length);return o;};
  const filter=(type,f,q,to)=>{const x=ctx.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;x.connect(to);return x;};
  const hiss=(t,length,to,rate=1)=>{const s=ctx.createBufferSource();s.buffer=noise;s.loop=true;s.playbackRate.value=rate;s.connect(to);s.start(t,Math.random()*1.5);s.stop(t+length);return s;};
  const V={
    kick(t,v,from,to,length){const o=osc('sine',from,t,length+.05,shape(t,.002,v*.72,length,drums));o.frequency.exponentialRampToValueAtTime(to,t+.07);
      hiss(t,.02,filter('highpass',2500,.5,shape(t,.001,v*.34,.018,drums)));
      duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(1-mix.duck*Math.min(1,v),t);duck.gain.linearRampToValueAtTime(1,t+Math.min(.2,step*3));},
    // kinds: 0 roll, 1 gated synthwave, 2 tight break, 3 heavy
    snare(t,v,kind,pitch=1){const long=[.10,.19,.12,.30][kind],g=shape(t,.001,v*[.55,.80,.85,1.0][kind],long,drums);
      hiss(t,long+.03,filter('bandpass',[2400,1700,2900,1500][kind]*pitch,[.5,.35,.6,.3][kind],g));
      const o=osc('triangle',[230,190,245,165][kind]*pitch,t,.16,shape(t,.001,v*.5,[.06,.1,.08,.15][kind],drums));o.frequency.exponentialRampToValueAtTime([170,130,175,95][kind]*pitch,t+.08);
      if(kind===1||kind===3)g.connect(wet);},
    hat(t,v,length){hiss(t,length+.03,filter('highpass',8200,.7,shape(t,.001,v*1.5,length,drums)),1.4);},
    tom(t,v,f){if(!v)return;const o=osc('sine',f*1.7,t,.34,shape(t,.002,v*.8,.28,drums));o.frequency.exponentialRampToValueAtTime(f,t+.09);const g=shape(t,.001,v*.22,.05,drums);hiss(t,.07,filter('bandpass',900,.6,g));},
    clap(t,v){for(const d of [0,.012,.026])hiss(t+d,.12,filter('bandpass',1500,.8,shape(t+d,.001,v*.5,d>.02?.1:.015,drums)));},
    wood(t,v,f){osc('sine',f,t,.07,shape(t,.001,v*.5,.045,drums));osc('triangle',f*1.5,t,.05,shape(t,.001,v*.2,.025,drums));},
    crash(t,v){const g=shape(t,.002,v*.34,1.1,drums);hiss(t,1.2,filter('highpass',5200,.4,g),1.2);g.connect(wet);},
    impact(t,v){const o=osc('sine',120,t,1.5,shape(t,.003,v*.85,1.3,drums));o.frequency.exponentialRampToValueAtTime(30,t+.7);const g=shape(t,.002,v*.45,.8,drums),f=filter('lowpass',5000,.5,g);f.frequency.setValueAtTime(6000,t);f.frequency.exponentialRampToValueAtTime(200,t+.8);hiss(t,.9,f);g.connect(wet);},
    heart(t,v){const o=osc('sine',75,t,.26,shape(t,.004,v*.8,.2,drums));o.frequency.exponentialRampToValueAtTime(42,t+.12);},
    rise(t,u,v){const length=step*1.3,g=shape(t,.006,v*.30,length,keys);hiss(t,length+.05,filter('bandpass',400+6500*u*u,1.3,g));osc('sawtooth',songHz(45+24*u),t,length,filter('lowpass',600+3500*u,2,shape(t,.005,v*.10,length*.8,keys)));},
    bass(t,n,length,v,cut){const d=length*step,f=filter('lowpass',cut,7,hold(t,.004,v*.42,d,.02,dirt));f.frequency.setValueAtTime(Math.min(9000,cut*2.4),t);f.frequency.exponentialRampToValueAtTime(Math.max(90,cut*.6),t+d);osc('sawtooth',songHz(n),t,d+.04,f,-5);osc('square',songHz(n),t,d+.04,f,6);},
    sub(t,n,length,v){osc('sine',songHz(n),t,length*step+.1,hold(t,.02,v*.5,length*step,.07,bassOut));},
    reese(t,n,length,v,low,high,wander){const d=length*step,f=filter('lowpass',low,3,hold(t,.02,v*.36,d,.05,dirt));f.frequency.setValueAtTime(low,t);f.frequency.linearRampToValueAtTime(high,t+d*wander+.02);f.frequency.linearRampToValueAtTime(low,t+d+.03);for(const c of [-19,0,17])osc('sawtooth',songHz(n+12),t,d+.08,f,c);osc('sine',songHz(n),t,d+.08,hold(t,.01,v*.42,d,.05,bassOut));},
    wob(t,n,length,v,rate,top){const d=length*step,f=filter('lowpass',top*.45+120,9,hold(t,.006,v*.38,d,.03,dirt));const depth=gain(top*.45,f.frequency);osc('sine',rate/(step*4),t,d+.05,depth);osc('sawtooth',songHz(n+12),t,d+.05,f,-9);osc('square',songHz(n+12),t,d+.05,f,8);osc('sine',songHz(n),t,d+.05,hold(t,.008,v*.36,d,.03,bassOut));},
    tuba(t,n,length,v){const d=length*step,f=filter('lowpass',420,1.2,hold(t,.025,v*.6,d*.8,.06,bassOut));f.frequency.setValueAtTime(260,t);f.frequency.linearRampToValueAtTime(760,t+.05);f.frequency.linearRampToValueAtTime(330,t+d);const o=osc('sawtooth',songHz(n)*.94,t,d+.1,f);o.frequency.linearRampToValueAtTime(songHz(n),t+.045);osc('sine',songHz(n),t,d+.1,f);},
    saw(t,n,length,v,cut){const d=length*step,g=hold(t,.008,v*.62,d,.12,keys),f=filter('lowpass',cut,.8,g);f.frequency.setValueAtTime(cut,t);f.frequency.exponentialRampToValueAtTime(Math.max(300,cut*.45),t+d+.1);for(const c of [-13,11])osc('sawtooth',songHz(n),t,d+.14,f,c);g.connect(wet);},
    pad(t,notes,length,v,cut){const d=length*step,g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.13,t+d*.3);g.gain.setValueAtTime(v*.13,t+d*.75);g.gain.linearRampToValueAtTime(0,t+d+.3);g.connect(keys);g.connect(wet);const f=filter('lowpass',cut,.5,g);for(const [i,n] of notes.entries())osc(i%2?'triangle':'sawtooth',songHz(n),t,d+.35,f,i%2?7:-7);},
    arp(t,n,length,v,cut){const d=length*step,g=shape(t,.003,v*.62,d,keys),f=filter('lowpass',cut,4,g);f.frequency.setValueAtTime(cut*1.5,t);f.frequency.exponentialRampToValueAtTime(cut*.4,t+d);osc('square',songHz(n),t,d+.02,f);g.connect(echo);},
    lead(t,n,length,v,cut){const d=length*step,g=hold(t,.012,v*.5,d,.09,keys),f=filter('lowpass',cut,1.5,g),shake=gain(songHz(n)*.006);osc('sine',5.6,t,d+.1,shake);for(const c of [-6,6]){const o=osc('sawtooth',songHz(n)*.97,t,d+.1,f,c);o.frequency.linearRampToValueAtTime(songHz(n),t+.035);shake.connect(o.frequency);}g.connect(echo);g.connect(wet);},
    bell(t,n,length,v){const d=length*step,g=shape(t,.002,v*.8,d+.12,keys),depth=ctx.createGain();depth.gain.setValueAtTime(songHz(n)*2.2,t);depth.gain.exponentialRampToValueAtTime(songHz(n)*.05,t+d);const o=osc('sine',songHz(n),t,d+.2,g);osc('sine',songHz(n)*3.01,t,d+.2,depth);depth.connect(o.frequency);g.connect(echo);},
    clang(t,f,v){const g=shape(t,.001,v*.5,.28,keys);for(const [k,a] of [[1,1],[1.483,.7],[2.17,.6],[2.91,.4]])osc('square',f*k,t,.32,gain(a*.3,g));g.connect(wet);},
    siren(t,n,length,v){const d=length*step,o=osc('square',songHz(n),t,d+.1,filter('bandpass',songHz(n)*1.5,1.2,hold(t,.05,v*.75,d,.06,keys)));o.frequency.linearRampToValueAtTime(songHz(n+1.5),t+d/2);o.frequency.linearRampToValueAtTime(songHz(n),t+d);},
    pluck(t,n,length,v){const g=shape(t,.002,v*.9,length*step+.04,keys);osc('triangle',songHz(n),t,.5,g);osc('square',songHz(n),t,.5,filter('lowpass',1900,1,gain(.22,g)));g.connect(wet);},
    xylo(t,n,length,v){osc('sine',songHz(n),t,.4,shape(t,.001,v*.85,.22,keys));osc('sine',songHz(n)*3.93,t,.12,shape(t,.001,v*.35,.06,keys));},
    kazoo(t,n,length,v){const d=length*step,g=hold(t,.02,v*.42,d*.85,.04,keys),f=filter('bandpass',1250,1.1,g),o=osc('sawtooth',songHz(n)*.96,t,d+.08,f),shake=gain(songHz(n)*.014);o.frequency.linearRampToValueAtTime(songHz(n),t+.05);osc('sine',7,t,d+.08,shake);shake.connect(o.frequency);osc('square',songHz(n),t,d+.08,gain(.35,f),14);},
    whistle(t,from,to,length,v){const d=length*step,o=osc('sine',from,t,d+.08,hold(t,.03,v,d,.05,keys));o.frequency.exponentialRampToValueAtTime(to,t+d);const shake=gain(18,o.frequency);osc('sine',8,t,d+.08,shake);},
    boing(t,v){const o=osc('triangle',170,t,.55,shape(t,.003,v*.7,.5,keys)),shake=gain(90,o.frequency),w=osc('sine',26,t,.55,shake);w.frequency.linearRampToValueAtTime(9,t+.5);o.frequency.exponentialRampToValueAtTime(95,t+.5);shake.gain.setValueAtTime(90,t);shake.gain.linearRampToValueAtTime(8,t+.5);},
    stop(t,n){const g=shape(t,.002,.5,step*3.4,keys),o=osc('sawtooth',songHz(n),t,step*4,filter('lowpass',2600,2,g));o.frequency.exponentialRampToValueAtTime(40,t+step*3.4);}
  };
  return {
    step,out,
    play(t,notes){for(const [voice,late,...rest] of notes)V[voice]?.(t+late*step,...rest);},
    level(v,fade){out.gain.cancelScheduledValues(ctx.currentTime);out.gain.setTargetAtTime(v,ctx.currentTime,fade);},
    // The power-down when you run out of shields.
    die(){const t=ctx.currentTime;tone.frequency.cancelScheduledValues(t);tone.frequency.setValueAtTime(7000,t);tone.frequency.exponentialRampToValueAtTime(90,t+1.1);out.gain.setTargetAtTime(0,t+.5,.3);},
    close(fade=.08){out.gain.cancelScheduledValues(ctx.currentTime);out.gain.setTargetAtTime(0,ctx.currentTime,fade/3);setTimeout(()=>{try{out.disconnect();}catch{}},fade*1000+250);}
  };
}

/* ---- keeping sound and course together ---- */
const Conductor={
  stage:null,next:0,at:null,log:null,   // log: tests can collect [step, audio time] here
  wanted(){return mode==='run'&&run&&ship.music&&audio&&audio.context.state==='running'&&!run.paused&&!run.silent&&!run.shown;},
  // Where the song is right now, including the moments since the last drawn frame.
  position(){return run.pos+clamp((performance.now()-run.stamp)/1000,0,.1)*run.rate/run.step;},
  tick(){
    if(!this.wanted()){if(this.stage)this.stop(run&&run.shown?1.2:.12);return;}
    if(run.dying)return;
    const ctx=audio.context,now=ctx.currentTime,pos=this.position(),heard=clamp(ctx.outputLatency||ctx.baseLatency||0,0,.25);
    if(!this.stage){this.stage=makeStage(ctx,ctx.destination,TRACKS[run.kind]);this.stage.level(this.loud(),.02);this.next=Math.ceil(pos);this.at=null;}
    const each=run.step/run.rate;
    if(this.next<pos-1){this.next=Math.ceil(pos);this.at=null;}
    while((this.next-pos)*each<.17+heard){
      const ideal=now+(this.next-pos)*each-heard;
      // Glide with the run. After a real hiccup, jump straight to where the course is.
      if(this.at===null||Math.abs(ideal-this.at)>.07)this.at=ideal;else this.at+=(ideal-this.at)*.1;
      if(this.at>=now-.015){const t=Math.max(now+.002,this.at);this.stage.play(t,songNotes(this.next));this.log?.push([this.next,t+heard,now,pos]);}
      this.next++;this.at+=each;
    }
  },
  loud(){return ship.volume*.95*TRACKS[run.kind].mix.level;},
  stop(fade){this.stage?.close(fade);this.stage=null;},
  die(){this.stage?.die();},
  volume(){if(run)this.stage?.level(this.loud(),.1);}
};
function songNotes(step){
  return TRACKS[run.kind].write(sectionAt(step),{full:run.full,tense:run.kind==='asteroid-run'&&run.shields===1&&!run.over});
}
// A note from whatever the song is playing, for rings and stars.
function songTone(i){
  const S=sectionAt(Math.floor(run.pos)),pick=(list,o=0)=>list[i%list.length]+12*Math.floor(i/list.length)+o;
  if(run.kind==='saturn-sprint')return pick(TRACKS['saturn-sprint'].chords[S.bar%4],S.name==='finale'?2:0)+12;
  if(run.kind==='asteroid-run'){const root=[41,44,39,46,43,37][(S.level||0)%6];return pick([0,3,7,10],root+24);}
  return run.kind==='junk'?pick([65,69,72,74]):pick([50,53,57,60],12);
}
