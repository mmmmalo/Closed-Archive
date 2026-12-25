import * as T from '../car/vendor/three.module.min.js';
import { GLTFLoader } from '../loaders/GLTFLoader.js';

const VICTIM_URLS = {
  zhou: new URL('./victim-zhou.glb', import.meta.url).href,
  shao: new URL('./victim-shao.glb', import.meta.url).href,
  he: new URL('./victim-he.glb', import.meta.url).href,
  lu: new URL('./victim-lu.glb', import.meta.url).href,
};

const BONE_ALIASES = {
  hips: ['Hips', 'hips', 'Root'],
  spine2: ['Spine02', 'Spine2', 'Spine_02', 'Spine'],
  spine1: ['Spine01', 'Spine1', 'Spine_01', 'Chest'],
  spine: ['Spine', 'spine', 'Chest'],
  neck: ['neck', 'Neck'],
  head: ['Head', 'head'],
  headFront: ['headfront', 'HeadFront', 'head_front'],
  leftUpLeg: ['LeftUpLeg', 'LeftUpperLeg', 'Left_UpLeg', 'UpperLeg_L'],
  leftLeg: ['LeftLeg', 'LeftLowerLeg', 'Left_Leg', 'LowerLeg_L'],
  leftFoot: ['LeftFoot', 'Left_Foot', 'Foot_L'],
  leftToe: ['LeftToeBase', 'LeftToe', 'Left_ToeBase', 'ToeBase_L'],
  rightUpLeg: ['RightUpLeg', 'RightUpperLeg', 'Right_UpLeg', 'UpperLeg_R'],
  rightLeg: ['RightLeg', 'RightLowerLeg', 'Right_Leg', 'LowerLeg_R'],
  rightFoot: ['RightFoot', 'Right_Foot', 'Foot_R'],
  rightToe: ['RightToeBase', 'RightToe', 'Right_ToeBase', 'ToeBase_R'],
  leftArm: ['LeftArm', 'LeftUpperArm', 'Left_UpperArm', 'UpperArm_L'],
  leftForeArm: ['LeftForeArm', 'LeftLowerArm', 'Left_ForeArm', 'LowerArm_L'],
  leftHand: ['LeftHand', 'Hand_L'],
  rightArm: ['RightArm', 'RightUpperArm', 'Right_UpperArm', 'UpperArm_R'],
  rightForeArm: ['RightForeArm', 'RightLowerArm', 'Right_ForeArm', 'LowerArm_R'],
  rightHand: ['RightHand', 'Hand_R'],
};

const DEG = Math.PI / 180;

function collectRoles(bones) {
  const roles = {};
  for (const [role, names] of Object.entries(BONE_ALIASES)) {
    for (const name of names) {
      if (bones[name]) {
        roles[role] = bones[name];
        break;
      }
    }
  }
  return roles;
}

function aim(poseRoot, roles, parentRole, childRole, direction) {
  const parent = roles[parentRole];
  const child = roles[childRole];
  if (!parent || !child) return;
  poseRoot.updateMatrixWorld(true);
  const from = new T.Vector3();
  const to = new T.Vector3();
  parent.getWorldPosition(from);
  child.getWorldPosition(to);
  const current = to.clone().sub(from);
  if (current.lengthSq() < 1e-8) return;
  current.normalize();
  const target = new T.Vector3(direction[0], direction[1], direction[2]);
  if (target.lengthSq() < 1e-8) return;
  target.normalize();
  const delta = new T.Quaternion().setFromUnitVectors(current, target);
  const parentWorld = new T.Quaternion();
  parent.parent.getWorldQuaternion(parentWorld);
  const boneWorld = new T.Quaternion();
  parent.getWorldQuaternion(boneWorld);
  const nextWorld = delta.multiply(boneWorld);
  parent.quaternion.copy(parentWorld.invert().multiply(nextWorld));
  parent.updateMatrixWorld(true);
}

function prepareMaterials(model, tint) {
  model.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = true;
    node.frustumCulled = false;
    if (node.material) {
      node.material = node.material.clone();
      if (tint) node.material.color?.set(tint);
      node.material.envMapIntensity = 0.85;
      node.material.roughness = Math.min(
        1,
        Math.max(0.58, node.material.roughness ?? 0.82),
      );
      node.material.metalness = Math.min(0.12, node.material.metalness ?? 0);
      node.material.needsUpdate = true;
    }
  });
}

