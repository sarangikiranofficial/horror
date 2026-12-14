"use strict";

const WORLD = {w:1200,h:850};
const room = (id,name,x,y,w,h,type,doors=[]) => ({id,name,x,y,w,h,type,doors});
const floors = [
  {name:"Ground Floor", exterior:true, rooms:[
    room("study","Study",160,140,270,240,"wood",[["e",261],["s",305]]),
    room("dining","Dining Room",430,140,250,240,"rug",[["w",261],["s",550],["e",245]]),
    room("kitchen","Kitchen & Pantry",680,140,320,510,"tile",[["w",245],["w",520],["e",510]]),
    room("laundry","Laundry Room",160,380,270,270,"tile",[["n",305],["e",515]]),
    room("foyer","Foyer",430,380,250,270,"checker",[["n",550],["w",515],["e",520],["s",555]]),
    room("garage","Detached Garage",818,716,207,105,"cement",[["e",766]])
  ]},
  {name:"First Floor", rooms:[
    room("bedroom","Master Bedroom",170,145,365,239,"wood",[["s",375]]),
    room("quarters","Servant Quarters",535,145,330,239,"wood",[["s",687]]),
    room("hall","Upper Hallway",170,384,695,146,"wood",[["n",375],["n",687],["s",340],["s",680]]),
    room("bath","Master Bathroom",170,530,350,190,"tile",[["n",340]]),
    room("trophy","Storage / Trophy Room",520,530,345,190,"wood",[["n",680]])
  ]},
  {name:"Basement", rooms:[
    room("landing","Cellar Landing",130,254,246,290,"cement",[["e",402]]),
    room("workshop","Workshop",376,254,350,290,"cement",[["w",402],["e",402]]),
    room("locker","Cold Storage",726,254,305,290,"cold",[["w",402]])
  ]},
  {name:"Rooftop", rooms:[room("roof","Roof Terrace",240,215,657,405,"cement")]}
];

const station = (id,floor,x,y,name,extra={}) => ({id,floor,x,y,name,...extra});
const stations = [
  station("hamper",0,222,445,"Washer & Hamper",{task:"Wash and hang laundry",mode:"sort",
    clue:["watch","Victim’s Engraved Watch","The initials match a name in the missing-person file."],portable:true}),
  station("linen",0,224,592,"Linen Wardrobe",{task:"Fold and store linens",mode:"sort",hide:true}),
  station("shelf",0,220,204,"Bookshelves",{task:"Dust the bookshelves",mode:"clean",
    clue:["ledger","Secret Client Ledger","Dates in the hidden ledger match the disappearances."]}),
  station("filing",0,370,320,"Filing Cabinet",{task:"File the household bills",mode:"sort",night:true,
    clue:["certificates","Forged Death Certificates","The dates contradict the official records."]}),
  station("sink",0,733,207,"Sink",{task:"Scrub the dishes",mode:"clean"}),
  station("stove",0,832,206,"Wood Stove",{task:"Tend the wood stove",mode:"sort"}),
  station("island",0,850,366,"Prep Island",{task:"Wipe the prep island",mode:"clean",
    clue:["rack","Cleaver Rack Photograph","The marked slot matches a tag in the workshop."],photo:true}),
  station("pantry",0,936,438,"Pantry",{clue:["residue","Pantry Residue Photo","An unusual mark is recorded for the case file."],photo:true}),
  station("trap",0,945,590,"Cellar Trapdoor",{task:"Sweep around the trapdoor",mode:"clean",travel:[2,222,395],gated:true}),
  station("hutch",0,489,190,"China Hutch",{task:"Polish the silverware",mode:"clean"}),
  station("table",0,551,295,"Banquet Table",{task:"Wipe the dining table",mode:"clean",hide:true}),
  station("foyer",0,485,590,"Hall Side Table",{task:"Sweep and dust the foyer",mode:"clean"}),
  station("up",0,607,439,"Grand Staircase",{travel:[1,530,466]}),
  station("roses",0,1090,333,"Rose Garden",{task:"Water the roses",mode:"sort",
    clue:["locket","Buried Silver Locket","A family photograph inside links it to a missing person."],portable:true}),
  station("bin",0,1113,615,"Trash Bin / Dead-Drop",{task:"Take out the garbage",mode:"sort",drop:true}),
  station("garage",0,882,774,"Garage Shelf",{clue:["receipt","Discarded Delivery Receipt","A late delivery was made to the cellar."],photo:true}),
  station("key",1,229,212,"Bedroom Nightstand",{key:true}),
  station("wardrobe",1,450,213,"Bedroom Wardrobe",{hide:true}),
  station("bath",1,286,619,"Tub & Vanity",{task:"Scrub the bathroom",mode:"clean",
    clue:["cabinet","Medicine Cabinet Photo","A label in the cabinet matches an entry in the ledger."],photo:true}),
  station("bed",1,602,271,"Servant's Cot & Trunk",{save:true}),
  station("down",1,528,454,"Grand Staircase",{travel:[0,608,469]}),
  station("roofup",1,809,452,"Roof Hatch",{travel:[3,388,425]}),
  station("trophy",1,761,637,"Trophy Chest",{clue:["trophy","Missing Person’s Name Tag","The chest holds an item from the missing-person file."],portable:true}),
  station("return",2,225,398,"Cellar Stairs",{travel:[0,942,552]}),
  station("crates",2,299,480,"Cellar Crates",{hide:true}),
  station("bench",2,551,406,"Workshop Table",{clue:["trace","Workshop Trace Photo","A numbered tag links the workbench to the recovered items."],photo:true}),
  station("cold",2,923,406,"Cold Storage Evidence",{clue:["cold","Cold Storage Evidence","The sealed records connect the workshop to the missing people."]}),
  station("roofdown",3,387,430,"Roof Hatch",{travel:[1,767,452]}),
  station("roofnote",3,739,350,"Roof Lookout",{clue:["route","Driveway Log","Notes hidden in the lookout mark the butcher’s irregular return times."],photo:true})
];

