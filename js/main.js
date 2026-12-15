import { FlowEngine, TOTAL_FRAMES, CHAPTER_COUNT } from './flow-engine.js';
import { Scene3D } from './renderer-3d.js';
import { MLLabController } from './ml-lab.js';

// ============================================================================
// Interactive Era State
// ============================================================================
const state = {
  activeEra: -1,
  orbitX: 0.34,
  orbitY: -0.45,
  dragging: false,
  lastPointer: { x: 0, y: 0 },

  // Era 1: Turing Tape & Analytical Engine
  era1: {
    tape: [1, 0, 1, 1, 0, 1, 0],
    headIndex: 3,
    ruleFlip: true,
  },

  // Era 2: Ferranti Mark 1 Checkers Search
  era2: {
    evalStep: 0,
    activeBranch: 1,
    tubePulse: 0,
  },

  // Era 3: 1958 Mark I Perceptron
  era3: {
    retina: [
      1, 1, 0, 0,
      1, 1, 0, 0,
      0, 0, 0, 0,
      0, 0, 0, 0,
    ],
    weights: [0.65, -0.35, 0.5],
  },

  // Era 4: Interactive 3D Dive-In Neural Network
  era4: {
    inputs: [0.8, -0.4],
    sizes: [2, 3, 3, 1],
    weights: [
      // Layer 0 -> 1 (3 nodes, 2 inputs each)
      [
        [0.8, -0.5],
        [-0.6, 0.9],
        [0.4, 0.7],
      ],
      // Layer 1 -> 2 (3 nodes, 3 inputs each)
      [
        [0.7, -0.4, 0.5],
        [-0.5, 0.8, 0.3],
        [0.6, 0.4, -0.7],
      ],
      // Layer 2 -> 3 (1 output node, 3 inputs)
      [[0.9, -0.6, 0.7]],
    ],
    biases: [
      [0.1, -0.1, 0.05],
      [0.05, 0.1, -0.05],
      [0.1],
    ],
    selected: { l: 1, i: 0 },
    manualSelect: false,
    gradientWave: -1,
    screenNodes: [],
  },

  // Era 5: Transformer Attention
  era5: {
    tokens: ['The', 'first', 'computer', 'learned'],
    selectedToken: 2,
    attentionMatrix: [
      [0.4, 0.25, 0.25, 0.1],
      [0.2, 0.45, 0.25, 0.1],
      [0.15, 0.35, 0.3, 0.2],
      [0.1, 0.2, 0.48, 0.22],
    ],
  },
};

// ============================================================================
// DOM Elements
// ============================================================================
const canvas = document.getElementById('flow-canvas');
const flowStage = document.getElementById('flow-stage');
const playPanel = document.getElementById('play-panel');
const themeToggle = document.getElementById('theme-toggle');
const flowHud = document.getElementById('flow-hud');
const flowHudToggle = document.getElementById('flow-hud-toggle');
const flowFrameNum = document.getElementById('flow-frame-num');
const flowChapterNum = document.getElementById('flow-chapter-num');
const flowCacheStat = document.getElementById('flow-cache-stat');
const flowFrameType = document.getElementById('flow-frame-type');
const flowScrubber = document.getElementById('flow-scrubber');
const scrollHairlineFill = document.getElementById('scroll-hairline-fill');
const navLinks = Array.from(document.querySelectorAll('.era-nav a'));
const aboutBtn = document.getElementById('about-btn');
const aboutDialog = document.getElementById('about-dialog');
const closeAbout = document.getElementById('close-about');
const tabHistory = document.getElementById('tab-history');
const tabMl = document.getElementById('tab-ml');
const viewHistory = document.getElementById('view-history');
const viewMl = document.getElementById('view-ml');
const eraNav = document.getElementById('era-nav');

