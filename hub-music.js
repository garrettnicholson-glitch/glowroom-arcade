/* Glowroom hub music: everything is played live with Web Audio, there are no audio files.
   HubMusic.tracks lists the jukebox. To add one: a name, a speed (bpm) and play(step, time, instruments, stepLength), 16 steps to a bar.
   HubMusic.beat() is the beat count right now, so the lights and dancers can keep time. */
window.HubMusic=(()=>{
 const hz=m=>440*Math.pow(2,(m-69)/12);
 const CH=[{r:45,t:[57,60,64]},{r:41,t:[53,57,60]},{r:48,t:[60,64,67]},{r:43,t:[55,59,62]}]; // Am F C G
 const LEAD=[[76,0,0,0,72,0,0,0,74,0,76,0,0,0,0,0],[77,0,0,0,76,0,0,0,72,0,0,0,69,0,0,0],[72,0,0,0,76,0,0,0,79,0,0,0,76,0,74,0],[74,0,0,0,71,0,74,0,79,0,0,0,76,0,0,0]];
 const ARP=[0,1,2,3,4,3,2,1];
 function env(g,t,a,d,pk){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(pk,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
 function mk(c,dest,sd){
  const master=c.createGain();master.gain.value=.6;
  const comp=c.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.2;
  master.connect(comp);comp.connect(dest);
  const send=c.createGain();send.gain.value=.45;
  const dly=c.createDelay(1);dly.delayTime.value=sd*3;
  const fb=c.createGain();fb.gain.value=.36;
  const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;
  send.connect(dly);dly.connect(lp);lp.connect(fb);fb.connect(dly);lp.connect(master);
  const nb=c.createBuffer(1,c.sampleRate,c.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const noise=(t,dur,type,f,q,pk,sendIt)=>{const n=c.createBufferSource();n.buffer=nb;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();env(g,t,.002,dur,pk);n.connect(fl);fl.connect(g);g.connect(master);if(sendIt)g.connect(send);n.start(t,Math.random()*.5);n.stop(t+dur+.05)};
  const kick=t=>{const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);env(g,t,.003,.28,.95);o.connect(g);g.connect(master);o.start(t);o.stop(t+.35)};
  const snare=t=>{noise(t,.2,'bandpass',2000,.8,.55,true);const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(130,t+.08);env(g,t,.002,.12,.35);o.connect(g);g.connect(master);o.start(t);o.stop(t+.2)};
  const hat=(t,open)=>noise(t,open?.14:.04,'highpass',7500,.7,open?.16:.11,false);
  const bass=(t,m,len)=>{const o=c.createOscillator();o.type='sawtooth';o.frequency.value=hz(m);const f=c.createBiquadFilter();f.type='lowpass';f.Q.value=6;f.frequency.setValueAtTime(900,t);f.frequency.exponentialRampToValueAtTime(220,t+len);const g=c.createGain();env(g,t,.004,len,.3);o.connect(f);f.connect(g);g.connect(master);o.start(t);o.stop(t+len+.05)};
  const arp=(t,m)=>{const o=c.createOscillator();o.type='square';o.frequency.value=hz(m);const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=2600;const g=c.createGain();env(g,t,.003,.14,.055);o.connect(f);f.connect(g);g.connect(master);g.connect(send);o.start(t);o.stop(t+.2)};
  const pad=(t,notes,len)=>{for(const m of notes)for(const d of[-7,7]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=hz(m);o.detune.value=d;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=1100;const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.022,t+.5);g.gain.setValueAtTime(.022,t+len-.4);g.gain.exponentialRampToValueAtTime(.0001,t+len+.2);o.connect(f);f.connect(g);g.connect(master);o.start(t);o.stop(t+len+.3)}};
  const lead=(t,m,len)=>{for(const[ty,d,gv]of[['sawtooth',-6,.07],['square',6,.045]]){const o=c.createOscillator();o.type=ty;o.frequency.value=hz(m);o.detune.value=d;const lf=c.createOscillator(),lg=c.createGain();lf.frequency.value=5.5;lg.gain.value=8;lf.connect(lg);lg.connect(o.detune);const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=3600;const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gv,t+.015);g.gain.setValueAtTime(gv,t+len*.7);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(f);f.connect(g);g.connect(master);g.connect(send);o.start(t);o.stop(t+len+.05);lf.start(t);lf.stop(t+len+.05)}};
  // ---- extra instruments for the newer tracks ----
  const keys=(t,m,len,v)=>{const o=c.createOscillator(),o2=c.createOscillator(),g=c.createGain(),g2=c.createGain();o.frequency.value=hz(m);o2.frequency.value=hz(m)*2;g2.gain.value=.25;env(g,t,.008,len,v||.09);o.connect(g);o2.connect(g2);g2.connect(g);g.connect(master);g.connect(send);o.start(t);o2.start(t);o.stop(t+len+.1);o2.stop(t+len+.1)};
  const sub=(t,m,len,v)=>{const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.value=hz(m);env(g,t,.012,len,v||.4);o.connect(g);g.connect(master);o.start(t);o.stop(t+len+.1)};
  const slap=(t,m,len)=>{const o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='square';o.frequency.value=hz(m);f.type='lowpass';f.Q.value=9;f.frequency.setValueAtTime(2200,t);f.frequency.exponentialRampToValueAtTime(260,t+len*.8);env(g,t,.003,len,.2);o.connect(f);f.connect(g);g.connect(master);o.start(t);o.stop(t+len+.1)};
  const stab=(t,ns,len,v)=>{for(const m of ns){const o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.value=hz(m);f.type='bandpass';f.frequency.value=1500;f.Q.value=1.2;env(g,t,.004,len,v||.09);o.connect(f);f.connect(g);g.connect(master);g.connect(send);o.start(t);o.stop(t+len+.1)}};
  const chip=(t,m,len,v,ty)=>{const o=c.createOscillator(),g=c.createGain();o.type=ty||'square';o.frequency.value=hz(m);g.gain.setValueAtTime(v||.05,t);g.gain.setValueAtTime(v||.05,t+len*.7);g.gain.linearRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(master);o.start(t);o.stop(t+len+.02)};
  const bell=(t,m,len,v)=>{for(const[k,q]of[[1,1],[2.76,.35],[5.4,.12]]){const o=c.createOscillator(),g=c.createGain();o.frequency.value=hz(m)*k;env(g,t,.003,len/Math.sqrt(k),(v||.1)*q);o.connect(g);g.connect(master);g.connect(send);o.start(t);o.stop(t+len+.1)}};
  return{master,kick,snare,hat,bass,arp,pad,lead,noise,keys,sub,slap,stab,chip,bell};
 }
 const tracks=[
  {id:'neon',name:'Neon Nights',sub:'80s synthwave',bpm:104,play(step,t,I,SD){const{kick,snare,hat,bass,arp,pad,lead}=I;
   const bar=Math.floor(step/16),s=step%16,ch=CH[bar%4],cyc=bar%8;
   if(s%8===0||s===10)kick(t);
   if(s===4||s===12)snare(t);
   if(s%2===0)hat(t,s%4===2);
   if(s%2===0)bass(t,ch.r+(s%8===6?12:0),SD*1.8);
   arp(t,[ch.t[0],ch.t[1],ch.t[2],ch.t[0]+12,ch.t[1]+12][ARP[s%8]]);
   if(s===0)pad(t,ch.t,SD*16);
   if(cyc>=4){const n=LEAD[cyc-4][s];if(n){let k=1;while(s+k<16&&!LEAD[cyc-4][s+k])k++;lead(t,n,SD*Math.min(k,6)*.95)}}
  }},
  {id:'lofi',name:'Last Quarter',sub:'late night lo-fi',bpm:76,play(step,t,I,SD){
   const bar=step>>4,s=step&15,sw=s%2?SD*.28:0,C=[[50,[57,60,64,65]],[43,[53,57,59,64]],[48,[55,59,62,64]],[45,[55,60,61,64]]][bar%4]; // Dm9 G13 Cmaj9 A7
   if(s===0||s===7||s===10)I.kick(t+sw);if(s===4||s===12)I.noise(t,.16,'bandpass',1500,.7,.24,true);if(s%2===0||s===15)I.noise(t+sw,.035,'highpass',7000,.7,s%4?.05:.08,false);
   if(s===0)C[1].forEach((m,i)=>I.keys(t+i*.018,m,SD*9,.075));if(s===10)C[1].forEach((m,i)=>I.keys(t+i*.012,m,SD*4,.05));
   if(s===0||s===6)I.sub(t,C[0]-12+(s===6?7:0),SD*5,.34);if(s===14)I.sub(t,C[0]-1,SD*1.8,.22);
   if(step%3===0)I.noise(t+Math.random()*.05,.012,'highpass',4500,1,.022,false);
   const M=[[76,0,74,0,72,0,0,69],[0,0,71,72,74,0,0,0],[79,0,76,0,74,0,71,0],[0,73,0,76,0,0,69,0]];if((bar>>2)%2&&s%2===0){const n=M[bar%4][s>>1];if(n)I.keys(t+sw,n,SD*3.4,.085)}
  }},
  {id:'funk',name:'Token Funk',sub:'greasy arcade disco',bpm:114,play(step,t,I,SD){
   const bar=step>>4,s=step&15,r=[40,40,45,43][bar%4],L=[0,-1,-1,12,-1,0,10,-1,12,-1,0,-1,7,10,-1,12][s];
   if(s%4===0)I.kick(t);if(s===4||s===12)I.snare(t);I.hat(t,s%4===2);if(L>=0)I.slap(t,r+L-12+(r<43?12:0),SD*(s%4===0?1.7:.9));
   const q=[r+19,r+22,r+26];if(s===2||s===5||s===11||(s===14&&bar%2))I.stab(t,q.map(x=>x+(r<44?12:0)),SD*.8,.13);
   if((bar>>2)%2){const M=[[0,0,76,0,79,0,81,0,0,79,0,76,0,0,74,0],[76,0,0,0,0,0,0,0,71,0,74,0,76,0,0,0],[0,0,81,0,0,84,0,81,0,79,0,0,76,0,0,0],[79,0,0,78,76,0,74,0,0,0,71,0,74,0,0,0]][bar%4][s];if(M)I.lead(t,M,SD*1.6)}
  }},
  {id:'chip',name:'Insert Coin',sub:'fast 8-bit',bpm:140,play(step,t,I,SD){
   const bar=step>>4,s=step&15,C=[[60,64,67],[55,59,62],[57,60,64],[53,57,60]][bar%4];
   if(s%8===0)I.kick(t);if(s%8===4)I.noise(t,.09,'highpass',2500,.7,.2,false);if(s%2===0)I.noise(t,.02,'highpass',8500,.7,.07,false);
   I.chip(t,C[s%3]+12,SD*.9,.032);if(s%2===0)I.chip(t,C[0]-24+(s%4?12:0),SD*1.6,.11,'triangle');
   const M=[[79,0,0,76,0,79,84,0,83,0,79,0,76,0,0,0],[74,0,0,79,0,83,0,86,0,83,0,79,74,0,0,0],[84,0,83,0,81,0,76,0,0,0,81,83,84,0,0,0],[81,0,0,77,0,81,84,0,86,0,84,0,83,0,79,0]][bar%4][s];if(M&&bar%8>1)I.chip(t,M,SD*1.8,.06);
  }},
  {id:'sleigh',name:'Jingle Circuits',sub:'here till the lights come down',bpm:118,xmas:true,play(step,t,I,SD){ // "Jingle Bells" (1857), chorus
   const bar=(step>>4)%8,s=step&15,q=s>>2,M=[[76,76,76,0],[76,76,76,0],[76,79,72,74],[76,0,0,0],[77,77,77,77],[77,76,76,76],[76,74,74,76],[74,0,79,0]],E=[[48,[60,64,67]],[48,[60,64,67]],[48,[60,64,67]],[48,[60,64,67]],[41,[60,65,69]],[48,[60,64,67]],[50,[57,62,66]],[43,[59,62,67]]][bar],end=(step>>4)%16>=8;
   if(s%4===0){I.kick(t);let n=M[bar][q];if(end&&bar===6)n=[79,79,77,74][q];if(end&&bar===7)n=[72,0,0,0][q];if(n){I.bell(t,n+12,SD*6,.11);I.chip(t,n,SD*3,.022)}}
   if(s===4||s===12)I.snare(t);if(s%2===0)I.noise(t,.05,'highpass',9000,2,s%4?.13:.07,false);if(s%4===2)I.stab(t,E[1],SD*1.2,.06);if(s%8===0)I.bass(t,E[0],SD*3);if(s%8===4)I.bass(t,E[0]+7,SD*2);
  }},
  {id:'bells',name:'Carol of the Circuits',sub:'stormy synth carol',bpm:150,xmas:true,play(step,t,I,SD){ // "Carol of the Bells" tune (Leontovych, 1916), three beats to a bar
   const bar=Math.floor(step/12),s=step%12,p=bar%16,n={0:84,4:83,6:84,8:81}[s],B=[57,55,53,52][bar%4];
   if(n){I.bell(t,n,SD*5,.08);if(p>=8)I.chip(t,n-12,SD*1.8,.03)}
   if(p>=4){if(s===0)I.kick(t);if(s%4===0)I.noise(t,.04,'highpass',8500,1,.08,false);if(s===0)I.bass(t,B-12,SD*7);if(s===8)I.bass(t,B,SD*3)}
   if(p>=8){if(s===8)I.snare(t);if(s===0)I.stab(t,[B,B+7,B+12],SD*6,.07);if(s%2===0)I.arp(t,B+12+[0,7,12,7,12,7][s>>1])}
   if(p>=12&&s%4===0)I.lead(t,[76,77,79,81][bar%4]-(s===4?2:0),SD*3)
  }}
 ];
 const find=id=>tracks.find(x=>x.id===id)||tracks[0];
 let c=null,eng=null,timer=null,nextT=0,step=0,on=false,cur=tracks[0],sd=.144,t0=0;
 function start(id){
  if(on){if(find(id)===cur)return;stop()}
  cur=find(id);sd=60/cur.bpm/4;
  try{c=new (window.AudioContext||window.webkitAudioContext)();if(c.state==='suspended')c.resume();eng=mk(c,c.destination,sd)}catch(e){c=null;return}
  on=true;step=0;nextT=t0=c.currentTime+.1;
  timer=setInterval(()=>{if(!c||c.state!=='running')return;if(nextT<c.currentTime-.3){const k=Math.ceil((c.currentTime-nextT)/sd);step+=k;nextT+=k*sd}while(nextT<c.currentTime+.18){cur.play(step,nextT,eng,sd);nextT+=sd;step++}},30);
 }
 function stop(){
  if(!on)return;on=false;clearInterval(timer);const cc=c,e=eng;c=eng=null;
  try{e.master.gain.cancelScheduledValues(cc.currentTime);e.master.gain.setValueAtTime(e.master.gain.value,cc.currentTime);e.master.gain.linearRampToValueAtTime(0,cc.currentTime+.25)}catch(x){}
  setTimeout(()=>{try{cc.close()}catch(x){}},400);
 }
 function vis(show){if(!c)return;try{show?c.resume():c.suspend()}catch(e){}}
 // offline render of the first n seconds of a track, used to check levels
 function render(sec,id){const k=find(id),q=60/k.bpm/4,oc=new OfflineAudioContext(2,Math.floor(44100*sec),44100),e=mk(oc,oc.destination,q);for(let i=0;i*q<sec;i++)k.play(i,i*q,e,q);return oc.startRendering()}
 return{tracks,start,stop,vis,render,find,get on(){return on},get id(){return cur.id},beat:T=>on&&c?Math.max(0,(c.currentTime-t0)/(sd*4)):T*104/60};
})();
