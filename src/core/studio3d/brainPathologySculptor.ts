import * as THREE from 'three';

export interface BrainLandmarks {
  center: THREE.Vector3;
  size: THREE.Vector3;
  thalamusCenter: THREE.Vector3;
  ventCenter: THREE.Vector3;
  midbrainCenter: THREE.Vector3;
  ponsCenter: THREE.Vector3;
  cerebellumCenter: THREE.Vector3;
  frontalRight: THREE.Vector3;
  frontalLeft: THREE.Vector3;
  occipitalRight: THREE.Vector3;
  occipitalLeft: THREE.Vector3;
  parietalRight: THREE.Vector3;
  cingulateCenter: THREE.Vector3;
  hypothalamusCenter: THREE.Vector3;
}

export interface BrainLesionSpec {
  id: string;
  label: string;
  pinSublabel?: string;
  geometry: THREE.BufferGeometry;
  colorHex: string;
  opacity?: number;
  isAccent?: boolean;
  displacedScale?: [number, number, number];
}

function makeEllipsoid(
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number,
  seg = 24
): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75));
  g.scale(rx, ry, rz);
  g.translate(cx, cy, cz);
  g.computeVertexNormals();
  return g;
}

function makeTube(
  pts: THREE.Vector3[],
  radius: number,
  tubularSegs = 24,
  radialSegs = 12
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
  g.computeVertexNormals();
  return g;
}

function mergeGeos(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const posAll: number[] = [];
  const normAll: number[] = [];
  const uvAll: number[] = [];
  for (const raw of geos) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const u = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      posAll.push(p.getX(i), p.getY(i), p.getZ(i));
      normAll.push(n.getX(i), n.getY(i), n.getZ(i));
      if (u) uvAll.push(u.getX(i), u.getY(i));
      else uvAll.push(0, 0);
    }
    raw.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(posAll, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normAll, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvAll, 2));
  return out;
}

/**
 * Generates anatomically anchored 3D interior focal pathology meshes positioned
 * strictly inside the real landmark bounding boxes of `brain-anatomical.glb`!
 */
