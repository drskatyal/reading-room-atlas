import * as THREE from 'three';
import type { SculptedPartSpec } from './hipAnatomySculptor';
import { shadeBonePathologyZone } from './shoulderAnatomySculptor';

// ============================================================================
// Harnsberger Axial-CT-to-3D Suprahyoid Deep Neck Spaces Sculptor
// Museum-grade 3D anatomical slab extruded from a contrast-enhanced axial
// suprahyoid neck CT (level of oropharynx / mandibular ramus / C2-C3):
//   - Translucent outer suprahyoid neck soft-tissue contour ring & axial plinth
//   - Sleek cortical mandible (thin arch, sharp angles, flat ascending rami)
//   - C2-C3 vertebra (body, pedicles, transverse foramina, laminae, bifid
//     spinous process) with open spinal canal housing a pale-ivory spinal cord
//   - Needle-like styloid processes & hairline stylomandibular band
//   - Pharyngeal mucosal space (horseshoe superior pharyngeal constrictor,
//     hollow translucent airway lumen, tucked lateral palatine tonsils)
//   - Slender curved prestyloid parapharyngeal space (PPS) fat clefts
//   - Anatomical masseter & angled medial pterygoid sheets hugging each ramus
//   - Comma/wedge parotid glands with intraparotid retromandibular vein
//   - Translucent carotid sheath cuff enclosing tapering ICA, ECA, IJV & CN X
//   - Paired longus colli prevertebral muscles & retropharyngeal slit
//   - 6 unmistakable Harnsberger deep-neck pathologies + sculpted 3D
//     champagne-gold displacement vector arrows!
//
// Anatomical Coordinate Frame (Right-Handed Three.js):
//   -X = Patient Right (pathology side)  |  +X = Patient Left (normal control)
//   +Y = Superior / Cranial              |  -Y = Inferior / Caudal
//   +Z = Anterior (Mandible / Airway)    |  -Z = Posterior (C2-C3 Vertebra)
// ============================================================================

export const NECK_MM_PER_UNIT = 36.0;

type SdfFn = (x: number, y: number, z: number) => number;

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(edge1 - edge0, 1e-6));
  return t * t * (3 - 2 * t);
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
  const x = px - cx;
  const y = py - cy;
  const z = pz - cz;
  const k0 = Math.hypot(x / rx, y / ry, z / rz);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return (k0 * (k0 - 1)) / Math.max(k1, 1e-6);
}

function sdTaperedCapsule(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  ra: number,
  rb: number
): number {
  const pax = px - ax;
  const pay = py - ay;
  const paz = pz - az;
  const bax = bx - ax;
  const bay = by - ay;
  const baz = bz - az;
  const baLenSq = bax * bax + bay * bay + baz * baz;
  const h = clamp01((pax * bax + pay * bay + paz * baz) / Math.max(baLenSq, 1e-8));
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = paz - baz * h;
  const r = ra + (rb - ra) * h;
  return Math.hypot(dx, dy, dz) - r;
}

/** Oriented rounded box in XZ (rotated around Y by `yaw`) for sleek flat plates & muscle sheets. */
function sdOrientedSlabXZ(
  px: number,
  py: number,
  pz: number,
  cx: number,
  cy: number,
  cz: number,
  hx: number,
  hy: number,
  hz: number,
  yaw: number,
  roundness: number
): number {
  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  const qx = Math.abs(lx) - Math.max(hx - roundness, 1e-4);
  const qy = Math.abs(dy) - Math.max(hy - roundness, 1e-4);
  const qz = Math.abs(lz) - Math.max(hz - roundness, 1e-4);
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
  const ins = Math.min(Math.max(qx, qy, qz), 0);
  return out + ins - roundness;
}

/** Signed distance to a 2D segment in XZ plane. */
function sdSegmentXZ(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const pax = px - ax;
  const paz = pz - az;
  const bax = bx - ax;
  const baz = bz - az;
  const h = clamp01((pax * bax + paz * baz) / Math.max(bax * bax + baz * baz, 1e-8));
  return Math.hypot(pax - bax * h, paz - baz * h);
}

/** Signed distance to a 2D triangle in the XZ plane (negative inside). */
function sdTriangleXZ(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number
): number {
  const e0x = bx - ax;
  const e0z = bz - az;
  const e1x = cx - bx;
  const e1z = cz - bz;
  const e2x = ax - cx;
  const e2z = az - cz;

  const v0x = px - ax;
  const v0z = pz - az;
  const v1x = px - bx;
  const v1z = pz - bz;
  const v2x = px - cx;
  const v2z = pz - cz;

  const t0 = clamp01((v0x * e0x + v0z * e0z) / Math.max(e0x * e0x + e0z * e0z, 1e-8));
  const pq0x = v0x - e0x * t0;
  const pq0z = v0z - e0z * t0;

  const t1 = clamp01((v1x * e1x + v1z * e1z) / Math.max(e1x * e1x + e1z * e1z, 1e-8));
  const pq1x = v1x - e1x * t1;
  const pq1z = v1z - e1z * t1;

  const t2 = clamp01((v2x * e2x + v2z * e2z) / Math.max(e2x * e2x + e2z * e2z, 1e-8));
  const pq2x = v2x - e2x * t2;
  const pq2z = v2z - e2z * t2;

  const s = Math.sign(e0x * e2z - e0z * e2x) || 1;
  const d0Sq = pq0x * pq0x + pq0z * pq0z;
  const d1Sq = pq1x * pq1x + pq1z * pq1z;
  const d2Sq = pq2x * pq2x + pq2z * pq2z;
  const minDistSq = Math.min(d0Sq, d1Sq, d2Sq);

  const c0 = s * (v0x * e0z - v0z * e0x);
  const c1 = s * (v1x * e1z - v1z * e1x);
  const c2 = s * (v2x * e2z - v2z * e2x);
  const minCross = Math.min(c0, c1, c2);

  return -Math.sqrt(minDistSq) * Math.sign(minCross);
}

/** Smooth 3D organic surface undulation for lobulated tumors and fascia. */
function organicRipple(x: number, y: number, z: number, freq: number): number {
  return (
    Math.sin(x * freq + y * freq * 0.77) *
      Math.cos(y * freq * 0.89 - z * freq * 0.83) +
    0.52 * Math.sin(z * freq * 1.31 + x * freq * 1.14 - y * freq * 0.61)
  );
}

function sdfGrad(
  sdf: SdfFn,
  x: number,
  y: number,
  z: number,
  eps: number
): [number, number, number] {
  const gx = sdf(x + eps, y, z) - sdf(x - eps, y, z);
  const gy = sdf(x, y + eps, z) - sdf(x, y - eps, z);
  const gz = sdf(x, y, z + eps) - sdf(x, y, z - eps);
  const len = Math.hypot(gx, gy, gz) || 1;
  return [gx / len, gy / len, gz / len];
}

const EDGE_CORNERS: ReadonlyArray<[number, number]> = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

