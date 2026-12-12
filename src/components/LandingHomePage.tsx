import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import type { StudioKind } from '../core/studio3d/studioSceneBuilder';
import { getMasterclassDeck } from '../data/masterclassDecks';
import { STUDIO_3D_CATALOG } from '../data/studio3dCatalog';
import {
  ORGAN_SYSTEMS,
  SUBSPECIALTY_MODULES,
  getOrganSystemMeta,
} from '../data/subspecialtyCurriculum';
import type {
  AppWorkspaceMode,
  JointAtlasDefinition,
  JointId,
  ModalityTag,
  OrganSystemId,
  StructureId,
} from '../types/atlas';

interface LandingHomePageProps {
  joints: JointAtlasDefinition[];
  searchOpen: boolean;
  onSetSearchOpen: (open: boolean) => void;
  onLaunchJointMode: (
    jointId: JointId,
    mode: Exclude<AppWorkspaceMode, 'landing'>,
    options?: {
      moduleId?: string;
      structureId?: StructureId;
      chapterId?: string;
      slideId?: string;
      autoPlay?: boolean;
    }
  ) => void;
  onLaunchSubspecialty: (curriculumId: string, slideId?: string, autoPlay?: boolean) => void;
  onLaunchStudio3D: (studioId: StudioKind, typeId?: string) => void;
}

interface PaletteEntry {
  key: string;
  category: string;
  title: string;
  subtitle: string;
  onSelect: () => void;
}

const ALL_MODALITIES: ModalityTag[] = ['MRI', 'CT', 'CTA', 'HRCT', 'X-Ray', 'Ultrasound'];

const STUDIO_SHORT_CATEGORY: Record<StudioKind, string> = {
  schatzker: 'PROXIMAL TIBIA · 6 TYPES',
  'weber-ankle': 'ANKLE MORTISE · 4 TYPES',
  'shoulder-instability': 'GLENOHUMERAL · 13 PATTERNS',
  'hip-fai': 'HIP FAI & LABRUM · 8 PATTERNS',
  'knee-meniscus': 'MENISCUS & CRUCIATE · 8 PATTERNS',
  'wrist-tfcc': 'CARPUS & TFCC · 7 PATTERNS',
  'lumbar-spine': 'LUMBAR SPINE · 8 PATTERNS',
  'pelvis-acetabulum': 'PELVIC RING & ACETABULUM · 8 PATTERNS',
  'aortic-vascular': 'THORACIC AORTA & PE · 7 PATTERNS',
  'renal-bosniak': 'KIDNEY & BOSNIAK · 7 PATTERNS',
  'liver-lirads': 'COUINAUD & LI-RADS · 7 PATTERNS',
  'headneck-spaces': 'DEEP NECK SPACES · 7 PATTERNS',
  'neuro-dementia': 'NEURODEGENERATION · 7 PATTERNS',
  'neuro-leukodystrophy': 'WHITE MATTER · 5 PATTERNS',
  'neuro-hiv-cns': 'CNS INFECTION · 6 PATTERNS',
  'neuro-vascular': 'STROKE & HEMORRHAGE · 8 PATTERNS',
};

