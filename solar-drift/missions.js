/* Solar Drift: landmarks, the mission chain and explorer scoring.
   Scores are worked out from what the ship has already logged, so old saves count too. */
'use strict';
// name, latitude, east longitude, what it is, kind. IAU/USGS gazetteer positions (west longitudes are negative here).
Object.assign(features,{
  sun:[
    ['Active region',6.6,65.6,'Tangled magnetic fields make bright patches like this one, where sunspots form and flares erupt. They come and go over weeks.','Solar weather'],
    ['Polar coronal hole',80,0,'Open magnetic field lines near the poles let fast solar wind stream out into space.','Solar weather']
  ],
  mercury:[
    ['Caloris Planitia',31.65,161.98,'The floor of a 1,550 km impact basin, one of the largest in the solar system.','Impact basin'],
    ['Kuiper',-11.3,-31.5,'A young crater with bright rays, easy to pick out against the grey plains.','Impact crater'],
    ['Discovery Rupes',-54.7,-37.24,'A cliff hundreds of kilometres long. It buckled up as the planet cooled and shrank.','Cliff']
  ],
  venus:[
    ['Maxwell Montes',65.2,3.3,'The highest mountains on Venus, about 11 km up, hidden under the clouds and mapped by radar.','Mountains'],
    ['Maat Mons',.5,194.6,'A giant volcano. Magellan radar images show a vent near it that changed shape in 1991.','Volcano'],
    ['Aphrodite Terra',-5.8,104.8,'A highland the size of a continent stretched along the equator.','Highland'],
    ['Mead',12.5,57.4,'The largest impact crater known on Venus.','Impact crater']
  ],
  earth:[
    ['Great Lakes',45,-84,'Five connected lakes holding about a fifth of the fresh surface water on Earth.','Lakes'],
    ['Grand Canyon',36.1,-112.1,'The Colorado River cut this canyon more than 1.6 km deep.','Canyon'],
    ['Mount Everest',27.99,86.93,'The highest point above sea level, at 8,849 m.','Mountain'],
    ['Great Barrier Reef',-18.3,147.7,'The largest reef system in the world, visible from orbit.','Coral reef'],
    ['Richat Structure',21.12,-11.4,'The “Eye of the Sahara”: a worn-down dome of rock about 40 km across.','Eroded dome']
  ],
  ceres:[
    ['Occator',19.86,238.85,'Its famous bright spots are salts left behind by brine that rose from below.','Impact crater'],
    ['Ahuna Mons',-10.48,316.2,'A lone mountain about 4 km high that likely formed from icy, salty mud.','Ice volcano'],
    ['Kerwan',-11.47,122.58,'At 284 km across, the largest clear impact crater on Ceres.','Impact crater']
  ],
  jupiter:[
    ['Great Red Spot',-21.5,-47.8,'A storm wider than Earth that has been spinning for well over a century. It drifts, so its longitude changes.','Storm'],
    ['North Equatorial Belt',12.6,20,'A dark band of sinking gas, bordered by jet streams.','Cloud belt'],
    ['South polar cyclones',-84,0,'The Juno spacecraft found a ring of giant cyclones packed around the pole.','Storm']
  ],
  io:[
    ['Loki Patera',13,-308.8,'A lava lake about 200 km across, the most powerful volcano on Io.','Lava lake'],
    ['Pele',-18.71,-255.28,'Its plume paints a huge red ring of sulfur on the ground.','Volcano'],
    ['Prometheus',-1.52,-153.94,'A plume has been seen here on nearly every visit since 1979.','Volcano']
  ],
  europa:[
    ['Pwyll',-25.2,-271.4,'A young crater that threw bright ice for more than 1,000 km.','Impact crater'],
    ['Conamara Chaos',9.7,-272.7,'Rafts of ice that broke apart, drifted and froze back in place.','Broken ice']
  ],
  ganymede:[
    ['Galileo Regio',18,-147,'A vast, dark and ancient region, scarred by craters and long furrows.','Dark terrain'],
    ['Memphis Facula',14.1,-131.9,'A bright circle 350 km wide: the ghost of a crater that has almost levelled out.','Ghost crater']
  ],
  callisto:[
    ['Valhalla',14.7,-56,'Rings from one ancient impact spread about 1,900 km from its centre.','Ringed basin'],
    ['Asgard',32.2,-139.9,'The second-largest ringed basin on Callisto, about 1,400 km across.','Ringed basin']
  ],
  saturn:[
    ['North polar hexagon',78,0,'A six-sided jet stream, with each side longer than Earth is wide.','Jet stream'],
    ['Equatorial jet',4,30,'Winds here blow faster than 1,600 km/h. Look up and the rings cross the whole sky.','Jet stream']
  ],
  enceladus:[
    ['Damascus Sulcus',-80.59,-285.87,'One of the “tiger stripes”: warm cracks that spray ocean water into space.','Ice geysers'],
    ['Samarkand Sulci',30,-327.5,'Long parallel grooves that cut across older craters.','Grooves']
  ],
  uranus:[
    ['North polar cap',80,0,'The whole planet is tipped on its side, so this pole gets about 42 years of sunlight, then 42 of dark.','Cloud cap'],
    ['Southern band',-45,10,'A pale band of haze that brightens and fades with the very slow seasons.','Cloud band']
  ],
  neptune:[
    ['Great Dark Spot',-15,15.5,'Voyager 2 saw this storm in 1989. By 1994 it was gone, and others have formed since.','Storm'],
    ['The Scooter',-42,42,'A white cloud that raced around the planet faster than the dark spot.','Cloud']
  ]
});