const CORNER_OFFSETS: ReadonlyArray<[number, number, number]> = [
  [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
  [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
];

/**
 * Watertight Smooth SDF Surface Nets Mesher with 2-step Newton projection
 * and mandatory outward winding verification via analytic `∇SDF`.
 */
function extractSurfaceNets(
  sdf: SdfFn,
  minB: [number, number, number],
  maxB: [number, number, number],
  nx: number,
  ny: number,
  nz: number
): THREE.BufferGeometry {
  const dx = (maxB[0] - minB[0]) / (nx - 1);
  const dy = (maxB[1] - minB[1]) / (ny - 1);
  const dz = (maxB[2] - minB[2]) / (nz - 1);

  const vals = new Float32Array(nx * ny * nz);
  const vIdx = (x: number, y: number, z: number) => (z * ny + y) * nx + x;

  for (let iz = 0; iz < nz; iz++) {
    const pz = minB[2] + iz * dz;
    for (let iy = 0; iy < ny; iy++) {
      const py = minB[1] + iy * dy;
      const row = (iz * ny + iy) * nx;
      for (let ix = 0; ix < nx; ix++) {
        vals[row + ix] = sdf(minB[0] + ix * dx, py, pz);
      }
    }
  }

  const cxN = nx - 1;
  const cyN = ny - 1;
  const czN = nz - 1;
  const cellVert = new Int32Array(cxN * cyN * czN).fill(-1);
  const cIdx = (x: number, y: number, z: number) => (z * cyN + y) * cxN + x;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const gradEps = Math.min(dx, dy, dz) * 0.45;
  const cornerVals = new Float32Array(8);

  for (let iz = 0; iz < czN; iz++) {
    const z0 = minB[2] + iz * dz;
    for (let iy = 0; iy < cyN; iy++) {
      const y0 = minB[1] + iy * dy;
      for (let ix = 0; ix < cxN; ix++) {
        const x0 = minB[0] + ix * dx;
        let hasNeg = false;
        let hasPos = false;
        for (let c = 0; c < 8; c++) {
          const [ox, oy, oz] = CORNER_OFFSETS[c];
          const val = vals[vIdx(ix + ox, iy + oy, iz + oz)];
          cornerVals[c] = val;
          if (val < 0) hasNeg = true;
          else hasPos = true;
        }
        if (!hasNeg || !hasPos) continue;

        let sx = 0;
        let sy = 0;
        let sz = 0;
        let crossings = 0;
        for (let e = 0; e < 12; e++) {
          const [c0, c1] = EDGE_CORNERS[e];
          const v0 = cornerVals[c0];
          const v1 = cornerVals[c1];
          if ((v0 < 0) === (v1 < 0)) continue;
          const t = v0 / (v0 - v1);
          const [a0, a1, a2] = CORNER_OFFSETS[c0];
          const [b0, b1, b2] = CORNER_OFFSETS[c1];
          sx += a0 + (b0 - a0) * t;
          sy += a1 + (b1 - a1) * t;
          sz += a2 + (b2 - a2) * t;
          crossings++;
        }
        if (!crossings) continue;

        let px = x0 + (sx / crossings) * dx;
        let py = y0 + (sy / crossings) * dy;
        let pz = z0 + (sz / crossings) * dz;

        for (let iter = 0; iter < 2; iter++) {
          const f = sdf(px, py, pz);
          if (Math.abs(f) < 1e-4) break;
          const [gx, gy, gz] = sdfGrad(sdf, px, py, pz, gradEps);
          const step = Math.max(-dx * 0.45, Math.min(dx * 0.45, f));
          px -= gx * step;
          py -= gy * step;
          pz -= gz * step;
        }

        const [nxV, nyV, nzV] = sdfGrad(sdf, px, py, pz, gradEps);
        const vi = positions.length / 3;
        cellVert[cIdx(ix, iy, iz)] = vi;
        positions.push(px, py, pz);
        normals.push(nxV, nyV, nzV);

        const ax = Math.abs(nxV);
        const ay = Math.abs(nyV);
        const az = Math.abs(nzV);
        if (ax >= ay && ax >= az) uvs.push(pz * 0.85, py * 0.85);
        else if (ay >= ax && ay >= az) uvs.push(px * 0.85, pz * 0.85);
        else uvs.push(px * 0.85, py * 0.85);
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

  for (let iz = 1; iz < nz - 1; iz++) {
    for (let iy = 1; iy < ny - 1; iy++) {
      for (let ix = 1; ix < nx - 1; ix++) {
        const s0 = vals[vIdx(ix, iy, iz)] < 0;
        if (ix < nx - 1 && s0 !== (vals[vIdx(ix + 1, iy, iz)] < 0)) {
          emitQuad(
            cellVert[cIdx(ix, iy - 1, iz - 1)],
            cellVert[cIdx(ix, iy, iz - 1)],
            cellVert[cIdx(ix, iy, iz)],
            cellVert[cIdx(ix, iy - 1, iz)]
          );
        }
        if (iy < ny - 1 && s0 !== (vals[vIdx(ix, iy + 1, iz)] < 0)) {
          emitQuad(
            cellVert[cIdx(ix - 1, iy, iz - 1)],
            cellVert[cIdx(ix - 1, iy, iz)],
            cellVert[cIdx(ix, iy, iz)],
            cellVert[cIdx(ix, iy, iz - 1)]
          );
        }
        if (iz < nz - 1 && s0 !== (vals[vIdx(ix, iy, iz + 1)] < 0)) {
          emitQuad(
            cellVert[cIdx(ix - 1, iy - 1, iz)],
            cellVert[cIdx(ix, iy - 1, iz)],
            cellVert[cIdx(ix, iy, iz)],
            cellVert[cIdx(ix - 1, iy, iz)]
          );
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/** Merge multiple indexed BufferGeometries preserving position, normal, uv, and optional color. */
function mergeGeos(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const valid = geos.filter((g) => (g.getAttribute('position')?.count ?? 0) > 0);
  if (valid.length === 0) return new THREE.BufferGeometry();
  if (valid.length === 1) return valid[0].clone();

  const allHaveColor = valid.every((g) => Boolean(g.getAttribute('color')));
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  let offset = 0;
  for (const g of valid) {
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const u = g.getAttribute('uv');
    const c = g.getAttribute('color');
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n ? n.getX(i) : 0, n ? n.getY(i) : 1, n ? n.getZ(i) : 0);
      uvs.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      if (allHaveColor && c) {
        colors.push(c.getX(i), c.getY(i), c.getZ(i));
      }
    }
    const idx = g.getIndex();
    if (idx) {
      for (let i = 0; i < idx.count; i++) {
        indices.push(idx.getX(i) + offset);
      }
    } else {
      for (let i = 0; i < p.count; i++) {
        indices.push(i + offset);
      }
    }
    offset += p.count;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (allHaveColor) {
    out.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  out.setIndex(indices);
  return out;
}

/**
 * Watertight analytic tapered organic spline tube with smooth domed endcaps
 * and verified outward-wound triangles (ideal for needle-sharp styloids,
 * hairline ligaments, retromandibular veins, vagus nerves & flow voids).
 */
function buildWatertightSplineTube(
  points: ReadonlyArray<[number, number, number]>,
  radii: ReadonlyArray<number>,
  radialSegs = 14,
  axialSteps = 22,
  aspectB = 1.0
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  );
  const frames = curve.computeFrenetFrames(axialSteps, false);

  const sampleRadius = (t: number): number => {
    const f = clamp01(t) * (radii.length - 1);
    const i0 = Math.floor(f);
    const i1 = Math.min(radii.length - 1, i0 + 1);
    const u = f - i0;
    return radii[i0] * (1 - u) + radii[i1] * u;
  };

  const ringCount = axialSteps + 1;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Build ring vertices
  const centers: THREE.Vector3[] = [];
  for (let i = 0; i < ringCount; i++) {
    const t = i / axialSteps;
    const c = curve.getPoint(t);
    centers.push(c);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = sampleRadius(t);
    for (let j = 0; j < radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const rx = N.x * ca * r + B.x * sa * r * aspectB;
      const ry = N.y * ca * r + B.y * sa * r * aspectB;
      const rz = N.z * ca * r + B.z * sa * r * aspectB;
      const len = Math.hypot(rx, ry, rz) || 1;
      positions.push(c.x + rx, c.y + ry, c.z + rz);
      normals.push(rx / len, ry / len, rz / len);
      uvs.push((j / radialSegs) * 0.85, t * 1.4);
    }
  }

  const pushTriOutward = (a: number, b: number, c: number) => {
    const ax = positions[a * 3];
    const ay = positions[a * 3 + 1];
    const az = positions[a * 3 + 2];
    const e1x = positions[b * 3] - ax;
    const e1y = positions[b * 3 + 1] - ay;
    const e1z = positions[b * 3 + 2] - az;
    const e2x = positions[c * 3] - ax;
    const e2y = positions[c * 3 + 1] - ay;
    const e2z = positions[c * 3 + 2] - az;
    const crx = e1y * e2z - e1z * e2y;
    const cry = e1z * e2x - e1x * e2z;
    const crz = e1x * e2y - e1y * e2x;
    const nx = normals[a * 3] + normals[b * 3] + normals[c * 3];
    const ny = normals[a * 3 + 1] + normals[b * 3 + 1] + normals[c * 3 + 1];
    const nz = normals[a * 3 + 2] + normals[b * 3 + 2] + normals[c * 3 + 2];
    if (crx * nx + cry * ny + crz * nz >= 0) {
      indices.push(a, b, c);
    } else {
      indices.push(a, c, b);
    }
  };

  // Side quads
  for (let i = 0; i < axialSteps; i++) {
    const row0 = i * radialSegs;
    const row1 = (i + 1) * radialSegs;
    for (let j = 0; j < radialSegs; j++) {
      const jn = (j + 1) % radialSegs;
      pushTriOutward(row0 + j, row0 + jn, row1 + jn);
      pushTriOutward(row0 + j, row1 + jn, row1 + j);
    }
  }

  // Smooth domed start cap
  const startTan = frames.tangents[0].clone().negate().normalize();
  const rStart = sampleRadius(0);
  const startPoleIdx = positions.length / 3;
  const startPole = centers[0].clone().addScaledVector(startTan, rStart * 0.65);
  positions.push(startPole.x, startPole.y, startPole.z);
  normals.push(startTan.x, startTan.y, startTan.z);
  uvs.push(0.5, 0.0);
  for (let j = 0; j < radialSegs; j++) {
    const jn = (j + 1) % radialSegs;
    pushTriOutward(startPoleIdx, jn, j);
  }

  // Smooth domed end cap
  const endTan = frames.tangents[axialSteps].clone().normalize();
  const rEnd = sampleRadius(1);
  const endPoleIdx = positions.length / 3;
  const endPole = centers[axialSteps].clone().addScaledVector(endTan, rEnd * 0.65);
  positions.push(endPole.x, endPole.y, endPole.z);
  normals.push(endTan.x, endTan.y, endTan.z);
  uvs.push(0.5, 1.4);
  const lastRow = axialSteps * radialSegs;
  for (let j = 0; j < radialSegs; j++) {
    const jn = (j + 1) % radialSegs;
    pushTriOutward(endPoleIdx, lastRow + j, lastRow + jn);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Watertight razor-crisp 3D Champagne-Gold Displacement Vector Arrow:
 * slender cylindrical shaft with rounded tail cap + beveled shoulder + pointed conical head.
 */
function buildDisplacementArrow(
  start: [number, number, number],
  end: [number, number, number]
): THREE.BufferGeometry {
  const sVec = new THREE.Vector3(...start);
  const eVec = new THREE.Vector3(...end);
  const axis = eVec.clone().sub(sVec);
  const totalLen = Math.max(axis.length(), 0.15);
  const dir = axis.clone().normalize();

  // Orthonormal basis (u, v, dir)
  const upRef = Math.abs(dir.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const uAxis = new THREE.Vector3().crossVectors(upRef, dir).normalize();
  const vAxis = new THREE.Vector3().crossVectors(dir, uAxis).normalize();

  const headLen = Math.min(totalLen * 0.36, 0.145);
  const shaftLen = Math.max(totalLen - headLen, 0.06);
  const shaftR = 0.022;
  const headR = 0.056;
  const radialSegs = 20;

  // Profile stations: [zAlong, radius, normalRadial, normalAxial]
  const stations: ReadonlyArray<[number, number, number, number]> = [
    [-0.016, 0.002, 0.0, -1.0],
    [-0.010, shaftR * 0.72, 0.72, -0.69],
    [0.0, shaftR, 1.0, 0.0],
    [shaftLen, shaftR, 1.0, 0.0],
    [shaftLen, shaftR, 0.0, -1.0],
    [shaftLen, headR, 0.0, -1.0],
    [shaftLen, headR, headLen / Math.hypot(headLen, headR), headR / Math.hypot(headLen, headR)],
    [totalLen, 0.001, headLen / Math.hypot(headLen, headR), headR / Math.hypot(headLen, headR)],
  ];

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let si = 0; si < stations.length; si++) {
    const [zDist, r, nr, nz] = stations[si];
    for (let j = 0; j < radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const rx = uAxis.x * ca + vAxis.x * sa;
      const ry = uAxis.y * ca + vAxis.y * sa;
      const rz = uAxis.z * ca + vAxis.z * sa;

      positions.push(
        sVec.x + dir.x * zDist + rx * r,
        sVec.y + dir.y * zDist + ry * r,
        sVec.z + dir.z * zDist + rz * r
      );
      const nx = rx * nr + dir.x * nz;
      const ny = ry * nr + dir.y * nz;
      const nzV = rz * nr + dir.z * nz;
      const nLen = Math.hypot(nx, ny, nzV) || 1;
      normals.push(nx / nLen, ny / nLen, nzV / nLen);
      uvs.push(j / radialSegs, zDist / totalLen);
    }
  }

  const pushTriOutward = (a: number, b: number, c: number) => {
    const ax = positions[a * 3];
    const ay = positions[a * 3 + 1];
    const az = positions[a * 3 + 2];
    const e1x = positions[b * 3] - ax;
    const e1y = positions[b * 3 + 1] - ay;
    const e1z = positions[b * 3 + 2] - az;
    const e2x = positions[c * 3] - ax;
    const e2y = positions[c * 3 + 1] - ay;
    const e2z = positions[c * 3 + 2] - az;
    const crx = e1y * e2z - e1z * e2y;
    const cry = e1z * e2x - e1x * e2z;
    const crz = e1x * e2y - e1y * e2x;
    const nx = normals[a * 3] + normals[b * 3] + normals[c * 3];
    const ny = normals[a * 3 + 1] + normals[b * 3 + 1] + normals[c * 3 + 1];
    const nz = normals[a * 3 + 2] + normals[b * 3 + 2] + normals[c * 3 + 2];
    if (crx * nx + cry * ny + crz * nz >= 0) {
      indices.push(a, b, c);
    } else {
      indices.push(a, c, b);
    }
  };

  for (let si = 0; si < stations.length - 1; si++) {
    const row0 = si * radialSegs;
    const row1 = (si + 1) * radialSegs;
    for (let j = 0; j < radialSegs; j++) {
      const jn = (j + 1) % radialSegs;
      pushTriOutward(row0 + j, row0 + jn, row1 + jn);
      pushTriOutward(row0 + j, row1 + jn, row1 + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

// ============================================================================
// Module-Level Geometry Cache (always returns .clone() for safe scene disposal)
// ============================================================================

const geoCache = new Map<string, THREE.BufferGeometry>();

function cachedGeo(key: string, buildFn: () => THREE.BufferGeometry): THREE.BufferGeometry {
  const hit = geoCache.get(key);
  if (hit) return hit.clone();
  const built = buildFn();
  geoCache.set(key, built);
  return built.clone();
}

// ============================================================================
// 1. ANATOMICAL GROUNDING: TRANSLUCENT OUTER SUPRAHYOID NECK CONTOUR SLAB
// ============================================================================

/**
 * Watertight Translucent Outer Suprahyoid Neck Soft-Tissue Contour Ring + Wafer-Thin
 * Axial Base Rim (`opacity: 0.11`). Grounds every internal compartment inside an
 * immediately recognizable axial suprahyoid neck cross-section (anterior chin curve,
 * parotid/masseter breadth, subtle posterolateral SCM contours, and posterior nuchal groove).
 */
function buildOuterNeckContour(): THREE.BufferGeometry {
  return cachedGeo('neck-outer-contour', () => {
    const outerProfile2D = (x: number, z: number): number => {
      const ax = Math.abs(x);
      // Taper gently anteriorly toward submental/chin curve and posteriorly toward nuchal arch
      const antTaper = 1.0 - 0.17 * smoothstep(0.35, 1.40, z);
      const postTaper = 1.0 - 0.12 * smoothstep(-0.35, -1.38, z);
      const rx = 1.56 * antTaper * postTaper;
      const rz = 1.38;
      // Subtle posterolateral SCM & posterior paraspinal contour swellings
      const dMain = Math.hypot(x / rx, (z - 0.02) / rz) - 1.0;
      const dScm = sdEllipsoid(ax, 0, z, 1.24, 0, -0.58, 0.34, 1.0, 0.34);
      const dNuchal = sdEllipsoid(ax, 0, z, 0.52, 0, -1.04, 0.56, 1.0, 0.36);
      let d = smin(dMain * 1.22, dScm, 0.24);
      d = smin(d, dNuchal, 0.22);
      // Gentle posterior midline nuchal furrow
      const dFurrow = sdEllipsoid(x, 0, z, 0.0, 0, -1.42, 0.18, 1.0, 0.12);
      d = smax(d, -dFurrow, 0.08);
      return d;
    };

    const sdf: SdfFn = (x, y, z) => {
      const d2 = outerProfile2D(x, z);
      // Watertight hollow outer soft-tissue contour wall (thickness ~0.13 >= 1.7 voxels)
      const dOuterShell = Math.abs(d2 + 0.065) - 0.065;
      const dWallY = Math.max(-0.44 - y, y - 0.22);
      const dRing = smax(dOuterShell, dWallY, 0.025);

      // Wafer-thin axial base rim / plinth grounding the CT slab (>= 2 voxels thick)
      const dBaseY = Math.max(-0.46 - y, y + 0.37);
      const dBaseRim = smax(d2, dBaseY, 0.02);

      return smin(dRing, dBaseRim, 0.024);
    };

    // Generous >= 5-voxel padding on all 6 faces
    return extractSurfaceNets(
      sdf,
      [-2.04, -0.68, -1.82],
      [2.04, 0.46, 1.86],
      54,
      30,
      50
    );
  });
}

// ============================================================================
// 2. SLEEK CORTICAL BONES & SPINAL CORD (Mandible, C2-C3, Spinal Cord, Styloids)
// ============================================================================

/**
 * Watertight Sleek Cortical Mandible:
 * Thin, sharp, anatomically curved mandibular arch (narrow body anteriorly,
 * crisp gonial angles, flat blade-like vertical ascending rami, slender coronoid
 * process, oval condylar head, and crisp sigmoid notch — zero Play-Doh bulk!).
 */
function buildMandible(withSarcomaInvasion: boolean): THREE.BufferGeometry {
  return cachedGeo(`mandible:${withSarcomaInvasion ? 'sarcoma' : 'normal'}`, () => {
    const sdf: SdfFn = (x, y, z) => {
      const ax = Math.abs(x);

      // 1. Sleek curved anterior mandibular arch (thin cortical ribbon in XZ, vertical wall in Y)
      const dArch1 = sdSegmentXZ(ax, z, 0.0, 1.28, 0.32, 1.24);
      const dArch2 = sdSegmentXZ(ax, z, 0.32, 1.24, 0.68, 1.04);
      const dArch3 = sdSegmentXZ(ax, z, 0.68, 1.04, 0.98, 0.64);
      const dArch4 = sdSegmentXZ(ax, z, 0.98, 0.64, 1.09, 0.28);
      const dArchXZ = Math.min(dArch1, dArch2, dArch3, dArch4) - 0.056;

      // Subtle mental protuberance at chin base (inferiorly slightly forward)
      const chinHeightTop = 0.08 - 0.04 * smoothstep(0.65, 1.08, ax);
      const chinHeightBot = -0.34;
      const dBodyY = Math.max(chinHeightBot - y, y - chinHeightTop);
      let d = smax(dArchXZ, dBodyY, 0.028);

      // Crisp inferior mandibular border ridge + subtle anterior alveolar crest
      const dChinTip = sdEllipsoid(x, y, z, 0.0, -0.26, 1.31, 0.16, 0.09, 0.055);
      d = smin(d, dChinTip, 0.04);

      // 2. Flat vertical ascending mandibular ramus (blade-like cortical plate!)
      // Half-thickness in X = 0.050 (thin and realistic!), extending from z=+0.06 to +0.50
      const dRamusPlate = sdOrientedSlabXZ(
        ax,
        y,
        z,
        1.10,
        0.04,
        0.28,
        0.050,
        0.38,
        0.22,
        -0.12,
        0.024
      );
      // Crisp gonial angle contour blending body smoothly into ascending ramus
      const dGonial = sdTaperedCapsule(ax, y, z, 1.04, -0.31, 0.42, 1.11, -0.28, 0.14, 0.055, 0.046);
      // Sharp posterior ramus border rising cleanly to condylar neck
      const dPostBorder = sdTaperedCapsule(ax, y, z, 1.11, -0.28, 0.12, 1.13, 0.36, 0.04, 0.046, 0.036);
      // Slender anterior ramus crest rising to pointed coronoid process
      const dAntBorder = sdTaperedCapsule(ax, y, z, 1.04, -0.14, 0.50, 1.09, 0.40, 0.46, 0.044, 0.026);
      // Condylar head (oval transversely)
      const dCondyle = sdEllipsoid(ax, y, z, 1.14, 0.42, 0.04, 0.088, 0.056, 0.052);

      d = smin(d, dRamusPlate, 0.045);
      d = smin(d, dGonial, 0.04);
      d = smin(d, dPostBorder, 0.035);
      d = smin(d, dAntBorder, 0.035);
      d = smin(d, dCondyle, 0.03);

      // Carve crisp sigmoid (mandibular) notch between coronoid (+0.46) and condyle (+0.04)
      const dNotch = sdEllipsoid(ax, y, z, 1.12, 0.44, 0.25, 0.18, 0.14, 0.13);
      d = smax(d, -dNotch, 0.025);

      // Focal aggressive osteolytic cortical erosion on right (-X) ramus in Masticator-Sarcoma
      if (withSarcomaInvasion) {
        const dErosion =
          sdEllipsoid(x, y, z, -1.10, 0.06, 0.28, 0.14, 0.20, 0.16) +
          0.018 * organicRipple(x, y, z, 14.0);
        d = smax(d, -dErosion, 0.02);
      }

      // Clean axial bottom trim
      d = smax(d, -0.38 - y, 0.02);
      return d;
    };

    const geo = extractSurfaceNets(
      sdf,
      [-1.56, -0.60, -0.26],
      [1.56, 0.68, 1.64],
      58,
      36,
      50
    );

    if (withSarcomaInvasion) {
      shadeBonePathologyZone(
        geo,
        new THREE.Vector3(-1.10, 0.06, 0.28),
        0.50,
        '#d9415e',
        0.92
      );
    }
    return geo;
  });
}

/**
 * Watertight C2-C3 Cervical Vertebra:
 * Kidney-shaped vertebral body, C2 dens peg, pedicles, transverse processes with
 * open foramina transversaria, sleek laminae, bifid spinous process, and a wide
 * open spinal canal framing the spinal cord.
 */
function buildCervicalVertebra(): THREE.BufferGeometry {
  return cachedGeo('c2-c3-vertebra', () => {
    const sdf: SdfFn = (x, y, z) => {
      const ax = Math.abs(x);

      // Kidney-shaped vertebral body (flattened posteriorly facing spinal canal)
      let d = sdEllipsoid(x, y, z, 0.0, -0.06, -0.68, 0.30, 0.40, 0.20);
      const dBodyCyl = sdTaperedCapsule(x, y, z, 0.0, -0.38, -0.68, 0.0, 0.28, -0.68, 0.23, 0.22);
      d = smin(d, dBodyCyl, 0.06);

      // Subtle superior C2 dens/odontoid tip
      const dDens = sdTaperedCapsule(x, y, z, 0.0, 0.20, -0.68, 0.0, 0.40, -0.68, 0.11, 0.075);
      d = smin(d, dDens, 0.045);

      // Pedicles + articular pillars
      const dPedicle = sdTaperedCapsule(ax, y, z, 0.22, -0.06, -0.74, 0.34, -0.06, -0.98, 0.074, 0.072);
      const dFacet = sdEllipsoid(ax, y, z, 0.35, -0.04, -0.92, 0.11, 0.24, 0.11);

      // Transverse processes extending laterally around transverse foramina
      const dTransAnt = sdTaperedCapsule(ax, y, z, 0.24, -0.06, -0.68, 0.52, -0.06, -0.76, 0.056, 0.048);
      const dTransPost = sdTaperedCapsule(ax, y, z, 0.34, -0.06, -0.88, 0.53, -0.06, -0.78, 0.056, 0.048);

      // Posterior laminae arching cleanly around open spinal canal
      const dLamina = sdTaperedCapsule(ax, y, z, 0.34, -0.06, -0.98, 0.03, -0.08, -1.18, 0.068, 0.064);

      // Classic cervical bifid spinous process
      const dSpinous = sdTaperedCapsule(ax, y, z, 0.03, -0.08, -1.17, 0.06, -0.10, -1.32, 0.056, 0.034);

      d = smin(d, dPedicle, 0.045);
      d = smin(d, dFacet, 0.05);
      d = smin(d, dTransAnt, 0.038);
      d = smin(d, dTransPost, 0.038);
      d = smin(d, dLamina, 0.045);
      d = smin(d, dSpinous, 0.04);

      // Carve crisp open triangular-oval spinal canal & bilateral foramina transversaria
      const dCanal = sdEllipsoid(x, y, z, 0.0, -0.06, -0.98, 0.195, 0.64, 0.145);
      const dForamen = sdEllipsoid(ax, y, z, 0.39, -0.06, -0.78, 0.056, 0.58, 0.056);
      d = smax(d, -dCanal, 0.02);
      d = smax(d, -dForamen, 0.018);

      // Clean axial slab trims
      d = smax(d, -0.42 - y, 0.024);
      d = smax(d, y - 0.34, 0.022);
      return d;
    };

    return extractSurfaceNets(
      sdf,
      [-0.74, -0.60, -1.54],
      [0.74, 0.56, -0.32],
      48,
      36,
      46
    );
  });
}

/**
 * Watertight Pale-Ivory Cervical Spinal Cord seated inside the open C2-C3 spinal canal
 * with subtle anterior median fissure and central gray-matter butterfly tint on the cut face.
 */
function buildSpinalCord(): THREE.BufferGeometry {
  return cachedGeo('spinal-cord', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = sdEllipsoid(x, y, z, 0.0, -0.05, -0.98, 0.112, 0.52, 0.078);
      // Subtle anterior median fissure
      const dFissure = sdEllipsoid(x, y, z, 0.0, -0.05, -0.90, 0.016, 0.54, 0.026);
      d = smax(d, -dFissure, 0.012);
      d = smax(d, -0.40 - y, 0.02);
      d = smax(d, y - 0.31, 0.02);
      return d;
    };

    const geo = extractSurfaceNets(
      sdf,
      [-0.24, -0.60, -1.18],
      [0.24, 0.50, -0.78],
      22,
      28,
      20
    );

    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colWhite = new THREE.Color('#eee8da');
      const colGrayH = new THREE.Color('#c5b8a8');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const px = Math.abs(pos.getX(i));
        const pz = pos.getZ(i) + 0.98;
        const ny = norm.getY(i);
        const topCut = smoothstep(0.55, 0.92, ny);
        // Subtle central butterfly gray-matter pattern on axial cut face
        const inHorns =
          Math.exp(-((px - 0.042) * (px - 0.042) / 0.0011 + pz * pz / 0.0014)) +
          0.7 * Math.exp(-(px * px / 0.0018 + pz * pz / 0.00035));
        tmp.copy(colWhite).lerp(colGrayH, topCut * clamp01(inHorns) * 0.72);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geo;
  });
}

/**
 * Bilateral Needle-Like Styloid Processes positioned strictly between the deep
 * parotid lobe (posterolateral) and carotid sheath (posteromedial).
 * In `Parotid-Pleomorphic`, the right styloid deflects subtly posteriorly to
 * visibly widen the stylomandibular tunnel.
 */
function buildStyloidProcesses(widenedRightTunnel: boolean): THREE.BufferGeometry {
  return cachedGeo(`styloids:${widenedRightTunnel ? 'wide' : 'norm'}`, () => {
    const rightZShift = widenedRightTunnel ? -0.065 : 0;
    const rightXShift = widenedRightTunnel ? 0.03 : 0;

    const rightSpike = buildWatertightSplineTube(
      [
        [-0.84 + rightXShift, 0.44, -0.28 + rightZShift],
        [-0.80 + rightXShift, 0.24, -0.25 + rightZShift],
        [-0.75 + rightXShift, 0.02, -0.22 + rightZShift],
        [-0.71 + rightXShift, -0.18, -0.19 + rightZShift],
      ],
      [0.048, 0.032, 0.022, 0.014],
      14,
      16
    );

    const leftSpike = buildWatertightSplineTube(
      [
        [0.84, 0.44, -0.28],
        [0.80, 0.24, -0.25],
        [0.75, 0.02, -0.22],
        [0.71, -0.18, -0.19],
      ],
      [0.048, 0.032, 0.022, 0.014],
      14,
      16
    );

    return mergeGeos([rightSpike, leftSpike]);
  });
}

/**
 * Subtle hairline Stylomandibular Band delineating the stylomandibular tunnel
 * between each styloid process and the posterior border of the mandibular ramus.
 */
function buildStylomandibularBands(widenedRightTunnel: boolean): THREE.BufferGeometry {
  return cachedGeo(`stylomandibular-band:${widenedRightTunnel ? 'wide' : 'norm'}`, () => {
    const rightMid = widenedRightTunnel
      ? ([-0.95, 0.08, -0.20] as [number, number, number])
      : ([-0.94, 0.04, -0.08] as [number, number, number]);

    const rightBand = buildWatertightSplineTube(
      [
        [-0.76 + (widenedRightTunnel ? 0.03 : 0), 0.06, -0.23 - (widenedRightTunnel ? 0.06 : 0)],
        rightMid,
        [-1.09, -0.02, 0.08],
      ],
      [0.014, 0.012, 0.014],
      10,
      14,
      0.45
    );

    const leftBand = buildWatertightSplineTube(
      [
        [0.76, 0.06, -0.23],
        [0.94, 0.04, -0.08],
        [1.09, -0.02, 0.08],
      ],
      [0.014, 0.012, 0.014],
      10,
      14,
      0.45
    );

    return mergeGeos([rightBand, leftBand]);
  });
}

// ============================================================================
// 3. PHARYNGEAL MUCOSAL SPACE (Hollow Airway, Constrictor Band, Tonsils)
// ============================================================================

type AirwayMode = 'normal' | 'rpa' | 'pta';

/**
 * Open Hollow Translucent Oropharyngeal Airway Lumen (`opacity: 0.22`, `#4f7896`).
 * Deforms authentically in `rpa` (posterior wall bowed straight anteriorly) and
 * `pta` (right lateral wall compressed asymmetrically across midline).
 */
function buildOropharyngealAirway(mode: AirwayMode): THREE.BufferGeometry {
  return cachedGeo(`airway:${mode}`, () => {
    const sdf: SdfFn = (x, y, z) => {
      const yFlare = 1.0 + 0.06 * smoothstep(-0.2, 0.4, y);
      let d = sdEllipsoid(x, y, z, 0.0, -0.02, 0.15, 0.27 * yFlare, 0.68, 0.155 * yFlare);

      // Gentle anterior concavity from tongue base
      const dTongue = sdEllipsoid(x, y, z, 0.0, -0.10, 0.36, 0.22, 0.42, 0.12);
      d = smax(d, -dTongue, 0.04);

      if (mode === 'rpa') {
        // Posterior pharyngeal wall bowed sharply anteriorly (+Z) by retropharyngeal abscess
        const dRpaPush = sdEllipsoid(x, y, z, -0.02, 0.02, -0.06, 0.36, 0.44, 0.20);
        d = smax(d, -dRpaPush, 0.035);
      } else if (mode === 'pta') {
        // Right lateral airway wall indented deeply across midline by peritonsillar abscess
        const dPtaPush = sdEllipsoid(x, y, z, -0.26, 0.04, 0.16, 0.30, 0.38, 0.22);
        d = smax(d, -dPtaPush, 0.035);
      }

      d = smax(d, -0.44 - y, 0.022);
      d = smax(d, y - 0.35, 0.022);
      return d;
    };

    return extractSurfaceNets(
      sdf,
      [-0.46, -0.64, -0.18],
      [0.46, 0.55, 0.48],
      32,
      34,
      26
    );
  });
}

/**
 * Thin Horseshoe Superior Pharyngeal Constrictor Muscle Band (`#a8646a`)
 * wrapping the posterior and lateral margins of the oropharyngeal airway lumen.
 * Bows cleanly anteriorly in `rpa` and posterolaterally on the right in `pta`.
 */
function buildPharyngealConstrictor(mode: AirwayMode): THREE.BufferGeometry {
  return cachedGeo(`pharyngeal-constrictor:${mode}`, () => {
    const sdf: SdfFn = (x, y, z) => {
      // Shift posterior wall anteriorly in RPA
      const postBulgeZ = mode === 'rpa' ? 0.13 * Math.exp(-(x * x) / 0.10) : 0;
      // Push right lateral pillar posterolaterally in PTA
      const rightPtaBulgeX =
        mode === 'pta' && x < 0 ? -0.13 * smoothstep(-0.08, 0.26, z) : 0;

      const qx = x - rightPtaBulgeX;
      const qz = z - postBulgeZ;

      const dOuter = sdEllipsoid(qx, y, qz, 0.0, -0.04, 0.14, 0.34, 0.64, 0.215);
      const dInner = sdEllipsoid(qx, y, qz, 0.0, -0.04, 0.16, 0.275, 0.72, 0.16);
      let d = smax(dOuter, -dInner, 0.02);

      // Trim anterior opening so it forms a realistic posterior/lateral horseshoe U-band
      d = smax(d, z - 0.26, 0.025);
      d = smax(d, -0.38 - y, 0.022);
      d = smax(d, y - 0.28, 0.02);
      return d;
    };

    const geo = extractSurfaceNets(
      sdf,
      [-0.64, -0.56, -0.24],
      [0.52, 0.46, 0.44],
      36,
      30,
      30
    );

    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colWall = new THREE.Color('#9a585f');
      const colTop = new THREE.Color('#bc787e');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const ny = norm.getY(i);
        const topMask = smoothstep(0.52, 0.9, ny);
        tmp.copy(colWall).lerp(colTop, topMask * 0.58);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geo;
  });
}

/**
 * Small realistic almond-shaped Palatine Tonsil tucked strictly along the
 * lateral tonsillar pillar inside the Pharyngeal Mucosal Space.
 */
function buildPalatineTonsil(side: 'left' | 'right'): THREE.BufferGeometry {
  return cachedGeo(`tonsil:${side}`, () => {
    const s = side === 'left' ? 1 : -1;
    const sdf: SdfFn = (x, y, z) => {
      const sx = x * s;
      let d = sdEllipsoid(sx, y, z, 0.265, -0.02, 0.16, 0.058, 0.20, 0.105);
      d += 0.006 * organicRipple(x, y, z, 18.0);
      d = smax(d, y - 0.24, 0.02);
      d = smax(d, -0.26 - y, 0.02);
      return d;
    };

    const minX = side === 'left' ? 0.10 : -0.44;
    const maxX = side === 'left' ? 0.44 : -0.10;
    return extractSurfaceNets(
      sdf,
      [minX, -0.36, -0.04],
      [maxX, 0.34, 0.36],
      20,
      22,
      20
    );
  });
}

// ============================================================================
// 4. SLENDER CURVED PRESTYLOID PARAPHARYNGEAL SPACE (PPS) FAT CLEFTS
// ============================================================================

type PpsMode =
  | 'normal'
  | 'parotid-anteromedial'
  | 'carotid-anterior'
  | 'vagal-anterior'
  | 'rpa-subtle'
  | 'pta-posterolateral'
  | 'masticator-posteromedial';

/**
 * Slender, anatomically curved crescent-triangle Prestyloid PPS Fat Cleft
 * (`#d6b05c`, `opacity: 0.58`) — half the bulk of a boxy wedge, tucked tightly
 * between constrictor, medial pterygoid, deep parotid, and carotid sheath.
 * Deforms cleanly in the exact Harnsberger displacement vector on the right (`-X`) side.
 */
function buildPpsFatCleft(side: 'left' | 'right', mode: PpsMode): THREE.BufferGeometry {
  const key =
    side === 'left'
      ? `pps-left:${mode === 'rpa-subtle' ? 'rpa' : 'norm'}`
      : `pps-right:${mode}`;
  return cachedGeo(key, () => {
    const s = side === 'left' ? 1 : -1;

    // Slender normal anatomical fat cleft vertices (in positive-X space, mirrored by s)
    let ax = 0.41;
    let az = 0.12;
    let bx = 0.71;
    let bz = 0.18;
    let cx = 0.56;
    let cz = -0.13;
    let crescentCut: [number, number, number] | null = null;

    if (side === 'right') {
      if (mode === 'parotid-anteromedial') {
        // Deep-lobe parotid mass flattens & pushes PPS fat ANTEROMEDIAL into a tight crescent
        ax = 0.36;
        az = 0.28;
        bx = 0.62;
        bz = 0.36;
        cx = 0.45;
        cz = 0.12;
        crescentCut = [-0.74, 0.02, 0.25];
      } else if (mode === 'carotid-anterior') {
        // Carotid Body Tumor pushes PPS fat strictly ANTERIOR
        ax = 0.42;
        az = 0.29;
        bx = 0.73;
        bz = 0.33;
        cx = 0.56;
        cz = 0.11;
        crescentCut = [-0.62, -0.12, 0.22];
      } else if (mode === 'vagal-anterior') {
        // Vagal Schwannoma pushes ICA/ECA + PPS fat strictly ANTERIOR
        ax = 0.41;
        az = 0.30;
        bx = 0.72;
        bz = 0.34;
        cx = 0.55;
        cz = 0.12;
        crescentCut = [-0.62, -0.11, 0.22];
      } else if (mode === 'rpa-subtle') {
        // Midline RPA leaves PPS fat preserved with subtle anterolateral nudge
        ax = 0.46;
        az = 0.16;
        bx = 0.74;
        bz = 0.20;
        cx = 0.60;
        cz = -0.09;
      } else if (mode === 'pta-posterolateral') {
        // Peritonsillar abscess pushes PPS fat POSTEROLATERAL into a thin curved ribbon
        ax = 0.59;
        az = 0.01;
        bx = 0.82;
        bz = 0.07;
        cx = 0.69;
        cz = -0.21;
        crescentCut = [-0.36, 0.16, 0.27];
      } else if (mode === 'masticator-posteromedial') {
        // Masticator Space sarcoma compresses & pushes PPS fat POSTEROMEDIAL
        ax = 0.38;
        az = -0.02;
        bx = 0.58;
        bz = 0.00;
        cx = 0.48;
        cz = -0.24;
        crescentCut = [-0.90, 0.24, 0.34];
      }
    } else if (mode === 'rpa-subtle') {
      ax = 0.46;
      az = 0.16;
      bx = 0.74;
      bz = 0.20;
      cx = 0.60;
      cz = -0.09;
    }

    const vAx = s * ax;
    const vBx = s * bx;
    const vCx = s * cx;

    const minX = Math.min(vAx, vBx, vCx) - 0.18;
    const maxX = Math.max(vAx, vBx, vCx) + 0.18;
    const minZ = Math.min(az, bz, cz) - 0.18;
    const maxZ = Math.max(az, bz, cz) + 0.18;

    const sdf: SdfFn = (x, y, z) => {
      // Gentle inverted-cone axial taper (slenderer inferiorly, crisp at axial top cut)
      const taper = 0.88 + 0.12 * clamp01((y + 0.36) / 0.64);
      const midX = (vAx + vBx + vCx) / 3;
      const midZ = (az + bz + cz) / 3;
      const qx = midX + (x - midX) / taper;
      const qz = midZ + (z - midZ) / taper;

      // Slender rounded crescent-triangle fat cleft (negative offset keeps it lean!)
      let dTri = sdTriangleXZ(qx, qz, vAx, az, vBx, bz, vCx, cz) + 0.008;

      // Subtle anatomical medial concavity hugging the pharyngeal constrictor
      const dConstrictorHug = sdEllipsoid(x, 0, z, s * 0.24, 0, 0.12, 0.20, 1.0, 0.22);
      dTri = smax(dTri, -dConstrictorHug, 0.03);

      // In pathology states, gently bow the abutting margin into an authentic fat crescent
      if (crescentCut) {
        const dMassIndent = Math.hypot(x - crescentCut[0], z - crescentCut[1]) - crescentCut[2];
        dTri = smax(dTri, -dMassIndent, 0.03);
      }

      const dY = Math.max(-0.34 - y, y - 0.28);
      return smax(dTri, dY, 0.03) + 0.004 * organicRipple(x, y, z, 13.0);
    };

    return extractSurfaceNets(
      sdf,
      [minX, -0.56, minZ],
      [maxX, 0.50, maxZ],
      28,
      28,
      28
    );
  });
}

// ============================================================================
// 5. MASTICATOR SPACE (Masseter & Medial Pterygoid Sheets Hugging the Ramus)
// ============================================================================

/**
 * Watertight Anatomical Masticator Muscle Sheets:
 * - Thin curved Masseter sheet hugging the OUTER surface of the mandibular ramus
 * - Angled Medial Pterygoid sheet hugging the INNER surface of the ramus and
 *   sweeping anteromedially to border the prestyloid PPS fat (ZERO floating hotdogs!).
 */
function buildMasticatorSheets(
  side: 'left' | 'right',
  infiltratedBySarcoma: boolean
): THREE.BufferGeometry {
  const key = `masticator:${side}:${infiltratedBySarcoma ? 'sarcoma' : 'norm'}`;
  return cachedGeo(key, () => {
    const s = side === 'left' ? 1 : -1;
    const sdf: SdfFn = (x, y, z) => {
      const sx = x * s;

      // 1. Masseter muscular sheet hugging the lateral cortex of the mandibular ramus
      const dMasseter = sdOrientedSlabXZ(
        sx,
        y,
        z,
        1.24,
        -0.05,
        0.34,
        0.088,
        0.32,
        0.26,
        -0.15,
        0.048
      );
      // Slight anterior masseteric fullness near gonial angle
      const dMassAnt = sdEllipsoid(sx, y, z, 1.21, -0.10, 0.52, 0.095, 0.28, 0.14);
      const dMassSheet = smin(dMasseter, dMassAnt, 0.06);

      // 2. Angled Medial Pterygoid sheet hugging inner ramus & sweeping anteromedially
      const dPterygoid = sdOrientedSlabXZ(
        sx,
        y,
        z,
        0.90,
        -0.04,
        0.30,
        0.072,
        0.31,
        0.23,
        0.64,
        0.044
      );

      let d = Math.min(dMassSheet, dPterygoid);

      // Crisp cortical clearance around the flat mandibular ramus blade (zero clipping!)
      const dRamusSlot = sdOrientedSlabXZ(
        sx,
        y,
        z,
        1.10,
        0.02,
        0.28,
        0.062,
        0.48,
        0.26,
        -0.12,
        0.02
      );
      d = smax(d, -dRamusSlot, 0.02);

      if (infiltratedBySarcoma && side === 'right') {
        // Destructive malignant invasion bed replacing mid-masticator muscles
        const dSarcomaBed = sdEllipsoid(x, y, z, -1.04, 0.04, 0.30, 0.34, 0.34, 0.28);
        d = smax(d, -dSarcomaBed, 0.03);
      }

      d = smax(d, -0.36 - y, 0.024);
      d = smax(d, y - 0.28, 0.022);
      return d;
    };

    const minX = side === 'left' ? 0.56 : -1.54;
    const maxX = side === 'left' ? 1.54 : -0.56;
    const geo = extractSurfaceNets(
      sdf,
      [minX, -0.52, -0.14],
      [maxX, 0.44, 0.82],
      34,
      28,
      34
    );

    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colMuscle = new THREE.Color('#964d52');
      const colTopCut = new THREE.Color('#b86e72');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const ny = norm.getY(i);
        const stria = 0.5 + 0.5 * Math.sin(pos.getZ(i) * 34 + pos.getX(i) * 28);
        tmp.copy(colMuscle).lerp(colTopCut, smoothstep(0.5, 0.9, ny) * 0.56 + stria * 0.14);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geo;
  });
}

// ============================================================================
// 6. PAROTID SPACE (Curved Comma/Wedge Parotid Glands & Retromandibular Vein)
// ============================================================================

/**
 * Watertight Anatomically Curved Comma/Wedge-Shaped Parotid Gland (`#c99787`):
 * Wraps snugly around the posterior border of the mandibular ramus with a
 * broad curved superficial lobe laterally and a tapered deep lobe reaching
 * medially through the stylomandibular tunnel toward the PPS.
 */
function buildParotidGland(
  side: 'left' | 'right',
  compressedByPleomorphic: boolean
): THREE.BufferGeometry {
  const key = `parotid:${side}:${compressedByPleomorphic ? 'pleo' : 'norm'}`;
  return cachedGeo(key, () => {
    const s = side === 'left' ? 1 : -1;
    const sdf: SdfFn = (x, y, z) => {
      const sx = x * s;

      // Superficial lobe draped cleanly lateral & posterior to the ramus
      const dSupBody = sdOrientedSlabXZ(
        sx,
        y,
        z,
        1.32,
        -0.06,
        -0.14,
        0.13,
        0.34,
        0.24,
        0.34,
        0.085
      );
      // Tapered posterior parotid tail wrapping toward SCM
      const dTail = sdEllipsoid(sx, y, z, 1.18, -0.14, -0.36, 0.14, 0.28, 0.16);
      // Tapered deep lobe curving medially behind posterior border of ramus
      const dDeep = sdOrientedSlabXZ(
        sx,
        y,
        z,
        0.96,
        -0.05,
        -0.10,
        0.14,
        0.28,
        0.085,
        0.22,
        0.06
      );

      let d = smin(dSupBody, dTail, 0.085);
      d = smin(d, dDeep, 0.075);

      // Carve crisp anatomical notch for the posterior border of the mandibular ramus!
      const dRamusSlot = sdOrientedSlabXZ(
        sx,
        y,
        z,
        1.10,
        0.02,
        0.22,
        0.075,
        0.48,
        0.22,
        -0.12,
        0.02
      );
      d = smax(d, -dRamusSlot, 0.025);

      if (compressedByPleomorphic && side === 'right') {
        // Carve smooth bed in right deep lobe where pleomorphic adenoma expands medially
        const dTumorBed = sdEllipsoid(x, y, z, -0.92, 0.04, -0.08, 0.30, 0.34, 0.24);
        d = smax(d, -dTumorBed, 0.03);
      }

      d += 0.006 * organicRipple(x, y, z, 13.0);
      d = smax(d, -0.38 - y, 0.025);
      d = smax(d, y - 0.28, 0.022);
      return d;
    };

    const minX = side === 'left' ? 0.66 : -1.66;
    const maxX = side === 'left' ? 1.66 : -0.66;
    const geo = extractSurfaceNets(
      sdf,
      [minX, -0.54, -0.68],
      [maxX, 0.44, 0.28],
      34,
      28,
      34
    );

    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colGland = new THREE.Color('#bd8c7c');
      const colCut = new THREE.Color('#d6a898');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const ny = norm.getY(i);
        const topCut = smoothstep(0.5, 0.9, ny);
        const lob = 0.5 + 0.5 * Math.sin(pos.getX(i) * 20 + pos.getZ(i) * 22);
        tmp.copy(colGland).lerp(colCut, topCut * 0.62 + lob * 0.14);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geo;
  });
}

/**
 * Slender slate-blue Retromandibular Vein coursing cleanly through each parotid
 * gland (landmark surrogate plane for CN VII — bowed laterally by deep-lobe tumors!).
 */
function buildRetromandibularVein(
  side: 'left' | 'right',
  displacedByPleomorphic: boolean
): THREE.BufferGeometry {
  const key = `retromand-vein:${side}:${displacedByPleomorphic ? 'pleo' : 'norm'}`;
  return cachedGeo(key, () => {
    const s = side === 'left' ? 1 : -1;
    if (side === 'right' && displacedByPleomorphic) {
      // Bowed laterally & posteriorly by deep-lobe pleomorphic adenoma
      return buildWatertightSplineTube(
        [
          [-1.16, -0.44, -0.10],
          [-1.28, -0.10, -0.16],
          [-1.30, 0.12, -0.16],
          [-1.18, 0.36, -0.10],
        ],
        [0.032, 0.030, 0.030, 0.028],
        12,
        18
      );
    }
    return buildWatertightSplineTube(
      [
        [s * 1.15, -0.44, -0.10],
        [s * 1.14, -0.06, -0.09],
        [s * 1.15, 0.36, -0.09],
      ],
      [0.032, 0.030, 0.028],
      12,
      16
    );
  });
}

// ============================================================================
// 7. CAROTID SPACE (Translucent Sheath Cuff, ICA, ECA, IJV, Vagus Nerve CN X)
// ============================================================================

type CarotidMode = 'normal' | 'cbt-lyre' | 'vagal-anterior';

/**
 * Translucent Carotid Sheath Cuff (`opacity: 0.18`) enveloping the poststyloid
 * neurovascular bundle (expands cleanly around CBT or Vagal Schwannoma).
 */
function buildCarotidSheathCuff(
  side: 'left' | 'right',
  mode: CarotidMode
): THREE.BufferGeometry {
  const activeMode: CarotidMode = side === 'left' ? 'normal' : mode;
  return cachedGeo(`carotid-sheath:${side}:${activeMode}`, () => {
    const s = side === 'left' ? 1 : -1;
    const cx =
      activeMode === 'vagal-anterior' ? 0.72 : activeMode === 'cbt-lyre' ? 0.68 : 0.67;
    const cz =
      activeMode === 'vagal-anterior' ? -0.40 : activeMode === 'cbt-lyre' ? -0.40 : -0.44;
    const rx =
      activeMode === 'vagal-anterior' ? 0.34 : activeMode === 'cbt-lyre' ? 0.29 : 0.22;
    const rz =
      activeMode === 'vagal-anterior' ? 0.37 : activeMode === 'cbt-lyre' ? 0.38 : 0.21;

    const sdf: SdfFn = (x, y, z) => {
      const sx = x * s;
      // Sleek solid translucent Fresnel fascial sleeve (crystal-clear center, glowing rim!)
      let d = sdEllipsoid(sx, y, z, cx, -0.05, cz, rx, 0.56, rz);
      d = smax(d, -0.38 - y, 0.025);
      d = smax(d, y - 0.27, 0.025);
      return d;
    };

    const minX = side === 'left' ? cx - rx - 0.20 : -(cx + rx + 0.20);
    const maxX = side === 'left' ? cx + rx + 0.20 : -(cx - rx - 0.20);
    return extractSurfaceNets(
      sdf,
      [minX, -0.56, cz - rz - 0.20],
      [maxX, 0.46, cz + rz + 0.20],
      26,
      26,
      26
    );
  });
}

/**
 * Watertight Tapering Carotid Artery Bifurcation (CCA -> ICA `#b84750` + ECA `#cc545a`):
 * - `normal`: sleek anatomical bifurcation (ICA posteromedial, ECA anterolateral)
 * - `cbt-lyre`: dramatic textbook LYRE SIGN — ICA bowed sharply posteriorly (`z=-0.68`)
 *   and ECA bowed sharply anteriorly (`z=-0.08`) cradling the hypervascular mass!
 * - `vagal-anterior`: BOTH ICA & ECA pushed tightly anteriorly together (ZERO splaying!)
 */
function buildCarotidArteries(
  side: 'left' | 'right',
  mode: CarotidMode
): THREE.BufferGeometry {
  const activeMode: CarotidMode = side === 'left' ? 'normal' : mode;
  return cachedGeo(`carotid-art:${side}:${activeMode}`, () => {
    const s = side === 'left' ? 1 : -1;

    const sdf: SdfFn = (x, y, z) => {
      const sx = x * s;
      const bifZ = activeMode === 'vagal-anterior' ? -0.28 : -0.42;
      const dCca = sdTaperedCapsule(sx, y, z, 0.58, -0.54, -0.42, 0.58, -0.24, bifZ, 0.068, 0.072);

      let dIca: number;
      let dEca: number;

      if (activeMode === 'cbt-lyre') {
        // TEXTBOOK LYRE SIGN: wide anterior-posterior splaying of ICA vs ECA!
        const dIca1 = sdTaperedCapsule(sx, y, z, 0.58, -0.24, -0.42, 0.62, 0.06, -0.68, 0.056, 0.050);
        const dIca2 = sdTaperedCapsule(sx, y, z, 0.62, 0.06, -0.68, 0.58, 0.44, -0.48, 0.050, 0.046);
        dIca = smin(dIca1, dIca2, 0.055);

        const dEca1 = sdTaperedCapsule(sx, y, z, 0.58, -0.24, -0.42, 0.65, 0.06, -0.07, 0.050, 0.043);
        const dEca2 = sdTaperedCapsule(sx, y, z, 0.65, 0.06, -0.07, 0.68, 0.44, -0.19, 0.043, 0.036);
        dEca = smin(dEca1, dEca2, 0.055);
      } else if (activeMode === 'vagal-anterior') {
        // VAGAL SCHWANNOMA: BOTH ICA & ECA pushed tightly ANTERIORLY together (ZERO splaying!)
        const dIca1 = sdTaperedCapsule(sx, y, z, 0.58, -0.24, -0.28, 0.56, 0.06, -0.17, 0.054, 0.048);
        const dIca2 = sdTaperedCapsule(sx, y, z, 0.56, 0.06, -0.17, 0.58, 0.44, -0.32, 0.048, 0.045);
        dIca = smin(dIca1, dIca2, 0.05);

        const dEca1 = sdTaperedCapsule(sx, y, z, 0.58, -0.24, -0.28, 0.66, 0.06, -0.08, 0.048, 0.042);
        const dEca2 = sdTaperedCapsule(sx, y, z, 0.66, 0.06, -0.08, 0.69, 0.44, -0.18, 0.042, 0.036);
        dEca = smin(dEca1, dEca2, 0.05);
      } else {
        // Normal suprahyoid carotid bifurcation
        const dIca1 = sdTaperedCapsule(sx, y, z, 0.58, -0.24, -0.42, 0.59, 0.08, -0.46, 0.054, 0.048);
        const dIca2 = sdTaperedCapsule(sx, y, z, 0.59, 0.08, -0.46, 0.58, 0.44, -0.44, 0.048, 0.045);
        dIca = smin(dIca1, dIca2, 0.045);

        const dEca1 = sdTaperedCapsule(sx, y, z, 0.58, -0.24, -0.42, 0.66, 0.08, -0.30, 0.048, 0.042);
        const dEca2 = sdTaperedCapsule(sx, y, z, 0.66, 0.08, -0.30, 0.68, 0.44, -0.24, 0.042, 0.036);
        dEca = smin(dEca1, dEca2, 0.045);
      }

      let d = smin(dCca, dIca, 0.04);
      d = smin(d, dEca, 0.04);
      d = smax(d, -0.50 - y, 0.02);
      d = smax(d, y - 0.41, 0.02);
      return d;
    };

    const minX = side === 'left' ? 0.36 : -0.90;
    const maxX = side === 'left' ? 0.90 : -0.36;
    const geo = extractSurfaceNets(
      sdf,
      [minX, -0.64, -0.88],
      [maxX, 0.54, 0.14],
      30,
      44,
      38
    );

    // Distinct anatomical arterial vertex tint: deeper ICA (#b84750) vs brighter anterior ECA (#d65a62)
    const pos = geo.getAttribute('position');
    if (pos) {
      const colIca = new THREE.Color('#b84750');
      const colEca = new THREE.Color('#d65a62');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const pz = pos.getZ(i);
        const py = pos.getY(i);
        const ecaMask = smoothstep(-0.38, -0.18, pz) * smoothstep(-0.26, -0.04, py);
        tmp.copy(colIca).lerp(colEca, ecaMask);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geo;
  });
}

/**
 * Watertight Internal Jugular Vein (`#4a6f9c`) posterolateral to the ICA.
 * Swept far posterolaterally in `Vagal-Schwannoma` to unmistakably separate ICA from IJV.
 */
function buildInternalJugularVein(
  side: 'left' | 'right',
  mode: CarotidMode
): THREE.BufferGeometry {
  const activeMode: CarotidMode = side === 'left' ? 'normal' : mode;
  return cachedGeo(`ijv:${side}:${activeMode}`, () => {
    const s = side === 'left' ? 1 : -1;

    if (activeMode === 'vagal-anterior') {
      return buildWatertightSplineTube(
        [
          [-0.78, -0.50, -0.52],
          [-0.94, -0.12, -0.64],
          [-0.96, 0.08, -0.68],
          [-0.82, 0.41, -0.54],
        ],
        [0.072, 0.068, 0.066, 0.070],
        16,
        24,
        0.82
      );
    }
    if (activeMode === 'cbt-lyre') {
      return buildWatertightSplineTube(
        [
          [-0.78, -0.50, -0.52],
          [-0.86, 0.06, -0.64],
          [-0.79, 0.41, -0.54],
        ],
        [0.072, 0.068, 0.070],
        16,
        22,
        0.84
      );
    }
    return buildWatertightSplineTube(
      [
        [s * 0.78, -0.50, -0.51],
        [s * 0.78, 0.0, -0.52],
        [s * 0.79, 0.41, -0.53],
      ],
      [0.074, 0.070, 0.068],
      16,
      18,
      0.84
    );
  });
}

/**
 * Slender ivory Vagus Nerve (CN X) cord tucked in the posterior carotid sheath
 * groove between ICA and IJV (entering & exiting the poles of a Vagal Schwannoma).
 */
function buildVagusNerve(side: 'left' | 'right', mode: CarotidMode): THREE.BufferGeometry {
  const activeMode: CarotidMode = side === 'left' ? 'normal' : mode;
  return cachedGeo(`vagus:${side}:${activeMode}`, () => {
    const s = side === 'left' ? 1 : -1;

    if (activeMode === 'vagal-anterior') {
      const lower = buildWatertightSplineTube(
        [
          [-0.68, -0.50, -0.52],
          [-0.71, -0.34, -0.48],
          [-0.74, -0.22, -0.44],
        ],
        [0.022, 0.026, 0.036],
        12,
        12
      );
      const upper = buildWatertightSplineTube(
        [
          [-0.74, 0.28, -0.44],
          [-0.71, 0.36, -0.48],
          [-0.68, 0.42, -0.52],
        ],
        [0.036, 0.026, 0.022],
        12,
        12
      );
      return mergeGeos([lower, upper]);
    }

    if (activeMode === 'cbt-lyre') {
      return buildWatertightSplineTube(
        [
          [-0.68, -0.50, -0.52],
          [-0.74, 0.06, -0.68],
          [-0.69, 0.41, -0.54],
        ],
        [0.022, 0.022, 0.022],
        12,
        18
      );
    }

    return buildWatertightSplineTube(
      [
        [s * 0.68, -0.50, -0.52],
        [s * 0.68, 0.0, -0.52],
        [s * 0.68, 0.41, -0.53],
      ],
      [0.022, 0.022, 0.022],
      12,
      14
    );
  });
}

/**
 * Paired Sculpted Prevertebral Muscles (Longus Colli / Capitis, `#8d5b61`)
 * hugging the anterior cortex of C2-C3 with a crisp midline groove — staying
 * strictly flat posteriorly behind a Retropharyngeal Space Abscess!
 */
function buildPrevertebralMuscles(): THREE.BufferGeometry {
  return cachedGeo('prevertebral-muscles', () => {
    const sdf: SdfFn = (x, y, z) => {
      const ax = Math.abs(x);
      // Distinct paired left/right longus colli bellies with crisp midline sulcus
      const dBelly = sdEllipsoid(ax, y, z, 0.16, -0.06, -0.44, 0.135, 0.42, 0.058);
      const dBridge = sdEllipsoid(x, y, z, 0.0, -0.06, -0.46, 0.12, 0.38, 0.036);
      let d = smin(dBelly, dBridge, 0.035);
      d = smax(d, -0.40 - y, 0.024);
      d = smax(d, y - 0.28, 0.022);
      return d;
    };

    const geo = extractSurfaceNets(
      sdf,
      [-0.44, -0.54, -0.64],
      [0.44, 0.42, -0.26],
      32,
      28,
      20
    );

    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colBase = new THREE.Color('#86545a');
      const colTop = new THREE.Color('#a87379');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const ny = norm.getY(i);
        tmp.copy(colBase).lerp(colTop, smoothstep(0.5, 0.9, ny) * 0.56);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geo;
  });
}

// ============================================================================
// 8. SIX UNMISTAKABLE HARNSBERGER DEEP NECK PATHOLOGIES
// ============================================================================

/**
 * 1. Deep-Lobe Parotid Pleomorphic Adenoma (`Parotid-Pleomorphic`):
 * Smoothly lobulated pearlescent ice-cyan/lavender (`#9ec5e8`) dumbbell mass
 * squeezing through & widening the stylomandibular tunnel between ramus & styloid,
 * pushing right PPS fat ANTEROMEDIAL.
 */
function buildParotidPleomorphicMass(): {
  cup: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
} {
  const massSdf: SdfFn = (x, y, z) => {
    // Classic dumbbell shape: lateral deep-parotid lobe + pinched waist in stylomandibular tunnel + medial PPS bulge
    const dLateral = sdEllipsoid(x, y, z, -1.06, 0.04, -0.14, 0.17, 0.34, 0.15);
    const dWaist = sdEllipsoid(x, y, z, -0.90, 0.05, -0.07, 0.13, 0.32, 0.12);
    const dMedial = sdEllipsoid(x, y, z, -0.73, 0.06, 0.02, 0.21, 0.35, 0.19);
    const dLob = sdEllipsoid(x, y, z, -0.66, 0.08, 0.08, 0.14, 0.28, 0.14);
    let d = smin(dLateral, dWaist, 0.055);
    d = smin(d, dMedial, 0.06);
    d = smin(d, dLob, 0.05);
    d += 0.011 * organicRipple(x, y, z, 11.5);
    return d;
  };

  const cup = cachedGeo('mass:parotid-pleo:cup', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, y - 0.32, 0.02);
      d = smax(d, -0.32 - y, 0.025);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-1.38, -0.46, -0.42],
      [-0.38, 0.46, 0.34],
      34,
      28,
      30
    );
  });

  const cap = cachedGeo('mass:parotid-pleo:cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, 0.33 - y, 0.018);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-1.36, 0.22, -0.40],
      [-0.40, 0.56, 0.32],
      28,
      16,
      24
    );
  });

  return { cup, cap };
}

/**
 * 2. Carotid Body Tumor (`Carotid-Body-Tumor`):
 * Hypervascular vivid crimson-orange (`#e84545`) lobulated mass wedged strictly
 * between the dramatically splayed ICA & ECA (Lyre Sign!) + sculpted serpentine
 * dark "salt-and-pepper" flow-void channels visible on the open axial cut face!
 */
function buildCarotidBodyTumor(): {
  cup: THREE.BufferGeometry;
  flowVoids: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
} {
  const massSdf: SdfFn = (x, y, z) => {
    const dCore = sdEllipsoid(x, y, z, -0.63, 0.06, -0.38, 0.19, 0.35, 0.22);
    const dLobA = sdEllipsoid(x, y, z, -0.58, 0.10, -0.30, 0.13, 0.26, 0.14);
    const dLobP = sdEllipsoid(x, y, z, -0.67, 0.04, -0.46, 0.13, 0.26, 0.14);
    let d = smin(dCore, dLobA, 0.06);
    d = smin(d, dLobP, 0.06);
    d += 0.012 * organicRipple(x, y, z, 13.5);
    return d;
  };

  const cup = cachedGeo('mass:cbt:cup', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, y - 0.32, 0.02);
      d = smax(d, -0.28 - y, 0.025);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.96, -0.42, -0.74],
      [-0.32, 0.46, -0.02],
      34,
      28,
      34
    );
  });

  // Sculpted serpentine dark arterial flow-void vessels ("pepper") peeking across axial cut face
  const flowVoids = cachedGeo('mass:cbt:flow-voids', () => {
    const ch1 = buildWatertightSplineTube(
      [
        [-0.71, 0.29, -0.49],
        [-0.65, 0.328, -0.43],
        [-0.59, 0.326, -0.36],
        [-0.56, 0.29, -0.28],
      ],
      [0.014, 0.018, 0.017, 0.014],
      10,
      14
    );
    const ch2 = buildWatertightSplineTube(
      [
        [-0.56, 0.29, -0.46],
        [-0.62, 0.326, -0.40],
        [-0.68, 0.325, -0.34],
        [-0.69, 0.29, -0.27],
      ],
      [0.013, 0.016, 0.016, 0.012],
      10,
      14
    );
    const ch3 = buildWatertightSplineTube(
      [
        [-0.64, 0.29, -0.52],
        [-0.61, 0.327, -0.46],
        [-0.64, 0.326, -0.33],
      ],
      [0.012, 0.015, 0.014],
      10,
      12
    );
    return mergeGeos([ch1, ch2, ch3]);
  });

  const cap = cachedGeo('mass:cbt:cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, 0.33 - y, 0.018);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.94, 0.22, -0.72],
      [-0.34, 0.56, -0.04],
      26,
      16,
      26
    );
  });

  return { cup, flowVoids, cap };
}

/**
 * 3. Vagal Schwannoma (`Vagal-Schwannoma`):
 * Smooth encapsulated fusiform warm amber-coral (`#e69648`) poststyloid spindle
 * pushing BOTH ICA & ECA anteriorly together while sweeping IJV posterolaterally,
 * with a central pale Antoni-B targetoid inlay exposed on the axial cut face.
 */
function buildVagalSchwannoma(): {
  cup: THREE.BufferGeometry;
  antoniCore: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
} {
  const massSdf: SdfFn = (x, y, z) => {
    const dSpindle = sdEllipsoid(x, y, z, -0.74, 0.04, -0.44, 0.20, 0.38, 0.20);
    const dAxis = sdTaperedCapsule(x, y, z, -0.74, -0.28, -0.45, -0.74, 0.36, -0.44, 0.08, 0.11);
    return smin(dSpindle, dAxis, 0.07);
  };

  const cup = cachedGeo('mass:vagal:cup', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, y - 0.32, 0.02);
      d = smax(d, -0.32 - y, 0.025);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-1.06, -0.46, -0.76],
      [-0.42, 0.46, -0.12],
      34,
      30,
      34
    );
  });

  const antoniCore = cachedGeo('mass:vagal:antoni', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = sdEllipsoid(x, y, z, -0.74, 0.24, -0.44, 0.095, 0.10, 0.095);
      d = smax(d, y - 0.33, 0.015);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.92, 0.08, -0.62],
      [-0.56, 0.42, -0.26],
      20,
      16,
      20
    );
  });

  const cap = cachedGeo('mass:vagal:cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, 0.33 - y, 0.018);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-1.04, 0.22, -0.74],
      [-0.44, 0.56, -0.14],
      26,
      16,
      26
    );
  });

  return { cup, antoniCore, cap };
}