function poseLying(poseRoot, roles, pose) {
  const hips = roles.hips;
  if (!hips) return;
  poseRoot.updateMatrixWorld(true);
  const hipPos = new T.Vector3();
  hips.getWorldPosition(hipPos);
  const leftLegPos = new T.Vector3();
  if (roles.leftUpLeg) roles.leftUpLeg.getWorldPosition(leftLegPos);
  const legSign = Math.sign(leftLegPos.x - hipPos.x) || 1;
  const leftArmPos = new T.Vector3();
  if (roles.leftArm) roles.leftArm.getWorldPosition(leftArmPos);
  const armSign = Math.sign(leftArmPos.x - hipPos.x) || legSign;
  const rightSign = -legSign;

  const side = pose === 'side';
  const armForward = side ? 0.34 : 0.03;
  aim(poseRoot, roles, 'leftArm', 'leftForeArm', [
    armSign * 0.2,
    -0.97,
    armForward,
  ]);
  aim(poseRoot, roles, 'leftForeArm', 'leftHand', [
    armSign * 0.09,
    -0.99,
    armForward * 0.6,
  ]);
  aim(poseRoot, roles, 'rightArm', 'rightForeArm', [
    rightSign * 0.2,
    -0.97,
    armForward,
  ]);
  aim(poseRoot, roles, 'rightForeArm', 'rightHand', [
    rightSign * 0.09,
    -0.99,
    armForward * 0.6,
  ]);

  if (side) {
    aim(poseRoot, roles, 'leftUpLeg', 'leftLeg', [
      legSign * 0.08,
      -0.82,
      0.56,
    ]);
    aim(poseRoot, roles, 'leftLeg', 'leftFoot', [
      legSign * 0.02,
      -0.97,
      -0.2,
    ]);
    aim(poseRoot, roles, 'rightUpLeg', 'rightLeg', [
      rightSign * 0.08,
      -0.9,
      0.42,
    ]);
    aim(poseRoot, roles, 'rightLeg', 'rightFoot', [
      rightSign * 0.02,
      -0.99,
      -0.08,
    ]);
  } else {
    aim(poseRoot, roles, 'leftUpLeg', 'leftLeg', [
      legSign * 0.07,
      -0.995,
      0.02,
    ]);
    aim(poseRoot, roles, 'leftLeg', 'leftFoot', [
      legSign * 0.04,
      -0.995,
      0.05,
    ]);
    aim(poseRoot, roles, 'rightUpLeg', 'rightLeg', [
      rightSign * 0.07,
      -0.995,
      0.02,
    ]);
    aim(poseRoot, roles, 'rightLeg', 'rightFoot', [
      rightSign * 0.04,
      -0.995,
      0.05,
    ]);
  }

  aim(poseRoot, roles, 'neck', 'head', [
    legSign * (side ? 0.1 : 0.22),
    0.97,
    0.04,
  ]);
}

function refreshSkinnedBounds(root) {
  root.updateMatrixWorld(true);
  root.traverse((node) => {
    if (!node.isSkinnedMesh) return;
    node.skeleton?.update();
    node.computeBoundingBox?.();
    node.computeBoundingSphere?.();
  });
}

function poseSeated(poseRoot, roles) {
  const hips = roles.hips;
  if (!hips) return;
  poseRoot.updateMatrixWorld(true);
  const hipPos = new T.Vector3();
  hips.getWorldPosition(hipPos);
  const leftLegPos = new T.Vector3();
  if (roles.leftUpLeg) roles.leftUpLeg.getWorldPosition(leftLegPos);
  const legSign = Math.sign(leftLegPos.x - hipPos.x) || 1;
  const rightSign = -legSign;

  aim(poseRoot, roles, 'leftUpLeg', 'leftLeg', [
    legSign * 0.05,
    -0.06,
    0.998,
  ]);
  aim(poseRoot, roles, 'leftLeg', 'leftFoot', [legSign * 0.02, -0.64, 0.77]);
  aim(poseRoot, roles, 'leftFoot', 'leftToe', [legSign * 0.03, -0.12, 0.99]);
  aim(poseRoot, roles, 'rightUpLeg', 'rightLeg', [
    rightSign * 0.05,
    -0.06,
    0.998,
  ]);
  aim(poseRoot, roles, 'rightLeg', 'rightFoot', [rightSign * 0.02, -0.64, 0.77]);
  aim(poseRoot, roles, 'rightFoot', 'rightToe', [rightSign * 0.03, -0.12, 0.99]);

  aim(poseRoot, roles, 'spine2', 'spine1', [0, 0.98, -0.18]);
  aim(poseRoot, roles, 'spine1', 'spine', [0, 0.96, -0.26]);
  aim(poseRoot, roles, 'spine', 'neck', [0, 0.94, -0.33]);
  aim(poseRoot, roles, 'neck', 'head', [legSign * 0.42, 0.86, 0.12]);
  aim(poseRoot, roles, 'head', 'headFront', [legSign * 0.55, 0.76, 0.22]);

  aim(poseRoot, roles, 'leftArm', 'leftForeArm', [
    legSign * 0.18,
    -0.95,
    -0.08,
  ]);
  aim(poseRoot, roles, 'leftForeArm', 'leftHand', [
    legSign * 0.12,
    -0.97,
    0.12,
  ]);
  aim(poseRoot, roles, 'rightArm', 'rightForeArm', [
    rightSign * 0.18,
    -0.95,
    -0.08,
  ]);
  aim(poseRoot, roles, 'rightForeArm', 'rightHand', [
    rightSign * 0.12,
    -0.97,
    0.12,
  ]);
}

