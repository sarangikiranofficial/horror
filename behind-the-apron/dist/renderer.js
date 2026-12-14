"use strict";

import { WORLD, floors, stations, clamp, distance, roomAt, blocked, lineOfSight } from "./maps.js";

const $ = id=>document.getElementById(id);
const screen=$("screen");
const canvas2d=screen.getContext("2d");
const mini=$("mini");
const map2d=mini.getContext("2d");
const zoom=1.19;
const reduceMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
function resizeCanvases() {
  if(document.querySelector(".layout.prologue")) return;
  const rect=screen.getBoundingClientRect();
  if(!rect.width||!rect.height) return;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const width=Math.round(rect.width*dpr),height=Math.round(rect.height*dpr);
  if(screen.width!==width||screen.height!==height) {
    screen.width=width;
    screen.height=height;
  }
  canvas2d.imageSmoothingEnabled=true;
  canvas2d.imageSmoothingQuality="high";
}
window.addEventListener("resize",resizeCanvases);
const palettes={
  wood:["#a48365","#917458","#c3a080"], rug:["#94776b","#826357","#b38b77"],
  tile:["#9ba68f","#8c9886","#b4c0ab"], checker:["#bdb8a1","#777265","#d3c9ad"],
  cement:["#8b8782","#797777","#a9a29b"],cold:["#89a3ae","#6d8a99","#aec1c8"]
};

function box(ctx,x,y,w,h,fill,stroke) {
  ctx.fillStyle=fill;
  ctx.fillRect(x,y,w,h);
  if(stroke) {
    ctx.strokeStyle=stroke;
    ctx.lineWidth=3;
    ctx.strokeRect(x,y,w,h);
  }
}
function oval(ctx,x,y,rx,ry,fill,stroke) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fillStyle=fill;
  ctx.fill();
  if(stroke) {
    ctx.strokeStyle=stroke;
    ctx.lineWidth=3;
    ctx.stroke();
  }
}
function line(ctx,x,y,xx,yy,color,width=2) {
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.lineTo(xx,yy);
  ctx.lineWidth=width;
  ctx.strokeStyle=color;
  ctx.stroke();
}
function text(ctx,label,x,y,size,color,align="center") {
  ctx.font="bold "+size+"px Segoe UI, sans-serif";
  ctx.fillStyle=color;
  ctx.textAlign=align;
  ctx.textBaseline="middle";
  ctx.fillText(label,x,y);
}
function prop(ctx,x,y,w,h,fill) {
  box(ctx,x+5,y+8,w,h,"#1b151671");
  box(ctx,x,y,w,h,fill,"#25201d");
  box(ctx,x+3,y+3,w-6,5,"#fff0c038");
}
function dresser(ctx,x,y,w,h) {
  prop(ctx,x,y,w,h,"#674737");
  for(let i=10;i<h-3;i+=13) {
    line(ctx,x+4,y+i,x+w-4,y+i,"#3c2b23");
    oval(ctx,x+w/2,y+i+4,2,2,"#d3ad6d");
  }
}
function plant(ctx,x,y,size) {
  oval(ctx,x+4,y+6,size,size*.72,"#171b16a8");
  oval(ctx,x,y,size,size*.78,"#3e5036","#292d25");
  oval(ctx,x-5,y-5,size*.64,size*.52,"#67714a");
  oval(ctx,x+4,y+2,size*.5,size*.42,"#506141");
}

const furnishings={
  study:[[186,163,120,61,"books"],[325,291,61,52,"filing"],[185,282,79,41,"desk"],[300,215,42,49,"chair"]],
  dining:[[451,165,76,42,"hutch"],[475,239,158,113,"rug"],[500,263,108,63,"banquet"],[616,300,37,43,"cabinet"]],
  kitchen:[[700,171,70,60,"sink"],[799,171,62,60,"stove"],[899,174,75,50,"books"],
    [803,332,103,63,"prep"],[911,410,56,51,"books"],[916,568,59,44,"hatch"]],
  laundry:[[189,414,64,54,"washer"],[190,564,69,52,"cabinet"],[346,414,52,60,"books"],[176,491,45,33,"basket"],[352,579,52,38,"rack"]],
  foyer:[[570,400,76,65,"stairs"],[453,562,65,42,"desk"],[596,563,63,45,"rug"]],
  garage:[[837,741,72,55,"books"],[937,736,61,58,"desk"]],
  bedroom:[[199,183,62,46,"nightstand"],[261,167,138,130,"rug"],[273,171,115,111,"bed"],[419,182,68,65,"cabinet"],[202,306,103,42,"rug"],[446,309,41,42,"chair"]],
  quarters:[[571,178,74,74,"bed"],[573,251,62,35,"cabinet"],[744,171,79,44,"desk"]],
  hall:[[490,409,76,62,"stairs"],[783,420,48,50,"stairs"],[195,426,110,32,"rug"],[664,423,63,26,"desk"]],
  bath:[[193,565,78,52,"sink"],[248,596,80,57,"tub"],[408,562,78,61,"hutch"]],
  trophy:[[548,566,75,60,"hutch"],[726,606,74,56,"chest"],[774,553,65,39,"books"]],
  landing:[[184,368,73,62,"stairs"],[268,456,62,52,"crate"],[152,457,58,54,"crate"]],
  workshop:[[496,377,114,58,"prep"],[416,285,74,42,"stove"],[592,282,91,49,"books"],[608,458,80,49,"prep"],[422,471,61,44,"crate"]],
  locker:[[879,371,88,66,"chest"],[759,285,74,46,"cold"],[932,463,64,49,"books"],[764,468,59,49,"crate"]],
  roof:[[352,399,73,58,"stairs"],[688,325,98,55,"desk"],[292,275,98,53,"rug"]]
};

