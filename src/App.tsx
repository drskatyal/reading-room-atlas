import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnatomySidebar } from './components/AnatomySidebar';
import { ClinicalStackMriViewer } from './components/ClinicalStackMriViewer';
import { EditorialGuidePanel } from './components/EditorialGuidePanel';
import { FullScreen3DOverlay } from './components/FullScreen3DView';
import { KneeSpecimen3D } from './components/KneeSpecimen3D';
import { LandingHomePage } from './components/LandingHomePage';
import { MasterclassPlayer } from './components/MasterclassPlayer';
import { ModuleOverviewPage } from './components/ModuleOverviewPage';
import { MriReportingGuidePage } from './components/MriReportingGuidePage';
import { PathologyCaseMriPanel } from './components/PathologyCaseMriPanel';
import { PathologySidebar } from './components/PathologySidebar';
import { Studio3DWorkspace } from './components/Studio3DWorkspace';
import { SubspecialtyModulePlayer } from './components/SubspecialtyModulePlayer';
import { TopModuleBar } from './components/TopModuleBar';
import { computeKneeKinematics } from './core/coordinates';
import { buildRoute, parseRoute } from './core/routing';
import type { StudioKind } from './core/studio3d/studioSceneBuilder';
import { ALL_JOINT_ATLASES, getJointAtlas } from './data/joints';
import { getMasterclassDeck, type MasterclassDeck } from './data/masterclassDecks';
import { STUDIO_3D_CATALOG, getStudio3DDefinition } from './data/studio3dCatalog';
import {
  SUBSPECIALTY_MODULES,
  getOrganSystemMeta,
  getSubspecialtyModule,
} from './data/subspecialtyCurriculum';
import type {
  AnatomyLandmarkItem,
  AppWorkspaceMode,
  CameraPresetKey,
  JointAtlasDefinition,
  JointId,
  KneeLandmarks,
  KneeModule,
  LayerSelectMode,
  ModuleId,
  MriContrastPreset,
  MriOverlayMode,
  MriPlaneMode,
  PatientDemoPreset,
  ResidentQuizQuestion,
  SpecimenViewMode,
  StructureId,
  ThemeMode,
  TissueGroup,
  TissueVisibility,
} from './types/atlas';

const BASE_VISIBILITY: TissueVisibility = {
  bones: true,
  xrayBones: false,
  extensor: true,
  cartilage: true,
  thicknessMap: false,
  menisci: true,
  cruciates: true,
  collaterals: true,
  callouts: false,
  crossSection: false,
};

function getFirstLandmark(jointDef: JointAtlasDefinition): AnatomyLandmarkItem {
  const firstEntry = jointDef.anatomySystemGroups[0]?.entries[0];
  if (firstEntry) return firstEntry.defaultLandmark;
  const firstId = Object.keys(jointDef.structuresInfo)[0] ?? 'Femur';
  return {
    id: `${jointDef.id}-fallback`,
    label: firstId,
    structureId: firstId,
    targetRas: jointDef.defaultMriSliceRas,
    cameraPreset: 'anterior',
    viewMode3D: 'solid',
    mriPlane: 'coronal',
    mriContrast: jointDef.mriContrastPresets[0]?.id ?? 'qdess-clinical',
    mriZoom: 1.2,
    keyFact: '',
  };
}

function findDefaultLandmarkForStructure(
  jointDef: JointAtlasDefinition,
  sid: StructureId
): AnatomyLandmarkItem {
  for (const group of jointDef.anatomySystemGroups) {
    for (const entry of group.entries) {
      if (entry.structureId === sid) return entry.defaultLandmark;
    }
  }
  return getFirstLandmark(jointDef);
}

function resolveModuleForJoint(
  jointDef: JointAtlasDefinition,
  mode: AppWorkspaceMode,
  requestedModuleId?: string
): KneeModule {
  if (requestedModuleId) {
    const exact = jointDef.modules.find((m) => m.id === requestedModuleId);
    if (exact) return exact;
  }
  if (mode === 'pathology') {
    return jointDef.modules.find((m) => m.category === 'pathology') ?? jointDef.modules[0];
  }
  return jointDef.modules[0];
}

