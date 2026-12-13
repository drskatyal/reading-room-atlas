import * as THREE from 'three';
import type { SculptedPartSpec } from './hipAnatomySculptor';

// Anatomical Coordinate Frame — EXACTLY matched to `public/models/brain-anatomical.glb`
// after `rotX(-PI/2)` and normalization (`scale = 2.6 / maxDim`, full size ~ [2.03, 2.40, 2.60]):
//   -X = Patient Right Hemisphere   |  +X = Patient Left Hemisphere
//   +Y = Superior / Vertex          |  -Y = Inferior / Skull Base
//   +Z = Anterior / Frontal Pole    |  -Z = Posterior / Occipital Pole
//
// Measured real GLB landmarks (units):
//   pituitary-gland:         [ 0.00, -0.27,  0.38]
//   hypothalamus:            [ 0.00, -0.08,  0.31]
//   midbrain:                [ 0.00, -0.15,  0.02]
//   pons (anterior belly):   [ 0.00, -0.45,  0.25]
//   right-insula:            [-0.51,  0.22,  0.24]
//   right-internal-capsule:  [-0.27,  0.19,  0.17]
//   right-putamen (lateral): [-0.40,  0.16,  0.20]
//   right-lateral-ventricle: [-0.28,  0.11, -0.11]

export const STROKE_MM_PER_UNIT = 53.0;

/* ----------------------------------------------------------------------------
 * SDF Primitives & Smooth Watertight Surface Nets Mesher (with ∇SDF winding)
 * ---------------------------------------------------------------------------- */

type SdfFn = (x: number, y: number, z: number) => number;

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

function sdEllipsoid(
  px: number,
  py: number,
  pz: number,
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number
): number {
  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  const k0 = Math.hypot(dx / rx, dy / ry, dz / rz);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const k1 = Math.hypot(dx / (rx * rx), dy / (ry * ry), dz / (rz * rz));
  return (k0 * (k0 - 1)) / Math.max(k1, 1e-6);
}

function sdfGrad(sdf: SdfFn, x: number, y: number, z: number, eps: number): [number, number, number] {
  const gx = sdf(x + eps, y, z) - sdf(x - eps, y, z);
  const gy = sdf(x, y + eps, z) - sdf(x, y - eps, z);
  const gz = sdf(x, y, z + eps) - sdf(x, y, z - eps);
  const len = Math.hypot(gx, gy, gz) || 1;
  return [gx / len, gy / len, gz / len];
}

const CUBE_EDGES: ReadonlyArray<[number, number]> = [
  [0, 1], [1, 3], [3, 2], [2, 0],
  [4, 5], [5, 7], [7, 6], [6, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

const CORNER_OFFSETS: ReadonlyArray<[number, number, number]> = [
  [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
  [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
];

function extractSmoothSdfMesh(
  sdf: SdfFn,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  nx: number,
  ny: number,
  nz: number,
  uvScale = 0.85
): THREE.BufferGeometry {
  const dx = (maxX - minX) / nx;
  const dy = (maxY - minY) / ny;
  const dz = (maxZ - minZ) / nz;
  const eps = Math.min(dx, dy, dz) * 0.45;

  const gxN = nx + 1;
  const gyN = ny + 1;
  const gzN = nz + 1;
  const field = new Float32Array(gxN * gyN * gzN);
  const fIdx = (i: number, j: number, k: number) => (k * gyN + j) * gxN + i;

  for (let k = 0; k < gzN; k++) {
    const z = minZ + k * dz;
    for (let j = 0; j < gyN; j++) {
      const y = minY + j * dy;
      for (let i = 0; i < gxN; i++) {
        field[fIdx(i, j, k)] = sdf(minX + i * dx, y, z);
      }
    }
  }

  const cellVert = new Int32Array(nx * ny * nz).fill(-1);
  const cIdx = (i: number, j: number, k: number) => (k * ny + j) * nx + i;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const cVals = new Float32Array(8);

  for (let k = 0; k < nz; k++) {
    const z0 = minZ + k * dz;
    for (let j = 0; j < ny; j++) {
      const y0 = minY + j * dy;
      for (let i = 0; i < nx; i++) {
        let negMask = 0;
        for (let c = 0; c < 8; c++) {
          const [ox, oy, oz] = CORNER_OFFSETS[c];
          const v = field[fIdx(i + ox, j + oy, k + oz)];
          cVals[c] = v;
          if (v < 0) negMask |= 1 << c;
        }
        if (negMask === 0 || negMask === 255) continue;

        const x0 = minX + i * dx;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let hits = 0;
        for (let e = 0; e < 12; e++) {
          const [a, b] = CUBE_EDGES[e];
          const va = cVals[a];
          const vb = cVals[b];
          if ((va < 0) === (vb < 0)) continue;
          const t = Math.max(0.05, Math.min(0.95, va / (va - vb)));
          const [ax, ay, az] = CORNER_OFFSETS[a];
          const [bx, by, bz] = CORNER_OFFSETS[b];
          sx += x0 + (ax + (bx - ax) * t) * dx;
          sy += y0 + (ay + (by - ay) * t) * dy;
          sz += z0 + (az + (bz - az) * t) * dz;
          hits++;
        }
        if (hits === 0) continue;

        let px = sx / hits;
        let py = sy / hits;
        let pz = sz / hits;

        for (let it = 0; it < 2; it++) {
          const d = sdf(px, py, pz);
          const [nxG, nyG, nzG] = sdfGrad(sdf, px, py, pz, eps);
          const step = Math.max(-0.45 * dx, Math.min(0.45 * dx, d));
          px -= nxG * step;
          py -= nyG * step;
          pz -= nzG * step;
        }

        const [nxF, nyF, nzF] = sdfGrad(sdf, px, py, pz, eps);
        cellVert[cIdx(i, j, k)] = positions.length / 3;
        positions.push(px, py, pz);
        normals.push(nxF, nyF, nzF);

        const ax = Math.abs(nxF);
        const ay = Math.abs(nyF);
        const az = Math.abs(nzF);
        if (ax >= ay && ax >= az) uvs.push(pz * uvScale, py * uvScale);
        else if (ay >= ax && ay >= az) uvs.push(px * uvScale, pz * uvScale);
        else uvs.push(px * uvScale, py * uvScale);
      }
    }
  }

  const indices: number[] = [];
  const emitQuad = (v0: number, v1: number, v2: number, v3: number) => {
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) return;
    const p0x = positions[v0 * 3];
    const p0y = positions[v0 * 3 + 1];
    const p0z = positions[v0 * 3 + 2];
    const e1x = positions[v1 * 3] - p0x;
    const e1y = positions[v1 * 3 + 1] - p0y;
    const e1z = positions[v1 * 3 + 2] - p0z;
    const e2x = positions[v2 * 3] - p0x;
    const e2y = positions[v2 * 3 + 1] - p0y;
    const e2z = positions[v2 * 3 + 2] - p0z;
    const crx = e1y * e2z - e1z * e2y;
    const cry = e1z * e2x - e1x * e2z;
    const crz = e1x * e2y - e1y * e2x;
    const avgNx = normals[v0 * 3] + normals[v1 * 3] + normals[v2 * 3] + normals[v3 * 3];
    const avgNy = normals[v0 * 3 + 1] + normals[v1 * 3 + 1] + normals[v2 * 3 + 1] + normals[v3 * 3 + 1];
    const avgNz = normals[v0 * 3 + 2] + normals[v1 * 3 + 2] + normals[v2 * 3 + 2] + normals[v3 * 3 + 2];
    if (crx * avgNx + cry * avgNy + crz * avgNz >= 0) {
      indices.push(v0, v1, v2, v0, v2, v3);
    } else {
      indices.push(v0, v2, v1, v0, v3, v2);
    }
  };

  for (let k = 1; k < nz; k++) {
    for (let j = 1; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const va = field[fIdx(i, j, k)];
        const vb = field[fIdx(i + 1, j, k)];
        if ((va < 0) === (vb < 0)) continue;
        emitQuad(cIdx(i, j - 1, k - 1), cIdx(i, j, k - 1), cIdx(i, j, k), cIdx(i, j - 1, k));
      }
    }
  }
  for (let k = 1; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 1; i < nx; i++) {
        const va = field[fIdx(i, j, k)];
        const vb = field[fIdx(i, j + 1, k)];
        if ((va < 0) === (vb < 0)) continue;
        emitQuad(cIdx(i - 1, j, k - 1), cIdx(i - 1, j, k), cIdx(i, j, k), cIdx(i, j, k - 1));
      }
    }
  }
  for (let k = 0; k < nz; k++) {
    for (let j = 1; j < ny; j++) {
      for (let i = 1; i < nx; i++) {
        const va = field[fIdx(i, j, k)];
        const vb = field[fIdx(i, j, k + 1)];
        if ((va < 0) === (vb < 0)) continue;
        emitQuad(cIdx(i - 1, j - 1, k), cIdx(i, j - 1, k), cIdx(i, j, k), cIdx(i - 1, j, k));
      }
    }
  }

  const resolved: number[] = [];
  for (let n = 0; n < indices.length; n += 3) {
    const a = cellVert[indices[n]];
    const b = cellVert[indices[n + 1]];
    const c = cellVert[indices[n + 2]];
    if (a >= 0 && b >= 0 && c >= 0) resolved.push(a, b, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(resolved);
  return geo;
}

/* ----------------------------------------------------------------------------
 * Watertight Domed Vessel Tube Builder (Zero Flat Open Cylinder Caps!)
 * ---------------------------------------------------------------------------- */

interface VesselBranch {
  points: Array<[number, number, number]>;
  rStart: number;
  rEnd: number;
  tubularSegs?: number;
  radialSegs?: number;
}

function mergeNonIndexedGeos(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonEmpty = geos.filter((g) => g.getAttribute('position')?.count > 0);
  if (nonEmpty.length === 0) return new THREE.BufferGeometry();
  const posAll: number[] = [];
  const normAll: number[] = [];
  const uvAll: number[] = [];

  for (const raw of nonEmpty) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      posAll.push(p.getX(i), p.getY(i), p.getZ(i));
      normAll.push(n.getX(i), n.getY(i), n.getZ(i));
      if (uv) uvAll.push(uv.getX(i), uv.getY(i));
      else uvAll.push(0, 0);
    }
    if (g !== raw) g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(posAll, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normAll, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvAll, 2));
  return out;
}