function furnish(ctx,[x,y,w,h,type]) {
  if(type==="cabinet") return dresser(ctx,x,y,w,h);
  const color={books:"#72604c",desk:"#b2865a",banquet:"#8b614d",sink:"#d8dcda",stove:"#525354",washer:"#e0ddd3",stairs:"#866251",rug:"#af5f59",bed:"#a98671",cold:"#8dacc0",filing:"#63777d",hutch:"#77574a",prep:"#c18b55",hatch:"#816243",nightstand:"#ab754c",tub:"#e5e2d8",chest:"#906046",chair:"#986c59",crate:"#88694b",basket:"#9e845b",rack:"#939c91"}[type];
  prop(ctx,x,y,w,h,color);
  if(type==="books") {
    for(let shelf=6;shelf<h-10;shelf+=22) {
      for(let book=5;book<w-7;book+=8) {
        const colors=["#d08c64","#7e9a90","#ccb17a","#a46e72","#9da275"];
        box(ctx,x+book,y+shelf+3+(book%3),6,13-(book%3),colors[(book+shelf)%colors.length]);
      }
      line(ctx,x+4,y+shelf+18,x+w-4,y+shelf+18,"#412e28",3);
    }
  }
  if(["stairs","rug","hatch"].includes(type)) {
    for(let i=8;i<h-4;i+=8) line(ctx,x+5,y+i,x+w-5,y+i,"#38282b9c");
  }
  if(type==="stairs") {
    line(ctx,x+5,y+3,x+5,y+h-3,"#d5ae7e",4);
    line(ctx,x+w-5,y+3,x+w-5,y+h-3,"#d5ae7e",4);
    for(const dx of [4,w-4]) for(const dy of [5,h-5]) oval(ctx,x+dx,y+dy,4,4,"#684c39","#c7a174");
  }
  if(type==="rug") {
    box(ctx,x+6,y+6,w-12,h-12,"#935d56","#d6ae82");
    for(let dy=15;dy<h-12;dy+=17) for(let dx=13;dx<w-10;dx+=20) {
      line(ctx,x+dx-4,y+dy,x+dx,y+dy-4,"#d3a8828c",1);
      line(ctx,x+dx,y+dy-4,x+dx+4,y+dy,"#d3a8828c",1);
    }
  }
  if(type==="crate") {
    box(ctx,x+5,y+5,w-10,h-10,"#a5855e","#594531");
    line(ctx,x+7,y+7,x+w-7,y+h-7,"#5e4834",4);
    line(ctx,x+w-7,y+7,x+7,y+h-7,"#6f5439",4);
  }
  if(type==="basket"||type==="rack") {
    for(let i=5;i<w-3;i+=5) line(ctx,x+i,y+5,x+i,y+h-4,"#d8c6a08f",1.4);
    for(let i=7;i<h-4;i+=7) line(ctx,x+4,y+i,x+w-4,y+i,"#594f3b75",1.4);
    box(ctx,x+9,y+7,w-18,h*.43,"#b4b8ae","#676f69");
  }
  if(type==="chair") {
    box(ctx,x+8,y+10,w-16,h-19,"#ac7864","#6b4e40");
    line(ctx,x+5,y+7,x+5,y+h-9,"#5c4539",4);
    line(ctx,x+w-5,y+7,x+w-5,y+h-9,"#5c4539",4);
  }
  if(type==="hatch"||type==="chest") {
    box(ctx,x+6,y+5,w-12,h-11,"#0000","#50382b");
    box(ctx,x+w/2-5,y+h*.66,10,7,"#e5bd76","#472c21");
  }
  if(type==="bed") {
    box(ctx,x+7,y+7,w-14,h*.28,"#d0bbc1","#6e565b");
    box(ctx,x+6,y+h*.41,w-12,h*.50,"#77545d","#5e4246");
  }
  if(type==="banquet") {
    box(ctx,x+w/2-10,y+3,20,h-6,"#aa7269");
    for(const dx of [.22,.78]) for(const dy of [.22,.63]) {
      oval(ctx,x+w*dx,y+h*dy,10,8,"#e9dfc9","#594438");
      oval(ctx,x+w*dx,y+h*dy,4,3,"#c8aa88");
    }
    for(let i=12;i<w-6;i+=23) {
      box(ctx,x+i,y-7,13,7,"#6b4a36","#402e26");
      box(ctx,x+i,y+h,13,7,"#6b4a36","#402e26");
    }
  }
  if(type==="desk") {
    box(ctx,x+12,y+11,w*.31,h*.44,"#e9d6ac","#735c47");
    line(ctx,x+16,y+18,x+25,y+18,"#8e755b");
    oval(ctx,x+w*.77,y+h*.45,7,6,"#b4c5b0","#594438");
  }
  if(type==="prep") {
    box(ctx,x+14,y+10,38,h-22,"#e7bf84","#734b31");
    for(let i=0;i<3;i++) oval(ctx,x+23+i*8,y+h*.48,4,4,"#94a660");
    box(ctx,x+w-32,y+14,20,5,"#b9bebd","#34343a");
  }
  if(type==="washer") {
    oval(ctx,x+w/2,y+h*.56,16,15,"#546c78","#30393e");
    oval(ctx,x+w/2,y+h*.56,10,9,"#96bec6");
    oval(ctx,x+w/2-3,y+h*.58,5,4,"#cdc5ad");
    line(ctx,x+w/2-5,y+h*.44,x+w/2+3,y+h*.42,"#d9e3da",1.4);
    line(ctx,x+7,y+13,x+w-7,y+13,"#8d999c");
    oval(ctx,x+w-23,y+8,3,3,"#697778");
    oval(ctx,x+w-12,y+8,2,2,"#72a991");
  }
  if(type==="sink"||type==="tub") {
    oval(ctx,x+w*.49,y+h*.54,w*.36,h*.31,"#9baeb1","#6b8186");
    oval(ctx,x+w*.49,y+h*.54,w*.28,h*.23,"#b6cccb");
    line(ctx,x+w*.5,y+5,x+w*.5,y+15,"#5e797c",4);
    oval(ctx,x+w*.56,y+h*.64,3,2,"#677e83");
    if(type==="tub") box(ctx,x+9,y+h-12,10,5,"#d4ad8a","#9a7d67");
  }
  if(type==="stove") {
    for(const dx of [.30,.70]) for(const dy of [.27,.60]) {
      oval(ctx,x+w*dx,y+h*dy,8,7,"#22282a","#889192");
      oval(ctx,x+w*dx,y+h*dy,4,3,"#51595a");
    }
    for(let i=0;i<4;i++) oval(ctx,x+15+i*10,y+h-6,2,2,"#e0b36c");
  }
  if(type==="hutch"||type==="filing") {
    for(let i=9;i<h-6;i+=13) {
      line(ctx,x+4,y+i,x+w-4,y+i,"#384248");
      if(type==="filing") box(ctx,x+w/2-5,y+i+3,10,4,"#c8ceb7");
      else for(let j=12;j<w-5;j+=12) oval(ctx,x+j,y+i+5,4,3,"#c8c6a6");
    }
  }
  if(type==="nightstand") {
    oval(ctx,x+17,y+16,10,9,"#efcd85","#6a4d34");
    oval(ctx,x+w-25,y+h-16,4,4,"#6e5235","#e4c780");
    line(ctx,x+w-21,y+h-16,x+w-11,y+h-16,"#ffe2a2",2);
    line(ctx,x+w-14,y+h-16,x+w-14,y+h-12,"#ffe2a2",2);
  }
  if(type==="cold") {
    box(ctx,x+8,y+8,w-16,h-16,"#60737d","#b4c1b8");
    for(let i=15;i<h-13;i+=7) line(ctx,x+15,y+i,x+w-15,y+i,"#a5b7be63",1);
    box(ctx,x+w-24,y+h/2-5,11,8,"#9aa4a6","#3c454a");
  }
}

