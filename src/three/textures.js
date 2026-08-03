import * as THREE from 'three';
import { PITCH, GOAL_TOP, GOAL_BOTTOM, arcHalfAngle } from '../geometry.js';

// The same 4-unit border the 2-D SVG draws around the pitch, so the 3-D
// markings overlay lines up exactly with the ground plane it sits on.
export const MARKINGS_MARGIN = 4;

export function createGrassTexture(maxAnisotropy = 4) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const bands = 4;
  const bandWidth = size / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e46' : '#278a3c';
    ctx.fillRect(i * bandWidth, 0, bandWidth, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

export function createNetTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  const step = size / 6;
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) {
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, size);
    ctx.moveTo(0, i * step);
    ctx.lineTo(size, i * step);
  }
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const labelCache = new Map();
export function createLabelTexture(letter) {
  if (labelCache.has(letter)) return labelCache.get(letter);
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(10,14,18,0.78)';
  roundRect(ctx, 6, 30, size - 12, size - 60, 20);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 60px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, size / 2, size / 2 + 2);
  const tex = new THREE.CanvasTexture(canvas);
  labelCache.set(letter, tex);
  return tex;
}

function drawPentagon(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * ((2 * Math.PI) / 5);
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

// A classic pentagon-spot pattern, positioned at icosahedron vertex
// directions and projected onto an equirectangular UV map.
export function createBallTexture() {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f4f4ef';
  ctx.fillRect(0, 0, w, h);

  const t = (1 + Math.sqrt(5)) / 2;
  const raw = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ];
  ctx.fillStyle = '#1c1c1c';
  for (const [x, y, z] of raw) {
    const len = Math.hypot(x, y, z);
    const [nx, ny, nz] = [x / len, y / len, z / len];
    const lon = Math.atan2(nz, nx);
    const lat = Math.asin(ny);
    const u = (lon / (2 * Math.PI) + 0.5) * w;
    const v = (0.5 - lat / Math.PI) * h;
    for (const du of [-w, 0, w]) drawPentagon(ctx, u + du, v, 16);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// Pitch line markings (touchlines, boxes, arcs) rasterized at a fixed
// pixels-per-metre scale, to sit as a transparent overlay on the grass —
// mirrors src/render.js's SVG markings so both views agree exactly.
export function createMarkingsTexture() {
  const scale = 24;
  const w = (PITCH.depth + MARKINGS_MARGIN * 2) * scale;
  const h = (PITCH.width + MARKINGS_MARGIN * 2) * scale;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 0.18 * scale;
  const X = (px) => (px + MARKINGS_MARGIN) * scale;
  const Y = (py) => (py + MARKINGS_MARGIN) * scale;

  ctx.strokeRect(X(0), Y(0), PITCH.depth * scale, PITCH.width * scale);

  ctx.beginPath();
  ctx.moveTo(X(PITCH.depth), Y(0));
  ctx.lineTo(X(PITCH.depth), Y(PITCH.width));
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(X(PITCH.depth), Y(PITCH.width / 2), PITCH.centerCircleRadius * scale, (90 * Math.PI) / 180, (270 * Math.PI) / 180);
  ctx.stroke();

  const pbTop = PITCH.width / 2 - PITCH.penaltyBoxWidth / 2;
  ctx.strokeRect(X(0), Y(pbTop), PITCH.penaltyBoxDepth * scale, PITCH.penaltyBoxWidth * scale);

  const syTop = PITCH.width / 2 - PITCH.sixYardWidth / 2;
  ctx.strokeRect(X(0), Y(syTop), PITCH.sixYardDepth * scale, PITCH.sixYardWidth * scale);

  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(X(PITCH.penaltySpotX), Y(PITCH.width / 2), 0.3 * scale, 0, Math.PI * 2);
  ctx.fill();

  const arcHalf = arcHalfAngle(PITCH.penaltyBoxDepth - PITCH.penaltySpotX, PITCH.centerCircleRadius);
  ctx.beginPath();
  ctx.arc(
    X(PITCH.penaltySpotX),
    Y(PITCH.width / 2),
    PITCH.centerCircleRadius * scale,
    (-arcHalf * Math.PI) / 180,
    (arcHalf * Math.PI) / 180
  );
  ctx.stroke();

  ctx.lineWidth = 0.5 * scale;
  ctx.beginPath();
  ctx.moveTo(X(0), Y(GOAL_TOP));
  ctx.lineTo(X(0), Y(GOAL_BOTTOM));
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}
