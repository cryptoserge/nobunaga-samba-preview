let total = 0;
let confirmed = 0;
let eligible = 0;
for (const row of document.querySelectorAll('.events .event')) {
  const sessions = row.hasAttribute('data-count') ? [row] : [...row.querySelectorAll('[data-count]')];
  let subtotal = 0;
  let counted = 0;
  for (const session of sessions) {
    if (!/^(0|[1-9]\d*)$/.test(session.dataset.count)) continue;
    const count = Number(session.dataset.count);
    if (session !== row) session.textContent = '約' + count.toLocaleString('ja-JP') + '人';
    subtotal += count;
    counted++;
  }
  if (counted) {
    const people = subtotal.toLocaleString('ja-JP') + '人';
    const estimate = counted === sessions.length && !row.hasAttribute('data-reported');
    row.querySelector('.participants').textContent = (estimate ? '約' : '') + people + (counted < sessions.length ? '以上' : '');
  }
  if (row.querySelector('time').dateTime <= '2027-03-31') {
    eligible += sessions.length;
    total += subtotal;
    confirmed += counted;
  }
}
if (confirmed) {
  const people = total.toLocaleString('ja-JP') + '人';
  document.querySelector('#total').innerHTML = confirmed < eligible ? people + '以上' : '<small>約</small>' + people;
  const meter = document.querySelector('#meter');
  meter.value = Math.min(1000, total);
  meter.hidden = false;
}

const menu = document.querySelector('#site-menu');
const menuButton = document.querySelector('.menu-toggle');
function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menu.hidden = !open;
}
menuButton.addEventListener('click', () => setMenu(menu.hidden));
document.addEventListener('click', event => {
  if (!menuButton.contains(event.target) && !menu.hidden) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});
menu.addEventListener('focusout', event => {
  if (event.relatedTarget && !menu.contains(event.relatedTarget) && event.relatedTarget !== menuButton) setMenu(false);
});

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const reader = document.querySelector('.space-reader');
const hero = document.querySelector('.hero');
if (reader) {
  for (const link of document.querySelectorAll('a[href="#top"]')) {
    link.addEventListener('click', event => {
      event.preventDefault();
      reader.scrollTo({ top: 0, behavior: motion.matches ? 'smooth' : 'auto' });
    });
  }
}
const stage = document.querySelector('.stage');
const logo = stage.querySelector('.samba-logo');
const beatMs = 400;

const scatter = stage.querySelector('.confetti');
const paperCanvas = document.createElement('canvas');
const paperInk = paperCanvas.getContext('2d');
scatter.append(paperCanvas);
const metal = [
  ['#c1250c','#ff5c35'], ['#bd6004','#ffde63'], ['#08299a','#3787ff'],
  ['#bc7308','#fff39d'], ['#adbfdc','#ffffff']
];

// The fold, its thin edge and the reflection all turn with the same sheet.
function drawPaper(g, i, x, y, length, t, spin, gilded) {
  const phase = i * 2.4;
  const roll = phase + t * (3.1 + i % 7 * .39) + .52 * Math.sin(t*3 + phase);
  const face = Math.cos(roll);
  const light = Math.sin(roll - .49);
  const [shade, color] = metal[gilded ? (i%3 ? 1 : 3) : i%metal.length];
  g.save();
  g.translate(x,y);
  g.rotate(spin + .68*Math.sin(phase + 2.1*t) + .16*Math.sin(roll));
  const width = length * (.36 + i%4*.065);
  const height = length * Math.max(.075, Math.abs(face));
  const curl = .18 * length * Math.sin(roll);
  g.transform(1,.22*Math.sin(roll),0,1,0,-height/2);
  g.beginPath();
  g.moveTo(-width/2,0);
  g.lineTo(width/2,0);
  g.quadraticCurveTo(width/2+curl,height*.55,width/2,height);
  g.lineTo(-width/2,height);
  g.quadraticCurveTo(-width/2+curl,height*.55,-width/2,0);
  const band = g.createLinearGradient(0,0,width*.32,height);
  band.addColorStop(0,face>0 ? color : shade);
  band.addColorStop(.55,face>0 ? shade : color);
  band.addColorStop(1,color);
  g.fillStyle=band;
  g.fill();
  // Sweep a fine highlight over the foil, clipped to the paper outline.
  if (Math.abs(light)<.58) {
    g.clip();
    g.globalAlpha *= 1-(light/.58)**2;
    const mid = (.5+light*1.45)*height;
    const sheen=g.createLinearGradient(0,mid-height*.56,width*.34,mid+height*.56);
    sheen.addColorStop(0,'#fff0');
    sheen.addColorStop(.36,'#fff7c9c4');
    sheen.addColorStop(.51,'#fff');
    sheen.addColorStop(.68,'#fffcebbe');
    sheen.addColorStop(1,'#fff0');
    g.fillStyle=sheen;
    g.fillRect(-width,0,width*2,height);
    g.globalAlpha *= .65;
    g.fillStyle='#fffce1';
    g.fillRect(-width,0,width*2,height);
  }
  g.restore();
}

function driftingPaper(g,w,h,t,count,size,gilded) {
  for (let i=0;i<count;i++) {
    const phase=i*2.4, drift=t*(1.35+i%6*.23)+phase;
    const length=size*(.65+(i*17%13)/16);
    const x=w*((i*.75487767+.07)%1) + size*(2.1*Math.sin(drift)+.76*Math.cos(phase+t*3));
    const y=((i*.56984029*h+t*size*(3.3+i%7*.46))%(h+size*4))-size*2+size*.55*Math.sin(2*drift);
    drawPaper(g,i,x,y,length,t,phase+.23*t*(i%2?1:-1),gilded);
  }
}

let paperFrame, paperVisible=false, launchTime=null;
scatter.addEventListener('animationstart', event => {
  if (event.animationName !== 'paper-in' || !stage.classList.contains('opening')) return;
  launchTime = performance.now() - event.elapsedTime * 1000;
  if (introPending) {
    introPending = false;
    soundButton.classList.remove('prompt');
    if (!introMuted && !document.hidden && (!audioContext || audioContext.state === 'running')) playIntro();
    else {
      track.pause();
      track.currentTime = beforeIntro;
      soundState(false);
    }
  }
});
function paintPaper(now) {
  cancelAnimationFrame(paperFrame);
  if (!paperVisible) return;
  const w=scatter.clientWidth, h=scatter.clientHeight;
  const scale=Math.min(devicePixelRatio,2,1800/w);
  const size=Math.min(26,Math.max(15,w*.016));
  if (paperCanvas.width!==Math.round(w*scale)||paperCanvas.height!==Math.round(h*scale)) {
    paperCanvas.width=Math.round(w*scale);
    paperCanvas.height=Math.round(h*scale);
  }
  const t=motion.matches ? now/1000 : 0;
  paperInk.setTransform(scale,0,0,scale,0,0);
  paperInk.clearRect(0,0,w,h);
  driftingPaper(paperInk,w,h,t,w<701?120:192,size,false);
  // Larger, slower turns along the sides keep the centre clear for the title.
  const edges=w<701?24:36;
  for (let i=0;i<edges;i++) {
    const phase=i*2.4, sway=t*(1.1+i%4*.22)+phase;
    const inset=w*(.015+.14*((i*.618)%1))+size*1.5*Math.sin(sway);
    const y=((i*.75487767+t*(.105+i%5*.014))%1)*(h+size*4)-size*2;
    drawPaper(paperInk,i,i%2?inset:w-inset,y,size*(1.32+i%4*.17),t*.72,phase+.55*Math.sin(sway),false);
  }
  if (launchTime!==null && now>=launchTime) {
    for (let i=0;i<156;i++) {
      const side=i%2?1:-1, first=i<36;
      const age=(now-launchTime-(first?0:140)-i*73%300)/1000;
      if (age<0 || age>4) continue;
      const reach=first ? .08+i*7%20/100 : .1+i*29%71/100;
      const rise=first ? .22+i*7%27/100 : .34+i*43%55/100;
      const x=w*((side>0?-.02:1.02)+side*reach*(1-Math.exp(-2.35*age)))+size*2*Math.sin(i+age*3.7);
      const y=h*((first?.61:.78)-rise*(1-Math.exp(-4.9*age))+.23*age*age/(age+.65));
      paperInk.globalAlpha=Math.min(1,(4-age)*1.8);
      drawPaper(paperInk,i,x,y,size*(.8+i%7*.12),age*1.3,side*(i+2.7*age),false);
    }
    paperInk.globalAlpha=1;
    if (now-launchTime>4440) launchTime=null;
  }
  if (motion.matches) paperFrame=requestAnimationFrame(paintPaper);
}
new IntersectionObserver(([entry])=>{
  paperVisible=entry.isIntersecting;
  paintPaper(performance.now());
},{root:reader}).observe(scatter);
new ResizeObserver(()=>paintPaper(performance.now())).observe(scatter);

