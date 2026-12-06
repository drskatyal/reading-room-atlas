import {
  ArrowLeft,
  ArrowRight,
  Headphones,
  Layers2,
  Maximize2,
  Play,
  Volume2,
} from 'lucide-react';
import { getMasterclassDeck } from '../data/masterclassDecks';
import type { JointAtlasDefinition } from '../types/atlas';

interface ModuleOverviewPageProps {
  jointDef: JointAtlasDefinition;
  onBackToLibrary: () => void;
  onStartModule: (options?: { slideId?: string; autoPlay?: boolean; present?: boolean }) => void;
  onOpenWorkstation: () => void;
}

export function ModuleOverviewPage({
  jointDef,
  onBackToLibrary,
  onStartModule,
  onOpenWorkstation,
}: ModuleOverviewPageProps) {
  const deck = getMasterclassDeck(jointDef.id);
  const deckTitle = `${deck.titlePrefix}${deck.titleItalic}`;
  const structCount = Object.keys(jointDef.structuresInfo).length;
  const pathologyCount = jointDef.modules.filter((m) => m.category === 'pathology').length;

  return (
    <div className="mc-overview-page">
      <div className="mc-overview-container">
        <div className="mc-overview-breadcrumb">
          <button type="button" className="mc-ghost-link" onClick={onBackToLibrary}>
            <ArrowLeft size={14} />
            <span>All Modules</span>
          </button>
          <span className="mc-breadcrumb-sep">/</span>
          <span className="mc-breadcrumb-curr">{deckTitle}</span>
        </div>

        <section className="mc-overview-hero">
          {/* Left 16:9 Museum Cover Plate */}
          <div
            className="mc-cover-frame"
            role="button"
            tabIndex={0}
            aria-label={`Launch ${deckTitle} narrated masterclass`}
            onClick={() => onStartModule({ autoPlay: false })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onStartModule({ autoPlay: false });
              }
            }}
          >
            <img
              src={jointDef.previewPlateSrc}
              alt={`${jointDef.shortName} 3T MRI clinical plate`}
              className="mc-cover-img"
            />
            <div className="mc-cover-vignette" />
            <div className="mc-cover-top-badges">
              <span className="mc-pill-open">OPEN NOW</span>
              <span className="mc-pill-audio">
                <Headphones size={11} />
                <span>Studio Voiceover</span>
              </span>
            </div>
            <div className="mc-cover-caption">
              <span className="mc-cover-kicker">{deck.regionLabel}</span>
              <div className="mc-cover-title">
                {deck.titlePrefix}<em>{deck.titleItalic}</em>
              </div>
              <span className="mc-cover-sub">{deck.subtitle}</span>
            </div>
            <div className="mc-cover-play-badge" aria-hidden="true">
              <Play size={16} fill="currentColor" />
            </div>
          </div>

          {/* Right Editorial Metadata & Actions */}
          <div className="mc-overview-copy">
            <span className="mc-eyebrow">{deck.regionLabel} · {deck.modalityLabel}</span>
            <h1 className="mc-display-title">
              {deck.titlePrefix}<em>{deck.titleItalic}</em>
            </h1>
            <p className="mc-lead-copy">{deck.synopsis}</p>

            <div className="mc-cta-row">
              <button
                type="button"
                className="mc-btn-gold"
                onClick={() => onStartModule({ autoPlay: false })}
              >
                <span>Start the module</span>
                <ArrowRight size={15} />
              </button>

              <button
                type="button"
                className="mc-btn-glass"
                onClick={() => onStartModule({ autoPlay: true })}
                title="Start with synchronized studio physician voiceover"
              >
                <Volume2 size={14} />
                <span>Play Narrated Tour</span>
              </button>

              <button
                type="button"
                className="mc-btn-glass"
                onClick={() => onStartModule({ present: true })}
                title="Open in fullscreen lecture presentation mode"
              >
                <Maximize2 size={14} />
                <span>Present</span>
              </button>

              <button
                type="button"
                className="mc-btn-subtle"
                onClick={onOpenWorkstation}
                title="Jump directly to classic 3D + MRI workstation"
              >
                <Layers2 size={14} />
                <span>Workstation</span>
              </button>
            </div>

            <div className="mc-meta-grid" aria-label="Module specifications">
              <div className="mc-meta-cell">
                <span className="mc-meta-label">SLIDES</span>
                <span className="mc-meta-value">{deck.slides.length} chapters</span>
              </div>
              <div className="mc-meta-cell">
                <span className="mc-meta-label">DURATION</span>
                <span className="mc-meta-value">{deck.durationLabel}</span>
              </div>
              <div className="mc-meta-cell">
                <span className="mc-meta-label">CLINICAL MRI</span>
                <span className="mc-meta-value">{deck.sequenceCount} real 3T seq</span>
              </div>
              <div className="mc-meta-cell">
                <span className="mc-meta-label">SCOPE</span>
                <span className="mc-meta-value">
                  {structCount} 3D · {pathologyCount} clinics
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Curriculum Slide Index */}
        <section className="mc-curriculum-section" aria-labelledby="mc-curriculum-heading">
          <div className="mc-section-head">
            <div>
              <span className="mc-eyebrow">MODULE CURRICULUM</span>
              <h2 id="mc-curriculum-heading" className="mc-section-title">
                Interactive Chapters &amp; Narrated Slides
              </h2>
            </div>
            <span className="mc-section-note">
              Click any chapter to open synchronized 3D dissection, real 3T MRI, and voiceover
            </span>
          </div>

          <div className="mc-curriculum-grid">
            {deck.slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                className="mc-curriculum-card"
                onClick={() => onStartModule({ slideId: slide.id, autoPlay: false })}
              >
                <div className="mc-curr-top">
                  <span className="mc-curr-roman">{slide.roman}</span>
                  <span className="mc-curr-num">
                    {String(idx + 1).padStart(2, '0')} / {String(deck.slides.length).padStart(2, '0')}
                  </span>
                  <span className={`mc-curr-kind kind-${slide.kind}`}>{slide.chapter}</span>
                </div>
                <div className="mc-curr-title">{slide.title}</div>
                <p className="mc-curr-lead">{slide.subtitle}</p>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
