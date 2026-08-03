# Angle Coach

A PWA that lets a coach visually demonstrate angles in soccer — shot cones, keeper coverage, and pressing/channeling — by dragging players around a pitch on a tablet.

The ball is a light source; every other player casts a shadow. Drag the keeper out to see the goal "shrink," or drag a defender to one side of an attacker to see which passing lane opens up. No numbers, no jargon — just shapes.

See [angle-coach-spec.md](./angle-coach-spec.md) for the full product spec.

## Local dev

```bash
npm install
npm run dev
```

Open the printed local URL on a tablet (or a desktop browser window widened to landscape) — best viewed in landscape orientation.

## Build

```bash
npm run build
npm run preview
```

## Stack

Vite + vanilla JS, SVG rendering, `vite-plugin-pwa` for the offline-first service worker and manifest. No backend, no accounts — everything lives in in-memory layout state.
