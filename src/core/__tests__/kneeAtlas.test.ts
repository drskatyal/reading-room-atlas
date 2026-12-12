import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { applyBoneOsteologyShading } from '../anatomyMaterials';
import { computeKneeKinematics, rasToThree, threeToRas } from '../coordinates';
import { buildRoute, parseRoute } from '../routing';
import {
  ALL_STRUCTURE_IDS,
  ANATOMY_SYSTEM_GROUPS,
  LAYER_GROUPS,
  modeToPath,
  MRI_REPORTING_SECTIONS,
  PATIENT_DEMO_PRESETS,
  pathToMode,
} from '../../data/anatomyAndReportingData';
import { ALL_JOINT_ATLASES, ANKLE_ATLAS } from '../../data/joints';
import { ORDERED_MASTERCLASS_DECKS } from '../../data/masterclassDecks';
import { STUDIO_3D_CATALOG } from '../../data/studio3dCatalog';
import { getRadiologistDepth } from '../../data/studio3dClinicalDepth';
import { getQuizQuestionsForStudio, STUDIO3D_QUIZ_BANK } from '../../data/studio3dQuizData';
import { ORGAN_SYSTEMS, SUBSPECIALTY_MODULES } from '../../data/subspecialtyCurriculum';
import { buildAortaPartSpecs } from '../studio3d/aortaAnatomySculptor';
import {
  carveHillSachsDefect,
  carveOrganicPlateauCrater,
  sliceOrganicFractureSurface,
} from '../studio3d/csgFractureEngine';
import { sliceGeometryByPlane } from '../studio3d/fractureSlicer';
import { buildHipFaiPartSpecs } from '../studio3d/hipAnatomySculptor';
import { buildLiverPartSpecs } from '../studio3d/liverAnatomySculptor';
import { buildMeniscusPartSpecs } from '../studio3d/meniscusAnatomySculptor';
import { buildNeckPartSpecs } from '../studio3d/neckAnatomySculptor';
import { buildPelvisPartSpecs } from '../studio3d/pelvisAnatomySculptor';
import { buildRenalPartSpecs } from '../studio3d/renalAnatomySculptor';
import { buildSpinePartSpecs } from '../studio3d/spineAnatomySculptor';
import { buildStrokePartSpecs } from '../studio3d/strokeAnatomySculptor';
import { buildWristPartSpecs } from '../studio3d/wristAnatomySculptor';
import {
  buildKneeFellowshipReport,
  KNEE_MODULES,
  RESIDENT_QUIZ_QUESTIONS,
  STRUCTURES_INFO,
} from '../../data/kneeClinicalAtlas';
import { PATHOLOGY_REPORTING_DETAILS } from '../../data/pathologyReportingData';
import {
  FIVE_PASS_SCROLL_ORDER,
  RA_GUIDE_CHAPTERS,
  SIX_BLIND_SPOTS,
} from '../../data/radiologyAssistantGuideData';

const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');
const SRC_ROOT = path.resolve(process.cwd(), 'src');

function collectAllStrings(value: unknown, acc: string[] = []): string[] {
  if (typeof value === 'string') {
    acc.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectAllStrings(item, acc);
  } else if (value && typeof value === 'object') {
    for (const v of Object.values(value)) collectAllStrings(v, acc);
  }
  return acc;
}

