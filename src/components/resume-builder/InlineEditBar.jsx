'use client';

import { useState, useEffect, useRef } from 'react';
import { CornerDownLeft, Loader2, X, Check, AlertTriangle, Wand2 } from 'lucide-react';
import { resumesApi } from '@/lib/api';

const QUICK_CHIPS = [
  'Fix grammar & spelling',
  'Make concise',
  'Active voice',
  'Clearer formatting',
];

/**
 * 0-token local fast path for pure formatting/casing instructions.
 * Returns { edited, note } if handled instantly client-side, or null to fall back to Wiser AI.
 */
function tryLocalFormatFastPath(text, instruction, mode) {
  const ins = (instruction || '').trim().toLowerCase();
  if (!ins || !text) return null;

  const isPlain = mode !== 'rich_text';
  const stripHtml = (s) => String(s).replace(/<[^>]+>/g, '');

  if (/^(uppercase|all caps|make uppercase|caps)$/.test(ins)) {
    const edited = isPlain ? text.toUpperCase() : text.replace(/>([^<]+)</g, (_, t) => `>${t.toUpperCase()}<`);
    return { edited: edited === text ? text.toUpperCase() : edited, note: 'Converted to uppercase (instant)' };
  }
  if (/^(lowercase|all lower|make lowercase)$/.test(ins)) {
    const edited = isPlain ? text.toLowerCase() : text.replace(/>([^<]+)</g, (_, t) => `>${t.toLowerCase()}<`);
    return { edited: edited === text ? text.toLowerCase() : edited, note: 'Converted to lowercase (instant)' };
  }
  if (/^(title case|capitalize|capitalize words)$/.test(ins)) {
    const toTitle = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());
    return { edited: isPlain ? toTitle(text) : text.replace(/([^<>]+)(?=<|$)/g, toTitle), note: 'Applied title case (instant)' };
  }
  if (/^(clear format|clear formatting|plain text|strip formatting|unformat)$/.test(ins)) {
    return { edited: stripHtml(text).replace(/\s+/g, ' ').trim(), note: 'Cleared formatting (instant)' };
  }
  if (mode === 'rich_text') {
    if (/^(bold|make bold)$/.test(ins)) {
      return { edited: `<strong>${stripHtml(text)}</strong>`, note: 'Applied bold (instant)' };
    }
    if (/^(italic|italicize|make italic)$/.test(ins)) {
      return { edited: `<em>${stripHtml(text)}</em>`, note: 'Applied italic (instant)' };
    }
    if (/^(underline|make underline)$/.test(ins)) {
      return { edited: `<u>${stripHtml(text)}</u>`, note: 'Applied underline (instant)' };
    }
    if (/^(bullet|bullets|bullet list|make bullet list|convert to bullets)$/.test(ins)) {
      const lines = stripHtml(text).split(/\n+/).map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
      if (lines.length > 0) {
        return { edited: `<ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul>`, note: 'Converted to bullet list (instant)' };
      }
    }
  }
  return null;
}

export default function InlineEditBar({
  originalText,
  mode = 'plain_text', // 'plain_text' | 'rich_text'
  sectionTitle = '',
  resumeId = null,
  onAccept,
  onClose,
  className = '',
}) {
  const inputRef = useRef(null);
  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null); // { edited, note, hallucination_warning, flagged_additions, isLocal }

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (customInstruction) => {
    const query = (customInstruction ?? instruction).trim();
    if (!query || !originalText?.trim()) return;
    setError('');

    // 1. Try 0-token instant local formatting fast path first
    const localHit = tryLocalFormatFastPath(originalText, query, mode);
    if (localHit) {
      setPreview({ ...localHit, hallucination_warning: false, flagged_additions: [], isLocal: true });
      return;
    }

    // 2. Otherwise call ultra-low-token Wiser AI inline edit endpoint
    setLoading(true);
    try {
      const res = await resumesApi.inlineEdit({
        text: originalText,
        instruction: query,
        mode,
        sectionTitle,
        resumeId,
      });
      if (res?.success && res.data?.edited) {
        setPreview({ ...res.data, isLocal: false });
      } else {
        setError('Could not generate an edit for that request.');
      }
    } catch (err) {
      setError(err.message || 'Quick edit failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose?.();
    } else if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      if (preview) {
        onAccept?.(preview.edited);
      } else {
        handleSubmit();
      }
    }
  };

  return (
    <div
      className={`rounded-xl bg-[#141821] border border-[#C88A58]/40 shadow-[0_12px_32px_rgba(0,0,0,0.55)] p-2.5 space-y-2 text-xs font-sans ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top command row */}
      <div className="flex items-center gap-2">
        <Wand2 className="w-3.5 h-3.5 text-[#D49A6A] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={instruction}
          onChange={(e) => {
            setInstruction(e.target.value);
            if (preview) setPreview(null);
          }}
          onKeyDown={handleKeyDown}
          placeholder={
            mode === 'rich_text'
              ? 'Ask Wiser to format, fix grammar, bold terms...'
              : 'Ask Wiser to fix grammar, shorten, clarify...'
          }
          className="flex-1 bg-transparent text-zinc-100 placeholder:text-zinc-500 text-xs focus:outline-none min-w-0"
        />
        <span className="hidden sm:inline text-[9px] font-mono text-zinc-500 border border-white/[0.08] px-1.5 py-0.5 rounded shrink-0">
          Ctrl+L
        </span>
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D49A6A] shrink-0" />
        ) : (
          <button
            type="button"
            onClick={() => handleSubmit()}
            disabled={!instruction.trim()}
            className="px-2 py-1 rounded-md bg-[#C88A58] hover:bg-[#B87A47] disabled:opacity-40 text-white text-[10px] font-medium flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
            title="Run quick edit (Enter)"
          >
            <CornerDownLeft className="w-3 h-3" />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-zinc-500 hover:text-zinc-200 rounded hover:bg-white/[0.06] cursor-pointer shrink-0"
          title="Close (Esc)"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick chips (hidden once preview is visible) */}
      {!preview && !loading && (
        <div className="flex flex-wrap gap-1 pt-0.5">
          {QUICK_CHIPS.map((chip) => (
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

      {/* Preview diff + Accept/Cancel */}
      {preview && (
        <div className="space-y-2 pt-1 border-t border-white/[0.06]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9.5px] font-mono text-zinc-400">
              {preview.note || 'Suggested change'}
              {preview.isLocal ? ' · 0 tokens' : ''}
            </span>
          </div>

          <div className="pl-2.5 border-l-2 border-emerald-500/60 bg-emerald-500/[0.05] rounded-r-lg py-1.5 pr-2 text-[11px] text-zinc-100 leading-relaxed">
            {mode === 'rich_text' ? (
              <div dangerouslySetInnerHTML={{ __html: preview.edited }} />
            ) : (
              <span>{preview.edited}</span>
            )}
          </div>

          {preview.hallucination_warning && (
            <div className="flex items-start gap-1.5 text-[10px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2 py-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                Verify added value(s): {(preview.flagged_additions || []).join(', ')}
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="px-2 py-1 rounded-md text-[10.5px] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] cursor-pointer"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => onAccept?.(preview.edited)}
              className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-medium flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3 h-3 stroke-[2.5]" />
              <span>Accept (Enter)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
