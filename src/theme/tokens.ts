export const colors = {
  bg: '#eef0f4',
  surface: '#ffffff',
  ink: '#14161f',
  muted: '#6a7083',
  line: '#dde0e8',
  accent: '#3b3bdc',
  accentDark: '#2c2cc0',
  accentSoft: '#e8e8fb',
  sidebar: '#171a2e',
  sidebarMuted: '#8a8fb0',
  sidebarText: '#c9cce0',
  ok: '#17794d',
  okSoft: '#dcf3e6',
  err: '#b3261e',
  errSoft: '#fbe0de',
  warn: '#7d5a00',
  warnSoft: '#fdf0cf',
  neutralBadgeBg: '#e6e8ee',
  neutralBadgeText: '#444a5e',
  track: '#eceef3',
};

export const STATUS_EVENTO_LIST = [
  'PLANEJADO',
  'CONFIRMADO',
  'EM_ANDAMENTO',
  'CONCLUIDO',
  'CANCELADO',
] as const;

export const STATUS_INSCRICAO_LIST = ['ATIVA', 'PENDENTE', 'CANCELADA'] as const;

export function formatStatusLabel(status?: string): string {
  if (!status) return '—';
  const clean = String(status).replace(/_/g, ' ').toLowerCase();
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function getStatusColors(status?: string): { bg: string; text: string } {
  switch (status) {
    case 'CONFIRMADO':
    case 'ATIVA':
      return { bg: colors.okSoft, text: colors.ok };
    case 'EM_ANDAMENTO':
      return { bg: '#e1e1fb', text: colors.accentDark };
    case 'PLANEJADO':
    case 'PENDENTE':
      return { bg: colors.warnSoft, text: colors.warn };
    case 'CANCELADO':
    case 'CANCELADA':
      return { bg: colors.errSoft, text: colors.err };
    default:
      return { bg: colors.neutralBadgeBg, text: colors.neutralBadgeText };
  }
}

export function formatDateBR(isoDate?: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateTimeBR(isoDateTime?: string): string {
  if (!isoDateTime) return '—';
  const datePart = formatDateBR(isoDateTime.slice(0, 10));
  const timePart = isoDateTime.length >= 16 ? isoDateTime.slice(11, 16) : '';
  return timePart ? `${datePart}, ${timePart}` : datePart;
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