describe('ReadingRoom Multi-Joint 3T Atlas & Platform Suite', () => {
  it('round-trips RAS <-> Three.js coordinates accurately', () => {
    const center: [number, number, number] = [112.5, 21.0, -12.0];
    const sampleRas: [number, number, number] = [89.8, 24.5, -19.2];
    const three = rasToThree(sampleRas, center, 0.04);
    const back = threeToRas(three, center, 0.04);
    expect(back[0]).toBeCloseTo(sampleRas[0], 6);
    expect(back[1]).toBeCloseTo(sampleRas[1], 6);
    expect(back[2]).toBeCloseTo(sampleRas[2], 6);
  });

  it('models Right-knee screw-home, ACL/PCL drawer, outward medial extrusion, and lateral patellar subluxation', () => {
    const ext = computeKneeKinematics(0, 'approach-sequences', 0.04, 'Right');
    const flex = computeKneeKinematics(45, 'approach-sequences', 0.04, 'Right');
    expect(ext.screwHomeDeg).toBe(0);
    expect(flex.screwHomeDeg).toBeGreaterThan(10);
    expect(Math.abs(flex.anteriorDrawerMm)).toBeLessThan(1.5);

    const aclLachman = computeKneeKinematics(25, 'acl-rupture', 0.04, 'Right');
    expect(aclLachman.anteriorDrawerMm).toBeGreaterThan(6.0);

    const pclSag = computeKneeKinematics(80, 'pcl-dashboard', 0.04, 'Right');
    expect(pclSag.anteriorDrawerMm).toBeLessThan(-6.0);

    const rootTearRight = computeKneeKinematics(10, 'posterior-root', 0.04, 'Right');
    expect(rootTearRight.meniscalExtrusionMm).toBeGreaterThan(3.0);
    expect(rootTearRight.medialMeniscusShiftX).toBeGreaterThan(0.12);

    const patDisloc = computeKneeKinematics(6, 'patellar-dislocation', 0.04, 'Right', 1.0);
    expect(patDisloc.patellaLateralShiftX).toBeLessThan(-0.4);
  });

  it('provides 19 upgraded Knee modules incl. Ramp/Wrisberg & SIFK with MRI annotations & reports', () => {
    const normalModules = KNEE_MODULES.filter((m) => m.category === 'normal');
    const approachModules = KNEE_MODULES.filter((m) => m.category === 'approach');
    const pathModules = KNEE_MODULES.filter((m) => m.category === 'pathology');
    expect(normalModules.length).toBe(4);
    expect(approachModules.length).toBe(5);
    expect(pathModules.length).toBe(10);

    for (const mod of KNEE_MODULES) {
      expect(mod.subSteps.length).toBeGreaterThanOrEqual(2);
      for (const step of mod.subSteps) {
        expect(step.focusStructure in STRUCTURES_INFO).toBe(true);
        expect(step.diagnosticRules.length).toBeGreaterThanOrEqual(2);
      }
      if (mod.category === 'pathology') {
        for (const step of mod.subSteps) {
          expect(step.mriAnnotations?.length ?? 0).toBeGreaterThanOrEqual(1);
        }
        const detail = PATHOLOGY_REPORTING_DETAILS[mod.id];
        expect(detail).toBeDefined();
        expect(detail.grades.length).toBeGreaterThanOrEqual(3);
        expect(detail.howToReport.length).toBeGreaterThanOrEqual(3);
      }
      const kin = computeKneeKinematics(mod.subSteps[0].flexionDeg, mod.id, 0.04, 'Right');
      const rep = buildKneeFellowshipReport(mod.id, mod.subSteps[0].flexionDeg, kin.anteriorDrawerMm);
      expect(rep.findings.length).toBeGreaterThanOrEqual(3);
      expect(rep.impression.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('validates all 8 Knee resident active-recall quiz questions & 16 structures', () => {
    expect(RESIDENT_QUIZ_QUESTIONS.length).toBe(8);
    expect(ALL_STRUCTURE_IDS.length).toBe(16);
    expect(LAYER_GROUPS.length).toBe(6);

    const layerCovered = new Set(LAYER_GROUPS.flatMap((g) => g.structures));
    const treeCovered = new Set<string>();
    for (const sid of ALL_STRUCTURE_IDS) {
      expect(layerCovered.has(sid)).toBe(true);
      expect(sid in STRUCTURES_INFO).toBe(true);
    }
    for (const group of ANATOMY_SYSTEM_GROUPS) {
      for (const entry of group.entries) {
        treeCovered.add(entry.structureId);
        expect(entry.defaultLandmark.structureId).toBe(entry.structureId);
        expect(entry.defaultLandmark.mriAnnotations?.length ?? 0).toBeGreaterThanOrEqual(1);
      }
    }
    for (const sid of ALL_STRUCTURE_IDS) expect(treeCovered.has(sid)).toBe(true);

    expect(MRI_REPORTING_SECTIONS.length).toBe(6);
    expect(PATIENT_DEMO_PRESETS.filter((p) => p.group === 'pathology').length).toBe(8);
    expect(FIVE_PASS_SCROLL_ORDER).toHaveLength(5);
    expect(RA_GUIDE_CHAPTERS).toHaveLength(6);
    expect(SIX_BLIND_SPOTS).toHaveLength(6);
  });

  it('validates Ankle Flagship depth and full structural/referential integrity across all 6 joints', () => {
    expect(ALL_JOINT_ATLASES).toHaveLength(6);

    // Ankle Flagship requirements
    expect(Object.keys(ANKLE_ATLAS.structuresInfo).length).toBeGreaterThanOrEqual(22);
    expect(ANKLE_ATLAS.modules.filter((m) => m.category === 'pathology').length).toBeGreaterThanOrEqual(10);
    expect(ANKLE_ATLAS.reportGuide.chapters.length).toBeGreaterThanOrEqual(8);
    expect(ANKLE_ATLAS.quizQuestions.length).toBeGreaterThanOrEqual(10);

    for (const joint of ALL_JOINT_ATLASES) {
      const structIds = Object.keys(joint.structuresInfo);
      expect(structIds.length).toBeGreaterThanOrEqual(15);

      const layerCovered = new Set(joint.layerGroups.flatMap((g) => g.structures));
      const treeCovered = new Set<string>();
      for (const sid of structIds) {
        expect(layerCovered.has(sid), `${joint.id} missing ${sid} from layerGroups`).toBe(true);
      }
      for (const group of joint.anatomySystemGroups) {
        for (const entry of group.entries) {
          treeCovered.add(entry.structureId);
          expect(entry.defaultLandmark.structureId).toBe(entry.structureId);
          expect(entry.defaultLandmark.mriAnnotations?.length ?? 0).toBeGreaterThanOrEqual(1);
        }
      }
      for (const sid of structIds) {
        expect(treeCovered.has(sid), `${joint.id} missing ${sid} from anatomySystemGroups`).toBe(true);
      }

      const validModuleIds = new Set(joint.modules.map((m) => m.id));
      const pathologyMods = joint.modules.filter((m) => m.category === 'pathology');
      expect(pathologyMods.length).toBeGreaterThanOrEqual(6);

      for (const mod of pathologyMods) {
        expect(mod.subSteps.length).toBeGreaterThanOrEqual(3);
        for (const step of mod.subSteps) {
          expect(step.focusStructure in joint.structuresInfo, `${joint.id}:${mod.id}:${step.id}`).toBe(true);
          expect(step.mriAnnotations?.length ?? 0).toBeGreaterThanOrEqual(1);
        }
        const rep = joint.pathologyReportingDetails[mod.id];
        expect(rep, `${joint.id} missing pathologyReportingDetails for ${mod.id}`).toBeDefined();
        expect(rep.grades.length).toBeGreaterThanOrEqual(2);
        expect(rep.howToReport.length).toBeGreaterThanOrEqual(3);
      }

      for (const spec of joint.pathology3DSpecs) {
        expect(validModuleIds.has(spec.moduleId), `${joint.id} unknown 3D spec module ${spec.moduleId}`).toBe(true);
      }

      for (const preset of joint.patientDemoPresets) {
        const mod = joint.modules.find((m) => m.id === preset.moduleId);
        expect(mod, `${joint.id} preset ${preset.id}`).toBeDefined();
        expect(preset.subStepIndex).toBeLessThan(mod!.subSteps.length);
      }

      for (const q of joint.quizQuestions) {
        expect(validModuleIds.has(q.moduleId), `${joint.id} quiz ${q.id}`).toBe(true);
        expect(q.options.some((o) => o.id === q.correctOptionId)).toBe(true);
        if (q.targetStructure) {
          expect(q.targetStructure in joint.structuresInfo).toBe(true);
        }
      }

      expect(joint.reportGuide.fivePassOrder).toHaveLength(5);
      expect(joint.reportGuide.blindSpots.length).toBeGreaterThanOrEqual(5);
      for (const ch of joint.reportGuide.chapters) {
        for (const plate of ch.plates) {
          if (plate.link?.moduleId) expect(validModuleIds.has(plate.link.moduleId)).toBe(true);
          if (plate.link?.structureId) expect(plate.link.structureId in joint.structuresInfo).toBe(true);
        }
      }
    }
  });

  it('verifies every GLB, NIfTI MRI volume, landmarks JSON, and guide PNG exists on disk and is non-empty', () => {
    const checkPublicAsset = (url: string, minBytes = 100) => {
      const cleanUrl = url.replace(/\?.*$/, '').replace(/^\//, '');
      const fullPath = path.join(PUBLIC_ROOT, cleanUrl);
      expect(fs.existsSync(fullPath), `Missing public asset: ${url}`).toBe(true);
      const stat = fs.statSync(fullPath);
      expect(stat.size, `Empty public asset: ${url}`).toBeGreaterThan(minBytes);
    };

    for (const joint of ALL_JOINT_ATLASES) {
      checkPublicAsset(joint.glbUrl);
      checkPublicAsset(joint.mriVolumeUrl, 500_000);
      checkPublicAsset(joint.mriSegUrl);
      if (joint.mriSubregionSegUrl) checkPublicAsset(joint.mriSubregionSegUrl);
      checkPublicAsset(joint.landmarksUrl);
      checkPublicAsset(joint.previewPlateSrc);
      for (const ch of joint.reportGuide.chapters) {
        for (const plate of ch.plates) {
          checkPublicAsset(plate.imageSrc);
        }
      }
    }
  });

  it('handles multi-joint SPA routing & legacy Knee paths accurately', () => {
    expect(parseRoute('/')).toEqual({ jointId: 'ankle', mode: 'landing' });
    expect(parseRoute('/ankle/pathology', '?module=atfl-cfl-sprain')).toEqual({
      jointId: 'ankle',
      mode: 'pathology',
      moduleParam: 'atfl-cfl-sprain',
    });
    expect(parseRoute('/shoulder/report-guide')).toEqual({
      jointId: 'shoulder',
      mode: 'report-guide',
      moduleParam: undefined,
    });
    expect(parseRoute('/pathology')).toEqual({
      jointId: 'knee',
      mode: 'pathology',
      moduleParam: undefined,
    });

    expect(buildRoute('ankle', 'landing')).toBe('/');
    expect(buildRoute('ankle', 'pathology', 'atfl-cfl-sprain')).toBe(
      '/ankle/pathology?module=atfl-cfl-sprain'
    );
    expect(buildRoute('hip', 'report-guide')).toBe('/hip/report-guide');

    expect(pathToMode('/3d')).toBe('fullscreen-3d');
    expect(modeToPath('report-guide')).toBe('/report-guide');
  });

  it('contains zero attribution mentions of external websites across all joint data and UI code', () => {
    const forbidden = /radiology\s*assistant|radsource|radiopaedia|\btotalsegmentator\b|\btcia\b/i;

    for (const joint of ALL_JOINT_ATLASES) {
      const strings = collectAllStrings(joint);
      for (const s of strings) {
        expect(s, `Forbidden attribution text in ${joint.id}: ${s.slice(0, 120)}`).not.toMatch(forbidden);
      }
      const lmPath = path.join(PUBLIC_ROOT, joint.landmarksUrl.replace(/\?.*$/, '').replace(/^\//, ''));
      const lmText = fs.readFileSync(lmPath, 'utf8');
      expect(lmText, `Forbidden source attribution in ${joint.landmarksUrl}`).not.toMatch(forbidden);
    }

    const walkFiles = (dir: string, acc: string[] = []): string[] => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) walkFiles(full, acc);
        else if (/\.(ts|tsx)$/.test(ent.name) && !ent.name.endsWith('.test.ts')) acc.push(full);
      }
      return acc;
    };

    for (const file of walkFiles(SRC_ROOT)) {
      const text = fs.readFileSync(file, 'utf8');
      // Exclude internal ES module import path string only; check all code, comments & JSX
      const stripped = text.replace(/from\s+['"][^'"]*radiologyAssistantGuideData['"]/g, '');
      expect(stripped, `Forbidden source attribution string found in ${file}`).not.toMatch(forbidden);
    }
  });

  it('welds UV-seam vertices and writes valid osteology RGB vertex shading', () => {
    const sphere = new THREE.SphereGeometry(1.2, 24, 16);
    applyBoneOsteologyShading(sphere, 'Femur');

    const pos = sphere.getAttribute('position');
    const col = sphere.getAttribute('color');
    expect(col).toBeDefined();
    expect(col.count).toBe(pos.count);
    expect(col.itemSize).toBe(3);

    const byPos = new Map<string, [number, number, number]>();
    let seamPairsChecked = 0;

    for (let i = 0; i < pos.count; i++) {
      const r = col.getX(i);
      const g = col.getY(i);
      const b = col.getZ(i);
      expect(Number.isFinite(r) && r >= 0.25 && r <= 1.0).toBe(true);
      expect(Number.isFinite(g) && g >= 0.25 && g <= 1.0).toBe(true);
      expect(Number.isFinite(b) && b >= 0.25 && b <= 1.0).toBe(true);

      const key = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
      const existing = byPos.get(key);
      if (existing) {
        expect(Math.abs(existing[0] - r)).toBeLessThan(1e-6);
        expect(Math.abs(existing[1] - g)).toBeLessThan(1e-6);
        expect(Math.abs(existing[2] - b)).toBeLessThan(1e-6);
        seamPairsChecked++;
      } else {
        byPos.set(key, [r, g, b]);
      }
    }

    expect(seamPairsChecked).toBeGreaterThan(0);
    sphere.dispose();
  });

  it('ships de-identified multi-sequence clinical MRI studies for all 6 joints with zero patient metadata', () => {
    const forbiddenPhiKeys = /patient|birth|dob|accession|institution|physician|doctor|mrn|studydate|seriesdate|patientname|patientid/i;

    for (const joint of ALL_JOINT_ATLASES) {
      const manifestPath = path.join(PUBLIC_ROOT, 'studies', joint.id, 'manifest.json');
      expect(fs.existsSync(manifestPath), `Missing clinical study manifest: ${manifestPath}`).toBe(true);
      const raw = fs.readFileSync(manifestPath, 'utf8');
      expect(raw, `Potential PHI key/text in ${manifestPath}`).not.toMatch(forbiddenPhiKeys);

      const parsed = JSON.parse(raw) as {
        jointId: string;
        modality: string;
        sequences: Array<{
          id: string;
          label: string;
          plane: string;
          width: number;
          height: number;
          slices: number;
          file: string;
        }>;
      };
      expect(parsed.jointId).toBe(joint.id);
      expect(parsed.sequences.length).toBeGreaterThanOrEqual(5);

      for (const seq of parsed.sequences) {
        expect(seq.slices).toBeGreaterThanOrEqual(10);
        expect(seq.width).toBeGreaterThanOrEqual(128);
        expect(seq.height).toBeGreaterThanOrEqual(128);
        const binPath = path.join(PUBLIC_ROOT, seq.file.replace(/^\//, ''));
        expect(fs.existsSync(binPath), `Missing sequence stack: ${binPath}`).toBe(true);
        expect(fs.statSync(binPath).size, `Sequence stack too small: ${binPath}`).toBeGreaterThan(50_000);
      }
    }
  });

  it('validates narrated Masterclass decks, routes, and studio voiceover MP3s across all 6 joints', () => {
    expect(ORDERED_MASTERCLASS_DECKS).toHaveLength(6);

    // Editorial overview & slide deck route round-trip
    expect(parseRoute('/modules/ankle')).toEqual({
      jointId: 'ankle',
      mode: 'module-overview',
      moduleParam: undefined,
    });
    expect(parseRoute('/learn/ankle/lateral-cascade')).toEqual({
      jointId: 'ankle',
      mode: 'masterclass',
      moduleParam: undefined,
      slideParam: 'lateral-cascade',
    });
    expect(buildRoute('knee', 'module-overview')).toBe('/modules/knee');
    expect(buildRoute('ankle', 'masterclass', undefined, 'lateral-cascade')).toBe(
      '/learn/ankle/lateral-cascade'
    );

    for (const deck of ORDERED_MASTERCLASS_DECKS) {
      expect(deck.slides.length).toBeGreaterThanOrEqual(5);
      for (const slide of deck.slides) {
        expect(slide.narration.length).toBeGreaterThan(40);
        expect(slide.audioUrl).toMatch(/^\/audio\/[a-z]+\/slide-\d{2}\.mp3$/);
        const mp3Path = path.join(PUBLIC_ROOT, slide.audioUrl.replace(/^\//, ''));
        expect(fs.existsSync(mp3Path), `Missing studio voiceover MP3: ${mp3Path}`).toBe(true);
        expect(
          fs.statSync(mp3Path).size,
          `Voiceover MP3 truncated or empty: ${mp3Path}`
        ).toBeGreaterThan(15_000);
      }
    }
  });

  it('validates all 10 organ systems, 14 multi-modality subspecialty modules, routes, clinical images, and 56 studio voiceovers', () => {
    expect(ORGAN_SYSTEMS).toHaveLength(10);
    expect(SUBSPECIALTY_MODULES.length).toBeGreaterThanOrEqual(14);

    // Every organ system must have at least 1 open module
    for (const sys of ORGAN_SYSTEMS) {
      const count = SUBSPECIALTY_MODULES.filter((m) => m.organSystem === sys.id).length;
      expect(count, `Organ system ${sys.id} has no subspecialty modules`).toBeGreaterThanOrEqual(1);
    }

    // Curriculum route round-trip
    expect(parseRoute('/curriculum/chest-hrct-ild')).toEqual({
      jointId: 'ankle',
      mode: 'subspecialty',
      curriculumId: 'chest-hrct-ild',
      slideParam: undefined,
    });
    expect(parseRoute('/curriculum/emerg-trauma-aast/grading')).toEqual({
      jointId: 'ankle',
      mode: 'subspecialty',
      curriculumId: 'emerg-trauma-aast',
      slideParam: 'grading',
    });
    expect(buildRoute('ankle', 'subspecialty', undefined, 'report', 'neuro-acute-stroke')).toBe(
      '/curriculum/neuro-acute-stroke/report'
    );

    const forbidden = /radiology\s*assistant|radsource|radiopaedia|\btotalsegmentator\b|\btcia\b|thereadingroomrad/i;

    for (const mod of SUBSPECIALTY_MODULES) {
      expect(mod.modalities.length).toBeGreaterThanOrEqual(1);
      expect(mod.slides.length).toBeGreaterThanOrEqual(4);
      expect(mod.gradingMatrix.stages.length).toBeGreaterThanOrEqual(4);
      expect(mod.quizCases.length).toBeGreaterThanOrEqual(2);
      expect(mod.dictationTemplate.rawText.length).toBeGreaterThan(40);

      // Verify cover image on disk
      const coverPath = path.join(PUBLIC_ROOT, mod.coverImage.replace(/^\//, ''));
      expect(fs.existsSync(coverPath), `Missing cover image: ${coverPath}`).toBe(true);
      expect(fs.statSync(coverPath).size, `Cover image too small: ${coverPath}`).toBeGreaterThan(15_000);

      // Verify all strings have zero forbidden attribution
      for (const s of collectAllStrings(mod)) {
        expect(s, `Forbidden attribution in ${mod.id}: ${s.slice(0, 120)}`).not.toMatch(forbidden);
      }

      // Verify every slide's audio MP3 and case image exist on disk
      for (const slide of mod.slides) {
        const mp3Path = path.join(PUBLIC_ROOT, slide.audioUrl.replace(/^\//, ''));
        expect(fs.existsSync(mp3Path), `Missing curriculum MP3: ${mp3Path}`).toBe(true);
        expect(fs.statSync(mp3Path).size, `Truncated curriculum MP3: ${mp3Path}`).toBeGreaterThan(15_000);

        if (slide.caseImage) {
          const imgPath = path.join(PUBLIC_ROOT, slide.caseImage.replace(/^\//, ''));
          expect(fs.existsSync(imgPath), `Missing slide case image: ${imgPath}`).toBe(true);
        }
      }
    }
  });

  it('validates all 16 Interactive 3D Studios, /studio routes, organ-system buckets, radiologist depth, quiz bank, and zero raw markdown', () => {
    expect(STUDIO_3D_CATALOG).toHaveLength(16);

    // Ensure clean organ-system ordering: MSK & Spine (8), Cardiac/Vascular (1), Abdomen (2), Head & Neck (1), Neuro (4)
    expect(STUDIO_3D_CATALOG.map((s) => s.id)).toEqual([
      'schatzker',
      'weber-ankle',
      'shoulder-instability',
      'hip-fai',
      'knee-meniscus',
      'wrist-tfcc',
      'lumbar-spine',
      'pelvis-acetabulum',
      'aortic-vascular',
      'renal-bosniak',
      'liver-lirads',
      'headneck-spaces',
      'neuro-dementia',
      'neuro-leukodystrophy',
      'neuro-hiv-cns',
      'neuro-vascular',
    ]);

    const bucketCounts: Record<string, number> = {
      msk: 0,
      cardiac: 0,
      abdomen: 0,
      'head-neck': 0,
      neuro: 0,
    };
    for (const s of STUDIO_3D_CATALOG) {
      expect(s.organSystem in bucketCounts, `Unexpected studio organSystem: ${s.organSystem}`).toBe(true);
      bucketCounts[s.organSystem]++;
    }
    expect(bucketCounts).toEqual({
      msk: 8,
      cardiac: 1,
      abdomen: 2,
      'head-neck': 1,
      neuro: 4,
    });

    expect(parseRoute('/studio/schatzker/II')).toEqual({
      jointId: 'ankle',
      mode: 'studio3d',
      curriculumId: 'schatzker',
      slideParam: 'ii',
    });
    expect(parseRoute('/studio/hip-fai/Cam')).toEqual({
      jointId: 'ankle',
      mode: 'studio3d',
      curriculumId: 'hip-fai',
      slideParam: 'cam',
    });
    expect(parseRoute('/studio/lumbar-spine/Extrusion')).toEqual({
      jointId: 'ankle',
      mode: 'studio3d',
      curriculumId: 'lumbar-spine',
      slideParam: 'extrusion',
    });
    expect(parseRoute('/studio/aortic-vascular/Stanford-A')).toEqual({
      jointId: 'ankle',
      mode: 'studio3d',
      curriculumId: 'aortic-vascular',
      slideParam: 'stanford-a',
    });
    expect(parseRoute('/studio/pelvis-acetabulum/APC-III')).toEqual({
      jointId: 'ankle',
      mode: 'studio3d',
      curriculumId: 'pelvis-acetabulum',
      slideParam: 'apc-iii',
    });
    expect(parseRoute('/studio/headneck-spaces/Carotid-Body-Tumor')).toEqual({
      jointId: 'ankle',
      mode: 'studio3d',
      curriculumId: 'headneck-spaces',
      slideParam: 'carotid-body-tumor',
    });
    expect(parseRoute('/studio/neuro-vascular/Epidural-Hematoma')).toEqual({
      jointId: 'ankle',
      mode: 'studio3d',
      curriculumId: 'neuro-vascular',
      slideParam: 'epidural-hematoma',
    });
    expect(buildRoute('ankle', 'studio3d', undefined, 'II', 'schatzker')).toBe('/studio/schatzker/II');
    expect(buildRoute('ankle', 'studio3d', undefined, 'TFCC-1B', 'wrist-tfcc')).toBe(
      '/studio/wrist-tfcc/TFCC-1B'
    );
    expect(buildRoute('ankle', 'studio3d', undefined, 'Bosniak-IV', 'renal-bosniak')).toBe(
      '/studio/renal-bosniak/Bosniak-IV'
    );
    expect(buildRoute('ankle', 'studio3d', undefined, 'LR-5-HCC', 'liver-lirads')).toBe(
      '/studio/liver-lirads/LR-5-HCC'
    );
    expect(buildRoute('ankle', 'studio3d', undefined, 'APC-II', 'pelvis-acetabulum')).toBe(
      '/studio/pelvis-acetabulum/APC-II'
    );
    expect(buildRoute('ankle', 'studio3d', undefined, 'Parotid-Pleomorphic', 'headneck-spaces')).toBe(
      '/studio/headneck-spaces/Parotid-Pleomorphic'
    );
    expect(buildRoute('ankle', 'studio3d', undefined, 'MCA-M1-ASPECTS', 'neuro-vascular')).toBe(
      '/studio/neuro-vascular/MCA-M1-ASPECTS'
    );

    const forbidden = /radiology\s*assistant|radsource|radiopaedia|\btotalsegmentator\b|\btcia\b|thereadingroomrad/i;

    for (const studio of STUDIO_3D_CATALOG) {
      expect(studio.types.length).toBeGreaterThanOrEqual(4);
      const imgPath = path.join(PUBLIC_ROOT, studio.realCaseImage.replace(/^\//, ''));
      expect(fs.existsSync(imgPath), `Missing studio real case image: ${imgPath}`).toBe(true);
      const mp3Path = path.join(PUBLIC_ROOT, studio.audioUrl.replace(/^\//, ''));
      expect(fs.existsSync(mp3Path), `Missing studio audio: ${mp3Path}`).toBe(true);

      for (const s of collectAllStrings(studio)) {
        expect(s, `Forbidden attribution in studio ${studio.id}: ${s.slice(0, 120)}`).not.toMatch(forbidden);
        expect(s, `Raw ** markdown found in studio ${studio.id}: ${s.slice(0, 120)}`).not.toMatch(/\*\*/);
      }

      for (const t of studio.types) {
        const depth = getRadiologistDepth(studio.id, t.id);
        expect(depth, `Missing radiologist depth profile for ${studio.id}:${t.id}`).toBeDefined();
        expect(depth!.sequences.length).toBeGreaterThanOrEqual(2);
        expect(depth!.measurements.length).toBeGreaterThanOrEqual(1);
        expect(depth!.mimics.length).toBeGreaterThanOrEqual(1);
        expect(depth!.surgeonChecklist.length).toBeGreaterThanOrEqual(1);
        expect(depth!.synopticDictation.length).toBeGreaterThan(40);
        for (const s of collectAllStrings(depth)) {
          expect(s, `Forbidden attribution in depth ${studio.id}:${t.id}: ${s.slice(0, 120)}`).not.toMatch(forbidden);
          expect(s, `Raw ** markdown found in depth ${studio.id}:${t.id}: ${s.slice(0, 120)}`).not.toMatch(/\*\*/);
        }
      }

      // Board-Style Unknown Case Quiz Bank validation (>= 2 valid questions per studio)
      const studioQuestions = getQuizQuestionsForStudio(studio.id);
      expect(
        studioQuestions.length,
        `Studio ${studio.id} must have >= 2 board-style unknown case questions`
      ).toBeGreaterThanOrEqual(2);
      const validTypeIds = new Set(studio.types.map((t) => t.id));
      for (const q of studioQuestions) {
        expect(validTypeIds.has(q.targetTypeId), `Invalid quiz targetTypeId ${q.targetTypeId} for ${studio.id}`).toBe(
          true
        );
        expect(q.options).toHaveLength(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThanOrEqual(3);
        expect(q.clinicalStem.length).toBeGreaterThan(20);
        expect(q.consultantRationale.length).toBeGreaterThan(20);
        expect(q.boardPearl.length).toBeGreaterThan(15);
      }
    }

    // Verify zero ** markdown and zero forbidden attribution across entire quiz bank
    expect(STUDIO3D_QUIZ_BANK.length).toBeGreaterThanOrEqual(32);
    const quizStudioIds = new Set(STUDIO_3D_CATALOG.map((s) => s.id));
    for (const q of STUDIO3D_QUIZ_BANK) {
      expect(quizStudioIds.has(q.studioId as (typeof STUDIO_3D_CATALOG)[number]['id'])).toBe(true);
      for (const s of collectAllStrings(q)) {
        expect(s, `Forbidden attribution in quiz ${q.id}: ${s.slice(0, 120)}`).not.toMatch(forbidden);
        expect(s, `Raw ** markdown found in quiz ${q.id}: ${s.slice(0, 120)}`).not.toMatch(/\*\*/);
      }
    }
  });

  it('validates Wave 1 & Wave 2 sculpted 3D studios and real-time CSG fracture carving', () => {
    // Verify all 7 sculpted Wave 1 & Wave 2 3D studios produce valid non-empty finite geometries
    const sculptorChecks: Array<{
      studioId: string;
      sampleTypes: string[];
      build: (typeId: string) => ReturnType<typeof buildHipFaiPartSpecs>;
    }> = [
      { studioId: 'hip-fai', sampleTypes: ['Normal', 'Cam', 'AVN-Steinberg', 'Labral-Tear'], build: buildHipFaiPartSpecs },
      {
        studioId: 'knee-meniscus',
        sampleTypes: ['Normal', 'Bucket-Handle', 'Root-Tear', 'Ramp-Lesion'],
        build: buildMeniscusPartSpecs,
      },
      {
        studioId: 'wrist-tfcc',
        sampleTypes: ['Normal', 'TFCC-1B', 'Scaphoid-Waist', 'SLIL-DISI'],
        build: buildWristPartSpecs,
      },
      {
        studioId: 'lumbar-spine',
        sampleTypes: ['Normal', 'Extrusion', 'Spondylolysis', 'Burst-TLICS'],
        build: buildSpinePartSpecs,
      },
      {
        studioId: 'aortic-vascular',
        sampleTypes: ['Normal', 'Stanford-A', 'Saddle-PE', 'Aneurysm-Rupture'],
        build: buildAortaPartSpecs,
      },
      {
        studioId: 'renal-bosniak',
        sampleTypes: ['Normal', 'Bosniak-IV', 'Clear-Cell-RCC', 'AML'],
        build: buildRenalPartSpecs,
      },
      {
        studioId: 'liver-lirads',
        sampleTypes: ['Normal', 'LR-5-HCC', 'LR-M-Cholangio', 'LR-TIV'],
        build: buildLiverPartSpecs,
      },
    ];

    for (const check of sculptorChecks) {
      for (const typeId of check.sampleTypes) {
        const specs = check.build(typeId);
        expect(specs.length, `${check.studioId}:${typeId} returned empty part specs`).toBeGreaterThanOrEqual(3);
        for (const spec of specs) {
          const pos = spec.corticalGeo.getAttribute('position');
          expect(pos, `${check.studioId}:${typeId}:${spec.id} missing position attribute`).toBeDefined();
          expect(pos.count, `${check.studioId}:${typeId}:${spec.id} empty cortical mesh`).toBeGreaterThan(24);
          expect(Number.isFinite(pos.getX(0)) && Number.isFinite(pos.getY(0)) && Number.isFinite(pos.getZ(0))).toBe(
            true
          );
          spec.corticalGeo.dispose();
          if (spec.cancellousGeo) {
            spec.cancellousGeo.dispose();
          }
        }
      }
    }

    // Verify 3D fracture plane slicer produces both cortical halves + cancellous caps
    const box = new THREE.BoxGeometry(2, 2, 2);
    const sliced = sliceGeometryByPlane(box, new THREE.Vector3(1, 0.2, 0), new THREE.Vector3(0, 0, 0));
    expect(sliced.positiveCortical.getAttribute('position').count).toBeGreaterThan(0);
    expect(sliced.negativeCortical.getAttribute('position').count).toBeGreaterThan(0);
    expect(sliced.positiveCap.getAttribute('position').count).toBeGreaterThan(0);
    expect(sliced.negativeCap.getAttribute('position').count).toBeGreaterThan(0);

    // Verify three-bvh-csg organic fracture slicing, plateau crater carving, and Hill-Sachs carving
    const csgSplit = sliceOrganicFractureSurface(
      box,
      new THREE.Vector3(0.9, 0.4, 0),
      new THREE.Vector3(0, 0, 0),
      0.024
    );
    expect(csgSplit.positiveCortical.getAttribute('position').count).toBeGreaterThan(24);
    expect(csgSplit.negativeCortical.getAttribute('position').count).toBeGreaterThan(24);
    expect(csgSplit.positiveCap.getAttribute('position').count).toBeGreaterThan(0);
    expect(csgSplit.negativeCap.getAttribute('position').count).toBeGreaterThan(0);

    box.computeBoundingBox();
    const crater = carveOrganicPlateauCrater(box, 1, box.boundingBox!, true);
    expect(crater.usedCsg).toBe(true);
    expect(crater.hostCortical.getAttribute('position').count).toBeGreaterThan(60);
    expect(crater.plugCortical.getAttribute('position').count).toBeGreaterThan(24);
    expect(crater.hostCancellous.getAttribute('position').count).toBeGreaterThan(0);

    const headProxy = new THREE.IcosahedronGeometry(1.1, 3);
    const hs = carveHillSachsDefect(headProxy, 1);
    expect(hs.usedCsg).toBe(true);
    expect(hs.cortical.getAttribute('position').count).toBeGreaterThan(60);
    expect(hs.impactionBed.getAttribute('position').count).toBeGreaterThan(12);
    headProxy.dispose();
    box.dispose();
  }, 60_000);

  it('validates Wave 3 sculpted 3D studios (Pelvic Ring, Deep Neck Spaces & Neurovascular Circle of Willis)', () => {
    const wave3Checks: Array<{
      studioId: string;
      sampleTypes: string[];
      build: (typeId: string) => ReturnType<typeof buildHipFaiPartSpecs>;
    }> = [
      {
        studioId: 'pelvis-acetabulum',
        sampleTypes: ['Normal', 'APC-III', 'LC-II', 'Acetabular-Post-Wall'],
        build: buildPelvisPartSpecs,
      },
      {
        studioId: 'headneck-spaces',
        sampleTypes: ['Normal', 'Parotid-Pleomorphic', 'Carotid-Body-Tumor', 'Retropharyngeal-Abscess'],
        build: buildNeckPartSpecs,
      },
      {
        studioId: 'neuro-vascular',
        sampleTypes: ['Normal', 'MCA-M1-ASPECTS', 'Epidural-Hematoma', 'Aneurysmal-SAH', 'Venous-Sinus-CVST'],
        build: buildStrokePartSpecs,
      },
    ];

    for (const check of wave3Checks) {
      for (const typeId of check.sampleTypes) {
        const specs = check.build(typeId);
        expect(specs.length, `${check.studioId}:${typeId} returned empty part specs`).toBeGreaterThanOrEqual(3);
        for (const spec of specs) {
          const pos = spec.corticalGeo.getAttribute('position');
          expect(pos, `${check.studioId}:${typeId}:${spec.id} missing position attribute`).toBeDefined();
          expect(pos.count, `${check.studioId}:${typeId}:${spec.id} empty cortical mesh`).toBeGreaterThan(24);
          expect(Number.isFinite(pos.getX(0)) && Number.isFinite(pos.getY(0)) && Number.isFinite(pos.getZ(0))).toBe(
            true
          );
          spec.corticalGeo.dispose();
          if (spec.cancellousGeo) {
            spec.cancellousGeo.dispose();
          }
        }
      }
    }
  }, 60_000);
});