// ============================================================================
// 3D Era Renderers
// ============================================================================
function renderEra1(scene, progress, time) {
  const explode = Math.sin(progress * Math.PI) * 0.42;
  const spin = progress * Math.PI * 2 + time * 0.3;

  const iron = [38, 40, 46];
  const steel = [165, 170, 182];
  const brass = [212, 180, 117];
  const darkBrass = [168, 138, 82];

  // Cast-iron Analytical Engine baseplate & top crown frame
  scene.pushBox(0, 0.72 + explode * 0.2, -0.35, 2.1, 0.14, 1.15, iron, 1, 0, 'rgba(255,255,255,0.14)');
  scene.pushBox(0, -0.88 - explode * 0.25, -0.35, 2.0, 0.1, 1.05, iron, 1, 0, 'rgba(255,255,255,0.14)');

  // 4 steel support pillars
  [
    [-0.88, -0.75],
    [0.88, -0.75],
    [-0.88, 0.05],
    [0.88, 0.05],
  ].forEach(([px, pz]) => {
    scene.pushCylinder(px, -0.08, pz, 0.045, 1.55, 8, steel, 'y');
  });

  // 3 vertical columns of stacked brass figure-wheels
  [-0.52, 0, 0.52].forEach((cx, colIdx) => {
    scene.pushCylinder(cx, -0.08, -0.35, 0.05, 1.55, 10, steel, 'y');
    for (let tier = 0; tier < 4; tier++) {
      const ty = -0.58 + tier * 0.36;
      const dir = (colIdx + tier) % 2 === 0 ? 1 : -1;
      scene.pushCylinder(
        cx,
        ty,
        -0.35,
        0.22,
        0.14,
        14,
        tier % 2 === 0 ? brass : darkBrass,
        'y',
        spin * dir + tier * 0.4,
        0.05
      );
    }
  });

  // Side hand crank & meshing gear
  scene.pushGear(1.08, -0.1, -0.35, 0.32, 0.1, 10, spin, brass);

  // Turing Tape carriage in front
  const tapeZ = 0.65 + explode * 0.45;
  scene.pushBox(0, 0.45, tapeZ, 2.35, 0.26, 0.08, [26, 28, 34], 0.96, 0, 'rgba(255,255,255,0.2)');
  state.era1.tape.forEach((bit, idx) => {
    const x = (idx - 3) * 0.31;
    const isHead = idx === state.era1.headIndex;
    const rgb = bit === 1 ? brass : [70, 75, 88];
    scene.pushBox(x, 0.45, tapeZ + 0.05, 0.22, 0.18, 0.05, rgb, 1, isHead ? 0.32 : 0);
  });

  const headX = (state.era1.headIndex - 3) * 0.31;
  scene.pushBox(headX, 0.14, tapeZ + 0.07, 0.22, 0.26, 0.16, steel, 1, 0.05);
  scene.pushGlowDot({ x: headX, y: 0.24, z: tapeZ + 0.18 }, 5, '#2997ff');
}

function renderEra2(scene, progress, time) {
  const open = progress * 0.65;
  const cabinet = [44, 48, 56];
  const steel = [150, 156, 168];
  const panel = [24, 26, 32];

  // Left & Right Mainframe Bays (ENIAC / Ferranti Mark 1 style)
  scene.pushBox(-1.18 - open * 0.35, 0.15, -0.15, 0.72, 1.75, 0.72, cabinet, 1, 0, 'rgba(255,255,255,0.14)');
  scene.pushBox(1.18 + open * 0.35, 0.15, -0.15, 0.72, 1.75, 0.72, cabinet, 1, 0, 'rgba(255,255,255,0.14)');

  // Center Vacuum-Tube Rack
  scene.pushBox(0, 0.15, -0.45 - open * 0.25, 1.5, 1.75, 0.65, panel, 1, 0, 'rgba(255,255,255,0.16)');

  // Dial gauges & switch banks on side bays
  [-1.18 - open * 0.35, 1.18 + open * 0.35].forEach((bx) => {
    scene.pushCylinder(bx, -0.35, 0.24, 0.14, 0.06, 12, steel, 'z');
    scene.pushBox(bx, 0.25, 0.23, 0.48, 0.6, 0.04, [28, 30, 38], 1, 0.04);
  });

  // 8 Glass Vacuum Tubes on ceramic sockets
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const tx = -0.48 + col * 0.32;
      const ty = -0.2 + row * 0.6;
      const tz = -0.05 + open * 0.15;
      const active = (row * 4 + col) % 3 === state.era2.activeBranch;
      // Socket base
      scene.pushCylinder(tx, ty + 0.18, tz, 0.09, 0.08, 10, [110, 114, 124], 'y');
      // Glass tube
      scene.pushCylinder(tx, ty, tz, 0.08, 0.28, 10, [195, 205, 220], 'y', 0, active ? 0.4 : 0.06);
      if (active) {
        scene.pushGlowDot({ x: tx, y: ty, z: tz }, 5.5, '#f59e0b');
      }
    }
  }

  // Rising 3D Checkers Minimax Search Tree above the mainframe
  const root = { x: 0, y: -1.15, z: 0.15 };
  scene.pushGlowDot(root, 6, '#f5f5f7');
  for (let b = 0; b < 3; b++) {
    const child = { x: (b - 1) * 0.72, y: -0.78, z: 0.25 };
    const isChosen = b === state.era2.activeBranch;
    scene.pushLine(root, child, isChosen ? '#2997ff' : 'rgba(255,255,255,0.24)', isChosen ? 2.6 : 1.2);
    scene.pushGlowDot(child, isChosen ? 6.5 : 4, isChosen ? '#2997ff' : '#86868b');
  }
}

