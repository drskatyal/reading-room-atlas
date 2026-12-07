import * as THREE from 'three';

/**
 * Real-time Computed Radiograph (Simulated X-Ray) GLSL ShaderMaterial.
 * Uses view-normal Fresnel attenuation + subtle cortical edge boost to simulate
 * a clinical AP / Lateral radiograph directly on any 3D anatomical mesh.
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
        // Cortical rim is dense (bright white on radiograph), medullary core is semi-lucent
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
 * Restrained museum-obsidian ivory cortical bone material.
 */
export function createCorticalBoneMaterial(colorHex?: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex ?? '#e8dfd1'),
    roughness: 0.42,
    metalness: 0.04,
  });
}

/**
 * Exposed crimson cancellous / trabecular interior material for fracture cleavage planes.
 */
export function createCancellousInteriorMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#962d3c'),
    roughness: 0.88,
    metalness: 0.02,
    emissive: new THREE.Color('#3a0b12'),
    emissiveIntensity: 0.32,
    side: THREE.DoubleSide,
  });
}

/**
 * Ghosted deep-blue translucent neighboring bone silhouette (preserves joint-line & fibula context).
 */
export function createGhostedNeighborMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#27477a'),
    emissive: new THREE.Color('#0c1a38'),
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.05,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * Translucent glass-cortex material for 3D Neuropathology so deep tracts/ventricles/lesions shine through.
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
