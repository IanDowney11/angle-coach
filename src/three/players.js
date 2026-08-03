import * as THREE from 'three';
import { createLabelTexture, createBallTexture } from './textures.js';

const BODY_RADIUS = 0.24;
const BODY_LENGTH = 0.95;
const SKIN_COLOR = 0xf1c27d;

function labelSprite(letter) {
  if (!letter) return null;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: createLabelTexture(letter), transparent: true, depthTest: true })
  );
  sprite.scale.set(0.85, 0.85, 1);
  sprite.position.y = 2.05;
  return sprite;
}

export function createPlayerMesh(color, letter) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(BODY_RADIUS, BODY_LENGTH, 4, 10),
    new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05 })
  );
  body.position.y = BODY_RADIUS + BODY_LENGTH / 2;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 16),
    new THREE.MeshStandardMaterial({ color: SKIN_COLOR, roughness: 0.7 })
  );
  head.position.y = BODY_RADIUS + BODY_LENGTH + 0.16 - 0.04;
  head.castShadow = true;
  group.add(head);

  const sprite = labelSprite(letter);
  if (sprite) group.add(sprite);

  return group;
}

export function setCastShadow(group, value) {
  group.traverse((obj) => {
    if (obj.isMesh) obj.castShadow = value;
  });
}

let ballTexture = null;
export function createBallMesh() {
  if (!ballTexture) ballTexture = createBallTexture();
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 24, 24),
    new THREE.MeshStandardMaterial({ map: ballTexture, roughness: 0.4, metalness: 0.05 })
  );
  mesh.position.y = 0.12;
  // The light lives at the ball, so letting it cast its own shadow just
  // produces self-shadowing artifacts.
  mesh.castShadow = false;
  return mesh;
}
