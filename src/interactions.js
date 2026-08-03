import { PITCH } from './geometry.js';
import { BIN_CENTER, BIN_RADIUS } from './render.js';

function clientToSvgPoint(svg, clientX, clientY) {
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };
  const p = pt.matrixTransform(ctm.inverse());
  return { x: p.x, y: p.y };
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function distToBin(p) {
  return Math.hypot(p.x - BIN_CENTER.x, p.y - BIN_CENTER.y);
}

export function setupDragging(svg, store) {
  let draggingId = null;
  let draggingType = null;
  const binTarget = () => svg.querySelector('.bin-target');

  const onPointerDown = (e) => {
    const tokenEl = e.target.closest('.token');
    if (!tokenEl) return;
    draggingId = tokenEl.getAttribute('data-id');
    draggingType = tokenEl.getAttribute('data-type');
    tokenEl.setPointerCapture(e.pointerId);
    e.preventDefault();
  };

  const onPointerMove = (e) => {
    if (!draggingId) return;
    const p = clientToSvgPoint(svg, e.clientX, e.clientY);
    const x = clamp(p.x, 0, PITCH.depth);
    const y = clamp(p.y, 0, PITCH.width);
    store.moveToken(draggingId, x, y);

    if (draggingType !== 'ball') {
      const bin = binTarget();
      if (bin) bin.classList.toggle('bin-armed', distToBin(p) < BIN_RADIUS * 1.4);
    }
  };

  const onPointerUp = (e) => {
    if (!draggingId) return;
    if (draggingType === 'ball') {
      store.dropBall();
    } else {
      const p = clientToSvgPoint(svg, e.clientX, e.clientY);
      if (distToBin(p) < BIN_RADIUS) store.removeToken(draggingId);
    }
    draggingId = null;
    draggingType = null;
    const bin = binTarget();
    if (bin) bin.classList.remove('bin-armed');
  };

  svg.addEventListener('pointerdown', onPointerDown);
  svg.addEventListener('pointermove', onPointerMove);
  svg.addEventListener('pointerup', onPointerUp);
  svg.addEventListener('pointercancel', onPointerUp);
}