export function App() {
  const initialRoute = useMemo(
    () =>
      typeof window !== 'undefined'
        ? parseRoute(window.location.pathname, window.location.search)
        : { jointId: 'ankle' as JointId, mode: 'landing' as AppWorkspaceMode },
    []
  );

  const initialJointDef = useMemo(() => getJointAtlas(initialRoute.jointId), [initialRoute.jointId]);
  const initialLandmark = useMemo(() => getFirstLandmark(initialJointDef), [initialJointDef]);
  const initialModule = useMemo(
    () => resolveModuleForJoint(initialJointDef, initialRoute.mode, initialRoute.moduleParam),
    [initialJointDef, initialRoute.mode, initialRoute.moduleParam]
  );
  const initialStep = useMemo(() => {
    if (initialRoute.mode === 'pathology' || initialRoute.mode === 'fullscreen-3d') {
      return initialModule.subSteps[0];
    }
    return undefined;
  }, [initialRoute.mode, initialModule]);

  const [jointId, setJointId] = useState<JointId>(initialRoute.jointId);
  const [landmarks, setLandmarks] = useState<KneeLandmarks | null>(null);
  const [workspaceMode, setWorkspaceMode] = useState<AppWorkspaceMode>(initialRoute.mode);
  const [lastDualMode, setLastDualMode] = useState<'anatomy' | 'pathology'>(
    initialRoute.mode === 'pathology' ? 'pathology' : 'anatomy'
  );
  const [theme, setTheme] = useState<ThemeMode>('darkroom');
  const [searchOpen, setSearchOpen] = useState(false);
  const fsHostRef = useRef<HTMLDivElement | null>(null);

  const jointDef = useMemo(() => getJointAtlas(jointId), [jointId]);

  const [moduleId, setModuleId] = useState<ModuleId>(initialModule.id);
  const [subStepIndex, setSubStepIndex] = useState(0);

  const [enabledStructures, setEnabledStructures] = useState<Set<StructureId>>(
    () => new Set(Object.keys(initialJointDef.structuresInfo))
  );
  const [layerMode, setLayerMode] = useState<LayerSelectMode>('multiple');

  const [activeLandmark, setActiveLandmark] = useState<AnatomyLandmarkItem>(initialLandmark);
  const [mriOverlayMode, setMriOverlayMode] = useState<MriOverlayMode>('none');
  const [activeDemoPresetId, setActiveDemoPresetId] = useState<string>(
    initialJointDef.patientDemoPresets[0]?.id ?? ''
  );
  const [hideFull3DPins, setHideFull3DPins] = useState(false);

  const [viewMode, setViewMode] = useState<SpecimenViewMode>(
    initialStep?.viewMode3D ?? initialLandmark.viewMode3D
  );
  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey>(
    initialStep?.cameraPreset ?? initialLandmark.cameraPreset
  );
  const [cameraDistanceScale, setCameraDistanceScale] = useState<number>(
    initialStep?.cameraDistanceScale ?? initialLandmark.cameraDistanceScale ?? 1.05
  );
  const [cameraTrigger, setCameraTrigger] = useState(1);

  const [mriPlane, setMriPlane] = useState<MriPlaneMode>(
    initialStep?.mriPlane ?? initialLandmark.mriPlane
  );
  const [mriContrast, setMriContrast] = useState<MriContrastPreset>(
    initialStep?.mriContrast ?? initialLandmark.mriContrast
  );
  const [mriFocusTrigger, setMriFocusTrigger] = useState(1);

  const [flexionDeg, setFlexionDeg] = useState<number>(
    initialStep?.flexionDeg ?? initialJointDef.kinematicConfig.defaultDeg
  );
  const [patellaSubluxation, setPatellaSubluxation] = useState<number>(
    initialStep?.patellaSubluxation ?? 0
  );

  const [activeStructure, setActiveStructure] = useState<StructureId>(
    initialStep?.focusStructure ?? initialLandmark.structureId
  );
  const [targetRasOverride, setTargetRasOverride] = useState<[number, number, number] | undefined>(
    initialStep ? initialStep.targetRasOverride : initialLandmark.targetRas
  );
  const [targetBadge, setTargetBadge] = useState<string | undefined>(
    initialStep?.targetBadge ?? initialLandmark.label
  );
  const [mriSliceRas, setMriSliceRas] = useState<[number, number, number]>(
    initialJointDef.defaultMriSliceRas
  );

  const [showAllLabels, setShowAllLabels] = useState(false);
  const [showSlicePlane, setShowSlicePlane] = useState(false);

  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});

  // Masterclass deck state
  const activeDeck = useMemo(() => getMasterclassDeck(jointId), [jointId]);
  const [masterclassSlideIndex, setMasterclassSlideIndex] = useState<number>(() => {
    if (initialRoute.mode === 'masterclass' && initialRoute.slideParam) {
      const d = getMasterclassDeck(initialRoute.jointId);
      const found = d.slides.findIndex((s) => s.id === initialRoute.slideParam);
      if (found >= 0) return found;
    }
    return 0;
  });
  const [mcAutoPlay, setMcAutoPlay] = useState(false);
  const [mcStartPresent, setMcStartPresent] = useState(false);
  const [isNarrating, setIsNarrating] = useState(false);
  const [mcCompareNormal, setMcCompareNormal] = useState(false);
  const [mcStageFocus, setMcStageFocus] = useState<'split' | '3d' | 'mri'>('split');

  // Multi-organ subspecialty module state
  const [curriculumId, setCurriculumId] = useState<string>(
    initialRoute.curriculumId ?? SUBSPECIALTY_MODULES[0].id
  );
  const [subspecialtySlideIndex, setSubspecialtySlideIndex] = useState<number>(() => {
    if (initialRoute.mode === 'subspecialty' && initialRoute.curriculumId) {
      const m = getSubspecialtyModule(initialRoute.curriculumId) ?? SUBSPECIALTY_MODULES[0];
      if (initialRoute.slideParam) {
        const idx = m.slides.findIndex((s) => s.id === initialRoute.slideParam);
        if (idx >= 0) return idx;
      }
    }
    return 0;
  });
  const [subspecAutoPlay, setSubspecAutoPlay] = useState(false);

  const activeSubspecialty = useMemo(
    () => getSubspecialtyModule(curriculumId) ?? SUBSPECIALTY_MODULES[0],
    [curriculumId]
  );

  // Interactive 3D Studio state (/studio/<studioId>/<typeId>)
  const [studioId, setStudioId] = useState<StudioKind>(() => {
    if (initialRoute.mode === 'studio3d' && initialRoute.curriculumId) {
      const s = getStudio3DDefinition(initialRoute.curriculumId);
      if (s) return s.id;
    }
    return 'schatzker';
  });
  const [studioTypeId, setStudioTypeId] = useState<string>(() => {
    if (initialRoute.mode === 'studio3d' && initialRoute.curriculumId) {
      const s = getStudio3DDefinition(initialRoute.curriculumId) ?? STUDIO_3D_CATALOG[0];
      if (initialRoute.slideParam) {
        const match = s.types.find((t) => t.id.toLowerCase() === initialRoute.slideParam!.toLowerCase());
        if (match) return match.id;
      }
      return s.types[0].id;
    }
    return STUDIO_3D_CATALOG[0].types[0].id;
  });

  const activeStudio = useMemo(
    () => getStudio3DDefinition(studioId) ?? STUDIO_3D_CATALOG[0],
    [studioId]
  );

  // Fetch per-joint landmarks JSON whenever active joint changes
  useEffect(() => {
    let cancelled = false;
    setLandmarks(null);
    fetch(jointDef.landmarksUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<KneeLandmarks>;
      })
      .then((data) => {
        if (cancelled) return;
        setLandmarks(data);
        setMriSliceRas(data.jointCenterRas);
        setMriFocusTrigger((t) => t + 1);
      })
      .catch(() => {
        // Fallback default slice center remains active
      });
    return () => {
      cancelled = true;
    };
  }, [jointDef.landmarksUrl]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (workspaceMode === 'landing') {
      document.title = 'ReadingRoom Atlas — 10-System Multi-Modality Radiology Platform';
    } else if (workspaceMode === 'subspecialty') {
      document.title = `${activeSubspecialty.titlePrefix}${activeSubspecialty.titleItalic} — ReadingRoom Atlas`;
    } else if (workspaceMode === 'module-overview' || workspaceMode === 'masterclass') {
      document.title = `${activeDeck.titlePrefix}${activeDeck.titleItalic} (${jointDef.shortName}) — ReadingRoom Atlas`;
    } else if (workspaceMode === 'report-guide') {
      document.title = `${jointDef.shortName} MRI Reporting Guide — ReadingRoom Atlas`;
    } else {
      document.title = `${jointDef.name} — ReadingRoom Atlas`;
    }
  }, [
    workspaceMode,
    jointDef.name,
    jointDef.shortName,
    activeDeck.titlePrefix,
    activeDeck.titleItalic,
    activeSubspecialty.titlePrefix,
    activeSubspecialty.titleItalic,
  ]);

  const firstPathologyModule = useMemo(
    () => jointDef.modules.find((m) => m.category === 'pathology') ?? jointDef.modules[0],
    [jointDef]
  );

  const activeModule = useMemo<KneeModule>(
    () => jointDef.modules.find((m) => m.id === moduleId) ?? firstPathologyModule,
    [jointDef.modules, moduleId, firstPathologyModule]
  );

  const activeSubStep = useMemo(
    () => activeModule.subSteps[subStepIndex] ?? activeModule.subSteps[0],
    [activeModule, subStepIndex]
  );

  const activeQuiz = useMemo<ResidentQuizQuestion>(
    () => jointDef.quizQuestions[quizIndex] ?? jointDef.quizQuestions[0],
    [jointDef.quizQuestions, quizIndex]
  );

  const quizHideTarget =
    workspaceMode === 'quiz' && quizAnswers[activeQuiz.id] === undefined;

  const pushRoute = useCallback(
    (
      jId: JointId,
      mode: AppWorkspaceMode,
      modId?: string,
      skipPush = false,
      slideId?: string,
      currId?: string
    ) => {
      if (skipPush || typeof window === 'undefined') return;
      const nextUrl = buildRoute(
        jId,
        mode,
        mode === 'pathology' ? modId : undefined,
        mode === 'masterclass' || mode === 'subspecialty' || mode === 'studio3d' ? slideId : undefined,
        mode === 'subspecialty' || mode === 'studio3d' ? currId : undefined
      );
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (currentUrl !== nextUrl) {
        window.history.pushState(null, '', nextUrl);
      }
    },
    []
  );

  const enableAllStructures = useCallback((targetDef: JointAtlasDefinition = jointDef) => {
    setEnabledStructures(new Set(Object.keys(targetDef.structuresInfo)));
  }, [jointDef]);

  const handleToggleStructure = useCallback(
    (id: StructureId) => {
      if (layerMode === 'single') {
        setEnabledStructures(new Set([id]));
        return;
      }
      setEnabledStructures((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [layerMode]
  );

  const handleIsolateStructure = useCallback((id: StructureId) => {
    setEnabledStructures(new Set([id]));
  }, []);

  const applyAnatomyLandmark = useCallback(
    (item: AnatomyLandmarkItem, targetDef: JointAtlasDefinition = jointDef) => {
      setActiveLandmark(item);
      setModuleId(targetDef.modules[0].id);
      setSubStepIndex(0);
      setViewMode(item.viewMode3D);
      setCameraPreset(item.cameraPreset);
      setCameraDistanceScale(item.cameraDistanceScale ?? 1.04);
      setCameraTrigger((t) => t + 1);
      setMriPlane(item.mriPlane);
      setMriContrast(item.mriContrast);
      setFlexionDeg(targetDef.kinematicConfig.defaultDeg);
      setPatellaSubluxation(0);
      setActiveStructure(item.structureId);
      setTargetRasOverride(item.targetRas);
      setTargetBadge(item.label);
      setMriFocusTrigger((t) => t + 1);
      setEnabledStructures((prev) => {
        if (prev.has(item.structureId)) return prev;
        const next = new Set(prev);
        next.add(item.structureId);
        return next;
      });
    },
    [jointDef]
  );

  const handleToggleLayerGroup = useCallback(
    (groupId: TissueGroup) => {
      const group = jointDef.layerGroups.find((g) => g.id === groupId);
      if (!group) return;

      if (layerMode === 'single') {
        setEnabledStructures(new Set(group.structures));
        if (workspaceMode === 'anatomy' && group.structures.length > 0) {
          applyAnatomyLandmark(findDefaultLandmarkForStructure(jointDef, group.structures[0]), jointDef);
        }
        return;
      }

      setEnabledStructures((prev) => {
        const next = new Set(prev);
        const allOn = group.structures.every((s) => next.has(s));
        for (const s of group.structures) {
          if (allOn) next.delete(s);
          else next.add(s);
        }
        return next;
      });
    },
    [jointDef, layerMode, workspaceMode, applyAnatomyLandmark]
  );

  const applySubStep = useCallback((mod: KneeModule, nextIdx: number) => {
    const safeIdx = Math.max(0, Math.min(mod.subSteps.length - 1, nextIdx));
    const step = mod.subSteps[safeIdx];
    setModuleId(mod.id);
    setSubStepIndex(safeIdx);
    setViewMode(step.viewMode3D);
    setCameraPreset(step.cameraPreset);
    setCameraDistanceScale(step.cameraDistanceScale ?? 1.05);
    setCameraTrigger((t) => t + 1);
    setMriPlane(step.mriPlane);
    setMriContrast(step.mriContrast);
    setFlexionDeg(step.flexionDeg);
    setPatellaSubluxation(step.patellaSubluxation ?? 0);
    setActiveStructure(step.focusStructure);
    setTargetRasOverride(step.targetRasOverride);
    setTargetBadge(step.targetBadge);
    setMriFocusTrigger((t) => t + 1);
  }, []);

  const applyQuizQuestion = useCallback(
    (idx: number, targetDef: JointAtlasDefinition = jointDef) => {
      const questions = targetDef.quizQuestions;
      const safeIdx = Math.max(0, Math.min(questions.length - 1, idx));
      const q = questions[safeIdx];
      const fallbackStruct = Object.keys(targetDef.structuresInfo)[0] ?? 'Femur';
      setQuizIndex(safeIdx);
      setModuleId(q.moduleId);
      setViewMode(q.viewMode3D);
      setCameraPreset(q.cameraPreset);
      setCameraDistanceScale(q.cameraDistanceScale ?? 1.05);
      setCameraTrigger((t) => t + 1);
      setMriPlane(q.mriPlane);
      setMriContrast(q.mriContrast);
      setFlexionDeg(q.flexionDeg);
      setPatellaSubluxation(q.patellaSubluxation ?? 0);
      setActiveStructure(q.targetStructure ?? fallbackStruct);
      setTargetRasOverride(q.targetRasOverride);
      setTargetBadge(q.targetBadge);
      setMriFocusTrigger((t) => t + 1);
    },
    [jointDef]
  );

  const handleSelectPathologyModule = useCallback(
    (id: ModuleId) => {
      const mod = jointDef.modules.find((m) => m.id === id);
      if (mod) {
        enableAllStructures(jointDef);
        applySubStep(mod, 0);
        pushRoute(jointId, 'pathology', mod.id);
        const matchPreset = jointDef.patientDemoPresets.find((p) => p.moduleId === mod.id);
        if (matchPreset) setActiveDemoPresetId(matchPreset.id);
      }
    },
    [jointDef, jointId, enableAllStructures, applySubStep, pushRoute]
  );

  const handleSelectPatientPreset = useCallback(
    (preset: PatientDemoPreset) => {
      setActiveDemoPresetId(preset.id);
      const mod = jointDef.modules.find((m) => m.id === preset.moduleId);
      if (mod) {
        applySubStep(mod, preset.subStepIndex);
      }
    },
    [jointDef.modules, applySubStep]
  );

  const applyMasterclassSlide = useCallback(
    (deck: MasterclassDeck, nextIdx: number, targetDef: JointAtlasDefinition = jointDef) => {
      const safeIdx = Math.max(0, Math.min(deck.slides.length - 1, nextIdx));
      const slide = deck.slides[safeIdx];
      setMasterclassSlideIndex(safeIdx);
      setMcCompareNormal(false);
      setMcStageFocus('split');
      enableAllStructures(targetDef);

      if (slide.kind === 'quiz') {
        applyQuizQuestion(0, targetDef);
        return;
      }

      if (slide.kind === 'pathology' && slide.moduleId) {
        const mod = targetDef.modules.find((m) => m.id === slide.moduleId);
        if (mod) {
          applySubStep(mod, slide.subStepIndex ?? 0);
          setCameraPreset(slide.cameraPreset);
          setViewMode(slide.viewMode3D);
          setMriPlane(slide.mriPlane);
          setMriContrast(slide.mriContrast);
          if (slide.targetBadge) setTargetBadge(slide.targetBadge);
          setShowAllLabels(false);
          return;
        }
      }

      setModuleId(slide.moduleId || targetDef.modules[0].id);
      setSubStepIndex(slide.subStepIndex ?? 0);
      setViewMode(slide.viewMode3D ?? 'solid');
      setCameraPreset(slide.cameraPreset ?? 'anterior');
      setCameraDistanceScale(1.08);
      setCameraTrigger((t) => t + 1);
      setMriPlane(slide.mriPlane ?? 'coronal');
      setMriContrast(slide.mriContrast ?? targetDef.mriContrastPresets[0]?.id ?? 'qdess-clinical');
      setFlexionDeg(slide.flexionDeg ?? targetDef.kinematicConfig.defaultDeg);
      setPatellaSubluxation(0);
      const focusStruct = slide.focusStructure ?? Object.keys(targetDef.structuresInfo)[0] ?? 'Femur';
      setActiveStructure(focusStruct);
      const lm = findDefaultLandmarkForStructure(targetDef, focusStruct);
      setTargetRasOverride(lm.targetRas);
      setTargetBadge(slide.targetBadge ?? lm.label);
      setShowAllLabels(false);
      setMriFocusTrigger((t) => t + 1);
    },
    [jointDef, enableAllStructures, applyQuizQuestion, applySubStep]
  );

  const switchJointAndMode = useCallback(
    (
      nextJointId: JointId,
      nextMode: AppWorkspaceMode,
      options?: {
        moduleId?: string;
        structureId?: StructureId;
        slideId?: string;
        autoPlay?: boolean;
        present?: boolean;
        skipPush?: boolean;
      }
    ) => {
      const targetDef = getJointAtlas(nextJointId);
      const targetDeck = getMasterclassDeck(nextJointId);
      const switchingJoint = nextJointId !== jointId;

      setWorkspaceMode(nextMode);
      if (nextMode === 'anatomy' || nextMode === 'pathology') {
        setLastDualMode(nextMode);
      }

      if (switchingJoint) {
        setJointId(nextJointId);
        setMriOverlayMode('none');
        setLayerMode('multiple');
        setQuizIndex(0);
        setQuizAnswers({});
        setEnabledStructures(new Set(Object.keys(targetDef.structuresInfo)));
        setMriSliceRas(targetDef.defaultMriSliceRas);
        setActiveDemoPresetId(targetDef.patientDemoPresets[0]?.id ?? '');
      }

      const resolvedMod = resolveModuleForJoint(targetDef, nextMode, options?.moduleId);
      const resolvedSlideIdx = options?.slideId
        ? Math.max(0, targetDeck.slides.findIndex((s) => s.id === options.slideId))
        : 0;
      const resolvedSlideId = targetDeck.slides[resolvedSlideIdx]?.id;

      pushRoute(
        nextJointId,
        nextMode,
        resolvedMod.id,
        options?.skipPush,
        nextMode === 'masterclass' ? resolvedSlideId : undefined
      );

      if (nextMode === 'landing' || nextMode === 'module-overview') {
        setIsNarrating(false);
        setMcAutoPlay(false);
        setMcStartPresent(false);
        return;
      }

      if (nextMode === 'masterclass') {
        setMcAutoPlay(Boolean(options?.autoPlay));
        setMcStartPresent(Boolean(options?.present));
        applyMasterclassSlide(targetDeck, resolvedSlideIdx, targetDef);
        return;
      }

      if (nextMode === 'anatomy') {
        enableAllStructures(targetDef);
        const lm = options?.structureId
          ? findDefaultLandmarkForStructure(targetDef, options.structureId)
          : switchingJoint
            ? getFirstLandmark(targetDef)
            : activeLandmark;
        applyAnatomyLandmark(lm, targetDef);
        return;
      }

      if (nextMode === 'pathology') {
        enableAllStructures(targetDef);
        const modToUse =
          !options?.moduleId && !switchingJoint && activeModule.category === 'pathology'
            ? activeModule
            : resolvedMod;
        const stepIdx = !options?.moduleId && !switchingJoint && activeModule.category === 'pathology'
          ? subStepIndex
          : 0;
        applySubStep(modToUse, stepIdx);
        const matchPreset = targetDef.patientDemoPresets.find((p) => p.moduleId === modToUse.id);
        if (matchPreset) setActiveDemoPresetId(matchPreset.id);
        return;
      }

      if (nextMode === 'quiz') {
        enableAllStructures(targetDef);
        applyQuizQuestion(switchingJoint ? 0 : quizIndex, targetDef);
        return;
      }

      if (nextMode === 'fullscreen-3d') {
        enableAllStructures(targetDef);
        const preset = switchingJoint
          ? targetDef.patientDemoPresets[0]
          : targetDef.patientDemoPresets.find((p) => p.moduleId === moduleId) ??
            targetDef.patientDemoPresets[0];
        if (preset) {
          setActiveDemoPresetId(preset.id);
          const pMod = targetDef.modules.find((m) => m.id === preset.moduleId) ?? resolvedMod;
          applySubStep(pMod, preset.subStepIndex);
        } else {
          applyAnatomyLandmark(getFirstLandmark(targetDef), targetDef);
        }
      }
    },
    [
      jointId,
      pushRoute,
      enableAllStructures,
      activeLandmark,
      applyAnatomyLandmark,
      activeModule,
      subStepIndex,
      applySubStep,
      applyQuizQuestion,
      applyMasterclassSlide,
      quizIndex,
      moduleId,
    ]
  );

  const handleSelectMasterclassSlide = useCallback(
    (nextIdx: number) => {
      applyMasterclassSlide(activeDeck, nextIdx, jointDef);
      const nextSlide = activeDeck.slides[nextIdx];
      if (nextSlide) {
        pushRoute(jointId, 'masterclass', undefined, false, nextSlide.id);
      }
    },
    [activeDeck, jointDef, jointId, applyMasterclassSlide, pushRoute]
  );

  const handlePrologueHighlight = useCallback(
    (highlightModId: string, label: string) => {
      const mod = jointDef.modules.find((m) => m.id === highlightModId);
      if (mod) {
        setModuleId(mod.id);
        setSubStepIndex(0);
        setTargetBadge(label);
      }
    },
    [jointDef.modules]
  );

  const handleWorkspaceModeChange = useCallback(
    (mode: AppWorkspaceMode) => {
      switchJointAndMode(jointId, mode);
    },
    [jointId, switchJointAndMode]
  );

  const handleChangeJoint = useCallback(
    (nextJointId: JointId) => {
      const targetMode: AppWorkspaceMode =
        workspaceMode === 'landing' || workspaceMode === 'module-overview'
          ? 'module-overview'
          : workspaceMode;
      switchJointAndMode(nextJointId, targetMode);
    },
    [workspaceMode, switchJointAndMode]
  );

  const launchSubspecialty = useCallback(
    (nextCurriculumId: string, slideId?: string, autoPlay = false, skipPush = false) => {
      const mod = getSubspecialtyModule(nextCurriculumId) ?? SUBSPECIALTY_MODULES[0];
      const idx = slideId ? Math.max(0, mod.slides.findIndex((s) => s.id === slideId)) : 0;
      setCurriculumId(mod.id);
      setSubspecialtySlideIndex(idx);
      setSubspecAutoPlay(autoPlay);
      setWorkspaceMode('subspecialty');
      setIsNarrating(false);
      pushRoute(jointId, 'subspecialty', undefined, skipPush, mod.slides[idx]?.id, mod.id);
    },
    [jointId, pushRoute]
  );

  const handleSelectSubspecialtySlide = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(activeSubspecialty.slides.length - 1, nextIdx));
      setSubspecialtySlideIndex(clamped);
      const nextSlide = activeSubspecialty.slides[clamped];
      if (nextSlide) {
        pushRoute(jointId, 'subspecialty', undefined, false, nextSlide.id, activeSubspecialty.id);
      }
    },
    [activeSubspecialty, jointId, pushRoute]
  );

  const launchStudio3D = useCallback(
    (nextStudioId: StudioKind, typeId?: string, skipPush = false) => {
      const def = getStudio3DDefinition(nextStudioId) ?? STUDIO_3D_CATALOG[0];
      const match = typeId
        ? def.types.find((t) => t.id.toLowerCase() === typeId.toLowerCase()) ?? def.types[0]
        : def.types[0];
      setStudioId(def.id);
      setStudioTypeId(match.id);
      setWorkspaceMode('studio3d');
      setIsNarrating(false);
      pushRoute(jointId, 'studio3d', undefined, skipPush, match.id, def.id);
    },
    [jointId, pushRoute]
  );

  const handleSelectStudioType = useCallback(
    (nextTypeId: string) => {
      setStudioTypeId(nextTypeId);
      pushRoute(jointId, 'studio3d', undefined, false, nextTypeId, activeStudio.id);
    },
    [activeStudio.id, jointId, pushRoute]
  );

  useEffect(() => {
    const onPopState = () => {
      const r = parseRoute(window.location.pathname, window.location.search);
      if (r.mode === 'studio3d' && r.curriculumId) {
        const s = getStudio3DDefinition(r.curriculumId);
        launchStudio3D(s ? s.id : 'schatzker', r.slideParam, true);
        return;
      }
      if (r.mode === 'subspecialty' && r.curriculumId) {
        launchSubspecialty(r.curriculumId, r.slideParam, false, true);
        return;
      }
      switchJointAndMode(r.jointId, r.mode, {
        moduleId: r.moduleParam,
        slideId: r.slideParam,
        skipPush: true,
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [switchJointAndMode, launchSubspecialty, launchStudio3D]);

  const handleJumpFromGuide = useCallback(
    (targetMode: 'anatomy' | 'pathology', targetModId?: ModuleId, targetStruct?: StructureId) => {
      switchJointAndMode(jointId, targetMode, {
        moduleId: targetModId,
        structureId: targetStruct,
      });
    },
    [jointId, switchJointAndMode]
  );

  const handleToggleFullScreen3D = useCallback(() => {
    if (workspaceMode === 'fullscreen-3d') {
      handleWorkspaceModeChange(lastDualMode);
    } else {
      handleWorkspaceModeChange('fullscreen-3d');
    }
  }, [workspaceMode, lastDualMode, handleWorkspaceModeChange]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (workspaceMode === 'masterclass' || workspaceMode === 'subspecialty' || workspaceMode === 'studio3d') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const key = e.key.toLowerCase();
      if (key === 'l' || key === 'h') {
        setShowAllLabels((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [workspaceMode]);

  const handleViewportStructurePick = useCallback(
    (id: StructureId) => {
      setActiveStructure(id);
      setTargetRasOverride(undefined);
      setTargetBadge(undefined);
      if (workspaceMode === 'anatomy') {
        const item = findDefaultLandmarkForStructure(jointDef, id);
        setActiveLandmark(item);
      }
    },
    [workspaceMode, jointDef]
  );

  const handleQuizLocateClick = useCallback(
    (clickedId: StructureId) => {
      if (workspaceMode !== 'quiz' || activeQuiz.kind !== 'locate') return;
      const normalized =
        jointId === 'knee' && activeQuiz.targetStructure === 'Fibula' && clickedId === 'LCL'
          ? 'Fibula'
          : clickedId;
      setQuizAnswers((prev) => ({ ...prev, [activeQuiz.id]: normalized }));
      setActiveStructure(activeQuiz.targetStructure ?? normalized);
    },
    [workspaceMode, activeQuiz, jointId]
  );

  const handleAnswerQuizOption = useCallback(
    (optionId: string) => {
      setQuizAnswers((prev) => ({ ...prev, [activeQuiz.id]: optionId }));
      if (activeQuiz.targetStructure) {
        setActiveStructure(activeQuiz.targetStructure);
      }
    },
    [activeQuiz]
  );

  const effectiveModuleId = workspaceMode === 'quiz' ? activeQuiz.moduleId : activeModule.id;
  const effectiveSubStepId = workspaceMode === 'quiz' ? activeQuiz.id : activeSubStep.id;
  const effectiveTearMorphology =
    workspaceMode === 'quiz'
      ? activeQuiz.meniscalTearMorphology
      : activeSubStep.meniscalTearMorphology;

  const kinematics = useMemo(
    () =>
      computeKneeKinematics(
        flexionDeg,
        effectiveModuleId,
        landmarks?.threeScale ?? 0.04,
        landmarks?.laterality ?? 'Right',
        patellaSubluxation,
        jointId,
        jointDef.kinematicConfig.minDeg,
        jointDef.kinematicConfig.maxDeg
      ),
    [
      flexionDeg,
      effectiveModuleId,
      landmarks?.threeScale,
      landmarks?.laterality,
      patellaSubluxation,
      jointId,
      jointDef.kinematicConfig.minDeg,
      jointDef.kinematicConfig.maxDeg,
    ]
  );

  const isLanding = workspaceMode === 'landing';
  const isModuleOverview = workspaceMode === 'module-overview';
  const isMasterclass = workspaceMode === 'masterclass';
  const isSubspecialty = workspaceMode === 'subspecialty';
  const isStudio3D = workspaceMode === 'studio3d';
  const isGuidePage = workspaceMode === 'report-guide';
  const isWorkstationHidden =
    isLanding || isModuleOverview || isMasterclass || isSubspecialty || isStudio3D || isGuidePage;
  const isFullScreen3D = workspaceMode === 'fullscreen-3d';
  const hasLeftSidebar =
    workspaceMode === 'anatomy' || workspaceMode === 'pathology' || workspaceMode === 'quiz';
  const xrayBones = viewMode === 'joint-interior';
  const activeMcSlide = activeDeck.slides[masterclassSlideIndex] ?? activeDeck.slides[0];
  const mcShowMri = isMasterclass && activeMcSlide.kind !== 'prologue' && activeMcSlide.kind !== 'report';

  // Ensure direct deep-links to /learn/<joint>/<slide> hydrate 3D & MRI state immediately
  const hydratedDeepLinkRef = useRef(false);
  useEffect(() => {
    if (hydratedDeepLinkRef.current) return;
    hydratedDeepLinkRef.current = true;
    if (initialRoute.mode === 'masterclass') {
      applyMasterclassSlide(activeDeck, masterclassSlideIndex, jointDef);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="atlas-shell">
      {!isMasterclass && !isSubspecialty && !isStudio3D && (
        <TopModuleBar
          activeJoint={jointDef}
          joints={ALL_JOINT_ATLASES}
          onChangeJoint={handleChangeJoint}
          workspaceMode={workspaceMode}
          onChangeWorkspaceMode={handleWorkspaceModeChange}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'darkroom' ? 'monograph' : 'darkroom'))}
          onOpenSearch={() => setSearchOpen(true)}
          onJumpSection={(sectionId) =>
            document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
          }
        />
      )}

      {isLanding && (
        <main className="atlas-stage-layout full-width">
          <LandingHomePage
            joints={ALL_JOINT_ATLASES}
            searchOpen={searchOpen}
            onSetSearchOpen={setSearchOpen}
            onLaunchJointMode={(targetJoint, targetMode, opts) =>
              switchJointAndMode(targetJoint, targetMode, opts)
            }
            onLaunchSubspecialty={(currId, slideId, autoPlay) =>
              launchSubspecialty(currId, slideId, autoPlay)
            }
            onLaunchStudio3D={(sId, tId) => launchStudio3D(sId, tId)}
          />
        </main>
      )}

      {isStudio3D && (
        <Studio3DWorkspace
          studioDef={activeStudio}
          activeTypeId={studioTypeId}
          onSelectType={handleSelectStudioType}
          onSwitchStudio={(nextS) => launchStudio3D(nextS)}
          onExitToLibrary={() => switchJointAndMode(jointId, 'landing')}
        />
      )}

      {isSubspecialty && (
        <SubspecialtyModulePlayer
          moduleDef={activeSubspecialty}
          systemMeta={getOrganSystemMeta(activeSubspecialty.organSystem)}
          slideIndex={subspecialtySlideIndex}
          onSelectSlide={handleSelectSubspecialtySlide}
          onExitToLibrary={() => switchJointAndMode(jointId, 'landing')}
          onLaunch3DShoulder={() =>
            switchJointAndMode('shoulder', 'pathology', { moduleId: 'bankart-hill-sachs' })
          }
          autoPlayOnMount={subspecAutoPlay}
        />
      )}

      {isModuleOverview && (
        <main className="atlas-stage-layout full-width">
          <ModuleOverviewPage
            jointDef={jointDef}
            onBackToLibrary={() => switchJointAndMode(jointId, 'landing')}
            onStartModule={(opts) =>
              switchJointAndMode(jointId, 'masterclass', {
                slideId: opts?.slideId,
                autoPlay: opts?.autoPlay,
                present: opts?.present,
              })
            }
            onOpenWorkstation={() => switchJointAndMode(jointId, 'anatomy')}
          />
        </main>
      )}

      {isMasterclass && (
        <MasterclassPlayer
          jointDef={jointDef}
          deck={activeDeck}
          slideIndex={masterclassSlideIndex}
          onSelectSlide={handleSelectMasterclassSlide}
          onExitToOverview={() => switchJointAndMode(jointId, 'module-overview')}
          onOpenClassicWorkstation={() => switchJointAndMode(jointId, 'report-guide')}
          autoPlayOnMount={mcAutoPlay}
          startPresentOnMount={mcStartPresent}
          showAllLabels={showAllLabels}
          onToggleAllLabels={() => setShowAllLabels((v) => !v)}
          stageFocus={mcStageFocus}
          onChangeStageFocus={setMcStageFocus}
          isNarrating={isNarrating}
          onNarratingChange={setIsNarrating}
          enabledStructures={enabledStructures}
          layerMode={layerMode}
          onChangeLayerMode={setLayerMode}
          onToggleStructure={handleToggleStructure}
          onToggleLayerGroup={(grp) => handleToggleLayerGroup(grp)}
          onEnableAllStructures={() => enableAllStructures(jointDef)}
          quizQuestions={jointDef.quizQuestions}
          quizIndex={quizIndex}
          quizAnswers={quizAnswers}
          onSelectQuizQuestion={(idx) => applyQuizQuestion(idx, jointDef)}
          onAnswerQuiz={handleAnswerQuizOption}
          onResetQuiz={() => setQuizAnswers({})}
          onPrologueHighlightChange={handlePrologueHighlight}
        >
          <div
            className={`viewports-split mc-viewports-split ${
              !mcShowMri || mcStageFocus === '3d'
                ? 'single-3d-fill'
                : mcStageFocus === 'mri'
                  ? 'single-mri-fill'
                  : activeMcSlide.pathologyCaseImage && !mcCompareNormal
                    ? 'is-pathology-ratio'
                    : ''
            }`}
          >
            {mcStageFocus !== 'mri' && (
              <KneeSpecimen3D
                jointDef={jointDef}
                landmarks={landmarks}
                moduleId={effectiveModuleId}
                subStepId={effectiveSubStepId}
                meniscalTearMorphology={effectiveTearMorphology}
                targetRasOverride={targetRasOverride}
                targetBadge={targetBadge}
                viewMode={viewMode}
                onChangeViewMode={setViewMode}
                visibility={BASE_VISIBILITY}
                enabledStructures={enabledStructures}
                paused={activeMcSlide.kind === 'report'}
                cameraPreset={cameraPreset}
                cameraDistanceScale={cameraDistanceScale}
                cameraTrigger={cameraTrigger}
                onSelectCameraPreset={(preset) => {
                  setCameraPreset(preset);
                  setCameraDistanceScale(1.05);
                  setCameraTrigger((t) => t + 1);
                }}
                activeStructure={activeStructure}
                onSelectStructure={handleViewportStructurePick}
                flexionDeg={flexionDeg}
                kinematics={kinematics}
                showAllLabels={showAllLabels}
                onToggleAllLabels={() => setShowAllLabels((v) => !v)}
                showSlicePlane={showSlicePlane}
                onToggleSlicePlane={() => setShowSlicePlane((v) => !v)}
                mriSliceRas={mriSliceRas}
                mriPlane={mriPlane}
                theme={theme}
                hideLabels={activeMcSlide.kind === 'prologue' || (activeMcSlide.kind === 'quiz' && quizHideTarget)}
                autoOrbit={activeMcSlide.kind === 'prologue' || isNarrating}
                compactChrome
                spotlightActive={activeMcSlide.kind === 'anatomy' || activeMcSlide.kind === 'pathology'}
                onQuizStructureClick={handleQuizLocateClick}
              />
            )}

            {mcShowMri && mcStageFocus !== '3d' && (
              <div className="mri-pane-slot">
                {activeMcSlide.pathologyCaseImage && !mcCompareNormal ? (
                  <PathologyCaseMriPanel
                    imageSrc={activeMcSlide.pathologyCaseImage}
                    title={activeMcSlide.pathologyCaseTitle ?? activeMcSlide.title}
                    caption={activeMcSlide.pathologyCaseCaption ?? activeMcSlide.pearl}
                    onToggleCompareNormal={() => setMcCompareNormal(true)}
                  />
                ) : (
                  <div className="mc-mri-compare-wrap">
                    {activeMcSlide.pathologyCaseImage && (
                      <div className="mc-compare-banner">
                        <span>Comparing against Normal 3.0T Reference Stack</span>
                        <button
                          type="button"
                          className="mc-top-btn is-gold-active"
                          onClick={() => setMcCompareNormal(false)}
                        >
                          Back to Pathology MRI
                        </button>
                      </div>
                    )}
                    <ClinicalStackMriViewer
                      jointDef={jointDef}
                      planeMode={mriPlane}
                      contrastPreset={mriContrast}
                      activeStructure={activeStructure}
                      enabledStructures={enabledStructures}
                      showAllLabels={showAllLabels}
                      onToggleAllLabels={() => setShowAllLabels((v) => !v)}
                      isPathologyMode={activeMcSlide.kind === 'pathology'}
                      targetBadge={targetBadge}
                      hideLabels={activeMcSlide.kind === 'quiz' && quizHideTarget}
                      focusTrigger={mriFocusTrigger}
                      hidden={false}
                      isNarrating={isNarrating}
                      compactChrome
                      onSelectStructure={handleViewportStructurePick}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </MasterclassPlayer>
      )}

      {isGuidePage && (
        <main className="atlas-stage-layout full-width">
          <MriReportingGuidePage jointDef={jointDef} onJumpToModule={handleJumpFromGuide} />
        </main>
      )}

      {/* Persistent Zero-Lag WebGL Stage (classic workstation routes) */}
      {!isMasterclass && (
        <main
          className={`atlas-stage-layout workstation-persistent ${
            workspaceMode === 'pathology'
              ? 'with-pathology-sidebar'
              : hasLeftSidebar
                ? 'with-left-sidebar'
                : 'full-width'
          } ${isWorkstationHidden ? 'is-hidden' : ''}`}
        >
        {workspaceMode === 'anatomy' && (
          <AnatomySidebar
            jointDef={jointDef}
            activeLandmark={activeLandmark}
            activeStructure={activeStructure}
            onSelectLandmark={(lm) => applyAnatomyLandmark(lm, jointDef)}
            enabledStructures={enabledStructures}
            layerMode={layerMode}
            onChangeLayerMode={setLayerMode}
            onToggleStructure={handleToggleStructure}
            onToggleLayerGroup={handleToggleLayerGroup}
            onIsolateStructure={handleIsolateStructure}
            onEnableAllStructures={() => enableAllStructures(jointDef)}
            xrayBones={xrayBones}
            onToggleXrayBones={() =>
              setViewMode((v) => (v === 'joint-interior' ? 'solid' : 'joint-interior'))
            }
            showAllLabels={showAllLabels}
            onToggleAllLabels={() => setShowAllLabels((v) => !v)}
            mriOverlayMode={mriOverlayMode}
            onChangeMriOverlayMode={setMriOverlayMode}
          />
        )}

        {workspaceMode === 'pathology' && (
          <PathologySidebar
            jointDef={jointDef}
            activeModuleId={activeModule.id}
            subStepIndex={subStepIndex}
            onSelectModule={handleSelectPathologyModule}
            onSelectSubStep={(idx) => applySubStep(activeModule, idx)}
            flexionDeg={flexionDeg}
            onChangeFlexionDeg={setFlexionDeg}
            patellaSubluxation={patellaSubluxation}
            onChangePatellaSubluxation={setPatellaSubluxation}
            onOpenReportGuide={() => handleWorkspaceModeChange('report-guide')}
          />
        )}

        {workspaceMode === 'quiz' && (
          <EditorialGuidePanel
            quizQuestions={jointDef.quizQuestions}
            quizQuestion={activeQuiz}
            quizIndex={quizIndex}
            quizAnswers={quizAnswers}
            onSelectQuizQuestion={(idx) => applyQuizQuestion(idx, jointDef)}
            onAnswerQuiz={handleAnswerQuizOption}
            onResetQuiz={() => setQuizAnswers({})}
          />
        )}

        <div
          ref={fsHostRef}
          className={`viewports-split ${isFullScreen3D ? 'single-3d-fill' : ''}`}
        >
          <KneeSpecimen3D
            jointDef={jointDef}
            landmarks={landmarks}
            moduleId={effectiveModuleId}
            subStepId={effectiveSubStepId}
            meniscalTearMorphology={effectiveTearMorphology}
            targetRasOverride={targetRasOverride}
            targetBadge={targetBadge}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            visibility={BASE_VISIBILITY}
            enabledStructures={enabledStructures}
            paused={isWorkstationHidden}
            cameraPreset={cameraPreset}
            cameraDistanceScale={cameraDistanceScale}
            cameraTrigger={cameraTrigger}
            onSelectCameraPreset={(preset) => {
              setCameraPreset(preset);
              setCameraDistanceScale(1.05);
              setCameraTrigger((t) => t + 1);
            }}
            activeStructure={activeStructure}
            onSelectStructure={handleViewportStructurePick}
            flexionDeg={flexionDeg}
            kinematics={kinematics}
            showAllLabels={showAllLabels}
            onToggleAllLabels={() => setShowAllLabels((v) => !v)}
            showSlicePlane={showSlicePlane}
            onToggleSlicePlane={() => setShowSlicePlane((v) => !v)}
            mriSliceRas={mriSliceRas}
            mriPlane={mriPlane}
            theme={theme}
            hideLabels={quizHideTarget || (isFullScreen3D && hideFull3DPins)}
            isFullScreenPage={isFullScreen3D}
            onToggleFullScreenPage={handleToggleFullScreen3D}
            onQuizStructureClick={handleQuizLocateClick}
          />

          <div className={`mri-pane-slot ${isFullScreen3D ? 'is-hidden' : ''}`}>
            <ClinicalStackMriViewer
              jointDef={jointDef}
              planeMode={mriPlane}
              contrastPreset={mriContrast}
              activeStructure={activeStructure}
              enabledStructures={enabledStructures}
              showAllLabels={showAllLabels}
              onToggleAllLabels={() => setShowAllLabels((v) => !v)}
              isPathologyMode={workspaceMode === 'pathology'}
              targetBadge={targetBadge}
              hideLabels={quizHideTarget}
              focusTrigger={mriFocusTrigger}
              hidden={isWorkstationHidden || isFullScreen3D}
              onSelectStructure={handleViewportStructurePick}
            />
          </div>

          {isFullScreen3D && (
            <FullScreen3DOverlay
              jointDef={jointDef}
              hostElement={fsHostRef.current}
              activePresetId={activeDemoPresetId}
              onSelectPreset={handleSelectPatientPreset}
              moduleId={activeModule.id}
              flexionDeg={flexionDeg}
              onChangeFlexionDeg={setFlexionDeg}
              patellaSubluxation={patellaSubluxation}
              onChangePatellaSubluxation={setPatellaSubluxation}
              enabledStructures={enabledStructures}
              layerMode={layerMode}
              onChangeLayerMode={setLayerMode}
              onToggleStructure={handleToggleStructure}
              onToggleLayerGroup={handleToggleLayerGroup}
              onEnableAllStructures={() => enableAllStructures(jointDef)}
              hideLabels={hideFull3DPins}
              onToggleHideLabels={() => setHideFull3DPins((v) => !v)}
              showAllLabels={showAllLabels}
              onToggleAllLabels={() => setShowAllLabels((v) => !v)}
            />
          )}
        </div>
      </main>
      )}
    </div>
  );
}

export default App;
