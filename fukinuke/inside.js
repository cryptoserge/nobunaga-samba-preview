// The print is also a floor selector. A short viewport uses the buttons alone.
const hall = document.querySelector('#hall');
const printScene = hall.querySelector('.hall-scene');
const levels = [...hall.querySelectorAll('.levels button')];
const captions = [...hall.querySelectorAll('.legend>div')];
let pinnedLevel;
function guide() {
  const rect = hall.getBoundingClientRect();
  if (rect.bottom < 0 || rect.top > innerHeight) return;
  const span = hall.clientHeight - printScene.offsetHeight;
  const travel = span > 0 ? clamp(-rect.top / span) : (pinnedLevel || 0) / 2;
  hall.style.setProperty('--travel',travel);
  const active = Math.round(travel*2);
  if (!captions[active].hidden) return;
  levels.forEach((b,i)=>{
    b.setAttribute('aria-pressed',i===active);
    captions[i].hidden = i!==active;
  });
}
levels.forEach((button,i)=>button.addEventListener('click',()=>{
  pinnedLevel = i;
  const span = hall.clientHeight - printScene.offsetHeight;
  if (span > 0) window.scrollBy({top:hall.getBoundingClientRect().top + span*i/2, behavior:'smooth'});
  else guide();
}));
window.addEventListener('scroll',guide,{passive:true});
new ResizeObserver(guide).observe(hall);
guide();

// Articulated dancer in local units, feet at the origin.
const blueInk = '#081d4d', redInk = '#ec3819', foil = '#ffca25', yoke = '#982419';
function fanDance(g,x,y,k,t,spread) {
  g.save();
  g.translate(x,y);
  g.scale(k,k);
  const sway = Math.sin(t*4);
  function shape(col,...points) {
    g.fillStyle=col;
    g.beginPath();
    for (const [u,v] of points) g.lineTo(u,v);
    g.closePath(); g.fill();
  }
  function circle(cx,cy,r,col) {
    g.beginPath(); g.arc(cx,cy,r,0,2*Math.PI); g.fillStyle=col; g.fill();
  }
  shape(blueInk,[-28,0],[-22,-4],[-4,-38],[8,-36],[25,-3],[30,0],[14,0],[0,-23],[-15,0]);
  shape('#fff3ce',[-30,0],[-22,-5],[-16,-5],[-16,0]);
  shape('#fff3ce',[16,0],[16,-5],[22,-5],[30,0]);
  g.translate(0,-43);
  g.rotate(.09*sway);
  shape('#104ed3',[-14,-31],[4,-33],[12,0],[28,36],[4,35],[-6,16],[-18,36],[-40,24],[-14,1]);
  shape('#072d89',[-12,-31],[-7,-31],[7,-3],[15,24],[-5,7]);
  shape(foil,[-12,-29],[-9,-31],[5,-4],[2,-4]);
  shape(redInk,[-9,-5],[-39,7],[-60,4],[-80,9+sway*7],[-61,-3],[-40,-1],[-12,-11]);
  shape(redInk,[-15,-9],[10,-13],[12,-4],[-16,1]);
  for (const [u,v] of [[-24,21],[-14,10],[12,24],[-20,29]]) {
    for(let i=0;i<5;i++)circle(u+Math.cos(i*1.257)*2,v+Math.sin(i*1.257)*2,1.23,foil);
    circle(u,v,.95,redInk);
  }
  circle(2,-9,3.7,foil);
  circle(-5,-43,11,blueInk); circle(-14,-52,7,blueInk);
  circle(-1,-40,8,'#ffe5b3'); circle(-8,-45,6,blueInk); circle(-14,-47,3,foil);
  circle(3,-41,1,blueInk);
  shape(redInk,[3,-37],[6,-37],[4,-36]);
  shape(foil,[-20,-47],[-4,-53],[-20,-46]);
  for (let i=0;i<3;i++)circle(-16+i*2,-44+i*2,1.25,foil);
  for(const side of [-1,1]) {
    g.save(); g.translate(side*6,-28); g.scale(side,1);
    g.rotate(side===1 ? -.9+.24*sway : .23-.16*sway);
    shape('#fff1c7',[17,-3],[37,-3],[41,-6],[42,0],[25,4]);
    shape('#144ede',[0,-4],[27,-6],[32,side===1?27:17],[5,13]);
    shape(foil,[25,-6],[28,-6],[32,side===1?27:17],[29,side===1?26:16]);
    for (const [a,b] of [[9,5],[20,2],[20,11]]) circle(a,b,2,foil);
    if(side===1) {
      g.translate(40,-2); g.rotate(-.3+.3*sway);
      const ray = a=>[Math.cos(a)*32,Math.sin(a)*32];
      for(let j=0;j<14;j++){
        const arc=(j/7-1)*spread*1.22;
        shape(j%2?'#fff6a9':foil,[0,0],ray(arc),ray(arc+spread*1.22/7+.015));
      }
      circle(0,0,3,redInk);
    }
    g.restore();
  }
  g.restore();
}

