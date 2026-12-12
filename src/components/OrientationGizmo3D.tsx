import type { CSSProperties } from 'react';

export interface OrientationGizmo3DProps {
  basis: {
    rx: number;
    ry: number;
    rz: number;
    ux: number;
    uy: number;
    uz: number;
    fx: number;
    fy: number;
    fz: number;
  } | null;
  labels?: {
    posX: string;
    negX: string;
    posY: string;
    negY: string;
    posZ: string;
    negZ: string;
  };
}

interface AxisPole {
  key: 'posX' | 'negX' | 'posY' | 'negY' | 'posZ' | 'negZ';
  label: string;
  vx: number;
  vy: number;
  vz: number;
  tone: 'gold' | 'lateral' | 'slate';
}

interface ProjectedPole extends AxisPole {
  sx: number;
  sy: number;
  depth: number;
  x: number;
  y: number;
  radial: number;
}

const DEFAULT_LABELS = {
  posX: 'L',
  negX: 'R',
  posY: 'S',
  negY: 'I',
  posZ: 'A',
  negZ: 'P',
} as const;

const CENTER = 32;
const ARM_RADIUS = 20.5;

const CONTAINER_STYLE: CSSProperties = {
  position: 'absolute',
  top: 12,
  right: 16,
  width: 64,
  height: 64,
  pointerEvents: 'none',
  userSelect: 'none',
  zIndex: 18,
};

function normalizeVec(x: number, y: number, z: number, fallback: [number, number, number]): [number, number, number] {
  const len = Math.hypot(x, y, z);
  if (!Number.isFinite(len) || len < 1e-5) return fallback;
  return [x / len, y / len, z / len];
}

/**
 * Compact 64x64px architectural darkroom 3D Anatomical Orientation Axis Gizmo.
 * Pure SVG projection driven by the live Three.js camera basis with zero extra WebGL context.
 */
