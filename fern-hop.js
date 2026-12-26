const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const fern = document.querySelector('.overlay img');
const layer = document.querySelector('.overlay');
const start = document.querySelector('#start');
const pause = document.querySelector('#pause');
const scoreLabel = document.querySelector('#score');
const bestLabel = document.querySelector('#best');
const W = 320, H = 400;
let mode = 'intro', best = 0, score = 0, height = 0;
let x, y, vx, vy, direction, ledges, tick, last, frame;
try { best = Number(localStorage.getItem('fern-hop-best')) || 0; } catch {}
function labels() {
  scoreLabel.textContent = score;
  bestLabel.textContent = (chinese ? '最高 ' : 'Best ') + best;
  layer.querySelector('strong').textContent = mode === 'over' ? (chinese ? '得分 ' : 'Score ') + score :
    mode === 'pause' ? (chinese ? '已暂停' : 'Paused') : 'Fern Hop';
  start.textContent = mode === 'over' ? (chinese ? '再玩一次' : 'Play again') :
    mode === 'pause' ? (chinese ? '继续' : 'Resume') : (chinese ? '开始游戏' : 'Start game');
}
window.addEventListener('studio-language', labels);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
function addLedge() {
  const prev = ledges.at(-1);
  const side = prev.x < 100 ? 1 : prev.x > 220 ? -1 : Math.random() < .5 ? -1 : 1;
  const level = prev.level + 1;
  ledges.push({x:clamp(prev.x + side * (52 + Math.random() * 34), 36, W-36),
    y:prev.y - 58, level, glow:level % 3 === 0, w:Math.max(48, 84-level)});
}
function reset() {
  x = W/2; y = 350; vx = 0; vy = -380;
  score = tick = height = direction = 0;
  ledges = [{x, y, w:100, level:0}, {x:192, y:292, w:88, level:1}];
  while (ledges.at(-1).y > -65) addLedge();
}
function toggle(next) {
  cancelAnimationFrame(frame);
  mode = next;
  direction = 0;
  layer.hidden = mode === 'run';
  pause.hidden = !layer.hidden;
  labels();
  if (mode === 'run') {
    canvas.focus({preventScroll:true});
    last = performance.now();
    frame = requestAnimationFrame(loop);
  } else if (mode !== 'intro') start.focus({preventScroll:true});
}
function points(n) {
  score += n;
  if (score > best) {
    best = score;
    try { localStorage.setItem('fern-hop-best', best); } catch {}
  }
  labels();
}
function step(dt) {
  tick += dt;
  vx += (direction * 218 - vx) * (1 - Math.exp(-18 * dt));
  x = clamp(x + vx * dt, 13, W - 13);
  const prev = y;
  vy += 870 * dt;
  y += vy * dt;
  for (const p of ledges) {
    if (p.glow && Math.abs(p.x-x) < 18 && Math.abs(y-15-(p.y-25)) < 19) {
      p.glow = false;
      points(5);
    }
    if (vy > 0 && prev <= p.y && y >= p.y && Math.abs(x-p.x) < p.w/2 + 7) {
      y = p.y;
      vy = -380;
      if (p.level > height) {
        points(p.level-height);
        height = p.level;
      }
      break;
    }
  }
  if (y < 166) {
    for (const p of ledges) p.y += 166 - y;
    y = 166;
    ledges = ledges.filter(p => p.y < H + 5);
    while (ledges.at(-1).y > -65) addLedge();
  }
  if (y > H + 30) toggle('over');
}
function block(x,y,w,h,c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x),Math.round(y),w,h);
}
function draw() {
  ctx.clearRect(0,0,W,H);
  for (const p of ledges) {
    const l = p.x - p.w/2;
    block(l+4,p.y+4,p.w-8,9,'#132c38');
    block(l,p.y+2,p.w,6,'#2b7550');
    block(l,p.y,p.w,4,'#8bc945');
    block(l+1,p.y,p.w-2,2,'#dcf184');
    for(let i=3; i<p.w-5; i+=7) {
      const size = (i*7+p.level*13)%9;
      block(l+i,p.y+5,3,size,'#418a45');
      block(l+i+1,p.y-2,2,3,'#c2e85c');
    }
    if(p.glow) {
      const fy = p.y - 25 + 3*Math.sin(tick*4);
      block(p.x-8,fy-8,16,16,'#ffde3f40');
      block(p.x-2,fy-7,4,14,'#ffb733');
      block(p.x-6,fy-2,12,4,'#ffdf55');
      block(p.x-2,fy-2,4,4,'#fffacf');
    }
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x),Math.round(y));
  if(vx > 0) ctx.scale(-1,1);
  ctx.drawImage(fern,-14,-32,32,32);
  ctx.restore();
}
function loop(now) {
  let elapsed = Math.min(.06,(now-last)/1000);
  last = now;
  while(elapsed > 0 && mode === 'run') {
    const dt = Math.min(1/120,elapsed);
    step(dt);
    elapsed -= dt;
  }
  draw();
  if(mode === 'run') frame = requestAnimationFrame(loop);
}
start.onclick = () => {
  if(mode !== 'pause') reset();
  toggle('run');
};
pause.onclick = () => toggle('pause');
function steer(event) {
  const box = canvas.getBoundingClientRect();
  direction = event.clientX < box.left + box.width/2 ? -1 : 1;
}
canvas.onpointerdown = e => {canvas.setPointerCapture(e.pointerId);steer(e);};
canvas.onpointermove = e => {if(canvas.hasPointerCapture(e.pointerId)) steer(e);};
canvas.onlostpointercapture = () => {direction = 0;};
window.addEventListener('keydown', e => {
  if(mode !== 'run') return;
  if(e.key === 'Escape') toggle('pause');
  if(['ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault();
    direction = e.key === 'ArrowLeft' ? -1 : 1;
  }
});
window.addEventListener('keyup', e => {
  if(['ArrowLeft','ArrowRight'].includes(e.key)) direction = 0;
});
window.addEventListener('blur', () => {if(mode === 'run') toggle('pause');});
reset();
labels();
start.disabled = false;