function playTitle() {
  for (const animation of logo.getAnimations({ subtree: true })) animation.cancel();
  const play = (part, frames, iterations = 3) => {
    logo.querySelector(part).animate({ ...frames, easing: 'ease-in-out' }, {
      duration: 3 * beatMs / iterations, iterations
    });
  };
  for (const [side, sign] of [['left', 1], ['right', -1]]) {
    play('.palm-' + side, { transform: ['none', 'translate(' + (-sign * 17) + 'px,-13px)',
      'translate(' + (sign * 14) + 'px,' + (-sign * 6) + 'px)', 'translate(' + (-sign * 10) + 'px,0)', 'none'] });
  }
  play('.applause', { opacity: [0, 0, 1, .15, 0] });
  // Two steps share one cycle. Contact falls on the peak of each step.
  for (const [letter, sign] of [['.cho', 1], ['.sa', -1]]) {
    const lean = (angle, height) => 'translateY(' + height + 'px) rotate(' + sign * angle + 'deg)';
    play(letter, { transform: ['none', lean(-1, 12), lean(2.6, -60) + ' scale(.97)', lean(1, -9),
      'none', lean(1, 12), lean(-2.5, -48) + ' scale(.97)', lean(-1, -7), 'none'] }, 1.5);
    for (const step of ['inner', 'outer']) {
      const kick = step === 'inner' ? 36 * sign : -46 * sign;
      const raised = 'rotate(' + kick + 'deg)';
      const down = 'rotate(' + (-kick / 3) + 'deg)';
      const forward = (step === 'inner') === (sign === 1);
      play(letter + ' .' + step + '-step', { transform: ['none', forward ? raised : down, 'none',
        forward ? down : raised, 'none'] }, 1.5);
    }
  }
}
// Orthographic cut-paper model. East elevation: north to the right, east towards us.
// Floor outlines and heights rounded from the Naito v06 working model (metres).
const modelCanvas = stage.querySelector('.raising');
const planImage = document.querySelector('.drawing img');
const floorMap = stage.querySelector('.floor-map');
const ctx = modelCanvas.getContext('2d');
const floors = [4.9, 10.8, 15.9, 19.8, 23.8, 29.7, 32.7];
const outlines = [
  [[-14.85,-12.73],[10.61,-19.09],[21.21,-9.55],[21.21,6.36],[16.97,12.73],[0,16.97],[-10.61,16.97],[-14.85,10.61]],
  [[-12.73,-10.61],[-6.36,-10.61],[-6.36,-12.73],[12.73,-12.73],[12.73,-6.36],[19.09,-6.36],[19.09,2.12],[12.73,2.12],[12.73,10.61],[0,10.61],[0,16.97],[-10.61,16.97],[-10.61,10.61],[-12.73,10.61]],
  [[-10.61,-8.48],[12.73,-8.48],[12.73,8.48],[-10.61,8.48]],
  [[-10.61,-8.48],[12.73,-8.48],[12.73,8.48],[-10.61,8.48]],
  [[-2.2,-5.3],[2.2,-5.3],[5.3,-2.2],[5.3,2.2],[2.2,5.3],[-2.2,5.3],[-5.3,2.2],[-5.3,-2.2]],
  [[-3.18,-3.18],[3.18,-3.18],[3.18,3.18],[-3.18,3.18]]
];
// Widen the atrium slightly so the gallery and stage remain legible on phones.
const atrium = [[-8.4,-6.35],[8.4,-6.35],[8.4,6.35],[-8.4,6.35]];
const navy = '#0b2458', gold = '#ffda26', vermilion = '#e53414', ivory = '#fff9e8';
const mix = (a,b,k) => a + (b - a) * k;
const between = (a,b,k) => [mix(a[0],b[0],k),mix(a[1],b[1],k)];
const expand = (ring,k) => ring.map(([x,y]) => [x*k,y*k]);
function paintCastle(t) {
  const ease = (a,b) => {
    const u = Math.min(1,Math.max(0,(t-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const towerScale = 1 + 1.25 * ease(2.29,2.68) * (1 - ease(2.75,2.92));
  const tilt = ease(1.9,2.64), rise = ease(3.4,6.1), front = ease(6.32,7.22);
  const lookIn = ease(2.55,3.38) * (1-ease(3.86,4.94));
  const pitch = (90 - 44*tilt - 18*tilt*(1-ease(2.67,3.32)) - 28*rise - 18*front + 21*lookIn) * Math.PI/180;
  const yaw = (-5 - 23*tilt - 5*rise) * (1-front) * Math.PI/180;
  const c = Math.cos(yaw), s = Math.sin(yaw), up = Math.cos(pitch), depth = Math.sin(pitch);
  const closeUp = ease(2.21,2.99) * (1-ease(4.13,6.88));
  const zoom = Math.min(1.32,stage.clientWidth / modelCanvas.clientWidth * 1.28);
  const scale = (8.48 + .86*tilt - .27*rise + 2.58*front) * (1 + (zoom-1)*closeUp);
  const base = 243 + 66*tilt + 80*rise - 13*front - closeUp*30 - 15*lookIn;
  // Centre each storey as a unit so the columns stay vertical when the view turns.
  let centre = 250 - 14*front;
  const point = ([x,y],h) => [centre + scale*((x-1.87)*c-(y+.25)*s),
    base + scale*((x*s+y*c)*depth - (h-4.9)*up) + front*Math.max(0,h-4.9)*.38];
  // Ease into the gallery, then finish the roofs and crown in two quick beats.
  if (t >= 2.2 && t < 3.25) {
    const u = (t - 2.2) / 1.05;
    t = mix(2.2, 3.46, u * (.45 + .55 * u));
  } else if (t >= 3.25 && t < 6.4) {
    const stops = [3.46, 4.28, 5.5, 6.4];
    const beat = (t - 3.25) / 1.05;
    const i = Math.floor(beat);
    const u = beat - i;
    t = mix(stops[i], stops[i+1], i === 0 ? u : 1 - (1 - u) ** 2);
  }
  ctx.clearRect(0,0,modelCanvas.width,modelCanvas.height);
  ctx.save();
  ctx.scale(2,2);
  ctx.translate(125,66);
  ctx.lineJoin = ctx.lineCap = 'round';
  function path(points, fill, stroke = navy, weight = 2) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(...p);
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill() }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.stroke() }
  }
  const line = (a,b,color,width) => path([a,b],null,color,width);
  const flat = (ring,h,color) => path(ring.map(p => point(p,h)),color);
  function faces(ring,fn) {
    ring.forEach((a,i) => {
      const b = ring[(i+1)%ring.length];
      if ((b[0]-a[0])*c-(b[1]-a[1])*s < -.01) fn(a,b,i);
    });
  }
  // The photographed sheet uses approximately 15 pixels per metre. Both central
  // marks (263,374) and (327,374) stay clear of the frame.
  if (t < 4.46 && planImage.naturalWidth) {
    ctx.save();
    ctx.globalAlpha = 1-ease(3.76,4.42);
    const origin = point([-295/15,-374/15],4.9);
    ctx.transform(c*scale/15,s*depth*scale/15,-s*scale/15,c*depth*scale/15,...origin);
    ctx.drawImage(planImage,0,0);
    ctx.restore();
  }
  // Stonework grows below the paper as the viewpoint drops.
  if (t > 3.76) {
    const bottom = 4.9 - 11*ease(3.76,4.68);
    const top = expand(outlines[0],1.01);
    faces(top,(a,b) => {
      const rows = 6, n = Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.8);
      const edge = (i,j) => {
        const f = Math.max(0,Math.min(1,(i - j%2*.45)/n));
        const [x,y] = between(a,b,f), k = 1+.15*(j/rows)**2;
        return point([k*x,k*y],mix(4.9,bottom,j/rows));
      };
      for (let j=0;j<rows;j++) for(let i=0;i<=n;i++) {
        path([edge(i,j),edge(i+1,j),edge(i+1,j+1),edge(i,j+1)],(i+j)%3 ? '#143465' : '#244b84','#829bcc',1.35);
      }
    });
  }
  function walls(ring,z,h,color,windows) {
    if (h <= z) return;
    faces(ring,(a,b) => {
      const shade = Math.abs(b[1]-a[1]) > Math.abs(b[0]-a[0]);
      const count = Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/3.65));
      const at = (f,k) => point(between(a,b,f/count),mix(z,h,k));
      path([at(0,0),at(count,0),at(count,1),at(0,1)],shade && color===ivory ? '#bed8f1' : color,navy,2.5);
      if (!windows) return;
      for (let j=0;j<count;j++) {
        line(at(j,0),at(j,1),navy,2);
        if (color===gold) {
          for(const f of [.23,.5,.77]) line(at(j+f,.25),at(j+f,.81),navy,3);
        } else if (color!==ivory || count < 4 || (j>0 && j<count-1)) {
          path([at(j+.28,.18),at(j+.28,.59),at(j+.5,.72),at(j+.72,.59),at(j+.72,.18)],navy,navy,1);
          line(at(j+.5,.2),at(j+.5,.56),ivory,1);
        }
      }
    });
  }
  function roof(ring,z,h,overhang,inset) {
    const outer=expand(ring,overhang), inner=expand(ring,inset);
    flat(outer,z,navy);
    faces(outer,(a,b,i) => {
      const d=inner[i], e=inner[(i+1)%ring.length];
      const rib = (f,k) => {
        const p=between(a,b,f), q=between(d,e,f);
        const curl=(2*f-1)**4 * Math.min(.68,h-z);
        return point(between(p,q,k),z+(h-z)*k**1.4+curl*(1-k));
      };
      const lip = Array.from({length:11},(_,j)=>rib(j/10,0));
      path([...lip,point(e,h),point(d,h)],i%2 ? '#123878' : navy);
      const count = Math.max(3,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/.85));
      for (let j=1;j<count;j++) path([rib(j/count,0),rib(j/count,.52),rib(j/count,1)],null,'#5478a3',1.15);
      path(lip,null,navy,4.5);
      path(lip,null,gold,1.4);
      line(rib(0,0),point(d,h),navy,3);
    });
    flat(inner,h,navy);
  }
  function gable(x,y,z,w,h) {
    const a = point([x-w,y],z), b = point([x+w,y],z), peak = point([x,y],z+h);
    path([a,peak,b],ivory,navy,4);
    path([between(a,b,.16),between(peak,between(a,b,.5),.25),between(a,b,.84)],null,navy,2.8);
    line(point([x,y],z+h*.25),point([x,y],z+h*.4),gold,6);
  }
  // The central pagoda descends with the basement, inside the open well.
  if (t>2.2 && t<4.95) {
    const k=ease(2.2,2.69);
    // Keep the bottom of the well distinct from the paper and tatami above it.
    ctx.save();
    ctx.globalAlpha = k;
    const [cx,cy] = point([0,0],4.9);
    const pool = ctx.createRadialGradient(cx,cy,0,cx,cy,scale*7);
    pool.addColorStop(0,'#fff7b4');
    pool.addColorStop(.56,'#fd9e26');
    pool.addColorStop(1,navy);
    flat(atrium,4.9,pool);
    ctx.restore();
  }
  // Draw above the first floor so the back edge of the well cannot hide the spire.
  function pagoda() {
    const k=ease(2.2,2.69), z=4.9-4*ease(3.97,4.57);
    const [x,y]=point([0,0],z);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(towerScale,towerScale);
    ctx.translate(-x,-y);
    const baseRing = expand(outlines[5],.36*k);
    flat(expand(baseRing,1.37),z,navy);
    walls(baseRing,z,z+5*k,vermilion,true);
    roof(baseRing,z+4.9*k,z+6.9*k,1.64,.12);
    line(point([0,0],z+6.8*k),point([0,0],z+10*k),navy,4);
    for (let j=0;j<3;j++) {
      const h=z+(7.5+j*.85)*k, a=point([-.54,0],h), b=point([.54,0],h);
      line(a,b,navy,4.5);
      line(a,b,gold,2.5);
    }
    ctx.restore();
  }
  // Six Blender v06 floor finishes, in 960px squares at 24px/m.
  function flooring(i,z,amount) {
    const ring = outlines[i];
    ctx.save();
    ctx.globalAlpha = amount;
    function lip(a,b) {
      path([point(a,z),point(b,z),point(b,z-.39),point(a,z-.39)],'#794123',navy,1.4);
    }
    faces(ring,lip);
    if (i<3) faces([...atrium].reverse(),lip);
    ctx.beginPath();
    for (const edge of i<3 ? [ring,atrium] : [ring]) {
      edge.forEach((p,j)=>ctx[j?'lineTo':'moveTo'](...point(p,z)));
      ctx.closePath();
    }
    ctx.fillStyle='#b47d51';
    ctx.fill('evenodd');
    ctx.strokeStyle=navy;
    ctx.lineWidth=3;
    ctx.stroke();
    ctx.clip('evenodd');
    if (floorMap.naturalWidth) {
      ctx.save();
      ctx.transform(c*scale,s*depth*scale,-s*scale,c*depth*scale,...point([0,0],z));
      ctx.drawImage(floorMap,(i%3)*960,Math.floor(i/3)*960,960,960,-17,-20,40,40);
      ctx.restore();
    }
    if (i<3) {
      const shade = ease([2.74,3.36,4.18][i], [3.05,3.67,4.49][i]);
      if (shade) {
        // A shallow cast shadow keeps the exposed timber and the upper deck distinct.
        path(outlines[i+1].map(([x,y])=>point([x+.65,y+.34],z-1.18)), 'rgba(38,22,33,'+(.32*shade)+')', null);
      }
      for (const k of [1.04,1.11]) {
        const trim = expand(atrium,k);
        path([...trim,trim[0]].map(p=>point(p,z)),null,k===1.04?'#7b3821':'#522d23',2.5);
      }
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = amount;
    if (i < 3) {
      const light = ease(2.75,3.36) * (1-ease(4.12,4.39));
      const edge = [...atrium,atrium[0]].map(p=>point(p,z));
      path(edge,null,navy,6);
      path(edge,null,gold,2.8);
      if (light) {
        ctx.save();
        ctx.globalAlpha *= light;
        ctx.shadowColor = '#ffb800';
        ctx.shadowBlur = 14;
        ctx.setLineDash([85,850]);
        ctx.lineDashOffset = -(t-2.75)*420;
        path(edge,null,'#fffdeb',5);
        ctx.restore();
      }
    }
    if (i===1) {
      flat([[2.8,-6.35],[8.4,-6.35],[8.4,0],[2.8,0]],z,'#e8b378');
      for(let x=3.4;x<8.4;x+=.85) line(point([x,-6.35],z),point([x,0],z),'#9d532a',1);
      lip([2.8,0],[8.4,0]);
      lip([2.8,-6.35],[2.8,0]);
      line(point([2.8,0],z),point([8.4,0],z),vermilion,3);
      for(const y of [-.22,-4.6]) line(point([3.1,y],z-.4),point([8.4,y],z-2.8),navy,3.5);
    }
    if (i===2) {
      const rail = (edge,h) => {
        for (const p of edge) line(point(p,z),point(p,z+h),navy,2.7);
        for (const k of [.48,1]) path(edge.map(p=>point(p,z+h*k)),null,k===1?vermilion:navy,k===1?3.6:1.7);
      };
      rail(rim.slice(0,4),amount);
      flat([[-8.4,-4.9],[8.4,-4.9],[8.4,-3.5],[-8.4,-3.5]],z,'#d9975c');
      for(let x=-8;x<8.4;x+=.76) line(point([x,-4.9],z),point([x,-3.5],z),'#874528',1);
      lip([-8.4,-3.5],[8.4,-3.5]);
      rail([[-8.4,-4.9],[-3.7,-4.9],[0,-4.9],[3.7,-4.9],[8.4,-4.9]],amount*.78);
      rail([...rim.slice(3),rim[0]],amount);
    }
    ctx.restore();
  }
  const rim = atrium.flatMap((a,i)=>{
    const b=atrium[(i+1)%4];
    return i%2 ? [a,between(a,b,.5)] : [a,between(a,b,1/3),between(a,b,2/3)];
  });
  function frame(ring,z,top,start) {
    const joist=ease(start+.32,start+.66);
    ring.forEach((a,i)=>{
      const b=ring[(i+1)%ring.length], k=ease(start+.007*(a[1]+19),start+.4);
      if (!k) return;
      const foot=point(a,z), tip=point(a,mix(z,top,k));
      line(foot,tip,navy,6.8);
      line(foot,tip,'#df4d16',4.4);
      line([foot[0]-1,foot[1]],[tip[0]-1,tip[1]],'#ffb638',1.4);
      if (joist) {
        const end=point(between(a,b,joist),top);
        line(tip,end,navy,6);
        line([tip[0],tip[1]-1.6],[end[0],end[1]-1.6],gold,2);
      }
    });
  }
  for (let i=0;i<6;i++) {
    const ring=outlines[i], z=floors[i], top=floors[i+1];
    const start=[2.24,2.86,3.48,4.32,4.88,5.51][i], cover=[3.94,4.23,4.54,4.87,5.32,5.92][i];
    if (t<start) break;
    centre = 250 + front * [-14,-9,9,9,22,22][i];
    const wall=ease(cover,cover+.35);
    if (wall<1) {
      const floor=ease(start-.06,start+.12);
      if (floor) flooring(i,z,floor);
      if (i<3) frame(rim,z,top,start);
      frame(ring,z,top,start);
      if (i===0) pagoda();
    }
    if (!wall) continue;
    const wallTop=mix(z,top,wall);
    walls(ring,z,i===3 ? mix(z,20.45,wall) : wallTop,i===4 ? vermilion : i===5 ? gold : ivory,i!==3);
    const cap=ease(cover+.15,cover+.47);
    if (!cap) continue;
    if (i<2) {
      roof(ring,wallTop-1.5*cap,wallTop,1+.12*cap,.77);
      if(i===1) gable(-5.3,18.3,wallTop-1.6,4.5*cap,2.45*cap);
    }
    if (i===3) {
      roof(ring,wallTop-3.75*cap,wallTop+1.6*cap,1+.26*cap,.53);
      gable(.9,10.8,wallTop-3.7,9.05*cap,5.7*cap);
    }
    if (i===4) roof(ring,wallTop-1.92*cap,wallTop,1+.36*cap,.57);
    if (i===5) {
      const deck=expand(ring,1.3);
      faces(deck,(a,b)=>{
        line(point(a,z+.7),point(b,z+.7),vermilion,4);
        for(let n=0;n<=4;n++) line(point(between(a,b,n/4),z),point(between(a,b,n/4),z+1.2),vermilion,2.5);
      });
      roof(ring,wallTop,wallTop+3.7*cap,1+.62*cap,.47);
      for(const sign of [-1,1]) {
        const tip=point([sign*1.6,0],wallTop+3.65*cap);
        path([tip,[tip[0]+sign*8,tip[1]-12],[tip[0]+sign*9,tip[1]-2],[tip[0]+sign*15,tip[1]+2]],gold);
      }
    }
  }
  ctx.restore();
}