function buildDomedVesselSegment(branch: VesselBranch): THREE.BufferGeometry {
  const pts = branch.points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  const tSegs = branch.tubularSegs ?? 20;
  const rSegs = branch.radialSegs ?? 12;

  const frames = curve.computeFrenetFrames(tSegs, false);
  const sampled = curve.getSpacedPoints(tSegs);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tSegs; i++) {
    const u = i / tSegs;
    const rad = branch.rStart + (branch.rEnd - branch.rStart) * u;
    const c = sampled[i];
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= rSegs; j++) {
      const v = j / rSegs;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const nx = N.x * cosT + B.x * sinT;
      const ny = N.y * cosT + B.y * sinT;
      const nz = N.z * cosT + B.z * sinT;
      positions.push(c.x + nx * rad, c.y + ny * rad, c.z + nz * rad);
      normals.push(nx, ny, nz);
      uvs.push(u * 2.0, v);
    }
  }

  const stride = rSegs + 1;
  for (let i = 0; i < tSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const tube = new THREE.BufferGeometry();
  tube.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  tube.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  tube.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  tube.setIndex(indices);

  const capA = new THREE.SphereGeometry(branch.rStart * 0.90, rSegs, 8);
  capA.translate(sampled[0].x, sampled[0].y, sampled[0].z);
  const capB = new THREE.SphereGeometry(branch.rEnd * 0.88, rSegs, 8);
  const last = sampled[sampled.length - 1];
  capB.translate(last.x, last.y, last.z);

  const merged = mergeNonIndexedGeos([tube, capA, capB]);
  tube.dispose();
  capA.dispose();
  capB.dispose();
  return merged;
}

function buildVesselTree(branches: VesselBranch[]): THREE.BufferGeometry {
  const parts = branches.map(buildDomedVesselSegment);
  const merged = mergeNonIndexedGeos(parts);
  for (const p of parts) p.dispose();
  return merged;
}

/* ----------------------------------------------------------------------------
 * Module-Level Geometry Cache (always returns .clone()!)
 * ---------------------------------------------------------------------------- */

const geoCache = new Map<string, THREE.BufferGeometry>();

function cached(key: string, builder: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = geoCache.get(key);
  if (!g) {
    g = builder();
    geoCache.set(key, g);
  }
  return g.clone();
}

/* ----------------------------------------------------------------------------
 * Anatomically Anchored Circle of Willis (Strictly Matched to brain-anatomical.glb!)
 * ---------------------------------------------------------------------------- */

function getPosteriorCirculationGeo(): THREE.BufferGeometry {
  return cached('cow-post-v4', () =>
    buildVesselTree([
      // Bilateral V4 Vertebral Arteries ascending into midline Basilar Artery
      {
        points: [
          [-0.14, -0.84, -0.04],
          [-0.09, -0.69, 0.14],
          [0.0, -0.58, 0.24],
        ],
        rStart: 0.024,
        rEnd: 0.024,
      },
      {
        points: [
          [0.14, -0.84, -0.04],
          [0.09, -0.69, 0.14],
          [0.0, -0.58, 0.24],
        ],
        rStart: 0.024,
        rEnd: 0.024,
      },
      // Bilateral PICA
      {
        points: [
          [-0.10, -0.72, 0.09],
          [-0.22, -0.74, -0.08],
          [-0.30, -0.68, -0.34],
        ],
        rStart: 0.011,
        rEnd: 0.007,
      },
      {
        points: [
          [0.10, -0.72, 0.09],
          [0.22, -0.74, -0.08],
          [0.30, -0.68, -0.34],
        ],
        rStart: 0.011,
        rEnd: 0.007,
      },
      // Basilar Artery along anterior midline of Pons
      {
        points: [
          [0.0, -0.58, 0.24],
          [0.0, -0.38, 0.27],
          [0.0, -0.20, 0.24],
        ],
        rStart: 0.031,
        rEnd: 0.028,
      },
      // Bilateral AICA & SCA
      {
        points: [
          [0.0, -0.49, 0.25],
          [-0.18, -0.50, 0.16],
          [-0.32, -0.48, -0.04],
        ],
        rStart: 0.010,
        rEnd: 0.006,
      },
      {
        points: [
          [0.0, -0.49, 0.25],
          [0.18, -0.50, 0.16],
          [0.32, -0.48, -0.04],
        ],
        rStart: 0.010,
        rEnd: 0.006,
      },
      {
        points: [
          [0.0, -0.24, 0.25],
          [-0.16, -0.26, 0.16],
          [-0.28, -0.30, -0.10],
          [-0.30, -0.36, -0.38],
        ],
        rStart: 0.013,
        rEnd: 0.008,
      },
      {
        points: [
          [0.0, -0.24, 0.25],
          [0.16, -0.26, 0.16],
          [0.28, -0.30, -0.10],
          [0.30, -0.36, -0.38],
        ],
        rStart: 0.013,
        rEnd: 0.008,
      },
      // Bilateral P1 -> P2 PCAs wrapping around Midbrain
      {
        points: [
          [0.0, -0.20, 0.24],
          [-0.14, -0.18, 0.19],
          [-0.25, -0.16, 0.02],
          [-0.24, -0.14, -0.32],
          [-0.20, -0.10, -0.66],
        ],
        rStart: 0.022,
        rEnd: 0.013,
      },
      {
        points: [
          [0.0, -0.20, 0.24],
          [0.14, -0.18, 0.19],
          [0.25, -0.16, 0.02],
          [0.24, -0.14, -0.32],
          [0.20, -0.10, -0.66],
        ],
        rStart: 0.022,
        rEnd: 0.013,
      },
      // Bilateral PComm bridges connecting posterior & anterior rings
      {
        points: [
          [-0.19, -0.14, 0.37],
          [-0.17, -0.16, 0.28],
          [-0.14, -0.18, 0.19],
        ],
        rStart: 0.014,
        rEnd: 0.014,
      },
      {
        points: [
          [0.19, -0.14, 0.37],
          [0.17, -0.16, 0.28],
          [0.14, -0.18, 0.19],
        ],
        rStart: 0.014,
        rEnd: 0.014,
      },
    ])
  );
}

