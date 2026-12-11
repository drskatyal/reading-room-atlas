import * as THREE from 'three';

let cachedTrabecularAlbedo: THREE.CanvasTexture | null = null;
let cachedTrabecularBump: THREE.CanvasTexture | null = null;
let cachedTrabecularRoughness: THREE.CanvasTexture | null = null;
let cachedCorticalBump: THREE.CanvasTexture | null = null;
let cachedCorticalRoughness: THREE.CanvasTexture | null = null;

/**
 * Generates a high-resolution multi-scale procedural porous trabecular (spongy cancellous) bone
 * albedo + bump + roughness texture triad so cut fracture faces look like authentic osteologic
 * cross-section marrow with crisp mineralized struts and deep inter-trabecular cavities.
 */
function getTrabecularTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  if (cachedTrabecularAlbedo && cachedTrabecularBump && cachedTrabecularRoughness) {
    return {
      map: cachedTrabecularAlbedo,
      bumpMap: cachedTrabecularBump,
      roughnessMap: cachedTrabecularRoughness,
    };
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

  const cRough = document.createElement('canvas');
  cRough.width = size;
  cRough.height = size;
  const ctxR = cRough.getContext('2d')!;

  // Rich crimson-terracotta marrow base
  ctxA.fillStyle = '#8b343c';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#929292';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#d4d4d4';
  ctxR.fillRect(0, 0, size, size);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Layer 1: organic marrow mottling (subtle crimson / oxblood depth variation)
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 34;
    const g = ctxA.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(120, 36, 44, 0.34)' : 'rgba(64, 16, 24, 0.32)');
    g.addColorStop(1, 'rgba(139, 52, 60, 0)');
    ctxA.fillStyle = g;
    ctxA.beginPath();
    ctxA.arc(x, y, r, 0, Math.PI * 2);
    ctxA.fill();
  }

  // Layer 2: deep inter-trabecular marrow cavities (dark recessed pores)
  for (let i = 0; i < 1950; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.6 + rand() * 6.8;
    const gA = ctxA.createRadialGradient(x, y, 0.4, x, y, r);
    gA.addColorStop(0, 'rgba(42, 9, 15, 0.92)');
    gA.addColorStop(0.58, 'rgba(104, 30, 38, 0.58)');
    gA.addColorStop(1, 'rgba(139, 52, 60, 0)');
    ctxA.fillStyle = gA;
    ctxA.beginPath();
    ctxA.arc(x, y, r, 0, Math.PI * 2);
    ctxA.fill();

    const gB = ctxB.createRadialGradient(x, y, 0.4, x, y, r);
    gB.addColorStop(0, 'rgba(12, 12, 12, 0.95)');
    gB.addColorStop(0.7, 'rgba(64, 64, 64, 0.55)');
    gB.addColorStop(1, 'rgba(146, 146, 146, 0)');
    ctxB.fillStyle = gB;
    ctxB.beginPath();
    ctxB.arc(x, y, r, 0, Math.PI * 2);
    ctxB.fill();

    // Wet marrow inside cavities is slightly glossier than chalky struts
    ctxR.fillStyle = 'rgba(110, 110, 110, 0.45)';
    ctxR.beginPath();
    ctxR.arc(x, y, r * 0.75, 0, Math.PI * 2);
    ctxR.fill();
  }

  // Layer 3: crisp mineralized ivory-peach trabecular bone struts
  for (let i = 0; i < 1350; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 5 + rand() * 14;
    const ang = rand() * Math.PI * 2;
    const lw = 0.7 + rand() * 1.35;

    ctxA.strokeStyle = rand() > 0.35 ? 'rgba(232, 198, 174, 0.44)' : 'rgba(208, 156, 138, 0.38)';
    ctxA.lineWidth = lw;
    ctxA.beginPath();
    ctxA.moveTo(x, y);
    ctxA.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctxA.stroke();

    ctxB.strokeStyle = 'rgba(248, 248, 248, 0.72)';
    ctxB.lineWidth = lw;
    ctxB.beginPath();
    ctxB.moveTo(x, y);
    ctxB.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctxB.stroke();

    ctxR.strokeStyle = 'rgba(235, 235, 235, 0.6)';
    ctxR.lineWidth = lw;
    ctxR.beginPath();
    ctxR.moveTo(x, y);
    ctxR.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctxR.stroke();
  }

  const configure = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.4, 1.4);
    tex.anisotropy = 4;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  cachedTrabecularAlbedo = configure(cAlbedo, true);
  cachedTrabecularBump = configure(cBump, false);
  cachedTrabecularRoughness = configure(cRough, false);
  return {
    map: cachedTrabecularAlbedo,
    bumpMap: cachedTrabecularBump,
    roughnessMap: cachedTrabecularRoughness,
  };
}

function getCorticalTextures(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  if (cachedCorticalBump && cachedCorticalRoughness) {
    return { bumpMap: cachedCorticalBump, roughnessMap: cachedCorticalRoughness };
  }
  const size = 256;
  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const ctxB = cBump.getContext('2d')!;

  const cRough = document.createElement('canvas');
  cRough.width = size;
  cRough.height = size;
  const ctxR = cRough.getContext('2d')!;

  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#929292';
  ctxR.fillRect(0, 0, size, size);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Subtle longitudinal Haversian periosteal micro-striations
  for (let i = 0; i < 2200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(108 + rand() * 40);
    ctxB.fillStyle = `rgba(${v},${v},${v},0.34)`;
    ctxB.fillRect(x, y, 0.8 + rand() * 1.8, 5 + rand() * 16);

    const rv = Math.floor(118 + rand() * 54);
    ctxR.fillStyle = `rgba(${rv},${rv},${rv},0.28)`;
    ctxR.fillRect(x, y, 1.5 + rand() * 3, 6 + rand() * 18);
  }

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.2, 2.2);

  const roughnessMap = new THREE.CanvasTexture(cRough);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2.2, 2.2);

  cachedCorticalBump = bumpMap;
  cachedCorticalRoughness = roughnessMap;
  return { bumpMap, roughnessMap };
}

