import {
  PITCH,
  GOAL_TOP,
  GOAL_BOTTOM,
  shotCone,
  shadowPolygon,
  goalCoverage,
  openGoalSegments,
} from './geometry.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MARGIN = 4;

export const BIN_CENTER = { x: PITCH.depth - 3.2, y: PITCH.width - 3.2 };
export const BIN_RADIUS = 2.4;

const TOKEN_STYLE = {
  ball: { r: 1.1, fill: '#fff8dc', stroke: '#b8860b', label: '' },
  keeper: { r: 1.9, fill: '#9b5de5', stroke: '#5e2ba8', label: 'GK' },
  defender: { r: 1.9, fill: '#ef476f', stroke: '#a3123f', label: 'D' },
  attacker: { r: 1.9, fill: '#3a86ff', stroke: '#0a4bb5', label: 'A' },
};

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

function polyPoints(poly) {
  return poly.map((p) => `${p.x},${p.y}`).join(' ');
}

export function createPitch(container) {
  const viewW = PITCH.depth + MARGIN * 2;
  const viewH = PITCH.width + MARGIN * 2;
  const svg = el('svg', {
    viewBox: `${-MARGIN} ${-MARGIN} ${viewW} ${viewH}`,
    preserveAspectRatio: 'xMidYMid meet',
    class: 'pitch-svg',
  });

  // Background behind the pitch (so the margin isn't transparent).
  svg.appendChild(
    el('rect', {
      x: -MARGIN,
      y: -MARGIN,
      width: viewW,
      height: viewH,
      fill: '#1e7a3d',
    })
  );

  const staticLayer = el('g', { class: 'pitch-static' });
  drawPitchMarkings(staticLayer);
  svg.appendChild(staticLayer);

  const shadeLayer = el('g', { class: 'shade-layer' });
  const goalLayer = el('g', { class: 'goal-layer' });
  const binLayer = el('g', { class: 'bin-layer' });
  const tokenLayer = el('g', { class: 'token-layer' });
  binLayer.appendChild(
    el('circle', {
      class: 'bin-target',
      cx: BIN_CENTER.x,
      cy: BIN_CENTER.y,
      r: BIN_RADIUS,
      fill: '#000',
      opacity: 0.18,
      stroke: '#fff',
      'stroke-width': 0.15,
      'stroke-dasharray': '0.5 0.4',
    })
  );
  const binIcon = el('text', {
    x: BIN_CENTER.x,
    y: BIN_CENTER.y,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    'font-size': 1.8,
    opacity: 0.7,
  });
  binIcon.textContent = '✖';
  binLayer.appendChild(binIcon);
  svg.appendChild(shadeLayer);
  svg.appendChild(goalLayer);
  svg.appendChild(binLayer);
  svg.appendChild(tokenLayer);

  container.appendChild(svg);
  return { svg, shadeLayer, goalLayer, tokenLayer, binLayer };
}

function drawPitchMarkings(layer) {
  const lineAttrs = { fill: 'none', stroke: '#ffffff', 'stroke-width': 0.18, opacity: 0.9 };

  layer.appendChild(
    el('rect', { x: 0, y: 0, width: PITCH.depth, height: PITCH.width, ...lineAttrs })
  );

  // Halfway line (right edge of our half) + halfway circle bulge.
  layer.appendChild(
    el('line', { x1: PITCH.depth, y1: 0, x2: PITCH.depth, y2: PITCH.width, ...lineAttrs })
  );
  layer.appendChild(
    el('path', {
      d: describeArc(
        PITCH.depth,
        PITCH.width / 2,
        PITCH.centerCircleRadius,
        90,
        270
      ),
      ...lineAttrs,
    })
  );

  // Penalty box.
  const pbTop = PITCH.width / 2 - PITCH.penaltyBoxWidth / 2;
  layer.appendChild(
    el('rect', {
      x: 0,
      y: pbTop,
      width: PITCH.penaltyBoxDepth,
      height: PITCH.penaltyBoxWidth,
      ...lineAttrs,
    })
  );

  // Six-yard box.
  const syTop = PITCH.width / 2 - PITCH.sixYardWidth / 2;
  layer.appendChild(
    el('rect', {
      x: 0,
      y: syTop,
      width: PITCH.sixYardDepth,
      height: PITCH.sixYardWidth,
      ...lineAttrs,
    })
  );

  // Penalty spot + arc (the "D").
  layer.appendChild(
    el('circle', { cx: PITCH.penaltySpotX, cy: PITCH.width / 2, r: 0.3, fill: '#fff' })
  );
  const arcStart = arcHalfAngle(PITCH.penaltyBoxDepth - PITCH.penaltySpotX, PITCH.centerCircleRadius);
  layer.appendChild(
    el('path', {
      d: describeArc(
        PITCH.penaltySpotX,
        PITCH.width / 2,
        PITCH.centerCircleRadius,
        -arcStart,
        arcStart
      ),
      ...lineAttrs,
    })
  );

  // Goal mouth + net hint.
  layer.appendChild(
    el('line', { x1: 0, y1: GOAL_TOP, x2: 0, y2: GOAL_BOTTOM, stroke: '#fff', 'stroke-width': 0.5 })
  );
  layer.appendChild(
    el('rect', {
      x: -1.8,
      y: GOAL_TOP,
      width: 1.8,
      height: GOAL_BOTTOM - GOAL_TOP,
      fill: 'none',
      stroke: '#ffffff',
      'stroke-width': 0.15,
      opacity: 0.6,
    })
  );
}