function renderEra3(scene, progress) {
  const explode = 0.15 + progress * 0.85;
  const cabinet = [52, 56, 64];
  const steel = [165, 170, 182];
  const brass = [212, 180, 117];

  // Left Unit: 1958 Photocell Camera Eye on a pedestal
  const camX = -0.88 - explode * 0.25;
  scene.pushCylinder(camX, 0.65, 0.25, 0.08, 0.75, 10, steel, 'y'); // pedestal post
  scene.pushBox(camX, 0.98, 0.25, 0.65, 0.08, 0.65, cabinet, 1); // base
  scene.pushBox(camX, 0.05, 0.25, 0.88, 0.88, 0.55, cabinet, 1, 0, 'rgba(255,255,255,0.16)');

  // 4x4 Photocell Retina Grid on front of camera
  let activeSum = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      const on = state.era3.retina[idx] === 1;
      if (on) activeSum += r < 2 ? state.era3.weights[0] : state.era3.weights[1];
      const px = camX - 0.27 + c * 0.18;
      const py = -0.22 + r * 0.18;
      scene.pushBox(px, py, 0.55, 0.13, 0.13, 0.04, on ? [41, 151, 255] : [30, 34, 42], 1, on ? 0.38 : 0);
    }
  }

  // Right Unit: Tall Mark I Perceptron Potentiometer Rack
  const rackX = 0.88 + explode * 0.25;
  scene.pushBox(rackX, 0.12, -0.2, 1.05, 1.85, 0.78, cabinet, 1, 0, 'rgba(255,255,255,0.16)');
  scene.pushBox(rackX, -0.35, 0.21, 0.82, 0.55, 0.04, [26, 28, 34], 1); // meter bay

  // 3 Motorized Brass Potentiometer Drums
  state.era3.weights.forEach((w, i) => {
    const dy = 0.12 + i * 0.34;
    scene.pushCylinder(rackX, dy, 0.24, 0.14, 0.14, 14, brass, 'z', w * 2.2, 0.08);
    // Curved patch-cord cables from camera to potentiometer rack
    scene.pushCable(
      { x: camX + 0.44, y: -0.1 + i * 0.15, z: 0.25 },
      { x: 0, y: 0.65 + i * 0.12, z: 0.35 },
      { x: rackX - 0.52, y: dy, z: 0.1 },
      'rgba(212, 180, 117, 0.65)',
      1.6
    );
  });

  // Classifier Lamp Dome on top of rack
  const fires = activeSum + state.era3.weights[2] > 0.5;
  scene.pushCylinder(rackX, -0.88, -0.2, 0.14, 0.14, 12, steel, 'y');
  scene.pushGlowDot({ x: rackX, y: -0.98, z: -0.2 }, fires ? 9 : 5, fires ? '#34d399' : '#52525b');
}

const NODE_WALKTHROUGH = [
  {
    tag: 'Node 1 / 4 · Input Layer (x₁, x₂)',
    desc: 'Receives raw numbers—like pixel brightness or sensor readings—and passes them forward to every connected neuron in the next layer.',
  },
  {
    tag: 'Node 2 / 4 · Hidden Neuron (z = Σ w·x + b)',
    desc: 'Multiplies each incoming signal by a learned weight w, adds a bias b, and fires a non-linear activation if the pattern matches.',
  },
  {
    tag: 'Node 3 / 4 · Deep Feature Node (a = tanh(z))',
    desc: 'Combines simpler signals from earlier nodes into higher-level concepts—and passes error gradients backward during training.',
  },
  {
    tag: 'Node 4 / 4 · Output Decision Node P(y = 1)',
    desc: 'Squashes the final weighted sum into a probability (0–100%), compares it to the true answer, and sends error backward if wrong.',
  },
];

function computeEra4Network() {
  const { inputs, sizes, weights, biases } = state.era4;
  const acts = [[...inputs]];
  const zVals = [[...inputs]];

  let cur = [...inputs];
  for (let l = 0; l < weights.length; l++) {
    const isOut = l === weights.length - 1;
    const nextA = [];
    const nextZ = [];
    for (let j = 0; j < sizes[l + 1]; j++) {
      let z = biases[l][j];
      for (let i = 0; i < cur.length; i++) {
        z += weights[l][j][i] * cur[i];
      }
      nextZ.push(z);
      nextA.push(isOut ? 1 / (1 + Math.exp(-z)) : Math.tanh(z));
    }
    zVals.push(nextZ);
    acts.push(nextA);
    cur = nextA;
  }
  return { acts, zVals };
}