// Open the same facade that just rotated into view. Only the interior is SVG.
const aperture = stage.querySelector('#aperture rect');
const leftJamb = stage.querySelector('.left-jamb'), rightJamb = stage.querySelector('.right-jamb');
function openKeep(seconds) {
  const u = Math.max(0, Math.min(1, (seconds - 4.35) / .63));
  const angle = u * (2 - u) * Math.PI / 2;
  const width = u === 1 ? 0 : Math.cos(angle), depth = Math.sin(angle);
  const edge = 119 + 131 * width;
  aperture.setAttribute('x', edge);
  aperture.setAttribute('width', 500 - 2*edge);
  if (width > 0 && width < 1) {
    // The canvas has a 125 × 66 margin around the elevation and two pixels per unit.
    const panel = 131 * 2, height = 261 * 2;
    const x = (119 + 125) * 2, y = (211 + 66) * 2;
    ctx.drawImage(modelCanvas, x,y,panel,height, x,y,panel*width,height);
    ctx.drawImage(modelCanvas, x+panel,y,panel,height, x+panel*(2-width),y,panel*width,height);
  }
  leftJamb.setAttribute('transform', 'translate(' + edge + ' 0) scale(' + depth + ' 1)');
  rightJamb.setAttribute('transform', 'translate(' + (500-edge) + ' 0) scale(' + -depth + ' 1)');
}

