import { renderTiptapJson } from './renderTiptap.js';
import { renderStructuredSectionHtml, isStructuredSection, getSectionType } from './sectionSchemas.js';

/**
 * Deterministic lightweight FNV-1a content signature for the current resume.
 * Changes immediately when the user edits bullets, header fields, sections, or imports data.
 */
export function computeClientResumeSignature({ header, sections } = {}) {
  try {
    const cleanHeader = {
      name: header?.name || '',
      email: header?.email || '',
      phone: header?.phone || '',
      location: header?.location || '',
      linkedin: header?.linkedin || '',
      github: header?.github || '',
      website: header?.website || '',
      contactLine: header?.contactLine || '',
      customLinks: Array.isArray(header?.customLinks) ? header.customLinks : [],
    };
    const cleanSections = (Array.isArray(sections) ? sections : []).map((sec) => ({
      id: sec?.id || '',
      type: sec?.type || getSectionType(sec),
      title: sec?.title || '',
      visible: sec?.visible !== false,
      order: sec?.order ?? 0,
      items: Array.isArray(sec?.items) ? sec.items : [],
      content: typeof sec?.content === 'string'
        ? sec.content
        : (sec?.contentHtml || (sec?.content ? renderTiptapJson(sec.content) : '')),
      links: Array.isArray(sec?.links) ? sec.links : [],
    }));
    const raw = JSON.stringify({ h: cleanHeader, s: cleanSections });
    let hash = 0x811c9dc5;
    for (let i = 0; i < raw.length; i += 1) {
      hash ^= raw.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  } catch {
    return '';
  }
}

/**
 * Serializes the EXACT current resume state from Zustand into the backend payload contract.
 * Preserves ALL metadata (type, order, visible, links, items for ANY section with items).
 */
export function buildCurrentResumeSnapshot(state) {
  const {
    resumeId,
    resumeName,
    header,
    settings,
    sections,
    targetAtsScore,
    appliedSuggestionKeys = [],
    appliedBulletIndexKeys = [],
    activeJdAnalysis = null,
  } = state || {};

  const safeSections = Array.isArray(sections) ? sections : [];

  const appliedBulletIds = new Set();
  (appliedBulletIndexKeys || []).forEach((k) => {
    if (k) appliedBulletIds.add(String(k));
  });
  (appliedSuggestionKeys || []).forEach((k) => {
    if (k) appliedBulletIds.add(String(k));
  });
  (activeJdAnalysis?.section_enhancements || []).forEach((sec) => {
    (sec.suggestions || []).forEach((sug) => {
      if (appliedSuggestionKeys?.includes(String(sug.id))) {
        if (sug.item_id != null && sug.point_index != null) {
          appliedBulletIds.add(`${sug.item_id}:${sug.point_index}`);
        }
      }
    });
  });

  const appliedList = Array.from(appliedBulletIds);

  const serializedSections = safeSections.map((sec, idx) => {
    const inferredType = sec?.type || getSectionType(sec);
    const hasItems = Array.isArray(sec?.items) && sec.items.length > 0;
    const structured = hasItems || isStructuredSection(sec);
    const renderedHtml = (() => {
      if (hasItems) {
        return renderStructuredSectionHtml({ ...sec, type: inferredType }, settings) || sec.contentHtml || '';
      }
      if (typeof sec?.content === 'string' && sec.content.trim()) {
        return sec.content;
      }
      if (sec?.content && typeof sec.content === 'object') {
        return renderTiptapJson(sec.content) || sec.contentHtml || '';
      }
      return sec?.contentHtml || '';
    })();

    return {
      id: sec?.id,
      type: inferredType,
      title: sec?.title,
      order: sec?.order ?? idx,
      visible: sec?.visible !== false,
      links: Array.isArray(sec?.links) ? sec.links : [],
      content: renderedHtml,
      contentHtml: renderedHtml,
      items: structured ? (Array.isArray(sec?.items) ? sec.items : []) : undefined,
    };
  });

  const clientSignature = computeClientResumeSignature({ header, sections: safeSections });

  return {
    appliedBulletIds: appliedList,
    clientSignature,
    currentResumeOverride: {
      id: resumeId || null,
      name: resumeName || 'Untitled Resume',
      target_ats_score: targetAtsScore ?? null,
      applied_bullet_ids: appliedList,
      header_json: header || {},
      settings_json: settings || {},
      sections_json: serializedSections,
    },
  };
}
