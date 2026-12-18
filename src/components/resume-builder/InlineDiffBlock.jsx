'use client';

import { useMemo } from 'react';
import { Check, X, AlertTriangle } from 'lucide-react';
import { computeWordDiff } from '@/lib/resume/diffWords';

/**
 * Coding-agent-style inline diff review block (flat PageWise Studio aesthetic).
 * Supports single word-level diffs (before/after) AND multi-bullet group diffs.
 */
export default function InlineDiffBlock({
  label = 'Suggested Edit',
  before = '',
  after = '',
  beforeList = null,
  afterList = null,
  reason = '',
  retainedFacts = [],
  droppedFacts = [],
  warningText = '',
  onAccept,
  onReject,
  onHoverStart,
  onHoverEnd,
  acceptLabel = 'Accept',
  rejectLabel = 'Keep',
  compact = false,
}) {
  const isGroup = Array.isArray(beforeList) || Array.isArray(afterList);

  const wordDiff = useMemo(() => {
    if (isGroup) return [];
    return computeWordDiff(before, after);
  }, [isGroup, before, after]);

  return (
    <div
      onMouseEnter={onHoverStart}
      onMouseLeave={onHoverEnd}
      className={`rounded-lg bg-[#0E1118] border border-white/[0.08] overflow-hidden text-xs font-sans ${
        compact ? '' : 'shadow-sm'
      }`}
    >
      {/* Slim Header */}
      <div className="px-2.5 py-1.5 border-b border-white/[0.06] bg-[#141821]/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[9.5px] font-mono uppercase tracking-wider text-[#D49A6A] font-medium truncate">
            {label}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onReject && (
            <button
              type="button"
              onClick={onReject}
              className="h-5 px-2 rounded text-[10px] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors cursor-pointer flex items-center gap-1"
              title="Keep original"
            >
              <X className="w-2.5 h-2.5" />
              <span>{rejectLabel}</span>
            </button>
          )}
          {onAccept && (
            <button
              type="button"
              onClick={onAccept}
              className="h-5 px-2 rounded bg-emerald-600/90 hover:bg-emerald-500 text-white text-[10px] font-medium transition-colors cursor-pointer flex items-center gap-1"
              title="Accept this change"
            >
              <Check className="w-2.5 h-2.5 stroke-[2.5]" />
              <span>{acceptLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Diff Body */}
      <div className="px-2.5 py-2 space-y-1.5 text-[11px] leading-relaxed">
        {isGroup ? (
          <div className="space-y-1">
            {(beforeList || []).map((line, i) => (
              <div
                key={`b-${i}`}
                className="flex items-start gap-1.5 pl-1.5 pr-2 py-0.5 rounded bg-rose-500/[0.1] border-l-2 border-rose-400/60 text-rose-200/90 font-normal"
              >
                <span className="font-mono text-rose-400 select-none shrink-0">-</span>
                <span className="line-through decoration-rose-400/40">{line}</span>
              </div>
            ))}
            {(afterList || []).map((line, i) => (
              <div
                key={`a-${i}`}
                className="flex items-start gap-1.5 pl-1.5 pr-2 py-0.5 rounded bg-emerald-500/[0.1] border-l-2 border-emerald-400/70 text-emerald-100 font-normal"
              >
                <span className="font-mono text-emerald-400 select-none shrink-0">+</span>
                <span>{line}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="pl-2 border-l-2 border-[#C88A58]/50 break-words">
            {wordDiff.map((part, idx) => {
              if (part.type === 'removed') {
                return (
                  <span
                    key={idx}
                    className="bg-rose-500/15 text-rose-300/90 line-through decoration-rose-400/50 rounded-[3px] px-0.5"
                  >
                    {part.value}
                  </span>
                );
              }
              if (part.type === 'added') {
                return (
                  <span
                    key={idx}
                    className="bg-emerald-500/15 text-emerald-200 rounded-[3px] px-0.5"
                  >
                    {part.value}
                  </span>
                );
              }
              return (
                <span key={idx} className="text-zinc-300">
                  {part.value}
                </span>
              );
            })}
          </div>
        )}

        {/* Facts / Warnings / Reason */}
        {(retainedFacts.length > 0 || droppedFacts.length > 0) && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {retainedFacts.slice(0, 8).map((f) => (
              <span
                key={`r-${f}`}
                className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/[0.03] text-zinc-400 border border-white/[0.06]"
              >
                {f}
              </span>
            ))}
            {droppedFacts.slice(0, 5).map((f) => (
              <span
                key={`d-${f}`}
                className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25"
              >
                Missing: {f}
              </span>
            ))}
          </div>
        )}

        {warningText && (
          <div className="flex items-start gap-1.5 text-[10px] text-amber-300 bg-amber-500/[0.08] border border-amber-500/20 rounded px-2 py-1">
            <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
            <span>{warningText}</span>
          </div>
        )}

        {reason && (
          <p className="text-[10px] text-zinc-500 leading-snug">{reason}</p>
        )}
      </div>
    </div>
  );
}