export function OrientationGizmo3D({ basis, labels }: OrientationGizmo3DProps) {
  const lbl = labels ?? DEFAULT_LABELS;

  const [rx, ry, rz] = basis
    ? normalizeVec(basis.rx, basis.ry, basis.rz, [1, 0, 0])
    : ([1, 0, 0] as [number, number, number]);
  const [ux, uy, uz] = basis
    ? normalizeVec(basis.ux, basis.uy, basis.uz, [0, 1, 0])
    : ([0, 1, 0] as [number, number, number]);

  // Right-handed outward view normal (r x u) is invariant to whether caller passes +Z or -Z as f;
  // fall back to caller's f only if r and u are ever degenerate.
  const cxOut = ry * uz - rz * uy;
  const cyOut = rz * ux - rx * uz;
  const czOut = rx * uy - ry * ux;
  const crossLen = Math.hypot(cxOut, cyOut, czOut);
  const [zx, zy, zz] =
    crossLen > 1e-4
      ? ([cxOut / crossLen, cyOut / crossLen, czOut / crossLen] as [number, number, number])
      : basis
        ? normalizeVec(basis.fx, basis.fy, basis.fz, [0, 0, 1])
        : ([0, 0, 1] as [number, number, number]);

  const poles: AxisPole[] = [
    { key: 'posX', label: lbl.posX, vx: 1, vy: 0, vz: 0, tone: 'lateral' },
    { key: 'negX', label: lbl.negX, vx: -1, vy: 0, vz: 0, tone: 'lateral' },
    { key: 'posY', label: lbl.posY, vx: 0, vy: 1, vz: 0, tone: 'gold' },
    { key: 'negY', label: lbl.negY, vx: 0, vy: -1, vz: 0, tone: 'slate' },
    { key: 'posZ', label: lbl.posZ, vx: 0, vy: 0, vz: 1, tone: 'gold' },
    { key: 'negZ', label: lbl.negZ, vx: 0, vy: 0, vz: -1, tone: 'slate' },
  ];

  const projected: ProjectedPole[] = poles.map((p) => {
    const sx = p.vx * rx + p.vy * ry + p.vz * rz;
    const sy = -(p.vx * ux + p.vy * uy + p.vz * uz);
    const depth = p.vx * zx + p.vy * zy + p.vz * zz;
    const radial = Math.hypot(sx, sy);
    return {
      ...p,
      sx,
      sy,
      depth,
      radial,
      x: CENTER + sx * ARM_RADIUS,
      y: CENTER + sy * ARM_RADIUS,
    };
  });

  // Painter's algorithm: draw farthest poles first so foreground axes always sit cleanly on top
  projected.sort((a, b) => a.depth - b.depth);

  return (
    <div
      className="v2-s3d-orient-gizmo"
      style={CONTAINER_STYLE}
      aria-hidden="true"
    >
      <svg
        width={64}
        height={64}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ display: 'block', overflow: 'visible' }}
      >
        {/* Subtle darkroom architectural compass dial */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={30}
          fill="rgba(8, 11, 20, 0.58)"
          stroke="rgba(242, 237, 228, 0.11)"
          strokeWidth={0.9}
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={15.5}
          stroke="rgba(242, 237, 228, 0.05)"
          strokeWidth={0.75}
          strokeDasharray="1.5 2.5"
        />

        {/* Origin focal pip (behind foreground pole badges) */}
        <circle cx={CENTER} cy={CENTER} r={1.5} fill="#d6b676" opacity={0.75} />

        {/* Back-to-front stems & anatomical pole badges */}
        {projected.map((pole) => {
          const depth01 = (pole.depth + 1) * 0.5; // 0 = far away, 1 = facing viewer
          const isOccludedRear = pole.depth < -0.82 && pole.radial < 0.36;
          const opacity = isOccludedRear
            ? 0.14
            : pole.tone === 'gold'
              ? 0.58 + depth01 * 0.42
              : pole.tone === 'lateral'
                ? 0.44 + depth01 * 0.48
                : 0.34 + depth01 * 0.44;

          const nodeRadius =
            pole.tone === 'gold'
              ? 5.6 + depth01 * 0.8
              : pole.tone === 'lateral'
                ? 5.1 + depth01 * 0.65
                : 4.7 + depth01 * 0.55;

          const stemStroke =
            pole.tone === 'gold'
              ? '#d6b676'
              : pole.tone === 'lateral'
                ? 'rgba(242, 237, 228, 0.42)'
                : 'rgba(140, 150, 169, 0.38)';

          const stemWidth = pole.tone === 'gold' ? 1.25 : 0.95;

          const badgeFill =
            pole.tone === 'gold'
              ? pole.depth >= -0.15
                ? '#d6b676'
                : 'rgba(214, 182, 118, 0.24)'
              : pole.tone === 'lateral'
                ? 'rgba(11, 15, 26, 0.92)'
                : 'rgba(8, 11, 20, 0.88)';

          const badgeStroke =
            pole.tone === 'gold'
              ? pole.depth >= -0.15
                ? '#e7cca0'
                : 'rgba(214, 182, 118, 0.65)'
              : pole.tone === 'lateral'
                ? 'rgba(242, 237, 228, 0.38)'
                : 'rgba(140, 150, 169, 0.34)';

          const textColor =
            pole.tone === 'gold'
              ? pole.depth >= -0.15
                ? '#080a12'
                : '#e7cca0'
              : pole.tone === 'lateral'
                ? '#f2ede4'
                : '#8c96a9';

          return (
            <g key={pole.key} opacity={opacity}>
              {pole.radial > 0.08 && (
                <line
                  x1={CENTER}
                  y1={CENTER}
                  x2={pole.x}
                  y2={pole.y}
                  stroke={stemStroke}
                  strokeWidth={stemWidth}
                  strokeLinecap="round"
                />
              )}
              <circle
                cx={pole.x}
                cy={pole.y}
                r={nodeRadius}
                fill={badgeFill}
                stroke={badgeStroke}
                strokeWidth={0.85}
              />
              {!isOccludedRear && (
                <text
                  x={pole.x}
                  y={pole.y}
                  fill={textColor}
                  textAnchor="middle"
                  dominantBaseline="central"
                  style={{
                    fontFamily: "var(--v2-font-mono, 'DM Mono', ui-monospace, monospace)",
                    fontSize: '9px',
                    fontWeight: pole.tone === 'gold' ? 600 : 500,
                    letterSpacing: '0.02em',
                  }}
                >
                  {pole.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
