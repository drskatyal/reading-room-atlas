import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Box,
  Headphones,
  Layers2,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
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

interface QuickIndexItem {
  key: string;
  kind: 'joint' | 'subspecialty';
  jointId?: JointId;
  curriculumId?: string;
  systemLabel: string;
  badge: string;
  title: string;
  subtitle: string;
  launchMode?: 'module-overview' | 'pathology' | 'report-guide';
  moduleId?: string;
  chapterId?: string;
}

const ALL_MODALITIES: ModalityTag[] = ['MRI', 'CT', 'CTA', 'HRCT', 'X-Ray', 'Ultrasound'];

export function LandingHomePage({
  joints,
  onLaunchJointMode,
  onLaunchSubspecialty,
  onLaunchStudio3D,
}: LandingHomePageProps) {
  const [query, setQuery] = useState('');
  const [selectedSystem, setSelectedSystem] = useState<'all' | OrganSystemId>('all');
  const [selectedModality, setSelectedModality] = useState<'all' | ModalityTag>('all');

  const totalOpenModules = joints.length + SUBSPECIALTY_MODULES.length;

  const quickIndex = useMemo<QuickIndexItem[]>(() => {
    const items: QuickIndexItem[] = [];
    for (const mod of SUBSPECIALTY_MODULES) {
      const sys = getOrganSystemMeta(mod.organSystem);
      items.push({
        key: `sub-${mod.id}`,
        kind: 'subspecialty',
        curriculumId: mod.id,
        systemLabel: sys.shortLabel,
        badge: mod.modalities.join(' · '),
        title: `${mod.titlePrefix}${mod.titleItalic}`,
        subtitle: mod.subtitle,
      });
    }
    for (const j of joints) {
      const deck = getMasterclassDeck(j.id);
      const deckTitle = `${deck.titlePrefix}${deck.titleItalic}`;
      for (const m of j.modules) {
        if (m.category !== 'pathology') continue;
        items.push({
          key: `${j.id}-path-${m.id}`,
          kind: 'joint',
          jointId: j.id,
          systemLabel: deckTitle,
          badge: 'MSK 3T Pathology',
          title: m.title,
          subtitle: m.diagnosticSign,
          launchMode: 'pathology',
          moduleId: m.id,
        });
      }
      for (const ch of j.reportGuide.chapters) {
        items.push({
          key: `${j.id}-guide-${ch.id}`,
          kind: 'joint',
          jointId: j.id,
          systemLabel: deckTitle,
          badge: 'Reporting',
          title: `${ch.number}. ${ch.title}`,
          subtitle: ch.lead,
          launchMode: 'report-guide',
          chapterId: ch.id,
        });
      }
    }
    return items;
  }, [joints]);

  const filteredQuick = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return quickIndex
      .filter(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          it.subtitle.toLowerCase().includes(q) ||
          it.systemLabel.toLowerCase().includes(q) ||
          it.badge.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [quickIndex, query]);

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

  const countForSystem = (sysId: OrganSystemId) => {
    const base = SUBSPECIALTY_MODULES.filter((m) => m.organSystem === sysId).length;
    return sysId === 'msk' ? base + joints.length : base;
  };

  const scrollToLibrary = () => {
    document.getElementById('atlas-curriculum-gallery')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="mc-landing-page">
      <div className="mc-landing-grid-bg" aria-hidden="true" />

      <div className="mc-landing-container">
        {/* Museum Editorial Hero */}
        <header className="mc-hero">
          <div className="mc-hero-copy">
            <span className="mc-eyebrow">MULTI-MODALITY RADIOLOGY ATLAS · 10 ORGAN SYSTEMS</span>
            <h1 className="mc-hero-display">
              First Principles <em>to</em>
              <br />
              Consultant Mastery
            </h1>
            <p className="mc-hero-lead">
              Narrated interactive masterclasses uniting real 3.0T MRI stacks &amp; sculptural 3D
              dissections with multi-modality CT, HRCT, CTA, X-Ray, and Ultrasound modules across
              all ten radiology subspecialties.
            </p>

            <div className="mc-hero-actions">
              <button
                type="button"
                className="mc-btn-gold"
                onClick={() => onLaunchStudio3D('schatzker', 'II')}
              >
                <Box size={14} />
                <span>Launch 3D Studio</span>
                <ArrowRight size={15} />
              </button>

              <button
                type="button"
                className="mc-btn-glass"
                onClick={() => onLaunchJointMode('ankle', 'module-overview')}
              >
                <Play size={13} fill="currentColor" />
                <span>Explore 3T MSK Atlas</span>
              </button>

              <button type="button" className="mc-btn-subtle" onClick={scrollToLibrary}>
                <span>Browse All {totalOpenModules} Modules</span>
              </button>
            </div>

            <div className="mc-hero-proof" aria-label="Platform capabilities">
              <span>
                <strong>10</strong> Organ Systems
              </span>
              <span className="mc-dot">·</span>
              <span>
                <strong>{totalOpenModules}</strong> Open Modules
              </span>
              <span className="mc-dot">·</span>
              <span>
                <strong>6</strong> Modalities (MRI / CT / HRCT / CTA / XR / US)
              </span>
              <span className="mc-dot">·</span>
              <span>
                <strong>Studio</strong> Voiceover
              </span>
            </div>
          </div>

          {/* Right Flagship Preview Frame */}
          <div
            className="mc-hero-showcase"
            role="button"
            tabIndex={0}
            aria-label="Open flagship module The Mortise"
            onClick={() => onLaunchJointMode('ankle', 'module-overview')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onLaunchJointMode('ankle', 'module-overview');
              }
            }}
          >
            <img
              src={joints[0]?.previewPlateSrc ?? '/guide/ankle/sag-achilles-haglund.png?v=3'}
              alt="Ankle 3T MRI clinical preview plate"
              className="mc-hero-showcase-img"
            />
            <div className="mc-cover-vignette" />
            <div className="mc-cover-top-badges">
              <span className="mc-pill-open">FLAGSHIP · 3D + 3T MRI</span>
              <span className="mc-pill-audio">
                <Headphones size={11} />
                <span>12 Narrated Slides</span>
              </span>
            </div>
            <div className="mc-cover-caption">
              <span className="mc-cover-kicker">MUSCULOSKELETAL · ANKLE</span>
              <div className="mc-cover-title">
                The <em>Mortise</em>
              </div>
              <span className="mc-cover-sub">
                Real 6-Sequence 3T Ankle MRI, 3D Dissection &amp; Lateral Instability
              </span>
            </div>
            <div className="mc-cover-play-badge" aria-hidden="true">
              <Play size={16} fill="currentColor" />
            </div>
          </div>
        </header>

        {/* Flagship Interactive 3D Studios (85%-Canvas Explodable, Reducible, X-Ray & Compare) */}
        <section className="mc-gallery-section s3d-home-section" aria-labelledby="s3d-studios-heading">
          <div className="mc-section-head">
            <div>
              <span className="mc-eyebrow">CANVAS-FIRST INTERACTIVE 3D STUDIOS</span>
              <h2 id="s3d-studios-heading" className="mc-section-title">
                Live 3D Pathology, Fractures &amp; <em>Brain Atlas</em>
              </h2>
            </div>
          </div>

          <div className="s3d-studio-strip">
            {STUDIO_3D_CATALOG.map((studio) => (
              <article
                key={studio.id}
                role="link"
                tabIndex={0}
                className="s3d-home-card"
                onClick={() => onLaunchStudio3D(studio.id, studio.types[1]?.id ?? studio.types[0].id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onLaunchStudio3D(studio.id, studio.types[1]?.id ?? studio.types[0].id);
                  }
                }}
              >
                <div className="s3d-home-top">
                  <span className="mc-pill-open is-gold">
                    <Box size={10} /> 3D STUDIO
                  </span>
                  <span className="s3d-home-count">{studio.types.length} live 3D types</span>
                </div>
                <span className="mc-card-kicker">{studio.regionBadge}</span>
                <h3 className="mc-card-title">
                  {studio.titlePrefix}
                  <em>{studio.titleItalic}</em>
                </h3>
                <p className="mc-card-sub">{studio.tagline}</p>
                <div className="mc-card-footer">
                  <span>Explode · X-Ray · Compare · Dictation</span>
                  <span className="mc-card-enter">
                    Launch <ArrowRight size={13} />
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 10-System Organ Classification & Modality Filter Gallery */}
        <section
          id="atlas-curriculum-gallery"
          className="mc-gallery-section"
          aria-labelledby="mc-gallery-heading"
        >
          <div className="mc-section-head">
            <div>
              <span className="mc-eyebrow">SYSTEMATIC ORGAN-SYSTEM CURRICULUM</span>
              <h2 id="mc-gallery-heading" className="mc-section-title">
                Ten Subspecialties — <em>{totalOpenModules} Modules Open Now</em>
              </h2>
            </div>

            <div className="mc-search-pill">
              <Search size={14} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ASPECTS, UIP, LI-RADS, Bosniak, BI-RADS, PI-RADS, ATFL…"
                aria-label="Search modules, pathologies, and grading systems"
              />
            </div>
          </div>

          {filteredQuick.length > 0 && (
            <div className="mc-quick-results" aria-label="Quick search results">
              {filteredQuick.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className="mc-quick-item"
                  onClick={() => {
                    if (item.kind === 'subspecialty' && item.curriculumId) {
                      onLaunchSubspecialty(item.curriculumId);
                    } else if (item.jointId && item.launchMode) {
                      onLaunchJointMode(item.jointId, item.launchMode, {
                        moduleId: item.moduleId,
                        chapterId: item.chapterId,
                      });
                    }
                  }}
                >
                  <div className="mc-quick-top">
                    <span className="mc-quick-badge">{item.badge}</span>
                    <span className="mc-quick-joint">{item.systemLabel}</span>
                  </div>
                  <div className="mc-quick-title">{item.title}</div>
                  <div className="mc-quick-sub">{item.subtitle}</div>
                </button>
              ))}
            </div>
          )}

          {/* Organ System Tabs */}
          <div className="mc-filter-bar" role="tablist" aria-label="Filter by organ system">
            <button
              type="button"
              role="tab"
              aria-selected={selectedSystem === 'all'}
              className={`mc-system-tab ${selectedSystem === 'all' ? 'is-active' : ''}`}
              onClick={() => setSelectedSystem('all')}
            >
              <span>All Systems</span>
              <span className="mc-tab-count">{totalOpenModules}</span>
            </button>
            {ORGAN_SYSTEMS.map((sys) => (
              <button
                key={sys.id}
                type="button"
                role="tab"
                aria-selected={selectedSystem === sys.id}
                className={`mc-system-tab ${selectedSystem === sys.id ? 'is-active' : ''}`}
                onClick={() => setSelectedSystem(sys.id)}
              >
                <span>{sys.shortLabel}</span>
                <span className="mc-tab-count">{countForSystem(sys.id)}</span>
              </button>
            ))}
          </div>

          {/* Modality Filter Pills */}
          <div className="mc-modality-bar" aria-label="Filter by imaging modality">
            <span className="mc-modality-label">MODALITY:</span>
            <button
              type="button"
              className={`mc-modality-pill ${selectedModality === 'all' ? 'is-active' : ''}`}
              onClick={() => setSelectedModality('all')}
            >
              All Modalities
            </button>
            {ALL_MODALITIES.map((mod) => (
              <button
                key={mod}
                type="button"
                className={`mc-modality-pill ${selectedModality === mod ? 'is-active' : ''}`}
                onClick={() => setSelectedModality(mod)}
              >
                {mod}
              </button>
            ))}
          </div>

          {/* Unified Museum Card Grid */}
          <div className="mc-modules-grid">
            {showInteractiveMskJoints &&
              joints.map((joint) => {
                const deck = getMasterclassDeck(joint.id);
                const deckTitle = `${deck.titlePrefix}${deck.titleItalic}`;
                const isFlagship = joint.id === 'ankle';
                return (
                  <article
                    key={joint.id}
                    role="link"
                    tabIndex={0}
                    aria-label={`Open ${deckTitle} (${joint.shortName}) module`}
                    className={`mc-module-card ${isFlagship ? 'is-flagship' : ''}`}
                    onClick={() => onLaunchJointMode(joint.id, 'module-overview')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onLaunchJointMode(joint.id, 'module-overview');
                      }
                    }}
                  >
                    <div className="mc-card-media">
                      <img
                        src={joint.previewPlateSrc}
                        alt={`${joint.shortName} 3T MRI clinical plate`}
                        className="mc-card-img"
                        loading="lazy"
                      />
                      <div className="mc-card-vignette" />
                      <div className="mc-card-badges">
                        <span className={`mc-pill-open ${isFlagship ? 'is-gold' : ''}`}>
                          {isFlagship ? 'FLAGSHIP · 3D + 3T' : '3D + 3T MRI'}
                        </span>
                        <span className="mc-pill-audio">
                          <Headphones size={10} />
                          <span>Audio</span>
                        </span>
                      </div>
                    </div>

                    <div className="mc-card-body">
                      <span className="mc-card-kicker">{deck.regionLabel} · 3.0T MRI</span>
                      <h3 className="mc-card-title">
                        {deck.titlePrefix}
                        <em>{deck.titleItalic}</em>
                      </h3>
                      <p className="mc-card-sub">{deck.subtitle}</p>
                      <div className="mc-card-footer">
                        <span>
                          {deck.slides.length} slides · {deck.sequenceCount} real 3T seq
                        </span>
                        <span className="mc-card-enter">
                          Open <ArrowRight size={13} />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}

            {filteredSubspecialty.map((mod) => {
              const fullTitle = `${mod.titlePrefix}${mod.titleItalic}`;
              return (
                <article
                  key={mod.id}
                  role="link"
                  tabIndex={0}
                  aria-label={`Open ${fullTitle} module`}
                  className="mc-module-card"
                  onClick={() => onLaunchSubspecialty(mod.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onLaunchSubspecialty(mod.id);
                    }
                  }}
                >
                  <div className="mc-card-media">
                    <img
                      src={mod.coverImage}
                      alt={`${fullTitle} clinical case`}
                      className="mc-card-img"
                      loading="lazy"
                    />
                    <div className="mc-card-vignette" />
                    <div className="mc-card-badges">
                      <span className="mc-pill-open">{mod.modalities.join(' · ')}</span>
                      <span className="mc-pill-audio">
                        <Headphones size={10} />
                        <span>Audio</span>
                      </span>
                    </div>
                  </div>

                  <div className="mc-card-body">
                    <span className="mc-card-kicker">{mod.regionLabel}</span>
                    <h3 className="mc-card-title">
                      {mod.titlePrefix}
                      <em>{mod.titleItalic}</em>
                    </h3>
                    <p className="mc-card-sub">{mod.subtitle}</p>
                    <div className="mc-card-footer">
                      <span>
                        {mod.slides.length} chapters · {mod.durationLabel} · Grading + Dictation
                      </span>
                      <span className="mc-card-enter">
                        Open <ArrowRight size={13} />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {!showInteractiveMskJoints && filteredSubspecialty.length === 0 && (
            <div className="mc-empty-filter">
              <p>No modules match this Organ System + Modality combination yet.</p>
              <button
                type="button"
                className="mc-btn-glass"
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

        {/* Quiet Editorial Value Strip */}
        <section className="mc-pillars" aria-label="Educational design">
          <div className="mc-pillar">
            <Headphones size={17} />
            <h3>Narrated Physician Walkthroughs</h3>
            <p>
              Every chapter includes synchronized studio narration, captions, and structured
              first-principles frameworks built for registrars, residents, fellows, and consultants.
            </p>
          </div>
          <div className="mc-pillar">
            <Layers2 size={17} />
            <h3>Real Multi-Modality Clinical Cases</h3>
            <p>
              Inspect verified de-identified 3.0T MRI stacks, HRCT, CTA, Digital Mammography,
              Ultrasound, and Trauma CT with live zoom, contrast windowing, and zero PHI.
            </p>
          </div>
          <div className="mc-pillar">
            <Sparkles size={17} />
            <h3>Grading Matrices &amp; Dictation</h3>
            <p>
              From interactive ASPECTS, UIP, LI-RADS, Bosniak v2019, BI-RADS, PI-RADS, and AAST
              matrices to 1-click copyable structured dictations and board-style active recall.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