let castleFrame;
function animateCastle(event) {
  if (event.animationName !== 'title-in') return;
  const title = event.currentTarget.getAnimations().find(a => a.animationName === 'title-in');
  if (!title) return;
  openKeep(0);
  let checkedImages = false;
  function render() {
    // Linger on the pagoda before the gallery and two 240ms roof beats.
    const seconds = title.currentTime / 1000;
    // If the network is slow, hold the title just before the plan unfolds.
    if (!checkedImages && seconds >= .7) {
      checkedImages = true;
      if (!planImage.complete || !floorMap.complete) {
        const playing = stage.getAnimations({ subtree: true }).filter(a => a.playState === 'running');
        playing.forEach(a => a.pause());
        Promise.allSettled([planImage.decode(), floorMap.decode()]).then(() => {
          playing.forEach(a => { if (a.playState === 'paused') a.play() });
          if (title.playState === 'running') castleFrame = requestAnimationFrame(render);
        });
        return;
      }
    }
    const t = seconds < 1.77 ? mix(0, 2.2, seconds / 1.77)
      : seconds < 1.99 ? mix(2.2, 2.66, (seconds - 1.77) / .22)
      : seconds < 2.31 ? mix(2.66, 2.78, (seconds - 1.99) / .32)
      : seconds < 3.06 ? mix(2.78, 4.3, (seconds - 2.31) / .75)
      : seconds < 3.54 ? mix(4.3, 6.4, (seconds - 3.06) / .48)
      : mix(6.4, 10.2, (seconds - 3.54) / 3.06);
    if (t >= 1.8) paintCastle(Math.min(t, 7.22));
    if (seconds >= 4.35) openKeep(seconds);
    if (seconds < 4.98 && stage.classList.contains('opening')) castleFrame = requestAnimationFrame(render);
  }
  render();
}

