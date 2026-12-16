export function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 11);
}

export function reorder(arr, from, to) {
  const copy = [...arr];
  const [removed] = copy.splice(from, 1);
  copy.splice(to, 0, removed);
  return copy.map((item, index) => ({ ...item, order: index }));
}

export function deepClone(val) {
  return JSON.parse(JSON.stringify(val));
}

export function sanitiseUrl(url) {
  try {
    const u = new URL(url);
    if (u.protocol === 'http:' || u.protocol === 'https:') return url;
    return null;
  } catch {
    return null;
  }
}

import { buildResumeCss } from './renderDocument';

export function buildPdfCss(settings, header) {
  return buildResumeCss(settings, header);
}

function parseUtcDate(value) {
  if (value instanceof Date) return value;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
    return new Date(hasTz ? trimmed : `${trimmed}Z`);
  }
  return new Date(value);
}

export function formatRelativeTime(date) {
  if (!date) return 'Not saved';
  const now = new Date();
  const d = parseUtcDate(date);
  const diffMs = Math.max(0, now - d);
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSec < 30) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
