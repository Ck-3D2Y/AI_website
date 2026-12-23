import { startLab } from './lab.js';
import { TEXT } from './i18n.js';

const $ = (id) => document.getElementById(id);

// if u have reduced motion on in ur OS i wont spin stuff and make u dizzy
const chillMode = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const tapeArr = [1, 0, 1, 1, 0, 1, 0];
let headPos = 3;
let pickedBranch = 1;

let dotsGrid = [1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const dialVals = [0.65, -0.35, 0.5];

// 0.8 and -0.4 are just random numbers i picked while eating cereal
const myNet = {
  inVals: [0.8, -0.4],
  layers: [2, 3, 3, 1],
  weights: [
    [[0.8, -0.5], [-0.6, 0.9], [0.4, 0.7]],
    [[0.7, -0.4, 0.5], [-0.5, 0.8, 0.3], [0.6, 0.4, -0.7]],
    [[0.9, -0.6, 0.7]],
  ],
  biases: [[0.1, -0.1, 0.05], [0.05, 0.1, -0.05], [0.1]],
  picked: { l: 0, i: 0 },
  waveAt: -1,
  clickSpots: [],
};

const whyList = [
  'Takes a raw input number and passes it to the next layer.',
  'Multiplies inputs by weights, adds bias, and squashes with tanh().',
  'Combines earlier signals into patterns—and passes errors backward.',
  'Turns the final weighted sum into a 0–100% probability.',
];

const wordList = ['The', 'first', 'computer', 'learned'];
let pickedWord = 2;
const attnScores = [
  [0.4, 0.25, 0.25, 0.1],
  [0.2, 0.45, 0.25, 0.1],
  [0.15, 0.35, 0.3, 0.2],
  [0.1, 0.2, 0.48, 0.22],
];

// ngl this forward pass took me way too long to debug
function runMyNet() {
  const outNums = [[...myNet.inVals]];
  const rawSums = [[...myNet.inVals]];
  let cur = [...myNet.inVals];

  for (let l = 0; l < myNet.weights.length; l++) {
    const isLast = l === myNet.weights.length - 1;
    const nextOut = [];
    const nextRaw = [];
    for (let j = 0; j < myNet.layers[l + 1]; j++) {
      let sum = myNet.biases[l][j];
      for (let i = 0; i < cur.length; i++) {
        sum += myNet.weights[l][j][i] * cur[i];
      }
      nextRaw.push(sum);
      if (isLast) {
        nextOut.push(1 / (1 + Math.exp(-sum)));
      } else {
        nextOut.push(Math.tanh(sum));
      }
    }
    rawSums.push(nextRaw);
    outNums.push(nextOut);
    cur = nextOut;
  }
  return { outNums, rawSums };
}

const bgCanvas = $('bg-circuit');
const bgCtx = bgCanvas.getContext('2d');

function fitBg() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  bgCanvas.width = window.innerWidth * dpr;
  bgCanvas.height = window.innerHeight * dpr;
  bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitBg();
window.addEventListener('resize', fitBg);

// draws a chill circuit board in the middle so the bg isnt boring
function drawBg(t) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isLight = document.documentElement.dataset.theme === 'light';
  bgCtx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const size = Math.min(w, h) * 0.42;

  const traceCol = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';
  const ringCol = isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)';
  const zapCol = isLight ? 'rgba(37,99,235,0.45)' : 'rgba(59,130,246,0.5)';

  const lines = [
    [[cx - size * 0.18, cy], [cx - size * 0.45, cy], [cx - size * 0.62, cy - size * 0.17], [cx - size * 0.95, cy - size * 0.17]],
    [[cx + size * 0.18, cy], [cx + size * 0.45, cy], [cx + size * 0.62, cy + size * 0.17], [cx + size * 0.95, cy + size * 0.17]],
    [[cx, cy - size * 0.16], [cx, cy - size * 0.42], [cx + size * 0.18, cy - size * 0.6], [cx + size * 0.18, cy - size * 0.92]],
    [[cx, cy + size * 0.16], [cx, cy + size * 0.42], [cx - size * 0.18, cy + size * 0.6], [cx - size * 0.18, cy + size * 0.92]],
    [[cx - size * 0.14, cy - size * 0.14], [cx - size * 0.38, cy - size * 0.38], [cx - size * 0.72, cy - size * 0.38]],
    [[cx + size * 0.14, cy + size * 0.14], [cx + size * 0.38, cy + size * 0.38], [cx + size * 0.72, cy + size * 0.38]],
  ];

  bgCtx.strokeStyle = traceCol;
  bgCtx.lineWidth = 1.2;
  bgCtx.beginPath();
  bgCtx.arc(cx, cy, size * 0.16, 0, Math.PI * 2);
  bgCtx.stroke();

  for (let idx = 0; idx < lines.length; idx++) {
    const pts = lines[idx];
    bgCtx.beginPath();
    bgCtx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      bgCtx.lineTo(pts[i][0], pts[i][1]);
    }
    bgCtx.stroke();

    const end = pts[pts.length - 1];
    bgCtx.beginPath();
    bgCtx.arc(end[0], end[1], 3, 0, Math.PI * 2);
    bgCtx.strokeStyle = ringCol;
    bgCtx.stroke();
    bgCtx.strokeStyle = traceCol;

    if (!chillMode) {
      const segs = pts.length - 1;
      const prog = ((t * 0.28 + idx * 0.21) % 1) * segs;
      const si = Math.min(segs - 1, Math.floor(prog));
      const frac = prog - si;
      const x = pts[si][0] + (pts[si + 1][0] - pts[si][0]) * frac;
      const y = pts[si][1] + (pts[si + 1][1] - pts[si][1]) * frac;
      bgCtx.fillStyle = zapCol;
      bgCtx.beginPath();
      bgCtx.arc(x, y, 2.3, 0, Math.PI * 2);
      bgCtx.fill();
    }
  }
}

