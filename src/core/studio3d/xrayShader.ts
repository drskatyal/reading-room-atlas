import * as THREE from 'three';

let cachedTrabecularAlbedo: THREE.CanvasTexture | null = null;
let cachedTrabecularBump: THREE.CanvasTexture | null = null;
let cachedCorticalBump: THREE.CanvasTexture | null = null;

/**
 * Generates a high-resolution procedural porous trabecular (spongy cancellous) bone
 * albedo + bump texture pair so cut fracture faces look like real osteologic marrow,
 * never flat red plastic or starburst spokes.
 */
function getTrabecularTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  if (cachedTrabecularAlbedo && cachedTrabecularBump) {
    return { map: cachedTrabecularAlbedo, bumpMap: cachedTrabecularBump };
  }

  const size = 512;
  const cAlbedo = document.createElement('canvas');
  cAlbedo.width = size;
  cAlbedo.height = size;
  const ctxA = cAlbedo.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const ctxB = cBump.getContext('2d')!;

  // Warm rose-terracotta marrow base
  ctxA.fillStyle = '#9a4347';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#888888';
  ctxB.fillRect(0, 0, size, size);

  // Deterministic PRNG for consistent trabecular honeycomb pores
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Layer 1: deep marrow cavities (dark burgundy pores)
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 7.5;
    const gA = ctxA.createRadialGradient(x, y, 0.5, x, y, r);
    gA.addColorStop(0, 'rgba(68, 18, 24, 0.85)');
    gA.addColorStop(0.65, 'rgba(128, 46, 52, 0.45)');
    gA.addColorStop(1, 'rgba(154, 67, 71, 0)');
    ctxA.fillStyle = gA;
    ctxA.beginPath();
    ctxA.arc(x, y, r, 0, Math.PI * 2);
    ctxA.fill();

    const gB = ctxB.createRadialGradient(x, y, 0.5, x, y, r);
    gB.addColorStop(0, 'rgba(20, 20, 20, 0.9)');
    gB.addColorStop(1, 'rgba(136, 136, 136, 0)');
    ctxB.fillStyle = gB;
    ctxB.beginPath();
    ctxB.arc(x, y, r, 0, Math.PI * 2);
    ctxB.fill();
  }

  // Layer 2: fine ivory-peach mineralized bone trabeculae ridges
  ctxA.strokeStyle = 'rgba(226, 188, 166, 0.34)';
  ctxB.strokeStyle = 'rgba(235, 235, 235, 0.55)';
  for (let i = 0; i < 950; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 6 + rand() * 16;
    const ang = rand() * Math.PI * 2;
    const lw = 0.8 + rand() * 1.4;
    ctxA.lineWidth = lw;
    ctxA.beginPath();
    ctxA.moveTo(x, y);
    ctxA.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctxA.stroke();

    ctxB.lineWidth = lw;
    ctxB.beginPath();
    ctxB.moveTo(x, y);
    ctxB.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctxB.stroke();
  }

  const map = new THREE.CanvasTexture(cAlbedo);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.6, 1.6);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.6, 1.6);

  cachedTrabecularAlbedo = map;
  cachedTrabecularBump = bumpMap;
  return { map, bumpMap };
}

function getCorticalBumpTexture(): THREE.CanvasTexture {
  if (cachedCorticalBump) return cachedCorticalBump;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(110 + rand() * 36);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(x, y, 1 + rand() * 2, 4 + rand() * 14);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedCorticalBump = tex;
  return tex;
}

/**
 * Real-time Computed Radiograph (Simulated X-Ray) GLSL ShaderMaterial.
 */
export function createComputedRadiographMaterial(options?: {
  intensity?: number;
  isNeighbor?: boolean;
  tint?: THREE.ColorRepresentation;
}): THREE.ShaderMaterial {
  const intensity = options?.intensity ?? 1.0;
  const isNeighbor = options?.isNeighbor ?? false;
  const tintColor = new THREE.Color(options?.tint ?? (isNeighbor ? '#7aa4d6' : '#e6f0ff'));

  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTint: { value: tintColor },
      uIntensity: { value: isNeighbor ? intensity * 0.36 : intensity * 0.85 },
      uRimPower: { value: isNeighbor ? 1.8 : 1.45 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint;
      uniform float uIntensity;
      uniform float uRimPower;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float cortex = pow(1.0 - ndotv, uRimPower);
        float core = 0.16 * (1.0 - ndotv * 0.45);
        float alpha = clamp((cortex * 0.88 + core) * uIntensity, 0.0, 0.92);
        vec3 col = uTint * (0.62 + cortex * 0.72);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Tactile museum-grade ivory cortical bone material with subtle longitudinal Haversian micro-grain.
 */
export function createCorticalBoneMaterial(colorHex?: string): THREE.MeshPhysicalMaterial {
  const isBrowser = typeof document !== 'undefined';
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex ?? '#ebe3d5'),
    roughness: 0.48,
    metalness: 0.02,
    clearcoat: 0.14,
    clearcoatRoughness: 0.42,
    bumpMap: isBrowser ? getCorticalBumpTexture() : null,
    bumpScale: 0.008,
  });
}

/**
 * Porous trabecular (spongy cancellous) bone interior material for fracture cleavage planes.
 */
export function createCancellousInteriorMaterial(): THREE.MeshStandardMaterial {
  const isBrowser = typeof document !== 'undefined';
  const tex = isBrowser ? getTrabecularTextures() : null;
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d48682'),
    map: tex?.map ?? null,
    bumpMap: tex?.bumpMap ?? null,
    bumpScale: 0.032,
    roughness: 0.9,
    metalness: 0.02,
    emissive: new THREE.Color('#2d090e'),
    emissiveIntensity: 0.22,
    side: THREE.DoubleSide,
  });
}

/**
 * Ghosted deep-blue translucent neighboring bone silhouette (preserves joint-line & fibula context).
 */
export function createGhostedNeighborMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#224278'),
    emissive: new THREE.Color('#0a1733'),
    emissiveIntensity: 0.45,
    roughness: 0.34,
    metalness: 0.05,
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * Translucent glass-cortex material for 3D Neuropathology.
 */
export function createGlassBrainMaterial(tint = '#536c94', opacity = 0.22): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tint),
    emissive: new THREE.Color('#0c1528'),
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.02,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}
