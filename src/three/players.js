import * as THREE from 'three';
import { createLabelTexture, createBallTexture } from './textures.js';

const SKIN_COLOR = 0xf1c27d;
const SHORTS_COLOR = 0xf4f4f4;
const BOOT_COLOR = 0x1a1a1a;

// A simple standing kit-and-body rig, built from primitives so the 3-D
// view reads as a person in a jersey rather than a colored capsule.
// Layout, bottom to top:
const BOOT_H = 0.05;
const SOCK_LEN = 0.24;
const SHORTS_LEN = 0.18;
const HIP_Y = BOOT_H + SOCK_LEN + SHORTS_LEN;
const TORSO_LEN = 0.42;
const SHOULDER_Y = HIP_Y + TORSO_LEN;
const HEAD_RADIUS = 0.14;
const LEG_SPACING = 0.11;
const SHOULDER_SPACING = 0.24;

function labelSprite(letter) {
  if (!letter) return null;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: createLabelTexture(letter), transparent: true, depthTest: true })
  );
  sprite.scale.set(0.85, 0.85, 1);
  sprite.position.y = SHOULDER_Y + HEAD_RADIUS * 2 + 0.35;
  return sprite;
}

function capsule(radius, length, material) {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 4, 8), material);
  mesh.castShadow = true;
  return mesh;
}

export function createPlayerMesh(color, letter) {
  const group = new THREE.Group();
  const jerseyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: SHORTS_COLOR, roughness: 0.75 });
  const skinMat = new THREE.MeshStandardMaterial({ color: SKIN_COLOR, roughness: 0.7 });
  const bootMat = new THREE.MeshStandardMaterial({ color: BOOT_COLOR, roughness: 0.5 });

  for (const side of [-1, 1]) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, BOOT_H, 0.24), bootMat);
    boot.position.set(side * LEG_SPACING, BOOT_H / 2, 0.02);
    boot.castShadow = true;
    group.add(boot);

    const sock = capsule(0.075, SOCK_LEN * 0.6, jerseyMat);
    sock.position.set(side * LEG_SPACING, BOOT_H + SOCK_LEN / 2, 0);
    group.add(sock);

    const shorts = capsule(0.095, SHORTS_LEN * 0.5, shortsMat);
    shorts.position.set(side * LEG_SPACING, BOOT_H + SOCK_LEN + SHORTS_LEN / 2, 0);
    group.add(shorts);

    const arm = capsule(0.055, 0.4, jerseyMat);
    arm.position.set(side * SHOULDER_SPACING, SHOULDER_Y - 0.28, 0);
    arm.rotation.z = side * 0.16;
    group.add(arm);
  }

  const torso = capsule(0.19, TORSO_LEN * 0.55, jerseyMat);
  torso.position.y = HIP_Y + TORSO_LEN / 2;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(HEAD_RADIUS, 16, 16), skinMat);
  head.position.y = SHOULDER_Y + 0.05 + HEAD_RADIUS;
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