/**
 * 4. Retropharyngeal Space Abscess (`Retropharyngeal-Abscess`):
 * Expanded midline-to-right retropharyngeal fluid collection with a bright
 * crimson enhancing rim cutaway (`#e64852`) exposing a translucent golden-greenish
 * pus core (`#b5c258`, `opacity: 0.65`), bowing the posterior pharyngeal wall straight anteriorly!
 */
function buildRetropharyngealAbscess(): {
  rimWall: THREE.BufferGeometry;
  pusCore: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
} {
  const outerSdf: SdfFn = (x, y, z) => {
    const dMain = sdEllipsoid(x, y, z, -0.03, 0.04, -0.20, 0.36, 0.36, 0.17);
    const dWingR = sdEllipsoid(x, y, z, -0.22, 0.04, -0.21, 0.18, 0.32, 0.13);
    const dWingL = sdEllipsoid(x, y, z, 0.18, 0.04, -0.21, 0.17, 0.32, 0.12);
    let d = smin(dMain, dWingR, 0.07);
    d = smin(d, dWingL, 0.07);
    d += 0.008 * organicRipple(x, y, z, 12.0);
    return d;
  };

  const innerPusSdf: SdfFn = (x, y, z) => {
    return sdEllipsoid(x, y, z, -0.03, 0.04, -0.20, 0.265, 0.28, 0.105);
  };

  const rimWall = cachedGeo('mass:rpa:rim', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = outerSdf(x, y, z);
      const dCrater = smax(innerPusSdf(x, y, z), -0.06 - y, 0.02);
      d = smax(d, -dCrater, 0.02);
      d = smax(d, y - 0.32, 0.018);
      d = smax(d, -0.34 - y, 0.025);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.54, -0.48, -0.48],
      [0.48, 0.46, 0.08],
      36,
      28,
      28
    );
  });

  const pusCore = cachedGeo('mass:rpa:pus', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = innerPusSdf(x, y, z) + 0.01;
      d = smax(d, y - 0.28, 0.018);
      d = smax(d, -0.18 - y, 0.02);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.42, -0.30, -0.40],
      [0.36, 0.40, 0.00],
      28,
      22,
      22
    );
  });

  const cap = cachedGeo('mass:rpa:cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = outerSdf(x, y, z);
      d = smax(d, 0.33 - y, 0.018);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.52, 0.22, -0.46],
      [0.46, 0.54, 0.06],
      28,
      16,
      24
    );
  });

  return { rimWall, pusCore, cap };
}

