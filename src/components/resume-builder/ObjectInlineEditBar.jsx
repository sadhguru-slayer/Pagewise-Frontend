'use client';

import { useState, useEffect, useRef } from 'react';
import { Wand2, CornerDownLeft, Loader2, X, Check, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { resumesApi } from '@/lib/api';
import InlineDiffBlock from './InlineDiffBlock';

const QUICK_CHIPS_BY_TYPE = {
  experience: ['Fix grammar & typos', 'Tighten bullets', 'Combine duplicates', 'Extract tech stack'],
  projects: ['Fix grammar & typos', 'Make bullets concise', 'Extract tech stack'],
  education: ['Fix typos', 'Format degree cleanly'],
  skills: ['Deduplicate & format', 'Fix capitalization'],
  certifications: ['Fix typos & casing', 'Format issuer cleanly'],
};

const FIELD_LABELS = {
  title: 'Role Title',
  company: 'Company',
  location: 'Location',
  start_date: 'Start Date',
  end_date: 'End Date',
  current: 'Current',
  summary: 'Summary',
  tech_stack: 'Tech Stack',
  project_title: 'Project Name',
  role: 'Role',
  institution: 'Institution',
  degree: 'Degree',
  gpa: 'GPA / Honors',
  category: 'Category',
  skills: 'Skills',
  name: 'Certification',
  issuer: 'Issuer',
  date: 'Date',
  url: 'Credential URL',
  links: 'Links',
};

export default function ObjectInlineEditBar({
  item,
  sectionType = 'experience',
  sectionTitle = '',
  resumeId = null,
  onApplyPatch,
  onClose,
}) {
  const inputRef = useRef(null);
  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [dismissedIds, setDismissedIds] = useState(new Set());
  const [appliedIds, setAppliedIds] = useState(new Set());

  const chips = QUICK_CHIPS_BY_TYPE[sectionType] || QUICK_CHIPS_BY_TYPE.experience;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (customQuery) => {
    const query = (customQuery ?? instruction).trim();
    if (!query) return;
    setLoading(true);
    setError('');
    setResult(null);
    setDismissedIds(new Set());
    setAppliedIds(new Set());

    try {
      const res = await resumesApi.inlineEditObject({
        item,
        sectionType,
        instruction: query,
        sectionTitle,
        resumeId,
      });
      if (res?.success && res.data) {
        const totalChanges = (res.data.field_diffs?.length || 0) + (res.data.bullet_diffs?.length || 0);
        if (totalChanges === 0) {
          toast('No changes needed for this entry.');
          onClose?.();
          return;
        }
        setResult(res.data);
      } else {
        setError('Could not generate edits for this entry.');
      }
    } catch (err) {
      setError(err.message || 'Quick edit failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const pendingFieldDiffs = (result?.field_diffs || []).filter(
    (d) => !dismissedIds.has(`f:${d.field}`) && !appliedIds.has(`f:${d.field}`)
  );
  const pendingBulletDiffs = (result?.bullet_diffs || []).filter(
    (d) => !dismissedIds.has(`b:${d.id}`) && !appliedIds.has(`b:${d.id}`)
  );
  const totalPending = pendingFieldDiffs.length + pendingBulletDiffs.length;

  const acceptFieldDiff = (diff) => {
    onApplyPatch?.({ [diff.field]: diff.after });
    setAppliedIds((prev) => new Set(prev).add(`f:${diff.field}`));
    toast.success(`Updated ${FIELD_LABELS[diff.field] || diff.field}.`);
  };

  const acceptBulletDiff = (diff) => {
    const currentPoints = Array.isArray(item.points) ? [...item.points] : [];
    if (diff.kind === 'group') {
      onApplyPatch?.({ points: diff.after_list });
    } else if (typeof diff.index === 'number' && diff.index >= 0 && diff.index < currentPoints.length) {
      currentPoints[diff.index] = diff.after;
      onApplyPatch?.({ points: currentPoints });
    }
    setAppliedIds((prev) => new Set(prev).add(`b:${diff.id}`));
    toast.success('Updated bullet.');
  };

  const acceptAllPending = () => {
    const patch = {};
    pendingFieldDiffs.forEach((d) => {
      patch[d.field] = d.after;
    });
    if (pendingBulletDiffs.length > 0) {
      const groupDiff = pendingBulletDiffs.find((d) => d.kind === 'group');
      if (groupDiff) {
        patch.points = groupDiff.after_list;
      } else {
        const nextPoints = Array.isArray(item.points) ? [...item.points] : [];
        pendingBulletDiffs.forEach((d) => {
          if (typeof d.index === 'number' && d.index >= 0 && d.index < nextPoints.length) {
            nextPoints[d.index] = d.after;
          }
        });
        patch.points = nextPoints;
      }
    }
    if (Object.keys(patch).length > 0) {
      onApplyPatch?.(patch);
      toast.success('Applied all changes to this entry.');
    }
    onClose?.();
  };

  useEffect(() => {
    if (result && totalPending === 0) {
      onClose?.();
    }
  }, [result, totalPending, onClose]);

  return (
    <div
      className="rounded-lg bg-[#0C0E14] border border-[#C88A58]/40 p-2.5 space-y-2.5 text-xs mb-2"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Input Row */}
      <div className="flex items-center gap-2">
        <Wand2 className="w-3.5 h-3.5 text-[#D49A6A] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              onClose?.();
            } else if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder={`Quick edit this ${sectionType.replace(/s$/, '')} (grammar, combine, reorder, tags)...`}
          className="flex-1 bg-transparent text-zinc-100 placeholder:text-zinc-500 text-xs focus:outline-none min-w-0"
        />
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D49A6A] shrink-0" />
        ) : (
          <button
            type="button"
            disabled={!instruction.trim()}
            onClick={() => handleSubmit()}
            className="h-6 px-2 rounded-md bg-[#C88A58] hover:bg-[#B87A47] disabled:opacity-40 text-white text-[10px] flex items-center cursor-pointer shrink-0"
            title="Run quick edit (Enter)"
          >
            <CornerDownLeft className="w-3 h-3" />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-zinc-500 hover:text-zinc-200 rounded cursor-pointer shrink-0"
          title="Close"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Chips */}
      {!result && !loading && (
        <div className="flex flex-wrap gap-1">
          {chips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setInstruction(chip);
                handleSubmit(chip);
              }}
              className="text-[10px] px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 border border-white/[0.06] cursor-pointer transition-colors"
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="text-[10.5px] text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg px-2 py-1">
          {error}
        </div>
      )}

      {/* Structured Per-Field & Per-Bullet Diff Review */}
      {result && totalPending > 0 && (
        <div className="space-y-2 pt-1.5 border-t border-white/[0.06]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono text-zinc-400">
              {result.note} · {totalPending} change(s)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onClose}
                className="text-[10px] text-zinc-500 hover:text-zinc-200 cursor-pointer px-1.5 py-0.5"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={acceptAllPending}
                className="h-6 px-2.5 rounded-md bg-white hover:bg-zinc-200 text-zinc-950 text-[10px] font-medium flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Check className="w-3 h-3 stroke-[2.2]" />
                <span>Accept all ({totalPending})</span>
              </button>
            </div>
          </div>

          {(result.hallucination_warning || result.dropped_facts?.length > 0) && (
            <div className="flex items-start gap-1.5 text-[10px] text-amber-300 bg-amber-500/[0.08] border border-amber-500/25 rounded-lg px-2 py-1.5">
              <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
              <span>
                {result.hallucination_warning ? `Verify added: ${(result.flagged_additions || []).join(', ')}. ` : ''}
                {result.dropped_facts?.length > 0 ? `Omitted facts: ${result.dropped_facts.join(', ')}.` : ''}
              </span>
            </div>
          )}

          {pendingFieldDiffs.map((diff) => (
            <InlineDiffBlock
              key={`f-${diff.field}`}
              compact
              label={FIELD_LABELS[diff.field] || diff.field}
              before={diff.kind === 'tags' ? (diff.before || []).join(', ') : diff.kind === 'links' ? JSON.stringify(diff.before) : diff.before}
              after={diff.kind === 'tags' ? (diff.after || []).join(', ') : diff.kind === 'links' ? JSON.stringify(diff.after) : diff.after}
              onAccept={() => acceptFieldDiff(diff)}
              onReject={() => setDismissedIds((prev) => new Set(prev).add(`f:${diff.field}`))}
            />
          ))}

          {pendingBulletDiffs.map((diff) =>
            diff.kind === 'group' ? (
              <InlineDiffBlock
                key={`b-${diff.id}`}
                compact
                label="Bullets (Updated Group)"
                beforeList={diff.before_list}
                afterList={diff.after_list}
                onAccept={() => acceptBulletDiff(diff)}
                onReject={() => setDismissedIds((prev) => new Set(prev).add(`b:${diff.id}`))}
              />
            ) : (
              <InlineDiffBlock
                key={`b-${diff.id}`}
                compact
                label={`Bullet #${(diff.index ?? 0) + 1}`}
                before={diff.before}
                after={diff.after}
                onAccept={() => acceptBulletDiff(diff)}
                onReject={() => setDismissedIds((prev) => new Set(prev).add(`b:${diff.id}`))}
              />
            )
          )}
        </div>
      )}
    </div>
  );
}
