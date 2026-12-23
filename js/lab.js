// train & test ml lab (inspired by stanford pai section 6)

const $ = (id) => document.getElementById(id);

// clamp x so Math.exp doesnt freak out and return NaN
const squish = (x) => 1 / (1 + Math.exp(-Math.max(-15, Math.min(15, x))));
const tanhSlope = (x) => {
  const t = Math.tanh(x);
  return 1 - t * t;
};

// fake random generator so the dots stay in the same spot when u refresh
function makeRand(seed = 777) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeDots(kind) {
  const rand = makeRand(4242);
  const dots = [];
  const total = 130;

  if (kind === 'cars') {
    for (let i = 0; i < total; i++) {
      const x = rand() * 1.8 - 0.9;
      const y = rand() * 1.8 - 0.9;
      const score = x * 0.85 - y * 0.95 + 0.12 * x * x + (rand() - 0.5) * 0.16;
      dots.push({ x, y, label: score > 0.08 ? 1 : 0 });
    }
  } else if (kind === 'moons') {
    for (let i = 0; i < total / 2; i++) {
      const t = (i / (total / 2)) * Math.PI;
      dots.push({
        x: Math.cos(t) * 0.55 - 0.25 + (rand() - 0.5) * 0.14,
        y: Math.sin(t) * 0.55 - 0.15 + (rand() - 0.5) * 0.14,
        label: 1,
      });
      dots.push({
        x: 0.25 - Math.cos(t) * 0.55 + (rand() - 0.5) * 0.14,
        y: 0.15 - Math.sin(t) * 0.55 + (rand() - 0.5) * 0.14,
        label: 0,
      });
    }
  } else {
    for (let i = 0; i < total / 2; i++) {
      const r = (i / (total / 2)) * 0.82 + 0.06;
      const t = (i / (total / 2)) * Math.PI * 2.5;
      dots.push({ x: Math.cos(t) * r + (rand() - 0.5) * 0.07, y: Math.sin(t) * r + (rand() - 0.5) * 0.07, label: 1 });
      dots.push({
        x: Math.cos(t + Math.PI) * r + (rand() - 0.5) * 0.07,
        y: Math.sin(t + Math.PI) * r + (rand() - 0.5) * 0.07,
        label: 0,
      });
    }
  }

  // shuffle the dots so the test set isnt just all one color lol
  for (let i = dots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [dots[i], dots[j]] = [dots[j], dots[i]];
  }
  return dots;
}

function makeBrain(sizes) {
  let weights = [];
  let biases = [];
  let epochNum = 0;
  let lossLog = [];

  function reset() {
    epochNum = 0;
    lossLog = [];
    weights = [];
    biases = [];
    for (let l = 0; l < sizes.length - 1; l++) {
      const scale = Math.sqrt(2 / (sizes[l] + sizes[l + 1]));
      weights.push(
        Array.from({ length: sizes[l + 1] }, () =>
          Array.from({ length: sizes[l] }, () => (Math.random() * 2 - 1) * scale * 1.3)
        )
      );
      biases.push(Array(sizes[l + 1]).fill(0));
    }
  }

  reset();

  function guess(x, y) {
    const acts = [[x, y]];
    const pre = [[x, y]];
    let cur = [x, y];
    for (let l = 0; l < weights.length; l++) {
      const isOut = l === weights.length - 1;
      const zArr = [];
      const aArr = [];
      for (let j = 0; j < weights[l].length; j++) {
        let z = biases[l][j];
        for (let i = 0; i < cur.length; i++) z += weights[l][j][i] * cur[i];
        zArr.push(z);
        aArr.push(isOut ? squish(z) : Math.tanh(z));
      }
      pre.push(zArr);
      acts.push(aArr);
      cur = aArr;
    }
    return { out: cur[0], acts, pre };
  }

  function scoreDots(pts) {
    if (!pts.length) return { loss: 0, acc: 1 };
    let loss = 0;
    let right = 0;
    for (const pt of pts) {
      const p = Math.max(1e-7, Math.min(1 - 1e-7, guess(pt.x, pt.y).out));
      loss += -(pt.label * Math.log(p) + (1 - pt.label) * Math.log(1 - p));
      if ((p >= 0.5 ? 1 : 0) === pt.label) right++;
    }
    return { loss: loss / pts.length, acc: right / pts.length };
  }

  function trainStep(trainDots, lr) {
    if (!trainDots.length) return;
    const gradW = weights.map((m) => m.map((r) => r.map(() => 0)));
    const gradB = biases.map((v) => v.map(() => 0));

    for (const pt of trainDots) {
      const { out, acts, pre } = guess(pt.x, pt.y);
      let errList = [out - pt.label];
      for (let l = weights.length - 1; l >= 0; l--) {
        for (let j = 0; j < weights[l].length; j++) {
          gradB[l][j] += errList[j];
          for (let i = 0; i < acts[l].length; i++) gradW[l][j][i] += errList[j] * acts[l][i];
        }
        if (l > 0) {
          const next = Array(sizes[l]).fill(0);
          for (let i = 0; i < sizes[l]; i++) {
            let err = 0;
            for (let j = 0; j < weights[l].length; j++) err += weights[l][j][i] * errList[j];
            next[i] = err * tanhSlope(pre[l][i]);
          }
          errList = next;
        }
      }
    }

    const n = trainDots.length;
    for (let l = 0; l < weights.length; l++) {
      for (let j = 0; j < weights[l].length; j++) {
        biases[l][j] -= lr * (gradB[l][j] / n);
        for (let i = 0; i < weights[l][j].length; i++) {
          weights[l][j][i] -= lr * (gradW[l][j][i] / n + 0.0004 * weights[l][j][i]);
        }
      }
    }
    epochNum++;
    lossLog.push(scoreDots(trainDots).loss);
    if (lossLog.length > 130) lossLog.shift();
  }

  return { guess, scoreDots, trainStep, reset, getEpoch: () => epochNum, getLosses: () => lossLog };
}