/**
 * 5. Peritonsillar Abscess / Quinsy (`Peritonsillar-Abscess`):
 * Unilateral right tonsillar rim-enhancing abscess (`#e64852` rim + translucent
 * `#c8cc5a` pus core) bulging dramatically medially across the oropharyngeal
 * airway while pushing right PPS fat POSTEROLATERAL!
 */
function buildPeritonsillarAbscess(): {
  rimWall: THREE.BufferGeometry;
  pusCore: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
} {
  const outerSdf: SdfFn = (x, y, z) => {
    const dMain = sdEllipsoid(x, y, z, -0.33, 0.06, 0.16, 0.24, 0.35, 0.20);
    const dMedBulge = sdEllipsoid(x, y, z, -0.18, 0.06, 0.16, 0.16, 0.28, 0.15);
    let d = smin(dMain, dMedBulge, 0.065);
    d += 0.009 * organicRipple(x, y, z, 13.0);
    return d;
  };

  const innerPusSdf: SdfFn = (x, y, z) => {
    return sdEllipsoid(x, y, z, -0.31, 0.05, 0.16, 0.155, 0.24, 0.12);
  };

  const rimWall = cachedGeo('mass:pta:rim', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = outerSdf(x, y, z);
      const dCrater = smax(innerPusSdf(x, y, z), -0.04 - y, 0.02);
      d = smax(d, -dCrater, 0.02);
      d = smax(d, y - 0.32, 0.018);
      d = smax(d, -0.32 - y, 0.025);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.70, -0.46, -0.14],
      [0.10, 0.46, 0.46],
      34,
      28,
      30
    );
  });

  const pusCore = cachedGeo('mass:pta:pus', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = innerPusSdf(x, y, z) + 0.01;
      d = smax(d, y - 0.28, 0.018);
      d = smax(d, -0.16 - y, 0.02);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.58, -0.28, -0.06],
      [-0.04, 0.40, 0.38],
      26,
      22,
      24
    );
  });

  const cap = cachedGeo('mass:pta:cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = outerSdf(x, y, z);
      d = smax(d, 0.33 - y, 0.018);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.68, 0.22, -0.12],
      [0.08, 0.54, 0.44],
      28,
      16,
      26
    );
  });

  return { rimWall, pusCore, cap };
}

