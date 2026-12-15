export const difficulties={
 normal:{name:'Normal',description:'A firmer challenge: stronger enemies and steadier pressure. 450 starting gold.',hp:1.08,damage:1.06,interval:.93,evolution:95,gold:450},
 hard:{name:'Hard',description:'A smaller step up: elite troops with more breathing room. 425 starting gold.',hp:1.14,damage:1.10,interval:.86,evolution:90,gold:425},
 nightmare:{name:'Nightmare',description:'Relentless reinforcements and elite enemy troops. 350 starting gold.',hp:1.35,damage:1.35,interval:.65,evolution:70,gold:350}
};
export const campaigns={
 firstlight:{name:'First Light',description:'The original war. Evolve through four ages and destroy the Rift Legion stronghold.',faction:'RIFT LEGION',color:'#884638',missions:[{name:'First Light',brief:'Destroy the Rift Legion stronghold.',baseHP:2400,minAge:0,pace:1,roster:[.55,.29,.16]}]},
 obsidian:{name:'Obsidian Siege',description:'Three linked battles across a corrupted world. Break the beachhead, silence the foundry, then slay the Abyss Warden.',faction:'OBSIDIAN HOST',color:'#71488c',missions:[
 {name:'Blackshore Landing',brief:'Break the Obsidian beachhead. Assault troops hold the shore.',baseHP:2100,minAge:0,pace:1.05,roster:[.65,.25,.1]},
 {name:'The Hollow Foundry',brief:'Crush the foundry. Expect marksmen and siege crawlers.',baseHP:2800,minAge:1,pace:.95,roster:[.25,.5,.25]},
 {name:'Throne of the Abyss',brief:'Destroy the bastion and defeat the Abyss Warden.',baseHP:3400,minAge:2,pace:.9,roster:[.25,.3,.45],boss:true}
 ]}
};
export function enemyPlan(difficulty,campaign,mission,time){const d=difficulties[difficulty],m=campaigns[campaign].missions[mission];return{age:Math.min(3,m.minAge+Math.floor(time/d.evolution)),interval:Math.max(2.4,5.7-time*.008)*d.interval*m.pace,hp:d.hp,damage:d.damage}}
export function enemyType(campaign,mission,roll){const r=campaigns[campaign].missions[mission].roster;return roll<r[0]?0:roll<r[0]+r[1]?1:2}
