import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PITCH, shotCone, goalCoverage, openGoalSegments } from './geometry.js';
import { createGrassTexture, createMarkingsTexture, MARKINGS_MARGIN } from './three/textures.js';
import { createPlayerMesh, createBallMesh, setCastShadow } from './three/players.js';
import { buildGoal } from './three/goal.js';
import { CENTER_X, CENTER_Z, toWorld } from './three/coords.js';

const TOKEN_COLOR = { keeper: 0x9b5de5, defender: 0xef476f, attacker: 0x3a86ff };
const TOKEN_LABEL = { keeper: 'GK', defender: 'D', attacker: 'A' };
const OPEN_COLOR = 0x22e07a;
const BLOCKED_COLOR = 0xff4d4d;

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

export function createThreeView(container, store) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1420);
  scene.fog = new THREE.Fog(0x0a1420, 45, 140);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 300);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  // --- lighting: soft overall ambience plus a moving light at the ball,
  // so the whole pitch stays readable but the "ball is a light source"
  // idea shows up as real, dynamic shadows. ---
  scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x142414, 0.32));
  const stadium = new THREE.DirectionalLight(0xfff6e0, 0.22);
  stadium.position.set(25, 55, 35);
  scene.add(stadium);

  const ballLight = new THREE.PointLight(0xffcf7a, 3, 35, 1.6);
  ballLight.castShadow = true;
  ballLight.shadow.mapSize.set(1024, 1024);
  ballLight.shadow.bias = -0.002;
  ballLight.position.set(0, 1.2, 0);
  scene.add(ballLight);

  // --- ground: grass with mow stripes, plus a markings overlay decal ---
  const groundW = PITCH.depth + MARKINGS_MARGIN * 2 + 16;
  const groundH = PITCH.width + MARKINGS_MARGIN * 2 + 16;
  const grassTex = createGrassTexture(renderer.capabilities.getMaxAnisotropy());
  grassTex.repeat.set(Math.max(4, Math.round(groundW / 9)), 1);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(groundW, groundH),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const markingsPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(PITCH.depth + MARKINGS_MARGIN * 2, PITCH.width + MARKINGS_MARGIN * 2),
    new THREE.MeshBasicMaterial({
      map: createMarkingsTexture(),
      transparent: true,
      depthWrite: false,
    })
  );
  markingsPlane.rotation.x = -Math.PI / 2;
  markingsPlane.position.y = 0.01;
  scene.add(markingsPlane);

  scene.add(buildGoal());

  const decalGroup = new THREE.Group();
  scene.add(decalGroup);

  const tokenMeshes = new Map();

  // --- camera modes ---
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 6;
  controls.maxDistance = 65;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;

  let mode = 'bird';
  function applyCameraMode(next) {
    mode = next;
    if (mode === 'bird') {
      camera.position.set(2, 32, 28);
      controls.target.set(-8, 0, 0);
      controls.enabled = true;
      controls.update();
    } else {
      controls.enabled = false;
    }
  }
  applyCameraMode('bird');

  function firstPersonUpdate() {
    const ball = store.state.tokens.find((t) => t.type === 'ball');
    if (!ball) return;
    const ballPos = toWorld(ball);
    if (mode === 'striker') {
      camera.position.set(ballPos.x, 1.6, ballPos.z);
      camera.lookAt(-CENTER_X, 1.1, 0);
    } else if (mode === 'keeper') {
      const keeper = store.state.tokens.find((t) => t.type === 'keeper');
      const pos = keeper ? toWorld(keeper) : { x: -CENTER_X + 1, z: 0 };
      camera.position.set(pos.x, 1.8, pos.z);
      camera.lookAt(ballPos.x, 0.9, ballPos.z);
    }
  }

  // --- live sync from store (no subscription needed — read fresh each frame) ---
  function syncTokens() {
    const seen = new Set();
    for (const t of store.state.tokens) {
      seen.add(t.id);
      let obj = tokenMeshes.get(t.id);
      if (!obj) {
        obj = t.type === 'ball' ? createBallMesh() : createPlayerMesh(TOKEN_COLOR[t.type], TOKEN_LABEL[t.type]);
        tokenMeshes.set(t.id, obj);
        scene.add(obj);
      }
      if (t.type === 'attacker') {
        setCastShadow(obj, store.state.shadowsOn && store.state.attackerShadowsOn);
      } else if (t.type === 'keeper' || t.type === 'defender') {
        setCastShadow(obj, store.state.shadowsOn);
      }
      const w = toWorld(t);
      obj.position.x = w.x;
      obj.position.z = w.z;
    }
    for (const [id, obj] of tokenMeshes) {
      if (!seen.has(id)) {
        scene.remove(obj);
        tokenMeshes.delete(id);
      }
    }
    const ball = store.state.tokens.find((t) => t.type === 'ball');
    if (ball) {
      const w = toWorld(ball);
      ballLight.position.set(w.x, 1.0, w.z);
    }
    // Mirrors the 2-D "Hide Shadows" reveal moment: go back to a flat,
    // neutrally-lit pitch with just the tokens on it.
    ballLight.visible = store.state.shadowsOn;
  }

  function groundTriangle(pts, color, opacity) {
    const positions = new Float32Array(9);
    pts.forEach((p, i) => {
      const w = toWorld(p);
      positions[i * 3] = w.x;
      positions[i * 3 + 1] = 0.03;
      positions[i * 3 + 2] = w.z;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex([0, 1, 2]);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    return new THREE.Mesh(geo, mat);
  }

  function goalGlow(top, bottom, color) {
    const a = toWorld({ x: 0, y: top });
    const b = toWorld({ x: 0, y: bottom });
    const height = 2.3;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.abs(b.z - a.z), height),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    mesh.position.set(a.x + 0.03, height / 2, (a.z + b.z) / 2);
    mesh.rotation.y = Math.PI / 2;
    return mesh;
  }

  function syncDecals() {
    while (decalGroup.children.length) {
      const child = decalGroup.children.pop();
      child.geometry.dispose();
      child.material.dispose();
    }
    if (!store.state.shadowsOn) return;
    const ball = store.state.tokens.find((t) => t.type === 'ball');
    if (!ball) return;
    decalGroup.add(groundTriangle(shotCone(ball), 0xffd54f, 0.32));

    const keeper = store.state.tokens.find((t) => t.type === 'keeper');
    const coverage = keeper ? goalCoverage(ball, keeper) : null;
    if (coverage) decalGroup.add(goalGlow(coverage[0], coverage[1], BLOCKED_COLOR));
    for (const [a, b] of openGoalSegments(coverage)) {
      decalGroup.add(goalGlow(a, b, OPEN_COLOR));
    }
  }

  // --- drag tokens directly in the 3-D bird's-eye view ---
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let draggingId = null;
  let draggingType = null;

  function setNdc(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function pickTokenId(e) {
    setNdc(e);
    raycaster.setFromCamera(ndc, camera);
    const entries = [...tokenMeshes.entries()];
    const hits = raycaster.intersectObjects(
      entries.map(([, obj]) => obj),
      true
    );
    if (!hits.length) return null;
    let obj = hits[0].object;
    const owns = (o) => entries.find(([, g]) => g === o);
    while (obj && !owns(obj)) obj = obj.parent;
    const found = obj && owns(obj);
    return found ? found[0] : null;
  }

  function pointerGroundPos(e) {
    setNdc(e);
    raycaster.setFromCamera(ndc, camera);
    const pt = new THREE.Vector3();
    raycaster.ray.intersectPlane(groundPlane, pt);
    return pt;
  }

  // Registered on window with capture so it runs before OrbitControls'
  // own pointerdown handler (which is bound directly to the canvas).
  function onPointerDownCapture(e) {
    if (mode !== 'bird' || e.target !== renderer.domElement) return;
    const id = pickTokenId(e);
    if (!id) return;
    const t = store.state.tokens.find((tok) => tok.id === id);
    draggingId = id;
    draggingType = t?.type;
    controls.enabled = false;
  }

  function onPointerMove(e) {
    if (!draggingId) return;
    const pt = pointerGroundPos(e);
    const px = clamp(pt.x + CENTER_X, 0, PITCH.depth);
    const py = clamp(pt.z + CENTER_Z, 0, PITCH.width);
    store.moveToken(draggingId, px, py);
  }

  function onPointerUp() {
    if (!draggingId) return;
    if (draggingType === 'ball') store.dropBall();
    draggingId = null;
    draggingType = null;
    if (mode === 'bird') controls.enabled = true;
  }

  window.addEventListener('pointerdown', onPointerDownCapture, true);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  // --- resize handling ---
  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  // --- render loop ---
  let active = false;
  let rafId = null;
  function loop() {
    if (!active) return;
    if (mode === 'bird') controls.update();
    else firstPersonUpdate();
    syncTokens();
    syncDecals();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  }

  return {
    setCameraMode(next) {
      applyCameraMode(next);
    },
    setActive(next) {
      active = next;
      if (active) {
        resize();
        if (!rafId) loop();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointerdown', onPointerDownCapture, true);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
    },
  };
}
