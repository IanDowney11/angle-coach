import { PITCH } from '../geometry.js';

// Pitch space is metres with x:0..depth (goal->halfway) and y:0..width
// (touchline->touchline). The 3-D world centers the pitch at the origin,
// with X still the depth axis and Z the width axis; Y is up.
export const CENTER_X = PITCH.depth / 2;
export const CENTER_Z = PITCH.width / 2;

export function toWorld(p) {
  return { x: p.x - CENTER_X, z: p.y - CENTER_Z };
}