function renderEra4(scene, progress, time) {
  const sizes = state.era4.sizes; // [2, 3, 3, 1]
  const count = sizes.length;
  const layerSpacing = 2.05;
  const flyDepth = progress * (count - 1) * layerSpacing;
  const scrollLayer = Math.min(count - 1, Math.floor(progress * count));

  if (!state.era4.manualSelect) {
    state.era4.selected = { l: scrollLayer, i: 0 };
  }
  const sel = state.era4.selected;
  const { acts, zVals } = computeEra4Network();

  // Update live node-by-node explanation box
  const walkTag = document.getElementById('node-walk-tag');
  const walkDesc = document.getElementById('node-walk-desc');
  const info = NODE_WALKTHROUGH[Math.min(NODE_WALKTHROUGH.length - 1, sel.l)];
  if (walkTag && walkTag.textContent !== info.tag) {
    walkTag.textContent = info.tag;
    walkDesc.textContent = info.desc;
  }

  if (state.era4.gradientWave >= 0) {
    state.era4.gradientWave -= 0.035;
    if (state.era4.gradientWave < 0) state.era4.gradientWave = -1;
  }

  const nodeCoords = [];
  state.era4.screenNodes = [];

  for (let l = 0; l < count; l++) {
    const z = 1.2 - l * layerSpacing + flyDepth;
    const isSelLayer = l === sel.l;
    const isWave = state.era4.gradientWave >= 0 && Math.abs(state.era4.gradientWave - l) < 0.7;

    if (z < 3.8) {
      scene.pushBox(
        0,
        0,
        z,
        1.85,
        1.45,
        0.025,
        isWave ? [212, 180, 117] : isSelLayer ? [41, 151, 255] : [45, 52, 68],
        isSelLayer ? 0.2 : 0.12,
        isWave || isSelLayer ? 0.18 : 0.04,
        isSelLayer ? 'rgba(41,151,255,0.45)' : 'rgba(255,255,255,0.12)'
      );
    }

    const layerNodes = [];
    const nCount = sizes[l];
    for (let i = 0; i < nCount; i++) {
      const y = (i - (nCount - 1) / 2) * 0.62;
      const x = ((i % 2) - 0.5) * 0.25;
      const pt = { x, y, z };
      layerNodes.push(pt);

      const val = acts[l][i];
      const isSelected = sel.l === l && sel.i === i;
      const dotColor = isWave
        ? '#d4b475'
        : isSelected
        ? '#f59e0b'
        : val >= 0
        ? '#2997ff'
        : '#d4b475';

      scene.pushGlowDot(pt, isSelected ? 10.5 : isWave ? 8 : 5.5, dotColor);

      // Save projected screen coords for click-to-dive hit-testing
      const tv = scene.transform(pt);
      if (tv.z >= 0.28) {
        const pv = scene.project(tv);
        state.era4.screenNodes.push({ l, i, sx: pv.sx, sy: pv.sy });
      }
    }
    nodeCoords.push(layerNodes);
  }

  // Draw synaptic connections weighted by actual weights[l][j][i]
  for (let l = 0; l < count - 1; l++) {
    for (let i = 0; i < nodeCoords[l].length; i++) {
      for (let j = 0; j < nodeCoords[l + 1].length; j++) {
        const a = nodeCoords[l][i];
        const b = nodeCoords[l + 1][j];
        const w = state.era4.weights[l][j][i];
        const isIncomingToSel = sel.l === l + 1 && sel.i === j;
        const isOutgoingFromSel = sel.l === l && sel.i === i;
        const activeConn = isIncomingToSel || isOutgoingFromSel;

        const color = activeConn
          ? w >= 0
            ? 'rgba(41, 151, 255, 0.85)'
            : 'rgba(212, 180, 117, 0.85)'
          : 'rgba(255, 255, 255, 0.14)';

        scene.pushLine(a, b, color, activeConn ? Math.max(1.4, Math.abs(w) * 3.2) : 0.9);

        if (activeConn) {
          const t = (time * 0.95 + (i + j) * 0.23) % 1;
          scene.pushGlowDot(
            {
              x: a.x + (b.x - a.x) * t,
              y: a.y + (b.y - a.y) * t,
              z: a.z + (b.z - a.z) * t,
            },
            3.6,
            '#ffffff'
          );
        }
      }
    }
  }

  // Keep live node readout updated if Era 4 panel is visible
  const eqEl = document.getElementById('n4-eq');
  const outEl = document.getElementById('n4-out');
  if (eqEl && outEl) {
    const aVal = acts[sel.l][sel.i];
    const zVal = zVals[sel.l][sel.i];
    if (sel.l === 0) {
      eqEl.textContent = `Raw Input x${sel.i + 1} = ${aVal.toFixed(2)}`;
      outEl.textContent = `Out: ${aVal.toFixed(2)}`;
    } else {
      const fnName = sel.l === count - 1 ? 'sigmoid' : 'tanh';
      eqEl.textContent = `z = ${zVal.toFixed(2)} → ${fnName}(z) = ${aVal.toFixed(2)}`;
      outEl.textContent =
        sel.l === count - 1 ? `P(y=1): ${(aVal * 100).toFixed(0)}%` : `a = ${aVal.toFixed(2)}`;
    }
  }
}