function getCircleOfWillisBase(opts: {
  excludeRightM1?: boolean;
  excludeRightDistalMca?: boolean;
  narrowRightIca?: boolean;
}): THREE.BufferGeometry {
  const key = `cow-ant-v4-${Number(Boolean(opts.excludeRightM1))}-${Number(Boolean(opts.excludeRightDistalMca))}-${Number(Boolean(opts.narrowRightIca))}`;
  return cached(key, () => {
    const rIcaR = opts.narrowRightIca ? 0.015 : 0.031;
    const branches: VesselBranch[] = [
      // Right Carotid Siphon & Supraclinoid ICA (authentic S-curve hugging pituitary [0, -0.27, 0.38])
      {
        points: [
          [-0.23, -0.68, 0.20],
          [-0.22, -0.48, 0.34],
          [-0.20, -0.32, 0.48],
          [-0.19, -0.20, 0.44],
          [-0.19, -0.08, 0.38],
        ],
        rStart: rIcaR,
        rEnd: 0.029,
      },
      // Left Carotid Siphon & Supraclinoid ICA
      {
        points: [
          [0.23, -0.68, 0.20],
          [0.22, -0.48, 0.34],
          [0.20, -0.32, 0.48],
          [0.19, -0.20, 0.44],
          [0.19, -0.08, 0.38],
        ],
        rStart: 0.031,
        rEnd: 0.029,
      },
      // Bilateral Ophthalmic Arteries
      {
        points: [
          [-0.20, -0.28, 0.47],
          [-0.22, -0.26, 0.62],
        ],
        rStart: 0.010,
        rEnd: 0.007,
      },
      {
        points: [
          [0.20, -0.28, 0.47],
          [0.22, -0.26, 0.62],
        ],
        rStart: 0.010,
        rEnd: 0.007,
      },
      // Bilateral A1 ACAs -> AComm ([0, -0.02, 0.56]) -> A2 Pericallosal & Callosomarginal arches
      {
        points: [
          [-0.19, -0.08, 0.38],
          [-0.11, -0.04, 0.50],
          [-0.03, -0.02, 0.56],
          [-0.03, 0.22, 0.64],
          [-0.03, 0.48, 0.48],
          [-0.03, 0.58, 0.05],
          [-0.03, 0.44, -0.34],
        ],
        rStart: 0.021,
        rEnd: 0.012,
      },
      {
        points: [
          [0.19, -0.08, 0.38],
          [0.11, -0.04, 0.50],
          [0.03, -0.02, 0.56],
          [0.03, 0.22, 0.64],
          [0.03, 0.48, 0.48],
          [0.03, 0.58, 0.05],
          [0.03, 0.44, -0.34],
        ],
        rStart: 0.021,
        rEnd: 0.012,
      },
      // Bilateral Callosomarginal branches off A2
      {
        points: [
          [-0.03, 0.34, 0.58],
          [-0.05, 0.60, 0.46],
          [-0.06, 0.74, 0.18],
        ],
        rStart: 0.012,
        rEnd: 0.008,
      },
      {
        points: [
          [0.03, 0.34, 0.58],
          [0.05, 0.60, 0.46],
          [0.06, 0.74, 0.18],
        ],
        rStart: 0.012,
        rEnd: 0.008,
      },
      // Anterior Communicating Artery (AComm)
      {
        points: [
          [-0.035, -0.02, 0.56],
          [0.0, -0.02, 0.565],
          [0.035, -0.02, 0.56],
        ],
        rStart: 0.016,
        rEnd: 0.016,
      },
      // Left M1 MCA trunk + Lateral Lenticulostriate Perforators + M2/M3 Insular fan (patent control)
      {
        points: [
          [0.19, -0.08, 0.38],
          [0.36, -0.05, 0.34],
          [0.52, 0.02, 0.29],
        ],
        rStart: 0.027,
        rEnd: 0.022,
      },
      {
        points: [
          [0.34, -0.05, 0.34],
          [0.37, 0.06, 0.28],
          [0.39, 0.18, 0.22],
        ],
        rStart: 0.007,
        rEnd: 0.005,
      },
      {
        points: [
          [0.42, -0.02, 0.32],
          [0.43, 0.08, 0.25],
          [0.44, 0.19, 0.18],
        ],
        rStart: 0.007,
        rEnd: 0.005,
      },
      {
        points: [
          [0.52, 0.02, 0.29],
          [0.62, 0.18, 0.36],
          [0.72, 0.42, 0.44],
        ],
        rStart: 0.018,
        rEnd: 0.010,
      },
      {
        points: [
          [0.52, 0.02, 0.29],
          [0.64, 0.24, 0.16],
          [0.74, 0.46, -0.02],
        ],
        rStart: 0.018,
        rEnd: 0.010,
      },
      {
        points: [
          [0.52, 0.02, 0.29],
          [0.64, 0.12, -0.04],
          [0.72, 0.22, -0.34],
        ],
        rStart: 0.017,
        rEnd: 0.010,
      },
    ];

    if (!opts.excludeRightM1) {
      branches.push(
        {
          points: [
            [-0.19, -0.08, 0.38],
            [-0.36, -0.05, 0.34],
            [-0.52, 0.02, 0.29],
          ],
          rStart: 0.027,
          rEnd: 0.022,
        },
        {
          points: [
            [-0.34, -0.05, 0.34],
            [-0.37, 0.06, 0.28],
            [-0.39, 0.18, 0.22],
          ],
          rStart: 0.007,
          rEnd: 0.005,
        },
        {
          points: [
            [-0.42, -0.02, 0.32],
            [-0.43, 0.08, 0.25],
            [-0.44, 0.19, 0.18],
          ],
          rStart: 0.007,
          rEnd: 0.005,
        }
      );
    }

    if (!opts.excludeRightDistalMca) {
      branches.push(
        {
          points: [
            [-0.52, 0.02, 0.29],
            [-0.62, 0.18, 0.36],
            [-0.72, 0.42, 0.44],
          ],
          rStart: 0.020,
          rEnd: 0.013,
        },
        {
          points: [
            [-0.52, 0.02, 0.29],
            [-0.64, 0.24, 0.16],
            [-0.74, 0.46, -0.02],
          ],
          rStart: 0.020,
          rEnd: 0.013,
        },
        {
          points: [
            [-0.52, 0.02, 0.29],
            [-0.64, 0.12, -0.04],
            [-0.72, 0.22, -0.34],
          ],
          rStart: 0.019,
          rEnd: 0.012,
        }
      );
    }

    return buildVesselTree(branches);
  });
}