const WORLD_POINTS={moon:100,venus:150,mercury:200,mars:200,sun:250,ceres:250,jupiter:300,io:300,europa:300,ganymede:300,callisto:300,saturn:350,enceladus:350,titan:350,uranus:450,neptune:500,pluto:600};
const SCAN_POINTS=100, HAND_FLOWN=.5;
const LANDMARKS=Object.entries(features).flatMap(([key,list])=>list.map((_,i)=>key+':'+i));
// Steps: ['orbit',world] | ['scan',world,landmark] | ['run',run id,score to beat] | ['all'] every landmark
const MISSIONS=[
  {id:'first-light',name:'First Light',points:250,steps:[['orbit','moon'],['scan','moon',0]]},
  {id:'red-horizon',name:'Red Horizon',points:350,steps:[['orbit','mars'],['scan','mars',0],['scan','mars',3]]},
  {id:'into-the-heat',name:'Into the Heat',points:450,steps:[['orbit','venus'],['scan','venus',0],['orbit','mercury'],['scan','mercury',0]]},
  {id:'belt-runner',name:'Belt Runner',points:550,steps:[['orbit','ceres'],['scan','ceres',0],['run','asteroid-run',3500]]},
  {id:'grand-tour',name:'Galilean Grand Tour',points:800,steps:[['orbit','jupiter'],['scan','jupiter',0],['orbit','io'],['scan','io',0],['orbit','europa'],['orbit','ganymede'],['orbit','callisto']]},
  {id:'ring-runner',name:'Ring Runner',points:900,steps:[['orbit','saturn'],['scan','saturn',0],['orbit','enceladus'],['scan','enceladus',0],['orbit','titan'],['scan','titan',0],['run','saturn-sprint',1000]]},
  {id:'ice-giants',name:'Ice Giants',points:1000,steps:[['orbit','uranus'],['scan','uranus',0],['orbit','neptune'],['scan','neptune',0]]},
  {id:'heart-of-pluto',name:'Heart of Pluto',points:1200,steps:[['orbit','pluto'],['scan','pluto',1]]},
  {id:'deep-survey',name:'Deep Survey',points:2500,steps:[['all']]}
];
const number=n=>Math.round(n).toLocaleString('en-US');
function stepDone([kind,key,value]){
  if(kind==='orbit')return ship.visits.includes(key);
  if(kind==='scan')return ship.discoveries.includes(key+':'+value);
  if(kind==='run')return Math.max(ship.best[key]||0,ship.passed[key]||0)>=value;
  return LANDMARKS.every(id=>ship.discoveries.includes(id));
}
const currentMission=()=>MISSIONS.find(m=>!ship.missions.includes(m.id));
const nextStep=m=>m&&m.steps.find(s=>!stepDone(s));
function stepText([kind,key,value]){
  if(kind==='orbit')return 'Fly to '+(['sun','moon'].includes(key)?'the ':'')+bodies[key].name+' and enter orbit.';
  if(kind==='scan')return 'Scan '+features[key][value][0]+' on '+(key==='moon'?'the ':'')+bodies[key].name+'.';
  if(kind==='run')return 'Score '+number(value)+' or more in '+RUNS[key].name+'.';
  const found=LANDMARKS.filter(id=>ship.discoveries.includes(id)).length;
  return 'Scan every landmark: '+found+' of '+LANDMARKS.length+'.';
}
function worldPoints(key){return (WORLD_POINTS[key]||0)*(ship.handFlown.includes(key)?1+HAND_FLOWN:1);}
function scoreParts(){
  const worlds=[...new Set(ship.visits)].reduce((n,key)=>n+worldPoints(key),0);
  const scans=LANDMARKS.filter(id=>ship.discoveries.includes(id)).length*SCAN_POINTS;
  const missions=MISSIONS.reduce((n,m)=>n+(ship.missions.includes(m.id)?m.points:0),0);
  const extras=extraPoints();
  return {worlds,scans,missions,extras,total:Math.round(worlds+scans+missions+extras.total)};
}
// Marks finished missions, in order. Returns the ones finished just now.
function settleMissions(){
  const finished=[];
  for(let m=currentMission();m&&!nextStep(m);m=currentMission()){ship.missions.push(m.id);finished.push(m);}
  return finished;
}
// The one thing to do next, as words plus a button.
function nextMove(){
  const m=currentMission(),step=nextStep(m);
  if(!step)return {title:'All missions complete',text:'Chase a high score in the runs.',go:'Runs',act:openRuns};
  let [kind,key,value]=step;
  const move={title:m.name,text:stepText(step)};
  if(kind==='run')return {...move,go:'Start',act:()=>startRun(key)};
  if(kind==='all'){
    // Prefer a landmark on the world we are at, then the rest in order.
    const left=LANDMARKS.filter(id=>!ship.discoveries.includes(id));
    const id=left.find(x=>x.startsWith(ship.orbit+':'))||left.find(x=>x.startsWith(ship.target+':'))||left[0];
    [key,value]=id.split(':');value=Number(value);kind='scan';
    move.text+=' Next: '+features[key][value][0]+', '+bodies[key].name+'.';
  }
  if(kind==='scan'&&ship.orbit===key)return {...move,go:'Survey',act:()=>{enterMode('survey');selectFeature(value,true);}};
  if(ship.target===key){
    if(ready(bodies[key])&&ship.orbit!==key)return {...move,go:'Enter orbit',act:capture};
    if(cruise)return {...move,text:'Cruising to '+bodies[key].name+'.',go:null};
    return {...move,go:'Cruise',act:toggleCruise};
  }
  return {...move,go:'Set course',act:()=>setCourse(key)};
}
