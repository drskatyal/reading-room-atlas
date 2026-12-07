import { useState } from 'react';
import { Box, Calculator, Compass, Layers, ShieldAlert } from 'lucide-react';

interface ShoulderInstabilityInteractiveProps {
  onLaunch3DShoulder?: () => void;
}

type ClockSectorId = 'superior' | 'anterosuperior' | 'anteroinferior' | 'posteroinferior' | 'posterosuperior';

interface ClockSectorSpec {
  id: ClockSectorId;
  hours: string;
  title: string;
  stabilizers: string;
  variants: string;
  pathologies: string;
  bestPlane: string;
  tone: string;
}

const CLOCK_SECTORS: ClockSectorSpec[] = [
  {
    id: 'superior',
    hours: '11 – 1 o’clock',
    title: 'Superior Labrum & Biceps Anchor',
    stabilizers: 'Long Head of Biceps Tendon (LHBT) anchor + Superior Glenohumeral Ligament (SGHL)',
    variants: 'Sublabral Recess (< 2 mm, curves MEDIALLY along glenoid cartilage, never extends posterior to biceps)',
    pathologies: 'SLAP Tears Types I–IV (curves LATERALLY — "Oreo cookie" sign; extends posterior to biceps)',
    bestPlane: 'Coronal Oblique PD-FS / MR Arthrogram T1-FS',
    tone: '#e4c37a',
  },
  {
    id: 'anterosuperior',
    hours: '1 – 3 o’clock',
    title: 'Anterosuperior Variant Zone (Above Equator)',
    stabilizers: 'Middle Glenohumeral Ligament (MGHL) + Subscapularis superior border',
    variants: 'Sublabral Foramen (smooth focal detachment 1–3 o’clock) & Buford Complex (absent AS labrum + cord-like MGHL)',
    pathologies: 'Rarely isolated Bankart! Never call a Bankart tear isolated above the 3 o’clock equator.',
    bestPlane: 'Axial PD-FS (trace MGHL cord from superior labrum down to subscapularis)',
    tone: '#38bdf8',
  },
  {
    id: 'anteroinferior',
    hours: '3 – 6 o’clock',
    title: 'Anterior Instability Primary Zone (95% Dislocations)',
    stabilizers: 'Anterior Band of Inferior Glenohumeral Ligament (AIGHL) — primary restraint in abduction + external rotation',
    variants: 'NONE — any labral detachment below the 3 o’clock equator is PATHOLOGIC.',
    pathologies: 'Bankart, Bony Bankart, Perthes (intact periosteum), ALPSA (medialized sleeve), GLAD (chondral defect), HAGL (humeral J-sign)',
    bestPlane: 'Axial PD-FS + ABER position (tensions AIGHL to unmask Perthes)',
    tone: '#f43f5e',
  },
  {
    id: 'posteroinferior',
    hours: '6 – 9 o’clock',
    title: 'Posterior Instability Zone (2–4% Dislocations)',
    stabilizers: 'Posterior Band of IGHL (PIGHL) + Posterior Capsule',
    variants: 'Minimal normal clefts — posterior fluid undermining labrum is pathologic.',
    pathologies: 'Reverse Bankart, POLPSA (posterior sleeve avulsion), Kim Lesion (concealed incomplete tear), Bennett Lesion (extra-articular ossification in throwers)',
    bestPlane: 'Axial PD-FS (also inspect anteromedial humeral head for Reverse Hill-Sachs / McLaughlin)',
    tone: '#fb923c',
  },
  {
    id: 'posterosuperior',
    hours: '9 – 11 o’clock',
    title: 'Posterosuperior Internal Impingement & Cyst Zone',
    stabilizers: 'Posterior Superior Labrum + Infraspinatus / Posterior Supraspinatus undersurface',
    variants: 'Posterior extension of a SLAP tear (Type IIB) — not a normal recess.',
    pathologies: 'Internal Impingement (overhead throwers: GIRD + PS labral fray + PASTA cuff) & Spinoglenoid Notch Paralabral Cyst → Suprascapular Nerve → Infraspinatus denervation',
    bestPlane: 'Axial & Sagittal Oblique T2-FS (inspect spinoglenoid notch & infraspinatus muscle edema)',
    tone: '#34d399',
  },
];