function taskObject(ctx,type,x,y,scale=1) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  switch(type) {
    case "plates":
      for(const [px,py] of [[-12,8],[12,6],[0,-11]]) {
        oval(ctx,px,py,17,13,"#d6cdb8","#675749");
        oval(ctx,px,py,11,8,"#eee4ca","#a6967d");
        oval(ctx,px+3,py+2,5,3,"#8e643d93");
      }
      break;
    case "sponge":
    case "rag":
      prop(ctx,-25,-13,50,26,type==="sponge"?"#d7ad5b":"#a0b88e");
      for(let i=0;i<16;i++) oval(ctx,(i*13)%45-22,(i*7)%19-9,1.5,1.3,"#554d3867");
      break;
    case "cloth":
    case "folded":
      silhouette(ctx,type==="cloth"?"#a8b3a9":"#c6c0ad",path=>{
        path.moveTo(-30,-14);
        path.lineTo(-5,-21);
        path.lineTo(27,-16);
        path.lineTo(34,16);
        path.lineTo(-27,22);
      });
      for(let i=-15;i<25;i+=10) line(ctx,i,-13,i-3,13,"#6f7a7180",1.4);
      break;
    case "detergent":
      prop(ctx,-16,-16,34,42,"#8aaaab");
      box(ctx,-5,-26,13,13,"#62798f","#435362");
      box(ctx,-10,-3,23,16,"#dae1ca");
      text(ctx,"SOAP",1,5,8,"#405c69");
      break;
    case "tap":
      line(ctx,-12,19,-12,-13,"#6f8c91",9);
      line(ctx,-12,-13,13,-13,"#a9c0be",9);
      line(ctx,13,-13,13,0,"#6f8c91",8);
      line(ctx,-22,17,0,17,"#b6c4bb",5);
      break;
    case "dial":
      oval(ctx,0,0,20,20,"#a2a09a","#504c48");
      oval(ctx,0,0,14,14,"#d1cabc","#6a665e");
      line(ctx,0,0,8,-8,"#373a3c",3);
      break;
    case "duster":
    case "broom":
      line(ctx,-31,18,21,-13,"#967350",7);
      oval(ctx,17,-11,type==="duster"?17:22,11,"#c5ad73","#6b5437");
      for(let i=4;i<29;i+=6) line(ctx,i,-17,i+4,-6,"#997d50",1.3);
      break;
    case "bag":
      silhouette(ctx,"#444d49",path=>{
        path.moveTo(-7,-17);
        path.quadraticCurveTo(-31,9,-23,20);
        path.quadraticCurveTo(0,34,23,20);
        path.quadraticCurveTo(31,9,7,-17);
      });
      box(ctx,-8,-23,16,9,"#596963","#303832");
      line(ctx,-15,11,-10,-5,"#87918a",2);
      break;
    case "watering":
      oval(ctx,0,4,23,18,"#7e9a91","#354d46");
      line(ctx,14,4,35,-11,"#728b80",7);
      line(ctx,32,-13,40,-8,"#a4bdb1",6);
      oval(ctx,-15,-9,9,12,"#282b28","#80998c");
      break;
    case "wood":
      for(const dy of [-13,0,13]) {
        prop(ctx,-27,dy,54,10,"#8b6545");
        line(ctx,-19,dy+5,21,dy+5,"#b48c62",1.3);
      }
      break;
    case "paper":
      box(ctx,-19,-23,38,46,"#ded0af","#786547");
      for(let row=-13;row<18;row+=7) line(ctx,-12,row,12,row,"#857259",1.7);
      break;
    case "cutlery":
      for(const dx of [-13,0,13]) {
        line(ctx,dx,22,dx,-15,"#9ca9a9",4);
        oval(ctx,dx,-16,5,8,"#d4d8cc","#647173");
      }
      break;
    case "roses":
      for(const [px,py] of [[-23,-6],[7,-13],[18,10],[-9,13]]) {
        line(ctx,px,py,px+2,py+14,"#557552",4);
        oval(ctx,px,py,9,7,"#ab5d6a","#5c3641");
      }
      break;
    case "line":
    case "rack":
    case "shelf":
      prop(ctx,-47,-24,94,48,type==="shelf"?"#8a6d4c":"#758584");
      for(let i=-37;i<=38;i+=12) line(ctx,i,-18,i,18,"#c8c4ad",2);
      break;
    case "bin":
      prop(ctx,-37,-30,74,60,"#83958c");
      for(let i=-27;i<=28;i+=11) line(ctx,i,-19,i,25,"#4c625b",2.3);
      box(ctx,-42,-34,84,11,"#a1aaa0","#34403d");
      break;
    default: {
      const furniture={basin:"sink",board:"prep",drawer:"filing",tiles:"hatch"}[type]??type;
      furnish(ctx,[-47,-37,94,74,furniture]);
    }
  }
  ctx.restore();
}

