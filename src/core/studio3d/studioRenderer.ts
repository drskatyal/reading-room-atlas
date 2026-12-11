import * as THREE from 'three';
import {
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import {
  acceleratedRaycast,
  computeBoundsTree,
  disposeBoundsTree,
} from 'three-mesh-bvh';

let bvhPatched = false;

/**
 * Enables three-mesh-bvh accelerated raycasting on all Three.js meshes once per session.
 */
export function enableBvhRaycasting(): void {
  if (bvhPatched) return;
  bvhPatched = true;
  (THREE.BufferGeometry.prototype as unknown as Record<string, unknown>).computeBoundsTree =
    computeBoundsTree;
  (THREE.BufferGeometry.prototype as unknown as Record<string, unknown>).disposeBoundsTree =
    disposeBoundsTree;
  THREE.Mesh.prototype.raycast = acceleratedRaycast;
}

/**
 * Builds a BVH bounds tree on a BufferGeometry for instant hover/peel/caliper raycasting.
 */
export function ensureGeometryBvh(geometry: THREE.BufferGeometry): void {
  enableBvhRaycasting();
  const geo = geometry as THREE.BufferGeometry & {
    boundsTree?: unknown;
    computeBoundsTree?: () => void;
  };
  if (!geo.boundsTree && geo.getAttribute('position')?.count >= 3) {
    try {
      geo.computeBoundsTree?.();
    } catch {
      // Fall back safely to standard raycasting on degenerate meshes
    }
  }
}

/**
 * Procedural Photographic Studio Softbox Environment (PMREM):
 * - Broad warm-ivory overhead diffuser softbox for clean osteologic highlights
 * - Cool-slate left rim light strip for crisp silhouette separation
 * - Subtle warm-champagne low bounce card for natural underside modeling
 */
export function createSoftboxEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#090d16');

  const panelGeo = new THREE.PlaneGeometry(1, 1);

  // 1. Primary overhead photographic softbox (warm museum ivory)
  const overheadMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#fff5e6').multiplyScalar(2.6),
    side: THREE.DoubleSide,
  });
  const overhead = new THREE.Mesh(panelGeo, overheadMat);
  overhead.position.set(2.2, 6.2, 3.0);
  overhead.scale.set(6.4, 4.4, 1);
  overhead.lookAt(0, 0, 0);
  envScene.add(overhead);

  // 2. Cool rim softbox strip (back-left sculptural silhouette)
  const rimMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#9ec4ff').multiplyScalar(2.1),
    side: THREE.DoubleSide,
  });
  const rim = new THREE.Mesh(panelGeo, rimMat);
  rim.position.set(-5.8, 2.4, -4.6);
  rim.scale.set(3.2, 6.8, 1);
  rim.lookAt(0, 0, 0);
  envScene.add(rim);

  // 3. Soft warm-champagne fill bounce (front-right)
  const fillMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#f2d7ae').multiplyScalar(0.95),
    side: THREE.DoubleSide,
  });
  const fill = new THREE.Mesh(panelGeo, fillMat);
  fill.position.set(5.4, 0.4, 4.2);
  fill.scale.set(4.5, 4.2, 1);
  fill.lookAt(0, 0, 0);
  envScene.add(fill);

  // 4. Subtle floor bounce card (prevents pitch-black undersides)
  const bounceMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#303a52').multiplyScalar(0.75),
    side: THREE.DoubleSide,
  });
  const bounce = new THREE.Mesh(panelGeo, bounceMat);
  bounce.position.set(0, -5.5, 0.5);
  bounce.scale.set(9.0, 9.0, 1);
  bounce.lookAt(0, 0, 0);
  envScene.add(bounce);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromScene(envScene, 0.035);
  const envTex = rt.texture;

  panelGeo.dispose();
  overheadMat.dispose();
  rimMat.dispose();
  fillMat.dispose();
  bounceMat.dispose();
  pmrem.dispose();

  return envTex;
}

/**
 * Adds a photographic three-point darkroom light rig tailored for cortical ivory,
 * porous trabecular marrow, and Fresnel glass brain sculptures.
 */