function renderEra5(scene, progress, time) {
  const tokens = state.era5.tokens;
  const sel = state.era5.selectedToken;
  const weights = state.era5.attentionMatrix[sel];

  // Custom 3D AI Accelerator Blade / Heatsink Module
  scene.pushBox(0, 0.58, 0, 2.45, 0.16, 1.45, [32, 34, 42], 1, 0, 'rgba(255,255,255,0.16)');
  // Anodized aluminum heatsink fins
  for (let f = -4; f <= 4; f++) {
    scene.pushBox(f * 0.24, 0.42, -0.32, 0.06, 0.2, 0.65, [120, 126, 138], 1, 0.04);
  }
  // Central Silicon Compute Die
  scene.pushBox(0, 0.47, 0.28, 0.85, 0.06, 0.65, [41, 151, 255], 1, 0.22, 'rgba(255,255,255,0.3)');

  const positions = tokens.map((_, i) => ({
    x: (i - 1.5) * 0.66,
    y: -0.35 + Math.sin(time * 1.4 + i) * 0.05,
    z: 0.2 + (i % 2 === 0 ? -0.18 : 0.18) * (0.5 + progress * 0.6),
  }));

  positions.forEach((pos, i) => {
    const w = weights[i];
    const isSel = i === sel;
    scene.pushBox(
      pos.x,
      pos.y,
      pos.z,
      0.4,
      0.22,
      0.22,
      isSel ? [41, 151, 255] : [68, 72, 84],
      1,
      isSel ? 0.35 : 0.05,
      'rgba(255,255,255,0.25)'
    );

    if (!isSel) {
      const p0 = positions[sel];
      const mid = {
        x: (p0.x + pos.x) * 0.5,
        y: Math.min(p0.y, pos.y) - 0.5 - w * 0.55,
        z: (p0.z + pos.z) * 0.5,
      };
      scene.pushCable(p0, mid, pos, `rgba(212, 180, 117, ${0.4 + w * 1.2})`, 1 + w * 4);
    }
  });
}