function makeBloodMesh(blood) {
  if (!blood) return null;
  const size = Array.isArray(blood.size) ? blood.size : [0.3, 0.3, 0.012];
  let geometry;
  if (blood.shape === 'box') {
    geometry = new T.BoxGeometry(size[0] ?? 0.3, size[1] ?? 0.012, size[2] ?? 0.3);
  } else {
    geometry = new T.CylinderGeometry(
      size[0] ?? 0.3,
      size[1] ?? size[0] ?? 0.3,
      size[2] ?? 0.012,
      28,
    );
  }
  const material = new T.MeshStandardMaterial({
    color: new T.Color(blood.color || '#4a0d0d'),
    roughness: 0.82,
    metalness: 0.02,
    transparent: true,
    opacity: typeof blood.opacity === 'number' ? blood.opacity : 0.9,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const mesh = new T.Mesh(geometry, material);
  if (Array.isArray(blood.position)) mesh.position.fromArray(blood.position);
  if (Array.isArray(blood.rotation)) {
    mesh.rotation.set(
      (blood.rotation[0] ?? 0) * DEG,
      (blood.rotation[1] ?? 0) * DEG,
      (blood.rotation[2] ?? 0) * DEG,
    );
  }
  mesh.receiveShadow = true;
  mesh.renderOrder = 2;
  return mesh;
}

function centerLying(carrier) {
  carrier.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(carrier);
  if (box.isEmpty()) return;
  const center = box.getCenter(new T.Vector3());
  carrier.position.x -= center.x;
  carrier.position.z -= center.z;
  carrier.position.y -= box.min.y;
  carrier.updateMatrixWorld(true);
}

function anchorSeated(seated, roles) {
  seated.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(seated);
  const hips = roles.hips;
  const hipPos = new T.Vector3();
  if (hips) hips.getWorldPosition(hipPos);
  if (!box.isEmpty()) {
    seated.position.x -= hipPos.x;
    seated.position.z -= hipPos.z;
    seated.position.y -= box.min.y;
  }
  seated.updateMatrixWorld(true);
}

export function buildSceneVictim(model, config) {
  prepareMaterials(model, config.tint);

  const bones = {};
  model.traverse((node) => {
    if (node.isBone) bones[node.name] = node;
  });
  const roles = collectRoles(bones);

  const poseRoot = new T.Group();
  poseRoot.add(model);
  if (typeof config.scale === 'number' && config.scale > 0) {
    poseRoot.scale.setScalar(config.scale);
  }
  poseRoot.updateMatrixWorld(true);

  if (config.pose === 'seated') {
    poseSeated(poseRoot, roles);
  } else {
    poseLying(poseRoot, roles, config.pose);
  }
  poseRoot.updateMatrixWorld(true);

  const anchor = new T.Group();
  anchor.name = 'VICTIM_MODEL';
  refreshSkinnedBounds(poseRoot);
  let carrier;
  if (config.pose === 'seated') {
    carrier = poseRoot;
    anchorSeated(carrier, roles);
  } else {
    const lay = new T.Group();
    const frontZ = new T.Vector3();
    if (roles.head && roles.headFront) {
      roles.head.getWorldPosition(frontZ);
      const headFront = new T.Vector3();
      roles.headFront.getWorldPosition(headFront);
      frontZ.copy(headFront).sub(frontZ);
    }
    const facingFront = frontZ.z < 0 ? -1 : 1;
    lay.rotation.x = facingFront > 0 ? -Math.PI / 2 : Math.PI / 2;
    lay.add(poseRoot);
    const roll = config.pose === 'side' ? (config.roll ?? 72) : 0;
    if (roll !== 0) {
      carrier = new T.Group();
      carrier.rotation.z = roll * DEG;
      carrier.add(lay);
    } else {
      carrier = lay;
    }
    if (facingFront < 0) {
      const yawFix = new T.Group();
      yawFix.rotation.y = Math.PI;
      yawFix.add(carrier);
      carrier = yawFix;
    }
    centerLying(carrier);
  }

  if (Array.isArray(config.rotation)) {
    anchor.rotation.set(
      (config.rotation[0] ?? 0) * DEG,
      (config.rotation[1] ?? 0) * DEG,
      (config.rotation[2] ?? 0) * DEG,
    );
  }
  anchor.add(carrier);

  const blood = makeBloodMesh(config.blood);
  if (blood) {
    const bloodHolder = new T.Group();
    bloodHolder.add(blood);
    anchor.add(bloodHolder);
  }

  refreshSkinnedBounds(anchor);
  return anchor;
}

export async function loadSceneVictim(config) {
  if (!config || !VICTIM_URLS[config.kind]) {
    throw new Error(`未知识别的人物模型：${config?.kind ?? 'unknown'}`);
  }
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(VICTIM_URLS[config.kind]);
  return buildSceneVictim(gltf.scene, config);
}