function drawWorkbench(task,time) {
  const ctx=task.canvas.getContext("2d");
  const width=task.canvas.width,height=task.canvas.height;
  const [,source,target,verb]=task.steps[task.progress];
  const progress=task.animation?clamp((time-task.animation.at)/task.animation.duration,0,1):0;
  const moving=Boolean(task.animation);
  box(ctx,0,0,width,height,"#463528");
  for(let y=10;y<height;y+=14) line(ctx,0,y,width,y,"#96714a33",1);
  box(ctx,33,30,197,151,"#5a4636","#8a6b50");
  box(ctx,317,30,206,151,"#504338","#b29a71");
  if(task.selected||task.pointer) box(ctx,33,30,197,151,"#bc9e6323","#eac891");
  taskObject(ctx,target,420,106,1.28);

  if(task.station.id==="sink"&&task.progress>=1&&target==="basin") {
    oval(ctx,419,121,42,17,"#7db7caab","#b8e2db");
    if(task.progress>=2) {
      oval(ctx,419,117,30,18,"#e7dcc1","#7b8d87");
      oval(ctx,419,117,21,12,"#f3ead4","#c6bdac");
      if(task.progress<=3) oval(ctx,423,117,11*(1-progress),6,"#886341ab");
    }
  }
  if(task.station.id==="hamper"&&task.progress>=1&&target==="washer") {
    ctx.save();
    ctx.translate(420,111);
    ctx.rotate(verb==="spin"?progress*Math.PI*9:0);
    oval(ctx,0,0,17,12,"#8796a3");
    line(ctx,-12,-3,9,6,"#c1bbb2",5);
    oval(ctx,5,-6,3,3,"#d2e1d0");
    ctx.restore();
  }
  if(task.station.id==="linen"&&task.progress>0&&target==="board") {
    const fold=(task.progress-1)+(verb==="fold"?progress:0);
    ctx.save();
    ctx.translate(420,107);
    ctx.scale(1-fold*.23,1);
    taskObject(ctx,"cloth",0,0,1.2);
    ctx.restore();
  }
  let x=task.pointer?.x??132,y=task.pointer?.y??107;
  if(moving) {
    const travel=clamp(progress*2.1,0,1);
    x=132+(420-132)*travel;
    y=107-Math.sin(travel*Math.PI)*24;
    if(verb==="scrub") x+=Math.sin(progress*19)*23*travel;
    if(["fill","pour"].includes(verb)&&progress>.35) {
      for(let i=0;i<13;i++) {
        const drop=(progress*106+i*13)%48;
        oval(ctx,397+(i%7)*7,80+drop,2.1,4,"#d6eef0bf");
      }
    }
    if(verb==="scrub"&&travel>.5) {
      for(let i=0;i<8;i++) oval(ctx,390+(i*17)%55,85+(i*13)%45,4+i%3,4,"#d4e9df93");
    }
  }
  if(!(moving&&verb==="spin"&&progress>.42)) taskObject(ctx,source,x,y,1.12);
  text(ctx,task.selected?"ITEM SELECTED":"PICK UP",132,201,13,"#e3ca9f");
  text(ctx,["fill","spin","press"].includes(verb)?"WORK AREA":"DROP OR SCRUB HERE",420,201,13,"#e3ca9f");
}

const floorArt=floors.map((floor,index)=>{
  const layer=document.createElement("canvas");
  layer.width=WORLD.w;
  layer.height=WORLD.h;
  const ctx=layer.getContext("2d");
  box(ctx,0,0,WORLD.w,WORLD.h,index===0?"#788463":"#424449");
  if(index===0) {
    box(ctx,509,650,101,200,"#7c7060");
    box(ctx,605,676,548,51,"#786b57");
    box(ctx,1000,477,155,68,"#80705c");
    box(ctx,1059,545,90,180,"#736553");
    box(ctx,1048,249,93,149,"#645545","#3a332a");
    for(let x=30;x<1180;x+=35) for(let y=58;y<835;y+=31) {
      if((x<150||x>1015||y<130||y>650) && (x*7+y*11)%23<6) oval(ctx,x,y,6,3,"#7f805649");
    }
    for(const [x,y,r] of [[56,218,34],[91,350,29],[56,504,36],[106,690,33],[389,754,30],[698,769,32],[1120,153,35],[1093,320,21],[1095,364,19],[1141,789,29]]) plant(ctx,x,y,r);
    for(const [x,y] of [[1073,288],[1105,308],[1080,352],[1114,369],[1068,374]]) {
      line(ctx,x,y,x+4,y+11,"#324d3b",3);
      oval(ctx,x,y,6,5,"#c6717c","#67424b");
    }
    for(let x=80;x<1155;x+=35) box(ctx,x,85,28,10,"#82745a","#353029");
    prop(ctx,1093,595,38,40,"#81847a");
    for(let i=7;i<34;i+=7) line(ctx,1093+i,605,1093+i,630,"#4e5b57");
    box(ctx,1090,592,44,10,"#a0a89a","#434b46");
  }
  for(const r of floor.rooms) {
    const [base,dark,light]=palettes[r.type];
    box(ctx,r.x+8,r.y+10,r.w,r.h,"#17141988");
    box(ctx,r.x,r.y,r.w,r.h,base);
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x,r.y,r.w,r.h);
    ctx.clip();
    const cell=r.type==="wood"?17:25;
    for(let y=r.y;y<r.y+r.h;y+=cell) {
      for(let x=r.x;x<r.x+r.w;x+=r.type==="wood"?72:cell) {
        const alternating=(Math.floor((y-r.y)/cell)+Math.floor((x-r.x)/cell))%2;
        const blockWidth=r.type==="wood"?71:cell-1;
        box(ctx,x,y,blockWidth,cell-1,alternating?base:dark);
        if(r.type==="wood") {
          const offset=(x*13+y*7)%23;
          line(ctx,x+offset,y+6,x+offset+26,y+6,"#47332640",1);
          line(ctx,x+3,y+12,x+blockWidth-4,y+12,"#eee0b426",1);
        }
      }
      line(ctx,r.x,y+2,r.x+r.w,y+2,light+"55",1);
    }
    const grainCount=Math.floor(r.w*r.h/1900);
    for(let i=0;i<grainCount;i++) {
      const seed=(i*7919+r.x*37+r.y*101)>>>0;
      const gx=r.x+seed%r.w;
      const gy=r.y+Math.floor(seed/11)%r.h;
      if(r.type==="wood"&&i%3===0) {
        line(ctx,gx,gy,gx+8+(seed%24),gy+(seed%3-1),i%2?"#2e201a35":"#f2dfbd28",.8);
      } else {
        oval(ctx,gx,gy,.7+(seed%3)*.35,.6+(seed%2)*.35,i%2?"#29221d2a":"#fff1d21c");
      }
    }
    box(ctx,r.x+5,r.y+5,r.w-10,15,index===2?"#5a5e5d":"#6b5140","#3c352e");
    for(let px=r.x+13;px<r.x+r.w-28;px+=42) {
      box(ctx,px,r.y+7,29,10,index===2?"#747f7e":"#886e55","#463d32");
    }
    if(index===2) {
      line(ctx,r.x+17,r.y+26,r.x+r.w-18,r.y+26,"#333b3c",7);
      line(ctx,r.x+17,r.y+24,r.x+r.w-18,r.y+24,"#849490",2);
      if(r.id==="locker") for(let i=20;i<r.w-12;i+=29) {
        line(ctx,r.x+i,r.y+19,r.x+i+2,r.y+34+(i%13),"#a9cad8",2);
      }
    }
    for(const item of furnishings[r.id]) furnish(ctx,item);
    const lampX=r.x+r.w*.64,lampY=r.y+32;
    const lamp=ctx.createRadialGradient(lampX,lampY,4,lampX,lampY,index===2?63:49);
    lamp.addColorStop(0,r.id==="locker"?"#c4e5ef8c":"#ffe0a87f");
    lamp.addColorStop(1,"#f6d1a000");
    ctx.fillStyle=lamp;
    ctx.fillRect(lampX-65,lampY-50,130,120);
    oval(ctx,lampX,lampY,4,5,r.id==="locker"?"#d5f3fa":"#ffe1ac","#715747");
    ctx.restore();
  }
  for(const [x,y,xx,yy] of floor.walls) {
    line(ctx,x+2,y+5,xx+2,yy+5,"#1210139c",13);
    line(ctx,x,y,xx,yy,"#271e1b",10);
    line(ctx,x,y-2,xx,yy-2,"#9a8266",3);
  }
  return layer;
});

