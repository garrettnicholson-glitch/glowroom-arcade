export const orderBook=[
 {buyer:'Mira at the bakery',title:'Soft beds for sleepy kittens',item:'fleece',quantity:6,pay:105,note:'Six little bundles of fleece will make the warmest basket by our oven.'},
 {buyer:'Rowan the bridge keeper',title:'A scarf for the morning rounds',item:'yarn',quantity:3,pay:145,note:'The creek gets chilly at dawn. Three skeins of your yarn would be just the thing.'},
 {buyer:'Aster at the hill cottage',title:'Something warm for visiting friends',item:'blanket',quantity:2,pay:275,note:'Two good wool blankets, please. There is always room for one more guest.'}
];
export function communityOrder(s){const completed=s.ordersCompleted||0;return {...orderBook[completed%orderBook.length],number:completed+1}}
export const discoveries=[{key:'home',name:'Home Meadow',x:-17,z:7},{key:'mill',name:'Mill Lane',x:18,z:0},{key:'creek',name:'Willow Creek',x:4,z:-18},{key:'hill',name:'Heather Hill',x:-16,z:-31},{key:'ridge',name:'Moonrise Ridge',x:21,z:-32}];
export function discoverValley(s){s.visited??={};for(let p of discoveries){if(!s.visited[p.key]&&Math.hypot(s.player.x-p.x,s.player.z-p.z)<6){s.visited[p.key]=true;s.lastDiscovery=p.key}}if(discoveries.every(p=>s.visited[p.key])&&!s.explorerReward){s.explorerReward=true;s.coins+=75;return true}return false}
export function ribbons(s){return [
 {id:'first-sale',icon:'✂',title:'First little sale',earned:s.sold>0,detail:'Sell wool from your own flock.'},
 {id:'yarn',icon:'❋',title:'A new thread',earned:!!(s.spun||s.inventory.yarn||s.inventory.blanket||s.blanketsSold),detail:'Spin your first skein of yarn.'},
 {id:'dog',icon:'♡',title:'A very good team',earned:s.dog.xp>=5,detail:'Teach Bramble every command.'},
 {id:'aurora',icon:'☾',title:'Under northern skies',earned:s.auroraSeen,detail:'Stay up for the northern lights.'},
 {id:'blanket',icon:'▧',title:'Warm hands, warm hearts',earned:s.blanketsSold>0,detail:'Sell your first wool blanket.'},
 {id:'neighbor',icon:'✉',title:'A good neighbor',earned:(s.ordersCompleted||0)>=3,detail:'Deliver three community orders.'},
 {id:'wanderer',icon:'⌖',title:'A valley well wandered',earned:!!s.explorerReward,detail:'Discover all five places · 75-coin reward.'},
 {id:'shop',icon:'✿',title:'The prettiest little stall',earned:['flowers','bunting','sign'].every(k=>s.bought[k]),detail:'Add flowers, bunting, and a carved sign.'},
 {id:'lucky',icon:'☘',title:'A lucky day',earned:(s.luckyDays||0)>0,detail:'Find all five golden clovers in one day.'},
 {id:'fox',icon:'✦',title:'Not today, fox',earned:(s.foxesChased||0)>0,detail:'Chase a sneaky fox away from the flock.'},
 {id:'roundup',icon:'⏱',title:'Quick round-up',earned:s.bestRoundup!=null&&s.bestRoundup<15,detail:'Round up a ready flock in under 15 seconds.'},
 {id:'flock',icon:'♧',title:'A full meadow',earned:s.sheep.length>=10,detail:'Grow your flock to ten sheep.'}
]}
