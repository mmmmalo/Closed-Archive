import * as T from '../car/vendor/three.module.min.js';
import { OrbitControls } from '../car/vendor/OrbitControls.js';
import { logger } from '@lark-apaas/client-toolkit/logger';
import { loadSceneVictim } from '../victims/victim-models.js';
import steelDiff from '../textures/blue_metal_plate_diff.jpg';
import steelRough from '../textures/blue_metal_plate_rough.jpg';
import steelNor from '../textures/blue_metal_plate_nor.jpg';
import industrialDiff from '../textures/metal_plate_02_diff.jpg';
import industrialRough from '../textures/metal_plate_02_rough.jpg';
import industrialNor from '../textures/metal_plate_02_nor.jpg';
import woodDiff from '../textures/plywood_diff.jpg';
import woodRough from '../textures/plywood_rough.jpg';
import woodNor from '../textures/plywood_nor.jpg';
import snowDiff from '../textures/snow_02_diff.jpg';
import snowRough from '../textures/snow_02_rough.jpg';
import snowNor from '../textures/snow_02_nor.jpg';
import concreteDiff from '../textures/concrete_floor_02_diff.jpg';
import concreteRough from '../textures/concrete_floor_02_rough.jpg';
import concreteNor from '../textures/concrete_floor_02_nor.jpg';

const clamp = T.MathUtils.clamp;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const DEG = Math.PI / 180;
const DEFAULT_DIR = new T.Vector3(1, 0.7, 1.35).normalize();

const TEXTURE_DEFS = {
  steel: {
    map: steelDiff,
    rough: steelRough,
    normal: steelNor,
    grayscale: 1.75,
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
    grayscale: 0,
  },
  snow: {
    map: snowDiff,
    rough: snowRough,
    normal: snowNor,
    grayscale: 0,
  },
  concrete: {
    map: concreteDiff,
    rough: concreteRough,
    normal: concreteNor,
    grayscale: 1.15,
  },
};

const THEMES = {
  'case-02': {
    sky: 0xdfe8f2,
    ground: 0x1a222c,
    hemi: 1.75,
    key: 0xfff0dc,
    keyIntensity: 2.85,
    rim: 0x9fc4ff,
    rimIntensity: 1.9,
    fillIntensity: 0.85,
    exposure: 1.04,
    envTop: '#f4f7fb',
    envMid: '#b9c6d5',
    envLow: '#5d6a79',
    envBottom: '#2a333e',
    envIntensity: 0.68,
    lights: [
      { color: 0xffe6bf, intensity: 7, distance: 7, pos: [0, 2.5, 0.2] },
    ],
  },
  'case-03': {
    sky: 0xcfe7ff,
    ground: 0x14212c,
    hemi: 1.55,
    key: 0xe6f3ff,
    keyIntensity: 2.55,
    rim: 0x7fb8ff,
    rimIntensity: 2.15,
    fillIntensity: 0.7,
    exposure: 0.99,
    envTop: '#dff1ff',
    envMid: '#9fc4de',
    envLow: '#466174',
    envBottom: '#1a2a36',
    envIntensity: 0.78,
    lights: [
      { color: 0xbfe4ff, intensity: 8, distance: 8, pos: [0, 2.35, 0.3] },
      { color: 0x8fd0ff, intensity: 4, distance: 5, pos: [0, 0.8, -1.9] },
    ],
  },
  'case-04': {
    sky: 0xc9d8ea,
    ground: 0x1b1a17,
    hemi: 1.35,
    key: 0xffe1b8,
    keyIntensity: 2.75,
    rim: 0x8fb4dc,
    rimIntensity: 1.55,
    fillIntensity: 0.8,
    exposure: 1.05,
    envTop: '#e9eef4',
    envMid: '#8a98a8',
    envLow: '#4d463e',
    envBottom: '#24201c',
    envIntensity: 0.56,
    lights: [
      { color: 0xffbd78, intensity: 6.5, distance: 6, pos: [0, 1.8, 0.4] },
      { color: 0xffd6a3, intensity: 2.6, distance: 3.5, pos: [-0.7, 1.4, -0.3] },
    ],
  },
  'case-05': {
    sky: 0xdde9f5,
    ground: 0x18202a,
    hemi: 1.8,
    key: 0xfff4e2,
    keyIntensity: 2.95,
    rim: 0x9ec6ff,
    rimIntensity: 2.0,
    fillIntensity: 0.85,
    exposure: 1.05,
    envTop: '#f2f7fc',
    envMid: '#b4c5d6',
    envLow: '#596a7d',
    envBottom: '#26313d',
    envIntensity: 0.68,
    lights: [
      { color: 0xdcecff, intensity: 7, distance: 7, pos: [0, 2.15, 0.4] },
    ],
  },
  'case-06': {
    sky: 0xc4ccd6,
    ground: 0x10141a,
    hemi: 1.2,
    key: 0xe8f0ff,
    keyIntensity: 2.2,
    rim: 0x6f9fc4,
    rimIntensity: 1.4,
    fillIntensity: 0.55,
    exposure: 0.95,
    envTop: '#dfe6ee',
    envMid: '#8a96a4',
    envLow: '#3a4450',
    envBottom: '#161c24',
    envIntensity: 0.5,
    lights: [
      { color: 0xe8f0ff, intensity: 6, distance: 7, pos: [0, 2.7, 0.5] },
      { color: 0x2f6f9e, intensity: 3, distance: 3, pos: [0, 1.2, -0.3] },
    ],
  },
  default: {
    sky: 0xdfe8f2,
    ground: 0x151a21,
    hemi: 1.9,
    key: 0xfff1dc,
    keyIntensity: 2.7,
    rim: 0x9fc4ff,
    rimIntensity: 1.8,
    fillIntensity: 0.9,
    exposure: 1.05,
    envTop: '#eef3f8',
    envMid: '#aebdcc',
    envLow: '#546271',
    envBottom: '#232c36',
    envIntensity: 0.62,
    lights: [],
  },
};