function endOpening(event) {
  if (event?.type !== 'animationend') launchTime=null;
  if (introPending) {
    introPending = false;
    soundButton.classList.remove('prompt');
    if (track.paused) track.currentTime = beforeIntro;
    soundButton.hidden = track.paused;
  }
  cancelAnimationFrame(castleFrame);
  stage.classList.remove('opening');
}
function fitOpening() {
  stage.style.setProperty('--visible-height', (window.visualViewport?.height || window.innerHeight) + 'px');
}
function openStage() {
  if (!motion.matches || stage.classList.contains('opening')) return;
  if (!(reader || document.documentElement).scrollTop) {
    fitOpening();
    launchTime = null;
    prepareIntro();
    stage.classList.add('opening');
  }
  playTitle();
}
window.visualViewport?.addEventListener('resize', () => {
  if (stage.classList.contains('opening')) fitOpening();
});
logo.disabled = !motion.matches;
logo.addEventListener('click', openStage);
// WebKit may not expose the CSS animation immediately after adding the class.
stage.querySelector('h1').addEventListener('animationstart', animateCastle);
stage.querySelector('h1').addEventListener('animationend', endOpening);
stage.addEventListener('focusin', endOpening);
motion.addEventListener('change', () => {
  logo.disabled = !motion.matches;
  endOpening();
  paintPaper(performance.now());
  for (const animation of logo.getAnimations({ subtree: true })) animation.cancel();
});

const practice = document.querySelector('.practice');
const gallery = document.querySelector('.film-scroll');
const film = document.querySelector('.film');
const dance = document.querySelector('.dance');
const waves = [...document.querySelectorAll('.wave')];
const poses = [...dance.querySelectorAll('.poses button')];
const practiceLyric = dance.querySelectorAll('.practice-lyric span');
const beats = [...dance.querySelectorAll('.rhythm i')];
const claps = dance.querySelectorAll('h2 b');
const demo = dance.querySelector('.demo');
// In the Jōgon-in lesson the three claps are about half as long as each arm movement.
const steps = [
  [0, 1100, '右手を右にひらいて。'],
  [1, 1100, '次は、左手を左にひらいて。'],
  [2, 550, '胸の前で、トン！'],
  [2, 550, 'もう一度、トン！'],
  [2, 550, '3回目、トン！', 1000],
  [3, 1100, '右手はグーで胸に。'],
  [4, 1100, '右手に左手を重ねて。'],
  [5, 2100, '左手を引いて、重ねて、伸ばす！', 1275]
];
// Mirrored practice view. The right fist stays still while the left hand circles back.
const leftDemo = document.querySelector('#left-demo');
const replay = leftDemo.querySelector('.replay');
const cue = leftDemo.querySelector('.cue');
function makeArm(root) {
  root.classList.add('gesture');
  root.append(document.querySelector('#left-arm').content.cloneNode(true));
  const shoulder = root.querySelector('.shoulder');
  const sleeve = root.querySelector('.sleeve');
  const arm = root.querySelector('.forearm');
  const fist = root.querySelector('.fist');
  return frame => {
    const lifting = frame < 12;
    const t = lifting ? 1 - frame / 11 : (frame - 12) / 15;
    const u = (1 - Math.cos(Math.PI * t)) / 2;
    const x = 269 - (lifting ? 68 : 75) * u;
    const y = 240 + (lifting ? 111 * u - 28 * Math.sin(Math.PI * u) : 31 * u);
    shoulder.setAttribute('d', `M241 231Q202 227 ${x-45} ${y+4}L${x-32} ${y+55}Q230 306 242 270`);
    sleeve.setAttribute('transform', `translate(${x-52} ${y+24})`);
    arm.setAttribute('d', `M${x-50} ${y+8}L${x-51} ${y+33}L${x+8} ${y+12}L${x-5} ${y-10}Z`);
    fist.setAttribute('transform', `translate(${x} ${y}) scale(.55)`);
  };
}
makeArm(poses[3].querySelector('i'))(0);
const rightSleeve = poses[3].querySelector('.right-sleeve');
const rightArm = poses[3].querySelector('.right-arm');
const hipArm = document.createElement('span');
hipArm.className = 'hip-arm';
poses[3].querySelector('i').append(hipArm);
function liftRight(t) {
  const lift = (1 - Math.cos(Math.PI * t)) / 2;
  const atHip = lift < .2;
  hipArm.hidden = !atHip;
  hipArm.style.transform = `rotate(${-35 * lift}deg) scaleX(-1)`;
  rightSleeve.style.display = rightArm.style.display = atHip ? 'none' : '';
  rightSleeve.setAttribute('transform', `rotate(${-30 * (1-lift)} 304 232)`);
  rightArm.setAttribute('transform', `translate(${30 * (1-lift)} ${18 * (1-lift)}) rotate(${-53 * (1-lift)} 320 281)`);
}
const stackArm = makeArm(poses[4].querySelector('i'));
const smallArm = makeArm(poses[5].querySelector('i'));
const largeArm = makeArm(leftDemo.querySelector('.gesture'));
function resetArms() {
  liftRight(motion.matches ? 0 : 1);
  stackArm(0);
  smallArm(12);
}
resetArms();
let armFrame;
function animateArm(draw, duration, frameAt) {
  cancelAnimationFrame(armFrame);
  const start = performance.now();
  function tick(now) {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    draw(frameAt(t));
    if (t < 1) armFrame = requestAnimationFrame(tick);
  }
  tick(start);
}
const armSteps = [
  [12, '左を重ねて'], [27, '左を引いて'], [12, 'もう一度、左を重ねて'], [27, '左を伸ばす']
];
function playArm(draw, duration) {
  animateArm(draw, duration, t => {
    const phase = t < .07 ? 0 : t < .31 ? 1 : t < .56 ? 2 : 3;
    const [frame, label] = armSteps[phase];
    if (draw === largeArm && cue.textContent !== label) cue.textContent = label;
    if (!phase) return frame;
    const from = armSteps[phase - 1][0];
    const progress = Math.min(1, (t - [0, .07, .31, .56][phase]) / .17);
    return Math.round(from + (frame - from) * progress);
  });
}
let manualStep;
function practiceLeft() {
  if (motion.matches) {
    replay.textContent = 'もう一度見る';
    playArm(largeArm, 3400);
  } else {
    const [frame, label] = armSteps[manualStep];
    largeArm(frame);
    cue.textContent = label;
    manualStep = (manualStep + 1) % armSteps.length;
    replay.textContent = manualStep ? armSteps[manualStep][1] : 'もう一度見る';
  }
}
replay.addEventListener('click', practiceLeft);
leftDemo.addEventListener('close', () => cancelAnimationFrame(armFrame));
let currentBeat = -1;
let lessonTimer;
let practicing = false;
let autoplay = motion.matches;
let practiceVisible = false;
function showBeat(index) {
  if (index === currentBeat && index !== 5 && index !== 6) return;
  if (steps[currentBeat]?.[0] === 3) liftRight(1);
  if (steps[currentBeat]?.[0] === 4) stackArm(11);
  currentBeat = index;
  const [pose, , instruction] = steps[index];
  poses.forEach((button, n) => button.setAttribute('aria-pressed', String(n === pose)));
  claps.forEach((word, n) => word.classList.toggle('sounding', n + 2 === index));
  beats.forEach((dot, n) => dot.classList.toggle('beat', n === index));
  practiceLyric.forEach((part, n) => part.classList.toggle('sung', n === [0,1,2,2,2,3,3,4][index]));
  dance.querySelector('.step-copy').textContent = instruction;
  cancelAnimationFrame(armFrame);
  if (pose === 0) resetArms();
  if (pose === 3 && motion.matches) {
    animateArm(liftRight, 460, t => t);
    return;
  }
  if (pose >= 3) liftRight(1);
  if (pose === 5) {
    stackArm(11);
    if (motion.matches && !leftDemo.open) playArm(smallArm, steps[index][1]);
    return;
  }
  if (pose === 4) {
    if (motion.matches) animateArm(stackArm, 460, t => Math.round(11 * t));
    else stackArm(11);
    return;
  }
  if (motion.matches) {
    if (pose === 2) {
      poses[pose].classList.remove('clap');
      void poses[pose].offsetWidth;
      poses[pose].classList.add('clap');
    }
    poses[pose].querySelector('i').animate([
      { transform: 'translateY(0)' },
      { transform: 'translateY(-8%) rotate(' + (index === 1 ? 4 : -4) + 'deg)' },
      { transform: 'translateY(0)' }
    ], { duration: 360, easing: 'ease-out' });
  }
}
function stopLesson(manual = true) {
  if (manual) autoplay = false;
  clearTimeout(lessonTimer);
  if (practicing) {
    cancelAnimationFrame(armFrame);
    if (steps[currentBeat]?.[0] === 3) liftRight(1);
    if (steps[currentBeat]?.[0] === 4) stackArm(11);
  }
  practicing = false;
  demo.setAttribute('aria-pressed', 'false');
  demo.querySelector('span').textContent = '動きを見る';
}
poses.forEach((button, index) => button.addEventListener('click', () => {
  stopLesson();
  if (index === 5) {
    leftDemo.showModal();
    showBeat(steps.length - 1);
    smallArm(12);
    manualStep = 0;
    practiceLeft();
    return;
  }
  const repeatClap = index === 2 && steps[currentBeat]?.[0] === 2;
  showBeat(repeatClap ? (currentBeat - 1) % 3 + 2 : steps.findIndex(([pose]) => pose === index));
}));
function playLesson() {
  if (practicing) return;
  practicing = true;
  demo.setAttribute('aria-pressed', 'true');
  demo.querySelector('span').textContent = '止める';
  function playStep(index) {
    const [, duration, , rest = 0] = steps[index];
    showBeat(index);
    lessonTimer = setTimeout(() => playStep((index + 1) % steps.length), duration + rest);
  }
  playStep(0);
}
demo.addEventListener('click', () => {
  if (practicing) return stopLesson();
  autoplay = motion.matches;
  playLesson();
});
function syncLesson() {
  if (!practiceVisible || document.hidden) stopLesson(false);
  else if (autoplay) playLesson();
}
new IntersectionObserver(([entry]) => {
  practiceVisible = entry.intersectionRatio >= .35;
  syncLesson();
}, { root: reader, threshold: .35 }).observe(practice);
document.addEventListener('visibilitychange', syncLesson);
motion.addEventListener('change', () => {
  if (!motion.matches) stopLesson();
});