const camera={x:null,y:null,floor:-1,last:0};

function silhouette(ctx,fill,trace) {
  ctx.beginPath();
  trace(ctx);
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.fill();
  ctx.strokeStyle="#18191c";
  ctx.lineWidth=1.7;
  ctx.stroke();
}

function human(ctx,x,y,npc,direction,walking,t) {
  const stride=walking?Math.sin(t*20)*3.5:0;
  const breathe=walking?0:Math.sin(t*2.3+(npc?1.2:0))*.62;
  const jacket=npc?"#694c46":"#303946";
  const clothLight=npc?"#a27b69":"#d7d0bf";
  oval(ctx,x+3,y+4,18,12,"#17181b70");
  ctx.save();
  ctx.translate(x,y+breathe);
  ctx.scale(1.16,1.16);
  ctx.rotate(Math.atan2(direction.x,-direction.y));
  ctx.lineCap="round";
  ctx.lineJoin="round";

  for(const side of [-1,1]) {
    const footY=13+stride*side;
    silhouette(ctx,"#2d3034",path=>{
      path.ellipse(side*5.8,footY,3.5,5.1,side*.19,0,Math.PI*2);
    });
    line(ctx,side*5.8-1,footY+3,side*5.8+1,footY+3,"#72706b",.8);
    silhouette(ctx,jacket,path=>{
      path.moveTo(side*10,-7);
      path.quadraticCurveTo(side*16,-7,side*17,1+stride*side);
      path.quadraticCurveTo(side*17,6+stride*side,side*13,7+stride*side);
      path.lineTo(side*9,3);
    });
    line(ctx,side*13,-4,side*15,1+stride*side,clothLight,1);
  }

  const fabric=ctx.createLinearGradient(-12,-8,12,13);
  fabric.addColorStop(0,npc?"#82615a":"#65737c");
  fabric.addColorStop(.54,jacket);
  fabric.addColorStop(1,npc?"#493733":"#2b3037");
  silhouette(ctx,fabric,path=>{
    path.moveTo(-12,-6);
    path.quadraticCurveTo(-8,-11,0,-10);
    path.quadraticCurveTo(8,-11,12,-6);
    path.quadraticCurveTo(14,4,10,11);
    path.quadraticCurveTo(0,16,-10,11);
    path.quadraticCurveTo(-14,4,-12,-6);
  });
  line(ctx,-9,3,-6,10,clothLight,1.1);
  line(ctx,9,2,6,10,"#25262a",1.35);
  line(ctx,-6,11,4,12,npc?"#927b67":"#697982",1);

  if(npc) {
    silhouette(ctx,"#b7a792",path=>{
      path.moveTo(-5,-4);
      path.lineTo(5,-4);
      path.lineTo(8,9);
      path.quadraticCurveTo(0,13,-8,9);
    });
    line(ctx,-4,8,4,8,"#8a7b6b",1);
    oval(ctx,0,-8,8,7,"#a4806d","#332825");
    oval(ctx,0,-10,7.4,5.4,"#594439");
    line(ctx,-4,-13,2,-14,"#977964",1.2);
  } else {
    silhouette(ctx,"#252d38",path=>{
      path.moveTo(-10,-5); path.quadraticCurveTo(0,-11,10,-5);
      path.lineTo(13,8); path.quadraticCurveTo(0,17,-13,8); path.closePath();
    });
    silhouette(ctx,"#e3dccb",path=>{
      path.moveTo(-6,-4); path.lineTo(6,-4); path.lineTo(8,9);
      path.quadraticCurveTo(0,14,-8,9); path.closePath();
    });
    line(ctx,-7,-5,-3,-10,"#e8dfca",1.8);
    line(ctx,7,-5,3,-10,"#e8dfca",1.8);
    line(ctx,-5,0,5,0,"#aaa08d",.8);
    box(ctx,-3,3,6,4,"#b9ae99","#877c6a");
    oval(ctx,0,-8,7,6,"#bea48d","#302723");
    oval(ctx,-.5,-12,8,5.2,"#352720","#1c1715");
    oval(ctx,-7,-8,3.7,4.2,"#29201b","#171412");
    line(ctx,-3,-13,3,-14,"#795c48",1);
    line(ctx,-7,4,-10,9,"#e7deca",1.2);
    line(ctx,7,4,10,9,"#e7deca",1.2);
    oval(ctx,13,-4+stride*.35,3.6,4.2,"#bda28a","#282625");
    silhouette(ctx,"#69747a",path=>{
      path.moveTo(11,-3+stride*.35); path.lineTo(10.5,-11);
      path.lineTo(15.5,-11); path.lineTo(15,-3+stride*.35);
    });
    oval(ctx,13,-12,3,2,"#e8dcae","#564936");
  }
  ctx.restore();
}

function flashlight(ctx,player) {
  const direction=Math.atan2(player.dir.y,player.dir.x);
  const source={x:player.x+player.dir.x*11-player.dir.y*13,y:player.y+player.dir.y*11+player.dir.x*13};
  const range=112;
  const glow=ctx.createRadialGradient(source.x,source.y,3,source.x,source.y,range);
  glow.addColorStop(0,"#ffe2a86a");
  glow.addColorStop(.45,"#ffe1a44c");
  glow.addColorStop(1,"#ffdb9200");
  ctx.beginPath();
  ctx.moveTo(source.x,source.y);
  for(let ray=0;ray<=14;ray++) {
    const angle=direction+(ray/14-.5)*.60;
    const dx=Math.cos(angle),dy=Math.sin(angle);
    let reach=4;
    while(reach<range&&!blocked(player.floor,source.x+dx*reach,source.y+dy*reach,3)) reach+=4;
    ctx.lineTo(source.x+dx*reach,source.y+dy*reach);
  }
  ctx.closePath();
  ctx.fillStyle=glow;
  ctx.fill();
}

