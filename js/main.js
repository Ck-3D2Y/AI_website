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

  // Era 4: Backpropagation Lattice
  era4: {
    layers: 4,
    gradientWave: -1, // >= 0 animates backward pulse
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
  const explode = Math.sin(progress * Math.PI) * 0.45;
  const spin = progress * Math.PI * 2 + time * 0.25;

  // Babbage-inspired brass gear train
  const brass = [212, 180, 117];
  const darkBrass = [160, 130, 78];
  scene.pushGear(-0.65, -0.25, -0.35 - explode * 0.4, 0.72, 0.18, 12, spin, brass);
  scene.pushGear(0.42, 0.1, -0.35 - explode * 0.4, 0.48, 0.18, 8, -spin * 1.5 + 0.2, darkBrass);
  scene.pushGear(-0.15, 0.78, -0.35 - explode * 0.4, 0.36, 0.18, 8, spin * 1.5, brass);

  // Turing Tape + Read/Write Head in front
  const tapeZ = 0.55 + explode * 0.55;
  scene.pushBox(0, 0.25, tapeZ, 2.5, 0.32, 0.08, [44, 46, 54], 0.95, 0, 'rgba(255,255,255,0.18)');
  state.era1.tape.forEach((bit, idx) => {
    const x = (idx - 3) * 0.33;
    const isHead = idx === state.era1.headIndex;
    const rgb = bit === 1 ? [212, 180, 117] : [70, 75, 88];
    scene.pushBox(x, 0.25, tapeZ + 0.06, 0.24, 0.22, 0.06, rgb, 1, isHead ? 0.28 : 0);
  });

  // Read/Write Head
  const headX = (state.era1.headIndex - 3) * 0.33;
  scene.pushBox(headX, -0.15, tapeZ + 0.08, 0.26, 0.34, 0.22, [215, 220, 230], 1, 0.05);
  scene.pushGlowDot({ x: headX, y: -0.02, z: tapeZ + 0.2 }, 5, '#2997ff');
}

function renderEra2(scene, progress, time) {
  const open = progress * 0.75;
  const rackColor = [62, 66, 76];
  const steel = [145, 150, 162];

  // Ferranti Mark 1 Mainframe Chassis (opens on scroll)
  scene.pushBox(0, 0.4, -0.3 - open * 0.3, 2.2, 1.4, 0.9, rackColor, 0.92, 0, 'rgba(255,255,255,0.12)');
  scene.pushBox(-1.12 - open * 0.45, 0.4, -0.3, 0.08, 1.4, 0.9, steel, 0.9);
  scene.pushBox(1.12 + open * 0.45, 0.4, -0.3, 0.08, 1.4, 0.9, steel, 0.9);

  // 8 Glowing Vacuum Tubes inside the rack
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const tx = -0.66 + col * 0.44;
      const ty = 0.05 + row * 0.55;
      const tz = 0.08 + open * 0.3;
      const active = (row * 4 + col) % 3 === state.era2.activeBranch;
      scene.pushCylinder(tx, ty, tz, 0.1, 0.34, 10, [195, 205, 220], 'y', 0, active ? 0.35 : 0.05);
      if (active) {
        scene.pushGlowDot({ x: tx, y: ty, z: tz }, 5.5, '#f59e0b');
      }
    }
  }

  // Rising 3D Checkers Minimax Search Tree above the console
  const root = { x: 0, y: -0.95 - open * 0.2, z: 0.15 };
  scene.pushGlowDot(root, 6, '#f5f5f7');
  for (let b = 0; b < 3; b++) {
    const child = { x: (b - 1) * 0.75, y: -0.55 - open * 0.15, z: 0.25 };
    const isChosen = b === state.era2.activeBranch;
    scene.pushLine(root, child, isChosen ? '#2997ff' : 'rgba(255,255,255,0.22)', isChosen ? 2.4 : 1.1);
    scene.pushGlowDot(child, isChosen ? 6 : 4, isChosen ? '#2997ff' : '#86868b');
  }
}

