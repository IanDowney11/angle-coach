import { PITCH } from './geometry.js';

let nextId = 1;
const token = (type, x, y) => ({ id: `t${nextId++}`, type, x, y });

export const PRESETS = {
  oneVOneKeeper: {
    label: '1v1 + Keeper',
    tokens: () => [
      token('ball', 30, PITCH.width / 2 + 6),
      token('attacker', 30, PITCH.width / 2 + 6),
      token('keeper', 4, PITCH.width / 2),
    ],
  },
  pressWinger: {
    label: 'Press the Winger',
    tokens: () => [
      token('ball', 38, 8),
      token('attacker', 38, 8),
      token('defender', 28, 16),
    ],
  },
  emptyPitch: {
    label: 'Empty Pitch',
    tokens: () => [token('ball', 30, PITCH.width / 2)],
  },
};

export function makeToken(type, x, y) {
  return token(type, x, y);
}