function drawWorld(state,now) {
  resizeCanvases();
  const ctx=canvas2d;
  const player=state.player;
  const night=state.night||player.floor===2;
  const vw=screen.width/zoom,vh=screen.height/zoom;
  const targetX=clamp(player.x-vw/2,0,WORLD.w-vw);
  const targetY=clamp(player.y-vh/2,0,WORLD.h-vh);
  if(camera.floor!==player.floor||camera.x===null) {
    camera.x=targetX;
    camera.y=targetY;
  } else {
    const cameraDt=clamp(now-camera.last,0,.05);
    const follow=1-Math.exp(-cameraDt*8.5);
    camera.x+=(targetX-camera.x)*follow;
    camera.y+=(targetY-camera.y)*follow;
  }
  camera.floor=player.floor;
  camera.last=now;
  const cameraX=clamp(camera.x,0,WORLD.w-vw);
  const cameraY=clamp(camera.y,0,WORLD.h-vh);
  ctx.setTransform(1,0,0,1,0,0);
  box(ctx,0,0,screen.width,screen.height,"#100d10");
  ctx.setTransform(zoom,0,0,zoom,-cameraX*zoom,-cameraY*zoom);
  ctx.drawImage(floorArt[player.floor],0,0);
  const light=ctx.createRadialGradient(player.x,player.y,70,player.x,player.y,night?385:460);
  light.addColorStop(0,night?"#242d4a13":"#ffe3a318");
  light.addColorStop(.55,night?"#26345731":"#21161808");
  light.addColorStop(1,night?"#20294464":"#261b2638");
  ctx.fillStyle=light;
  ctx.fillRect(0,0,WORLD.w,WORLD.h);
  const current=roomAt(player.floor,player.x,player.y);
  if(current) {
    const lampX=current.x+current.w*.64;
    const lampY=current.y+32;
    const flicker=.78+.08*Math.sin(now*2.7)+.035*Math.sin(now*8.1+lampX);
    const pool=ctx.createRadialGradient(lampX,lampY,6,lampX,lampY,112);
    pool.addColorStop(0,"rgba(255,207,135,"+(.14*flicker)+")");
    pool.addColorStop(1,"rgba(255,188,104,0)");
    ctx.save();
    ctx.globalCompositeOperation="screen";
    ctx.fillStyle=pool;
    ctx.fillRect(lampX-112,lampY-112,224,224);
    ctx.restore();
  }
  for(const r of floors[player.floor].rooms) {
    if(r===current) continue;
    box(ctx,r.x+5,r.y+5,r.w-10,r.h-10,night?"#24305124":"#1f183021");
  }
  if(night&&!player.hidden) flashlight(ctx,player);
  let label;
  let labelDistance=98;
  for(const s of stations) {
    if(s.floor!==player.floor || distance(s,player)>275) continue;
    const d=distance(s,player);
    const accessible=d<98&&lineOfSight(player.floor,player,s);
    const active=d<47&&accessible;
    const revealed=state.finished.includes(s.id);
    oval(ctx,s.x,s.y,active?10:6,active?8:5,active?"#ffe1a1":revealed?"#a0d6ac":"#deb981","#3c302d");
    if(accessible&&d<labelDistance) {
      label=s;
      labelDistance=d;
    }
  }
  if(state.npc.floor===player.floor&&lineOfSight(player.floor,player,state.npc)) {
    human(ctx,state.npc.x,state.npc.y,true,state.npc.dir,state.npc.moving,now);
  }
  for(const ripple of state.ripples) {
    if(ripple.floor!==player.floor) continue;
    const a=clamp(1-(state.time-ripple.at)/.75,0,1);
    const r=5+(1-a)*ripple.radius;
    ctx.globalAlpha=a*.54;
    oval(ctx,ripple.x,ripple.y,r,r*.63,"#0000",ripple.npc?"#e28b75":"#ebd2a4");
    ctx.globalAlpha=1;
  }
  if(player.hidden) oval(ctx,player.x,player.y,15,9,"#1b2026aa","#94aa9e");
  else human(ctx,player.x,player.y,false,player.dir,player.moving,now);
  if(label) {
    const width=label.name.length*7.4+18;
    box(ctx,label.x-width/2,label.y-28,width,20,"#292323e8","#e2bc7c");
    text(ctx,label.name,label.x,label.y-18,13,"#fff3d9");
  }
  ctx.setTransform(1,0,0,1,0,0);
}

const mapNames={
  kitchen:"Kitchen",dining:"Dining",laundry:"Laundry",garage:"Garage",bedroom:"Master Bed",
  quarters:"Quarters",hall:"Hallway",bath:"Bathroom",trophy:"Trophy Room",landing:"Cellar Stairs",
  locker:"Cold Storage",roof:"Roof Terrace"
};
function renderMap(state,ctx,width,height,full) {
  const {floor,x,y}=state.player;
  const level=floors[floor];
  const inset=full?25:13;
  const left=level.exterior?136:Math.min(...level.rooms.map(r=>r.x))-16;
  const right=level.exterior?1155:Math.max(...level.rooms.map(r=>r.x+r.w))+16;
  const top=Math.min(...level.rooms.map(r=>r.y))-16;
  const bottom=level.exterior?832:Math.max(...level.rooms.map(r=>r.y+r.h))+16;
  const scale=Math.min((width-inset*2)/(right-left),(height-inset*2)/(bottom-top));
  const mapX=value=>(value-left)*scale+(width-(right-left)*scale)/2;
  const mapY=value=>(value-top)*scale+(height-(bottom-top)*scale)/2;
  box(ctx,0,0,width,height,"#242b2b");
  if(level.exterior) {
    line(ctx,mapX(555),mapY(641),mapX(555),mapY(703),"#7d8067",full?18:10);
    line(ctx,mapX(555),mapY(703),mapX(1109),mapY(703),"#7d8067",full?18:10);
    line(ctx,mapX(1109),mapY(703),mapX(1109),mapY(460),"#7d8067",full?18:10);
    text(ctx,"YARD",mapX(1070),mapY(410),full?22:15,"#f2e6ca");
  }
  for(const r of level.rooms) {
    const known=state.explored.includes(r.id);
    const current=roomAt(floor,x,y)?.id===r.id;
    box(ctx,mapX(r.x),mapY(r.y),r.w*scale,r.h*scale,current?"#516e62":known?"#675847":"#424b4d");
    const name=full&&r.w>=245?r.name:mapNames[r.id]??r.name;
    const size=Math.min(full?22:16,r.w*scale/(name.length*.61+1));
    text(ctx,name,mapX(r.x+r.w/2),mapY(r.y+r.h/2),size,known?"#fff3d7":"#d0d3ca");
  }
  for(const [x1,y1,x2,y2] of level.walls) line(ctx,mapX(x1),mapY(y1),mapX(x2),mapY(y2),"#c1a585",full?3:2.4);
  for(const s of stations) {
    if(s.floor!==floor||(!s.travel&&!s.drop)) continue;
    const marker=full?7:4.5;
    box(ctx,mapX(s.x)-marker/2,mapY(s.y)-marker/2,marker,marker,s.drop?"#f5a79e":"#f5cc89","#2b2827");
  }
  oval(ctx,mapX(x),mapY(y),full?7:5,full?7:5,"#baf7d4","#263f3d");
}
function drawMini(state) {
  renderMap(state,map2d,mini.width,mini.height,false);
}
function drawFloorPlan(state,canvas) {
  renderMap(state,canvas.getContext("2d"),canvas.width,canvas.height,true);
}