export function attachStudioLighting(scene: THREE.Scene): void {
  const hemi = new THREE.HemisphereLight('#dce7fa', '#121827', 0.72);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff6e8', 1.75);
  keyLight.position.set(4.4, 6.8, 5.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#8bbcff', 1.05);
  rimLight.position.set(-5.4, 3.0, -4.8);
  scene.add(rimLight);

  const warmBounce = new THREE.DirectionalLight('#e8c796', 0.42);
  warmBounce.position.set(-2.4, -3.4, 3.8);
  scene.add(warmBounce);
}

/**
 * Creates a soft radial darkroom contact-shadow ground plane beneath the specimen
 * so the anatomy sits grounded in architectural space instead of floating in a void.
 */
export function createDarkroomContactShadow(radius: number): {
  mesh: THREE.Mesh;
  dispose: () => void;
} {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size * 0.5;
  const cy = size * 0.5;
  const grad = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.49);
  grad.addColorStop(0, 'rgba(1, 2, 5, 0.78)');
  grad.addColorStop(0.38, 'rgba(2, 4, 9, 0.46)');
  grad.addColorStop(0.72, 'rgba(4, 7, 15, 0.14)');
  grad.addColorStop(1, 'rgba(6, 8, 15, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Ultra-subtle architectural floor halo ring
  ctx.strokeStyle = 'rgba(214, 182, 118, 0.08)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const geo = new THREE.PlaneGeometry(radius * 2.5, radius * 2.5);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.92,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = '__studio-contact-shadow';
  mesh.renderOrder = -1;

  return {
    mesh,
    dispose: () => {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

export interface StudioPostPipeline {
  render: (dt?: number) => void;
  setSize: (width: number, height: number) => void;
  setXrayMode: (xray: boolean) => void;
  dispose: () => void;
}

/**
 * Builds the museum-grade WebGL2 post-processing pipeline:
 * RenderPass -> N8AOPostPass (halfRes bilateral denoise) -> ACES Filmic ToneMapping + subtle Vignette.
 * Falls back transparently to direct renderer.render() if WebGL2/composer initialization fails.
 */
export function createStudioPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  initialWidth: number,
  initialHeight: number
): StudioPostPipeline {
  const safeW = Math.max(initialWidth, 2);
  const safeH = Math.max(initialHeight, 2);

  const isWebGL2 = renderer.capabilities.isWebGL2;
  let composer: EffectComposer | null = null;
  let n8aoPass: N8AOPostPass | null = null;
  let xrayActive = false;

  if (isWebGL2) {
    try {
      // ToneMappingEffect handles ACES Filmic inside the composer chain
      renderer.toneMapping = THREE.NoToneMapping;

      composer = new EffectComposer(renderer, {
        frameBufferType: THREE.HalfFloatType,
        multisampling: 4,
      });
      composer.setSize(safeW, safeH);

      const renderPass = new RenderPass(scene, camera);
      composer.addPass(renderPass);

      n8aoPass = new N8AOPostPass(scene, camera, safeW, safeH);
      n8aoPass.configuration.aoRadius = 0.45;
      n8aoPass.configuration.intensity = 2.2;
      n8aoPass.configuration.distanceFalloff = 1.0;
      n8aoPass.configuration.halfRes = true;
      n8aoPass.configuration.aoSamples = 16;
      n8aoPass.configuration.denoiseSamples = 8;
      n8aoPass.configuration.denoiseRadius = 12;
      n8aoPass.configuration.gammaCorrection = false;
      n8aoPass.configuration.color = new THREE.Color('#04060c');
      composer.addPass(n8aoPass);

      const toneMapping = new ToneMappingEffect({
        mode: ToneMappingMode.ACES_FILMIC,
      });
      const vignette = new VignetteEffect({
        eskil: false,
        offset: 0.30,
        darkness: 0.28,
      });
      const effectPass = new EffectPass(camera, toneMapping, vignette);
      composer.addPass(effectPass);
    } catch {
      composer?.dispose();
      composer = null;
      n8aoPass = null;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
    }
  } else {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
  }

  return {
    render(dt?: number) {
      if (composer) {
        try {
          if (n8aoPass) n8aoPass.enabled = !xrayActive;
          composer.render(dt);
          return;
        } catch {
          // Safe fallback if context/pass encounters a driver hiccup
          composer.dispose();
          composer = null;
          n8aoPass = null;
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.08;
        }
      }
      renderer.render(scene, camera);
    },
    setSize(width: number, height: number) {
      const w = Math.max(width, 2);
      const h = Math.max(height, 2);
      renderer.setSize(w, h, false);
      if (composer) {
        composer.setSize(w, h);
      }
    },
    setXrayMode(xray: boolean) {
      xrayActive = xray;
      if (n8aoPass) {
        n8aoPass.enabled = !xray;
      }
    },
    dispose() {
      if (composer) {
        composer.dispose();
        composer = null;
        n8aoPass = null;
      }
    },
  };
}