// Project the stage, bridge, galleries and pagoda from the same moving viewpoint.
function interior(canvas,camera,t,spread) {
  const g=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
  const [cx,cy,cz,targetX,targetY,lens]=camera;
  const f=Math.min(w,h*1.2)*lens;
  const pitch=Math.atan2(targetY-cy,5-cz), cp=Math.cos(pitch), sp=Math.sin(pitch);
  const depth=(y,z)=>Math.max(.16,(z-cz)*cp+(y-cy)*sp);
  const point=(x,y,z)=>[w/2+f*((x-cx)/depth(y,z)-(targetX-cx)/depth(targetY,5)),h/2-f*((y-cy)*cp-(z-cz)*sp)/depth(y,z)];
  function poly(col,...p) {
    g.beginPath();
    for(const v of p) g.lineTo(...point(...v));
    g.closePath();g.fillStyle=col;g.fill();
  }
  function plate(col,x1,x2,y1,y2,z) {
    poly(col,[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]);
  }
  function deck(col,x1,x2,z1,z2,y) {
    poly(col,[x1,y,z1],[x2,y,z1],[x2,y,z2],[x1,y,z2]);
  }
  function column(x,z) {
    plate(blueInk,x-.24,x+.24,0,16,z);
    plate('#26487e',x-.15,x-.08,0,16,z);
    for (const y of [.4,4.9,8.9,12.9,15.6]) {
      plate(foil,x-.26,x+.26,y-.15,y+.15,z);
      plate('#fff1a0',x-.14,x-.07,y-.15,y+.15,z);
    }
  }
  function rail(a,b,y,z) {
    plate(blueInk,a,b,y-.45,y,z);
    plate(redInk,a,b,y-.24,y,z);
    plate(foil,a,b,y-.06,y,z);
    for(let i=a;i<=b;i+=1) {
      plate(redInk,i-.06,i+.06,y,y+.85,z);
      plate(foil,i-.07,i+.07,y+.75,y+.93,z);
    }
    for (const k of [.4,.78]) plate(redInk,a,b,y+k-.09,y+k,z);
  }
  g.fillStyle=blueInk;g.fillRect(0,0,w,h);
  deck('#cc8c3b',-7,7,0,13,0);
  deck('#f7b620',-7,7,0,13,16);
  for(let x=-6;x<6;x+=2) {
    deck(blueInk,x,x+.07,0,13,0);
    deck(yoke,x,x+.1,0,13,16);
    for(let z=0;z<13;z+=2) {
      deck(yoke,x,x+2,z,z+.09,16);
      deck('#ffe476',x+.28,x+1.72,z+.28,z+1.72,16);
      deck('#efc477',x+.05,x+2,z,z+1.95,0);
    }
  }
  // Gold painting on the sliding panels behind the dance floor.
  function pine(x,y) {
    g.save();
    g.translate(...point(x,y,11.98));
    const size=f/depth(y,12);
    g.scale(size,size*cp);
    g.fillStyle=blueInk;
    g.beginPath();
    g.moveTo(-.75,0);g.bezierCurveTo(.7,-1.12,-1.33,-1.56,.58,-2.44);
    g.bezierCurveTo(-.88,-1.5,1.04,-.93,-.23,0);g.fill();
    for(const [a,b,r] of [[-.8,-1.1,.8],[.59,-1.58,.83],[-.39,-2,.61],[.49,-2.38,.74]]){
      g.beginPath();g.moveTo(-.14,b+.42);g.lineTo(a,b);g.lineTo(-.11,b+.52);g.fill();
      for(let j=0;j<7;j++){
        g.beginPath();
        g.ellipse(a+(j-3)*r*.24,b-Math.sin(j*.52)*r*.25,r*.26,r*.23,0,0,Math.PI*2);
        g.fill();
      }
    }
    g.restore();
  }
  for(let y=0;y<16;y+=4) {
    plate('#ffd44c',-6,6,y,y+4,12);
    for(let x=-6;x<6;x+=2) {
      plate('#fff0ba',x+.1,x+1.9,y+.3,y+3.6,12);
      for(let i=0;i<6;i++)plate('#94311b',x+i/3,x+i/3+.035,y,y+3.6,12);
      plate(yoke,x,x+.15,y,y+4,12);
    }
    for(let i=0;i<10;i++)plate('#b96024',-6,6,y+.3+i/3,y+.33+i/3,12);
    if(y===0||y===8) {
      plate(foil,-4.48,4.48,y,y+3.5,12);
      for (const x of [-3,0,3]) pine(x,y+.36);
      for (let x=-4.5;x<5;x+=1.5)plate('#a73b13',x,x+.04,y,y+3.5,12);
    }
    plate(yoke,-6,6,y+3.45,y+4,12);
    for(const s of [-1,1]){
      const wall=(col,lo,hi,x)=>poly(col,[x,lo,0],[x,lo,12],[x,hi,12],[x,hi,0]);
      wall('#f4a226',y,y+4,s*6);
      for(let z=0;z<12;z+=1)poly('#ffd961',[s*6,y,z],[s*6,y,z+.88],[s*6,y+3.6,z+.88],[s*6,y+3.6,z]);
      wall(blueInk,y+3.4,y+4,6*s);
      deck(yoke,4.5*s,6*s,0,12,y+4);
      wall(yoke,y+3.55,y+4,s*4.5);
      wall(foil,y+3.9,y+4,s*4.5);
      for(const h of [.42,.82])wall(redInk,y+h-.12,y+h,4.5*s);
      for(let z=0;z<12;z++)plate(redInk,4.5*s-.08,4.5*s+.08,y,y+.85,z);
    }
    deck('#b34e21',-6,6,10,12,y);
    rail(-6,6,y,10);
  }
  for(const x of [-4.5,-1.5,1.5,4.5])column(x,10);
  for(const z of [7,4,1])for(const side of [-1,1])column(side*4.5,z);
  // One gilt tower under the stage.
  const a=-1.35;
  plate(blueInk,a-1.54,a+1.54,0,.36,5);
  plate(foil,a-1.1,a+1.1,.36,2.7,5);
  for(let i=-1;i<=1;i++)plate(yoke,a+i-.07,a+i+.07,.36,2.6,5);
  for(let i=0;i<4;i++)plate('#fff3a3',a-1.2,a+1.2,2.1+i*.16,2.17+i*.16,5);
  poly(blueInk,[a-1.87,2.55,5],[a-1,2.85,5],[a,3.62,5],[a+1,2.85,5],[a+1.87,2.55,5]);
  plate(foil,a-1.87,a+1.87,2.52,2.6,5);
  plate(foil,a-.06,a+.06,3.4,4.75,5);
  for(let i=0;i<6;i++)plate(foil,a-.25+i*.03,a+.25-i*.03,3.53+i*.18,3.63+i*.18,5);
  // Projecting boards and supporting braces.
  for(const x of [.3,2,3.8])poly(blueInk,[x,7.95,4],[x,7.6,4],[x,5,9],[x,5.6,9]);
  deck('#b46126',-.5,4.5,4,10,8);
  for(let x=-.48;x<4.4;x+=.42)deck('#ffcb72',x,x+.39,4,10,8);
  plate(blueInk,-.5,4.5,7.48,8,4);
  plate(redInk,-.5,4.5,7.8,8,4);
  plate(foil,-.5,4.5,7.95,8,4);
  for(let x=-.35;x<4.5;x+=1.15)plate(foil,x,x+.18,7.6,7.79,4);
  fanDance(g,...point(1.43,8,5.6),f/depth(8,5.6)*.021,t,spread);
  if (cy < 12.5) {
    deck('#8c321b',-4.5,4.5,2,3.5,12);
    rail(-4.5,4.5,12,2);
  } else {
    deck('#eb9a36',-4.5,4.5,-1.2,-.78,12);
    rail(-4.5,4.5,12,-.78);
  }
  for(let i=0;i<50;i++){
    const x=(i*113.79)%w,y=((t*(46+i%4*23)+i*317)%(h+40))-20;
    g.save();g.translate(x,y);g.rotate(t*2+i);
    g.fillStyle=i%2?'#fff3a0':foil;
    g.fillRect(-w*.005,0,w*.01,h*.017*Math.cos(t*5+i));
    if(i%4===0) {
      const glint=(1+Math.sin(i+t*6))*.008*h;
      g.fillStyle='#fffef1';g.beginPath();
      for(let j=0;j<8;j++){
        const r=j%2 ? glint*.19 : glint;
        g.lineTo(r*Math.cos(j*Math.PI/4),r*Math.sin(j*Math.PI/4));
      }
      g.fill();
    }
    g.restore();
  }
}
const dive = stage.querySelector('.dive');
const stageEye = [0,6.9,-2,1.35,9.2,1.31];
const bridgeEye = [-2.8,14.6,-1.6,.96,7.9,1.04];
const pathCamera = (a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
function drawFlight(seconds) {
  const u=clamp((seconds-5.12)/1.98);
  const z=1-(1-clamp(u*1.25))**3;
  const w=Math.round(dive.clientWidth*1.4), h=Math.round(dive.clientHeight*1.4);
  if(dive.width!==w||dive.height!==h) { dive.width=w; dive.height=h }
  stage.classList.toggle("interior-view",u>.18 && u<.89);
  dive.style.opacity=Math.min(1,u*10,(1-u)*5);
  dive.style.clipPath='circle('+(2+96*clamp(u*3.2)**2)+'% at 50% 69%)';
  interior(dive,pathCamera([0,4,-17,0,8,1.45],stageEye,z),u*1.95,clamp((u-.26)*3));
}

// Reuse the plan and floor geometry from the opening, with an independent clock.
const room = document.querySelector('.room');
const dots = document.querySelector('.dots');
const places = [...document.querySelectorAll('.places button')];
const placeNote = document.querySelector('.room-label');
const notes = ['黒い点を押して、吹抜けの中へ。','地階の宝塔。下へスクロールすると柱が立ちます。','二階の舞台で、扇がひらく！','三階の回廊から、舞台を見下ろす。'];
let at=0, floorFrame, visible=false, started=0, from=0;
function viewRoom(now) {
  cancelAnimationFrame(floorFrame);
  if(!visible || !at || plan.hidden) return;
  const dt=motion.matches ? (now-started)/1000 : 3;
  const u=clamp(dt/1.18);
  if(at===1) {
    const travel = plan.parentElement.offsetHeight-plan.offsetHeight;
    const rise = travel>5 ? clamp((plan.getBoundingClientRect().top-plan.parentElement.getBoundingClientRect().top)/travel) : 0;
    paintCastle(2.2+(.46+.94*rise)*(u*u*(3-2*u)),room.getContext('2d'),true);
  } else {
    const end=at===2 ? stageEye : bridgeEye;
    const start=from===2 ? stageEye : from===3 ? bridgeEye : [0,5,-14,0,8,1.2];
    interior(room,pathCamera(start,end,1-(1-u)**3),dt,clamp(dt*2));
  }
  if(motion.matches && (u<1 || at>1 && dt<5)) floorFrame=requestAnimationFrame(viewRoom);
}
function visit(i) {
  from=at; at=i;
  places.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  room.hidden=!i;
  dots.hidden=!!i;
  placeNote.textContent=(i===1 && !matchMedia("(min-height:620px) and (prefers-reduced-motion:no-preference)").matches) ? "地階に建つ、金色の宝塔。" : notes[i];
  if (i===1) plan.parentElement.classList.add('raised');
  if (plan.hidden) plan.parentElement.classList.remove('raised');
  if (!i && plan.parentElement.classList.contains('raised')) {
    const top=plan.getBoundingClientRect().top;
    plan.parentElement.classList.remove('raised');
    window.scrollBy({top:plan.getBoundingClientRect().top-top,behavior:'instant'});
  }
  if (i && (plan.getBoundingClientRect().top < -20 || room.getBoundingClientRect().bottom>innerHeight)) {
    plan.scrollIntoView({block:'center',behavior:motion.matches?'smooth':'instant'});
  }
  started=performance.now();
  viewRoom(started);
}
new ResizeObserver(()=>plan.parentElement.style.setProperty('--plate-height',plan.offsetHeight+'px')).observe(plan);
window.addEventListener('scroll',()=>{if(at===1 && visible) viewRoom(performance.now())},{passive:true});
dots.addEventListener('click',()=>{visit(1); places[1].focus({preventScroll:true})});
places.forEach((b,i)=>b.addEventListener('click',()=>visit(i)));
planLink.addEventListener('click',()=>visit(0));
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  viewRoom(performance.now());
}).observe(plan);

