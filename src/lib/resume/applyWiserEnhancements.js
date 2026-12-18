import { renderStructuredSectionHtml } from './sectionSchemas.js';

function cleanPointText(value) {
  if (!value) return '';
  return String(value)
    .replace(/<\/?(strong|b|em|i|u|span)[^>]*>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function htmlToText(value) {
  return cleanPointText(value);
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function syncSectionHtml(sec, settings) {
  if (Array.isArray(sec.items) && sec.items.length > 0) {
    const html = renderStructuredSectionHtml(sec, settings);
    return {
      ...sec,
      content: html || sec.content,
      contentHtml: html || sec.contentHtml,
    };
  }
  return sec;
}

/**
 * Extracts discrete points if enhanced_html contains multiple <li> tags or newlines
 */
function extractEnhancedPoints(enhancedHtml) {
  if (!enhancedHtml) return [];
  const text = String(enhancedHtml);

  const liMatches = text.match(/<li[^>]*>(.*?)<\/li>/gi);
  if (liMatches && liMatches.length > 0) {
    return liMatches.map((m) => cleanPointText(m)).filter(Boolean);
  }

  const pMatches = text.match(/<p[^>]*>(.*?)<\/p>/gi);
  if (pMatches && pMatches.length > 1) {
    return pMatches.map((m) => cleanPointText(m)).filter(Boolean);
  }

  const clean = cleanPointText(text);
  return clean ? [clean] : [];
}

/**
 * Applies a single typed cooperative ActionProposal to { header, sections, settings }.
 * Pure & immutable — caller commits through Zustand store (preserving Ctrl+Z Undo).
 */
export function applyActionProposal({ header, sections, settings }, proposal) {
  if (!proposal || !Array.isArray(sections)) {
    return { header, sections, applied: false, message: 'Invalid proposal payload.' };
  }

  const type = String(proposal.action_type || '').toLowerCase();
  let nextHeader = header ? { ...header } : {};
  let nextSections = sections.map((s) => ({
    ...s,
    items: Array.isArray(s.items) ? s.items.map((it) => ({ ...it })) : s.items,
  }));

  const findSecIdx = (id, title) => {
    let idx = id ? nextSections.findIndex((s) => String(s.id) === String(id)) : -1;
    if (idx === -1 && title) {
      const tLow = String(title).toLowerCase().trim();
      idx = nextSections.findIndex((s) => String(s.title || '').toLowerCase().trim() === tLow);
    }
    return idx;
  };

  if (type === 'entry_reorder') {
    const idx = findSecIdx(proposal.section_id, proposal.section_title);
    if (idx === -1) return { header, sections, applied: false, message: 'Target section not found.' };
    const sec = nextSections[idx];
    const items = Array.isArray(sec.items) ? sec.items : [];
    const order = Array.isArray(proposal.ordered_item_ids) ? proposal.ordered_item_ids.map(String) : [];
    if (!items.length || order.length !== items.length) {
      return { header, sections, applied: false, message: 'Item order no longer matches section entries.' };
    }
    const byId = new Map(items.map((it) => [String(it.id), it]));
    const reordered = order.map((id) => byId.get(id)).filter(Boolean);
    if (reordered.length !== items.length) {
      return { header, sections, applied: false, message: 'Reorder validation failed; no entries changed.' };
    }
    nextSections[idx] = syncSectionHtml({ ...sec, items: reordered }, settings);
    return { header: nextHeader, sections: nextSections, applied: true, message: 'Reordered reverse-chronologically.' };
  }

  if (type === 'bullet_consolidate') {
    const idx = findSecIdx(proposal.section_id, proposal.section_title);
    if (idx === -1) return { header, sections, applied: false, message: 'Target section not found.' };
    const sec = nextSections[idx];
    const itemId = String((proposal.source_item_ids || [])[0] || '');
    const afterPts = (proposal.after_preview || []).map(cleanPointText).filter(Boolean);
    if (!afterPts.length || !Array.isArray(sec.items)) {
      return { header, sections, applied: false, message: 'No consolidated bullets provided.' };
    }
    const itemIdx = sec.items.findIndex((it) => String(it.id) === itemId);
    if (itemIdx === -1) return { header, sections, applied: false, message: 'Target entry not found.' };
    const item = sec.items[itemIdx];
    const currentPoints = Array.isArray(item.points) ? [...item.points] : [];
    const indices = Array.isArray(proposal.source_point_indices)
      ? [...new Set(proposal.source_point_indices.filter((n) => typeof n === 'number' && n >= 0 && n < currentPoints.length))].sort((a, b) => a - b)
      : [];

    let nextPoints;
    if (indices.length > 0) {
      const insertAt = indices[0];
      // Remove targeted indices descending so positions never shift
      const idxSet = new Set(indices);
      const kept = [];
      let beforeInsertCount = 0;
      currentPoints.forEach((pt, i) => {
        if (idxSet.has(i)) return;
        if (i < insertAt) beforeInsertCount += 1;
        kept.push(pt);
      });
      nextPoints = [...kept.slice(0, beforeInsertCount), ...afterPts, ...kept.slice(beforeInsertCount)];
    } else if ((proposal.before_preview || []).length > 0) {
      // Fallback: match by exact/fuzzy before_preview texts
      const beforeLower = proposal.before_preview.map((b) => cleanPointText(b).toLowerCase());
      const kept = currentPoints.filter((pt) => !beforeLower.includes(cleanPointText(pt).toLowerCase()));
      if (kept.length === currentPoints.length) {
        return { header, sections, applied: false, message: 'Could not locate original bullets to consolidate.' };
      }
      nextPoints = [...afterPts, ...kept];
    } else {
      return { header, sections, applied: false, message: 'Missing source bullet references.' };
    }

    const updatedItems = sec.items.map((it, i) => (i === itemIdx ? { ...it, points: nextPoints } : it));
    nextSections[idx] = syncSectionHtml({ ...sec, items: updatedItems }, settings);
    return { header: nextHeader, sections: nextSections, applied: true, message: `Consolidated into ${afterPts.length} crisp bullet(s).` };
  }

  if (type === 'bullet_polish') {
    const idx = findSecIdx(proposal.section_id, proposal.section_title);
    if (idx === -1) return { header, sections, applied: false, message: 'Target section not found.' };
    const afterPts = (proposal.after_preview || []).map(cleanPointText).filter(Boolean);
    const beforeTxt = cleanPointText((proposal.before_preview || [])[0] || '');
    if (!afterPts.length) return { header, sections, applied: false, message: 'Empty polish text.' };
    const itemId = (proposal.source_item_ids || [])[0];
    const ptIdx = (proposal.source_point_indices || [])[0];
    const fakeAnalysis = {
      section_enhancements: [
        {
          section_id: nextSections[idx].id,
          section_title: nextSections[idx].title,
          suggestions: [
            {
              item_id: itemId,
              point_index: ptIdx,
              original_text: beforeTxt,
              enhanced_html: afterPts.map((p) => `<li>${p}</li>`).join(''),
            },
          ],
        },
      ],
    };
    const { sections: updated, appliedCount } = applyWiserEnhancementsToSections(nextSections, fakeAnalysis, settings);
    return {
      header: nextHeader,
      sections: updated,
      applied: appliedCount > 0,
      message: appliedCount > 0 ? 'Bullet upgraded.' : 'Could not match target bullet.',
    };
  }

  if (type === 'entry_move') {
    const srcIdx = findSecIdx(proposal.section_id, proposal.section_title);
    if (srcIdx === -1) return { header, sections, applied: false, message: 'Source section not found.' };
    const srcSec = nextSections[srcIdx];
    const itemIds = new Set((proposal.source_item_ids || []).map(String));
    if (!Array.isArray(srcSec.items) || itemIds.size === 0) {
      return { header, sections, applied: false, message: 'No entry specified to move.' };
    }
    const movedItems = srcSec.items.filter((it) => itemIds.has(String(it.id)));
    if (!movedItems.length) return { header, sections, applied: false, message: 'Entry not found in source section.' };
    const remaining = srcSec.items.filter((it) => !itemIds.has(String(it.id)));
    nextSections[srcIdx] = syncSectionHtml({ ...srcSec, items: remaining }, settings);

    const tgtType = proposal.target_section_type || 'certifications';
    let tgtIdx = findSecIdx(proposal.target_section_id, proposal.target_section_title);
    if (tgtIdx === -1) {
      tgtIdx = nextSections.findIndex((s) => String(s.type || '').toLowerCase() === String(tgtType).toLowerCase());
    }

    const mappedItems = movedItems.map((it) => {
      if (tgtType === 'certifications' && !it.name) {
        return {
          id: it.id,
          name: [it.institution, it.degree].filter(Boolean).join(' — ') || it.title || 'Qualification',
          issuer: it.degree && it.institution ? it.institution : '',
          date: it.end_date || it.start_date || it.date || '',
          url: it.url || '',
        };
      }
      return it;
    });

    if (tgtIdx !== -1) {
      const tgt = nextSections[tgtIdx];
      nextSections[tgtIdx] = syncSectionHtml(
        { ...tgt, items: [...(tgt.items || []), ...mappedItems] },
        settings
      );
    } else {
      const newSec = {
        id: 'sec_' + Math.random().toString(36).substring(2, 9),
        type: tgtType,
        title: proposal.target_section_title || (tgtType === 'certifications' ? 'Certifications & Qualifications' : 'Additional Qualifications'),
        visible: true,
        order: nextSections.length,
        items: mappedItems,
        content: '',
        contentHtml: '',
        headingAlign: 'left',
        headingBold: true,
        headingUppercase: true,
        showDividerAfterHeading: true,
        links: [],
      };
      nextSections.push(syncSectionHtml(newSec, settings));
    }
    return { header: nextHeader, sections: nextSections, applied: true, message: 'Moved entry to target section.' };
  }

  if (type === 'section_modernize') {
    const idx = findSecIdx(proposal.section_id, proposal.section_title);
    if (idx === -1) return { header, sections, applied: false, message: 'Target section not found.' };
    const afterText = (proposal.after_preview || []).map(cleanPointText).filter(Boolean).join(' ');
    if (!afterText) return { header, sections, applied: false, message: 'No modernized content provided.' };
    const html = `<p>${afterText}</p>`;
    const oldTitle = String(nextSections[idx].title || '');
    const newTitle = /^objective$/i.test(oldTitle.trim()) ? 'Professional Summary' : oldTitle;
    const newType = /^objective$/i.test(oldTitle.trim()) ? 'summary' : nextSections[idx].type;
    nextSections[idx] = {
      ...nextSections[idx],
      title: newTitle,
      type: newType,
      content: html,
      contentHtml: html,
    };
    return { header: nextHeader, sections: nextSections, applied: true, message: `Updated ${newTitle}.` };
  }

  if (type === 'header_modernize' && proposal.header_patch && typeof proposal.header_patch === 'object') {
    nextHeader = { ...nextHeader, ...proposal.header_patch };
    return { header: nextHeader, sections: nextSections, applied: true, message: 'Header condensed to modern format.' };
  }

  if (type === 'section_remove_flagged') {
    const idx = findSecIdx(proposal.section_id, proposal.section_title);
    if (idx === -1) return { header, sections, applied: false, message: 'Section already removed.' };
    // Non-destructive hide first (user can re-enable anytime or Ctrl+Z)
    nextSections[idx] = { ...nextSections[idx], visible: false };
    return { header: nextHeader, sections: nextSections, applied: true, message: 'Section hidden from resume (restore anytime in Sections panel).' };
  }

  if (type === 'typo_cleanup') {
    const reps = Array.isArray(proposal.replacements) ? proposal.replacements : [];
    if (!reps.length) return { header, sections, applied: false, message: 'No typo replacements found.' };
    let changes = 0;

    const applyReps = (str) => {
      if (typeof str !== 'string' || !str) return str;
      let out = str;
      reps.forEach((r) => {
        if (!r?.wrong || !r?.right) return;
        const rx = new RegExp(escapeRegExp(r.wrong), 'gi');
        if (rx.test(out)) {
          out = out.replace(rx, r.right);
          changes += 1;
        }
      });
      return out;
    };

    nextSections = nextSections.map((sec) => {
      const nextTitle = applyReps(sec.title);
      const nextItems = Array.isArray(sec.items)
        ? sec.items.map((it) => {
            const copy = { ...it };
            ['title', 'company', 'institution', 'degree', 'summary', 'name'].forEach((k) => {
              if (typeof copy[k] === 'string') copy[k] = applyReps(copy[k]);
            });
            if (Array.isArray(copy.points)) copy.points = copy.points.map((p) => applyReps(p));
            return copy;
          })
        : sec.items;
      const nextContent = typeof sec.content === 'string' ? applyReps(sec.content) : sec.content;
      const nextHtml = typeof sec.contentHtml === 'string' ? applyReps(sec.contentHtml) : sec.contentHtml;
      return syncSectionHtml(
        { ...sec, title: nextTitle, items: nextItems, content: nextContent, contentHtml: nextHtml },
        settings
      );
    });
    return { header: nextHeader, sections: nextSections, applied: changes > 0, message: `Fixed ${changes} typo occurrence(s).` };
  }

  return { header, sections, applied: false, message: 'Manual review required for this proposal.' };
}

/**
 * Applies only verified low-risk, lossless proposals automatically.
 */
export function applyAllSafeProposals({ header, sections, settings }, proposals = []) {
  const safeList = (proposals || []).filter(
    (p) =>
      p &&
      p.auto_apply_safe === true &&
      p.risk_level === 'low' &&
      (!Array.isArray(p.dropped_facts) || p.dropped_facts.length === 0) &&
      p.action_type !== 'section_remove_flagged' &&
      p.action_type !== 'clarification_request'
  );
  // Apply structural reorders/typos first, then consolidations/polishes
  const priority = { typo_cleanup: 0, entry_reorder: 1, bullet_consolidate: 2, bullet_polish: 3 };
  safeList.sort((a, b) => (priority[a.action_type] ?? 9) - (priority[b.action_type] ?? 9));

  let curHeader = header;
  let curSections = sections;
  const appliedIds = [];
  for (const prop of safeList) {
    const res = applyActionProposal({ header: curHeader, sections: curSections, settings }, prop);
    if (res.applied) {
      curHeader = res.header;
      curSections = res.sections;
      appliedIds.push(String(prop.id));
    }
  }
  return { header: curHeader, sections: curSections, appliedIds, appliedCount: appliedIds.length };
}

/**
 * Applies suggestions directly to structured section items (preserving 1 point per <li>)
 */
function applySuggestionsToStructuredItems(items, suggestions) {
  if (!Array.isArray(items) || !suggestions?.length) return { items, appliedCount: 0 };
  let appliedCount = 0;

  const nextItems = items.map((item) => {
    if (!Array.isArray(item.points)) return item;
    let nextPoints = [...item.points];

    suggestions.forEach((sug) => {
      const enhancedPoints = extractEnhancedPoints(sug.enhanced_html || sug.enhanced_text);
      if (!enhancedPoints.length) return;

      const origClean = htmlToText(sug.original_text).toLowerCase();

      if (
        sug.item_id === item.id &&
        typeof sug.point_index === 'number' &&
        sug.point_index >= 0 &&
        sug.point_index < nextPoints.length
      ) {
        nextPoints.splice(sug.point_index, 1, ...enhancedPoints);
        appliedCount += 1;
        return;
      }

      if (origClean && origClean.length > 8) {
        let bestIdx = -1;
        let bestScore = 0;

        nextPoints.forEach((pt, idx) => {
          const ptClean = pt.toLowerCase().trim();
          if (ptClean === origClean || ptClean.includes(origClean) || origClean.includes(ptClean)) {
            bestIdx = idx;
            bestScore = 1.0;
            return;
          }
          const origWords = origClean.split(/\s+/).filter((w) => w.length >= 3);
          if (origWords.length > 0) {
            const matched = origWords.filter((w) => ptClean.includes(w)).length;
            const score = matched / origWords.length;
            if (score > 0.55 && score > bestScore) {
              bestScore = score;
              bestIdx = idx;
            }
          }
        });

        if (bestIdx !== -1 && bestScore >= 0.55) {
          nextPoints.splice(bestIdx, 1, ...enhancedPoints);
          appliedCount += 1;
        }
      }
    });

    return { ...item, points: nextPoints };
  });

  return { items: nextItems, appliedCount };
}

export function applyWiserEnhancementsToSections(sections, analysis, settings = undefined) {
  const enhancements = analysis?.section_enhancements || [];
  if (!Array.isArray(sections) || enhancements.length === 0) {
    return { sections, appliedCount: 0 };
  }

  let totalApplied = 0;
  const next = sections.map((sec) => {
    const match = enhancements.find(
      (s) =>
        s.section_id === sec.id ||
        s.section_title?.toLowerCase().trim() === sec.title?.toLowerCase().trim()
    );
    if (!match?.suggestions?.length) return sec;

    if (Array.isArray(sec.items) && sec.items.length > 0) {
      const { items: updatedItems, appliedCount } = applySuggestionsToStructuredItems(
        sec.items,
        match.suggestions
      );
      totalApplied += appliedCount;
      const updatedHtml = renderStructuredSectionHtml({ ...sec, items: updatedItems }, settings);
      return {
        ...sec,
        items: updatedItems,
        contentHtml: updatedHtml || sec.contentHtml,
      };
    }

    let html = sec.content ?? sec.contentHtml ?? '';
    if (typeof html !== 'string') html = '';
    for (const sug of match.suggestions) {
      const orig = (sug.original_text || '').trim();
      const enhanced = (sug.enhanced_html || '').trim();
      if (orig && html.includes(orig)) {
        html = html.replace(orig, enhanced);
        totalApplied += 1;
      }
    }
    return { ...sec, content: html, contentHtml: html };
  });

  return { sections: next, appliedCount: totalApplied };
}