export function buildBrainInteriorLesions(
  studio: string,
  typeId: string,
  lm: BrainLandmarks
): BrainLesionSpec[] {
  const out: BrainLesionSpec[] = [];
  const tc = lm.thalamusCenter;
  const vc = lm.ventCenter;

  if (studio === 'neuro-hiv-cns') {
    if (typeId === 'Toxoplasmosis') {
      // Multiple bilateral basal ganglia & corticomedullary ring-enhancing lesions + eccentric mural target nodules!
      const ringSites: Array<[number, number, number, number]> = [
        [tc.x + 0.28, tc.y + 0.04, tc.z + 0.14, 0.155], // Right lentiform / basal ganglia (dominant)
        [tc.x - 0.27, tc.y + 0.06, tc.z + 0.08, 0.125], // Left basal ganglia
        [tc.x + 0.56, tc.y + 0.24, tc.z - 0.18, 0.115], // Right corticomedullary junction
        [tc.x - 0.48, tc.y + 0.30, tc.z + 0.36, 0.105], // Left frontal grey-white junction
      ];
      const rings = ringSites.map(([x, y, z, r]) => makeEllipsoid(x, y, z, r, r * 0.94, r * 1.04));
      out.push({
        id: 'toxo-rings',
        label: 'Basal Ganglia Ring-Enhancing Lesions',
        pinSublabel: 'Low rCBV · Multiple',
        geometry: mergeGeos(rings),
        colorHex: '#d94858',
        isAccent: true,
        displacedScale: [1.08, 1.08, 1.08],
      });

      // Bright golden eccentric mural target nodules perched cleanly on the rim of each ring!
      const nodules = ringSites.map(([x, y, z, r]) =>
        makeEllipsoid(x + r * 0.45, y + r * 0.68, z + r * 0.25, r * 0.44, r * 0.44, r * 0.44, 16)
      );
      out.push({
        id: 'toxo-target',
        label: 'Eccentric Target Mural Nodules',
        pinSublabel: '95% Specific Sign',
        geometry: mergeGeos(nodules),
        colorHex: '#f0c869',
        isAccent: true,
      });

      // Translucent vasogenic edema halos around the dominant lesions
      const halos = ringSites.slice(0, 3).map(([x, y, z, r]) =>
        makeEllipsoid(x, y, z, r * 1.82, r * 1.55, r * 1.85, 20)
      );
      out.push({
        id: 'toxo-edema',
        label: 'Surrounding Vasogenic Edema',
        geometry: mergeGeos(halos),
        colorHex: '#6fb3d6',
        opacity: 0.26,
      });
    } else if (typeId === 'PCNSL') {
      // Solitary corpus callosum / periventricular "butterfly" mass crossing midline!
      const butterfly = mergeGeos([
        makeEllipsoid(vc.x, vc.y + 0.18, vc.z + 0.24, 0.28, 0.19, 0.20), // Corpus callosum genu bridge
        makeEllipsoid(vc.x + 0.26, vc.y + 0.20, vc.z + 0.28, 0.22, 0.21, 0.25), // Right periventricular wing
        makeEllipsoid(vc.x - 0.22, vc.y + 0.18, vc.z + 0.25, 0.19, 0.19, 0.22), // Left periventricular wing
      ]);
      out.push({
        id: 'pcnsl-butterfly',
        label: 'Corpus Callosum Butterfly Mass (PCNSL)',
        pinSublabel: 'Dark ADC · High rCBV · Hold Steroids',
        geometry: butterfly,
        colorHex: '#d94858',
        isAccent: true,
        displacedScale: [1.06, 1.06, 1.06],
      });

      const ependyma = makeEllipsoid(vc.x + 0.14, vc.y + 0.16, vc.z + 0.10, 0.36, 0.25, 0.32, 20);
      out.push({
        id: 'pcnsl-edema',
        label: 'Periventricular Subependymal Spread',
        geometry: ependyma,
        colorHex: '#e4b363',
        opacity: 0.24,
      });
    } else if (typeId === 'PML') {
      // Asymmetric scalloped subcortical U-fiber demyelinating plaques hugging right parieto-occipital cortex
      const pml = mergeGeos([
        makeEllipsoid(lm.occipitalRight.x * 0.74, lm.occipitalRight.y + 0.08, lm.occipitalRight.z * 0.72, 0.26, 0.22, 0.32),
        makeEllipsoid(lm.parietalRight.x * 0.76, lm.parietalRight.y - 0.04, lm.parietalRight.z * 0.76, 0.24, 0.25, 0.28),
        makeEllipsoid(lm.occipitalRight.x * 0.84, lm.occipitalRight.y + 0.20, lm.occipitalRight.z * 0.62, 0.16, 0.16, 0.20),
      ]);
      out.push({
        id: 'pml-ufibers',
        label: 'Asymmetric Scalloped U-Fiber Plaque (PML)',
        pinSublabel: 'T1-Dark · Zero Mass Effect',
        geometry: pml,
        colorHex: '#e68646',
        isAccent: true,
      });
    } else if (typeId === 'HIV-Enceph') {
      // Symmetric hazy periventricular white matter strictly SPARING outer subcortical U-fibers
      const hive = mergeGeos([
        makeEllipsoid(vc.x + 0.25, vc.y + 0.12, vc.z - 0.04, 0.20, 0.24, 0.56),
        makeEllipsoid(vc.x - 0.25, vc.y + 0.12, vc.z - 0.04, 0.20, 0.24, 0.56),
      ]);
      out.push({
        id: 'hive-perivent',
        label: 'Symmetric Periventricular WM (U-Fibers Spared)',
        pinSublabel: 'T1-Isointense · Diffuse Atrophy',
        geometry: hive,
        colorHex: '#5ca9db',
        opacity: 0.62,
        isAccent: true,
      });
    } else if (typeId === 'Cryptococcus') {
      // Clustered translucent "soap-bubble" gelatinous Virchow-Robin pseudocysts in bilateral basal ganglia!
      const cysts: THREE.BufferGeometry[] = [];
      const offsets: Array<[number, number, number, number]> = [
        [0.24, 0.02, 0.12, 0.075], [0.33, 0.08, 0.06, 0.068], [0.28, -0.04, 0.20, 0.062],
        [0.19, 0.09, 0.18, 0.058], [0.36, -0.02, 0.15, 0.055],
        [-0.24, 0.03, 0.10, 0.072], [-0.32, 0.07, 0.04, 0.065], [-0.27, -0.04, 0.18, 0.060],
        [-0.20, 0.10, 0.16, 0.055], [-0.35, -0.01, 0.13, 0.052],
      ];
      for (const [ox, oy, oz, r] of offsets) {
        cysts.push(makeEllipsoid(tc.x + ox, tc.y + oy, tc.z + oz, r, r, r, 16));
      }
      out.push({
        id: 'crypto-bubbles',
        label: 'Basal Ganglia "Soap-Bubble" Pseudocysts',
        pinSublabel: 'Virchow-Robin · Minimal Enhancement',
        geometry: mergeGeos(cysts),
        colorHex: '#56c2e6',
        isAccent: true,
      });
    } else if (typeId === 'CNS-TB') {
      // Thick golden-crimson basal cistern leptomeningeal exudate coating suprasellar + interpeduncular cisterns
      const hc = lm.hypothalamusCenter;
      const mc = lm.midbrainCenter;
      const exudate = mergeGeos([
        makeEllipsoid(hc.x, hc.y - 0.06, hc.z + 0.06, 0.26, 0.13, 0.24),
        makeEllipsoid(mc.x, mc.y - 0.02, mc.z + 0.12, 0.24, 0.14, 0.22),
        makeEllipsoid(hc.x + 0.22, hc.y - 0.02, hc.z + 0.14, 0.14, 0.10, 0.18),
        makeEllipsoid(hc.x - 0.22, hc.y - 0.02, hc.z + 0.14, 0.14, 0.10, 0.18),
      ]);
      out.push({
        id: 'tb-cisterns',
        label: 'Basal Cistern Exudative Meningitis',
        pinSublabel: 'Suprasellar & Interpeduncular',
        geometry: exudate,
        colorHex: '#e6b85c',
        isAccent: true,
      });

      // Acute lenticulostriate perforator DWI infarct in right basal ganglia
      const infarct = makeEllipsoid(tc.x + 0.24, tc.y + 0.05, tc.z + 0.14, 0.10, 0.09, 0.11, 18);
      out.push({
        id: 'tb-infarct',
        label: 'Lenticulostriate Endarteritis Infarct (DWI)',
        pinSublabel: 'Acute Perforator Stroke',
        geometry: infarct,
        colorHex: '#e04858',
        isAccent: true,
      });
    }
  } else if (studio === 'neuro-leukodystrophy') {
    if (typeId === 'X-ALD') {
      // Symmetric parieto-occipital + corpus callosum splenium 3-zone demyelination + bright leading edge!
      const splenium = mergeGeos([
        makeEllipsoid(vc.x, vc.y + 0.08, vc.z - 0.34, 0.26, 0.14, 0.16), // Corpus callosum splenium
        makeEllipsoid(vc.x + 0.32, vc.y + 0.08, vc.z - 0.50, 0.24, 0.24, 0.30), // Right parieto-occipital WM
        makeEllipsoid(vc.x - 0.32, vc.y + 0.08, vc.z - 0.50, 0.24, 0.24, 0.30), // Left parieto-occipital WM
      ]);
      out.push({
        id: 'ald-splenium',
        label: 'Splenium & Parieto-Occipital Demyelination',
        pinSublabel: 'Symmetric · U-Fibers Spared',
        geometry: splenium,
        colorHex: '#d95462',
        isAccent: true,
      });

      // Crisp garland leading-edge contrast enhancement rim along the anterior border
      const leadingEdge = makeTube(
        [
          new THREE.Vector3(vc.x - 0.44, vc.y + 0.08, vc.z - 0.28),
          new THREE.Vector3(vc.x - 0.22, vc.y + 0.14, vc.z - 0.22),
          new THREE.Vector3(vc.x, vc.y + 0.14, vc.z - 0.20),
          new THREE.Vector3(vc.x + 0.22, vc.y + 0.14, vc.z - 0.22),
          new THREE.Vector3(vc.x + 0.44, vc.y + 0.08, vc.z - 0.28),
        ],
        0.048
      );
      out.push({
        id: 'ald-edge',
        label: 'Active Leading-Edge Contrast Enhancement',
        pinSublabel: 'Loes < 9 → Urgent HSCT',
        geometry: leadingEdge,
        colorHex: '#f5cb6c',
        isAccent: true,
      });
    } else if (typeId === 'MLD') {
      // Butterfly symmetric periventricular demyelination sparing U-fibers + radial tigroid myelin stripes!
      const butterfly = mergeGeos([
        makeEllipsoid(vc.x + 0.26, vc.y + 0.14, vc.z - 0.02, 0.22, 0.26, 0.62),
        makeEllipsoid(vc.x - 0.26, vc.y + 0.14, vc.z - 0.02, 0.22, 0.26, 0.62),
        makeEllipsoid(vc.x, vc.y + 0.18, vc.z - 0.04, 0.24, 0.12, 0.36),
      ]);
      out.push({
        id: 'mld-butterfly',
        label: 'Periventricular Butterfly Demyelination',
        pinSublabel: 'Spares U-Fibers · Zero Enhancement',
        geometry: butterfly,
        colorHex: '#e2bd6c',
        opacity: 0.78,
        isAccent: true,
      });

      // Preserved dark radial perivascular "tigroid" myelin bands running inside the butterfly
      const stripes: THREE.BufferGeometry[] = [];
      for (const side of [-1, 1]) {
        for (let k = -2; k <= 2; k++) {
          stripes.push(
            makeTube(
              [
                new THREE.Vector3(vc.x + side * 0.14, vc.y + 0.16, vc.z + k * 0.18),
                new THREE.Vector3(vc.x + side * 0.42, vc.y + 0.20, vc.z + k * 0.22),
              ],
              0.022,
              10,
              8
            )
          );
        }
      }
      out.push({
        id: 'mld-tigroid',
        label: 'Radial "Tigroid" Preserved Myelin Stripes',
        geometry: mergeGeos(stripes),
        colorHex: '#4f3b26',
        isAccent: true,
      });
    } else if (typeId === 'Canavan') {
      // Diffuse subcortical U-fibers + bright bilateral globus pallidus & thalami
      const pallidi = mergeGeos([
        makeEllipsoid(tc.x + 0.22, tc.y + 0.02, tc.z + 0.10, 0.13, 0.11, 0.14),
        makeEllipsoid(tc.x - 0.22, tc.y + 0.02, tc.z + 0.10, 0.13, 0.11, 0.14),
        makeEllipsoid(tc.x + 0.48, tc.y + 0.22, tc.z + 0.22, 0.24, 0.26, 0.44),
        makeEllipsoid(tc.x - 0.48, tc.y + 0.22, tc.z + 0.22, 0.24, 0.26, 0.44),
      ]);
      out.push({
        id: 'canavan-gp',
        label: 'Diffuse Subcortical U-Fibers & Globus Pallidus',
        pinSublabel: 'Macrocephaly · Towering 2.02 ppm NAA',
        geometry: pallidi,
        colorHex: '#4bbbe8',
        isAccent: true,
      });
    } else if (typeId === 'Alexander') {
      // Symmetric FRONTAL predominance + crisp bright periventricular rim!
      const frontalWm = mergeGeos([
        makeEllipsoid(vc.x + 0.28, vc.y + 0.14, vc.z + 0.48, 0.24, 0.25, 0.30),
        makeEllipsoid(vc.x - 0.28, vc.y + 0.14, vc.z + 0.48, 0.24, 0.25, 0.30),
      ]);
      out.push({
        id: 'alex-frontal',
        label: 'Symmetric Frontal White Matter (GFAP)',
        pinSublabel: 'Frontal Predominance + Macrocephaly',
        geometry: frontalWm,
        colorHex: '#d95462',
        isAccent: true,
      });

      const rim = makeTube(
        [
          new THREE.Vector3(vc.x - 0.22, vc.y + 0.10, vc.z + 0.38),
          new THREE.Vector3(vc.x - 0.12, vc.y + 0.16, vc.z + 0.26),
          new THREE.Vector3(vc.x + 0.12, vc.y + 0.16, vc.z + 0.26),
          new THREE.Vector3(vc.x + 0.22, vc.y + 0.10, vc.z + 0.38),
        ],
        0.042
      );
      out.push({
        id: 'alex-rim',
        label: 'Enhancing Periventricular Rim',
        pinSublabel: 'T1-Bright / T2-Dark Rim',
        geometry: rim,
        colorHex: '#f5cb6c',
        isAccent: true,
      });
    } else if (typeId === 'ADLD') {
      // Symmetric bilateral Middle Cerebellar Peduncles (MCPs) + descending Corticospinal Tracts (CST)!
      const pc = lm.ponsCenter;
      const cc = lm.cerebellumCenter;
      const mc = lm.midbrainCenter;
      const tracts = mergeGeos([
        makeTube(
          [
            new THREE.Vector3(vc.x + 0.34, vc.y + 0.42, vc.z + 0.02),
            new THREE.Vector3(tc.x + 0.18, tc.y, tc.z + 0.04),
            new THREE.Vector3(mc.x + 0.09, mc.y, mc.z + 0.04),
            new THREE.Vector3(pc.x + 0.08, pc.y - 0.18, pc.z + 0.04),
          ],
          0.055
        ),
        makeTube(
          [
            new THREE.Vector3(vc.x - 0.34, vc.y + 0.42, vc.z + 0.02),
            new THREE.Vector3(tc.x - 0.18, tc.y, tc.z + 0.04),
            new THREE.Vector3(mc.x - 0.09, mc.y, mc.z + 0.04),
            new THREE.Vector3(pc.x - 0.08, pc.y - 0.18, pc.z + 0.04),
          ],
          0.055
        ),
        // Bilateral MCP bands bridging pons to cerebellar hemispheres
        makeTube(
          [
            new THREE.Vector3(pc.x + 0.08, pc.y, pc.z - 0.02),
            new THREE.Vector3(cc.x + 0.24, cc.y + 0.04, cc.z + 0.02),
          ],
          0.072
        ),
        makeTube(
          [
            new THREE.Vector3(pc.x - 0.08, pc.y, pc.z - 0.02),
            new THREE.Vector3(cc.x - 0.24, cc.y + 0.04, cc.z + 0.02),
          ],
          0.072
        ),
      ]);
      out.push({
        id: 'adld-cst-mcp',
        label: 'Symmetric CST & Middle Cerebellar Peduncles',
        pinSublabel: 'LMNB1 · Adult-Onset',
        geometry: tracts,
        colorHex: '#e6984d',
        isAccent: true,
      });
    }
  } else if (studio === 'neuro-dementia') {
    if (typeId === 'MSA') {
      // Classic glowing cruciform "Hot Cross Bun" inside the Pons + bilateral MCP bands!
      const pc = lm.ponsCenter;
      const cross = mergeGeos([
        makeEllipsoid(pc.x, pc.y, pc.z + 0.02, 0.20, 0.042, 0.055),
        makeEllipsoid(pc.x, pc.y, pc.z + 0.02, 0.042, 0.042, 0.19),
      ]);
      out.push({
        id: 'msa-hotcrossbun',
        label: 'Pontine "Hot Cross Bun" Cruciform Sign',
        pinSublabel: 'Transverse Pontocerebellar Degeneration',
        geometry: cross,
        colorHex: '#f5cb6c',
        isAccent: true,
      });
    } else if (typeId === 'CJD') {
      // Asymmetric bright DWI caudate + putamen striatal restriction paired with cortical ribboning!
      const striatum = mergeGeos([
        makeEllipsoid(tc.x + 0.18, tc.y + 0.10, tc.z + 0.26, 0.095, 0.11, 0.14), // Right caudate head
        makeEllipsoid(tc.x + 0.30, tc.y + 0.04, tc.z + 0.16, 0.10, 0.11, 0.16), // Right putamen
        makeEllipsoid(tc.x - 0.18, tc.y + 0.10, tc.z + 0.26, 0.085, 0.10, 0.13), // Left caudate head
      ]);
      out.push({
        id: 'cjd-striatum',
        label: 'Striatal DWI Restriction (Caudate + Putamen)',
        pinSublabel: 'DWI >> FLAIR · Dark ADC',
        geometry: striatum,
        colorHex: '#f5a756',
        isAccent: true,
      });
    }
  }

  return out;
}