// Half-angle (degrees, from the +x axis) at which a circle of `radius`
// crosses a vertical line `dx` away from its center — used to trim the
// penalty arc to the portion outside the box.
function arcHalfAngle(dx, radius) {
  if (dx >= radius) return 0;
  if (dx <= -radius) return 180;
  return (Math.acos(dx / radius) * 180) / Math.PI;
}

function polarPoint(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarPoint(cx, cy, r, startAngle);
  const end = polarPoint(cx, cy, r, endAngle);
  const largeArc = endAngle - startAngle <= 180 ? 0 : 1;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

export function renderState(layers, state, boundsRect) {
  const { shadeLayer, goalLayer, tokenLayer } = layers;
  shadeLayer.replaceChildren();
  goalLayer.replaceChildren();
  tokenLayer.replaceChildren();

  const ball = state.tokens.find((t) => t.type === 'ball');
  if (!ball) return;

  if (state.shadowsOn) {
    // Shot cone underneath everything.
    shadeLayer.appendChild(
      el('polygon', {
        points: polyPoints(shotCone(ball)),
        fill: '#ffd54f',
        opacity: 0.35,
      })
    );

    // Shadows on top of the cone (equivalent to clipping, cheaper to draw).
    for (const t of state.tokens) {
      if (t.type === 'ball') continue;
      if (t.type === 'attacker' && !state.attackerShadowsOn) continue;
      const poly = shadowPolygon(ball, t);
      shadeLayer.appendChild(
        el('polygon', {
          points: polyPoints(poly),
          fill: '#2b3a67',
          opacity: 0.4,
        })
      );
    }

    // Open goal highlight, only meaningful once a keeper is on the pitch.
    const keeper = state.tokens.find((t) => t.type === 'keeper');
    if (keeper) {
      const coverage = goalCoverage(ball, keeper);
      const open = openGoalSegments(coverage);
      for (const [top, bottom] of open) {
        goalLayer.appendChild(
          el('line', {
            x1: 0.02,
            y1: top,
            x2: 0.02,
            y2: bottom,
            stroke: '#ffffff',
            'stroke-width': 0.6,
            opacity: 0.5,
          })
        );
        goalLayer.appendChild(
          el('line', {
            x1: 0.02,
            y1: top,
            x2: 0.02,
            y2: bottom,
            stroke: '#fffde7',
            'stroke-width': 0.28,
          })
        );
      }
    }
  }

  // The ball renders last (on top) so it never gets lost under a
  // larger, overlapping attacker disc.
  const drawOrder = [...state.tokens].sort(
    (a, b) => (a.type === 'ball' ? 1 : 0) - (b.type === 'ball' ? 1 : 0)
  );
  for (const t of drawOrder) {
    tokenLayer.appendChild(renderToken(t));
  }
}

function renderToken(t) {
  const style = TOKEN_STYLE[t.type];
  const g = el('g', {
    class: 'token',
    'data-id': t.id,
    'data-type': t.type,
    transform: `translate(${t.x} ${t.y})`,
  });
  g.appendChild(el('circle', { r: style.r, fill: style.fill, stroke: style.stroke, 'stroke-width': 0.2 }));
  if (style.label) {
    const text = el('text', {
      x: 0,
      y: 0,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      'font-size': style.r,
      'font-weight': '700',
      fill: '#1a1a1a',
    });
    text.textContent = style.label;
    g.appendChild(text);
  }
  return g;
}