// Ten rows of 100. One head for each recorded participant, capped at the goal.
const crowd = document.querySelector('.audience');
const key = document.querySelector('.count-key');
const preview = document.querySelector('.preview-cheer');
let celebrating=false, crowdFrame, onScreen=false, cheerStart=0;
function paintCrowd(now) {
  cancelAnimationFrame(crowdFrame);
  if (!onScreen) return;
  const g=crowd.getContext('2d');
  const small=crowd.clientWidth/crowd.clientHeight<3;
  const w=small?1100:1800, h=520;
  if(crowd.width!==w) crowd.width=w;
  const dt=motion.matches?(now-cheerStart)/1000:4;
  const full=celebrating||total>=1000;
  const count=full?Math.round(1000*clamp(dt/1.45)):total;
  const rect=(c,x,y,dx,dy)=>{g.fillStyle=c;g.fillRect(x,y,dx,dy)};
  const orb=(c,x,y,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
  rect(blueInk,0,0,w,h);
  const middle=w/2, span=small?146:205;
  for(const side of [-1,1]){
    g.save();g.translate(middle,0);g.scale(side,1);
    const step=(middle-span)/50;
    for(let row=0;row<5;row++){
      const y=row*101;
      rect('#88412b',span,y,step*50,80);
      for(let n=0;n<10;n++){
        rect('#f6ac36',span+n*step*5,y,step*5-4,80);
        rect('#ffc956',span+n*step*5,y+4,step*5-4,57);
      }
      for(let n=0;n<100;n++){
        const idx=row*200+n*2+(side===1?1:0);
        if(idx>=count)break;
        const x=span+(n%50+.35+Math.floor(n/50)*.32)*step;
        const head=y+26+Math.floor(n/50)*25+(full?Math.sin(dt*8+n)*3:0);
        const color=['#1351b1','#d53416','#fffae3','#151a45','#416dae'][(idx*13+Math.floor(idx/11))%5];
        rect(color,x-step*.47,head+4,step*.94,24);
        orb(blueInk,x,head-1,step*.47);
        orb('#ffe8af',x,head+2,step*.32);
        if(idx%3===0)orb(blueInk,x,head-step*.48,step*.24);
      }
      rect(redInk,span,y+74,middle-span,14);
      rect(foil,span,y+74,middle-span,3);
      rect('#992014',span,y+61,middle-span,4);
      for(let n=0;n<6;n++){
        const x=span+n*step*10;
        rect(blueInk,x-6,y,13,100);rect(foil,x-7,y+80,15,8);
      }
    }
    g.restore();
  }
  orb('#ed451d',middle,240,span*.95);
  orb(foil,middle,240,span*.81);
  rect(redInk,middle-span,413,2*span,22);
  rect(foil,middle-span,411,2*span,5);
  fanDance(g,middle,412,small?2.8:3.05,full?dt:.32,full?1:.3);
  if(full){
    for(let i=0;i<94;i++) {
      g.save();g.translate(i*137%w,(i*241+dt*155)%h);g.rotate(dt*3+i);
      rect(i%2?foil:ivory,0,0,8,17);g.restore();
    }
    if(motion.matches&&dt<8)crowdFrame=requestAnimationFrame(paintCrowd);
  }
}
function cheer() {
  key.textContent=celebrating?'達成イメージ　｜　実際の集計には含みません':total>=1000?'目標達成！ みんなで踊って、回廊は満員！':confirmed?'一緒に踊った一人につき、回廊に一人ずつ。':'集計ができた会場から、回廊に一人ずつ登場します。';
  preview.hidden=total>=1000;
  preview.textContent=celebrating?'今の回廊に戻る':'1,000人達成の演出を見る';
  preview.setAttribute('aria-pressed',celebrating);
  cheerStart=performance.now();
  paintCrowd(cheerStart);
}
preview.addEventListener('click',()=>{celebrating=!celebrating;cheer()});
new IntersectionObserver(([entry])=>{
  onScreen=entry.isIntersecting;
  if(!onScreen) celebrating=false;
  cheer();
}).observe(crowd);
new ResizeObserver(()=>paintCrowd(performance.now())).observe(crowd);
motion.addEventListener('change',()=>{guide();visit(at);cheer()});