const dutyIds = ["hamper","linen","shelf","sink","island","foyer","roses","bin","bath"];
const clues = new Map(stations.filter(s=>s.clue).map(s=>[s.clue[0],s.clue]));
const important = new Set(["watch","ledger","certificates","locket","trophy","trace"]);
const safe = {floor:1,x:602,y:305};
const patrols = {
  0:[[553,586],[842,345],[550,293],[278,243],[308,513],[945,585]],
  1:[[528,457],[374,319],[289,233],[450,303],[686,454],[528,457]],
  2:[[228,403],[536,403],[897,404],[536,448]]
};

for (const floor of floors) {
  floor.walls = floor.rooms.flatMap(({x,y,w,h,doors})=>{
    return [["n",x,x+w,y],["s",x,x+w,y+h],["w",y,y+h,x],["e",y,y+h,x+w]].flatMap(([side,start,end,fixed])=>{
      const horizontal=side==="n"||side==="s";
      const gaps=doors.filter(([edge])=>edge===side).map(([,position])=>position).sort((a,b)=>a-b);
      let from=start;
      const pieces=[];
      for (const center of gaps) {
        pieces.push([from,center-29]);
        from=center+29;
      }
      pieces.push([from,end]);
      return pieces.map(([a,b])=>horizontal?[a,fixed,b,fixed]:[fixed,a,fixed,b]);
    });
  });
}

const clamp = (n,min,max)=>Math.max(min,Math.min(max,n));
const distance = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function roomAt(floor,x,y) {
  return floors[floor].rooms.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);
}
function blocked(floor,x,y,padding=14) {
  if (x<18||y<18||x>WORLD.w-18||y>WORLD.h-18) return true;
  if (!floors[floor].exterior && !roomAt(floor,x,y)) return true;
  return floors[floor].walls.some(([x1,y1,x2,y2])=>
    Math.hypot(x-clamp(x,x1,x2),y-clamp(y,y1,y2))<padding);
}
function lineOfSight(floor,a,b) {
  const steps=Math.ceil(distance(a,b)/9);
  for(let i=1;i<steps;i++) {
    if(blocked(floor,a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps,3)) return false;
  }
  return true;
}

export { WORLD, floors, stations, dutyIds, clues, important, safe, patrols,
  clamp, distance, roomAt, blocked, lineOfSight };
