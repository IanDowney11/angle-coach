import './style.css';
import { createStore } from './state.js';
import { createPitch, renderState } from './render.js';
import { setupDragging } from './interactions.js';
import { PRESETS } from './presets.js';
import { openGoalFraction } from './geometry.js';

const app = document.getElementById('app');

app.innerHTML = `
  <div class="rotate-hint">
    <div class="rotate-hint-card">Rotate your tablet — Angle Coach is a landscape app</div>
  </div>
  <header class="toolbar">
    <div class="toolbar-group">
      ${Object.entries(PRESETS)
        .map(([key, p]) => `<button class="btn preset-btn" data-preset="${key}">${p.label}</button>`)
        .join('')}
      <button class="btn btn-reset" id="reset-btn">Reset</button>
    </div>
    <div class="toolbar-group">
      <button class="btn add-btn" data-type="keeper" id="add-keeper">+ Keeper</button>
      <button class="btn add-btn" data-type="defender">+ Defender</button>
      <button class="btn add-btn" data-type="attacker">+ Attacker</button>
    </div>
    <div class="toolbar-group">
      <button class="btn toggle-btn" id="toggle-shadows">Hide Shadows</button>
      <button class="btn toggle-btn" id="toggle-attacker-shadows">Attacker Shadows: Off</button>
    </div>
    <div class="toolbar-group" id="goal-meter">
      <span class="goal-meter-label">Goal Open</span>
      <div class="goal-meter-track"><div class="goal-meter-fill" id="goal-meter-fill"></div></div>
      <span class="goal-meter-pct" id="goal-meter-pct"></span>
      <button class="btn toggle-btn" id="toggle-percent">Show %</button>
    </div>
    <div class="toolbar-group">
      <button class="btn view-btn active" data-view="2d" id="view-2d">2D</button>
      <button class="btn view-btn" data-view="3d" id="view-3d">3D</button>
    </div>
    <div class="toolbar-group" id="camera-group" style="display:none">
      <button class="btn camera-btn active" data-camera="bird">Bird's-eye</button>
      <button class="btn camera-btn" data-camera="striker">Striker's-eye</button>
      <button class="btn camera-btn" data-camera="keeper">Keeper's-eye</button>
    </div>
  </header>
  <main class="view-stack">
    <div class="pitch-container" id="pitch-container"></div>
    <div class="pitch-container" id="three-container"></div>
  </main>
`;

const store = createStore();
const container = document.getElementById('pitch-container');
const layers = createPitch(container);
setupDragging(layers.svg, store);

function render() {
  renderState(layers, store.state);

  const shadowsBtn = document.getElementById('toggle-shadows');
  shadowsBtn.textContent = store.state.shadowsOn ? 'Hide Shadows' : 'Show Shadows';
  shadowsBtn.classList.toggle('active', !store.state.shadowsOn);

  const attackerBtn = document.getElementById('toggle-attacker-shadows');
  attackerBtn.textContent = `Attacker Shadows: ${store.state.attackerShadowsOn ? 'On' : 'Off'}`;
  attackerBtn.classList.toggle('active', store.state.attackerShadowsOn);

  const keeperBtn = document.getElementById('add-keeper');
  const hasKeeper = store.state.tokens.some((t) => t.type === 'keeper');
  keeperBtn.disabled = hasKeeper;

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.preset === store.state.lastPreset);
  });

  const meter = document.getElementById('goal-meter');
  const ball = store.state.tokens.find((t) => t.type === 'ball');
  const keeper = store.state.tokens.find((t) => t.type === 'keeper');
  if (ball && keeper) {
    const fraction = openGoalFraction(ball, keeper);
    const pct = Math.round(fraction * 100);
    meter.style.display = '';
    document.getElementById('goal-meter-fill').style.width = `${pct}%`;
    const pctLabel = document.getElementById('goal-meter-pct');
    pctLabel.textContent = `${pct}%`;
    pctLabel.style.visibility = store.state.showGoalPercent ? 'visible' : 'hidden';
    const pctBtn = document.getElementById('toggle-percent');
    pctBtn.textContent = store.state.showGoalPercent ? 'Hide %' : 'Show %';
    pctBtn.classList.toggle('active', store.state.showGoalPercent);
  } else {
    meter.style.display = 'none';
  }
}

store.subscribe(render);
render();

document.getElementById('toggle-shadows').addEventListener('click', () => store.toggleShadows());
document
  .getElementById('toggle-attacker-shadows')
  .addEventListener('click', () => store.toggleAttackerShadows());
document.getElementById('reset-btn').addEventListener('click', () => store.reset());

document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => store.applyPreset(btn.dataset.preset));
});

document.querySelectorAll('.add-btn').forEach((btn) => {
  btn.addEventListener('click', () => store.addToken(btn.dataset.type));
});

document.getElementById('toggle-percent').addEventListener('click', () => store.toggleGoalPercent());

// --- 2D / 3D view switching ---
// three.js is only pulled in the first time the coach actually asks for
// the 3D view, so the initial load stays small; the service worker
// caches it for offline use afterward like everything else.
const threeContainer = document.getElementById('three-container');
threeContainer.style.display = 'none';
const cameraGroup = document.getElementById('camera-group');
let threeView = null;
let currentView = '2d';

async function setView(view) {
  if (view === currentView) return;
  currentView = view;

  document.querySelectorAll('.view-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
  cameraGroup.style.display = view === '3d' ? '' : 'none';

  if (view === '3d') {
    document.getElementById('pitch-container').style.display = 'none';
    threeContainer.style.display = '';
    if (!threeView) {
      const { createThreeView } = await import('./three-view.js');
      threeView = createThreeView(threeContainer, store);
    }
    threeView.setActive(true);
  } else {
    threeContainer.style.display = 'none';
    document.getElementById('pitch-container').style.display = '';
    if (threeView) threeView.setActive(false);
  }
}

document.getElementById('view-2d').addEventListener('click', () => setView('2d'));
document.getElementById('view-3d').addEventListener('click', () => setView('3d'));

document.querySelectorAll('.camera-btn').forEach((btn) => {
  btn.addEventListener('click', async () => {
    document.querySelectorAll('.camera-btn').forEach((b) => b.classList.toggle('active', b === btn));
    if (threeView) threeView.setCameraMode(btn.dataset.camera);
  });
});
