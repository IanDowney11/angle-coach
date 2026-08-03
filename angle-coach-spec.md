# Angle Coach — Product Spec (v0.2)

A PWA that lets a coach visually demonstrate angles in soccer — shot cones, keeper coverage, and pressing/channeling — by dragging players around a pitch on a tablet.

## 1. Purpose & audience

- **Primary user:** a youth coach, holding a tablet, demonstrating to kids in person (training session, halftime, classroom).
- **Learner:** kids roughly U7–U14 watching the screen. They don't operate it (v1).
- **Core insight to teach:** geometry made visible. No numbers, no jargon on screen — the shaded shapes _are_ the explanation. The coach supplies the words.

## 2. Core concept: the ball is a light source

One mental model powers everything: **the ball emits light; players cast shadows.**

- **Shot cone:** the triangle of light from the ball to the two goalposts. This is "what the striker can see of the goal."
- **Keeper coverage:** the shadow the keeper casts inside the shot cone. As the keeper advances toward the ball, their shadow widens and swallows the cone → the goal visibly "shrinks."
- **Pressure shadow (channeling):** any outfield defender casts a shadow away from the ball. Passing lanes inside the shadow are "closed"; the lit areas are where play is being _shown_. Drag a defender to one side of an attacker and the open side lights up — play down the line, play inside, play across.

Same math, same visual language, every scenario. Kids learn one idea and reuse it.

## 3. Mode: sandbox

Single free-place sandbox (no locked scenarios in v1).

- Coach places any mix of tokens anywhere on the pitch.
- Token types: **ball** (exactly one), **keeper** (0–1), **defenders**, **attackers**.
- Attackers don't cast shadows by default, but a toggle turns their shadows on when the demo calls for it.
- Everything drags live — all shading recalculates at 60fps while a finger is down.

### Preset starting layouts (nice-to-have, still sandbox)

Quick buttons that pre-place tokens, then everything stays fully draggable:

1. **1v1 with keeper** — the "come off your line" demo.
2. **Press the winger** — ball wide, one defender, show down-the-line vs inside.
3. **Empty pitch** — just the ball.

## 4. Visual rules

- **Pitch:** half pitch, landscape, goal at one end. Flat, high-contrast green with white line markings. (Full pitch is out of scope for v1 — every angle lesson fits in a half.)
- **Shot cone:** translucent warm tint (e.g. soft yellow) from ball to posts.
- **Covered goal / shadows:** cool dark tint (e.g. slate blue) at ~40% opacity. Where a shadow overlaps the shot cone, the cone visibly disappears.
- **Open goal segments:** the parts of the goal line still "lit" get a bright edge highlight — the kid's eye goes straight to "that's where you shoot."
- **No numbers anywhere.** No degrees, no percentages. Shapes only.
- **Tokens:** large circular discs (min 44 px touch target, drawn bigger — this is for a coach's thumb on a tablet held one-handed). Keeper in a distinct color; simple icons or letters (GK / D / A / ●) readable from a metre away.

## 5. Interaction model (coach on tablet)

- **Drag** any token; shading updates live.
- **Add players:** a small tray of token types; tap-to-add or drag onto pitch.
- **Remove:** drag a token into a **bin zone** (small corner target that highlights when a token is dragged near it).
- **Toggle shadows:** one button to switch all shading off/on — lets the coach ask "where should the keeper go?" _before_ revealing the answer. This is the key teaching interaction.
- **Toggle attacker shadows:** separate switch to make attackers cast shadows too (off by default) — useful for screening/blocking demos.
- **Reset:** return to last preset / clear.
- **No menus, no settings screens in v1.** Everything visible on one screen.
- Multi-touch: support dragging one token at a time is enough for v1.

## 6. Geometry (implementation notes)

- Players modeled as a **simple fixed-width line segment**, centered on the token, perpendicular to the line from the ball. One width for everyone in v1 — differentiated keeper reach (arm span, dive range) is deferred to a later version.
- **Shadow** = project rays from ball through the segment endpoints to the pitch/goal boundary → shaded quadrilateral.
- **Keeper coverage on goal** = intersection of keeper shadow with the goal line → the covered sub-segment of the goal mouth.
- Clip all shading to pitch bounds. Shot cone clipped against shadows (or simply draw shadows on top — visually equivalent and cheaper).
- All math is 2-D vector work; no physics engine needed.

## 7. Tech approach

- **Single-page PWA:** one HTML file + manifest + service worker. No backend, no accounts, no data stored beyond layout state.
- **Rendering:** SVG (simpler hit-testing and crisp lines) or Canvas (better perf with many shaded polys). Recommendation: **SVG first**; token counts are tiny (<15 elements).
- **Offline-first:** service worker caches everything; installable to home screen; works pitch-side with no signal.
- **Orientation:** designed landscape; show a "rotate your device" hint in portrait.
- **Targets:** iPad Safari and Android Chrome tablets as primary; works on phones but not optimized.

## 8. Future enhancements (in rough priority order)

1. **3D view with realistic players.** Replace flat discs with a 3D pitch and player models so kids can visualize the scene from a striker's or keeper's eye level, not just top-down. Likely Three.js; the 2-D geometry engine stays the source of truth and the 3D layer just renders it. A "camera: bird's-eye / striker's view / keeper's view" switch would be the payoff.
2. **Making space.** A mode where defenders automatically follow/mark their nearest attacker — the coach drags an attacker on a decoy run and kids watch the defender get pulled along, opening space behind. Teaches off-the-ball movement with the same drag-and-see language.
3. **Differentiated keeper reach** (arm span / dive width wider than outfield players).
4. Kid-operated mode with guided challenges ("move the keeper to cover the whole goal").
5. Numbers/percentage overlays as an optional "older kids" toggle.
6. Saving/sharing layouts, animation playback of a move.
7. Full pitch, offside line, multiple balls.
