import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Headphones,
  Layers2,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import { getMasterclassDeck } from '../data/masterclassDecks';
import type {
  AppWorkspaceMode,
  JointAtlasDefinition,
  JointId,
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
}

interface QuickIndexItem {
  key: string;
  jointId: JointId;
  jointShort: string;
  badge: string;
  title: string;
  subtitle: string;
  launchMode: 'module-overview' | 'pathology' | 'report-guide';
  moduleId?: string;
  chapterId?: string;
}

export function LandingHomePage({ joints, onLaunchJointMode }: LandingHomePageProps) {
  const [query, setQuery] = useState('');

  const quickIndex = useMemo<QuickIndexItem[]>(() => {
    const items: QuickIndexItem[] = [];
    for (const j of joints) {
      const deck = getMasterclassDeck(j.id);
      const deckTitle = `${deck.titlePrefix}${deck.titleItalic}`;
      for (const m of j.modules) {
        if (m.category !== 'pathology') continue;
        items.push({
          key: `${j.id}-path-${m.id}`,
          jointId: j.id,
          jointShort: deckTitle,
          badge: 'Pathology',
          title: m.title,
          subtitle: m.diagnosticSign,
          launchMode: 'pathology',
          moduleId: m.id,
        });
      }
      for (const ch of j.reportGuide.chapters) {
        items.push({
          key: `${j.id}-guide-${ch.id}`,
          jointId: j.id,
          jointShort: deckTitle,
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
          it.jointShort.toLowerCase().includes(q) ||
          it.badge.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [quickIndex, query]);

  const scrollToLibrary = () => {
    document.getElementById('msk-modules-gallery')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="mc-landing-page">
      {/* Subtle architectural grid & ambient radial light */}
      <div className="mc-landing-grid-bg" aria-hidden="true" />

      <div className="mc-landing-container">
        {/* Museum Editorial Hero */}
        <header className="mc-hero">
          <div className="mc-hero-copy">
            <span className="mc-eyebrow">MUSCULOSKELETAL 3.0T MRI &amp; 3D ATLAS</span>
            <h1 className="mc-hero-display">
              Real 3T MRI <em>meets</em>
              <br />
              Interactive 3D Anatomy
            </h1>
            <p className="mc-hero-lead">
              Narrated interactive masterclasses pairing real de-identified multi-sequence 3.0T MRI
              stacks with sculptural 3D dissections, synchronized anatomical pins, and board-style
              active recall — all six major joints open today.
            </p>

            <div className="mc-hero-actions">
              <button
                type="button"
                className="mc-btn-gold"
                onClick={() => onLaunchJointMode('ankle', 'module-overview')}
              >
                <span>Explore The Mortise</span>
                <ArrowRight size={15} />
              </button>

              <button
                type="button"
                className="mc-btn-glass"
                onClick={() =>
                  onLaunchJointMode('ankle', 'masterclass', { autoPlay: true })
                }
              >
                <Play size={13} fill="currentColor" />
                <span>Play Narrated Tour</span>
              </button>

              <button type="button" className="mc-btn-subtle" onClick={scrollToLibrary}>
                <span>Browse All 6 Modules</span>
              </button>
            </div>

            <div className="mc-hero-proof" aria-label="Platform capabilities">
              <span>
                <strong>6</strong> Open MSK Modules
              </span>
              <span className="mc-dot">·</span>
              <span>
                <strong>37</strong> Real 3T MRI Sequences
              </span>
              <span className="mc-dot">·</span>
              <span>
                <strong>Studio</strong> Physician Voiceover
              </span>
              <span className="mc-dot">·</span>
              <span>
                <strong>Zero</strong> Scanner Wait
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
              <span className="mc-pill-open">FLAGSHIP · OPEN</span>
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

        {/* 6 Open-Now Museum Module Gallery */}
        <section
          id="msk-modules-gallery"
          className="mc-gallery-section"
          aria-labelledby="mc-gallery-heading"
        >
          <div className="mc-section-head">
            <div>
              <span className="mc-eyebrow">CURATED MSK LIBRARY</span>
              <h2 id="mc-gallery-heading" className="mc-section-title">
                Six Appendicular Modules — <em>All Open Now</em>
              </h2>
            </div>

            <div className="mc-search-pill">
              <Search size={14} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to pathology or chapter (e.g., ATFL, ACL, SLAP, TFCC)…"
                aria-label="Search modules, pathologies, and chapters"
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
                  onClick={() =>
                    onLaunchJointMode(item.jointId, item.launchMode, {
                      moduleId: item.moduleId,
                      chapterId: item.chapterId,
                    })
                  }
                >
                  <div className="mc-quick-top">
                    <span className="mc-quick-badge">{item.badge}</span>
                    <span className="mc-quick-joint">{item.jointShort}</span>
                  </div>
                  <div className="mc-quick-title">{item.title}</div>
                  <div className="mc-quick-sub">{item.subtitle}</div>
                </button>
              ))}
            </div>
          )}

          <div className="mc-modules-grid">
            {joints.map((joint) => {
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
                        {isFlagship ? 'FLAGSHIP' : 'OPEN'}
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
                      {deck.titlePrefix}<em>{deck.titleItalic}</em>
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
          </div>
        </section>

        {/* Quiet Editorial Value Strip */}
        <section className="mc-pillars" aria-label="Educational design">
          <div className="mc-pillar">
            <Headphones size={17} />
            <h3>Narrated Physician Walkthroughs</h3>
            <p>
              Every chapter includes synchronized studio narration, captions, and automated
              3D/MRI framing so you can learn hands-free or scrub manually at any moment.
            </p>
          </div>
          <div className="mc-pillar">
            <Layers2 size={17} />
            <h3>Real De-Identified 3T Stacks</h3>
            <p>
              Scroll genuine multi-sequence clinical 3.0T MRI datasets with live Window/Level,
              zoom, and synchronized anatomical labels — zero synthetic cartoons, zero PHI.
            </p>
          </div>
          <div className="mc-pillar">
            <Sparkles size={17} />
            <h3>Built for the Reading Room</h3>
            <p>
              From structured dictation checklists to fullscreen lecture mode and board-style
              active recall cases, every module opens in under a second.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
