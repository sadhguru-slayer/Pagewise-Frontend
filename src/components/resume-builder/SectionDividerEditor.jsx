'use client';

import { useResumeStore } from '@/lib/resume/store';
import { Layers, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const inputClass =
  'h-8 bg-[#090A0F] border border-white/[0.09] text-zinc-100 rounded-lg px-2 py-1 text-[12px] w-full focus:outline-none focus:border-[#C88A58]/70 transition-colors';
const labelClass = 'text-[10px] text-zinc-500 uppercase tracking-[0.14em] font-medium';

const DEFAULT_DIVIDER = {
  color: '#d1d5db',
  thickness: 1,
  marginTop: 2,
  marginBottom: 2,
  style: 'solid',
};

export default function SectionDividerEditor({ sectionId: propSectionId }) {
  const sections = useResumeStore((s) => s.sections);
  const activeSectionId = useResumeStore((s) => s.activeSectionId);
  const updateSectionDivider = useResumeStore((s) => s.updateSectionDivider);
  const applyDividerAfterToAll = useResumeStore((s) => s.applyDividerAfterToAll);

  const targetId = propSectionId || activeSectionId || sections[0]?.id;
  const section = sections.find((s) => s.id === targetId);
  const divider = section?.dividerAfter ?? null;
  const isOn = divider !== null && divider !== undefined;

  const handleToggle = (checked) => {
    updateSectionDivider(targetId, checked ? { ...DEFAULT_DIVIDER } : null);
  };

  const handleChange = (key, value) => {
    updateSectionDivider(targetId, { ...divider, [key]: value });
  };

  const handleApplyToAll = () => {
    applyDividerAfterToAll(divider || DEFAULT_DIVIDER);
    toast.success('Divider applied to all sections');
  };

  const handleRemoveFromAll = () => {
    applyDividerAfterToAll(null);
    toast.success('Dividers removed from all sections');
  };

  if (!section) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className={labelClass}>Section divider</span>
        <span className="text-[11px] text-zinc-400 truncate max-w-[140px]">
          {section.title || 'Untitled'}
        </span>
      </div>

      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          className="accent-[#C88A58] w-3.5 h-3.5 rounded"
          checked={isOn}
          onChange={(e) => handleToggle(e.target.checked)}
        />
        <span className="text-[12px] text-zinc-300">Show rule after this section</span>
      </label>

      {isOn && (
        <div className="pl-5 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-500">Color</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  className="h-8 w-8 rounded border border-white/[0.09] bg-[#090A0F] cursor-pointer p-0.5"
                  value={divider.color ?? '#d1d5db'}
                  onChange={(e) => handleChange('color', e.target.value)}
                />
                <input
                  type="text"
                  className={`${inputClass} flex-1 font-mono`}
                  value={divider.color ?? '#d1d5db'}
                  onChange={(e) => handleChange('color', e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-zinc-500">Width (px)</label>
              <input
                type="number"
                min={1}
                max={6}
                className={inputClass}
                value={divider.thickness ?? 1}
                onChange={(e) => handleChange('thickness', Number(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-500">Style</label>
              <select
                className={inputClass}
                value={divider.style ?? 'solid'}
                onChange={(e) => handleChange('style', e.target.value)}
              >
                <option value="solid">Solid</option>
                <option value="dashed">Dashed</option>
                <option value="dotted">Dotted</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-500">Top</label>
              <input
                type="number"
                min={0}
                max={30}
                className={inputClass}
                value={divider.marginTop ?? 2}
                onChange={(e) => handleChange('marginTop', Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] text-zinc-500">Bottom</label>
              <input
                type="number"
                min={0}
                max={30}
                className={inputClass}
                value={divider.marginBottom ?? 2}
                onChange={(e) => handleChange('marginBottom', Number(e.target.value))}
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={handleApplyToAll}
          className="flex-1 py-1.5 px-2.5 rounded-lg bg-transparent hover:bg-white/[0.04] text-zinc-300 hover:text-white border border-white/[0.09] text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Layers className="w-3 h-3 text-zinc-400" strokeWidth={1.6} />
          <span>Apply to all</span>
        </button>
        <button
          type="button"
          onClick={handleRemoveFromAll}
          className="py-1.5 px-2.5 rounded-lg bg-transparent hover:bg-rose-500/[0.08] text-zinc-500 hover:text-rose-400 border border-white/[0.08] text-[11px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer"
        >
          <Trash2 className="w-3 h-3" strokeWidth={1.6} />
          <span>Clear</span>
        </button>
      </div>
    </div>
  );
}
