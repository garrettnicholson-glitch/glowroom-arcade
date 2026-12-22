// The Valley Fair: what the farm is working toward once the shop is bought out. Five judges, one title, one golden sheep.
export function fairGoals(s){return [
 {id:'fleece',icon:'✂',title:'Golden shears',have:s.sheared||0,need:60,text:'Shear 60 sheep in all.',action:'show:yard',place:'yard'},
 {id:'weave',icon:'▧',title:'Master weaver',have:s.blanketsSold||0,need:8,text:'Sell or deliver 8 wool blankets.',action:'open:hut',place:'hut'},
 {id:'neighbor',icon:'✉',title:'Heart of the valley',have:s.ordersCompleted||0,need:6,text:'Deliver 6 community orders.',action:'open:orders',place:'stall'},
 {id:'fox',icon:'☾',title:'Fearless team',have:s.foxesChased||0,need:4,text:'See off the fox 4 times with Bramble.',action:'show:home',place:'home'},
 {id:'clover',icon:'✤',title:'Lucky pockets',have:s.cloversFound||0,need:15,text:'Find 15 golden clovers.',action:'show:home',place:'home'}
].map(g=>({...g,have:Math.min(g.have,g.need),done:g.have>=g.need}))}
export const fairReady=s=>fairGoals(s).every(g=>g.done);
export function enterFair(s){
 if(s.fairWon)return 'You already wear the Grand Shepherd’s rosette.';
 if(!fairReady(s))return 'The judges are not quite ready. Finish all five rosettes first.';
 s.fairWon=s.day;s.coins+=500;return `Grand Shepherd of Clover Glen, on Day ${s.day}! +500 coins, and ${s.sheep[0].name} has grown a golden fleece.`}