/**
 * 6. Masticator Space Aggressive Sarcoma (`Masticator-Sarcoma`):
 * Aggressive crimson-magenta (`#d9415e`) destructive mass centered on the eroded
 * right mandibular ramus & pterygoid sling with a recessed dark central necrotic
 * core, pushing right PPS fat POSTEROMEDIAL!
 */
function buildMasticatorSarcoma(): {
  cup: THREE.BufferGeometry;
  necrosisCore: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
} {
  const massSdf: SdfFn = (x, y, z) => {
    const dMed = sdEllipsoid(x, y, z, -0.88, 0.06, 0.28, 0.24, 0.35, 0.24);
    const dLat = sdEllipsoid(x, y, z, -1.24, 0.05, 0.32, 0.20, 0.34, 0.22);
    const dBridge = sdEllipsoid(x, y, z, -1.06, 0.06, 0.30, 0.26, 0.32, 0.20);
    let d = smin(dMed, dLat, 0.09);
    d = smin(d, dBridge, 0.08);
    d += 0.018 * organicRipple(x, y, z, 12.5);
    return d;
  };

  const cup = cachedGeo('mass:sarcoma:cup', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, y - 0.32, 0.02);
      d = smax(d, -0.34 - y, 0.025);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-1.58, -0.48, -0.06],
      [-0.50, 0.46, 0.68],
      36,
      28,
      34
    );
  });

  const necrosisCore = cachedGeo('mass:sarcoma:necrosis', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d =
        sdEllipsoid(x, y, z, -1.02, 0.24, 0.30, 0.13, 0.10, 0.11) +
        0.014 * organicRipple(x, y, z, 16.0);
      d = smax(d, y - 0.335, 0.015);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-1.28, 0.08, 0.08],
      [-0.76, 0.44, 0.52],
      22,
      16,
      20
    );
  });

  const cap = cachedGeo('mass:sarcoma:cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, 0.33 - y, 0.018);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-1.56, 0.22, -0.04],
      [-0.52, 0.56, 0.66],
      30,
      16,
      26
    );
  });

  return { cup, necrosisCore, cap };
}