function renderEra3(scene, progress) {
  const explode = 0.25 + progress * 1.15;

  // Layer 1: 4x4 Photocell Retina
  const retinaZ = 0.75 + explode * 0.55;
  scene.pushBox(0, 0, retinaZ - 0.08, 1.45, 1.45, 0.06, [34, 36, 44], 0.95, 0, 'rgba(255,255,255,0.16)');
  let activeSum = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      const on = state.era3.retina[idx] === 1;
      if (on) activeSum += r < 2 ? state.era3.weights[0] : state.era3.weights[1];
      const px = -0.45 + c * 0.3;
      const py = -0.45 + r * 0.3;
      scene.pushBox(px, py, retinaZ, 0.22, 0.22, 0.07, on ? [41, 151, 255] : [65, 70, 82], 1, on ? 0.35 : 0);
    }
  }

  // Layer 2: Patch-cord Association Matrix
  const midZ = 0;
  scene.pushBox(0, 0, midZ, 1.35, 1.35, 0.08, [46, 48, 58], 0.85, 0, 'rgba(255,255,255,0.12)');
  for (let i = 0; i < 6; i++) {
    const y = -0.5 + i * 0.2;
    scene.pushLine(
      { x: -0.4 + (i % 2) * 0.3, y, z: retinaZ - 0.05 },
      { x: 0.3 - (i % 3) * 0.25, y: y * 0.8, z: midZ + 0.05 },
      'rgba(212, 180, 117, 0.45)',
      1.2
    );
  }

  // Layer 3: Motorized Potentiometer Dials
  const backZ = -0.75 - explode * 0.55;
  scene.pushBox(0, 0, backZ, 1.6, 1.1, 0.14, [55, 58, 68], 1, 0, 'rgba(255,255,255,0.15)');
  state.era3.weights.forEach((w, i) => {
    const dx = (i - 1) * 0.48;
    scene.pushCylinder(dx, 0, backZ + 0.14, 0.16, 0.14, 14, [212, 180, 117], 'z', w * 2.2);
    scene.pushLine({ x: 0, y: 0, z: midZ - 0.05 }, { x: dx, y: 0, z: backZ + 0.1 }, 'rgba(255,255,255,0.28)', 1.2);
  });

  // Output Lamp
  const fires = activeSum + state.era3.weights[2] > 0.5;
  scene.pushGlowDot({ x: 0, y: -0.78, z: backZ + 0.15 }, fires ? 8 : 5, fires ? '#34d399' : '#52525b');
}

function renderEra4(scene, progress, time) {
  const count = state.era4.layers;
  const spread = 0.55 + progress * 0.45;

  if (state.era4.gradientWave >= 0) {
    state.era4.gradientWave -= 0.035;
    if (state.era4.gradientWave < 0) state.era4.gradientWave = -1;
  }

  const nodeCoords = [];
  for (let l = 0; l < count; l++) {
    const z = ((l - (count - 1) / 2) * spread);
    const isWave = state.era4.gradientWave >= 0 && Math.abs(state.era4.gradientWave - l) < 0.7;
    scene.pushBox(
      0,
      0,
      z,
      1.35,
      1.35,
      0.03,
      isWave ? [212, 180, 117] : [45, 52, 68],
      0.38,
      isWave ? 0.3 : 0.05,
      'rgba(255,255,255,0.2)'
    );

    const layerNodes = [];
    for (let r = -1; r <= 1; r += 2) {
      for (let c = -1; c <= 1; c += 2) {
        const pt = { x: c * 0.36, y: r * 0.36, z };
        layerNodes.push(pt);
        scene.pushGlowDot(pt, isWave ? 6 : 4, isWave ? '#d4b475' : '#2997ff');
      }
    }
    nodeCoords.push(layerNodes);
  }

  for (let l = 0; l < count - 1; l++) {
    for (const a of nodeCoords[l]) {
      for (const b of nodeCoords[l + 1]) {
        scene.pushLine(a, b, 'rgba(255, 255, 255, 0.16)', 1);
      }
    }
  }

  // Forward signal pulse
  const fwd = (time * 0.65) % (count - 1);
  const idx = Math.floor(fwd);
  const frac = fwd - idx;
  if (nodeCoords[idx] && nodeCoords[idx + 1]) {
    const a = nodeCoords[idx][0];
    const b = nodeCoords[idx + 1][3];
    scene.pushGlowDot(
      {
        x: a.x + (b.x - a.x) * frac,
        y: a.y + (b.y - a.y) * frac,
        z: a.z + (b.z - a.z) * frac,
      },
      5,
      '#f5f5f7'
    );
  }
}