const STUDIO_CONCISE_SCOPE: Record<StudioKind, string> = {
  schatzker: 'Sculpted plateau depression, condylar splits, and dissociation.',
  'weber-ankle': 'Fibular fracture levels and syndesmotic mortise stability.',
  'shoulder-instability': 'Labral clock tears, HAGL, and carved Hill-Sachs defects.',
  'hip-fai': 'Cam & Pincer impingement, labral tears, delamination, and AVN collapse.',
  'knee-meniscus': 'Bucket-handle, posterior root avulsion, radial, ramp, and discoid tears.',
  'wrist-tfcc': 'Palmer TFCC foveal tears, SLIL DISI, scaphoid waist AVN, and perilunate.',
  'lumbar-spine': 'L4–L5 disc herniation, nerve root zones, pars defect, and burst TLICS.',
  'pelvis-acetabulum': 'Young-Burgess APC I–III, LC I–II crescent, vertical shear, and posterior wall.',
  'aortic-vascular': 'Open-window Stanford A/B dissection, IMH, PAU, and saddle PE RV strain.',
  'renal-bosniak': 'Coronal hemisected Bosniak I–IV cysts, clear-cell RCC T3a thrombus, and AML.',
  'liver-lirads': 'Translucent liver capsule with portal planes, HCC, cholangiocarcinoma, and TIV.',
  'headneck-spaces': 'Open-axial PPS fat compass, Lyre sign CBT, schwannoma, RPA, and parotid.',
  'neuro-dementia': '66-structure glass cortex with hippocampal and ventricular morphs.',
  'neuro-leukodystrophy': '3D white matter gradients across X-ALD, MLD, Canavan, and ADLD.',
  'neuro-hiv-cns': 'Spatial differentiation of immunocompromised CNS lesions.',
  'neuro-vascular': 'Circle of Willis M1 ASPECTS, watershed, EDH vs SDH sutures, SAH, ICH, and CVST.',
};

type StudioFilterId = 'all' | 'msk' | 'cardiac' | 'abdomen' | 'head-neck' | 'neuro';

const STUDIO_FILTER_TABS: readonly { id: StudioFilterId; label: string }[] = [
  { id: 'all', label: `All (${STUDIO_3D_CATALOG.length})` },
  { id: 'msk', label: 'MSK & Spine' },
  { id: 'cardiac', label: 'Cardiac & Vascular' },
  { id: 'abdomen', label: 'Abdomen' },
  { id: 'head-neck', label: 'Head & Neck' },
  { id: 'neuro', label: 'Neuro' },
];