function getRightDistalMcaTree(): THREE.BufferGeometry {
  return cached('cow-v2-right-distal-mca', () =>
    buildVesselTree([
      {
        points: [
          [-0.52, 0.02, 0.29],
          [-0.62, 0.18, 0.36],
          [-0.72, 0.42, 0.44],
        ],
        rStart: 0.020,
        rEnd: 0.013,
      },
      {
        points: [
          [-0.52, 0.02, 0.29],
          [-0.64, 0.24, 0.16],
          [-0.74, 0.46, -0.02],
        ],
        rStart: 0.020,
        rEnd: 0.013,
      },
      {
        points: [
          [-0.52, 0.02, 0.29],
          [-0.64, 0.12, -0.04],
          [-0.72, 0.22, -0.34],
        ],
        rStart: 0.019,
        rEnd: 0.012,
      },
    ])
  );
}

/* ----------------------------------------------------------------------------
 * Anatomically Conformal Dural Venous Sinuses (Hugging Real Brain Interhemispheric Crest)
 * ---------------------------------------------------------------------------- */

function getDuralSinusesGeo(expandedSss = false): THREE.BufferGeometry {
  return cached(`sinus-v2-${expandedSss ? 'exp' : 'norm'}`, () => {
    const rMult = expandedSss ? 1.48 : 1.0;
    const branches: VesselBranch[] = [
      // Superior Sagittal Sinus arching over the real interhemispheric fissure (frontal pole -> vertex -> torcula)
      {
        points: [
          [0, 0.34, 1.24],
          [0, 0.94, 0.88],
          [0, 1.24, 0.18],
          [0, 1.08, -0.58],
          [0, 0.56, -1.14],
          [0, -0.10, -1.32],
        ],
        rStart: 0.026 * rMult,
        rEnd: 0.056 * rMult,
        tubularSegs: 30,
      },
      // Right Transverse -> Sigmoid Sinus hugging occipital/cerebellar tentorial groove
      {
        points: [
          [0, -0.10, -1.32],
          [-0.44, -0.16, -1.16],
          [-0.76, -0.26, -0.78],
          [-0.74, -0.56, -0.44],
        ],
        rStart: 0.042,
        rEnd: 0.032,
      },
      // Left Transverse -> Sigmoid Sinus
      {
        points: [
          [0, -0.10, -1.32],
          [0.44, -0.16, -1.16],
          [0.76, -0.26, -0.78],
          [0.74, -0.56, -0.44],
        ],
        rStart: 0.038,
        rEnd: 0.028,
      },
      // Straight Sinus draining along tentorial apex to Torcula
      {
        points: [
          [0, 0.12, -0.22],
          [0, 0.04, -0.74],
          [0, -0.10, -1.32],
        ],
        rStart: 0.020,
        rEnd: 0.030,
      },
    ];
    return buildVesselTree(branches);
  });
}

/* ----------------------------------------------------------------------------
 * Sleek Cranial Suture Arcs (Coronal & Lambdoid) + Midline Falx Cerebri
 * Hugs the real brain envelope cleanly — NO soap-bubble skull!
 * ---------------------------------------------------------------------------- */

function getCranialSuturesGeo(): THREE.BufferGeometry {
  return cached('sutures-v2', () => {
    const coronalPts: Array<[number, number, number]> = [];
    const lambdoidPts: Array<[number, number, number]> = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const ang = -Math.PI * 0.56 + t * Math.PI * 1.12;
      // Coronal suture arc just outside the real frontal/parietal convexity (z ~ +0.40)
      const cx = Math.sin(ang) * 1.07;
      const cy = Math.cos(ang) * 1.16 + 0.12;
      const cz = 0.42 - Math.abs(Math.sin(ang)) * 0.14;
      coronalPts.push([cx, cy, cz]);

      // Lambdoid suture arc across parieto-occipital junction (z ~ -0.82)
      const lx = Math.sin(ang) * 0.98;
      const ly = Math.cos(ang) * 1.04 + 0.06;
      const lz = -0.82 - Math.cos(ang) * 0.14;
      lambdoidPts.push([lx, ly, lz]);
    }
    return buildVesselTree([
      { points: coronalPts, rStart: 0.017, rEnd: 0.017, tubularSegs: 28, radialSegs: 10 },
      { points: lambdoidPts, rStart: 0.017, rEnd: 0.017, tubularSegs: 28, radialSegs: 10 },
    ]);
  });
}

function getFalxCerebriGeo(): THREE.BufferGeometry {
  return cached('falx-v2', () => {
    const sdf: SdfFn = (x, y, z) => {
      const sheet = Math.abs(x) - 0.015;
      const outer = sdEllipsoid(x, y, z, 0, 0.14, 0.0, 0.60, 1.06, 1.24);
      const innerCut = -(sdEllipsoid(x, y, z, 0, -0.05, 0.06, 0.65, 0.52, 0.66));
      return smax(smax(smax(sheet, outer, 0.025), innerCut, 0.04), -y - 0.12, 0.03);
    };
    return extractSmoothSdfMesh(sdf, -0.14, 0.14, -0.26, 1.32, -1.36, 1.36, 10, 34, 38);
  });
}

/* ----------------------------------------------------------------------------
 * Conformal Extra-Axial Hemorrhages (EDH vs SDH) Sculpted to Real Brain Convexity
 * ---------------------------------------------------------------------------- */