function renderEra5(scene, progress, time) {
  const tokens = state.era5.tokens;
  const sel = state.era5.selectedToken;
  const weights = state.era5.attentionMatrix[sel];

  // Central Transformer Compute Core
  scene.pushBox(0, 0.55, 0, 2.3, 0.16, 1.3, [32, 34, 42], 0.9, 0, 'rgba(255,255,255,0.16)');
  scene.pushBox(0, 0.76, 0, 1.8, 0.12, 0.9, [52, 55, 66], 0.95);

  const positions = tokens.map((_, i) => ({
    x: (i - 1.5) * 0.68,
    y: -0.25 + Math.sin(time * 1.4 + i) * 0.05,
    z: (i % 2 === 0 ? -0.22 : 0.22) * (0.5 + progress * 0.6),
  }));

  // Draw 3D attention beams from selected token
  positions.forEach((pos, i) => {
    const w = weights[i];
    const isSel = i === sel;
    scene.pushBox(
      pos.x,
      pos.y,
      pos.z,
      0.42,
      0.24,
      0.24,
      isSel ? [41, 151, 255] : [68, 72, 84],
      1,
      isSel ? 0.35 : 0.05,
      'rgba(255,255,255,0.22)'
    );

    if (!isSel) {
      const p0 = positions[sel];
      const mid = {
        x: (p0.x + pos.x) * 0.5,
        y: Math.min(p0.y, pos.y) - 0.55 - w * 0.6,
        z: (p0.z + pos.z) * 0.5,
      };
      scene.pushLine(p0, mid, `rgba(212, 180, 117, ${0.3 + w * 1.2})`, 1 + w * 4);
      scene.pushLine(mid, pos, `rgba(212, 180, 117, ${0.3 + w * 1.2})`, 1 + w * 4);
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
    playPanel.innerHTML = `
      <div class="lab-head">
        <h3 class="lab-title">1986 · Backprop Lattice</h3>
        <span class="lab-readout">${state.era4.layers} Layers</span>
      </div>
      <div class="lab-row">
        <button id="bp-send" class="lab-btn active" type="button">Send Error Gradient</button>
        <button id="bp-add" class="lab-btn" type="button">Depth: ${state.era4.layers}</button>
      </div>
    `;
    document.getElementById('bp-send').addEventListener('click', () => {
      state.era4.gradientWave = state.era4.layers - 1;
    });
    document.getElementById('bp-add').addEventListener('click', () => {
      state.era4.layers = state.era4.layers >= 6 ? 3 : state.era4.layers + 1;
      state.activeEra = -1;
      renderPlayPanel(3);
    });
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
const engine = new FlowEngine(canvas, (frame) => {
  const { ctx, width, height, progress, chapterIndex, chapterProgress, time } = frame;

  // Studio Black Radial Background
  const bg = ctx.createRadialGradient(
    width * 0.56,
    height * 0.46,
    20,
    width * 0.56,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  bg.addColorStop(0, '#16161b');
  bg.addColorStop(1, '#000000');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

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
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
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