const photos = [...document.querySelectorAll('.film button')].map(button => {
  const time = document.querySelector('time[datetime="2026-' + button.dataset.day + '"]');
  const image = button.querySelector('img');
  return { button, image, time, event: time.closest('.event') };
}).sort((a, b) => a.time.dateTime.localeCompare(b.time.dateTime));
const print = document.querySelector('.print');
const nav = document.querySelector('.album-nav');
let photoIndex = 0;
function showPhoto(index) {
  photoIndex = (index + photos.length) % photos.length;
  const photo = photos[photoIndex];
  for (const item of photos) item.event.classList.toggle('pictured', photo === item);
  const picture = print.querySelector('img');
  picture.src = photo.image.src;
  picture.alt = photo.image.alt;
  print.querySelector('figcaption').textContent = photo.time.dateTime.replaceAll('-', '.') + '　' + picture.alt;
  nav.querySelector('span').textContent = (photoIndex + 1) + ' / ' + photos.length;
  if (motion.matches) print.animate([
    { transform: 'translate(8%, 12px) rotate(3deg)', opacity: .35 },
    { transform: 'translate(0, 0) rotate(-4deg)', opacity: 1 }
  ], { duration: 390, easing: 'ease-out' });
}
photos[0].event.classList.add('pictured');
nav.querySelector('button:first-child').addEventListener('click', () => showPhoto(photoIndex - 1));
nav.querySelector('button:last-child').addEventListener('click', () => showPhoto(photoIndex + 1));
photos.forEach(({ button, event }, index) => {
  button.addEventListener('click', () => {
    showPhoto(index);
    event.open = true;
    event.querySelector('summary').focus({ preventScroll: true });
    event.scrollIntoView({ block: 'center', behavior: motion.matches ? 'smooth' : 'auto' });
  });
  event.addEventListener('toggle', () => {
    if (event.open && photoIndex !== index) showPhoto(index);
  });
});
const tour = document.querySelector('.model');
const views = [tour.querySelector('.drawing'), tour.querySelector('.cutaway'), tour.querySelector('.look-up')];
const viewButtons = tour.querySelectorAll('[aria-pressed]');
const tourToggle = tour.querySelector('.tour-toggle');
let viewIndex = 0, tourVisible = false, tourTimer;
function scheduleTour() {
  clearTimeout(tourTimer);
  if (!tourVisible || document.hidden || tourToggle.classList.contains('paused')) return;
  tourTimer = setTimeout(() => showView((viewIndex + 1) % views.length), [5000, 5000, 6000][viewIndex]);
}
function showView(index) {
  viewIndex = index;
  for (const figure of tour.querySelectorAll('figure')) figure.inert = figure !== views[index];
  viewButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  scheduleTour();
}
function pauseTour(paused) {
  tourToggle.classList.toggle('paused', paused);
  tourToggle.setAttribute('aria-label', paused ? '自動切り替えを再生' : '自動切り替えを停止');
  scheduleTour();
}
function selectView(index) {
  pauseTour(true);
  showView(index);
}
viewButtons.forEach((button, i) => button.addEventListener('click', () => selectView(i)));
tourToggle.addEventListener('click', () => pauseTour(!tourToggle.classList.contains('paused')));
tour.addEventListener('focusin', event => {
  if (event.target.closest('figure')) pauseTour(true);
});
pauseTour(!motion.matches);
motion.addEventListener('change', () => pauseTour(!motion.matches));
document.addEventListener('visibilitychange', scheduleTour);
new IntersectionObserver(([entry]) => {
  tourVisible = entry.intersectionRatio >= .4;
  scheduleTour();
}, { root: reader, threshold: .4 }).observe(tour);
document.querySelector('.plan-link').addEventListener('click', () => {
  selectView(0);
  planImage.closest('button').click();
});
const videoDialog = document.querySelector('#lesson-video');
const videoLink = dance.querySelector('.lesson-actions a');
const player = videoDialog.querySelector('iframe');
if (location.protocol !== 'file:') {
  const lessonTitle = player.title;
  function openVideo(title, source, link) {
    track.pause();
    videoDialog.querySelector('#video-title').textContent = title;
    player.title = title;
    videoDialog.querySelector('a').href = link.href;
    videoDialog.showModal();
    player.src = source;
  }
  videoLink.setAttribute('aria-haspopup', 'dialog');
  videoLink.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    stopLesson();
    openVideo(lessonTitle, player.dataset.src, videoLink);
  });
  for (const link of document.querySelectorAll('.event-video')) {
    const url = new URL(link.href);
    if (url.hostname !== 'youtu.be' || !/^\/[\w-]{11}$/.test(url.pathname)) continue;
    const source = new URL('https://www.youtube.com/embed' + url.pathname + '?playsinline=1&autoplay=1');
    const start = url.searchParams.get('t');
    if (start) source.searchParams.set('start', start);
    const event = link.closest('.event');
    const name = event.querySelector('.event-title').cloneNode(true);
    name.querySelector('small')?.remove();
    const title = '信長サンバ｜' + name.textContent.trim();
    const photo = event.querySelector('.enlarge');
    const frame = document.createElement('div');
    frame.className = 'event-shot';
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'event-play';
    play.setAttribute('aria-haspopup', 'dialog');
    play.setAttribute('aria-label', name.textContent.trim() + 'の動画を見る');
    play.innerHTML = '<svg aria-hidden="true"><use href="#play"/></svg>動画を見る';
    play.addEventListener('click', () => openVideo(title, source.href, link));
    photo.before(frame);
    frame.append(photo, play);
  }
  videoDialog.addEventListener('close', () => player.removeAttribute('src'));
  videoDialog.addEventListener('click', event => {
    if (event.target === videoDialog) videoDialog.close();
  });
}

