import { PRESETS, makeToken } from './presets.js';

export function createStore() {
  const state = {
    tokens: PRESETS.emptyPitch.tokens(),
    shadowsOn: true,
    attackerShadowsOn: false,
    lastPreset: 'emptyPitch',
  };

  const listeners = new Set();
  const notify = () => listeners.forEach((fn) => fn(state));

  return {
    state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    moveToken(id, x, y) {
      const t = state.tokens.find((t) => t.id === id);
      if (!t) return;
      t.x = x;
      t.y = y;
      notify();
    },
    addToken(type) {
      if (type === 'ball') return; // exactly one ball, always
      if (type === 'keeper' && state.tokens.some((t) => t.type === 'keeper')) return;
      state.tokens.push(makeToken(type, 27.5, 34));
      notify();
    },
    removeToken(id) {
      const t = state.tokens.find((t) => t.id === id);
      if (!t || t.type === 'ball') return; // the ball can't be binned
      state.tokens = state.tokens.filter((t) => t.id !== id);
      notify();
    },
    toggleShadows() {
      state.shadowsOn = !state.shadowsOn;
      notify();
    },
    toggleAttackerShadows() {
      state.attackerShadowsOn = !state.attackerShadowsOn;
      notify();
    },
    applyPreset(name) {
      const preset = PRESETS[name];
      if (!preset) return;
      state.tokens = preset.tokens();
      state.lastPreset = name;
      notify();
    },
    reset() {
      this.applyPreset(state.lastPreset || 'emptyPitch');
    },
  };
}
