import * as THREE from 'three';

export interface SlicedMeshResult {
  positiveCortical: THREE.BufferGeometry;
  positiveCap: THREE.BufferGeometry;
  negativeCortical: THREE.BufferGeometry;
  negativeCap: THREE.BufferGeometry;
}

/**
 * Computes orthonormal 2D basis (uAxis, vAxis) on a plane with unit normal `n`.
 */
function buildPlaneBasis(n: THREE.Vector3): { u: THREE.Vector3; v: THREE.Vector3 } {
  const ref = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(ref, n).normalize();
  const v = new THREE.Vector3().crossVectors(n, u).normalize();
  return { u, v };
}

/**
 * Chains unordered 3D intersection segments into clean closed 2D polygon loops
 * and triangulates them via Earcut (`THREE.ShapeUtils.triangulateShape`) with
 * proper planar UVs so trabecular cancellous textures render cleanly with ZERO
 * radial spokes or starburst shading artifacts.
 */
function buildEarClippedCap(
  cutEdges: Array<[THREE.Vector3, THREE.Vector3]>,
  planeNormal: THREE.Vector3,
  planeOrigin: THREE.Vector3,
  flipNormal: boolean
): THREE.BufferGeometry {
  if (cutEdges.length < 3) return new THREE.BufferGeometry();

  const { u, v } = buildPlaneBasis(planeNormal);
  const to2D = (p: THREE.Vector3) => {
    const d = p.clone().sub(planeOrigin);
    return new THREE.Vector2(d.dot(u), d.dot(v));
  };

  // Spatial quantization key to weld matching intersection endpoints
  const keyOf = (p: THREE.Vector3) =>
    `${Math.round(p.x * 2000)},${Math.round(p.y * 2000)},${Math.round(p.z * 2000)}`;

  // Build adjacency list
  const adj = new Map<string, Array<{ nextKey: string; pt: THREE.Vector3 }>>();
  const ptMap = new Map<string, THREE.Vector3>();
  for (const [a, b] of cutEdges) {
    const ka = keyOf(a);
    const kb = keyOf(b);
    if (ka === kb) continue;
    ptMap.set(ka, a);
    ptMap.set(kb, b);
    if (!adj.has(ka)) adj.set(ka, []);
    if (!adj.has(kb)) adj.set(kb, []);
    adj.get(ka)!.push({ nextKey: kb, pt: b });
    adj.get(kb)!.push({ nextKey: ka, pt: a });
  }

  // Trace closed loops
  const visited = new Set<string>();
  const loops: THREE.Vector3[][] = [];

  for (const startKey of adj.keys()) {
    if (visited.has(startKey)) continue;
    const loop: THREE.Vector3[] = [];
    let curr = startKey;
    let prev = '';
    for (let guard = 0; guard < 5000; guard++) {
      visited.add(curr);
      const p = ptMap.get(curr);
      if (p) loop.push(p);
      const neighbors = adj.get(curr) ?? [];
      const nextObj = neighbors.find((nb) => nb.nextKey !== prev && !visited.has(nb.nextKey));
      if (!nextObj) break;
      prev = curr;
      curr = nextObj.nextKey;
    }
    if (loop.length >= 3) loops.push(loop);
  }

  // Fallback: if mesh wasn't watertight enough for closed loop chaining, use convex/angular sort
  if (loops.length === 0) {
    const uniquePts = Array.from(ptMap.values());
    if (uniquePts.length < 3) return new THREE.BufferGeometry();
    const centroid2D = new THREE.Vector2();
    const pts2 = uniquePts.map((p) => {
      const q = to2D(p);
      centroid2D.add(q);
      return { p, q };
    });
    centroid2D.divideScalar(pts2.length);
    pts2.sort(
      (a, b) =>
        Math.atan2(a.q.y - centroid2D.y, a.q.x - centroid2D.x) -
        Math.atan2(b.q.y - centroid2D.y, b.q.x - centroid2D.x)
    );
    loops.push(pts2.map((it) => it.p));
  }

  const capVerts: number[] = [];
  const capNorms: number[] = [];
  const capUvs: number[] = [];
  const capN = flipNormal ? planeNormal.clone().negate() : planeNormal.clone();

  for (const loop of loops) {
    const contour2D = loop.map(to2D);
    // Earcut triangulation — zero radial spokes!
    const faces = THREE.ShapeUtils.triangulateShape(contour2D, []);
    // Compute 2D bounds for normalized planar UVs
    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (const q of contour2D) {
      if (q.x < minU) minU = q.x;
      if (q.x > maxU) maxU = q.x;
      if (q.y < minV) minV = q.y;
      if (q.y > maxV) maxV = q.y;
    }
    const span = Math.max(maxU - minU, maxV - minV, 0.001);

    for (const [i0, i1, i2] of faces) {
      const p0 = loop[i0];
      const p1 = loop[flipNormal ? i2 : i1];
      const p2 = loop[flipNormal ? i1 : i2];
      const q0 = contour2D[i0];
      const q1 = contour2D[flipNormal ? i2 : i1];
      const q2 = contour2D[flipNormal ? i1 : i2];

      capVerts.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      capNorms.push(
        capN.x, capN.y, capN.z,
        capN.x, capN.y, capN.z,
        capN.x, capN.y, capN.z
      );
      capUvs.push(
        (q0.x - minU) / span, (q0.y - minV) / span,
        (q1.x - minU) / span, (q1.y - minV) / span,
        (q2.x - minU) / span, (q2.y - minV) / span
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(capVerts, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(capNorms, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(capUvs, 2));
  return geo;
}

/**
 * Slices a BufferGeometry cleanly along an arbitrary 3D plane (n · p + d = 0),
 * producing exact split cortical meshes PLUS clean ear-clipped UV-mapped trabecular caps.
 */
export function sliceGeometryByPlane(
  source: THREE.BufferGeometry,
  planeNormal: THREE.Vector3,
  planePoint: THREE.Vector3
): SlicedMeshResult {
  const n = planeNormal.clone().normalize();
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, planePoint);

  const nonIndexed = source.index ? source.toNonIndexed() : source;
  const posAttr = nonIndexed.getAttribute('position');
  const normAttr = nonIndexed.getAttribute('normal');

  const posVerts: number[] = [];
  const posNorms: number[] = [];
  const negVerts: number[] = [];
  const negNorms: number[] = [];
  const cutEdges: Array<[THREE.Vector3, THREE.Vector3]> = [];

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const nA = new THREE.Vector3();
  const nB = new THREE.Vector3();
  const nC = new THREE.Vector3();

  const pushTri = (
    verts: number[],
    norms: number[],
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    na: THREE.Vector3,
    nb: THREE.Vector3,
    nc: THREE.Vector3
  ) => {
    verts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    norms.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nc.x, nc.y, nc.z);
  };

  const lerpVert = (
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    d1: number,
    d2: number
  ): { p: THREE.Vector3; t: number } => {
    const t = d1 / (d1 - d2);
    return { p: p1.clone().lerp(p2, t), t };
  };

  const triCount = Math.floor(posAttr.count / 3);
  for (let i = 0; i < triCount; i++) {
    const idx = i * 3;
    vA.fromBufferAttribute(posAttr, idx);
    vB.fromBufferAttribute(posAttr, idx + 1);
    vC.fromBufferAttribute(posAttr, idx + 2);

    if (normAttr) {
      nA.fromBufferAttribute(normAttr, idx);
      nB.fromBufferAttribute(normAttr, idx + 1);
      nC.fromBufferAttribute(normAttr, idx + 2);
    } else {
      const fn = new THREE.Vector3()
        .subVectors(vB, vA)
        .cross(new THREE.Vector3().subVectors(vC, vA))
        .normalize();
      nA.copy(fn);
      nB.copy(fn);
      nC.copy(fn);
    }

    const dA = plane.distanceToPoint(vA);
    const dB = plane.distanceToPoint(vB);
    const dC = plane.distanceToPoint(vC);

    const pts = [
      { v: vA.clone(), n: nA.clone(), d: dA },
      { v: vB.clone(), n: nB.clone(), d: dB },
      { v: vC.clone(), n: nC.clone(), d: dC },
    ];
    const above = pts.filter((p) => p.d >= 0);
    const below = pts.filter((p) => p.d < 0);

    if (above.length === 3) {
      pushTri(posVerts, posNorms, vA, vB, vC, nA, nB, nC);
    } else if (below.length === 3) {
      pushTri(negVerts, negNorms, vA, vB, vC, nA, nB, nC);
    } else if (above.length === 1 && below.length === 2) {
      const a0 = above[0];
      const b0 = below[0];
      const b1 = below[1];
      const i0 = lerpVert(a0.v, b0.v, a0.d, b0.d);
      const i1 = lerpVert(a0.v, b1.v, a0.d, b1.d);
      const ni0 = a0.n.clone().lerp(b0.n, i0.t).normalize();
      const ni1 = a0.n.clone().lerp(b1.n, i1.t).normalize();

      pushTri(posVerts, posNorms, a0.v, i0.p, i1.p, a0.n, ni0, ni1);
      pushTri(negVerts, negNorms, i0.p, b0.v, b1.v, ni0, b0.n, b1.n);
      pushTri(negVerts, negNorms, i0.p, b1.v, i1.p, ni0, b1.n, ni1);
      cutEdges.push([i0.p, i1.p]);
    } else if (above.length === 2 && below.length === 1) {
      const b0 = below[0];
      const a0 = above[0];
      const a1 = above[1];
      const i0 = lerpVert(b0.v, a0.v, b0.d, a0.d);
      const i1 = lerpVert(b0.v, a1.v, b0.d, a1.d);
      const ni0 = b0.n.clone().lerp(a0.n, i0.t).normalize();
      const ni1 = b0.n.clone().lerp(a1.n, i1.t).normalize();

      pushTri(negVerts, negNorms, b0.v, i0.p, i1.p, b0.n, ni0, ni1);
      pushTri(posVerts, posNorms, i0.p, a0.v, a1.v, ni0, a0.n, a1.n);
      pushTri(posVerts, posNorms, i0.p, a1.v, i1.p, ni0, a1.n, ni1);
      cutEdges.push([i0.p, i1.p]);
    }
  }

  const buildGeo = (verts: number[], norms: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    if (norms.length === verts.length) {
      g.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
    } else {
      g.computeVertexNormals();
    }
    return g;
  };

  return {
    positiveCortical: buildGeo(posVerts, posNorms),
    positiveCap: buildEarClippedCap(cutEdges, n, planePoint, true),
    negativeCortical: buildGeo(negVerts, negNorms),
    negativeCap: buildEarClippedCap(cutEdges, n, planePoint, false),
  };
}