export function startLab() {
  const plot = $('ml-plot');
  const ctx = plot.getContext('2d');
  const lossCanvas = $('loss-graph');
  const lCtx = lossCanvas.getContext('2d');
  // tiny 42x42 canvas stretched up so my laptop fan doesnt sound like a jet engine
  const tinyCanvas = document.createElement('canvas');

  let dsName = 'cars';
  let ptList = makeDots('cars');
  let splitAmt = 0.75;
  let learnRate = 0.12;
  let brain = makeBrain([2, 4, 4, 1]);
  let isRunning = true;
  let paintType = 1;
  let hoverPt = null;
  let isOn = false;
  let loopId = null;

  const splitDots = () => {
    const cut = Math.max(1, Math.floor(ptList.length * splitAmt));
    return { train: ptList.slice(0, cut), test: ptList.slice(cut) };
  };

  document.querySelectorAll('[data-ds]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dsName = btn.dataset.ds;
      ptList = makeDots(dsName);
      brain.reset();
      document.querySelectorAll('[data-ds]').forEach((b) => b.classList.toggle('active', b === btn));
      const names = {
        cars: 'Car Sensor Safety (Brake vs. Safe)',
        moons: 'Two Moons',
        spiral: 'Two-Arm Spiral',
      };
      $('plot-name').textContent = names[dsName];
    });
  });

  document.querySelectorAll('[data-arch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const a = btn.dataset.arch;
      if (a === 'tiny') brain = makeBrain([2, 1]);
      else if (a === 'big') brain = makeBrain([2, 6, 6, 1]);
      else brain = makeBrain([2, 4, 4, 1]);
      document.querySelectorAll('[data-arch]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  $('split-slider').oninput = (e) => {
    splitAmt = parseInt(e.target.value, 10) / 100;
    $('split-val').textContent = `${e.target.value}% Train`;
  };

  $('lr-slider').oninput = (e) => {
    learnRate = parseFloat(e.target.value);
    $('lr-val').textContent = learnRate.toFixed(2);
  };

  $('paint-btn').onclick = (e) => {
    paintType = 1 - paintType;
    e.target.textContent = `Click Plot = Add Class ${paintType}`;
  };

  $('run-btn').onclick = (e) => {
    isRunning = !isRunning;
    e.target.textContent = isRunning ? 'Pause' : 'Resume';
    e.target.classList.toggle('active', isRunning);
  };

  $('step-btn').onclick = () => brain.trainStep(splitDots().train, learnRate);
  $('reset-btn').onclick = () => brain.reset();

  plot.onpointermove = (e) => {
    const r = plot.getBoundingClientRect();
    hoverPt = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 };
  };
  plot.onpointerleave = () => {
    hoverPt = null;
    $('probe-text').textContent = 'Hover plot to test a point';
  };
  plot.onpointerdown = (e) => {
    const r = plot.getBoundingClientRect();
    ptList.unshift({
      x: ((e.clientX - r.left) / r.width) * 2 - 1,
      y: 1 - ((e.clientY - r.top) / r.height) * 2,
      label: paintType,
    });
  };

  function frame() {
    if (!isOn) return;
    const { train, test } = splitDots();
    if (isRunning) brain.trainStep(train, learnRate);

    const rect = plot.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    if (plot.width !== w * dpr) {
      plot.width = w * dpr;
      plot.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const g = 42;
    tinyCanvas.width = g;
    tinyCanvas.height = g;
    const hCtx = tinyCanvas.getContext('2d');
    const img = hCtx.createImageData(g, g);
    for (let py = 0; py < g; py++) {
      const ny = 1 - (py / (g - 1)) * 2;
      for (let px = 0; px < g; px++) {
        const nx = -1 + (px / (g - 1)) * 2;
        const p = brain.guess(nx, ny).out;
        const idx = (py * g + px) * 4;
        if (p >= 0.5) {
          const a = (p - 0.5) * 2;
          img.data[idx] = 22;
          img.data[idx + 1] = Math.round(70 + a * 80);
          img.data[idx + 2] = Math.round(115 + a * 135);
          img.data[idx + 3] = 220;
        } else {
          const a = (0.5 - p) * 2;
          img.data[idx] = Math.round(115 + a * 100);
          img.data[idx + 1] = Math.round(92 + a * 78);
          img.data[idx + 2] = Math.round(45 + a * 40);
          img.data[idx + 3] = 220;
        }
      }
    }
    hCtx.putImageData(img, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(tinyCanvas, 0, 0, w, h);

    const drawDot = (pt, isTest) => {
      const sx = ((pt.x + 1) * 0.5) * w;
      const sy = ((1 - pt.y) * 0.5) * h;
      if (isTest) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = pt.label ? '#2997ff' : '#d4b475';
        ctx.fillRect(-4.5, -4.5, 9, 9);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-4.5, -4.5, 9, 9);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = pt.label ? '#2997ff' : '#d4b475';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.55)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    };
    train.forEach((p) => drawDot(p, false));
    test.forEach((p) => drawDot(p, true));

    const lw = lossCanvas.clientWidth || 260;
    if (lossCanvas.width !== lw) lossCanvas.width = lw;
    lCtx.clearRect(0, 0, lw, 64);
    const hist = brain.getLosses();
    if (hist.length > 1) {
      const maxL = Math.max(0.8, ...hist);
      lCtx.strokeStyle = '#d4b475';
      lCtx.lineWidth = 2;
      lCtx.beginPath();
      hist.forEach((v, i) => {
        const x = (i / (hist.length - 1)) * (lw - 10) + 5;
        const y = 58 - (v / maxL) * 50;
        i ? lCtx.lineTo(x, y) : lCtx.moveTo(x, y);
      });
      lCtx.stroke();
    }

    const tr = brain.scoreDots(train);
    const te = brain.scoreDots(test);
    $('m-epoch').textContent = brain.getEpoch();
    $('m-train').textContent = `${Math.round(tr.acc * 100)}%`;
    $('m-test').textContent = `${Math.round(te.acc * 100)}%`;
    $('m-loss').textContent = tr.loss.toFixed(3);

    if (hoverPt) {
      const p = brain.guess(hoverPt.x, hoverPt.y).out;
      const pct = (p >= 0.5 ? p : 1 - p) * 100;
      $('probe-text').textContent = `${pct.toFixed(1)}% sure → ${
        p >= 0.5 ? 'Class 1 (Brake)' : 'Class 0 (Safe)'
      }`;
    }

    loopId = requestAnimationFrame(frame);
  }

  return {
    setActive(on) {
      isOn = on;
      if (on && !loopId) frame();
      if (!on && loopId) {
        cancelAnimationFrame(loopId);
        loopId = null;
      }
    },
  };
}