// ============================================================================
// Public Builder: Assembles All 7 Fellowship-Grade Suprahyoid Deep Neck Types
// ============================================================================

export function buildNeckPartSpecs(typeId: string): SculptedPartSpec[] {
  const isNormal = typeId === 'Normal';
  const isPleomorphic = typeId === 'Parotid-Pleomorphic';
  const isCbt = typeId === 'Carotid-Body-Tumor';
  const isVagal = typeId === 'Vagal-Schwannoma';
  const isRpa = typeId === 'Retropharyngeal-Abscess';
  const isPta = typeId === 'Peritonsillar-Abscess';
  const isSarcoma = typeId === 'Masticator-Sarcoma';

  const airwayMode: AirwayMode = isRpa ? 'rpa' : isPta ? 'pta' : 'normal';
  const carotidMode: CarotidMode = isCbt ? 'cbt-lyre' : isVagal ? 'vagal-anterior' : 'normal';
  const ppsMode: PpsMode = isPleomorphic
    ? 'parotid-anteromedial'
    : isCbt
      ? 'carotid-anterior'
      : isVagal
        ? 'vagal-anterior'
        : isRpa
          ? 'rpa-subtle'
          : isPta
            ? 'pta-posterolateral'
            : isSarcoma
              ? 'masticator-posteromedial'
              : 'normal';

  const ppsRightLabel = isPleomorphic
    ? 'Right PPS Fat (Displaced Anteromedially)'
    : isCbt
      ? 'Right PPS Fat (Displaced Anteriorly)'
      : isVagal
        ? 'Right PPS Fat (Displaced Anteriorly)'
        : isPta
          ? 'Right PPS Fat (Displaced Posterolaterally)'
          : isSarcoma
            ? 'Right PPS Fat (Displaced Posteromedially)'
            : 'Right Prestyloid PPS Fat Cleft';

  const specs: SculptedPartSpec[] = [
    // ---------- ANATOMICAL GROUNDING: Translucent Outer Suprahyoid Neck Contour ----------
    {
      id: 'neck-outer-contour',
      label: 'Suprahyoid Neck Soft-Tissue Contour',
      corticalGeo: buildOuterNeckContour(),
      cancellousGeo: null,
      colorHex: '#7a8ba0',
      defaultColorHex: '#7a8ba0',
      explodePos: [0, -0.34, 0],
      opacity: 0.11,
      anatomicalGroup: 'primary',
    },

    // ---------- PRIMARY GROUP: Sleek Bones, Spinal Cord, Hollow Airway & PPS Fat Clefts ----------
    {
      id: 'mandible',
      label: isSarcoma ? 'Mandible (Right Ramus Cortical Erosion)' : 'Mandible (Arch & Ascending Rami)',
      corticalGeo: buildMandible(isSarcoma),
      cancellousGeo: null,
      colorHex: isSarcoma ? '#d8b4a6' : '#e8e0d2',
      defaultColorHex: '#e8e0d2',
      explodePos: [0, -0.10, 0.52],
      pinSublabel: isSarcoma ? 'Permeative right ramus cortical erosion' : undefined,
      anatomicalGroup: 'primary',
    },
    {
      id: 'cervical-vertebra',
      label: 'C2–C3 Cervical Vertebra & Foramina',
      corticalGeo: buildCervicalVertebra(),
      cancellousGeo: null,
      colorHex: '#e3dacb',
      defaultColorHex: '#e3dacb',
      explodePos: [0, -0.10, -0.54],
      anatomicalGroup: 'primary',
    },
    {
      id: 'spinal-cord',
      label: 'Cervical Spinal Cord (Spinal Canal)',
      corticalGeo: buildSpinalCord(),
      cancellousGeo: null,
      colorHex: '#ebe4d6',
      defaultColorHex: '#ebe4d6',
      explodePos: [0, 0.24, -0.56],
      anatomicalGroup: 'primary',
    },
    {
      id: 'styloid-processes',
      label: isPleomorphic
        ? 'Styloid Processes (Widened Right Tunnel)'
        : 'Bilateral Styloid Processes',
      corticalGeo: buildStyloidProcesses(isPleomorphic),
      cancellousGeo: null,
      colorHex: '#f0e4ca',
      defaultColorHex: '#f0e4ca',
      explodePos: [0, 0.36, -0.12],
      pinSublabel: isNormal
        ? 'Prestyloid vs poststyloid landmark'
        : isPleomorphic
          ? 'Widened stylomandibular tunnel'
          : undefined,
      anatomicalGroup: 'primary',
    },
    {
      id: 'stylomandibular-band',
      label: 'Stylomandibular Ligament Band',
      corticalGeo: buildStylomandibularBands(isPleomorphic),
      cancellousGeo: null,
      colorHex: '#d8ceb8',
      defaultColorHex: '#d8ceb8',
      explodePos: [0, 0.30, -0.06],
      opacity: 0.34,
      anatomicalGroup: 'primary',
    },
    {
      id: 'oropharyngeal-airway',
      label: isRpa
        ? 'Oropharyngeal Airway (Bowed Anteriorly)'
        : isPta
          ? 'Oropharyngeal Airway (Compressed Medially)'
          : 'Oropharyngeal Airway Lumen',
      corticalGeo: buildOropharyngealAirway(airwayMode),
      cancellousGeo: null,
      colorHex: '#4f7896',
      defaultColorHex: '#4f7896',
      explodePos: [0, 0.44, 0.12],
      pinSublabel: isPta ? 'Asymmetric medial airway compression' : undefined,
      opacity: 0.22,
      anatomicalGroup: 'primary',
    },
    {
      id: 'pps-fat-right',
      label: ppsRightLabel,
      corticalGeo: buildPpsFatCleft('right', ppsMode),
      cancellousGeo: null,
      colorHex: '#d6b05c',
      defaultColorHex: '#d6b05c',
      explodePos: [-0.22, 0.36, 0.12],
      pinSublabel: isNormal ? 'Slender prestyloid PPS fat compass' : undefined,
      opacity: 0.58,
      anatomicalGroup: 'primary',
    },
    {
      id: 'pps-fat-left',
      label: 'Left Prestyloid PPS Fat (Normal Control)',
      corticalGeo: buildPpsFatCleft('left', ppsMode),
      cancellousGeo: null,
      colorHex: '#d6b05c',
      defaultColorHex: '#d6b05c',
      explodePos: [0.22, 0.36, 0.12],
      opacity: 0.58,
      anatomicalGroup: 'primary',
    },

    // ---------- SECONDARY GROUP: Fascial Spaces, Glands, Muscle Sheets & Neurovascular Bundles ----------
    {
      id: 'pharyngeal-constrictor',
      label: isRpa
        ? 'Superior Pharyngeal Constrictor (Bowed Anteriorly)'
        : 'Superior Pharyngeal Constrictor (PMS)',
      corticalGeo: buildPharyngealConstrictor(airwayMode),
      cancellousGeo: null,
      colorHex: '#a8646a',
      defaultColorHex: '#a8646a',
      explodePos: [0, 0.24, 0.10],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'parotid-right',
      label: 'Right Parotid Gland (Superficial & Deep Lobes)',
      corticalGeo: buildParotidGland('right', isPleomorphic),
      cancellousGeo: null,
      colorHex: '#c99787',
      defaultColorHex: '#c99787',
      explodePos: [-0.56, 0.04, -0.12],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'parotid-left',
      label: 'Left Parotid Gland',
      corticalGeo: buildParotidGland('left', false),
      cancellousGeo: null,
      colorHex: '#c99787',
      defaultColorHex: '#c99787',
      explodePos: [0.56, 0.04, -0.12],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'retromandibular-vein-right',
      label: isPleomorphic
        ? 'Right Retromandibular Vein (Bowed Laterally)'
        : 'Right Retromandibular Vein (CN VII Plane)',
      corticalGeo: buildRetromandibularVein('right', isPleomorphic),
      cancellousGeo: null,
      colorHex: '#4a6f9c',
      defaultColorHex: '#4a6f9c',
      explodePos: [-0.56, 0.12, -0.12],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'retromandibular-vein-left',
      label: 'Left Retromandibular Vein',
      corticalGeo: buildRetromandibularVein('left', false),
      cancellousGeo: null,
      colorHex: '#4a6f9c',
      defaultColorHex: '#4a6f9c',
      explodePos: [0.56, 0.12, -0.12],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'masticator-right',
      label: 'Right Masticator Space (Masseter & Medial Pterygoid)',
      corticalGeo: buildMasticatorSheets('right', isSarcoma),
      cancellousGeo: null,
      colorHex: '#a3565a',
      defaultColorHex: '#a3565a',
      explodePos: [-0.52, 0.02, 0.26],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'masticator-left',
      label: 'Left Masticator Space (Masseter & Medial Pterygoid)',
      corticalGeo: buildMasticatorSheets('left', false),
      cancellousGeo: null,
      colorHex: '#a3565a',
      defaultColorHex: '#a3565a',
      explodePos: [0.52, 0.02, 0.26],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'carotid-sheath-right',
      label: 'Right Carotid Sheath Fascia',
      corticalGeo: buildCarotidSheathCuff('right', carotidMode),
      cancellousGeo: null,
      colorHex: '#6c859e',
      defaultColorHex: '#6c859e',
      explodePos: [-0.30, 0.06, -0.32],
      opacity: 0.18,
      anatomicalGroup: 'secondary',
    },
    {
      id: 'carotid-sheath-left',
      label: 'Left Carotid Sheath Fascia',
      corticalGeo: buildCarotidSheathCuff('left', 'normal'),
      cancellousGeo: null,
      colorHex: '#6c859e',
      defaultColorHex: '#6c859e',
      explodePos: [0.30, 0.06, -0.32],
      opacity: 0.18,
      anatomicalGroup: 'secondary',
    },
    {
      id: 'carotid-arteries-right',
      label: isCbt
        ? 'Right ICA & ECA (Splayed — Lyre Sign)'
        : isVagal
          ? 'Right ICA & ECA (Pushed Anteriorly Together)'
          : 'Right Carotid Bifurcation (ICA / ECA)',
      corticalGeo: buildCarotidArteries('right', carotidMode),
      cancellousGeo: null,
      colorHex: '#cc545a',
      defaultColorHex: '#b84750',
      explodePos: [-0.28, 0.12, -0.30],
      pinSublabel: isNormal
        ? 'Carotid sheath: ICA, ECA & IJV'
        : isCbt
          ? 'Lyre Sign: ICA posterior · ECA anterior'
          : isVagal
            ? 'ICA & ECA pushed forward together (no splaying)'
            : undefined,
      anatomicalGroup: 'secondary',
    },
    {
      id: 'carotid-arteries-left',
      label: 'Left Carotid Bifurcation (ICA / ECA)',
      corticalGeo: buildCarotidArteries('left', 'normal'),
      cancellousGeo: null,
      colorHex: '#cc545a',
      defaultColorHex: '#b84750',
      explodePos: [0.28, 0.12, -0.30],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'ijv-right',
      label: isVagal ? 'Right IJV (Swept Posterolaterally)' : 'Right Internal Jugular Vein (IJV)',
      corticalGeo: buildInternalJugularVein('right', carotidMode),
      cancellousGeo: null,
      colorHex: '#4a6f9c',
      defaultColorHex: '#4a6f9c',
      explodePos: [-0.44, 0.08, -0.38],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'ijv-left',
      label: 'Left Internal Jugular Vein (IJV)',
      corticalGeo: buildInternalJugularVein('left', 'normal'),
      cancellousGeo: null,
      colorHex: '#4a6f9c',
      defaultColorHex: '#4a6f9c',
      explodePos: [0.44, 0.08, -0.38],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'vagus-right',
      label: 'Right Vagus Nerve (CN X)',
      corticalGeo: buildVagusNerve('right', carotidMode),
      cancellousGeo: null,
      colorHex: '#e8ddb8',
      defaultColorHex: '#e8ddb8',
      explodePos: [-0.36, 0.18, -0.36],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'vagus-left',
      label: 'Left Vagus Nerve (CN X)',
      corticalGeo: buildVagusNerve('left', 'normal'),
      cancellousGeo: null,
      colorHex: '#e8ddb8',
      defaultColorHex: '#e8ddb8',
      explodePos: [0.36, 0.18, -0.36],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'prevertebral-muscles',
      label: 'Prevertebral Muscles (Longus Colli)',
      corticalGeo: buildPrevertebralMuscles(),
      cancellousGeo: null,
      colorHex: '#8d5b61',
      defaultColorHex: '#8d5b61',
      explodePos: [0, -0.06, -0.30],
      pinSublabel: isRpa ? 'Longus colli stay flat posteriorly' : undefined,
      anatomicalGroup: 'secondary',
    },
    {
      id: 'tonsil-left',
      label: 'Left Palatine Tonsil (PMS)',
      corticalGeo: buildPalatineTonsil('left'),
      cancellousGeo: null,
      colorHex: '#bd737e',
      defaultColorHex: '#bd737e',
      explodePos: [0.16, 0.12, 0.14],
      anatomicalGroup: 'secondary',
    },
  ];

  // Intact right palatine tonsil unless replaced by unilateral Peritonsillar Abscess
  if (!isPta) {
    specs.push({
      id: 'tonsil-right',
      label: 'Right Palatine Tonsil (PMS)',
      corticalGeo: buildPalatineTonsil('right'),
      cancellousGeo: null,
      colorHex: '#bd737e',
      defaultColorHex: '#bd737e',
      explodePos: [-0.16, 0.12, 0.14],
      anatomicalGroup: 'secondary',
    });
  }

  // ---------- ACTIVE PATHOLOGY LESION + SLEEK 3D CHAMPAGNE-GOLD VECTOR ARROW ----------
  if (isPleomorphic) {
    const { cup, cap } = buildParotidPleomorphicMass();
    specs.push(
      {
        id: 'pleomorphic-mass-cup',
        label: 'Deep-Lobe Parotid Pleomorphic Adenoma',
        corticalGeo: cup,
        cancellousGeo: null,
        colorHex: '#9ec5e8',
        defaultColorHex: '#9ec5e8',
        displacedScale: [1.03, 1.03, 1.03],
        explodePos: [-0.42, 0.20, -0.04],
        pinSublabel: 'Dumbbell deep-lobe mass · widens stylomandibular tunnel',
        isPathologyAccent: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'pleomorphic-mass-cap',
        label: 'Pleomorphic Adenoma Cutaway Dome',
        corticalGeo: cap,
        cancellousGeo: null,
        colorHex: '#b4d6f4',
        defaultColorHex: '#b4d6f4',
        displacedPos: [-0.08, 0.28, 0.06],
        displacedRot: [0.10, 0.06, 0.12],
        explodePos: [-0.48, 0.52, 0.08],
        opacity: 0.22,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'pps-vector-arrow',
        label: 'PPS Displacement Vector (Anteromedial)',
        corticalGeo: cachedGeo('arrow:parotid-anteromedial', () =>
          buildDisplacementArrow([-0.64, 0.37, -0.02], [-0.36, 0.37, 0.34])
        ),
        cancellousGeo: null,
        colorHex: '#f0c45a',
        defaultColorHex: '#f0c45a',
        displacedPos: [0.055, 0.02, 0.07],
        explodePos: [-0.26, 0.56, 0.22],
        pinSublabel: 'PPS fat displaced ANTEROMEDIAL',
        isPathologyAccent: true,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      }
    );
  } else if (isCbt) {
    const { cup, flowVoids, cap } = buildCarotidBodyTumor();
    specs.push(
      {
        id: 'cbt-mass-cup',
        label: 'Carotid Body Tumor (Glomus Caroticum)',
        corticalGeo: cup,
        cancellousGeo: null,
        colorHex: '#e84545',
        defaultColorHex: '#e84545',
        displacedScale: [1.04, 1.04, 1.04],
        explodePos: [-0.32, 0.20, -0.20],
        pinSublabel: 'Hypervascular bifurcation mass · salt-and-pepper voids',
        isPathologyAccent: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'cbt-flow-voids',
        label: 'Intralesional Arterial Flow Voids',
        corticalGeo: flowVoids,
        cancellousGeo: null,
        colorHex: '#241018',
        defaultColorHex: '#241018',
        displacedScale: [1.04, 1.04, 1.04],
        explodePos: [-0.32, 0.24, -0.20],
        anatomicalGroup: 'secondary',
      },
      {
        id: 'cbt-mass-cap',
        label: 'Carotid Body Tumor Cutaway Dome',
        corticalGeo: cap,
        cancellousGeo: null,
        colorHex: '#f0685a',
        defaultColorHex: '#f0685a',
        displacedPos: [-0.08, 0.28, 0.06],
        displacedRot: [0.12, 0.04, 0.12],
        explodePos: [-0.38, 0.52, -0.14],
        opacity: 0.22,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'pps-vector-arrow',
        label: 'PPS Displacement Vector (Anterior)',
        corticalGeo: cachedGeo('arrow:carotid-anterior', () =>
          buildDisplacementArrow([-0.60, 0.37, -0.04], [-0.60, 0.37, 0.38])
        ),
        cancellousGeo: null,
        colorHex: '#f0c45a',
        defaultColorHex: '#f0c45a',
        displacedPos: [0.0, 0.02, 0.08],
        explodePos: [-0.30, 0.56, 0.20],
        pinSublabel: 'PPS fat pushed straight ANTERIOR',
        isPathologyAccent: true,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      }
    );
  } else if (isVagal) {
    const { cup, antoniCore, cap } = buildVagalSchwannoma();
    specs.push(
      {
        id: 'vagal-schwannoma-cup',
        label: 'Vagal Schwannoma (CN X Fusiform Mass)',
        corticalGeo: cup,
        cancellousGeo: null,
        colorHex: '#e69648',
        defaultColorHex: '#e69648',
        displacedScale: [1.03, 1.03, 1.03],
        explodePos: [-0.36, 0.20, -0.26],
        pinSublabel: 'Poststyloid CN X spindle · separates ICA from IJV',
        isPathologyAccent: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'vagal-antoni-core',
        label: 'Targetoid Antoni B Central Core',
        corticalGeo: antoniCore,
        cancellousGeo: null,
        colorHex: '#f3dec0',
        defaultColorHex: '#f3dec0',
        displacedScale: [1.03, 1.03, 1.03],
        explodePos: [-0.36, 0.24, -0.26],
        anatomicalGroup: 'secondary',
      },
      {
        id: 'vagal-schwannoma-cap',
        label: 'Vagal Schwannoma Cutaway Dome',
        corticalGeo: cap,
        cancellousGeo: null,
        colorHex: '#f0b672',
        defaultColorHex: '#f0b672',
        displacedPos: [-0.08, 0.28, -0.05],
        displacedRot: [-0.08, 0.06, 0.12],
        explodePos: [-0.44, 0.52, -0.32],
        opacity: 0.22,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'pps-vector-arrow',
        label: 'PPS Displacement Vector (Anterior)',
        corticalGeo: cachedGeo('arrow:vagal-anterior', () =>
          buildDisplacementArrow([-0.59, 0.37, -0.04], [-0.59, 0.37, 0.39])
        ),
        cancellousGeo: null,
        colorHex: '#f0c45a',
        defaultColorHex: '#f0c45a',
        displacedPos: [0.0, 0.02, 0.08],
        explodePos: [-0.30, 0.56, 0.20],
        pinSublabel: 'Both vessels & PPS pushed ANTERIOR',
        isPathologyAccent: true,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      }
    );
  } else if (isRpa) {
    const { rimWall, pusCore, cap } = buildRetropharyngealAbscess();
    specs.push(
      {
        id: 'rpa-enhancing-rim',
        label: 'Retropharyngeal Abscess (Enhancing Rim)',
        corticalGeo: rimWall,
        cancellousGeo: null,
        colorHex: '#e64852',
        defaultColorHex: '#e64852',
        displacedScale: [1.03, 1.03, 1.03],
        explodePos: [0.0, 0.20, -0.10],
        pinSublabel: 'Rim-enhancing retropharyngeal collection',
        isPathologyAccent: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'rpa-pus-core',
        label: 'Liquefied Purulent Core (DWI Bright)',
        corticalGeo: pusCore,
        cancellousGeo: null,
        colorHex: '#b5c258',
        defaultColorHex: '#b5c258',
        explodePos: [0.0, 0.30, -0.08],
        opacity: 0.65,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'rpa-cap',
        label: 'Retropharyngeal Abscess Cutaway Dome',
        corticalGeo: cap,
        cancellousGeo: null,
        colorHex: '#f06e6e',
        defaultColorHex: '#f06e6e',
        displacedPos: [0.0, 0.28, 0.06],
        displacedRot: [0.14, 0.0, 0.0],
        explodePos: [0.0, 0.52, -0.04],
        opacity: 0.20,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'pps-vector-arrow',
        label: 'Airway Bowing Vector (Anterior)',
        corticalGeo: cachedGeo('arrow:rpa-anterior', () =>
          buildDisplacementArrow([-0.02, 0.39, -0.18], [-0.02, 0.39, 0.24])
        ),
        cancellousGeo: null,
        colorHex: '#f0c45a',
        defaultColorHex: '#f0c45a',
        displacedPos: [0.0, 0.02, 0.08],
        explodePos: [0.0, 0.56, 0.08],
        pinSublabel: 'Posterior pharyngeal wall bowed ANTERIOR',
        isPathologyAccent: true,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      }
    );
  } else if (isPta) {
    const { rimWall, pusCore, cap } = buildPeritonsillarAbscess();
    specs.push(
      {
        id: 'pta-enhancing-rim',
        label: 'Peritonsillar Abscess — Quinsy (Enhancing Rim)',
        corticalGeo: rimWall,
        cancellousGeo: null,
        colorHex: '#e64852',
        defaultColorHex: '#e64852',
        displacedScale: [1.04, 1.04, 1.04],
        explodePos: [-0.20, 0.20, 0.18],
        pinSublabel: 'Tonsillar rim abscess · compresses airway medially',
        isPathologyAccent: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'pta-pus-core',
        label: 'Peritonsillar Liquefied Pus Core',
        corticalGeo: pusCore,
        cancellousGeo: null,
        colorHex: '#c8cc5a',
        defaultColorHex: '#c8cc5a',
        explodePos: [-0.20, 0.30, 0.20],
        opacity: 0.65,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'pta-cap',
        label: 'Peritonsillar Abscess Cutaway Dome',
        corticalGeo: cap,
        cancellousGeo: null,
        colorHex: '#f06e78',
        defaultColorHex: '#f06e78',
        displacedPos: [-0.06, 0.28, 0.08],
        displacedRot: [0.12, 0.06, 0.10],
        explodePos: [-0.22, 0.52, 0.24],
        opacity: 0.20,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'pps-vector-arrow',
        label: 'PPS Displacement Vector (Posterolateral)',
        corticalGeo: cachedGeo('arrow:pta-posterolateral', () =>
          buildDisplacementArrow([-0.50, 0.37, 0.12], [-0.82, 0.37, -0.18])
        ),
        cancellousGeo: null,
        colorHex: '#f0c45a',
        defaultColorHex: '#f0c45a',
        displacedPos: [-0.06, 0.02, -0.055],
        explodePos: [-0.42, 0.56, -0.06],
        pinSublabel: 'PPS fat displaced POSTEROLATERAL',
        isPathologyAccent: true,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      }
    );
  } else if (isSarcoma) {
    const { cup, necrosisCore, cap } = buildMasticatorSarcoma();
    specs.push(
      {
        id: 'masticator-sarcoma-cup',
        label: 'Masticator Space Aggressive Sarcoma',
        corticalGeo: cup,
        cancellousGeo: null,
        colorHex: '#d9415e',
        defaultColorHex: '#d9415e',
        displacedScale: [1.03, 1.03, 1.03],
        explodePos: [-0.46, 0.20, 0.22],
        pinSublabel: 'Destructive ramus & pterygoid mass',
        isPathologyAccent: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'masticator-necrosis-core',
        label: 'Central Tumor Necrosis',
        corticalGeo: necrosisCore,
        cancellousGeo: null,
        colorHex: '#462232',
        defaultColorHex: '#462232',
        displacedScale: [1.03, 1.03, 1.03],
        explodePos: [-0.46, 0.24, 0.22],
        anatomicalGroup: 'secondary',
      },
      {
        id: 'masticator-sarcoma-cap',
        label: 'Masticator Sarcoma Cutaway Dome',
        corticalGeo: cap,
        cancellousGeo: null,
        colorHex: '#eb647a',
        defaultColorHex: '#eb647a',
        displacedPos: [-0.10, 0.28, 0.08],
        displacedRot: [0.10, -0.06, 0.12],
        explodePos: [-0.52, 0.52, 0.28],
        opacity: 0.22,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      },
      {
        id: 'pps-vector-arrow',
        label: 'PPS Displacement Vector (Posteromedial)',
        corticalGeo: cachedGeo('arrow:masticator-posteromedial', () =>
          buildDisplacementArrow([-0.70, 0.37, 0.16], [-0.40, 0.37, -0.18])
        ),
        cancellousGeo: null,
        colorHex: '#f0c45a',
        defaultColorHex: '#f0c45a',
        displacedPos: [0.055, 0.02, -0.06],
        explodePos: [-0.26, 0.56, -0.06],
        pinSublabel: 'PPS fat displaced POSTEROMEDIAL',
        isPathologyAccent: true,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      }
    );
  }

  return specs;
}