export function LandingHomePage({
  joints,
  searchOpen,
  onSetSearchOpen,
  onLaunchJointMode,
  onLaunchSubspecialty,
  onLaunchStudio3D,
}: LandingHomePageProps) {
  const [selectedStudioSystem, setSelectedStudioSystem] = useState<StudioFilterId>('all');
  const [selectedSystem, setSelectedSystem] = useState<'all' | OrganSystemId>('all');
  const [selectedModality, setSelectedModality] = useState<'all' | ModalityTag>('all');
  const [query, setQuery] = useState('');
  const [activeCmdIdx, setActiveCmdIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const paletteEntries = useMemo<PaletteEntry[]>(() => {
    const items: PaletteEntry[] = [];

    for (const studio of STUDIO_3D_CATALOG) {
      const fullTitle = `${studio.titlePrefix}${studio.titleItalic}`;
      items.push({
        key: `studio-${studio.id}`,
        category: '3D Studio',
        title: fullTitle,
        subtitle: STUDIO_CONCISE_SCOPE[studio.id] ?? studio.tagline,
        onSelect: () => onLaunchStudio3D(studio.id, studio.types[1]?.id ?? studio.types[0].id),
      });
    }

    for (const joint of joints) {
      const deck = getMasterclassDeck(joint.id);
      const deckTitle = `${deck.titlePrefix}${deck.titleItalic}`;
      items.push({
        key: `joint-${joint.id}`,
        category: `MSK · ${joint.shortName}`,
        title: deckTitle,
        subtitle: deck.subtitle,
        onSelect: () => onLaunchJointMode(joint.id, 'module-overview'),
      });
      for (const m of joint.modules) {
        if (m.category !== 'pathology') continue;
        items.push({
          key: `path-${joint.id}-${m.id}`,
          category: `${joint.shortName} Pathology`,
          title: m.title,
          subtitle: m.diagnosticSign,
          onSelect: () => onLaunchJointMode(joint.id, 'pathology', { moduleId: m.id }),
        });
      }
    }

    for (const mod of SUBSPECIALTY_MODULES) {
      const sys = getOrganSystemMeta(mod.organSystem);
      items.push({
        key: `sub-${mod.id}`,
        category: `${sys.shortLabel} · ${mod.modalities[0]}`,
        title: `${mod.titlePrefix}${mod.titleItalic}`,
        subtitle: mod.subtitle,
        onSelect: () => onLaunchSubspecialty(mod.id),
      });
    }

    return items;
  }, [joints, onLaunchJointMode, onLaunchStudio3D, onLaunchSubspecialty]);

  const filteredPalette = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return paletteEntries.slice(0, 10);
    return paletteEntries
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [paletteEntries, query]);

  const closePalette = () => {
    setQuery('');
    setActiveCmdIdx(0);
    onSetSearchOpen(false);
  };

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (searchOpen) {
          setQuery('');
          setActiveCmdIdx(0);
          onSetSearchOpen(false);
        } else {
          onSetSearchOpen(true);
        }
        return;
      }
      if (!inInput && e.key === '/' && !searchOpen) {
        e.preventDefault();
        onSetSearchOpen(true);
        return;
      }
      if (!searchOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        setQuery('');
        setActiveCmdIdx(0);
        onSetSearchOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveCmdIdx((i) => Math.min(filteredPalette.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveCmdIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filteredPalette[activeCmdIdx]) {
        e.preventDefault();
        const chosen = filteredPalette[activeCmdIdx];
        setQuery('');
        setActiveCmdIdx(0);
        onSetSearchOpen(false);
        chosen.onSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, onSetSearchOpen, filteredPalette, activeCmdIdx]);

  const filteredStudios = useMemo(() => {
    if (selectedStudioSystem === 'all') return STUDIO_3D_CATALOG;
    return STUDIO_3D_CATALOG.filter((studio) => studio.organSystem === selectedStudioSystem);
  }, [selectedStudioSystem]);

  const showInteractiveMskJoints =
    (selectedSystem === 'all' || selectedSystem === 'msk') &&
    (selectedModality === 'all' || selectedModality === 'MRI');

  const filteredSubspecialty = useMemo(() => {
    return SUBSPECIALTY_MODULES.filter((mod) => {
      if (selectedSystem !== 'all' && mod.organSystem !== selectedSystem) return false;
      if (selectedModality !== 'all' && !mod.modalities.includes(selectedModality)) return false;
      return true;
    });
  }, [selectedSystem, selectedModality]);

  const scrollToCurriculum = () => {
    document.getElementById('atlas-curriculum-gallery')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="v2-home">
      <div className="v2-container">
        {/* Centered Symmetrical Hero */}
        <header className="v2-hero">
          <p className="v2-eyebrow">Radiology Darkroom · 10 Organ Systems</p>
          <h1 className="v2-hero-title">
            First Principles <em>to</em>
            <br />
            Consultant Mastery
          </h1>
          <p className="v2-hero-lead">
            Sculpted 3D anatomical dissections paired with real 3.0T MRI stacks and narrated
            multi-modality curricula across every core radiology subspecialty.
          </p>
          <div className="v2-hero-actions">
            <button
              type="button"
              className="v2-btn-primary"
              onClick={() => onLaunchStudio3D('schatzker', 'II')}
            >
              <span>Open 3D Studio</span>
              <ArrowRight size={15} />
            </button>
            <button type="button" className="v2-btn-outline" onClick={scrollToCurriculum}>
              <span>Browse Curriculum</span>
            </button>
          </div>
        </header>

        {/* Section 1: Symmetrical 3-Column Interactive 3D Studios (16 Studios across MSK/Spine, Cardiac/Vascular, Abdomen, Head & Neck & Neuro) */}
        <section id="studios-3d" className="v2-section" aria-labelledby="v2-studios-heading">
          <div className="v2-section-head">
            <p className="v2-eyebrow">Interactive 3D Studios</p>
            <h2 id="v2-studios-heading" className="v2-section-title">
              Sculpted Pathology &amp; <em>Glass Brain</em>
            </h2>
          </div>

          {/* Calm Underlined Organ-System Filter Strip */}
          <div
            className="v2-tabs-bar"
            role="tablist"
            aria-label="Filter 3D studios by organ system"
            style={{ marginBottom: '24px' }}
          >
            {STUDIO_FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selectedStudioSystem === tab.id}
                className={`v2-tab ${selectedStudioSystem === tab.id ? 'is-active' : ''}`}
                onClick={() => setSelectedStudioSystem(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="v2-grid-3">
            {filteredStudios.map((studio) => {
              const defaultType = studio.types[1]?.id ?? studio.types[0].id;
              return (
                <article
                  key={studio.id}
                  role="link"
                  tabIndex={0}
                  className="v2-studio-card"
                  onClick={() => onLaunchStudio3D(studio.id, defaultType)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onLaunchStudio3D(studio.id, defaultType);
                    }
                  }}
                >
                  <div className="v2-studio-frame">
                    <img
                      src={studio.realCaseImage}
                      alt={`${studio.titlePrefix}${studio.titleItalic}`}
                      loading="lazy"
                    />
                  </div>
                  <div className="v2-studio-body">
                    <span className="v2-cat-label">{STUDIO_SHORT_CATEGORY[studio.id]}</span>
                    <h3 className="v2-card-title">
                      {studio.titlePrefix}
                      <em>{studio.titleItalic}</em>
                    </h3>
                    <p className="v2-card-sub">{STUDIO_CONCISE_SCOPE[studio.id]}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Section 2: Clean Tabbed Clinical Curriculum Index */}
        <section
          id="atlas-curriculum-gallery"
          className="v2-section"
          aria-labelledby="v2-curriculum-heading"
        >
          <div className="v2-section-head">
            <p className="v2-eyebrow">Clinical Curriculum</p>
            <h2 id="v2-curriculum-heading" className="v2-section-title">
              Ten Organ Systems — <em>Narrated Masterclasses</em>
            </h2>
          </div>

          {/* Underlined Organ-System Tabs */}
          <div className="v2-tabs-bar" role="tablist" aria-label="Filter by organ system">
            <button
              type="button"
              role="tab"
              aria-selected={selectedSystem === 'all'}
              className={`v2-tab ${selectedSystem === 'all' ? 'is-active' : ''}`}
              onClick={() => setSelectedSystem('all')}
            >
              All Systems
            </button>
            {ORGAN_SYSTEMS.map((sys) => (
              <button
                key={sys.id}
                type="button"
                role="tab"
                aria-selected={selectedSystem === sys.id}
                className={`v2-tab ${selectedSystem === sys.id ? 'is-active' : ''}`}
                onClick={() => setSelectedSystem(sys.id)}
              >
                {sys.shortLabel}
              </button>
            ))}
          </div>

          {/* Subtle Inline Modality Filter */}
          <div className="v2-modality-row" aria-label="Filter by imaging modality">
            <span className="v2-modality-prefix">Modality</span>
            <button
              type="button"
              className={`v2-mod-link ${selectedModality === 'all' ? 'is-active' : ''}`}
              onClick={() => setSelectedModality('all')}
            >
              All
            </button>
            {ALL_MODALITIES.map((mod) => (
              <button
                key={mod}
                type="button"
                className={`v2-mod-link ${selectedModality === mod ? 'is-active' : ''}`}
                onClick={() => setSelectedModality(mod)}
              >
                {mod}
              </button>
            ))}
          </div>

          {/* Symmetrical 2-Column Curriculum Grid */}
          <div className="v2-grid-2">
            {showInteractiveMskJoints &&
              joints.map((joint) => {
                const deck = getMasterclassDeck(joint.id);
                const deckTitle = `${deck.titlePrefix}${deck.titleItalic}`;
                return (
                  <article
                    key={joint.id}
                    role="link"
                    tabIndex={0}
                    aria-label={`Open ${deckTitle} (${joint.shortName}) module`}
                    className="v2-curriculum-card"
                    onClick={() => onLaunchJointMode(joint.id, 'module-overview')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onLaunchJointMode(joint.id, 'module-overview');
                      }
                    }}
                  >
                    <div className="v2-curriculum-thumb">
                      <img
                        src={joint.previewPlateSrc}
                        alt={`${joint.shortName} 3T MRI`}
                        loading="lazy"
                      />
                    </div>
                    <div className="v2-curriculum-meta">
                      <span className="v2-cat-label">MSK · 3.0T MRI</span>
                      <h3 className="v2-curriculum-title">
                        {deck.titlePrefix}
                        <em>{deck.titleItalic}</em>
                      </h3>
                      <p className="v2-card-sub">{deck.subtitle}</p>
                    </div>
                  </article>
                );
              })}

            {filteredSubspecialty.map((mod) => {
              const fullTitle = `${mod.titlePrefix}${mod.titleItalic}`;
              const sys = getOrganSystemMeta(mod.organSystem);
              return (
                <article
                  key={mod.id}
                  role="link"
                  tabIndex={0}
                  aria-label={`Open ${fullTitle} module`}
                  className="v2-curriculum-card"
                  onClick={() => onLaunchSubspecialty(mod.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onLaunchSubspecialty(mod.id);
                    }
                  }}
                >
                  <div className="v2-curriculum-thumb">
                    <img src={mod.coverImage} alt={fullTitle} loading="lazy" />
                  </div>
                  <div className="v2-curriculum-meta">
                    <span className="v2-cat-label">
                      {sys.shortLabel} · {mod.modalities[0]}
                    </span>
                    <h3 className="v2-curriculum-title">
                      {mod.titlePrefix}
                      <em>{mod.titleItalic}</em>
                    </h3>
                    <p className="v2-card-sub">{mod.subtitle}</p>
                  </div>
                </article>
              );
            })}
          </div>

          {!showInteractiveMskJoints && filteredSubspecialty.length === 0 && (
            <div className="v2-empty-state">
              <p>No modules match this organ system and modality filter.</p>
              <button
                type="button"
                className="v2-btn-outline"
                onClick={() => {
                  setSelectedSystem('all');
                  setSelectedModality('all');
                }}
              >
                Reset Filters
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Command Palette Search Modal (Cmd+K / /) */}
      {searchOpen && (
        <div
          className="v2-cmd-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Search atlas"
          onClick={(e) => {
            if (e.target === e.currentTarget) closePalette();
          }}
        >
          <div className="v2-cmd-dialog">
            <div className="v2-cmd-input-row">
              <Search size={15} />
              <input
                ref={inputRef}
                type="search"
                className="v2-cmd-input"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveCmdIdx(0);
                }}
                placeholder="Search Schatzker, Hill-Sachs, NPH, ASPECTS, LI-RADS, ATFL…"
                aria-label="Search modules and 3D studios"
              />
              <button
                type="button"
                className="v2-icon-btn"
                onClick={closePalette}
                aria-label="Close search"
              >
                <X size={15} />
              </button>
            </div>
            <div className="v2-cmd-list">
              {filteredPalette.length === 0 ? (
                <div className="v2-cmd-empty">No matching studios or modules found.</div>
              ) : (
                filteredPalette.map((item, idx) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`v2-cmd-item ${idx === activeCmdIdx ? 'is-selected' : ''}`}
                    onMouseEnter={() => setActiveCmdIdx(idx)}
                    onClick={() => {
                      closePalette();
                      item.onSelect();
                    }}
                  >
                    <div className="v2-cmd-item-head">
                      <span className="v2-cmd-item-title">{item.title}</span>
                      <span className="v2-cmd-item-cat">{item.category}</span>
                    </div>
                    <span className="v2-cmd-item-sub">{item.subtitle}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