type TaxonomyGroup = 'variants' | 'anterior' | 'posterior-slap';

interface LesionCardSpec {
  id: string;
  group: TaxonomyGroup;
  name: string;
  clock: string;
  periosteum: string;
  mriSign: string;
  consultantImpact: string;
  svgKind: 'recess' | 'buford' | 'bankart' | 'perthes' | 'alpsa' | 'glad' | 'hagl' | 'slap' | 'reverse' | 'cyst';
}

const LESION_TAXONOMY: LesionCardSpec[] = [
  {
    id: 'sublabral-recess',
    group: 'variants',
    name: 'Sublabral Recess (Normal Variant)',
    clock: '11 – 1 o’clock',
    periosteum: 'Intact (physiologic synovial sulcus)',
    mriSign: 'Smooth linear fluid < 2 mm wide curving MEDIALLY along glenoid contour; never extends posterior to biceps anchor.',
    consultantImpact: 'Benign normal variant in ~75% of shoulders — do NOT overcall as a SLAP II tear.',
    svgKind: 'recess',
  },
  {
    id: 'buford-complex',
    group: 'variants',
    name: 'Buford Complex (Normal Variant)',
    clock: '1 – 3 o’clock',
    periosteum: 'Intact (congenital absence of AS labrum)',
    mriSign: 'Absent anterosuperior labrum paired with a thick, cord-like MGHL attaching directly to superior labrum ("double-labrum" trap on axial).',
    consultantImpact: 'Surgical repair of a Buford MGHL causes severe loss of external rotation — recognize and leave alone!',
    svgKind: 'buford',
  },
  {
    id: 'bankart',
    group: 'anterior',
    name: 'Soft-Tissue & Bony Bankart',
    clock: '3 – 6 o’clock',
    periosteum: 'TORN (complete anterior scapular periosteal rupture)',
    mriSign: 'Detached anteroinferior labrum floating with disrupted periosteum; Bony Bankart adds anteroinferior glenoid rim fracture (loss of pear contour).',
    consultantImpact: 'Quantify glenoid bone loss % on en-face sagittal oblique CT/MRI — > 13.5%–20% triggers Latarjet bone-block.',
    svgKind: 'bankart',
  },
  {
    id: 'perthes',
    group: 'anterior',
    name: 'Perthes Lesion',
    clock: '3 – 6 o’clock',
    periosteum: 'INTACT but medially stripped from scapular neck',
    mriSign: 'Labrum sits nearly in normal anatomic position on neutral axial MRI — easily missed unless imaged in ABER position (tensions AIGHL).',
    consultantImpact: 'High false-negative rate on routine MRI; ABER MR arthrography unmasks contrast tracking under the stripped periosteum.',
    svgKind: 'perthes',
  },
  {
    id: 'alpsa',
    group: 'anterior',
    name: 'ALPSA (Periosteal Sleeve Avulsion)',
    clock: '3 – 6 o’clock',
    periosteum: 'INTACT stripped sleeve, MEDIALIZED & SCARRED',
    mriSign: 'Absent labrum at 3–6 o’clock rim; instead a scarred nodular labroligamentous complex sits medially & inferiorly on the glenoid neck.',
    consultantImpact: 'Chronic instability ("medialized Bankart") — higher recurrence rate; surgeon must mobilize the scarred sleeve back onto the rim.',
    svgKind: 'alpsa',
  },
  {
    id: 'glad',
    group: 'anterior',
    name: 'GLAD (Glenolabral Articular Disruption)',
    clock: '3 – 5 o’clock',
    periosteum: 'INTACT (AIGHL fibers remain attached)',
    mriSign: 'Superficial anteroinferior labral flap tear continuous with an adjacent focal glenoid articular cartilage defect / chondral loose body.',
    consultantImpact: 'Presents with anterior PAIN and clicking rather than frank dislocation; treat cartilage defect + debride flap.',
    svgKind: 'glad',
  },
  {
    id: 'hagl',
    group: 'anterior',
    name: 'HAGL / BHAGL (Humeral IGHL Avulsion)',
    clock: 'Humeral Neck (Axillary Pouch)',
    periosteum: 'Avulsed from HUMERAL neck (± bony avulsion)',
    mriSign: 'Coronal oblique T2-FS: normal U-shaped axillary pouch converts into a "J-sign" with contrast/fluid leaking along medial humeral neck.',
    consultantImpact: 'CRITICAL MISS: standard arthroscopic Bankart repair fails if HAGL is missed — requires open or specialized humeral IGHL reattachment!',
    svgKind: 'hagl',
  },
  {
    id: 'slap-2',
    group: 'posterior-slap',
    name: 'SLAP II Tear ("Oreo Cookie" Sign)',
    clock: '11 – 1 o’clock (+ posterior)',
    periosteum: 'Biceps anchor stripped from superior glenoid',
    mriSign: 'Irregular high-T2 fluid (> 2–3 mm) curving LATERALLY into superior labrum & extending posterior to biceps anchor.',
    consultantImpact: 'Check biceps tendon for Type IV bucket-handle extension; in patients > 40 yrs, biceps tenodesis often outperforms SLAP repair.',
    svgKind: 'slap',
  },
  {
    id: 'reverse-bankart',
    group: 'posterior-slap',
    name: 'Reverse Bankart & Reverse Hill-Sachs',
    clock: '6 – 9 o’clock + Anteromedial Head',
    periosteum: 'Torn posterior labrum (or Kim concealed / POLPSA)',
    mriSign: 'Posteroinferior labral detachment paired with anteromedial humeral head impaction ("trough line" / McLaughlin lesion) — classic in seizures/electric shock.',
    consultantImpact: 'Missed posterior dislocation ("lightbulb sign" on AP XR) is a classic medicolegal pitfall — always inspect axial views!',
    svgKind: 'reverse',
  },
  {
    id: 'spinoglenoid-cyst',
    group: 'posterior-slap',
    name: 'Spinoglenoid Notch Cyst → Infraspinatus',
    clock: '9 – 11 o’clock (Posterosuperior)',
    periosteum: 'One-way valve via posterosuperior/SLAP labral tear',
    mriSign: 'Lobulated T2-bright paralabral cyst in the spinoglenoid notch compressing the suprascapular nerve → isolated INFRASPINATUS edema/atrophy.',
    consultantImpact: 'Always inspect the suprascapular notch (both supra + infra) vs spinoglenoid notch (infra only) — repair the underlying labral tear or the cyst recurs!',
    svgKind: 'cyst',
  },
];