// ============================================================================
// Dynamic Micro-Lab Panel Builder
// ============================================================================
function renderPlayPanel(eraIndex) {
  if (state.activeEra === eraIndex) return;
  state.activeEra = eraIndex;

  navLinks.forEach((el, idx) => el.classList.toggle('active', idx === eraIndex));

  if (eraIndex === 0) {
    playPanel.innerHTML = `
      <div class="lab-head">
        <h3 class="lab-title">1843 · Turing Tape Lab</h3>
        <span class="lab-readout">Bit: ${state.era1.tape[state.era1.headIndex]}</span>
      </div>
      <div class="lab-row">
        <button id="t-left" class="lab-btn" type="button">‹ Step Left</button>
        <button id="t-flip" class="lab-btn" type="button">Flip Bit (0↔1)</button>
        <button id="t-right" class="lab-btn" type="button">Step Right ›</button>
      </div>
      <p class="lab-note">Tape: [${state.era1.tape.join(' ')}]</p>
    `;
    document.getElementById('t-left').addEventListener('click', () => {
      state.era1.headIndex = Math.max(0, state.era1.headIndex - 1);
      state.activeEra = -1;
      renderPlayPanel(0);
    });
    document.getElementById('t-right').addEventListener('click', () => {
      state.era1.headIndex = Math.min(state.era1.tape.length - 1, state.era1.headIndex + 1);
      state.activeEra = -1;
      renderPlayPanel(0);
    });
    document.getElementById('t-flip').addEventListener('click', () => {
      const i = state.era1.headIndex;
      state.era1.tape[i] = 1 - state.era1.tape[i];
      state.activeEra = -1;
      renderPlayPanel(0);
    });
  } else if (eraIndex === 1) {
    playPanel.innerHTML = `
      <div class="lab-head">
        <h3 class="lab-title">1951 · Ferranti Search</h3>
        <span class="lab-readout">Branch ${state.era2.activeBranch + 1} / 3</span>
      </div>
      <div class="lab-row">
        <button id="f-eval" class="lab-btn active" type="button">Evaluate Next Move</button>
      </div>
      <p class="lab-note">Searches future board states through vacuum-tube logic gates.</p>
    `;
    document.getElementById('f-eval').addEventListener('click', () => {
      state.era2.activeBranch = (state.era2.activeBranch + 1) % 3;
      state.activeEra = -1;
      renderPlayPanel(1);
    });
  } else if (eraIndex === 2) {
    const score = state.era3.retina.slice(0, 8).reduce((a, b) => a + b, 0) * state.era3.weights[0] * 0.25 +
      state.era3.retina.slice(8).reduce((a, b) => a + b, 0) * state.era3.weights[1] * 0.25 +
      state.era3.weights[2];
    const fires = score > 0.5;
    playPanel.innerHTML = `
      <div class="lab-head">
        <h3 class="lab-title">1958 · Perceptron Dials</h3>
        <span class="lab-readout">${fires ? 'LAMP: ON' : 'LAMP: OFF'}</span>
      </div>
      <div class="lab-slider-group">
        <div class="lab-slider-head"><label for="w-top">Top Photocell Dial w₁</label><output>${state.era3.weights[0].toFixed(2)}</output></div>
        <input id="w-top" type="range" min="-1" max="1" step="0.05" value="${state.era3.weights[0]}" />
      </div>
      <div class="lab-slider-group">
        <div class="lab-slider-head"><label for="w-bot">Bottom Photocell Dial w₂</label><output>${state.era3.weights[1].toFixed(2)}</output></div>
        <input id="w-bot" type="range" min="-1" max="1" step="0.05" value="${state.era3.weights[1]}" />
      </div>
      <div class="lab-row">
        <button id="p-pattern" class="lab-btn" type="button">Invert Retina Pattern</button>
      </div>
    `;
    document.getElementById('w-top').addEventListener('input', (e) => {
      state.era3.weights[0] = parseFloat(e.target.value);
      state.activeEra = -1;
      renderPlayPanel(2);
    });
    document.getElementById('w-bot').addEventListener('input', (e) => {
      state.era3.weights[1] = parseFloat(e.target.value);
      state.activeEra = -1;
      renderPlayPanel(2);
    });
    document.getElementById('p-pattern').addEventListener('click', () => {
      state.era3.retina = state.era3.retina.map((v) => 1 - v);
      state.activeEra = -1;
      renderPlayPanel(2);
    });
  } else if (eraIndex === 3) {
    const sel = state.era4.selected;
    const isInput = sel.l === 0;
    const layerNames = ['Input', 'Hidden 1', 'Hidden 2', 'Output'];

    let slidersHtml = '';
    if (isInput) {
      const val = state.era4.inputs[sel.i];
      slidersHtml = `
        <div class="lab-slider-group">
          <div class="lab-slider-head"><label for="n4-in">Input Value x${sel.i + 1}</label><output id="n4-in-out">${val.toFixed(2)}</output></div>
          <input id="n4-in" type="range" min="-1" max="1" step="0.05" value="${val}" />
        </div>
      `;
    } else {
      const w0 = state.era4.weights[sel.l - 1][sel.i][0];
      const bVal = state.era4.biases[sel.l - 1][sel.i];
      slidersHtml = `
        <div class="lab-slider-group">
          <div class="lab-slider-head"><label for="n4-w0">Incoming Weight w₁</label><output id="n4-w0-out">${w0.toFixed(2)}</output></div>
          <input id="n4-w0" type="range" min="-1.5" max="1.5" step="0.05" value="${w0}" />
        </div>
        <div class="lab-slider-group">
          <div class="lab-slider-head"><label for="n4-bias">Node Bias b</label><output id="n4-bias-out">${bVal.toFixed(2)}</output></div>
          <input id="n4-bias" type="range" min="-1" max="1" step="0.05" value="${bVal}" />
        </div>
      `;
    }

    playPanel.innerHTML = `
      <div class="lab-head">
        <h3 class="lab-title">${layerNames[sel.l]} · Node ${sel.i + 1}</h3>
        <span id="n4-out" class="lab-readout">—</span>
      </div>
      ${slidersHtml}
      <p id="n4-eq" class="lab-note" style="font-family:var(--font-mono);margin-bottom:8px;">—</p>
      <div class="lab-row">
        <button id="bp-prev" class="lab-btn" type="button">‹ Prev Node</button>
        <button id="bp-send" class="lab-btn active" type="button">Gradient</button>
        <button id="bp-next" class="lab-btn" type="button">Next Node ›</button>
      </div>
    `;

    if (isInput) {
      document.getElementById('n4-in').addEventListener('input', (e) => {
        state.era4.inputs[sel.i] = parseFloat(e.target.value);
        document.getElementById('n4-in-out').textContent = state.era4.inputs[sel.i].toFixed(2);
      });
    } else {
      document.getElementById('n4-w0').addEventListener('input', (e) => {
        const v = parseFloat(e.target.value);
        state.era4.weights[sel.l - 1][sel.i][0] = v;
        document.getElementById('n4-w0-out').textContent = v.toFixed(2);
      });
      document.getElementById('n4-bias').addEventListener('input', (e) => {
        const v = parseFloat(e.target.value);
        state.era4.biases[sel.l - 1][sel.i] = v;
        document.getElementById('n4-bias-out').textContent = v.toFixed(2);
      });
    }

    document.getElementById('bp-send').addEventListener('click', () => {
      state.era4.gradientWave = state.era4.sizes.length - 1;
    });

    const stepNode = (delta) => {
      state.era4.manualSelect = true;
      const flat = [];
      state.era4.sizes.forEach((cnt, l) => {
        for (let i = 0; i < cnt; i++) flat.push({ l, i });
      });
      const curIdx = flat.findIndex((n) => n.l === sel.l && n.i === sel.i);
      const next = flat[(curIdx + delta + flat.length) % flat.length];
      state.era4.selected = next;
      state.activeEra = -1;
      renderPlayPanel(3);
    };

    document.getElementById('bp-prev').addEventListener('click', () => stepNode(-1));
    document.getElementById('bp-next').addEventListener('click', () => stepNode(1));
  } else {
    playPanel.innerHTML = `
      <div class="lab-head">
        <h3 class="lab-title">Today · Self-Attention</h3>
        <span class="lab-readout">Focus: "${state.era5.tokens[state.era5.selectedToken]}"</span>
      </div>
      <div class="lab-row">
        ${state.era5.tokens
          .map(
            (tok, idx) =>
              `<button type="button" class="lab-btn ${idx === state.era5.selectedToken ? 'active' : ''}" data-tok="${idx}">${tok}</button>`
          )
          .join('')}
      </div>
    `;
    playPanel.querySelectorAll('[data-tok]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.era5.selectedToken = parseInt(btn.dataset.tok, 10);
        state.activeEra = -1;
        renderPlayPanel(4);
      });
    });
  }
}

