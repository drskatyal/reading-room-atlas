import type { AppWorkspaceMode, JointId } from '../types/atlas';

export const JOINT_ORDER: JointId[] = [
  'ankle',
  'knee',
  'shoulder',
  'wrist',
  'elbow',
  'hip',
];

const JOINT_SET = new Set<string>(JOINT_ORDER);

function isJointId(val: string): val is JointId {
  return JOINT_SET.has(val);
}

function parseModeSlug(slug: string | undefined): AppWorkspaceMode {
  switch (slug) {
    case '3d':
    case 'fullscreen-3d':
      return 'fullscreen-3d';
    case 'pathology':
    case 'pathologies':
      return 'pathology';
    case 'report-guide':
    case 'how-to-read':
    case 'reporting':
      return 'report-guide';
    case 'quiz':
      return 'quiz';
    case 'anatomy':
    default:
      return 'anatomy';
  }
}

export function modeToSlug(mode: Exclude<AppWorkspaceMode, 'landing'>): string {
  switch (mode) {
    case 'module-overview':
      return 'overview';
    case 'masterclass':
      return 'learn';
    case 'subspecialty':
      return 'curriculum';
    case 'studio3d':
      return 'studio';
    case 'fullscreen-3d':
      return '3d';
    case 'pathology':
      return 'pathology';
    case 'report-guide':
      return 'report-guide';
    case 'quiz':
      return 'quiz';
    case 'anatomy':
    default:
      return 'anatomy';
  }
}

export function parseRoute(
  pathname: string,
  search = ''
): {
  jointId: JointId;
  mode: AppWorkspaceMode;
  moduleParam?: string;
  slideParam?: string;
  curriculumId?: string;
} {
  const clean = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);
  const rawMod = params.get('module');
  const moduleParam = rawMod && rawMod.trim().length > 0 ? rawMod.trim() : undefined;

  if (clean === '/') {
    return { jointId: 'ankle', mode: 'landing' };
  }

  const parts = clean.replace(/^\/+/, '').split('/').filter(Boolean);
  if (parts.length === 0) {
    return { jointId: 'ankle', mode: 'landing' };
  }

  const [first, second, third] = parts;

  // Interactive 3D Studio: /studio/<studioId> or /studio/<studioId>/<typeId>
  if (first === 'studio' && second) {
    return {
      jointId: 'ankle',
      mode: 'studio3d',
      curriculumId: second,
      slideParam: third,
    };
  }

  // Multi-organ subspecialty module player: /curriculum/<curriculumId> or /curriculum/<curriculumId>/<slideId>
  if (first === 'curriculum' && second) {
    return {
      jointId: 'ankle',
      mode: 'subspecialty',
      curriculumId: second,
      slideParam: third,
    };
  }

  // Editorial module overview: /modules/<joint>
  if (first === 'modules' && second && isJointId(second)) {
    return {
      jointId: second,
      mode: 'module-overview',
      moduleParam,
    };
  }

  // Editorial narrated slide-deck player: /learn/<joint> or /learn/<joint>/<slideId>
  if (first === 'learn' && second && isJointId(second)) {
    return {
      jointId: second,
      mode: 'masterclass',
      moduleParam,
      slideParam: third,
    };
  }

  if (isJointId(first)) {
    return {
      jointId: first,
      mode: parseModeSlug(second),
      moduleParam,
    };
  }

  // Legacy single-joint Knee URLs (/anatomy, /3d, /pathology, /report-guide, /quiz)
  if (
    first === 'anatomy' ||
    first === '3d' ||
    first === 'fullscreen-3d' ||
    first === 'pathology' ||
    first === 'pathologies' ||
    first === 'report-guide' ||
    first === 'how-to-read' ||
    first === 'reporting' ||
    first === 'quiz'
  ) {
    return {
      jointId: 'knee',
      mode: parseModeSlug(first),
      moduleParam,
    };
  }

  return { jointId: 'ankle', mode: 'landing' };
}

export function buildRoute(
  jointId: JointId,
  mode: AppWorkspaceMode,
  moduleId?: string,
  slideId?: string,
  curriculumId?: string
): string {
  if (mode === 'landing') return '/';
  if (mode === 'studio3d' && curriculumId) {
    return slideId && slideId.trim().length > 0
      ? `/studio/${encodeURIComponent(curriculumId)}/${encodeURIComponent(slideId.trim())}`
      : `/studio/${encodeURIComponent(curriculumId)}`;
  }
  if (mode === 'subspecialty' && curriculumId) {
    return slideId && slideId.trim().length > 0
      ? `/curriculum/${encodeURIComponent(curriculumId)}/${encodeURIComponent(slideId.trim())}`
      : `/curriculum/${encodeURIComponent(curriculumId)}`;
  }
  if (mode === 'module-overview') return `/modules/${jointId}`;
  if (mode === 'masterclass') {
    return slideId && slideId.trim().length > 0
      ? `/learn/${jointId}/${encodeURIComponent(slideId.trim())}`
      : `/learn/${jointId}`;
  }
  const base = `/${jointId}/${modeToSlug(mode)}`;
  if (moduleId && moduleId.trim().length > 0) {
    return `${base}?module=${encodeURIComponent(moduleId.trim())}`;
  }
  return base;
}
