/**
 * Interactive ML Training & Testing Lab
 * -------------------------------------
 * Inspired by Stanford PAI (Probability for Artificial Intelligence).
 * Lets learners split Train/Test data, train a real neural network via
 * backpropagation, and probe calibrated class probabilities on held-out data.
 */

const tanhAct = {
  fn: (x) => Math.tanh(x),
  deriv: (x) => {
    const t = Math.tanh(x);
    return 1 - t * t;
  },
};

function sigmoid(x) {
  return 1 / (1 + Math.exp(-Math.max(-15, Math.min(15, x))));
}

function createRng(seed = 2026) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildDataset(kind, count = 140) {
  const rng = createRng(9001);
  const pts = [];

  if (kind === 'cars') {
    // x = speed (-1..1), y = obstacle distance (-1..1); class 1 = Brake, class 0 = Safe
    for (let i = 0; i < count; i++) {
      const speed = rng() * 1.8 - 0.9;
      const dist = rng() * 1.8 - 0.9;
      const risk = speed * 0.85 - dist * 0.95 + 0.12 * speed * speed;
      const noise = (rng() - 0.5) * 0.18;
      pts.push({
        x: speed,
        y: dist,
        label: risk + noise > 0.08 ? 1 : 0,
      });
    }
  } else if (kind === 'moons') {
    const half = Math.floor(count / 2);
    for (let i = 0; i < half; i++) {
      const t = (i / half) * Math.PI;
      pts.push({
        x: Math.cos(t) * 0.56 - 0.25 + (rng() - 0.5) * 0.14,
        y: Math.sin(t) * 0.56 - 0.15 + (rng() - 0.5) * 0.14,
        label: 1,
      });
      pts.push({
        x: 0.25 - Math.cos(t) * 0.56 + (rng() - 0.5) * 0.14,
        y: 0.15 - Math.sin(t) * 0.56 + (rng() - 0.5) * 0.14,
        label: 0,
      });
    }
  } else {
    const half = Math.floor(count / 2);
    for (let i = 0; i < half; i++) {
      const r = (i / half) * 0.84 + 0.06;
      const t = (i / half) * Math.PI * 2.5;
      pts.push({
        x: Math.cos(t) * r + (rng() - 0.5) * 0.07,
        y: Math.sin(t) * r + (rng() - 0.5) * 0.07,
        label: 1,
      });
      pts.push({
        x: Math.cos(t + Math.PI) * r + (rng() - 0.5) * 0.07,
        y: Math.sin(t + Math.PI) * r + (rng() - 0.5) * 0.07,
        label: 0,
      });
    }
  }

  // Deterministic shuffle for clean Train/Test splitting
  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }
  return pts;
}

class SimpleMLP {
  constructor(sizes) {
    this.sizes = sizes;
    this.reset();
  }

  reset() {
    this.epoch = 0;
    this.lossHistory = [];
    this.weights = [];
    this.biases = [];
    for (let l = 0; l < this.sizes.length - 1; l++) {
      const inN = this.sizes[l];
      const outN = this.sizes[l + 1];
      const scale = Math.sqrt(2 / (inN + outN));
      const w = [];
      const b = [];
      for (let j = 0; j < outN; j++) {
        const row = [];
        for (let i = 0; i < inN; i++) {
          row.push((Math.random() * 2 - 1) * scale * 1.3);
        }
        w.push(row);
        b.push(0);
      }
      this.weights.push(w);
      this.biases.push(b);
    }
  }

  forward(x, y) {
    const acts = [[x, y]];
    const pre = [[x, y]];
    let cur = [x, y];
    for (let l = 0; l < this.weights.length; l++) {
      const isOut = l === this.weights.length - 1;
      const zVec = [];
      const aVec = [];
      for (let j = 0; j < this.weights[l].length; j++) {
        let z = this.biases[l][j];
        for (let i = 0; i < cur.length; i++) {
          z += this.weights[l][j][i] * cur[i];
        }
        zVec.push(z);
        aVec.push(isOut ? sigmoid(z) : tanhAct.fn(z));
      }
      pre.push(zVec);
      acts.push(aVec);
      cur = aVec;
    }
    return { output: cur[0], acts, pre };
  }