/**
 * Real-time Computed Radiograph (Simulated X-Ray) GLSL ShaderMaterial with native
 * Three.js clipping-plane support so Cutaway Slice works seamlessly in X-Ray mode.
 */
export function createComputedRadiographMaterial(options?: {
  intensity?: number;
  isNeighbor?: boolean;
  tint?: THREE.ColorRepresentation;
}): THREE.ShaderMaterial {
  const intensity = options?.intensity ?? 1.0;
  const isNeighbor = options?.isNeighbor ?? false;
  const tintColor = new THREE.Color(options?.tint ?? (isNeighbor ? '#7aa4d6' : '#e6f0ff'));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    clipping: true,
    uniforms: {
      uTint: { value: tintColor },
      uIntensity: { value: isNeighbor ? intensity * 0.34 : intensity * 0.86 },
      uRimPower: { value: isNeighbor ? 1.85 : 1.48 },
    },
    vertexShader: /* glsl */ `
      #include <common>
      #include <clipping_planes_pars_vertex>
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <clipping_planes_pars_fragment>
      uniform vec3 uTint;
      uniform float uIntensity;
      uniform float uRimPower;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        #include <clipping_planes_fragment>
        float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float cortex = pow(1.0 - ndotv, uRimPower);
        float core = 0.14 * (1.0 - ndotv * 0.45);
        float alpha = clamp((cortex * 0.90 + core) * uIntensity, 0.0, 0.92);
        vec3 col = uTint * (0.64 + cortex * 0.78);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  mat.userData.kind = 'xray';
  return mat;
}

/**
 * Tactile museum-grade ivory cortical bone material with PMREM environment reflections,
 * subtle Haversian micro-grain, and warm organic periosteal sheen.
 */
export function createCorticalBoneMaterial(
  colorHex?: string,
  useVertexColors = false
): THREE.MeshPhysicalMaterial {
  const isBrowser = typeof document !== 'undefined';
  const tex = isBrowser ? getCorticalTextures() : null;
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(useVertexColors ? '#ffffff' : (colorHex ?? '#ebe3d5')),
    vertexColors: useVertexColors,
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.16,
    clearcoatRoughness: 0.36,
    sheen: 0.18,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color('#fff6e8'),
    envMapIntensity: 0.76,
    bumpMap: tex?.bumpMap ?? null,
    bumpScale: 0.0085,
    roughnessMap: tex?.roughnessMap ?? null,
  });
  mat.userData.kind = 'cortical';
  return mat;
}

/**
 * Porous trabecular (spongy cancellous) bone interior material for fracture cleavage planes.
 */
export function createCancellousInteriorMaterial(): THREE.MeshStandardMaterial {
  const isBrowser = typeof document !== 'undefined';
  const tex = isBrowser ? getTrabecularTextures() : null;
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e29b92'),
    map: tex?.map ?? null,
    bumpMap: tex?.bumpMap ?? null,
    bumpScale: 0.052,
    roughnessMap: tex?.roughnessMap ?? null,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.55,
    emissive: new THREE.Color('#4a141b'),
    emissiveIntensity: 0.42,
    side: THREE.DoubleSide,
  });
  mat.userData.kind = 'cancellous';
  return mat;
}

/**
 * Ghosted deep-blue translucent neighboring bone silhouette (preserves joint-line & fibula context)
 * with refined Fresnel rim clarity.
 */
export function createGhostedNeighborMaterial(): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#274c8a'),
    emissive: new THREE.Color('#0c1c3e'),
    emissiveIntensity: 0.52,
    roughness: 0.28,
    metalness: 0.06,
    clearcoat: 0.25,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.85,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  mat.userData.kind = 'neighbor';
  return mat;
}

/**
 * Luminous Fresnel Glass-Sculpture shader for 3D Neuropathology outer cortex.
 * Keeps sulci and gyral silhouettes razor-sharp while remaining crystal-clear in the center
 * so deep hippocampi, ventricles, thalami, and brainstem nuclei shine through unobstructed.
 */
export function createGlassBrainMaterial(tint = '#6a89bd', opacity = 0.2): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    clipping: true,
    uniforms: {
      uColor: { value: new THREE.Color(tint) },
      uRimColor: { value: new THREE.Color('#b6d4ff') },
      uOpacity: { value: opacity },
      uHover: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      #include <common>
      #include <clipping_planes_pars_vertex>
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <clipping_planes_pars_fragment>
      uniform vec3 uColor;
      uniform vec3 uRimColor;
      uniform float uOpacity;
      uniform float uHover;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        #include <clipping_planes_fragment>
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewDir);
        float ndotv = clamp(abs(dot(n, v)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.35);
        // Subtle top-left studio specular sheen on gyral crowns
        vec3 lightDir = normalize(vec3(0.45, 0.72, 0.55));
        float spec = pow(max(dot(reflect(-lightDir, n), v), 0.0), 18.0) * 0.28;

        vec3 baseCol = mix(uColor * 0.72, uRimColor, fresnel * 0.72) + vec3(spec);
        baseCol += vec3(0.24, 0.19, 0.08) * uHover;
        float alpha = clamp(uOpacity * (0.28 + fresnel * 2.15) + spec * 0.35 + uHover * 0.18, 0.03, 0.68);
        gl_FragColor = vec4(baseCol, alpha);
      }
    `,
  });
  mat.userData.kind = 'glass';
  return mat;
}
