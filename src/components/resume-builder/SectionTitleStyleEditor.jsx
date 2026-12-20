'use client';

import { useResumeStore } from '@/lib/resume/store';
import { Bold, Underline, AlignLeft, AlignCenter, AlignRight, Layers, Type } from 'lucide-react';
import toast from 'react-hot-toast';

const inputClass =
  'h-8 bg-[#090A0F] border border-white/[0.09] text-zinc-100 rounded-lg px-2 py-1 text-[12px] w-full focus:outline-none focus:border-[#C88A58]/70 transition-colors';
const labelClass = 'text-[10px] text-zinc-500 uppercase tracking-[0.14em] font-medium';

export default function SectionTitleStyleEditor({ sectionId: propSectionId }) {
  const sections = useResumeStore((s) => s.sections);
  const settings = useResumeStore((s) => s.settings);
  const activeSectionId = useResumeStore((s) => s.activeSectionId);
  const updateSectionSettings = useResumeStore((s) => s.updateSectionSettings);
  const renameSection = useResumeStore((s) => s.renameSection);
  const applyHeadingStyleToAll = useResumeStore((s) => s.applyHeadingStyleToAll);

  const targetId = propSectionId || activeSectionId || sections[0]?.id;
  const section = sections.find((s) => s.id === targetId);

  if (!section) return null;

  const currentColor = section.headingColor || settings?.headingColor || '#111827';
  const isBold = section.headingBold !== false;
  const isUnderline = Boolean(section.headingUnderline);
  const isUppercase = section.headingUppercase !== false;
  const currentAlign = section.headingAlign || 'left';
  const showDivider = Boolean(section.showDividerAfterHeading);

  const headingFontSize =
    section.headingFontSize ?? Number(((settings?.bodyFontSize ?? 8.5) * 1.18).toFixed(1));

  const dividerThickness = section.headingDividerThickness ?? 1;
  const dividerStyle = section.headingDividerStyle ?? 'solid';
  const dividerColor = section.headingDividerColor || `${currentColor}44`;
  const dividerMarginTop = section.headingDividerMarginTop ?? 1;
  const dividerMarginBottom = section.headingDividerMarginBottom ?? 2;

  const handleApplyToAll = () => {
    applyHeadingStyleToAll(targetId);
    toast.success('Heading style applied to all sections');
  };

  const toggleCls = (active) =>
    `p-1.5 rounded-md border text-[11px] transition-colors flex items-center justify-center cursor-pointer ${
      active
        ? 'bg-white/[0.10] border-[#C88A58]/50 text-white'
        : 'bg-transparent border-white/[0.08] text-zinc-400 hover:text-white'
    }`;

  return (
    <div className="space-y-3.5 pb-5 border-b border-white/[0.07]">
      <div className="flex items-center justify-between gap-2">
        <span className={labelClass}>Heading style</span>
        <span className="text-[11px] text-zinc-400 truncate max-w-[140px]">
          {section.title || 'Untitled'}
        </span>
      </div>

      <div className="space-y-1">
        <label className="text-[11px] text-zinc-400">Title text</label>
        <input
          type="text"
          value={section.title || ''}
          onChange={(e) => renameSection(targetId, e.target.value)}
          placeholder="Section title"
          className={inputClass}
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-[11px] text-zinc-400 block">Typography</label>
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            className="flex items-center gap-1.5 bg-[#090A0F] border border-white/[0.09] rounded-lg px-2 h-8"
            title="Heading color"
          >
            <input
              type="color"
              value={currentColor}
              onChange={(e) => updateSectionSettings(targetId, { headingColor: e.target.value })}
              className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent p-0"
            />
            <span className="text-[10px] font-mono text-zinc-400 uppercase">{currentColor}</span>
          </div>

          <div
            className="flex items-center gap-1 bg-[#090A0F] border border-white/[0.09] rounded-lg px-2 h-8"
            title="Heading font size"
          >
            <Type className="w-3 h-3 text-zinc-500" strokeWidth={1.6} />
            <input
              type="number"
              min={7}
              max={28}
              step={0.5}
              value={headingFontSize}
              onChange={(e) =>
                updateSectionSettings(targetId, { headingFontSize: Number(e.target.value) })
              }
              className="w-10 bg-transparent text-[12px] text-zinc-100 font-mono tabular-nums focus:outline-none"
            />
            <span className="text-[10px] text-zinc-500 font-mono">pt</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 pt-0.5">
          <button
            type="button"
            onClick={() => updateSectionSettings(targetId, { headingBold: !isBold })}
            className={toggleCls(isBold)}
            title="Bold"
          >
            <Bold className="w-3.5 h-3.5" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={() => updateSectionSettings(targetId, { headingUnderline: !isUnderline })}
            className={toggleCls(isUnderline)}
            title="Underline"
          >
            <Underline className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => updateSectionSettings(targetId, { headingUppercase: !isUppercase })}
            className={`px-2 py-1 rounded-md border text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
              isUppercase
                ? 'bg-white/[0.10] border-[#C88A58]/50 text-white'
                : 'bg-transparent border-white/[0.08] text-zinc-400 hover:text-white'
            }`}
            title="Uppercase"
          >
            AA
          </button>

          <div className="w-px h-4 bg-white/[0.08] mx-1" />

          <div className="flex items-center gap-0.5 bg-[#090A0F] border border-white/[0.08] rounded-md p-0.5">
            {[
              { id: 'left', icon: AlignLeft, label: 'Align left' },
              { id: 'center', icon: AlignCenter, label: 'Align center' },
              { id: 'right', icon: AlignRight, label: 'Align right' },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => updateSectionSettings(targetId, { headingAlign: id })}
                className={`p-1 rounded cursor-pointer transition-colors ${
                  currentAlign === id ? 'bg-white/[0.12] text-white' : 'text-zinc-500 hover:text-zinc-200'
                }`}
                title={label}
              >
                <Icon className="w-3 h-3" strokeWidth={1.6} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Heading rule */}
      <div className="pt-2 space-y-2.5">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            className="accent-[#C88A58] w-3.5 h-3.5 rounded"
            checked={showDivider}
            onChange={(e) =>
              updateSectionSettings(targetId, { showDividerAfterHeading: e.target.checked })
            }
          />
          <span className="text-[12px] text-zinc-300">Line under heading</span>
        </label>

        {showDivider && (
          <div className="pl-5 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-500">Color</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    className="h-8 w-8 rounded border border-white/[0.09] bg-[#090A0F] cursor-pointer p-0.5"
                    value={dividerColor.length === 7 ? dividerColor : '#d1d5db'}
                    onChange={(e) =>
                      updateSectionSettings(targetId, { headingDividerColor: e.target.value })
                    }
                  />
                  <input
                    type="text"
                    className={`${inputClass} flex-1 font-mono`}
                    value={dividerColor}
                    onChange={(e) =>
                      updateSectionSettings(targetId, { headingDividerColor: e.target.value })
                    }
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
                  value={dividerThickness}
                  onChange={(e) =>
                    updateSectionSettings(targetId, {
                      headingDividerThickness: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-500">Style</label>
                <select
                  className={inputClass}
                  value={dividerStyle}
                  onChange={(e) =>
                    updateSectionSettings(targetId, { headingDividerStyle: e.target.value })
                  }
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
                  max={20}
                  className={inputClass}
                  value={dividerMarginTop}
                  onChange={(e) =>
                    updateSectionSettings(targetId, {
                      headingDividerMarginTop: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-500">Bottom</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  className={inputClass}
                  value={dividerMarginBottom}
                  onChange={(e) =>
                    updateSectionSettings(targetId, {
                      headingDividerMarginBottom: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={handleApplyToAll}
        className="w-full py-1.5 px-3 rounded-lg bg-transparent hover:bg-white/[0.04] text-zinc-300 hover:text-white border border-white/[0.09] text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        title="Sync this heading style to every section"
      >
        <Layers className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.6} />
        <span>Apply to all sections</span>
      </button>
    </div>
  );
}
