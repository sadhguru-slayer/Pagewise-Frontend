'use client';

export function parseUtcDate(dateStr) {
  if (dateStr instanceof Date) return dateStr;
  if (typeof dateStr === 'string') {
    const trimmed = dateStr.trim();
    const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
    return new Date(hasTz ? trimmed : `${trimmed}Z`);
  }
  return new Date(dateStr);
}

export function relativeDate(dateStr) {
  if (!dateStr) return '';
  const parsed = parseUtcDate(dateStr);
  const diff = Math.max(0, Date.now() - parsed.getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function atsTextTone(score) {
  if (score === null || score === undefined) return 'text-zinc-500';
  if (score >= 80) return 'text-emerald-400';
  if (score >= 60) return 'text-[#D49A6A]';
  return 'text-rose-400';
}

export function formatPlanLabel(planStatus) {
  const type = planStatus?.plan_type;
  if (type === 'pilot') return 'Pilot';
  if (type === 'pro_monthly') return 'Pro';
  if (type === 'day_pass') return 'Day Pass';
  return 'Free';
}