const viewer = document.querySelector('#photo-viewer');
for (const button of document.querySelectorAll('.enlarge')) {
  button.addEventListener('click', () => {
    const picture = button.querySelector('img');
    if (tour.contains(button)) pauseTour(true);
    viewer.querySelector('.viewer-picture').classList.toggle('plan-sheet', picture === planImage);
    viewer.setAttribute('aria-label', picture === planImage ? '安土城天主の一階平面図' : '拡大写真');
    viewer.querySelector('img').src = picture.src;
    viewer.querySelector('img').alt = picture.alt;
    viewer.querySelector('p').textContent = button.parentElement.querySelector('figcaption')?.innerText || picture.alt;
    viewer.showModal();
  });
}
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});

// Drive both the standalone page and the embedded preview from their own scroll position.
const clamp = value => Math.max(0, Math.min(1, value));
let frame;
let lastY = -1;
let lastPosition = -1;
let userGallery = false;
gallery.addEventListener('pointerdown', () => { userGallery = true });
gallery.addEventListener('focusin', () => { userGallery = true });
gallery.addEventListener('wheel', event => {
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) userGallery = true;
}, { passive: true });

// Mobile browser bars resize the viewport during a swipe. Keep one layout per width.
const mobileLayout = matchMedia('(max-width: 700px), (pointer: coarse)');
let pageWidth, pageHeight;
function sizePage() {
  const width = reader ? reader.clientWidth : window.innerWidth;
  if (mobileLayout.matches && width === pageWidth) return;
  pageWidth = width;
  pageHeight = reader ? reader.clientHeight : window.innerHeight;
  document.documentElement.style.setProperty('--page-height', pageHeight + 'px');
  dance.classList.toggle('compact', pageHeight <= 740);
  lastY = -1;
  queueDraw();
}

function draw() {
  frame = null;
  const height = pageHeight;
  const stageRect = hero.getBoundingClientRect();
  const filmRect = film.getBoundingClientRect();
  const waveTops = waves.map(section => section.getBoundingClientRect().top);
  const moving = motion.matches;
  stage.style.setProperty('--exit', moving ? clamp(-stageRect.top / stageRect.height) : 0);
  const y = reader ? reader.scrollTop : window.scrollY;
  if (y > 0 && stage.classList.contains('opening')) endOpening();
  if (filmRect.bottom < 0 || filmRect.top > height) userGallery = false;
  if (!userGallery && (lastY !== y || lastPosition < 0)) {
    const pan = moving ? clamp((height - filmRect.top) / (height + filmRect.height)) : .5;
    const position = Math.round(pan * (gallery.scrollWidth - gallery.clientWidth));
    if (lastPosition !== position) gallery.scrollLeft = position;
    lastPosition = position;
  }
  lastY = y;
  waves.forEach((section, index) => {
    section.style.setProperty('--shift', moving ? clamp((height - waveTops[index]) / height) : 1);
  });
}
function queueDraw() {
  if (!frame) frame = requestAnimationFrame(draw);
}
(reader || window).addEventListener('scroll', queueDraw, { passive: true });
window.addEventListener('resize', sizePage);
window.addEventListener('load', queueDraw);
motion.addEventListener('change', queueDraw);
sizePage();
draw();

const entrances = document.querySelectorAll('.goal h2, .shout, .cast article, .print, .newsprint, .model');
const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    reveal.unobserve(entry.target);
    if (!motion.matches) continue;
    if (entry.target.matches('.about h2')) {
      entry.target.querySelector('i').animate([
        { transform: 'rotate(-18deg) scale(.55)', opacity: 0 },
        { transform: 'rotate(7deg) scale(1.14)', opacity: 1, offset: .58 },
        { transform: 'none' }
      ], { duration: 480, delay: 230, easing: 'ease-out', fill: 'backwards' });
      continue;
    }
    if (entry.target.matches('.goal h2')) {
      entry.target.querySelectorAll('.performer').forEach((dancer, i) => {
        const sway = i % 2 ? 6 : -6;
        dancer.animate([
          { transform: 'translateY(110%)' },
          { transform: 'translateY(-4%) rotate(' + sway + 'deg)', offset: .52 },
          { transform: 'rotate(' + (-sway / 2) + 'deg)', offset: .79 },
          { transform: 'none' }
        ], { duration: 680, delay: i * 115, easing: 'ease-out', fill: 'backwards' });
      });
      continue;
    }
    const right = entry.target.matches('article:last-child, .model');
    entry.target.animate([
      { translate: (right ? '10%' : '-6%') + ' 38px', rotate: right ? '6deg' : '-5deg', opacity: .1 },
      { translate: '0 -4px', rotate: '.8deg', opacity: 1, offset: .76 },
      { translate: '0 0', rotate: '0deg', opacity: 1 }
    ], { duration: 660, easing: 'ease-out' });
  }
}, { root: reader, threshold: .13 });
entrances.forEach(item => reveal.observe(item));

// Wait for the first scroll before the next scene can play, even on tall screens.
function armAbout() {
  document.querySelectorAll('.about h2, .wonder').forEach(item => reveal.observe(item));
}
if ((reader || document.documentElement).scrollTop) armAbout();
else (reader || window).addEventListener('scroll', armAbout, { once: true, passive: true });

const song = document.querySelector('#song');
const tracks = song.querySelectorAll('audio');
const switches = song.querySelectorAll('.track-switch button');
const playSong = song.querySelector('.song-play');
const progress = song.querySelector('.timeline input');
const elapsed = song.querySelector('.timeline span');
const songError = song.querySelector('.song-error');
const lyrics = song.querySelector('#lyrics');
const lines = [...lyrics.querySelectorAll('p')];
const hook = song.querySelector('.hook');
const expandLyrics = song.querySelector('.show-lyrics');
const follow = song.querySelector('.follow-song');
let track = tracks[0];
let currentLine = null;

const soundButton = document.querySelector('.intro-sound');
const record = song.querySelector('.vinyl');
let audioContext, introGain, beforeIntro, introPending = false, introMuted = false;

// The 12-second opening mix starts at 74.8s. The first sung "サ" begins near 81s.
const leadStart = 74.8;
const sambaCue = 80.94;
const handoff = 84.45;
let leadBuffer, leadSource, vocalGate, seekFrame;

function soundState(on) {
  soundButton.setAttribute('aria-pressed', String(on));
  soundButton.title = on ? '音を止める' : '音を出す';
  soundButton.classList.toggle('prompt', introPending && !on && !introMuted);
}
function prepareIntro() {
  if (!track.paused || track !== tracks[0]) return;
  introPending = true;
  soundButton.hidden = false;
  track.preload = 'auto';
  // Buffer the lead-in before the first tap, even on browsers that load by range.
  beforeIntro = track.currentTime;
  if (track.readyState) track.currentTime = leadStart;
  // Use a gain node for iOS, where the device owns the media volume.
  if (!audioContext && window.AudioContext && !track.src.startsWith('file:')) {
    audioContext = new AudioContext();
    const leadUrl = document.querySelector('#intro-audio').href;
    fetch(leadUrl).then(r => r.arrayBuffer()).then(data => audioContext.decodeAudioData(data))
      .then(buffer => { leadBuffer = buffer }).catch(() => {});
    audioContext.onstatechange = () => {
      if (introPending) soundState(!introMuted && audioContext.state === 'running');
    };
  }
  soundState(!introMuted && (!audioContext || audioContext.state === 'running'));
}
function stopLead() {
  cancelAnimationFrame(seekFrame);
  seekFrame = null;
  leadSource?.stop();
  leadSource = null;
}
tracks[0].addEventListener('pause', () => {
  if (tracks[0].paused) stopLead();
});

