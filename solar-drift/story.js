/* Solar Drift: side quests, space dogs, pockets and what they are worth. Rules only, no drawing. */
'use strict';
const STORY_DEFAULTS={quests:{},items:[],balls:[],dogs:[],dog:null,pack:null,jobs:[],carry:[],delivery:null,delivered:0,landed:[],bits:[],paid:{},bonus:0,track:null,noodleLeft:null,wonders:[]};
const DONE=99, LANDING_POINTS=150, QUEST_POINTS=300, DOG_POINTS=250, BIT_POINTS=5, BONUS_CAP=3000, NOODLE_TIME=90, WONDER_POINTS=50;
const DOGS=[
  {id:'rufus',name:'Rufus',home:'The Moon',line:'A little black poodle. Runs the whole cave.'},
  {id:'biscuit',name:'Biscuit',home:'The Moon',line:'Guards the old lander. From what? Nobody knows.'},
  {id:'pickles',name:'Pickles',home:'The Moon',line:'Three eyes. All of them on your lunch.'},
  {id:'moose',name:'Moose',home:'Mars',line:'Tiny. Has not been told.'},
  {id:'noodle',name:'Noodle',home:'Mars',line:'Front half is very brave. Back half is catching up.'},
  {id:'dusty',name:'Dusty',home:'Mars',line:'Was white once. Found a canyon.'},
  {id:'mango',name:'Mango',home:'Earth',line:'Lives in the jungle. Smells like it too.'},
  {id:'blizzard',name:'Blizzard',home:'Earth',line:'A husky who thinks snow is for digging.'},
  {id:'sunny',name:'Sunny',home:'The Sun',line:'Fireproof. Loves a sunbath. Basically is one.'},
  {id:'toast',name:'Toast',home:'Mercury',line:'A little overdone on one side.'},
  {id:'sizzle',name:'Sizzle',home:'Venus',line:'Spins the wrong way when happy.'},
  {id:'pebble',name:'Pebble',home:'Ceres',line:'Small, round and a bit salty.'},
  {id:'ember',name:'Ember',home:'Io',line:'Erupts when you say walk.'},
  {id:'frosty',name:'Frosty',home:'Europa',line:'Digs for fish. Has never found one.'},
  {id:'magnet',name:'Magnet',home:'Ganymede',line:'Everything metal sticks to her. Even your helmet.'},
  {id:'shadow',name:'Shadow',home:'Callisto',line:'Very dark. Very old soul.'},
  {id:'sprinkles',name:'Sprinkles',home:'Enceladus',line:'Shakes off like a geyser.'},
  {id:'drizzle',name:'Drizzle',home:'Titan',line:'Loves puddles. The puddles here are methane.'},
  {id:'valentine',name:'Valentine',home:'Pluto',line:'Has a heart-shaped spot. Shows everyone.'},
  {id:'bubbles',name:'Bubbles',home:'Jupiter',line:'Floats away if you drop the lead.'},
  {id:'halo',name:'Halo',home:'Saturn',line:'Chases her tail in rings.'},
  {id:'tilt',name:'Tilt',home:'Uranus',line:'Sleeps on his side. Always.'},
  {id:'gust',name:'Gust',home:'Neptune',line:'Fastest ears in the solar system.'},
  {id:'comet',name:'Comet',home:'Out in space',line:'Fastest dog alive, as long as nobody stops her.'},
  {id:'orbit',name:'Orbit',home:'Out in space',line:'Mostly round. Entirely happy.'}
];
// steps[n-1] is what to do while the quest is at stage n.
const QUESTS={
  van:{name:'Out of Gas',giver:'blorp',steps:['Find a fuel cell in the cave on the Moon.','Find Blorp’s van out in space.']},
  golf:{name:'Very Serious Golf',giver:'grutt',steps:['Find Grutt’s three golf balls on the Moon.','Take the golf balls back to Grutt.']},
  noodles:{name:'Hot Noodles',giver:'zizi',steps:['Take the noodles to Grutt on the Moon.']},
  tourist:{name:'Say Cheese',giver:'mimsy',steps:['Scan Olympus Mons from Mars orbit.','Meet Mimsy on top of Olympus Mons.']},
  moonrock:{name:'Rock Collector',giver:'ollie',steps:['Bring Ollie a rock from the Moon.','Take the Moon rock to Ollie on Earth.']},
  speeding:{name:'Do You Know How Fast',giver:'pud',steps:['Find Captain Pud in space and settle up.']}
};
const questStage=id=>ship.quests[id]||0;
const questOpen=id=>questStage(id)>0&&questStage(id)<DONE;
function startQuest(id){
  if(questStage(id))return;
  const following=trackedQuest();
  // A new favour joins the list. It never pushes aside the mission or the side quest you are already on.
  ship.quests[id]=1;ship.track=following||id;save();
  banners.push({small:'New side quest',big:QUESTS[id].name,foot:following?'Added to your logbook. Still following: '+QUESTS[following].name:'Added to your list. Your mission is still on.'});
}
function advanceQuest(id){if(questOpen(id)&&questStage(id)<QUESTS[id].steps.length){ship.quests[id]++;save();}}
function finishQuest(id,points=QUEST_POINTS){
  if(questStage(id)===DONE)return false;
  ship.quests[id]=DONE;ship.paid[id]=points;
  if(ship.track===id)ship.track=Object.keys(QUESTS).find(questOpen)||null;
  banners.push({small:'Side quest done',big:QUESTS[id].name,foot:'+'+points+' points'});
  save();return true;
}
const hasItem=id=>ship.items.includes(id);
function giveItem(id){if(!hasItem(id))ship.items.push(id);save();}
function takeItem(id){const had=hasItem(id);ship.items=ship.items.filter(x=>x!==id);save();return had;}
function findDog(id){
  if(ship.dogs.includes(id))return false;
  ship.dogs.push(id);ship.dog=id;if(!ship.pack.includes(id))ship.pack.push(id);save();return true;
}
function addBonus(points){
  const given=Math.max(0,Math.min(points,BONUS_CAP-ship.bonus));ship.bonus+=given;save();return given;
}
function grabBall(id){
  if(ship.balls.includes(id))return;
  ship.balls.push(id);if(ship.balls.length===3&&questStage('golf')===1)advanceQuest('golf');save();
}
// The noodles only start cooling once you leave Mars. They go lukewarm, but they never fail.
function coolNoodles(dt){
  if(ship.noodleLeft===null||!hasItem('order'))return;
  const before=ship.noodleLeft;ship.noodleLeft=Math.max(0,before-dt);
  if(before>0&&ship.noodleLeft===0)notify('The noodles have gone lukewarm');
}
function trackedQuest(){
  if(questOpen(ship.track))return ship.track;
  return Object.keys(QUESTS).find(questOpen)||null;
}
function sideLine(){
  const id=trackedQuest();if(!id)return null;
  let text=QUESTS[id].steps[questStage(id)-1];
  if(id==='golf'&&questStage(id)===1)text='Find Grutt’s golf balls on the Moon: '+ship.balls.length+' of 3.';
  if(id==='noodles'&&ship.noodleLeft!==null)text+=ship.noodleLeft>0?' '+Math.ceil(ship.noodleLeft)+' s left.':' They are lukewarm.';
  const more=Object.keys(QUESTS).filter(questOpen).length-1;
  return text+(more>0?' (+'+more+' more)':'');
}
function extraPoints(){
  const landings=ship.landed.length*LANDING_POINTS,quests=Object.values(ship.paid).reduce((a,b)=>a+b,0);
  const dogs=ship.dogs.length*DOG_POINTS,bits=ship.bits.length*BIT_POINTS,wonders=ship.wonders.length*WONDER_POINTS;
  return {landings,quests,dogs,bits,wonders,bonus:ship.bonus,total:landings+quests+dogs+bits+wonders+ship.bonus};
}
// Make whatever was saved safe to use.
function tidyStory(){
  // The song runs are new courses, so their best scores start again. Anything already done for a mission stays done.
  ship.passed=ship.passed&&typeof ship.passed==='object'?{...ship.passed}:{};
  if(ship.runsVersion!==2){
    for(const [kind,score] of Object.entries(ship.best||{}))if(Number.isFinite(score))ship.passed[kind]=Math.max(ship.passed[kind]||0,score);
    ship.best={};ship.runsVersion=2;
    for(const kind of ['saturn-sprint','asteroid-run'])try{localStorage.removeItem('glow-scores-solar-drift-'+kind);}catch{}
  }
  for(const key of ['items','balls','dogs','landed','bits','wonders','jobs','carry'])ship[key]=Array.isArray(ship[key])?[...new Set(ship[key])]:[];
  for(const key of ['quests','paid'])ship[key]=ship[key]&&typeof ship[key]==='object'&&!Array.isArray(ship[key])?{...ship[key]}:{};
  ship.dogs=ship.dogs.filter(id=>DOGS.some(d=>d.id===id));
  if(!ship.dogs.includes(ship.dog))ship.dog=ship.dogs.at(-1)||null;
  // Every dog you have found walks with you unless you leave it on the ship.
  ship.pack=Array.isArray(ship.pack)?ship.pack.filter((id,i,a)=>ship.dogs.includes(id)&&a.indexOf(id)===i):[...ship.dogs];
  if(!Number.isFinite(ship.delivered))ship.delivered=0;
  if(!ship.delivery||typeof WALKS==='undefined'||!WALKS[ship.delivery.world])ship.delivery=null;
  if(!Number.isFinite(ship.bonus))ship.bonus=0;
  if(!Number.isFinite(ship.noodleLeft))ship.noodleLeft=null;
}