// drawing gears by hand cuz importing a whole physics library for 3 circles is crazy
function drawGear(ctx, x, y, r, teeth, ang, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = col;
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.5;

  for (let i = 0; i < teeth; i++) {
    ctx.save();
    ctx.rotate((i / teeth) * Math.PI * 2);
    ctx.fillRect(-5, -r - 7, 10, 10);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1b1e26';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEra1(ctx, prog, t) {
  const spin = prog * Math.PI * 2 + (chillMode ? 0 : t * 0.4);
  drawGear(ctx, 130, 118, 46, 10, spin, '#d4b475');
  drawGear(ctx, 212, 146, 32, 8, -spin * 1.25 + 0.2, '#b08e4a');
  drawGear(ctx, 268, 102, 26, 7, spin * 1.5, '#d4b475');

  const startX = 48;
  const boxW = 40;
  for (let i = 0; i < tapeArr.length; i++) {
    const bit = tapeArr[i];
    const x = startX + i * boxW;
    const onHead = i === headPos;
    ctx.fillStyle = bit ? '#d4b475' : '#2e3340';
    ctx.fillRect(x, 232, boxW - 4, 38);
    ctx.strokeStyle = onHead ? '#3b82f6' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = onHead ? 2.5 : 1;
    ctx.strokeRect(x, 232, boxW - 4, 38);

    ctx.fillStyle = bit ? '#111' : '#eee';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(bit, x + (boxW - 4) / 2, 256);
  }

  const hx = startX + headPos * boxW + (boxW - 4) / 2;
  ctx.fillStyle = '#3b82f6';
  ctx.beginPath();
  ctx.moveTo(hx, 224);
  ctx.lineTo(hx - 7, 212);
  ctx.lineTo(hx + 7, 212);
  ctx.closePath();
  ctx.fill();
}

function drawEra2(ctx) {
  const topDot = { x: 190, y: 38 };
  const kids = [{ x: 95, y: 102 }, { x: 190, y: 102 }, { x: 285, y: 102 }];
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i];
    ctx.strokeStyle = i === pickedBranch ? '#3b82f6' : '#4b5563';
    ctx.lineWidth = i === pickedBranch ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(topDot.x, topDot.y);
    ctx.lineTo(k.x, k.y);
    ctx.stroke();

    ctx.fillStyle = i === pickedBranch ? '#3b82f6' : '#4b5563';
    ctx.beginPath();
    ctx.arc(k.x, k.y, i === pickedBranch ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#eef0f4';
  ctx.beginPath();
  ctx.arc(topDot.x, topDot.y, 7, 0, Math.PI * 2);
  ctx.fill();

  // big ol steel box for the mainframe
  ctx.fillStyle = '#252934';
  ctx.strokeStyle = '#3e4454';
  ctx.lineWidth = 2;
  ctx.fillRect(65, 145, 250, 145);
  ctx.strokeRect(65, 145, 250, 145);

  for (let i = 0; i < 6; i++) {
    const tx = 95 + i * 38;
    const lit = i % 3 === pickedBranch;
    ctx.fillStyle = lit ? 'rgba(234, 179, 8, 0.28)' : 'rgba(255,255,255,0.08)';
    ctx.strokeStyle = lit ? '#eab308' : '#64748b';
    ctx.lineWidth = 1.5;
    ctx.fillRect(tx - 10, 175, 20, 52);
    ctx.strokeRect(tx - 10, 175, 20, 52);

    if (lit) {
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(tx, 202, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#64748b';
    ctx.fillRect(tx - 11, 227, 22, 10);
  }
}

function drawEra3(ctx) {
  let total = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const on = dotsGrid[r * 4 + c] === 1;
      if (on) total += r < 2 ? dialVals[0] : dialVals[1];
      ctx.fillStyle = on ? '#3b82f6' : '#2e3340';
      ctx.fillRect(36 + c * 26, 98 + r * 26, 22, 22);
    }
  }

  for (let i = 0; i < dialVals.length; i++) {
    const w = dialVals[i];
    const dy = 78 + i * 74;
    ctx.strokeStyle = '#d4b475';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(142, 115 + i * 28);
    ctx.quadraticCurveTo(190, dy - 18, 225, dy);
    ctx.stroke();

    ctx.fillStyle = '#252934';
    ctx.strokeStyle = '#d4b475';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(244, dy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const ang = -Math.PI / 2 + w * 1.4;
    ctx.strokeStyle = '#eef0f4';
    ctx.beginPath();
    ctx.moveTo(244, dy);
    ctx.lineTo(244 + Math.cos(ang) * 15, dy + Math.sin(ang) * 15);
    ctx.stroke();
  }

  const litUp = total + dialVals[2] > 0.5;
  ctx.fillStyle = litUp ? '#22c55e' : '#3f4451';
  ctx.beginPath();
  ctx.arc(330, 152, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eef0f4';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(litUp ? 'ON' : 'OFF', 330, 188);
}

function drawEra4(ctx, t) {
  const { outNums, rawSums } = runMyNet();
  const sel = myNet.picked;
  if (myNet.waveAt >= 0) {
    myNet.waveAt -= 0.04;
    if (myNet.waveAt < 0) myNet.waveAt = -1;
  }

  const pts = [];
  myNet.clickSpots = [];
  const xs = [55, 145, 235, 325];

  for (let l = 0; l < myNet.layers.length; l++) {
    const col = [];
    for (let i = 0; i < myNet.layers[l]; i++) {
      const y = 160 + (i - (myNet.layers[l] - 1) / 2) * 68;
      col.push({ x: xs[l], y });
      myNet.clickSpots.push({ l, i, sx: xs[l], sy: y });
    }
    pts.push(col);
  }

  for (let l = 0; l < myNet.layers.length - 1; l++) {
    for (let i = 0; i < pts[l].length; i++) {
      for (let j = 0; j < pts[l + 1].length; j++) {
        const a = pts[l][i];
        const b = pts[l + 1][j];
        const w = myNet.weights[l][j][i];
        const lit = (sel.l === l + 1 && sel.i === j) || (sel.l === l && sel.i === i);
        if (lit) {
          ctx.strokeStyle = w >= 0 ? '#3b82f6' : '#eab308';
          ctx.lineWidth = Math.max(1.8, Math.abs(w) * 3.5);
        } else {
          ctx.strokeStyle = 'rgba(150,155,170,0.28)';
          ctx.lineWidth = 1;
        }
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        if (lit && !chillMode) {
          const p = (t * 0.9 + (i + j) * 0.25) % 1;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  for (let l = 0; l < pts.length; l++) {
    const waveHere = myNet.waveAt >= 0 && Math.abs(myNet.waveAt - l) < 0.7;
    for (let i = 0; i < pts[l].length; i++) {
      const p = pts[l][i];
      const chosen = sel.l === l && sel.i === i;
      if (waveHere) ctx.fillStyle = '#eab308';
      else if (chosen) ctx.fillStyle = '#f97316';
      else if (outNums[l][i] >= 0) ctx.fillStyle = '#3b82f6';
      else ctx.fillStyle = '#eab308';

      ctx.beginPath();
      ctx.arc(p.x, p.y, chosen ? 14 : 11, 0, Math.PI * 2);
      ctx.fill();
      if (chosen) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  }

  const aVal = outNums[sel.l][sel.i];
  const zVal = rawSums[sel.l][sel.i];
  if (sel.l === 0) {
    $('n4-eq').textContent = `x${sel.i + 1} = ${aVal.toFixed(2)}`;
    $('n4-out').textContent = `Out: ${aVal.toFixed(2)}`;
  } else if (sel.l === myNet.layers.length - 1) {
    $('n4-eq').textContent = `z=${zVal.toFixed(2)} → sigmoid(z)=${aVal.toFixed(2)}`;
    $('n4-out').textContent = `P(y=1): ${(aVal * 100).toFixed(0)}%`;
  } else {
    $('n4-eq').textContent = `z=${zVal.toFixed(2)} → tanh(z)=${aVal.toFixed(2)}`;
    $('n4-out').textContent = `a=${aVal.toFixed(2)}`;
  }
}

function drawEra5(ctx) {
  const scores = attnScores[pickedWord];
  const xs = [62, 146, 232, 318];
  const y = 205;

  for (let i = 0; i < xs.length; i++) {
    if (i === pickedWord) continue;
    const x0 = xs[pickedWord];
    ctx.strokeStyle = `rgba(234, 179, 8, ${0.35 + scores[i] * 1.4})`;
    ctx.lineWidth = 1.5 + scores[i] * 6;
    ctx.beginPath();
    ctx.moveTo(x0, y - 16);
    ctx.quadraticCurveTo((x0 + xs[i]) / 2, 70 - scores[i] * 70, xs[i], y - 16);
    ctx.stroke();
  }

  for (let i = 0; i < wordList.length; i++) {
    const sel = i === pickedWord;
    ctx.fillStyle = sel ? '#3b82f6' : '#252934';
    ctx.strokeStyle = sel ? '#ffffff' : '#3e4454';
    ctx.lineWidth = 1.5;
    ctx.fillRect(xs[i] - 34, y - 14, 68, 30);
    ctx.strokeRect(xs[i] - 34, y - 14, 68, 30);

    ctx.fillStyle = '#eef0f4';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(wordList[i], xs[i], y + 5);
  }
}

// tilt cards on hover cuz it feels nicer than a flat rectangle
const boxList = [1, 2, 3, 4, 5].map((n) => $(`c-era-${n}`));
boxList.forEach((c, idx) => {
  c.addEventListener('pointermove', (e) => {
    if (chillMode) return;
    const r = c.getBoundingClientRect();
    const dx = ((e.clientX - r.left) / r.width - 0.5) * 14;
    const dy = ((e.clientY - r.top) / r.height - 0.5) * -14;
    c.style.transform = `perspective(700px) rotateX(${dy}deg) rotateY(${dx}deg)`;
  });
  c.addEventListener('pointerleave', () => {
    c.style.transform = '';
  });
  if (idx === 3) {
    // if this click math breaks blame pointer coords not me
    c.addEventListener('pointerdown', (e) => {
      const r = c.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * c.width;
      const py = ((e.clientY - r.top) / r.height) * c.height;
      const hit = myNet.clickSpots.find((n) => Math.hypot(px - n.sx, py - n.sy) < 22);
      if (hit) {
        myNet.picked = { l: hit.l, i: hit.i };
        refreshNodeUI();
      }
    });
  }
});

// era 1 buttons
function updateTapeText() {
  $('e1-bit').textContent = `Bit: ${tapeArr[headPos]}`;
  $('e1-tape').textContent = `Tape: [${tapeArr.join(' ')}]`;
}
$('t-left').onclick = () => { headPos = Math.max(0, headPos - 1); updateTapeText(); };
$('t-right').onclick = () => { headPos = Math.min(tapeArr.length - 1, headPos + 1); updateTapeText(); };
$('t-flip').onclick = () => { tapeArr[headPos] = 1 - tapeArr[headPos]; updateTapeText(); };

// era 2 button
$('f-next').onclick = () => {
  pickedBranch = (pickedBranch + 1) % 3;
  $('e2-branch').textContent = `Branch ${pickedBranch + 1}/3`;
};

// era 3 dials
function checkLamp() {
  const topSum = dotsGrid.slice(0, 8).reduce((a, b) => a + b, 0) * dialVals[0] * 0.25;
  const botSum = dotsGrid.slice(8).reduce((a, b) => a + b, 0) * dialVals[1] * 0.25;
  $('e3-lamp').textContent = topSum + botSum + dialVals[2] > 0.5 ? 'LAMP: ON' : 'LAMP: OFF';
}
$('d0').oninput = (e) => { dialVals[0] = parseFloat(e.target.value); $('d0-val').textContent = dialVals[0].toFixed(2); checkLamp(); };
$('d1').oninput = (e) => { dialVals[1] = parseFloat(e.target.value); $('d1-val').textContent = dialVals[1].toFixed(2); checkLamp(); };
$('p-inv').onclick = () => { dotsGrid = dotsGrid.map((v) => 1 - v); checkLamp(); };

// era 4 node inspector
function refreshNodeUI() {
  const sel = myNet.picked;
  const names = ['Input', 'Hidden 1', 'Hidden 2', 'Output'];
  $('n4-name').textContent = `${names[sel.l]} · Node ${sel.i + 1}`;
  $('n4-why').textContent = whyList[sel.l];

  const box = $('n4-sliders');
  if (sel.l === 0) {
    const val = myNet.inVals[sel.i];
    box.innerHTML = `<label class="slider-lbl">Input x${sel.i + 1}: <span id="n4-v">${val.toFixed(2)}</span><input id="n4-s1" type="range" min="-1" max="1" step="0.05" value="${val}" /></label>`;
    $('n4-s1').oninput = (e) => {
      myNet.inVals[sel.i] = parseFloat(e.target.value);
      $('n4-v').textContent = myNet.inVals[sel.i].toFixed(2);
    };
  } else {
    const w0 = myNet.weights[sel.l - 1][sel.i][0];
    const b0 = myNet.biases[sel.l - 1][sel.i];
    box.innerHTML = `
      <label class="slider-lbl">Weight w₁: <span id="n4-v">${w0.toFixed(2)}</span><input id="n4-s1" type="range" min="-1.5" max="1.5" step="0.05" value="${w0}" /></label>
      <label class="slider-lbl">Bias b: <span id="n4-b">${b0.toFixed(2)}</span><input id="n4-s2" type="range" min="-1" max="1" step="0.05" value="${b0}" /></label>
    `;
    $('n4-s1').oninput = (e) => {
      myNet.weights[sel.l - 1][sel.i][0] = parseFloat(e.target.value);
      $('n4-v').textContent = myNet.weights[sel.l - 1][sel.i][0].toFixed(2);
    };
    $('n4-s2').oninput = (e) => {
      myNet.biases[sel.l - 1][sel.i] = parseFloat(e.target.value);
      $('n4-b').textContent = myNet.biases[sel.l - 1][sel.i].toFixed(2);
    };
  }
}
refreshNodeUI();

function jumpNode(dir) {
  const flat = [];
  for (let l = 0; l < myNet.layers.length; l++) {
    for (let i = 0; i < myNet.layers[l]; i++) flat.push({ l, i });
  }
  const idx = flat.findIndex((n) => n.l === myNet.picked.l && n.i === myNet.picked.i);
  myNet.picked = flat[(idx + dir + flat.length) % flat.length];
  refreshNodeUI();
}
$('n-prev').onclick = () => jumpNode(-1);
$('n-next').onclick = () => jumpNode(1);
$('n-grad').onclick = () => { myNet.waveAt = myNet.layers.length - 1; };

// era 5 word picker
const e5Row = $('e5-btns');
wordList.forEach((word, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = i === pickedWord ? 'btn-sm active' : 'btn-sm';
  b.textContent = word;
  b.onclick = () => {
    pickedWord = i;
    $('e5-tok').textContent = `"${word}"`;
    Array.from(e5Row.children).forEach((btn, bi) => btn.classList.toggle('active', bi === i));
  };
  e5Row.appendChild(b);
});

function tick(now) {
  const t = now * 0.001;
  drawBg(t);

  for (let i = 0; i < boxList.length; i++) {
    const c = boxList[i];
    const ctx = c.getContext('2d');
    const prog = Math.max(0, Math.min(1, 1 - c.getBoundingClientRect().top / window.innerHeight));
    ctx.clearRect(0, 0, c.width, c.height);

    if (i === 0) drawEra1(ctx, prog, t);
    else if (i === 1) drawEra2(ctx);
    else if (i === 2) drawEra3(ctx);
    else if (i === 3) drawEra4(ctx, t);
    else drawEra5(ctx);
  }

  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// dark mode is default cuz white backgrounds at 2am hurt my eyes
$('theme-btn').onclick = (e) => {
  const isLight = document.documentElement.dataset.theme === 'light';
  if (isLight) {
    delete document.documentElement.dataset.theme;
    e.target.textContent = 'Light';
  } else {
    document.documentElement.dataset.theme = 'light';
    e.target.textContent = 'Dark';
  }
};

const modal = $('about-modal');
$('about-btn').onclick = () => modal.showModal();
$('close-modal').onclick = () => modal.close();

const lab = startLab();
function goTab(which) {
  const isLab = which === 'lab';
  $('history-view').classList.toggle('hidden', isLab);
  $('lab-view').classList.toggle('hidden', !isLab);
  $('tab-history').classList.toggle('active', !isLab);
  $('tab-lab').classList.toggle('active', isLab);
  lab.setActive(isLab);
  window.scrollTo(0, 0);
}
$('tab-history').onclick = () => goTab('history');
$('tab-lab').onclick = () => goTab('lab');
$('jump-lab').onclick = () => goTab('lab');

$('lang-select').onchange = (e) => {
  const words = TEXT[e.target.value] || TEXT.en;
  document.documentElement.lang = e.target.value;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.dataset.i18n;
    if (words[k]) el.textContent = words[k];
  });
};