function LesionCrossSectionSvg({ kind }: { kind: LesionCardSpec['svgKind'] }) {
  return (
    <svg viewBox="0 0 180 92" className="si-lesion-svg" aria-hidden="true">
      {/* Glenoid bone base */}
      <path d="M 18 18 L 78 24 L 78 68 L 18 74 Z" fill="rgba(243,239,230,0.12)" stroke="rgba(243,239,230,0.45)" strokeWidth="1.5" />
      <text x="26" y="50" fill="rgba(243,239,230,0.55)" fontSize="8" fontFamily="monospace">GLENOID</text>

      {kind === 'recess' && (
        <>
          <polygon points="78,24 98,32 78,42" fill="#e4c37a" opacity="0.85" />
          <path d="M 80 28 Q 76 34 79 38" stroke="#38bdf8" strokeWidth="2.5" fill="none" />
          <text x="104" y="34" fill="#38bdf8" fontSize="8" fontFamily="monospace">MEDIAL &lt;2mm</text>
          <text x="104" y="46" fill="#9ca3af" fontSize="7.5">Follows bone</text>
        </>
      )}
      {kind === 'buford' && (
        <>
          <circle cx="114" cy="36" r="9" fill="#38bdf8" opacity="0.85" />
          <line x1="78" y1="36" x2="102" y2="36" stroke="#f43f5e" strokeDasharray="3 2" strokeWidth="1.5" />
          <text x="102" y="60" fill="#38bdf8" fontSize="8" fontFamily="monospace">CORD MGHL</text>
          <text x="82" y="20" fill="#9ca3af" fontSize="7.5">No AS labrum</text>
        </>
      )}
      {kind === 'bankart' && (
        <>
          <polygon points="94,54 114,62 94,72" fill="#f43f5e" opacity="0.9" />
          <path d="M 78 66 L 86 72" stroke="#f43f5e" strokeWidth="2" strokeDasharray="2 2" />
          <text x="102" y="36" fill="#f43f5e" fontSize="8" fontFamily="monospace">TORN PERIOSTEUM</text>
          <text x="102" y="48" fill="#e4c37a" fontSize="7.5">Detached labrum</text>
        </>
      )}
      {kind === 'perthes' && (
        <>
          <polygon points="82,52 100,60 82,70" fill="#fb923c" opacity="0.9" />
          <path d="M 42 73 Q 68 78 86 68" stroke="#34d399" strokeWidth="2" fill="none" />
          <text x="104" y="44" fill="#34d399" fontSize="8" fontFamily="monospace">INTACT SLEEVE</text>
          <text x="104" y="56" fill="#fb923c" fontSize="7.5">Use ABER view!</text>
        </>
      )}
      {kind === 'alpsa' && (
        <>
          <circle cx="62" cy="76" r="8" fill="#f43f5e" opacity="0.9" />
          <path d="M 30 74 Q 48 84 68 76" stroke="#fbbf24" strokeWidth="2" fill="none" />
          <text x="88" y="48" fill="#f43f5e" fontSize="8" fontFamily="monospace">MEDIALIZED</text>
          <text x="88" y="60" fill="#fbbf24" fontSize="7.5">Scarred on neck</text>
        </>
      )}
      {kind === 'glad' && (
        <>
          <polygon points="78,52 96,60 78,68" fill="#fbbf24" opacity="0.9" />
          <path d="M 78 36 L 72 44 L 78 52" stroke="#f43f5e" strokeWidth="2.5" fill="rgba(244,63,94,0.35)" />
          <text x="98" y="42" fill="#f43f5e" fontSize="8" fontFamily="monospace">CHONDRAL DEFECT</text>
          <text x="98" y="54" fill="#9ca3af" fontSize="7.5">Pain &gt; instability</text>
        </>
      )}
      {kind === 'hagl' && (
        <>
          <circle cx="136" cy="40" r="24" fill="rgba(243,239,230,0.09)" stroke="rgba(243,239,230,0.4)" strokeWidth="1.5" />
          <path d="M 78 66 Q 100 84 114 70" stroke="#f43f5e" strokeWidth="2.5" fill="none" />
          <text x="84" y="24" fill="#f43f5e" fontSize="8.5" fontFamily="monospace">J-SIGN (HAGL)</text>
          <text x="84" y="34" fill="#9ca3af" fontSize="7.5">Humeral avulsion</text>
        </>
      )}
      {kind === 'slap' && (
        <>
          <polygon points="78,22 100,30 78,40" fill="#e4c37a" opacity="0.9" />
          <path d="M 80 28 Q 92 22 98 20" stroke="#f43f5e" strokeWidth="2.5" fill="none" />
          <text x="104" y="30" fill="#f43f5e" fontSize="8" fontFamily="monospace">LATERAL CURVE</text>
          <text x="104" y="42" fill="#e4c37a" fontSize="7.5">"Oreo Cookie"</text>
        </>
      )}
      {kind === 'reverse' && (
        <>
          <circle cx="134" cy="46" r="24" fill="rgba(243,239,230,0.09)" stroke="rgba(243,239,230,0.4)" strokeWidth="1.5" />
          <path d="M 114 34 L 122 42 L 112 46" stroke="#fb923c" strokeWidth="2.5" fill="rgba(251,146,60,0.35)" />
          <text x="84" y="20" fill="#fb923c" fontSize="8" fontFamily="monospace">REV HILL-SACHS</text>
          <text x="84" y="82" fill="#f43f5e" fontSize="7.5">Anteromedial trough</text>
        </>
      )}
      {kind === 'cyst' && (
        <>
          <circle cx="52" cy="18" r="11" fill="rgba(56,189,248,0.35)" stroke="#38bdf8" strokeWidth="2" />
          <path d="M 62 22 L 78 28" stroke="#38bdf8" strokeWidth="1.8" strokeDasharray="2 2" />
          <text x="86" y="34" fill="#38bdf8" fontSize="8" fontFamily="monospace">SPINOGLENOID</text>
          <text x="86" y="46" fill="#34d399" fontSize="7.5">Infraspinatus edema</text>
        </>
      )}
    </svg>
  );
}

