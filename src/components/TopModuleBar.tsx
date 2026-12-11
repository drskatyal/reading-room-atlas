import { ArrowLeft, Moon, Search, Sun } from 'lucide-react';
import { getMasterclassDeck } from '../data/masterclassDecks';
import type { AppWorkspaceMode, JointAtlasDefinition, JointId, ThemeMode } from '../types/atlas';

interface TopModuleBarProps {
  activeJoint: JointAtlasDefinition;
  joints: JointAtlasDefinition[];
  onChangeJoint: (jointId: JointId) => void;
  workspaceMode: AppWorkspaceMode;
  onChangeWorkspaceMode: (mode: AppWorkspaceMode) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSearch?: () => void;
  onJumpSection?: (sectionId: string) => void;
}

const MODE_TABS: Array<{
  id: Exclude<AppWorkspaceMode, 'landing' | 'module-overview' | 'masterclass' | 'subspecialty' | 'studio3d'>;
  label: string;
}> = [
  { id: 'anatomy', label: 'Anatomy' },
  { id: 'fullscreen-3d', label: '3D' },
  { id: 'pathology', label: 'Pathology' },
  { id: 'report-guide', label: 'Reporting' },
  { id: 'quiz', label: 'Quiz' },
];

export function TopModuleBar({
  activeJoint,
  joints,
  onChangeJoint,
  workspaceMode,
  onChangeWorkspaceMode,
  theme,
  onToggleTheme,
  onOpenSearch,
  onJumpSection,
}: TopModuleBarProps) {
  const isLanding = workspaceMode === 'landing';
  const isOverview = workspaceMode === 'module-overview';
  const deck = getMasterclassDeck(activeJoint.id);

  return (
    <header className={`v2-topbar ${isLanding ? '' : 'is-fluid'}`}>
      <div className="v2-topbar-inner">
        <div className="v2-topbar-left">
          {isLanding ? (
            <button
              type="button"
              className="v2-wordmark"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              ReadingRoom Atlas
            </button>
          ) : (
            <>
              <button
                type="button"
                className="v2-icon-btn"
                onClick={() => onChangeWorkspaceMode('landing')}
                title="Back to Library"
                aria-label="Back to Library"
              >
                <ArrowLeft size={16} />
              </button>
              <button
                type="button"
                className="v2-wordmark"
                onClick={() => onChangeWorkspaceMode('landing')}
              >
                ReadingRoom Atlas
              </button>
              {!isOverview && (
                <select
                  className="v2-joint-select"
                  value={activeJoint.id}
                  onChange={(e) => onChangeJoint(e.target.value as JointId)}
                  aria-label="Switch joint atlas"
                >
                  {joints.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.shortName}
                    </option>
                  ))}
                </select>
              )}
            </>
          )}
        </div>

        <div className="v2-topbar-center">
          {isOverview && (
            <span className="v2-topbar-title">
              {deck.titlePrefix}
              <em>{deck.titleItalic}</em>
            </span>
          )}

          {!isLanding && !isOverview && (
            <nav style={{ display: 'flex', gap: '20px' }} role="tablist" aria-label="Workspace modes">
              {MODE_TABS.map((tab) => {
                const active = workspaceMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`v2-nav-link ${active ? 'is-active' : ''}`}
                    onClick={() => onChangeWorkspaceMode(tab.id)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        <div className="v2-topbar-right">
          {isLanding ? (
            <>
              <button
                type="button"
                className="v2-nav-link"
                onClick={() => onJumpSection?.('studios-3d')}
              >
                3D Studios
              </button>
              <button
                type="button"
                className="v2-nav-link"
                onClick={() => onJumpSection?.('atlas-curriculum-gallery')}
              >
                Curriculum
              </button>
              <button
                type="button"
                className="v2-nav-link"
                onClick={() => onOpenSearch?.()}
                aria-label="Open command palette search"
              >
                <Search size={13} />
                <span>Search</span>
                <span className="v2-kbd-hint">⌘K</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              className="v2-icon-btn"
              onClick={onToggleTheme}
              title={theme === 'darkroom' ? 'Switch to Monograph theme' : 'Switch to Darkroom theme'}
              aria-label="Toggle theme"
            >
              {theme === 'darkroom' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
