const $=id=>document.getElementById(id);let running=false,runPromise=null,result=null,saving=false,loadVersion=0;
const nameInput=$('playerName'),endName=$('scoreName'),status=$('boardStatus'),list=$('scoreList');
let playerId;try{playerId=localStorage.getItem('epoch-player-id');if(!playerId){playerId=crypto.randomUUID();localStorage.setItem('epoch-player-id',playerId)}nameInput.value=localStorage.getItem('epoch-player-name')||''}catch{playerId=crypto.randomUUID()}
function remember(name){try{localStorage.setItem('epoch-player-name',name)}catch{}}
let activeRun;
async function api(path, body) {
  if (path === '/api/runs') {
    activeRun = body;
    return {id: 'local'};
  }
  const params = new URL(path, location.href).searchParams;
  const campaign = body ? activeRun.campaign : params.get('campaign');
  const difficulty = body ? activeRun.difficulty : params.get('difficulty');
  const key = 'epoch-scores-' + campaign + '-' + difficulty;
  const entries = JSON.parse(localStorage.getItem(key) || '[]');
  if (!body) return {entries};
  const multiplier = {normal: 1, hard: 1.25, nightmare: 1.6}[difficulty];
  const score = Math.round((body.kills * 100 + body.sectors * 2500 + body.age * 400) * multiplier);
  const previous = entries.find(entry => entry.name === body.name);
  if (previous) previous.score = Math.max(previous.score, score);
  else entries.push({name: body.name, score});
  entries.sort((a,b) => b.score - a.score);
  localStorage.setItem(key, JSON.stringify(entries.slice(0,10)));
  return {score};
}
async function refresh(){const version=++loadVersion,campaign=$('campaignSelect').value,difficulty=$('difficultySelect').value;status.textContent='Loading device scores…';try{const data=await api(`/api/leaderboard?campaign=${encodeURIComponent(campaign)}&difficulty=${encodeURIComponent(difficulty)}`);if(version!==loadVersion)return;list.replaceChildren();for(const [index,entry]of data.entries.entries()){const row=document.createElement('li'),rank=document.createElement('span'),name=document.createElement('b'),score=document.createElement('strong');rank.textContent=String(index+1).padStart(2,'0');name.textContent=entry.name;score.textContent=Number(entry.score).toLocaleString();row.append(rank,name,score);list.append(row)}status.textContent=data.entries.length?'Best score per player · selected campaign & difficulty':'No scores yet. Set the first record!'}catch(error){if(version===loadVersion)status.textContent=error.message}}
nameInput.addEventListener('input',()=>remember(nameInput.value.trim()));$('refreshScores').onclick=refresh;$('campaignSelect').addEventListener('change',refresh);$('difficultySelect').addEventListener('change',refresh);
window.addEventListener('epoch:run-start',event=>{if(running)return;running=true;result=null;runPromise=api('/api/runs',{campaign:event.detail.campaign,difficulty:event.detail.difficulty,playerId}).catch(error=>({error:error.message}));});
window.addEventListener('epoch:run-end',event=>{running=false;result=event.detail;$('scoreEntry').hidden=false;$('scoreSave').disabled=false;$('scoreSave').textContent='SAVE SCORE';$('scoreStatus').textContent='Enter your name to join the device leaderboard.';endName.value=nameInput.value.trim();});
window.addEventListener('epoch:menu',()=>{running=false;$('scoreEntry').hidden=true;refresh()});
$('scoreEntry').onsubmit=async event=>{event.preventDefault();if(saving||!result)return;const name=endName.value.trim();if(!name){$('scoreStatus').textContent='Enter your name first.';endName.focus();return}saving=true;$('scoreSave').disabled=true;$('scoreStatus').textContent='Saving…';remember(name);nameInput.value=name;try{const run=await runPromise;if(!run?.id)throw Error(run?.error||'Start a new game before saving a score.');const saved=await api('/api/scores',{...result,runId:run.id,name});$('scoreStatus').textContent=`Saved! ${saved.score.toLocaleString()} points on the device leaderboard.`;$('scoreSave').textContent='SAVED ✓';refresh()}catch(error){$('scoreStatus').textContent=error.message;$('scoreSave').disabled=false}finally{saving=false}};
refresh();setInterval(()=>{if(!document.hidden&&!document.body.classList.contains('playing'))refresh()},30000);