  evaluate(points) {
    if (!points.length) return { loss: 0, acc: 1 };
    let loss = 0;
    let ok = 0;
    for (const pt of points) {
      const p = Math.max(1e-7, Math.min(1 - 1e-7, this.forward(pt.x, pt.y).output));
      loss += -(pt.label * Math.log(p) + (1 - pt.label) * Math.log(1 - p));
      if ((p >= 0.5 ? 1 : 0) === pt.label) ok++;
    }
    return { loss: loss / points.length, acc: ok / points.length };
  }

  trainEpoch(trainPts, lr = 0.12) {
    if (!trainPts.length) return;
    const L = this.weights.length;
    const gW = this.weights.map((m) => m.map((r) => r.map(() => 0)));
    const gB = this.biases.map((v) => v.map(() => 0));

    for (const pt of trainPts) {
      const { output, acts, pre } = this.forward(pt.x, pt.y);
      let deltas = [output - pt.label];
      for (let l = L - 1; l >= 0; l--) {
        for (let j = 0; j < this.weights[l].length; j++) {
          gB[l][j] += deltas[j];
          for (let i = 0; i < acts[l].length; i++) {
            gW[l][j][i] += deltas[j] * acts[l][i];
          }
        }
        if (l > 0) {
          const next = new Array(this.sizes[l]).fill(0);
          for (let i = 0; i < this.sizes[l]; i++) {
            let err = 0;
            for (let j = 0; j < this.weights[l].length; j++) {
              err += this.weights[l][j][i] * deltas[j];
            }
            next[i] = err * tanhAct.deriv(pre[l][i]);
          }
          deltas = next;
        }
      }
    }

    const n = trainPts.length;
    for (let l = 0; l < L; l++) {
      for (let j = 0; j < this.weights[l].length; j++) {
        this.biases[l][j] -= lr * (gB[l][j] / n);
        for (let i = 0; i < this.weights[l][j].length; i++) {
          this.weights[l][j][i] -= lr * (gW[l][j][i] / n + 0.0004 * this.weights[l][j][i]);
        }
      }
    }
    this.epoch++;
    const { loss } = this.evaluate(trainPts);
    this.lossHistory.push(loss);
    if (this.lossHistory.length > 140) this.lossHistory.shift();
  }
}

