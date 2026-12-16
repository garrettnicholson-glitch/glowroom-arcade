/* Solar Drift: speech bubbles. talk(who, lines, choices) resolves with the choice picked (0 if there were none),
   or -1 if the scene was left early. The game holds still while someone is talking. */
'use strict';
let talking=null;
function talk(who,lines,choices=null){
  if(talking)endTalk(-1);
  return new Promise(resolve=>{
    talking={who,lines,choices,at:0,shown:0,opened:performance.now(),resolve};
    inputs.clear();walkKeys.clear();goHeld=false;
    $('talk').hidden=false;document.body.classList.add('in-talk');showLine();
  });
}
const speakerName=who=>ALIENS[who]?.name||DOGS.find(d=>d.id===who)?.name||(typeof who==='number'?'Local':who);
function showLine(){
  const {who,lines,choices,at}=talking,last=at===lines.length-1;
  setText('talkName',speakerName(who));setText('talkText',lines[at]);
  talking.since=performance.now();
  const options=last&&choices?choices:[];
  $('talkChoices').replaceChildren(...options.map((label,i)=>{
    const b=document.createElement('button');b.textContent=label;if(!i)b.className='primary';
    b.onclick=event=>{event.stopPropagation();if(performance.now()-talking?.since>220)endTalk(i);};return b;
  }));
  $('talkNext').hidden=options.length>0;
  if(ALIENS[who]||typeof who==='number')sound('talk',typeof who==='number'?who:who.length*3);else if(DOG_LOOKS[who])sound('bark',1);
}
function nextLine(){
  // A short pause after each line, so fast tapping cannot skip something unseen.
  if(!talking||performance.now()-talking.since<220)return;
  if(talking.at<talking.lines.length-1){talking.at++;showLine();}
  else if(!talking.choices)endTalk(0);
}
function endTalk(value){
  if(!talking)return;
  const {resolve}=talking;talking=null;$('talk').hidden=true;document.body.classList.remove('in-talk');resolve(value);
}
function talkFrame(time){
  if(!talking)return;
  const c=$('talkFace');drawPortrait(c.getContext('2d'),talking.who,time/1000,time-talking.since<1100,c.width);
}
