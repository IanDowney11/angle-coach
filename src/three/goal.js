import * as THREE from 'three';
import { GOAL_TOP, GOAL_BOTTOM } from '../geometry.js';
import { toWorld } from './coords.js';
import { createNetTexture } from './textures.js';

const GOAL_HEIGHT = 2.4;
const GOAL_DEPTH = 1.4; // how far the net sits behind the goal line
const POST_RADIUS = 0.06;

function quad(a, b, c, d, material) {
  const positions = new Float32Array([
    a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z,
    a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const uv = new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

export function buildGoal() {
  const group = new THREE.Group();

  const front = toWorld({ x: 0, y: GOAL_TOP });
  const frontBottom = toWorld({ x: 0, y: GOAL_BOTTOM });
  const postX = front.x;
  const backX = postX - GOAL_DEPTH;
  const topZ = front.z;
  const bottomZ = frontBottom.z;

  const postMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.4 });

  const postGeo = new THREE.CylinderGeometry(POST_RADIUS, POST_RADIUS, GOAL_HEIGHT, 12);
  const postLeft = new THREE.Mesh(postGeo, postMat);
  postLeft.position.set(postX, GOAL_HEIGHT / 2, topZ);
  postLeft.castShadow = true;
  const postRight = new THREE.Mesh(postGeo, postMat);
  postRight.position.set(postX, GOAL_HEIGHT / 2, bottomZ);
  postRight.castShadow = true;

  const barGeo = new THREE.CylinderGeometry(POST_RADIUS, POST_RADIUS, bottomZ - topZ, 12);
  const bar = new THREE.Mesh(barGeo, postMat);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(postX, GOAL_HEIGHT, (topZ + bottomZ) / 2);
  bar.castShadow = true;

  // Back support posts (angled struts from the base of each front post
  // down to the ground behind), just enough to read as a real goal frame.
  const strutGeo = new THREE.CylinderGeometry(POST_RADIUS * 0.7, POST_RADIUS * 0.7, GOAL_DEPTH * 1.05, 8);
  const strutLeft = new THREE.Mesh(strutGeo, postMat);
  strutLeft.position.set((postX + backX) / 2, 0.02, topZ);
  strutLeft.rotation.z = Math.PI / 2;
  const strutRight = new THREE.Mesh(strutGeo, postMat);
  strutRight.position.set((postX + backX) / 2, 0.02, bottomZ);
  strutRight.rotation.z = Math.PI / 2;

  group.add(postLeft, postRight, bar, strutLeft, strutRight);

  const netTex = createNetTexture();
  const netMat = new THREE.MeshBasicMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const backTopLeft = { x: backX, y: GOAL_HEIGHT, z: topZ };
  const backTopRight = { x: backX, y: GOAL_HEIGHT, z: bottomZ };
  const backBottomLeft = { x: backX, y: 0, z: topZ };
  const backBottomRight = { x: backX, y: 0, z: bottomZ };
  const frontTopLeft = { x: postX, y: GOAL_HEIGHT, z: topZ };
  const frontTopRight = { x: postX, y: GOAL_HEIGHT, z: bottomZ };
  const frontBottomLeft = { x: postX, y: 0, z: topZ };
  const frontBottomRight = { x: postX, y: 0, z: bottomZ };

  // Back panel.
  group.add(quad(backBottomLeft, backBottomRight, backTopRight, backTopLeft, netMat));
  // Side panels (front post down to the back corner).
  group.add(quad(frontBottomLeft, backBottomLeft, backTopLeft, frontTopLeft, netMat));
  group.add(quad(backBottomRight, frontBottomRight, frontTopRight, backTopRight, netMat));
  // Top panel (crossbar sloping back to the top of the net).
  group.add(quad(frontTopLeft, frontTopRight, backTopRight, backTopLeft, netMat));

  return group;
}