function loadImage(url) {
  return new T.ImageLoader().loadAsync(url);
}

function makeTexture(image, options = {}) {
  const grayscale = options.grayscale ?? 0;
  let source = image;
  if (grayscale > 0 && typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    if (context) {
      context.filter = `grayscale(1) brightness(${grayscale}) contrast(0.95)`;
      context.drawImage(image, 0, 0);
      source = canvas;
    }
  }
  const texture =
    source === image
      ? new T.Texture(image)
      : new T.CanvasTexture(source);
  texture.colorSpace = options.srgb ? T.SRGBColorSpace : T.NoColorSpace;
  texture.wrapS = T.RepeatWrapping;
  texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function cloneTexture(base, repeat) {
  const texture = base.clone();
  texture.wrapS = T.RepeatWrapping;
  texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.needsUpdate = true;
  return texture;
}

class TextureLibrary {
  constructor() {
    this.cache = new Map();
    this.pending = new Set();
    this.waiters = [];
  }

  apply(material, key, repeat) {
    if (!TEXTURE_DEFS[key]) return;
    const cached = this.cache.get(key);
    if (cached) {
      this.assign(material, cached, repeat);
      return;
    }
    this.waiters.push({ key, material, repeat });
    if (this.pending.has(key)) return;
    this.pending.add(key);
    const def = TEXTURE_DEFS[key];
    Promise.all([
      loadImage(def.map),
      loadImage(def.rough),
      loadImage(def.normal),
    ])
      .then(([mapImage, roughImage, normalImage]) => {
        const set = {
          map: makeTexture(mapImage, {
            grayscale: def.grayscale,
            srgb: true,
          }),
          rough: makeTexture(roughImage),
          normal: makeTexture(normalImage),
        };
        this.cache.set(key, set);
        for (const waiter of this.waiters) {
          if (waiter.key !== key) continue;
          this.assign(waiter.material, set, waiter.repeat);
        }
      })
      .catch((error) => {
        logger.warn('场景材质贴图加载失败', key, error);
      });
  }

  assign(material, set, repeat) {
    material.map = cloneTexture(set.map, repeat);
    material.roughnessMap = cloneTexture(set.rough, repeat);
    material.normalMap = cloneTexture(set.normal, repeat);
    material.needsUpdate = true;
  }
}


export class SceneViewer {
  constructor(host, objects, onPick, options = {}) {
    this.host = host;
    this.objects = objects;
    this.onPick = onPick;
    this.options = options || {};
    this.labelThresholds = this.options.labelThresholds || {};
    this.theme = this.options.theme || 'default';
    this.themeConfig = THEMES[this.theme] || THEMES.default;
    this.textures = new TextureLibrary();
    this.boxCache = new Map();
    this.parts = new Map();
    this.pickables = [];
    this.labels = new Map();
    this.progress = 0;
    this.targetProgress = 0;
    this.selected = null;
    this.hiddenParts = new Set();
    this.autoFrame = true;
    this.dirty = true;
    this.disposed = false;
    this.sized = false;
    this.ghost = false;
    this.moveTween = null;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this.motion = !this.reduced.matches;
    this.ray = new T.Raycaster();
    this.mouse = new T.Vector2();

    this.scene = new T.Scene();
    this.renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setClearColor(0, 0);
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.themeConfig.exposure;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.domElement.setAttribute('role', 'img');
    this.renderer.domElement.setAttribute(
      'aria-label',
      '可旋转、拆解与点选的三维案发现场',
    );
    this.renderer.domElement.tabIndex = 0;
    host.append(this.renderer.domElement);

    this.camera = new T.PerspectiveCamera(36, 1, 0.05, 200);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 60;
    this.controls.maxPolarAngle = Math.PI * 0.52;
    this.controls.addEventListener('start', () => {
      this.autoFrame = false;
      this.moveTween = null;
      this.dirty = true;
    });
    this.controls.addEventListener('change', () => {
      this.dirty = true;
    });

    const theme = this.themeConfig;
    this.makeEnvironment(theme);
    this.scene.add(new T.HemisphereLight(theme.sky, theme.ground, theme.hemi));
    const key = new T.DirectionalLight(theme.key, theme.keyIntensity);
    key.position.set(4.5, 8, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -7;
    key.shadow.camera.right = 7;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -7;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.025;
    this.scene.add(key);
    const rim = new T.DirectionalLight(theme.rim, theme.rimIntensity);
    rim.position.set(-6, 4.5, -5);
    this.scene.add(rim);
    const fill = new T.DirectionalLight(0xffffff, theme.fillIntensity);
    fill.position.set(-2, 2, 6);
    this.scene.add(fill);
    for (const item of theme.lights) {
      const point = new T.PointLight(
        item.color,
        item.intensity,
        item.distance,
        2,
      );
      point.position.fromArray(item.pos);
      this.scene.add(point);
    }

    this.root = new T.Group();
    this.scene.add(this.root);

    for (const object of objects) this.buildPart(object);

    this.labelHost = document.createElement('div');
    this.labelHost.className = 'model-labels';
    host.append(this.labelHost);
    this.makeLabels();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.onVisibility = () => {
      this.dirty = true;
    };
    document.addEventListener('visibilitychange', this.onVisibility);

    this.renderer.domElement.addEventListener('pointerdown', (event) => {
      this.down = [event.clientX, event.clientY];
    });
    this.renderer.domElement.addEventListener('pointerup', (event) => {
      if (!this.down) return;
      if (
        Math.hypot(event.clientX - this.down[0], event.clientY - this.down[1]) >
        6
      ) {
        return;
      }
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.mouse.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      this.ray.setFromCamera(this.mouse, this.camera);
      const hit = this.ray
        .intersectObjects(this.pickables)
        .find(
          (item) =>
            item.object.visible &&
            this.isParentVisible(item.object) &&
            item.object.material.opacity > 0.04,
        );
      if (hit) this.onPick(hit.object.userData.partId, 'scene');
    });

    this.applyParts();
    this.resize();
    if (this.sized) this.home(true);
    this.last = performance.now();
    this.frameLoop = () => {
      if (this.disposed) return;
      this.frame = requestAnimationFrame(this.frameLoop);
      if (document.hidden) return;
      const now = performance.now();
      const dt = Math.min((now - this.last) / 1000, 0.05);
      if (now - this.last < 26) return;
      this.last = now;

      let animating = false;
      if (Math.abs(this.progress - this.targetProgress) > 0.0005) {
        this.progress = T.MathUtils.lerp(
          this.progress,
          this.targetProgress,
          this.reduced.matches ? 1 : Math.min(1, dt * 5.5),
        );
        if (Math.abs(this.progress - this.targetProgress) < 0.0005) {
          this.progress = this.targetProgress;
        }
        this.applyParts();
        animating = true;
      }
      if (this.moveTween) {
        const tween = this.moveTween;
        const f = clamp((now - tween.start) / tween.duration, 0, 1);
        const s = 1 - Math.pow(1 - f, 3);
        this.controls.target.lerpVectors(tween.fromTarget, tween.toTarget, s);
        this.camera.position.lerpVectors(tween.fromPos, tween.toPos, s);
        if (f >= 1) this.moveTween = null;
        animating = true;
      }
      this.controls.update();
      if (animating || this.dirty) {
        this.projectLabels();
        this.renderer.render(this.scene, this.camera);
        this.dirty = false;
      }
    };
    requestAnimationFrame(this.frameLoop);
  }

  makeEnvironment(theme) {
    const faces = [];
    for (let i = 0; i < 6; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      const context = canvas.getContext('2d');
      const gradient = context.createLinearGradient(0, 0, 0, 128);
      gradient.addColorStop(0, theme.envTop);
      gradient.addColorStop(0.42, theme.envMid);
      gradient.addColorStop(0.64, theme.envLow);
      gradient.addColorStop(1, theme.envBottom);
      context.fillStyle = gradient;
      context.fillRect(0, 0, 128, 128);
      context.fillStyle = 'rgba(255,255,255,0.55)';
      context.fillRect(16, 18, 96, 8);
      context.fillRect(18, 34, 52, 5);
      faces.push(canvas);
    }
    const cube = new T.CubeTexture(faces);
    cube.needsUpdate = true;
    cube.colorSpace = T.SRGBColorSpace;
    this.environment = cube;
    const pmrem = new T.PMREMGenerator(this.renderer);
    this.envTarget = pmrem.fromCubemap(cube);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = theme.envIntensity;
    pmrem.dispose();
  }

  makeRoundedBoxGeometry(w, h, d, radius) {
    const r = Math.max(0, Math.min(radius, w * 0.45, h * 0.45, d * 0.45));
    if (r < 0.006) return new T.BoxGeometry(w, h, d);
    const key = `${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}:${r.toFixed(3)}`;
    if (this.boxCache.has(key)) return this.boxCache.get(key);
    const x = -w / 2;
    const y = -h / 2;
    const shape = new T.Shape();
    shape.moveTo(x + r, y);
    shape.lineTo(x + w - r, y);
    shape.quadraticCurveTo(x + w, y, x + w, y + r);
    shape.lineTo(x + w, y + h - r);
    shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shape.lineTo(x + r, y + h);
    shape.quadraticCurveTo(x, y + h, x, y + h - r);
    shape.lineTo(x, y + r);
    shape.quadraticCurveTo(x, y, x + r, y);
    const geometry = new T.ExtrudeGeometry(shape, {
      depth: Math.max(0.002, d),
      bevelEnabled: false,
      curveSegments: 4,
      steps: 1,
    });
    geometry.translate(0, 0, -d / 2);
    geometry.computeVertexNormals();
    this.boxCache.set(key, geometry);
    return geometry;
  }

  makeVisual(visual) {
    const size = Array.isArray(visual.size) ? visual.size : [1, 1, 1];
    const w = size[0] ?? 1;
    const h = size[1] ?? 1;
    const d = size[2] ?? 1;
    let geometry;
    switch (visual.shape) {
      case 'cylinder':
        geometry = new T.CylinderGeometry(
          size[0] ?? 0.3,
          size[1] ?? size[0] ?? 0.3,
          size[2] ?? 1,
          24,
        );
        break;
      case 'cone':
        geometry = new T.ConeGeometry(size[0] ?? 0.4, size[1] ?? 1, 24);
        break;
      case 'sphere':
        geometry = new T.SphereGeometry(size[0] ?? 0.4, 24, 16);
        break;
      case 'torus':
        geometry = new T.TorusGeometry(
          size[0] ?? 0.5,
          size[1] ?? 0.06,
          12,
          40,
        );
        break;
      default: {
        const radius =
          visual.rounded === 0
            ? 0
            : typeof visual.rounded === 'number'
              ? visual.rounded
              : 0.03;
        geometry = this.makeRoundedBoxGeometry(w, h, d, radius);
      }
    }
    const opacity =
      typeof visual.opacity === 'number' ? clamp(visual.opacity, 0.05, 1) : 1;
    const material = new T.MeshStandardMaterial({
      color: new T.Color(visual.color || '#8b98a8'),
      metalness:
        typeof visual.metalness === 'number' ? visual.metalness : 0.35,
      roughness:
        typeof visual.roughness === 'number' ? visual.roughness : 0.5,
      transparent: opacity < 1,
      opacity,
      wireframe: visual.wireframe === true,
      envMapIntensity: 0.9,
      depthWrite: opacity >= 0.98,
    });
    if (visual.emissive) {
      material.emissive = new T.Color(visual.emissive);
      material.emissiveIntensity =
        typeof visual.emissiveIntensity === 'number'
          ? visual.emissiveIntensity
          : 1;
    }
    if (visual.texture && TEXTURE_DEFS[visual.texture]) {
      if (visual.texture === 'wood' || visual.texture === 'snow' || visual.texture === 'concrete') {
        material.color.set('#ffffff');
      }
      const repeat =
        (typeof visual.textureScale === 'number' ? visual.textureScale : 1) *
        0.55;
      this.textures.apply(material, visual.texture, repeat);
    }
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = opacity >= 0.9 && !visual.wireframe;
    mesh.receiveShadow = opacity >= 0.5;
    if (Array.isArray(visual.position)) mesh.position.fromArray(visual.position);
    if (Array.isArray(visual.rotation)) {
      mesh.rotation.set(
        (visual.rotation[0] ?? 0) * DEG,
        (visual.rotation[1] ?? 0) * DEG,
        (visual.rotation[2] ?? 0) * DEG,
      );
    }
    mesh.userData.originalOpacity = opacity;
    mesh.userData.originalTransparent = opacity < 1;
    return mesh;
  }

  buildPart(object) {
    const group = new T.Group();
    group.name = object.id;
    const origin = new T.Vector3(
      ...(Array.isArray(object.position) ? object.position : [0, 0, 0]),
    );
    const offset = new T.Vector3(
      ...(Array.isArray(object.explode) ? object.explode : [0, 0, 0]),
    );
    group.userData = {
      id: object.id,
      origin,
      offset,
      shell: object.shell === true,
      stage: Number.isFinite(object.explodeStage) ? object.explodeStage : 0,
    };
    const visuals =
      Array.isArray(object.visuals) && object.visuals.length > 0
        ? object.visuals
        : [{ shape: 'box', size: [0.6, 0.6, 0.6], color: '#8b98a8' }];
    const fallbackMeshes = [];
    for (const visual of visuals) {
      const mesh = this.makeVisual(visual);
      mesh.userData.partId = object.id;
      group.add(mesh);
      this.pickables.push(mesh);
      fallbackMeshes.push(mesh);
    }
    this.root.add(group);
    this.parts.set(object.id, group);

    group.position.set(0, 0, 0);
    group.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(group);
    if (!box.isEmpty()) {
      const sphere = box.getBoundingSphere(new T.Sphere());
      group.userData.bound = {
        center: sphere.center.clone(),
        radius: Math.max(sphere.radius, 0.15),
      };
    } else {
      group.userData.bound = { center: new T.Vector3(), radius: 0.3 };
    }
    group.position.copy(origin);

    if (object.model) {
      this.mountVictimModel(object, group, fallbackMeshes);
    }
  }

  mountVictimModel(object, group, fallbackMeshes) {
    loadSceneVictim(object.model)
      .then((model) => {
        if (this.disposed) return;
        for (const mesh of fallbackMeshes) {
          group.remove(mesh);
          const index = this.pickables.indexOf(mesh);
          if (index >= 0) this.pickables.splice(index, 1);
        }
        model.traverse((node) => {
          if (!node.isMesh) return;
          node.userData.partId = object.id;
          node.userData.originalOpacity = node.material?.opacity ?? 1;
          node.userData.originalTransparent = node.material?.transparent === true;
          if (this.selected === object.id && node.material?.emissive) {
            node.material.emissive.setHex(0x3a566f);
            node.material.emissiveIntensity = 0.6;
          }
          if (!this.pickables.includes(node)) this.pickables.push(node);
        });
        group.add(model);
        group.visible = !this.hiddenParts.has(object.id);
        this.recomputeBound(group);
        this.applyParts();
        this.dirty = true;
        this.host.dataset.victimModel = 'loaded';
        logger.info('案发现场遗体模型已加载', object.id, object.model?.kind);
      })
      .catch((error) => {
        if (this.disposed) return;
        this.host.dataset.victimModel = 'error';
        logger.error('案发现场遗体模型加载失败', object.id, error);
      });
  }

  recomputeBound(group) {
    const position = group.position.clone();
    const quaternion = group.quaternion.clone();
    const scale = group.scale.clone();
    group.position.set(0, 0, 0);
    group.quaternion.identity();
    group.scale.setScalar(1);
    group.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(group);
    if (!box.isEmpty()) {
      const sphere = box.getBoundingSphere(new T.Sphere());
      group.userData.bound = {
        center: sphere.center.clone(),
        radius: Math.max(sphere.radius, 0.15),
      };
    }
    group.position.copy(position);
    group.quaternion.copy(quaternion);
    group.scale.copy(scale);
    group.updateMatrixWorld(true);
  }

  makeLabels() {
    const ids = Array.isArray(this.options.labels)
      ? this.options.labels
      : this.objects.map((object) => object.id).slice(0, 8);
    for (const id of ids) {
      const object = this.objects.find((item) => item.id === id);
      if (!object) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'part-hotspot';
      button.textContent = object.name;
      button.setAttribute('aria-label', `聚焦${object.name}`);
      button.onclick = () => {
        this.select(id, true);
        this.onPick(id, 'label');
      };
      this.labelHost.append(button);
      this.labels.set(id, button);
    }
  }

  isParentVisible(mesh) {
    let current = mesh;
    while (current) {
      if (!current.visible) return false;
      current = current.parent;
    }
    return true;
  }

  partProgressAt(group, progress) {
    const d = Math.min((group.userData.stage || 0) * 0.09, 0.6);
    if (progress <= 0 || progress >= 1) return progress;
    return clamp((progress - d) / (1 - d), 0, 1);
  }

  partScaleAt(progress, group) {
    return 1;
  }

  applyParts() {
    for (const [id, group] of this.parts) {
      const e = ease(this.partProgressAt(group, this.progress));
      group.position
        .copy(group.userData.origin)
        .addScaledVector(group.userData.offset, e * 1.5);
      group.scale.setScalar(1);
      group.visible = !this.hiddenParts.has(id);
    }
    this.dirty = true;
  }

  partCenterAt(id, progress) {
    const group = this.parts.get(id);
    if (!group) return new T.Vector3();
    const scale = this.partScaleAt(progress, group);
    return group.userData.origin
      .clone()
      .addScaledVector(
        group.userData.offset,
        ease(this.partProgressAt(group, progress)) * 1.5,
      )
      .addScaledVector(group.userData.bound.center, scale);
  }

  sceneSphere(progress = this.targetProgress) {
    const box = new T.Box3();
    const centers = [];
    for (const [id, group] of this.parts) {
      if (this.hiddenParts.has(id)) continue;
      const e = ease(this.partProgressAt(group, progress));
      const scale = 1;
      const center = group.userData.origin
        .clone()
        .addScaledVector(group.userData.offset, e * 1.5)
        .addScaledVector(group.userData.bound.center, scale);
      centers.push({ center, radius: group.userData.bound.radius * scale });
      box.expandByPoint(center);
    }
    const center = box.isEmpty() ? new T.Vector3(0, 0.6, 0) : box.getCenter(new T.Vector3());
    let radius = 1;
    for (const item of centers) {
      radius = Math.max(radius, center.distanceTo(item.center) + item.radius);
    }
    return { center, radius };
  }

  fitSphere(dir, immediate, progress = this.targetProgress) {
    const sphere = this.sceneSphere(progress);
    const direction = (dir ? dir.clone() : DEFAULT_DIR.clone()).normalize();
    const vFov = (this.camera.fov * Math.PI) / 180;
    let distance = (sphere.radius / Math.sin(vFov / 2)) * 1.12;
    const aspect = this.camera.aspect || 1;
    if (aspect < 1) distance /= aspect;
    distance = Math.max(distance, 2);
    this.controls.maxDistance = Math.max(60, distance * 3);
    this.camera.near = Math.max(0.02, distance * 0.008);
    this.camera.far = Math.max(200, distance * 6);
    this.camera.updateProjectionMatrix();
    const pos = sphere.center.clone().addScaledVector(direction, distance);
    this.moveCamera(sphere.center, pos, immediate);
  }

  moveCamera(target, position, immediate) {
    if (immediate || this.reduced.matches) {
      this.moveTween = null;
      this.controls.target.copy(target);
      this.camera.position.copy(position);
      this.controls.update();
    } else {
      this.moveTween = {
        fromPos: this.camera.position.clone(),
        toPos: position.clone(),
        fromTarget: this.controls.target.clone(),
        toTarget: target.clone(),
        start: performance.now(),
        duration: 620,
      };
    }
    this.dirty = true;
  }

  home(immediate = false, ex = 1) {
    this.autoFrame = true;
    this.fitSphere(DEFAULT_DIR, immediate, ex);
  }

  view(type) {
    this.autoFrame = true;
    const dir =
      type === 'top'
        ? new T.Vector3(0.001, 1, 0.001)
        : type === 'side'
          ? new T.Vector3(0, 0.18, 1)
          : new T.Vector3(1, 0.22, 0);
    this.fitSphere(dir, false, 1);
  }

  setExplode(value) {
    this.targetProgress = clamp(value, 0, 1);
    this.host.dataset.targetExplode = String(this.targetProgress);
    this.host.dispatchEvent(
      new CustomEvent('explode-change', { detail: this.targetProgress }),
    );
    if (this.reduced.matches) {
      this.progress = this.targetProgress;
      this.applyParts();
    }
    this.dirty = true;
  }

  setHiddenParts(ids) {
    this.hiddenParts = new Set(Array.isArray(ids) ? ids : []);
    this.applyParts();
    this.dirty = true;
  }

  setGhost(on) {
    this.ghost = !!on;
    for (const [, group] of this.parts) {
      if (!group.userData.shell) continue;
      group.traverse((mesh) => {
        if (!mesh.isMesh) return;
        mesh.material.transparent = this.ghost || mesh.userData.originalTransparent;
        mesh.material.opacity = this.ghost ? 0.13 : mesh.userData.originalOpacity;
        mesh.material.depthWrite = !this.ghost && mesh.userData.originalOpacity >= 1;
      });
    }
    this.dirty = true;
  }

  select(id, focus = true) {
    this.selected = id;
    for (const [key, group] of this.parts) {
      group.traverse((mesh) => {
        if (!mesh.isMesh || !mesh.material.emissive) return;
        mesh.material.emissive.setHex(key === id ? 0x3a566f : 0x000000);
        mesh.material.emissiveIntensity = key === id ? 0.6 : 0;
      });
    }
    for (const [key, button] of this.labels) {
      button.classList.toggle('selected', id === key);
    }
    const group = this.parts.get(id);
    if (!group) return;
    if (focus) {
      this.autoFrame = false;
      const focusProgress = Math.max(this.targetProgress, 0.68);
      if (this.targetProgress < 0.68) this.setExplode(0.68);
      const scale = this.partScaleAt(focusProgress, group);
      const center = this.partCenterAt(id, focusProgress);
      const radius = group.userData.bound.radius * scale;
      const dir = this.camera.position.clone().sub(this.controls.target);
      if (dir.lengthSq() < 1e-6) dir.copy(DEFAULT_DIR);
      dir.normalize();
      const vFov = (this.camera.fov * Math.PI) / 180;
      let distance = (radius / Math.sin(vFov / 2)) * 1.45;
      const aspect = this.camera.aspect || 1;
      if (aspect < 1) distance /= aspect;
      distance = Math.max(distance, 1.2);
      this.moveCamera(center, center.clone().addScaledVector(dir, distance), false);
    }
    this.dirty = true;
  }

  projectLabels() {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (!width || !height) return;
    const hostRect = this.host.getBoundingClientRect();
    const section = this.host.closest('.explore');
    const occupied = [];
    if (section) {
      for (const selector of [
        '.scene-hud',
        '.scene-views',
        '.explore-controls',
        '.replay-bar',
      ]) {
        const element = section.querySelector(selector);
        if (!element || element.hidden) continue;
        if (getComputedStyle(element).visibility === 'hidden') continue;
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height) continue;
        occupied.push({
          left: rect.left - hostRect.left,
          right: rect.right - hostRect.left,
          top: rect.top - hostRect.top,
          bottom: rect.bottom - hostRect.top,
        });
      }
    }
    const point = new T.Vector3();
    for (const [id, button] of this.labels) {
      const threshold = this.labelThresholds[id] ?? 0;
      const center = this.partCenterAt(id, this.progress);
      point.copy(center).project(this.camera);
      const x = (point.x * 0.5 + 0.5) * width;
      const y = (-point.y * 0.5 + 0.5) * height;
      let visible =
        !this.hiddenParts.has(id) &&
        this.targetProgress + 0.001 >= threshold &&
        point.z > -1 &&
        point.z < 1;
      if (visible) {
        const box = {
          left: x - 54,
          right: x + 54,
          top: y - 16,
          bottom: y + 16,
        };
        visible =
          box.left > 8 &&
          box.right < width - 8 &&
          box.top > 8 &&
          box.bottom < height - 8 &&
          !occupied.some(
            (rect) =>
              box.left < rect.right &&
              box.right > rect.left &&
              box.top < rect.bottom &&
              box.bottom > rect.top,
          );
        if (visible) {
          button.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        }
      }
      button.hidden = !visible;
    }
  }

  resize() {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (!width || !height) return;
    const first = !this.sized;
    this.sized = true;
    const prevAspect = this.lastAspect || width / height;
    this.camera.aspect = width / height;
    this.lastAspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (first) {
      this.home(true);
    } else if (
      this.autoFrame &&
      Math.abs(this.camera.aspect - prevAspect) > 0.05
    ) {
      const dir = this.camera.position.clone().sub(this.controls.target);
      if (dir.lengthSq() < 1e-6) dir.copy(DEFAULT_DIR);
      this.fitSphere(dir, true, 1);
    }
    this.dirty = true;
  }

  destroy() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.controls.dispose();
    this.scene.traverse((item) => {
      item.geometry?.dispose();
      item.material?.dispose?.();
    });
    this.boxCache.clear();
    this.environment?.dispose?.();
    this.envTarget?.dispose?.();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.host.replaceChildren();
  }
}