function getConformalEdhLensGeo(): THREE.BufferGeometry {
  return cached('edh-lens-v3', () => {
    // Smooth analytical biconvex (lentiform) right temporoparietal arterial hematoma
    // Strictly bounded between Coronal Suture (z ~ +0.34) and Lambdoid Suture (z ~ -0.72) — ZERO SDF striping!
    const uSegs = 28;
    const vSegs = 36;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    // Build closed smooth lenticular disc in local space (thickness along X, height along Y, AP along Z)
    const rxOuter = 0.24; // outer convex bulge toward inner calvarial table
    const rxInner = 0.14; // inner convex bulge indenting right temporoparietal cortex
    const ry = 0.42;
    const rz = 0.48; // span ~ 0.96 -> fits cleanly inside Coronal (+0.34) to Lambdoid (-0.72)
    const cx = -1.04;
    const cy = 0.14;
    const cz = -0.18;

    for (let iu = 0; iu <= uSegs; iu++) {
      // phi: 0 (outer pole) -> PI/2 (sharp lens rim) -> PI (inner pole)
      const phi = (iu / uSegs) * Math.PI;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);
      const isOuter = cosP >= 0;
      const xBulge = isOuter ? -Math.pow(cosP, 0.85) * rxOuter : Math.pow(-cosP, 0.85) * rxInner;
      for (let iv = 0; iv <= vSegs; iv++) {
        const theta = (iv / vSegs) * Math.PI * 2;
        const dy = Math.sin(theta) * sinP * ry;
        const dz = Math.cos(theta) * sinP * rz;
        // Gently conform lens sheet onto the curved lateral convexity of brain-anatomical.glb
        const curveBend = (dy * dy * 0.28 + dz * dz * 0.22);
        const px = cx + xBulge + curveBend;
        const py = cy + dy;
        const pz = cz + dz;
        positions.push(px, py, pz);
        uvs.push(iv / vSegs, iu / uSegs);
      }
    }

    const stride = vSegs + 1;
    for (let iu = 0; iu < uSegs; iu++) {
      for (let iv = 0; iv < vSegs; iv++) {
        const a = iu * stride + iv;
        const b = (iu + 1) * stride + iv;
        const c = (iu + 1) * stride + iv + 1;
        const d = iu * stride + iv + 1;
        indices.push(a, d, b, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  });
}

function getConformalSdhCrescentGeo(): THREE.BufferGeometry {
  return cached('sdh-crescent-v3', () => {
    // Smooth analytical concavo-convex (crescentic) right hemispheric venous subdural layer
    // Sweeps continuously ACROSS both Coronal & Lambdoid sutures from frontal to occipital pole,
    // tapering cleanly at the midline Falx Cerebri and supratentorial base — ZERO SDF striping!
    const latSegs = 28; // from midline falx edge down to lateral temporal base
    const apSegs = 40;  // from anterior frontal pole to posterior occipital pole

    const outerPos: number[] = [];
    const innerPos: number[] = [];
    const uvs: number[] = [];

    const evalPoint = (u: number, v: number, thickSign: number): [number, number, number] => {
      // u in [0, 1]: polar angle from midline falx (0.10 rad) down to lateral base (1.42 rad)
      // v in [0, 1]: AP angle from anterior frontal (-1.28 rad) to posterior occipital (+1.32 rad)
      const alpha = 0.11 + u * 1.26;
      const beta = -1.26 + v * 2.54;
      // Smooth crescentic thickness profile: thickest over mid-convexity, tapering cleanly to 0 at edges!
      const edgeU = Math.sin(u * Math.PI);
      const edgeV = Math.sin(v * Math.PI);
      const thick = 0.088 * Math.pow(edgeU * edgeV, 0.55);

      const baseRx = 1.02;
      const baseRy = 1.14;
      const baseRz = 1.27;
      const rOff = thickSign > 0 ? 0.05 + thick : 0.02;

      const sinA = Math.sin(alpha);
      const cosA = Math.cos(alpha);
      const cosB = Math.cos(beta);
      const sinB = Math.sin(beta);

      const nx = -sinA * cosB;
      const ny = cosA * cosB;
      const nz = sinB;

      // Clamp gently near midline falx (x <= -0.07) and above tentorium
      const x = Math.min(-0.07, nx * (baseRx + rOff) - 0.02);
      const y = ny * (baseRy + rOff) + 0.08;
      const z = nz * (baseRz + rOff);
      return [x, y, z];
    };

    const stride = apSegs + 1;
    for (let i = 0; i <= latSegs; i++) {
      const u = i / latSegs;
      for (let j = 0; j <= apSegs; j++) {
        const v = j / apSegs;
        const [ox, oy, oz] = evalPoint(u, v, 1);
        const [ix, iy, iz] = evalPoint(u, v, -1);
        outerPos.push(ox, oy, oz);
        innerPos.push(ix, iy, iz);
        uvs.push(v, u);
      }
    }

    const nVerts = (latSegs + 1) * stride;
    const positions = [...outerPos, ...innerPos];
    const allUvs = [...uvs, ...uvs];
    const indices: number[] = [];

    // Outer convex surface (outward-wound)
    for (let i = 0; i < latSegs; i++) {
      for (let j = 0; j < apSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + j + 1;
        const d = i * stride + j + 1;
        indices.push(a, d, b, b, d, c);
      }
    }
    // Inner concave surface (inward-facing toward cortex)
    for (let i = 0; i < latSegs; i++) {
      for (let j = 0; j < apSegs; j++) {
        const a = nVerts + i * stride + j;
        const b = nVerts + (i + 1) * stride + j;
        const c = nVerts + (i + 1) * stride + j + 1;
        const d = nVerts + i * stride + j + 1;
        indices.push(a, b, d, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(allUvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  });
}

/* ----------------------------------------------------------------------------
 * Focal Neurovascular Pathologies Anchored to Real Brain Landmarks
 * ---------------------------------------------------------------------------- */

function getM1ThrombusCastGeo(): THREE.BufferGeometry {
  return cached('m1-thrombus-v2', () =>
    buildVesselTree([
      {
        points: [
          [-0.22, -0.075, 0.375],
          [-0.36, -0.050, 0.340],
          [-0.50, 0.012, 0.295],
        ],
        rStart: 0.044,
        rEnd: 0.039,
        tubularSegs: 20,
        radialSegs: 14,
      },
    ])
  );
}

function getM1ExpandedSleeveGeo(): THREE.BufferGeometry {
  return cached('m1-sleeve-v2', () =>
    buildVesselTree([
      {
        points: [
          [-0.19, -0.080, 0.380],
          [-0.36, -0.050, 0.340],
          [-0.53, 0.022, 0.288],
        ],
        rStart: 0.058,
        rEnd: 0.052,
        tubularSegs: 20,
        radialSegs: 14,
      },
    ])
  );
}

function getWatershedPearlsGeo(): THREE.BufferGeometry {
  return cached('watershed-pearls-v2', () => {
    // 6-bead "String of Pearls" internal borderzone infarcts coursing through right centrum semiovale
    const centers: Array<[number, number, number, number]> = [
      [-0.36, 0.44, 0.62, 0.095],
      [-0.38, 0.56, 0.38, 0.105],
      [-0.39, 0.62, 0.12, 0.110],
      [-0.38, 0.60, -0.14, 0.105],
      [-0.36, 0.52, -0.38, 0.100],
      [-0.33, 0.40, -0.60, 0.092],
    ];
    const parts = centers.map(([x, y, z, r]) => {
      const s = new THREE.SphereGeometry(r, 18, 14);
      s.scale(0.88, 0.92, 1.15);
      s.translate(x, y, z);
      return s;
    });
    const merged = mergeNonIndexedGeos(parts);
    for (const p of parts) p.dispose();
    return merged;
  });
}

function getIcaStenosisCollarGeo(): THREE.BufferGeometry {
  return cached('ica-stenosis-v2', () =>
    buildVesselTree([
      {
        points: [
          [-0.215, -0.56, 0.31],
          [-0.205, -0.45, 0.35],
          [-0.198, -0.35, 0.38],
        ],
        rStart: 0.054,
        rEnd: 0.048,
        tubularSegs: 14,
        radialSegs: 14,
      },
    ])
  );
}

function getAcommAneurysmDomeGeo(): THREE.BufferGeometry {
  return cached('acomm-dome-v3', () => {
    const neck = buildVesselTree([
      {
        points: [
          [0, -0.02, 0.565],
          [0, 0.04, 0.64],
          [0, 0.09, 0.70],
        ],
        rStart: 0.030,
        rEnd: 0.052,
        tubularSegs: 16,
        radialSegs: 16,
      },
    ]);
    const dome = new THREE.SphereGeometry(1, 32, 24);
    dome.scale(0.112, 0.108, 0.118);
    dome.translate(0.0, 0.10, 0.72);
    const merged = mergeNonIndexedGeos([neck, dome]);
    neck.dispose();
    dome.dispose();
    return merged;
  });
}

function getAcommBlebGeo(): THREE.BufferGeometry {
  return cached('acomm-bleb-v2', () => {
    const g = new THREE.SphereGeometry(0.046, 18, 14);
    g.scale(0.95, 1.15, 1.15);
    g.translate(0.03, 0.19, 0.80);
    return g;
  });
}

function getBasalCisternSahStarGeo(): THREE.BufferGeometry {
  return cached('sah-star-v3', () => {
    // Ultra-smooth analytical 5-pointed suprasellar pentagram + bilateral Sylvian & ambient cistern star (zero SDF checkerboard artifacts)
    const center = new THREE.SphereGeometry(1, 28, 20);
    center.scale(0.24, 0.085, 0.22);
    center.translate(0, -0.12, 0.36);

    const arms = buildVesselTree([
      // Anterior interhemispheric fissure arm
      {
        points: [
          [0, -0.12, 0.42],
          [0, -0.04, 0.66],
          [0, 0.05, 0.90],
        ],
        rStart: 0.072,
        rEnd: 0.032,
        tubularSegs: 16,
        radialSegs: 14,
      },
      // Right Sylvian fissure arm
      {
        points: [
          [-0.14, -0.11, 0.36],
          [-0.40, -0.03, 0.30],
          [-0.66, 0.06, 0.22],
        ],
        rStart: 0.082,
        rEnd: 0.036,
        tubularSegs: 16,
        radialSegs: 14,
      },
      // Left Sylvian fissure arm
      {
        points: [
          [0.14, -0.11, 0.36],
          [0.40, -0.03, 0.30],
          [0.66, 0.06, 0.22],
        ],
        rStart: 0.082,
        rEnd: 0.036,
        tubularSegs: 16,
        radialSegs: 14,
      },
      // Right ambient cistern arm
      {
        points: [
          [-0.12, -0.13, 0.24],
          [-0.20, -0.15, 0.0],
          [-0.26, -0.16, -0.24],
        ],
        rStart: 0.068,
        rEnd: 0.032,
        tubularSegs: 14,
        radialSegs: 14,
      },
      // Left ambient cistern arm
      {
        points: [
          [0.12, -0.13, 0.24],
          [0.20, -0.15, 0.0],
          [0.26, -0.16, -0.24],
        ],
        rStart: 0.068,
        rEnd: 0.032,
        tubularSegs: 14,
        radialSegs: 14,
      },
    ]);

    const merged = mergeNonIndexedGeos([center, arms]);
    center.dispose();
    arms.dispose();
    return merged;
  });
}

function getPutaminalIchGeo(): THREE.BufferGeometry {
  return cached('putaminal-ich-v4', () => {
    // Smooth analytical ovoid putaminal hematoma anchored strictly lateral to right-internal-capsule,
    // rising cleanly onto the ganglionic Axial Cut plane with zero surface intersection striping!
    const main = new THREE.SphereGeometry(1, 32, 24);
    main.scale(0.22, 0.24, 0.31);
    main.translate(-0.46, 0.30, 0.16);
    const spur = new THREE.SphereGeometry(1, 24, 18);
    spur.scale(0.14, 0.15, 0.18);
    spur.translate(-0.34, 0.32, 0.06);
    const merged = mergeNonIndexedGeos([main, spur]);
    main.dispose();
    spur.dispose();
    return merged;
  });
}

function getPutaminalIvhCastGeo(): THREE.BufferGeometry {
  return cached('putaminal-ivh-v4', () =>
    buildVesselTree([
      {
        points: [
          [-0.35, 0.30, 0.12],
          [-0.22, 0.32, 0.00],
          [-0.25, 0.28, -0.24],
          [-0.29, 0.22, -0.54],
        ],
        rStart: 0.072,
        rEnd: 0.078,
        tubularSegs: 20,
        radialSegs: 14,
      },
    ])
  );
}

function getPutaminalEdemaCuffGeo(): THREE.BufferGeometry {
  return cached('putaminal-edema-v4', () => {
    const g = new THREE.SphereGeometry(1, 24, 18);
    g.scale(0.30, 0.30, 0.40);
    g.translate(-0.46, 0.30, 0.16);
    return g;
  });
}

function getSssThrombusCastGeo(): THREE.BufferGeometry {
  return cached('sss-thrombus-v2', () =>
    buildVesselTree([
      {
        points: [
          [0, 1.18, 0.44],
          [0, 1.24, 0.04],
          [0, 1.06, -0.60],
          [0, 0.54, -1.14],
          [0, -0.08, -1.31],
        ],
        rStart: 0.036,
        rEnd: 0.056,
        tubularSegs: 28,
        radialSegs: 14,
      },
    ])
  );
}

function getEmptyDeltaRimGeo(): THREE.BufferGeometry {
  return cached('empty-delta-v2', () => {
    // Triangular enhancing dural wall outline around the central dark thrombus at the Torcula
    const tri: Array<[number, number, number]> = [
      [0, 0.01, -1.35],
      [-0.085, -0.15, -1.35],
      [0.085, -0.15, -1.35],
      [0, 0.01, -1.35],
    ];
    return buildVesselTree([{ points: tri, rStart: 0.016, rEnd: 0.016, tubularSegs: 16, radialSegs: 10 }]);
  });
}

/* ----------------------------------------------------------------------------
 * Sculpted Deep Brain Internal Structures (Caudate Nucleus, Lentiform Nucleus,
 * Corpus Callosum Arch) — Unveiled Cleanly in Peel Cortex & Deep Core Modes!
 * ---------------------------------------------------------------------------- */

function getCaudateNucleusGeo(sideSign: -1 | 1): THREE.BufferGeometry {
  return cached(`caudate-v1-${sideSign}`, () =>
    buildVesselTree([
      {
        // Classic C-shaped Caudate Nucleus: bulbous Head -> tapering Body -> curving Tail into temporal lobe
        points: [
          [sideSign * 0.18, 0.20, 0.46],
          [sideSign * 0.20, 0.34, 0.28],
          [sideSign * 0.21, 0.36, -0.06],
          [sideSign * 0.26, 0.24, -0.38],
          [sideSign * 0.34, 0.02, -0.32],
          [sideSign * 0.36, -0.08, 0.02],
        ],
        rStart: 0.105,
        rEnd: 0.032,
        tubularSegs: 28,
        radialSegs: 14,
      },
    ])
  );
}

function getLentiformNucleusGeo(sideSign: -1 | 1): THREE.BufferGeometry {
  return cached(`lentiform-v1-${sideSign}`, () => {
    // Almond/wedge-shaped Lentiform Nucleus (Putamen laterally + Globus Pallidus medially)
    // Nestled strictly lateral to internal-capsule (x ~ 0.27) and medial to insula (x ~ 0.51)
    const putamen = new THREE.SphereGeometry(1, 26, 20);
    putamen.scale(0.115, 0.175, 0.255);
    putamen.translate(sideSign * 0.40, 0.16, 0.19);
    const gp = new THREE.SphereGeometry(1, 22, 16);
    gp.scale(0.082, 0.125, 0.165);
    gp.translate(sideSign * 0.32, 0.13, 0.17);
    const merged = mergeNonIndexedGeos([putamen, gp]);
    putamen.dispose();
    gp.dispose();
    return merged;
  });
}

function getCorpusCallosumGeo(): THREE.BufferGeometry {
  return cached('corpus-callosum-v2', () => {
    // Smooth analytical C-shaped midline commissural arch (Genu -> Body -> Splenium) with zero SDF pinholes
    const archPts: Array<[number, number, number]> = [
      [0, 0.22, 0.52],
      [0, 0.36, 0.50],
      [0, 0.44, 0.28],
      [0, 0.46, -0.04],
      [0, 0.42, -0.34],
      [0, 0.28, -0.48],
    ];
    const centerArch = buildVesselTree([
      { points: archPts, rStart: 0.088, rEnd: 0.095, tubularSegs: 28, radialSegs: 16 },
      {
        points: archPts.map(([x, y, z]) => [x - 0.12, y - 0.01, z]),
        rStart: 0.072,
        rEnd: 0.082,
        tubularSegs: 24,
        radialSegs: 14,
      },
      {
        points: archPts.map(([x, y, z]) => [x + 0.12, y - 0.01, z]),
        rStart: 0.072,
        rEnd: 0.082,
        tubularSegs: 24,
        radialSegs: 14,
      },
    ]);
    return centerArch;
  });
}

export function buildDeepBrainNucleiSpecs(typeId?: string): SculptedPartSpec[] {
  const isMca = typeId === 'MCA-M1-ASPECTS';
  const isIch = typeId === 'Basal-Ganglia-ICH';
  return [
    {
      id: 'right-caudate-nucleus',
      label: 'Right Caudate Nucleus',
      corticalGeo: getCaudateNucleusGeo(-1),
      cancellousGeo: null,
      colorHex: isMca ? '#e57c68' : '#c69e8c',
      defaultColorHex: isMca ? '#e57c68' : '#c69e8c',
      anatomicalGroup: 'primary',
    },
    {
      id: 'left-caudate-nucleus',
      label: 'Left Caudate Nucleus',
      corticalGeo: getCaudateNucleusGeo(1),
      cancellousGeo: null,
      colorHex: '#c69e8c',
      defaultColorHex: '#c69e8c',
      anatomicalGroup: 'primary',
    },
    {
      id: 'right-lentiform-nucleus',
      label: 'Right Lentiform (Putamen & GP)',
      corticalGeo: getLentiformNucleusGeo(-1),
      cancellousGeo: null,
      colorHex: isMca ? '#e8685a' : '#ba8e7e',
      defaultColorHex: isMca ? '#e8685a' : '#ba8e7e',
      opacity: isIch ? 0.22 : undefined,
      anatomicalGroup: 'primary',
    },
    {
      id: 'left-lentiform-nucleus',
      label: 'Left Lentiform (Putamen & GP)',
      corticalGeo: getLentiformNucleusGeo(1),
      cancellousGeo: null,
      colorHex: '#ba8e7e',
      defaultColorHex: '#ba8e7e',
      anatomicalGroup: 'primary',
    },
    {
      id: 'corpus-callosum-arch',
      label: 'Corpus Callosum',
      corticalGeo: getCorpusCallosumGeo(),
      cancellousGeo: null,
      colorHex: '#e6ded0',
      defaultColorHex: '#e6ded0',
      opacity: isIch ? 0.20 : 0.72,
      anatomicalGroup: 'primary',
    },
  ];
}

/* ----------------------------------------------------------------------------
 * Main Export: Neurovascular Overlay Specs Anchored to `brain-anatomical.glb`
 * ---------------------------------------------------------------------------- */

export function buildStrokePartSpecs(typeId: string): SculptedPartSpec[] {
  const specs: SculptedPartSpec[] = [];

  const isMca = typeId === 'MCA-M1-ASPECTS';
  const isWatershed = typeId === 'Watershed-Infarct';
  const isEdh = typeId === 'Epidural-Hematoma';
  const isSdh = typeId === 'Subdural-Hematoma';
  const isSah = typeId === 'Aneurysmal-SAH';
  const isIch = typeId === 'Basal-Ganglia-ICH';
  const isCvst = typeId === 'Venous-Sinus-CVST';

  // 1. Complete 3D Circle of Willis split clearly into Anterior (ICA/MCA/ACA) & Posterior (Vertebrobasilar/PCA) rings!
  specs.push(
    {
      id: 'circle-of-willis',
      label: 'Anterior Circulation (ICA · MCA · ACA)',
      corticalGeo: getCircleOfWillisBase({
        excludeRightM1: isMca,
        excludeRightDistalMca: isMca,
        narrowRightIca: isWatershed,
      }),
      cancellousGeo: null,
      colorHex: '#cc4652',
      defaultColorHex: '#cc4652',
      anatomicalGroup: 'secondary',
      pinSublabel: typeId === 'Normal' ? 'ICA · A1/AComm · M1/M2' : undefined,
    },
    {
      id: 'posterior-circulation',
      label: 'Posterior Circulation (Basilar · PCA)',
      corticalGeo: getPosteriorCirculationGeo(),
      cancellousGeo: null,
      colorHex: '#d48658',
      defaultColorHex: '#d48658',
      anatomicalGroup: 'secondary',
      pinSublabel: typeId === 'Normal' ? 'Vertebral · Basilar · PComm · PCA' : undefined,
    }
  );

  // 2. Dural Venous Sinuses (translucent expanded sleeve in CVST so thrombus inside is crystal clear!)
  specs.push({
    id: 'dural-venous-sinuses',
    label: isCvst ? 'Distended Superior Sagittal Sinus' : 'Superior Sagittal & Transverse Sinuses',
    corticalGeo: getDuralSinusesGeo(isCvst),
    cancellousGeo: null,
    colorHex: isCvst ? '#6492c4' : '#3d638e',
    defaultColorHex: isCvst ? '#6492c4' : '#3d638e',
    opacity: isCvst ? 0.28 : 0.72,
    anatomicalGroup: 'secondary',
    pinSublabel: typeId === 'Normal' ? 'Patent SSS & Torcula' : undefined,
  });

  // 3. Cranial Suture Arcs + Midline Falx (shown on Normal, EDH & SDH so suture/falx boundaries are unmistakable!)
  if (typeId === 'Normal' || isEdh || isSdh) {
    specs.push({
      id: 'cranial-sutures',
      label: 'Coronal & Lambdoid Sutures',
      corticalGeo: getCranialSuturesGeo(),
      cancellousGeo: null,
      colorHex: '#ebd6a2',
      defaultColorHex: '#ebd6a2',
      anatomicalGroup: 'primary',
      pinSublabel: isEdh
        ? 'Strictly Bounds EDH Margin'
        : isSdh
          ? 'SDH Sweeps Freely Across Sutures'
          : 'Periosteal Dural Attachment Lines',
    });
  }

  if (isSdh || typeId === 'Normal') {
    specs.push({
      id: 'midline-falx',
      label: 'Midline Falx Cerebri',
      corticalGeo: getFalxCerebriGeo(),
      cancellousGeo: null,
      colorHex: '#d8ceb8',
      defaultColorHex: '#d8ceb8',
      opacity: isSdh ? 0.34 : 0.16,
      anatomicalGroup: 'primary',
      pinSublabel: isSdh ? 'Stops Subdural Collection at Midline' : undefined,
    });
  }

  // 4. Pathology-Specific High-Contrast 3D Structures
  if (isMca) {
    specs.push(
      {
        id: 'right-m1-sleeve',
        label: 'Right M1 Vessel Wall',
        corticalGeo: getM1ExpandedSleeveGeo(),
        cancellousGeo: null,
        colorHex: '#d4747c',
        defaultColorHex: '#d4747c',
        opacity: 0.26,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'right-m1-thrombus',
        label: 'Right M1 Thrombus Cast',
        corticalGeo: getM1ThrombusCastGeo(),
        cancellousGeo: null,
        colorHex: '#ff3346',
        defaultColorHex: '#ff3346',
        isPathologyAccent: true,
        isCutoutFragment: true,
        displacedScale: [1.08, 1.08, 1.08],
        anatomicalGroup: 'secondary',
        pinSublabel: 'Hyperdense M1 Clot (> 43 HU)',
      },
      {
        id: 'right-m2-cutoff',
        label: 'Occluded Distal M2/M3 Branches',
        corticalGeo: getRightDistalMcaTree(),
        cancellousGeo: null,
        colorHex: '#8d99aa',
        defaultColorHex: '#8d99aa',
        opacity: 0.36,
        anatomicalGroup: 'secondary',
        pinSublabel: 'Abrupt CTA Distal Cutoff',
      }
    );
  } else if (isWatershed) {
    specs.push(
      {
        id: 'watershed-string-of-pearls',
        label: 'Centrum Semiovale String of Pearls',
        corticalGeo: getWatershedPearlsGeo(),
        cancellousGeo: null,
        colorHex: '#f5a636',
        defaultColorHex: '#f5a636',
        isPathologyAccent: true,
        isCutoutFragment: true,
        displacedScale: [1.10, 1.10, 1.10],
        anatomicalGroup: 'secondary',
        pinSublabel: 'Internal Borderzone DWI Chain',
      },
      {
        id: 'right-ica-stenosis',
        label: 'High-Grade Right ICA Stenosis',
        corticalGeo: getIcaStenosisCollarGeo(),
        cancellousGeo: null,
        colorHex: '#ff3b4b',
        defaultColorHex: '#ff3b4b',
        isPathologyAccent: true,
        anatomicalGroup: 'secondary',
        pinSublabel: 'NASCET > 70% Low-Flow Driver',
      }
    );
  } else if (isEdh) {
    const mmaGeo = buildVesselTree([
      {
        points: [
          [-0.92, -0.34, 0.08],
          [-1.08, -0.04, 0.02],
          [-1.12, 0.24, -0.14],
        ],
        rStart: 0.018,
        rEnd: 0.013,
      },
    ]);
    const fxGeo = buildVesselTree([
      {
        points: [
          [-1.14, 0.02, 0.24],
          [-1.22, 0.16, -0.12],
          [-1.16, 0.26, -0.46],
        ],
        rStart: 0.014,
        rEnd: 0.014,
      },
    ]);
    specs.push(
      {
        id: 'edh-biconvex-lens',
        label: 'Biconvex Epidural Hematoma',
        corticalGeo: getConformalEdhLensGeo(),
        cancellousGeo: null,
        colorHex: '#e63244',
        defaultColorHex: '#e63244',
        isPathologyAccent: true,
        isCutoutFragment: true,
        displacedPos: [-0.14, 0.02, 0.0],
        anatomicalGroup: 'secondary',
        pinSublabel: 'Lentiform · Bounded by Sutures',
      },
      {
        id: 'edh-lacerated-mma',
        label: 'Lacerated Middle Meningeal Artery',
        corticalGeo: mmaGeo,
        cancellousGeo: null,
        colorHex: '#ff5260',
        defaultColorHex: '#ff5260',
        isPathologyAccent: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'edh-temporal-fracture',
        label: 'Temporal Squamous Fracture',
        corticalGeo: fxGeo,
        cancellousGeo: null,
        colorHex: '#f5be4f',
        defaultColorHex: '#f5be4f',
        isPathologyAccent: true,
        displacedPos: [-0.16, 0.02, 0.0],
        anatomicalGroup: 'primary',
        pinSublabel: 'Pterion Fracture Crossing MMA',
      }
    );
  } else if (isSdh) {
    specs.push({
      id: 'sdh-crescent-layer',
      label: 'Crescentic Subdural Hematoma',
      corticalGeo: getConformalSdhCrescentGeo(),
      cancellousGeo: null,
      colorHex: '#cc2438',
      defaultColorHex: '#cc2438',
      isPathologyAccent: true,
      isCutoutFragment: true,
      displacedPos: [-0.12, 0.04, 0.0],
      anatomicalGroup: 'secondary',
      pinSublabel: 'Crosses Sutures · Stops at Falx',
    });
  } else if (isSah) {
    specs.push(
      {
        id: 'acomm-berry-aneurysm',
        label: 'AComm Berry Aneurysm Dome',
        corticalGeo: getAcommAneurysmDomeGeo(),
        cancellousGeo: null,
        colorHex: '#ffb038',
        defaultColorHex: '#ffb038',
        isPathologyAccent: true,
        isCutoutFragment: true,
        displacedScale: [1.14, 1.14, 1.14],
        anatomicalGroup: 'secondary',
        pinSublabel: 'Saccular Dome (~35% of SAH)',
      },
      {
        id: 'acomm-rupture-bleb',
        label: 'Daughter Rupture Bleb',
        corticalGeo: getAcommBlebGeo(),
        cancellousGeo: null,
        colorHex: '#ff2b44',
        defaultColorHex: '#ff2b44',
        isPathologyAccent: true,
        isCutoutFragment: true,
        displacedPos: [0.02, 0.05, 0.06],
        anatomicalGroup: 'secondary',
        pinSublabel: 'Focal Rupture Site ("Murphy Tit")',
      },
      {
        id: 'basal-cistern-sah',
        label: 'Basal Cistern & Sylvian SAH',
        corticalGeo: getBasalCisternSahStarGeo(),
        cancellousGeo: null,
        colorHex: '#e6283e',
        defaultColorHex: '#e6283e',
        opacity: 0.46,
        isPathologyAccent: true,
        anatomicalGroup: 'secondary',
        pinSublabel: '5-Pointed Suprasellar Blood Star',
      }
    );
  } else if (isIch) {
    const perfGeo = buildVesselTree([
      {
        points: [
          [-0.36, -0.05, 0.34],
          [-0.38, 0.04, 0.28],
          [-0.41, 0.14, 0.22],
        ],
        rStart: 0.014,
        rEnd: 0.011,
      },
    ]);
    specs.push(
      {
        id: 'putaminal-ich-core',
        label: 'Right Putaminal Hematoma',
        corticalGeo: getPutaminalIchGeo(),
        cancellousGeo: null,
        colorHex: '#e62c3f',
        defaultColorHex: '#e62c3f',
        isPathologyAccent: true,
        isCutoutFragment: true,
        displacedScale: [1.08, 1.08, 1.08],
        anatomicalGroup: 'secondary',
        pinSublabel: 'Hypertensive Basal Ganglia ICH',
      },
      {
        id: 'putaminal-ivh-cast',
        label: 'Intraventricular Rupture (IVH)',
        corticalGeo: getPutaminalIvhCastGeo(),
        cancellousGeo: null,
        colorHex: '#ff4454',
        defaultColorHex: '#ff4454',
        isPathologyAccent: true,
        anatomicalGroup: 'secondary',
        pinSublabel: 'Medial Rupture Into Lateral Ventricle',
      },
      {
        id: 'putaminal-edema-cuff',
        label: 'Perihematomal Edema Rim',
        corticalGeo: getPutaminalEdemaCuffGeo(),
        cancellousGeo: null,
        colorHex: '#eab048',
        defaultColorHex: '#eab048',
        opacity: 0.24,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'lenticulostriate-perforator',
        label: 'Ruptured Lenticulostriate Perforator',
        corticalGeo: perfGeo,
        cancellousGeo: null,
        colorHex: '#ff5260',
        defaultColorHex: '#ff5260',
        isPathologyAccent: true,
        anatomicalGroup: 'secondary',
      }
    );
  } else if (isCvst) {
    specs.push(
      {
        id: 'sss-thrombus-cast',
        label: 'Superior Sagittal Sinus Thrombus',
        corticalGeo: getSssThrombusCastGeo(),
        cancellousGeo: null,
        colorHex: '#ff3648',
        defaultColorHex: '#ff3648',
        isPathologyAccent: true,
        isCutoutFragment: true,
        displacedScale: [1.04, 1.04, 1.04],
        anatomicalGroup: 'secondary',
        pinSublabel: 'Intraluminal Venous Clot',
      },
      {
        id: 'torcula-empty-delta',
        label: 'Empty Delta Sign (Torcula)',
        corticalGeo: getEmptyDeltaRimGeo(),
        cancellousGeo: null,
        colorHex: '#f6d574',
        defaultColorHex: '#f6d574',
        isPathologyAccent: true,
        anatomicalGroup: 'secondary',
        pinSublabel: 'Enhancing Dural Wall · Dark Core',
      }
    );
  }

  return specs;
}
