import { PRESETS, makeToken } from './presets.js';

// How far in front of its carrying attacker (toward the goal) the ball
// sits — like it's at their feet, a half-step ahead. Wider than the
// attacker's disc radius so the ball stays clearly visible beside it.
const BALL_OFFSET = 3;

function ballSpotFor(attacker) {
  return { x: Math.max(0, attacker.x - BALL_OFFSET), y: attacker.y };
}

function nearestAttacker(pos, tokens) {
  let best = null;
  let bestDist = Infinity;
  for (const t of tokens) {
    if (t.type !== 'attacker') continue;
    const d = Math.hypot(t.x - pos.x, t.y - pos.y);
    if (d < bestDist) {
      bestDist = d;
      best = t;
    }
  }
  return best;
}

function attachBallTo(state, attacker) {
  const ball = state.tokens.find((t) => t.type === 'ball');
  if (!ball || !attacker) return;
  state.ballAttachedTo = attacker.id;
  const spot = ballSpotFor(attacker);
  ball.x = spot.x;
  ball.y = spot.y;
}

function reattachBallToNearest(state) {
  const ball = state.tokens.find((t) => t.type === 'ball');
  if (!ball) return;
  const attacker = nearestAttacker(ball, state.tokens);
  if (attacker) attachBallTo(state, attacker);
  else state.ballAttachedTo = null;
}

export function createStore() {
  const state = {
    tokens: PRESETS.emptyPitch.tokens(),
    shadowsOn: true,
    attackerShadowsOn: false,
    showGoalPercent: false,
    lastPreset: 'emptyPitch',
    ballAttachedTo: null,
  };
  reattachBallToNearest(state);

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
      if (t.type === 'ball') {
        // Being dragged by hand overrides whoever it was attached to,
        // until it's dropped again (see dropBall()).
        state.ballAttachedTo = null;
      } else if (t.type === 'attacker' && t.id === state.ballAttachedTo) {
        attachBallTo(state, t);
      }
      notify();
    },
    // Called when a manually-dragged ball is released: snaps it to
    // whichever attacker is nearest, so the ball always has a carrier.
    dropBall() {
      reattachBallToNearest(state);
      notify();
    },
    addToken(type) {
      if (type === 'ball') return; // exactly one ball, always
      if (type === 'keeper' && state.tokens.some((t) => t.type === 'keeper')) return;
      const token = makeToken(type, 27.5, 34);
      state.tokens.push(token);
      if (type === 'attacker' && !state.ballAttachedTo) {
        attachBallTo(state, token);
      }
      notify();
    },
    removeToken(id) {
      const t = state.tokens.find((t) => t.id === id);
      if (!t || t.type === 'ball') return; // the ball can't be binned
      state.tokens = state.tokens.filter((t) => t.id !== id);
      if (t.type === 'attacker' && state.ballAttachedTo === id) {
        reattachBallToNearest(state);
      }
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
    toggleGoalPercent() {
      state.showGoalPercent = !state.showGoalPercent;
      notify();
    },
    applyPreset(name) {
      const preset = PRESETS[name];
      if (!preset) return;
      state.tokens = preset.tokens();
      state.lastPreset = name;
      state.ballAttachedTo = null;
      reattachBallToNearest(state);
      notify();
    },
    reset() {
      this.applyPreset(state.lastPreset || 'emptyPitch');
    },
  };
}
