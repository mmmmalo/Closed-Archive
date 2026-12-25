import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from '../loaders/GLTFLoader.js';

const VICTIM_URL = new URL('./victim.glb', import.meta.url).href;

function aimBone(container, bones, name, childName, direction) {
  const bone = bones[name];
  const child = bones[childName];
  if (!bone || !child) return;
  container.updateMatrixWorld(true);
  const bonePos = new T.Vector3();
  const childPos = new T.Vector3();
  bone.getWorldPosition(bonePos);
  child.getWorldPosition(childPos);
  const current = childPos.sub(bonePos).normalize();
  const target = new T.Vector3(...direction).normalize();
  const delta = new T.Quaternion().setFromUnitVectors(current, target);
  const parentWorld = new T.Quaternion();
  bone.parent.getWorldQuaternion(parentWorld);
  const boneWorld = new T.Quaternion();
  bone.getWorldQuaternion(boneWorld);
  const nextWorld = delta.multiply(boneWorld);
  bone.quaternion.copy(parentWorld.invert().multiply(nextWorld));
  bone.updateMatrixWorld(true);
}

export async function loadVictimModel() {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(VICTIM_URL);
  const model = gltf.scene;
  model.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = true;
    node.frustumCulled = false;
    if (node.material) {
      node.material = node.material.clone();
      node.material.color?.set(0xd6d1c9);
      node.material.envMapIntensity = 0.9;
      node.material.roughness = Math.min(
        1,
        Math.max(0.55, node.material.roughness ?? 0.8),
      );
      node.material.metalness = Math.min(0.15, node.material.metalness ?? 0);
    }
  });

  const bones = {};
  model.traverse((node) => {
    if (node.isBone) bones[node.name] = node;
  });

  const container = new T.Group();
  container.name = 'VICTIM_MODEL';
  container.rotation.y = Math.PI / 2;
  container.scale.setScalar(0.95);
  container.add(model);
  container.updateMatrixWorld(true);

  aimBone(container, bones, 'LeftUpLeg', 'LeftLeg', [1, -0.05, 0.08]);
  aimBone(container, bones, 'LeftLeg', 'LeftFoot', [0.02, -1, 0.06]);
  aimBone(container, bones, 'LeftFoot', 'LeftToeBase', [0.75, -0.5, 0.08]);
  aimBone(container, bones, 'RightUpLeg', 'RightLeg', [1, -0.05, -0.08]);
  aimBone(container, bones, 'RightLeg', 'RightFoot', [0.02, -1, -0.06]);
  aimBone(container, bones, 'RightFoot', 'RightToeBase', [0.75, -0.5, -0.08]);
  aimBone(container, bones, 'Spine02', 'Spine01', [-0.62, 0.78, 0.04]);
  aimBone(container, bones, 'Spine01', 'Spine', [-0.8, 0.58, 0.08]);
  aimBone(container, bones, 'Spine', 'neck', [-0.66, 0.74, 0.12]);
  aimBone(container, bones, 'neck', 'Head', [0.06, 0.8, 0.58]);
  aimBone(container, bones, 'Head', 'head_end', [0.28, 0.7, 0.62]);
  aimBone(container, bones, 'LeftArm', 'LeftForeArm', [-0.1, -0.95, 0.28]);
  aimBone(container, bones, 'LeftForeArm', 'LeftHand', [0.35, -0.88, 0.25]);
  aimBone(container, bones, 'RightArm', 'RightForeArm', [0.05, -0.98, -0.15]);
  aimBone(container, bones, 'RightForeArm', 'RightHand', [0.25, -0.92, -0.12]);

  const hip = new T.Vector3();
  if (bones.Hips) {
    bones.Hips.getWorldPosition(hip);
    container.position.add(new T.Vector3(-0.04, 0.1, 0).sub(hip));
  }
  container.updateMatrixWorld(true);
  model.traverse((node) => {
    if (!node.isSkinnedMesh) return;
    node.skeleton?.update();
    node.computeBoundingBox?.();
    node.computeBoundingSphere?.();
  });
  return container;
}