// ============================================================================
// Pointer Drag-to-Orbit in 3D Space
// ============================================================================
canvas.addEventListener('pointerdown', (e) => {
  state.dragging = true;
  state.lastPointer = { x: e.clientX, y: e.clientY };

  // Click-to-dive into any 3D node in Era 4
  if (state.activeEra === 3 && state.era4.screenNodes.length) {
    const r = canvas.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    let best = null;
    let bestDist = 28;
    for (const node of state.era4.screenNodes) {
      const d = Math.hypot(px - node.sx, py - node.sy);
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    if (best) {
      state.era4.manualSelect = true;
      state.era4.selected = { l: best.l, i: best.i };
      state.activeEra = -1;
      renderPlayPanel(3);
    }
  }
});

window.addEventListener('pointermove', (e) => {
  if (!state.dragging) return;
  const dx = e.clientX - state.lastPointer.x;
  const dy = e.clientY - state.lastPointer.y;
  state.lastPointer = { x: e.clientX, y: e.clientY };
  state.orbitY += dx * 0.008;
  state.orbitX = Math.max(-0.9, Math.min(0.9, state.orbitX + dy * 0.008));
});

window.addEventListener('pointerup', () => {
  state.dragging = false;
});

// ============================================================================
// Flow Engine Loop
// ============================================================================
/**
 * Draw a minimal, centered PCB circuit-board pattern with subtle current pulses
 * behind the 3D hardware so it frames the center without stealing attention.
 */
function drawCircuitBackground(ctx, width, height, time, isLight) {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const span = Math.min(width, height) * 0.42;

  const traceColor = isLight ? 'rgba(0, 0, 0, 0.065)' : 'rgba(255, 255, 255, 0.055)';
  const padColor = isLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(255, 255, 255, 0.11)';
  const pulseColor = isLight ? 'rgba(0, 113, 227, 0.42)' : 'rgba(41, 151, 255, 0.45)';

  // Symmetrical 45-degree chamfered PCB traces radiating from the center
  const traces = [
    [
      [cx - span * 0.18, cy],
      [cx - span * 0.45, cy],
      [cx - span * 0.62, cy - span * 0.17],
      [cx - span * 0.95, cy - span * 0.17],
    ],
    [
      [cx + span * 0.18, cy],
      [cx + span * 0.45, cy],
      [cx + span * 0.62, cy + span * 0.17],
      [cx + span * 0.95, cy + span * 0.17],
    ],
    [
      [cx, cy - span * 0.16],
      [cx, cy - span * 0.42],
      [cx + span * 0.18, cy - span * 0.6],
      [cx + span * 0.18, cy - span * 0.92],
    ],
    [
      [cx, cy + span * 0.16],
      [cx, cy + span * 0.42],
      [cx - span * 0.18, cy + span * 0.6],
      [cx - span * 0.18, cy + span * 0.92],
    ],
    [
      [cx - span * 0.14, cy - span * 0.14],
      [cx - span * 0.38, cy - span * 0.38],
      [cx - span * 0.72, cy - span * 0.38],
    ],
    [
      [cx + span * 0.14, cy + span * 0.14],
      [cx + span * 0.38, cy + span * 0.38],
      [cx + span * 0.72, cy + span * 0.38],
    ],
    [
      [cx + span * 0.14, cy - span * 0.14],
      [cx + span * 0.36, cy - span * 0.36],
      [cx + span * 0.72, cy - span * 0.36],
    ],
    [
      [cx - span * 0.14, cy + span * 0.14],
      [cx - span * 0.36, cy + span * 0.36],
      [cx - span * 0.72, cy + span * 0.36],
    ],
  ];

  ctx.save();
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = traceColor;

  // Central faint IC ring
  ctx.beginPath();
  ctx.arc(cx, cy, span * 0.16, 0, Math.PI * 2);
  ctx.stroke();

  traces.forEach((pts, idx) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Terminal via pad
    const [ex, ey] = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(ex, ey, 3, 0, Math.PI * 2);
    ctx.strokeStyle = padColor;
    ctx.stroke();
    ctx.strokeStyle = traceColor;

    // Subtle current pulse flowing along the trace
    if (!engine.reducedMotion) {
      const segCount = pts.length - 1;
      const tTotal = ((time * 0.32 + idx * 0.19) % 1) * segCount;
      const sIdx = Math.min(segCount - 1, Math.floor(tTotal));
      const frac = tTotal - sIdx;
      const [x0, y0] = pts[sIdx];
      const [x1, y1] = pts[sIdx + 1];
      const px = x0 + (x1 - x0) * frac;
      const py = y0 + (y1 - y0) * frac;

      ctx.fillStyle = pulseColor;
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

const engine = new FlowEngine(canvas, (frame) => {
  const { ctx, width, height, progress, chapterIndex, chapterProgress, time } = frame;
  const isLight = document.documentElement.dataset.theme === 'light';

  // Studio Radial Background (adapts to Dark / Light theme)
  const bg = ctx.createRadialGradient(
    width * 0.52,
    height * 0.48,
    20,
    width * 0.52,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  bg.addColorStop(0, isLight ? '#ffffff' : '#16161b');
  bg.addColorStop(1, isLight ? '#eef0f5' : '#000000');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Minimal centered animated circuit board behind the 3D model
  drawCircuitBackground(ctx, width, height, time, isLight);

  const scene = new Scene3D(width, height, width < 900 ? 390 : 540);
  const autoYaw = Math.sin(progress * Math.PI * 2) * 0.25;
  scene.setCamera(state.orbitX, state.orbitY + autoYaw, 5.1);

  if (chapterIndex === 0) renderEra1(scene, chapterProgress, time);
  else if (chapterIndex === 1) renderEra2(scene, chapterProgress, time);
  else if (chapterIndex === 2) renderEra3(scene, chapterProgress);
  else if (chapterIndex === 3) renderEra4(scene, chapterProgress, time);
  else renderEra5(scene, chapterProgress, time);

  scene.render(ctx);

  // Subtle floor reflection line
  ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width * 0.25, height * 0.84);
  ctx.lineTo(width * 0.85, height * 0.84);
  ctx.stroke();

  renderPlayPanel(chapterIndex);

  // Update Flow HUD
  flowFrameNum.textContent = `${String(frame.frameIndex).padStart(3, '0')} / ${TOTAL_FRAMES - 1}`;
  flowChapterNum.textContent = `0${chapterIndex + 1} / 0${CHAPTER_COUNT}`;
  flowCacheStat.textContent = `${frame.fps} FPS`;
  flowFrameType.textContent = frame.isKeyframe ? 'KEYFRAME' : 'DIFF-FRAME';
  flowFrameType.className = `frame-badge ${frame.isKeyframe ? 'keyframe' : ''}`;
  if (!engine.manualScrub) {
    flowScrubber.value = String(frame.frameIndex);
  }
});

function syncScrollProgress() {
  const stageTop = flowStage.offsetTop;
  const scrollable = Math.max(1, flowStage.offsetHeight - window.innerHeight);
  const raw = (window.scrollY - stageTop) / scrollable;
  engine.setScrollProgress(Math.max(0, Math.min(1, raw)));

  const pageScrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  scrollHairlineFill.style.width = `${(window.scrollY / pageScrollable) * 100}%`;
}

window.addEventListener('scroll', syncScrollProgress, { passive: true });
flowScrubber.addEventListener('input', (e) => engine.scrubToFrame(parseInt(e.target.value, 10)));

themeToggle.addEventListener('click', () => {
  const isLight = document.documentElement.dataset.theme === 'light';
  if (isLight) {
    delete document.documentElement.dataset.theme;
    themeToggle.textContent = 'Light';
    themeToggle.setAttribute('aria-pressed', 'false');
  } else {
    document.documentElement.dataset.theme = 'light';
    themeToggle.textContent = 'Dark';
    themeToggle.setAttribute('aria-pressed', 'true');
  }
});

flowHudToggle.addEventListener('click', () => {
  const pressed = flowHudToggle.getAttribute('aria-pressed') === 'true';
  flowHudToggle.setAttribute('aria-pressed', String(!pressed));
  flowHud.classList.toggle('hidden', pressed);
});

aboutBtn.addEventListener('click', () => aboutDialog.showModal());
closeAbout.addEventListener('click', () => aboutDialog.close());
aboutDialog.addEventListener('click', (e) => {
  if (e.target === aboutDialog) aboutDialog.close();
});

syncScrollProgress();
engine.start();

// ============================================================================
// Tab Switching: History (3D Flow) <-> How AI Works (Train & Test)
// ============================================================================
const mlLab = new MLLabController();

function switchTab(target) {
  const isMl = target === 'ml';
  tabHistory.classList.toggle('active', !isMl);
  tabHistory.setAttribute('aria-selected', String(!isMl));
  tabMl.classList.toggle('active', isMl);
  tabMl.setAttribute('aria-selected', String(isMl));

  viewHistory.classList.toggle('hidden', isMl);
  viewMl.classList.toggle('hidden', !isMl);
  eraNav.classList.toggle('hidden', isMl);
  flowHudToggle.classList.toggle('hidden', isMl);

  mlLab.setActive(isMl);
  window.scrollTo({ top: 0, behavior: 'auto' });
}

tabHistory.addEventListener('click', () => switchTab('history'));
tabMl.addEventListener('click', () => switchTab('ml'));