function storyPortrait(ctx,x,y,person) {
  const uniform={hale:"#626d69",ellis:"#38434e",voss:"#59423d"}[person];
  const skin=person==="hale"?"#be9780":"#b1947b";
  ctx.save();
  ctx.translate(x,y);
  silhouette(ctx,uniform,path=>{
    path.moveTo(-83,92);
    path.bezierCurveTo(-71,37,-67,26,-28,13);
    path.lineTo(28,13);
    path.bezierCurveTo(67,26,71,37,83,92);
  });
  silhouette(ctx,skin,path=>{
    path.moveTo(-31,-26);
    path.bezierCurveTo(-34,-69,28,-73,32,-29);
    path.quadraticCurveTo(26,22,1,23);
    path.quadraticCurveTo(-25,19,-31,-26);
  });
  if(person==="ellis") {
    oval(ctx,0,-37,43,9,"#23282b","#17181a");
    silhouette(ctx,"#42494e",path=>{
      path.moveTo(-30,-39);
      path.lineTo(-22,-68);
      path.quadraticCurveTo(0,-81,22,-67);
      path.lineTo(30,-39);
    });
    line(ctx,-28,-43,27,-43,"#8d8072",4);
  } else {
    silhouette(ctx,person==="hale"?"#504440":"#392f2c",path=>{
      path.moveTo(-34,-33);
      path.quadraticCurveTo(-39,-73,0,-72);
      path.quadraticCurveTo(34,-72,34,-35);
      path.lineTo(15,-52);
      path.lineTo(-27,-39);
    });
  }
  line(ctx,-19,-21,-8,-21,"#463c39",2.5);
  line(ctx,9,-21,20,-22,"#463c39",2.5);
  line(ctx,-6,3,7,3,"#59473e",2);
  if(person==="hale") {
    box(ctx,-57,50,17,8,"#ccb280","#292b2a");
    oval(ctx,45,53,7,10,"#b4a36c","#343534");
  }
  if(person==="voss") {
    box(ctx,-34,34,68,58,"#c7b49c","#4d3f39");
    line(ctx,-31,37,-22,14,"#c7b49c",4);
    line(ctx,31,37,22,14,"#c7b49c",4);
  }
  if(person==="ellis") {
    line(ctx,-26,31,-8,57,"#94877c",3);
    line(ctx,26,31,8,57,"#94877c",3);
  }
  ctx.restore();
}

function newspaper(ctx,age) {
  ctx.save();
  ctx.translate(455,225+48*Math.exp(-age*2.7));
  ctx.rotate(-.075+Math.sin(age*.9)*Math.exp(-age)*.1);
  box(ctx,-216,-142,432,323,"#cebda0","#484038");
  box(ctx,-201,-128,402,292,"#d9c9ab","#918068");
  text(ctx,"THE HOLLOW CHRONICLE",0,-104,27,"#302827");
  line(ctx,-178,-82,178,-82,"#4e3c35",2);
  text(ctx,"TWO MORE FOUND DEAD",0,-56,28,"#512e2c");
  text(ctx,"POLICE REPORT NO IDENTIFIED SUSPECT",-177,-28,12,"#4b3b34","left");
  box(ctx,-177,-5,164,102,"#716a61","#4d443c");
  for(let i=0;i<3;i++) {
    oval(ctx,-151+i*55,25,15,19,"#a1998a");
    box(ctx,-170+i*55,45,37,38,"#a1998a");
  }
  for(let i=0;i<10;i++) {
    const y=-3+i*10;
    line(ctx,3,y,172-(i*13)%31,y,"#796d60",2);
  }
  for(let i=0;i<4;i++) line(ctx,-176,114+i*10,176-(i*29)%74,114+i*10,"#796d60",2);
  ctx.restore();
}

