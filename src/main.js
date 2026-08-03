import './style.css';
import { createStore } from './state.js';
import { createPitch, renderState } from './render.js';
import { setupDragging } from './interactions.js';
import { PRESETS } from './presets.js';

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
  </header>
  <main class="pitch-container" id="pitch-container"></main>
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
