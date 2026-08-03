// Pitch is modeled in metres. Origin (0,0) is the goal-line/top-touchline
// corner; x grows away from goal toward the halfway line, y grows across
// the pitch from one touchline to the other. The ball is treated as a
// point light source; every other token casts a shadow away from it.

export const PITCH = {
  depth: 55, // goal line -> halfway line
  width: 68, // touchline -> touchline
  goalWidth: 7.32,
  penaltyBoxDepth: 16.5,
  penaltyBoxWidth: 40.32,
  sixYardDepth: 5.5,
  sixYardWidth: 18.32,
  penaltySpotX: 11,
  centerCircleRadius: 9.15,
};

export const GOAL_TOP = PITCH.width / 2 - PITCH.goalWidth / 2;
export const GOAL_BOTTOM = PITCH.width / 2 + PITCH.goalWidth / 2;

// Half the width of the fixed-width line segment every player is modeled
// as, centered on the token and perpendicular to the ball->token line.
export const PLAYER_HALF_WIDTH = 1.1;

const PITCH_BOUNDS = { minX: 0, maxX: PITCH.depth, minY: 0, maxY: PITCH.width };

function sub(a, b) {
  return { x: a.x - b.x, y: a.y - b.y };
}

function normalize(v) {
  const len = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / len, y: v.y / len };
}

// The perpendicular-to-(origin->point) unit vector, used to build a
// player's fixed-width segment endpoints.
function perpendicular(origin, point) {
  const dir = normalize(sub(point, origin));
  return { x: -dir.y, y: dir.x };
}

export function segmentEndpoints(ball, pos, halfWidth = PLAYER_HALF_WIDTH) {
  const perp = perpendicular(ball, pos);
  return [
    { x: pos.x + perp.x * halfWidth, y: pos.y + perp.y * halfWidth },
    { x: pos.x - perp.x * halfWidth, y: pos.y - perp.y * halfWidth },
  ];
}

// Extends the ray from `origin` through `point` until it leaves `bounds`,
// returning the exit point. Assumes origin is strictly inside bounds.
export function rayBoundaryExit(origin, point, bounds = PITCH_BOUNDS) {
  const dir = sub(point, origin);
  const candidates = [];
  if (dir.x > 1e-9) candidates.push((bounds.maxX - origin.x) / dir.x);
  else if (dir.x < -1e-9) candidates.push((bounds.minX - origin.x) / dir.x);
  if (dir.y > 1e-9) candidates.push((bounds.maxY - origin.y) / dir.y);
  else if (dir.y < -1e-9) candidates.push((bounds.minY - origin.y) / dir.y);
  const t = candidates.length ? Math.min(...candidates) : 1;
  return { x: origin.x + dir.x * t, y: origin.y + dir.y * t };
}

// The triangle of "light" from the ball to the two goalposts.
export function shotCone(ball) {
  const post1 = { x: 0, y: GOAL_TOP };
  const post2 = { x: 0, y: GOAL_BOTTOM };
  return [ball, post1, post2];
}

// The shadow a token casts away from the ball, clipped to the pitch
// boundary: a quadrilateral fanning out from the player's segment.
export function shadowPolygon(ball, pos, bounds = PITCH_BOUNDS) {
  const [p1, p2] = segmentEndpoints(ball, pos);
  const e1 = rayBoundaryExit(ball, p1, bounds);
  const e2 = rayBoundaryExit(ball, p2, bounds);
  return [p1, e1, e2, p2];
}

// Intersection of the keeper's shadow with the goal line: the covered
// sub-segment of the goal mouth, as [yStart, yEnd] (yStart < yEnd), or
// null if the keeper's shadow doesn't reach the goal line at all.
export function goalCoverage(ball, keeperPos) {
  const [p1, p2] = segmentEndpoints(ball, keeperPos);
  const ys = [p1, p2].map((p) => {
    const dir = sub(p, ball);
    if (dir.x >= -1e-9) return null; // shadow doesn't travel toward the goal
    const t = (0 - ball.x) / dir.x;
    if (t < 1) return null; // keeper is beyond the goal line already
    return ball.y + t * dir.y;
  });
  if (ys[0] === null || ys[1] === null) return null;
  let [a, b] = ys;
  if (a > b) [a, b] = [b, a];
  const top = Math.max(a, GOAL_TOP);
  const bottom = Math.min(b, GOAL_BOTTOM);
  if (bottom <= top) return null;
  return [top, bottom];
}

// The lit (uncovered) segments of the goal mouth, given optional coverage.
export function openGoalSegments(coverage) {
  if (!coverage) return [[GOAL_TOP, GOAL_BOTTOM]];
  const [top, bottom] = coverage;
  const segments = [];
  if (top > GOAL_TOP) segments.push([GOAL_TOP, top]);
  if (bottom < GOAL_BOTTOM) segments.push([bottom, GOAL_BOTTOM]);
  return segments;
}

// Half-angle (degrees, from the +x axis) at which a circle of `radius`
// crosses a vertical line `dx` away from its center — used to trim the
// penalty arc to the portion outside the box. Shared by the 2-D SVG and
// 3-D pitch-marking renderers so both draw the same arc.
export function arcHalfAngle(dx, radius) {
  if (dx >= radius) return 0;
  if (dx <= -radius) return 180;
  return (Math.acos(dx / radius) * 180) / Math.PI;
}

// Fraction (0..1) of the goal mouth that's still lit, given the keeper's
// position. 1 means fully open (no keeper, or shadow missing the goal).
export function openGoalFraction(ball, keeperPos) {
  const coverage = keeperPos ? goalCoverage(ball, keeperPos) : null;
  const openLength = openGoalSegments(coverage).reduce((sum, [a, b]) => sum + (b - a), 0);
  return openLength / (GOAL_BOTTOM - GOAL_TOP);
}
