import * as T from './vendor/three.module.min.js';

import steelDiff from '../textures/blue_metal_plate_diff.jpg';
import steelRough from '../textures/blue_metal_plate_rough.jpg';
import steelNor from '../textures/blue_metal_plate_nor.jpg';
import industrialDiff from '../textures/metal_plate_02_diff.jpg';
import industrialRough from '../textures/metal_plate_02_rough.jpg';
import industrialNor from '../textures/metal_plate_02_nor.jpg';
import woodDiff from '../textures/plywood_diff.jpg';
import woodRough from '../textures/plywood_rough.jpg';
import woodNor from '../textures/plywood_nor.jpg';
import concreteDiff from '../textures/concrete_floor_02_diff.jpg';
import concreteRough from '../textures/concrete_floor_02_rough.jpg';
import concreteNor from '../textures/concrete_floor_02_nor.jpg';

// 本地 PBR 贴图（Poly Haven CC0，assets/textures），与 SceneViewer 使用同一批素材。
const TEXTURE_DEFS = {
  steel: {
    map: steelDiff,
    rough: steelRough,
    normal: steelNor,
    grayscale: 1.7,
  },
  industrial: {
    map: industrialDiff,
    rough: industrialRough,
    normal: industrialNor,
    grayscale: 1.25,
  },
  wood: {
    map: woodDiff,
    rough: woodRough,
    normal: woodNor,
    grayscale: 1.0,
  },
  concrete: {
    map: concreteDiff,
    rough: concreteRough,
    normal: concreteNor,
    grayscale: 1.15,
  },
};

const TEXTURE_KEYS = Object.keys(TEXTURE_DEFS);

function copySettings(texture, srgb) {
  texture.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  texture.wrapS = T.RepeatWrapping;
  texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function makeTexture(loaded, options = {}) {
  const grayscale = options.grayscale ?? 0;
  const image = loaded && loaded.image;
  if (grayscale > 0 && typeof document !== 'undefined' && image && image.width) {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    if (context) {
      context.filter = `grayscale(1) brightness(${grayscale}) contrast(0.95)`;
      context.drawImage(image, 0, 0);
      const canvasTexture = new T.CanvasTexture(canvas);
      canvasTexture.needsUpdate = true;
      return copySettings(canvasTexture, !!options.srgb);
    }
  }
  loaded.needsUpdate = true;
  return copySettings(loaded, !!options.srgb);
}

function cloneTexture(base, repeat, tracked) {
  const texture = base.clone();
  copySettings(texture, base.colorSpace === T.SRGBColorSpace);
  texture.repeat.set(repeat, repeat);
  texture.needsUpdate = true;
  tracked.push(texture);
  return texture;
}

function assign(material, set, repeat, tracked) {
  material.map = cloneTexture(set.map, repeat, tracked);
  material.roughnessMap = cloneTexture(set.rough, repeat, tracked);
  material.normalMap = cloneTexture(set.normal, repeat, tracked);
  material.needsUpdate = true;
}

/**
 * 创建车辆贴图集合：按需异步加载本地 PBR 贴图，加载完成后按 repeat 赋给材质。
 * 返回 { keys, apply(material, key, repeat), dispose() }。
 */
export function loadCarTextures(onApplied) {
  const cache = new Map();
  const pending = new Map();
  const clones = [];

  const notify = () => {
    if (typeof onApplied === 'function') onApplied();
  };

  const attach = (material, set, repeat) => {
    assign(material, set, repeat, clones);
  };

  return {
    keys: TEXTURE_KEYS,

    apply(material, key, repeat = 1) {
      const def = TEXTURE_DEFS[key];
      if (!material || !def) return false;
      const cached = cache.get(key);
      if (cached) {
        attach(material, cached, repeat);
        return true;
      }
      let waiters = pending.get(key);
      const isOwner = !waiters;
      if (isOwner) {
        waiters = [];
        pending.set(key, waiters);
        Promise.all([
          new T.TextureLoader().loadAsync(def.map),
          new T.TextureLoader().loadAsync(def.rough),
          new T.TextureLoader().loadAsync(def.normal),
        ])
          .then(([mapTex, roughTex, normalTex]) => {
            const set = {
              map: makeTexture(mapTex, { grayscale: def.grayscale, srgb: true }),
              rough: makeTexture(roughTex, { srgb: false }),
              normal: makeTexture(normalTex, { srgb: false }),
            };
            cache.set(key, set);
            pending.delete(key);
            for (const waiter of waiters) {
              attach(waiter.material, set, waiter.repeat);
            }
            if (waiters.length) notify();
          })
          .catch((error) => {
            pending.delete(key);
            import('@lark-apaas/client-toolkit/logger').then(({ logger }) =>
              logger.warn('车辆材质贴图加载失败', key, error),
            );
          });
      }
      waiters.push({ material, repeat });
      return true;
    },

    dispose() {
      for (const clone of clones) clone.dispose();
      clones.length = 0;
      for (const set of cache.values()) {
        set.map.dispose();
        set.rough.dispose();
        set.normal.dispose();
      }
      cache.clear();
      pending.clear();
    },
  };
}