export class MLLabController {
  constructor() {
    this.canvas = document.getElementById('ml-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.lossCanvas = document.getElementById('ml-loss-chart');
    this.lossCtx = this.lossCanvas.getContext('2d');
    this.heatmap = document.createElement('canvas');

    this.datasetKind = 'cars';
    this.points = buildDataset('cars', 140);
    this.trainRatio = 0.75;
    this.lr = 0.12;
    this.arch = 'mlp';
    this.net = new SimpleMLP([2, 4, 4, 1]);
    this.running = true;
    this.paintLabel = 1;
    this.probe = null;
    this.active = false;
    this.rafId = null;

    this._bindEvents();
  }

  getSplit() {
    const cut = Math.max(1, Math.floor(this.points.length * this.trainRatio));
    return {
      train: this.points.slice(0, cut),
      test: this.points.slice(cut),
    };
  }

  _setArch(kind) {
    this.arch = kind;
    const sizes =
      kind === 'linear' ? [2, 1] : kind === 'deep' ? [2, 6, 6, 1] : [2, 4, 4, 1];
    this.net = new SimpleMLP(sizes);
  }

  _bindEvents() {
    document.querySelectorAll('[data-ml-ds]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.datasetKind = btn.dataset.mlDs;
        this.points = buildDataset(this.datasetKind, 140);
        this.net.reset();
        document.querySelectorAll('[data-ml-ds]').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        const titles = {
          cars: 'Car Sensor Safety (Brake vs. Safe)',
          moons: 'Two Moons Classification',
          spiral: 'Two-Arm Spiral Classification',
        };
        document.getElementById('ml-plot-title').textContent = titles[this.datasetKind];
      });
    });

    document.querySelectorAll('[data-ml-arch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._setArch(btn.dataset.mlArch);
        document.querySelectorAll('[data-ml-arch]').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
      });
    });

    document.getElementById('ml-split').addEventListener('input', (e) => {
      this.trainRatio = parseInt(e.target.value, 10) / 100;
      document.getElementById('ml-split-out').textContent = `${e.target.value}% Train`;
    });

    document.getElementById('ml-lr').addEventListener('input', (e) => {
      this.lr = parseFloat(e.target.value);
      document.getElementById('ml-lr-out').textContent = this.lr.toFixed(2);
    });

    document.getElementById('ml-paint-toggle').addEventListener('click', (e) => {
      this.paintLabel = 1 - this.paintLabel;
      e.target.textContent = `Add Point: Class ${this.paintLabel}`;
    });

    document.getElementById('ml-train-btn').addEventListener('click', (e) => {
      this.running = !this.running;
      e.target.textContent = this.running ? 'Pause Training' : 'Resume Training';
      e.target.classList.toggle('active', this.running);
    });

    document.getElementById('ml-step-btn').addEventListener('click', () => {
      this.net.trainEpoch(this.getSplit().train, this.lr);
    });

    document.getElementById('ml-reset-btn').addEventListener('click', () => {
      this.net.reset();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const r = this.canvas.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = 1 - ((e.clientY - r.top) / r.height) * 2;
      this.probe = { x: nx, y: ny };
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.probe = null;
      document.getElementById('ml-probe-readout').textContent = 'Hover canvas to test a prediction';
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      const r = this.canvas.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = 1 - ((e.clientY - r.top) / r.height) * 2;
      this.points.unshift({ x: nx, y: ny, label: this.paintLabel });
    });
  }

  setActive(isActive) {
    this.active = isActive;
    if (isActive && !this.rafId) {
      this._loop();
    } else if (!isActive && this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _loop() {
    if (!this.active) return;

    const { train, test } = this.getSplit();
    if (this.running) {
      this.net.trainEpoch(train, this.lr);
    }

    this._renderPlot(train, test);
    this._renderLossChart();

    const trEval = this.net.evaluate(train);
    const teEval = this.net.evaluate(test);
    document.getElementById('ml-epoch').textContent = String(this.net.epoch);
    document.getElementById('ml-train-acc').textContent = `${Math.round(trEval.acc * 100)}%`;
    document.getElementById('ml-test-acc').textContent = `${Math.round(teEval.acc * 100)}%`;
    document.getElementById('ml-loss').textContent = trEval.loss.toFixed(3);

    if (this.probe) {
      const p = this.net.forward(this.probe.x, this.probe.y).output;
      const pct = (p >= 0.5 ? p : 1 - p) * 100;
      const label = p >= 0.5 ? 'Class 1 (Brake)' : 'Class 0 (Safe)';
      document.getElementById('ml-probe-readout').textContent = `${pct.toFixed(1)}% confident → ${label}`;
    }

    this.rafId = requestAnimationFrame(() => this._loop());
  }

  _renderPlot(train, test) {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    if (this.canvas.width !== Math.floor(w * dpr)) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const g = 44;
    if (this.heatmap.width !== g) {
      this.heatmap.width = g;
      this.heatmap.height = g;
    }
    const hctx = this.heatmap.getContext('2d');
    const img = hctx.createImageData(g, g);
    for (let py = 0; py < g; py++) {
      const ny = 1 - (py / (g - 1)) * 2;
      for (let px = 0; px < g; px++) {
        const nx = -1 + (px / (g - 1)) * 2;
        const p = this.net.forward(nx, ny).output;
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
    hctx.putImageData(img, 0, 0);

    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.heatmap, 0, 0, w, h);

    // Subtle axes
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    const drawPt = (pt, isTest) => {
      const sx = ((pt.x + 1) * 0.5) * w;
      const sy = ((1 - pt.y) * 0.5) * h;
      if (isTest) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = pt.label === 1 ? '#2997ff' : '#d4b475';
        ctx.fillRect(-4.5, -4.5, 9, 9);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-4.5, -4.5, 9, 9);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = pt.label === 1 ? '#2997ff' : '#d4b475';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    };

    train.forEach((p) => drawPt(p, false));
    test.forEach((p) => drawPt(p, true));
  }

  _renderLossChart() {
    const w = this.lossCanvas.clientWidth || 280;
    const h = 68;
    if (this.lossCanvas.width !== w) {
      this.lossCanvas.width = w;
      this.lossCanvas.height = h;
    }
    const ctx = this.lossCtx;
    ctx.clearRect(0, 0, w, h);

    const hist = this.net.lossHistory;
    if (hist.length < 2) return;
    const maxL = Math.max(0.8, ...hist);
    ctx.strokeStyle = '#d4b475';
    ctx.lineWidth = 2;
    ctx.beginPath();
    hist.forEach((val, idx) => {
      const x = (idx / (hist.length - 1)) * (w - 12) + 6;
      const y = h - 8 - (val / maxL) * (h - 16);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
}