function drawStory(panel,now,age,thunderAge) {
  const ctx=canvas2d;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle="#050505";
  ctx.fillRect(0,0,900,590);
  if(panel<0) {
    const title="HOLLOW HOUSE · CASE FILE 07";
    const shown=title.slice(0,Math.max(0,Math.floor(age*13)));
    ctx.font="24px Georgia, serif";
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillStyle="#f2eee8";
    ctx.fillText(shown,450,174);
    if(Math.floor(now*2)%2===0) box(ctx,450+ctx.measureText(shown).width/2+7,161,2,26,"#ddd8cf");
    return;
  }
  ctx.save();
  const push=1+Math.min(.055,Math.max(0,age)*.008);
  ctx.translate(450,295+Math.sin(age*.35)*3);
  ctx.scale(push,push);
  ctx.translate(-450,-295);
  const day=panel===1||panel===3;
  const sky=ctx.createLinearGradient(0,0,0,590);
  sky.addColorStop(0,day?"#776d5d":"#242834");
  sky.addColorStop(1,day?"#3b342c":"#100e15");
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,900,590);
  if(panel===0) {
    box(ctx,0,72,900,518,"#302824");
    for(let y=80;y<590;y+=24) line(ctx,0,y,900,y,"#47372f",2);
    box(ctx,74,95,752,420,"#70533e","#211b18");
    box(ctx,89,110,722,390,"#9b7958","#33251e");
    for(let i=0;i<8;i++) {
      const x=125+(i%4)*165, y=155+Math.floor(i/4)*150;
      box(ctx,x,y,98,111,i%2?"#c9bda7":"#ddd0b5","#4a3930");
      oval(ctx,x+49,y+34,17,20,"#71665c");
      box(ctx,x+23,y+59,52,33,"#61564e");
      line(ctx,x+50,y+5,x+50,y+20,"#8f322b",2);
      oval(ctx,x+50,y+6,5,5,"#a54437");
    }
    for(const [x,y,xx,yy] of [[166,180,570,334],[325,334,724,184],[719,330,402,184],[245,421,700,215]]) line(ctx,x,y,xx,yy,"#9c302d",3);
    box(ctx,340,431,226,54,"#4c3a2d","#261e19");
    text(ctx,"HOLLOW HOUSE",453,455,17,"#e2d0ac");
    text(ctx,"CASE FILE 07",453,476,12,"#cbb590");
  } else if(panel===1) {
    box(ctx,56,88,788,360,"#725b46","#1b1918");
    box(ctx,78,110,744,302,"#b49873","#332820");
    box(ctx,91,125,718,64,"#42362f","#251d18");
    text(ctx,"A. VOSS · FINE MEATS & PROVISIONS",450,165,24,"#ead6b4");
    for(const x of [155,668]) {
      box(ctx,x,217,83,151,"#5a4939","#30251f");
      for(let y=235;y<346;y+=45) line(ctx,x+8,y,x+75,y,"#bd9c72",3);
      for(let i=0;i<3;i++) oval(ctx,x+20+i*22,250+i%2*38,7,12,"#934e45","#47332a");
    }
    storyPortrait(ctx,445,255,"voss");
    prop(ctx,258,336,391,83,"#795c43");
    box(ctx,355,341,203,58,"#c5a77d","#403127");
    line(ctx,380,366,526,366,"#eee0c5",5);
    box(ctx,0,448,900,142,"#312820");
  } else if(panel===2) {
    box(ctx,0,80,900,510,"#211f20");
    prop(ctx,183,324,548,104,"#4d3a2d");
    box(ctx,274,208,360,145,"#c4b28f","#382d25");
    text(ctx,"WARRANT",454,242,27,"#463b30");
    text(ctx,"DENIED",454,289,39,"#8f302c");
    line(ctx,332,305,576,250,"#8f302c",5);
    box(ctx,653,136,177,123,"#453d37","#a38a67");
    box(ctx,663,146,157,103,"#252b30","#171b1e");
    line(ctx,671,226,716,181,"#77716a",4); line(ctx,716,181,770,222,"#77716a",4);
    for(const x of [678,724,773]) box(ctx,x,218,7,18,"#aea07e");
    text(ctx,"HOLLOW HOUSE · GATE",742,280,12,"#d3c1a0");
    box(ctx,130,123,11,11,"#9a3730");
    const pool=ctx.createRadialGradient(447,270,5,447,270,275);
    pool.addColorStop(0,"#d8b77a30"); pool.addColorStop(1,"#d8b77a00");
    ctx.fillStyle=pool; ctx.fillRect(0,0,900,590);
  } else if(panel===3) {
    box(ctx,0,70,900,520,"#302a26");
    box(ctx,150,97,600,405,"#cfc0a4","#514338");
    box(ctx,166,113,568,372,"#e0d0b1","#8c775d");
    text(ctx,"THE DAILY GAZETTE",450,159,32,"#332b26");
    line(ctx,189,174,711,174,"#473b31",3);
    text(ctx,"MORNING EDITION",450,193,12,"#584b3e");
    text(ctx,"LIVE-IN HOUSEKEEPER WANTED",450,263,24,"#46382d");
    text(ctx,"IMMEDIATE START · STRICT SCHEDULE",450,296,17,"#4a3b30");
    for(let i=0;i<7;i++) line(ctx,218,326+i*16,666-(i%3)*26,326+i*16,"#95846e",3);
    ctx.beginPath(); ctx.ellipse(453,277,243,51,-.04,0,Math.PI*2);
    ctx.strokeStyle="#9e342e"; ctx.lineWidth=6; ctx.stroke();
    box(ctx,705,119,12,12,"#9c3630");
  } else {
    box(ctx,0,385,900,205,"#252526");
    for(let i=0;i<5;i++) oval(ctx,210+i*156,425+((i*19)%40),65,5,"#61637138");
    for(const x of [35,732,819]) {
      prop(ctx,x,195+(x%43),91,202,"#332e34");
      box(ctx,x+25,249,21,28,"#a38b60");
    }
    prop(ctx,235,201,430,211,day?"#70584c":"#4e3d3b");
    ctx.fillStyle="#2f282d";
    ctx.beginPath();
    ctx.moveTo(199,212);
    ctx.lineTo(449,100);
    ctx.lineTo(701,212);
    ctx.fill();
    for(const x of [281,394,499,588]) {
      box(ctx,x,244,37,56,panel===0&&age>2.1?"#363339":"#bba079","#332927");
      line(ctx,x+18,244,x+18,300,"#534236",3);
    }
    box(ctx,426,307,52,103,"#32292b","#9b7355");
    plant(ctx,208,396,47);
    plant(ctx,690,396,46);
    if(panel===4) {
      human(ctx,456,372,true,{x:0,y:1},false,now);
      human(ctx,455,405,false,{x:0,y:-1},false,now);
    }
    if(panel===0) {
      const approach=Math.min(42,age*15);
      human(ctx,484-approach,410,false,{x:-1,y:0},age<2.8,now);
      const shadow=ctx.createRadialGradient(520,411,4,520,411,90);
      shadow.addColorStop(0,"#141318c2");
      shadow.addColorStop(1,"#14131800");
      ctx.fillStyle=shadow;
      ctx.fillRect(430,322,180,180);
    }
  }
  if(!day) {
    const rainOpacity=panel===2?.10:.32;
    const motionTime=reduceMotion?.matches?0:now;
    ctx.globalAlpha=rainOpacity;
    for(let i=0;i<128;i++) {
      const rx=(i*149+motionTime*(78+i%31))%930;
      const ry=(i*97+motionTime*(390+i%89))%620;
      line(ctx,rx,ry,rx-8,ry-(i%15+12),"#a8b7ce",1);
    }
    ctx.globalAlpha=1;
    if(!reduceMotion?.matches&&thunderAge<.34) box(ctx,0,0,900,590,"rgba(183,197,226,"+(.19*(1-thunderAge/.34))+")");
  }
  ctx.restore();
}

export { $, screen, drawWorkbench, drawStory, drawWorld, drawMini, drawFloorPlan };