// Only the short excerpt can be heard while Safari loads or seeks the full song.
function cueVocal(position) {
  const vocal = tracks[0];
  const started = performance.now();
  if (vocalGate) vocalGate.gain.cancelScheduledValues(0).value = 0;
  else vocal.volume = 0;
  if (vocal.readyState) vocal.currentTime = position;
  let previous, leadGain, clipStart;
  let nextCheck = sambaCue + .8, correction = 0;
  function align() {
    if (vocal.paused || track !== vocal) return stopLead();
    const target = leadSource ? leadStart + audioContext.currentTime - clipStart
      : position + (performance.now() - started) / 1000;
    if (!leadSource && leadBuffer && target < leadStart + leadBuffer.duration) {
      leadSource = audioContext.createBufferSource();
      leadSource.buffer = leadBuffer;
      leadGain = audioContext.createGain();
      leadSource.connect(leadGain).connect(introGain);
      const offset = Math.max(0, target - leadStart);
      clipStart = audioContext.currentTime - offset;
      leadSource.start(0, offset);
    }
    const t = vocal.currentTime;
    if (vocal.readyState && !vocal.seeking) {
      const drift = target - t;
      // Measure media latency after the chorus starts, while only the mix is audible.
      if (t < leadStart - .01 || (!leadSource && Math.abs(drift) > .15)) {
        vocal.currentTime = target;
        previous = undefined;
      } else if (leadSource && target >= nextCheck && target < handoff - .75 && Math.abs(drift) > .025) {
        correction = Math.max(0, Math.min(.45, correction + drift));
        vocal.currentTime = target + correction;
        nextCheck = target + .9;
        previous = undefined;
      } else if (vocal.readyState >= 2 && t > previous + .08 && target >= (leadSource ? handoff : sambaCue)) {
        if (leadSource) {
          const now = audioContext.currentTime;
          leadGain.gain.setValueAtTime(1, now).linearRampToValueAtTime(0, now + .04);
          vocalGate.gain.setValueAtTime(0, now).linearRampToValueAtTime(1, now + .04);
          leadSource.stop(now + .04);
          leadSource = null;
        } else if (vocalGate) vocalGate.gain.value = 1;
        else vocal.volume = .32;
        seekFrame = null;
        return;
      } else previous ??= t;
    }
    seekFrame = requestAnimationFrame(align);
  }
  seekFrame = requestAnimationFrame(align);
}
function playIntro() {
  // Let the same mix play through the confetti without seeking or restarting.
  if (!track.paused) return;
  if (audioContext && !introGain) {
    introGain = audioContext.createGain();
    vocalGate = audioContext.createGain();
    audioContext.createMediaElementSource(track).connect(vocalGate).connect(introGain).connect(audioContext.destination);
  }
  if (introGain) introGain.gain.value = .32;
  // Start on the tap, counting back from the chorus by the time left to confetti.
  const paper = introPending && scatter.getAnimations().find(a => a.animationName === 'paper-in');
  const remaining = paper ? Math.max(0, paper.effect.getTiming().delay - paper.currentTime) / 1000 : 0;
  const position = sambaCue - remaining;
  stopLead();
  cueVocal(position);
  track.play().catch(error => {
    if (error.name === 'AbortError') return;
    stopLead();
    tracks[0].currentTime = 0;
    soundState(false);
  });
}
soundButton.addEventListener('click', () => {
  introMuted = soundButton.getAttribute('aria-pressed') === 'true';
  soundState(!introMuted);
  if (introMuted) {
    track.pause();
    if (introPending) track.currentTime = beforeIntro;
    return;
  }
  audioContext?.resume();
  if (introPending || (vocalGate?.gain.value === 0 && track.currentTime < sambaCue)) return playIntro();
  if (vocalGate) vocalGate.gain.cancelScheduledValues(0).value = 1;
  if (track.currentTime && !track.ended) {
    track.play().catch(() => soundState(false));
  } else playIntro();
});
// One turn every eight seconds, with the audio as the only clock.
let recordFrame, recordVisible = false;
function syncRecord() {
  cancelAnimationFrame(recordFrame);
  if (!motion.matches) return;
  record.style.rotate = (track.currentTime % 8) * 45 + 'deg';
  if (recordVisible && !track.paused) recordFrame = requestAnimationFrame(syncRecord);
}
new IntersectionObserver(([entry]) => {
  recordVisible = entry.isIntersecting;
  syncRecord();
}, { root: reader }).observe(record);
motion.addEventListener('change', syncRecord);

function centerLine() {
  if (lyrics.hidden || !follow.hidden) return;
  const top = currentLine ? currentLine.offsetTop + (currentLine.offsetHeight - lyrics.clientHeight) / 2 : 0;
  lyrics.scrollTo({ top, behavior: motion.matches ? 'smooth' : 'auto' });
}
function updateSong() {
  const t = track.currentTime;
  elapsed.textContent = Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  progress.value = t;
  progress.setAttribute('aria-valuetext', elapsed.textContent);
  const last = lines.findLast(line => +line.dataset.at <= t);
  const line = last && t < Number(last.dataset.end || Infinity) ? last : null;
  if (line === currentLine) return;
  currentLine?.classList.remove('active');
  currentLine = line;
  currentLine?.classList.add('active');
  [...hook.children].forEach((p,i) => p.classList.toggle('active', line === lines[13+i]));
  if (line || !last) centerLine();
}
function showLyrics(open) {
  lyrics.hidden = !open;
  hook.hidden = open;
  expandLyrics.setAttribute('aria-expanded', String(open));
  expandLyrics.textContent = open ? '歌詞を閉じる' : '歌詞を全部見る';
  follow.hidden = true;
  centerLine();
}
function startSong() {
  stopLead();
  if (vocalGate) vocalGate.gain.cancelScheduledValues(0).value = 1;
  if (introPending || !track.currentTime || track.ended) soundButton.hidden = true;
  soundButton.classList.remove('prompt');
  introPending = false;
  audioContext?.resume();
  if (soundButton.hidden) {
    if (introGain) introGain.gain.value = 1;
    else if (tracks[0].volume !== 1) tracks[0].volume = 1;
  }
  songError.hidden = true;
  track.play().catch(error => {
    if (error.name !== 'AbortError') songError.hidden = false;
  });
}
function updatePlayback() {
  song.classList.toggle('playing', !track.paused);
  if (!introPending) soundState(!track.paused);
  if (track.ended) soundButton.hidden = true;
  playSong.setAttribute('aria-label', track.paused ? '再生' : '一時停止');
}
tracks.forEach((audio,i) => {
  for (const event of ['play','pause','ended']) audio.addEventListener(event, updatePlayback);
  for (const event of ['playing','pause','seeked']) audio.addEventListener(event, syncRecord);
  for (const event of ['timeupdate','seeked']) audio.addEventListener(event, updateSong);
  switches[i].addEventListener('click', () => {
    if (audio === track) return;
    introPending = false;
    soundButton.hidden = true;
    const resume = !track.paused;
    const time = track.currentTime;
    track.pause();
    track = audio;
    switches.forEach((button,j) => button.setAttribute('aria-pressed', String(i === j)));
    track.currentTime = time;
    if (resume) startSong();
  });
});
playSong.addEventListener('click', () => {
  if (!track.paused) return track.pause();
  if (!track.currentTime || track.ended) showLyrics(true);
  startSong();
});
song.querySelector('.chorus').addEventListener('click', () => {
  follow.hidden = true;
  track.currentTime = +lines[13].dataset.at;
  startSong();
});
progress.addEventListener('input', () => {
  if (seekFrame) {
    stopLead();
    if (vocalGate) vocalGate.gain.cancelScheduledValues(0).value = 1;
    else track.volume = .32;
  }
  track.currentTime = +progress.value;
  updateSong();
});
expandLyrics.addEventListener('click', () => showLyrics(lyrics.hidden));
for (const event of ['wheel','touchmove','keydown']) {
  lyrics.addEventListener(event, () => { follow.hidden = false }, { passive:true });
}
follow.addEventListener('click', () => {
  follow.hidden = true;
  centerLine();
});
lyrics.querySelector('a').addEventListener('click', () => selectView(0));
for (const link of [videoLink, ...document.querySelectorAll('.event-video')]) {
  link.addEventListener('click', () => track.pause());
}

if (!location.hash || location.hash === '#top') {
  if (document.hidden) document.addEventListener('visibilitychange', openStage, { once: true });
  else openStage();
}