export function ShoulderInstabilityInteractive({
  onLaunch3DShoulder,
}: ShoulderInstabilityInteractiveProps) {
  const [activeTab, setActiveTab] = useState<'clock' | 'taxonomy' | 'track'>('clock');
  const [selectedSector, setSelectedSector] = useState<ClockSectorId>('anteroinferior');
  const [taxonomyFilter, setTaxonomyFilter] = useState<TaxonomyGroup>('anterior');

  // Di Giacomo / Itoi Glenoid Track Calculator state
  const [glenoidD, setGlenoidD] = useState<number>(28);
  const [boneLossD, setBoneLossD] = useState<number>(4);
  const [hsInterval, setHsInterval] = useState<number>(22);

  const glenoidTrack = Math.max(0, Number((0.83 * glenoidD - boneLossD).toFixed(1)));
  const boneLossPct = Number(((boneLossD / glenoidD) * 100).toFixed(1));
  const isOffTrack = hsInterval > glenoidTrack;
  const isCriticalBoneLoss = boneLossPct >= 13.5;

  const sectorSpec = CLOCK_SECTORS.find((s) => s.id === selectedSector) ?? CLOCK_SECTORS[2];
  const visibleLesions = LESION_TAXONOMY.filter((l) => l.group === taxonomyFilter);

  return (
    <div className="si-root">
      {/* Top Interactive Sub-Mode Bar */}
      <div className="si-toolbar">
        <div className="si-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'clock'}
            className={`si-tab-btn ${activeTab === 'clock' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('clock')}
          >
            <Compass size={13} />
            <span>Glenoid Clock-Face</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'taxonomy'}
            className={`si-tab-btn ${activeTab === 'taxonomy' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('taxonomy')}
          >
            <Layers size={13} />
            <span>Lesion Taxonomy (10)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'track'}
            className={`si-tab-btn ${activeTab === 'track' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('track')}
          >
            <Calculator size={13} />
            <span>Glenoid Track Calculator</span>
          </button>
        </div>

        {onLaunch3DShoulder && (
          <button
            type="button"
            className="mc-btn-gold si-3d-launch"
            onClick={onLaunch3DShoulder}
          >
            <Box size={13} />
            <span>Inspect Live 3D Shoulder + 3T MRI</span>
          </button>
        )}
      </div>

      {/* TAB 1: INTERACTIVE GLENOID CLOCK-FACE */}
      {activeTab === 'clock' && (
        <div className="si-clock-layout">
          <div className="si-clock-canvas">
            <span className="mc-eyebrow">RIGHT GLENOID EN-FACE · CLICK ANY QUADRANT</span>
            <svg viewBox="0 0 320 320" className="si-clock-svg" role="img" aria-label="Interactive Glenoid Clock Face">
              {/* Outer clock ring */}
              <circle cx="160" cy="160" r="126" fill="none" stroke="rgba(243,239,230,0.12)" strokeWidth="1" strokeDasharray="4 4" />
              {/* Pear-shaped glenoid core */}
              <path
                d="M 160 72 C 194 72, 214 110, 218 156 C 222 206, 198 244, 160 244 C 122 244, 98 206, 102 156 C 106 110, 126 72, 160 72 Z"
                fill="rgba(243,239,230,0.06)"
                stroke="rgba(243,239,230,0.28)"
                strokeWidth="2"
              />
              <text x="160" y="154" textAnchor="middle" fill="rgba(243,239,230,0.5)" fontSize="11" fontFamily="monospace">GLENOID</text>
              <text x="160" y="170" textAnchor="middle" fill="rgba(228,195,122,0.75)" fontSize="9.5" fontFamily="monospace">PEAR EN-FACE</text>

              {/* Clickable Sector Arcs (Right shoulder: 3 o'clock = Anterior right, 9 o'clock = Posterior left) */}
              {/* 11-1 Superior */}
              <path
                d="M 118 76 A 96 96 0 0 1 202 76"
                fill="none"
                stroke="#e4c37a"
                strokeWidth={selectedSector === 'superior' ? 18 : 11}
                strokeLinecap="round"
                className="si-clock-arc"
                onClick={() => setSelectedSector('superior')}
              />
              {/* 1-3 Anterosuperior */}
              <path
                d="M 210 82 A 96 96 0 0 1 256 154"
                fill="none"
                stroke="#38bdf8"
                strokeWidth={selectedSector === 'anterosuperior' ? 18 : 11}
                strokeLinecap="round"
                className="si-clock-arc"
                onClick={() => setSelectedSector('anterosuperior')}
              />
              {/* 3-6 Anteroinferior (Primary Bankart) */}
              <path
                d="M 256 166 A 96 96 0 0 1 166 256"
                fill="none"
                stroke="#f43f5e"
                strokeWidth={selectedSector === 'anteroinferior' ? 18 : 11}
                strokeLinecap="round"
                className="si-clock-arc"
                onClick={() => setSelectedSector('anteroinferior')}
              />
              {/* 6-9 Posteroinferior */}
              <path
                d="M 154 256 A 96 96 0 0 1 64 166"
                fill="none"
                stroke="#fb923c"
                strokeWidth={selectedSector === 'posteroinferior' ? 18 : 11}
                strokeLinecap="round"
                className="si-clock-arc"
                onClick={() => setSelectedSector('posteroinferior')}
              />
              {/* 9-11 Posterosuperior */}
              <path
                d="M 64 154 A 96 96 0 0 1 110 82"
                fill="none"
                stroke="#34d399"
                strokeWidth={selectedSector === 'posterosuperior' ? 18 : 11}
                strokeLinecap="round"
                className="si-clock-arc"
                onClick={() => setSelectedSector('posterosuperior')}
              />

              {/* Clock Hour Labels */}
              <text x="160" y="34" textAnchor="middle" fill="#e4c37a" fontSize="13" fontWeight="600" fontFamily="monospace">12 · SUP (SLAP)</text>
              <text x="292" y="164" textAnchor="middle" fill="#f3efe6" fontSize="12" fontWeight="600" fontFamily="monospace">3 · ANT</text>
              <text x="160" y="298" textAnchor="middle" fill="#f43f5e" fontSize="13" fontWeight="600" fontFamily="monospace">6 · INF (IGHL)</text>
              <text x="28" y="164" textAnchor="middle" fill="#f3efe6" fontSize="12" fontWeight="600" fontFamily="monospace">9 · POST</text>
            </svg>

            <div className="si-sector-pills">
              {CLOCK_SECTORS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`si-sector-pill ${selectedSector === s.id ? 'is-active' : ''}`}
                  style={{ borderColor: selectedSector === s.id ? s.tone : undefined }}
                  onClick={() => setSelectedSector(s.id)}
                >
                  <span className="si-sector-dot" style={{ background: s.tone }} />
                  <span>{s.hours}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="si-clock-detail">
            <span className="si-sector-badge" style={{ color: sectorSpec.tone, borderColor: sectorSpec.tone }}>
              {sectorSpec.hours}
            </span>
            <h3 className="si-detail-title">{sectorSpec.title}</h3>

            <div className="si-detail-block">
              <span className="subspec-detail-kicker">CAPSULOLABRAL STABILIZERS</span>
              <p>{sectorSpec.stabilizers}</p>
            </div>
            <div className="si-detail-block">
              <span className="subspec-detail-kicker">NORMAL VARIANTS (DON’T OVERCALL)</span>
              <p>{sectorSpec.variants}</p>
            </div>
            <div className="si-detail-block is-highlight">
              <span className="subspec-detail-kicker">PATHOLOGY SPECTRUM</span>
              <p>{sectorSpec.pathologies}</p>
            </div>
            <div className="si-detail-block">
              <span className="subspec-detail-kicker">OPTIMAL MRI SEQUENCE / POSITION</span>
              <p>{sectorSpec.bestPlane}</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COMPLETE LESION TAXONOMY WITH MEDICAL CROSS-SECTION SVGS */}
      {activeTab === 'taxonomy' && (
        <div className="si-taxonomy-wrap">
          <div className="si-tax-filters">
            <button
              type="button"
              className={`mc-modality-pill ${taxonomyFilter === 'variants' ? 'is-active' : ''}`}
              onClick={() => setTaxonomyFilter('variants')}
            >
              Normal Variants (2)
            </button>
            <button
              type="button"
              className={`mc-modality-pill ${taxonomyFilter === 'anterior' ? 'is-active' : ''}`}
              onClick={() => setTaxonomyFilter('anterior')}
            >
              Anterior Instability (5)
            </button>
            <button
              type="button"
              className={`mc-modality-pill ${taxonomyFilter === 'posterior-slap' ? 'is-active' : ''}`}
              onClick={() => setTaxonomyFilter('posterior-slap')}
            >
              Posterior, SLAP &amp; Cysts (3)
            </button>
          </div>

          <div className="si-lesion-grid">
            {visibleLesions.map((item) => (
              <article key={item.id} className="si-lesion-card">
                <div className="si-lesion-head">
                  <div>
                    <span className="subspec-grade-code">{item.clock}</span>
                    <h4>{item.name}</h4>
                  </div>
                </div>
                <LesionCrossSectionSvg kind={item.svgKind} />
                <div className="si-lesion-meta">
                  <div><strong>Periosteum:</strong> {item.periosteum}</div>
                  <div><strong>MRI Sign:</strong> {item.mriSign}</div>
                  <div className="si-lesion-impact"><strong>Surgical Impact:</strong> {item.consultantImpact}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: INTERACTIVE DI GIACOMO / ITOI GLENOID TRACK CALCULATOR */}
      {activeTab === 'track' && (
        <div className="si-track-wrap">
          <div className="si-track-card">
            <span className="mc-eyebrow">DI GIACOMO &amp; ITOI BIPOLAR BONE LOSS MODEL</span>
            <h3 className="si-detail-title">Interactive On-Track vs. Off-Track Calculator</h3>
            <p className="si-track-formula">
              Glenoid Track (GT) = 0.83 × D − d &nbsp;|&nbsp; Compare Hill-Sachs Interval (HSI) vs. GT
            </p>

            <div className="si-sliders">
              <label className="si-slider-row">
                <div className="si-slider-head">
                  <span>Native Glenoid Width (D)</span>
                  <strong>{glenoidD} mm</strong>
                </div>
                <input
                  type="range"
                  min={22}
                  max={34}
                  step={0.5}
                  value={glenoidD}
                  onChange={(e) => setGlenoidD(Number(e.target.value))}
                />
              </label>

              <label className="si-slider-row">
                <div className="si-slider-head">
                  <span>Anterior Glenoid Bone Loss (d)</span>
                  <strong>{boneLossD} mm ({boneLossPct}%)</strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={boneLossD}
                  onChange={(e) => setBoneLossD(Number(e.target.value))}
                />
              </label>

              <label className="si-slider-row">
                <div className="si-slider-head">
                  <span>Hill-Sachs Interval (HSI = HS width + Bone Bridge)</span>
                  <strong>{hsInterval} mm</strong>
                </div>
                <input
                  type="range"
                  min={8}
                  max={30}
                  step={0.5}
                  value={hsInterval}
                  onChange={(e) => setHsInterval(Number(e.target.value))}
                />
              </label>
            </div>

            <div className={`si-track-verdict ${isOffTrack ? 'is-offtrack' : 'is-ontrack'}`}>
              <div className="si-verdict-top">
                <ShieldAlert size={16} />
                <span>
                  {isOffTrack
                    ? `OFF-TRACK (ENGAGING) · HSI (${hsInterval} mm) > GT (${glenoidTrack} mm)`
                    : `ON-TRACK (NON-ENGAGING) · HSI (${hsInterval} mm) ≤ GT (${glenoidTrack} mm)`}
                </span>
              </div>
              <p>
                {isCriticalBoneLoss
                  ? `Subcritical/Critical Glenoid Bone Loss (${boneLossPct}% ≥ 13.5%): High failure rate with isolated soft-tissue Bankart — favor Latarjet coracoid bone-block reconstruction.`
                  : isOffTrack
                    ? `Engaging bipolar lesion with < 13.5% glenoid loss (${boneLossPct}%): Arthroscopic Bankart repair PLUS posterior infraspinatus Remplissage converts Off-Track to On-Track.`
                    : `Non-engaging lesion with low glenoid loss (${boneLossPct}%): Standard arthroscopic Bankart capsulolabral repair has excellent stability outcomes.`}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
