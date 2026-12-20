'use client';

import { useState } from 'react';
import { AlignLeft, AlignCenter, AlignRight, ChevronDown, ChevronUp, Plus, X } from 'lucide-react';
import { useResumeStore } from '@/lib/resume/store';
import { FONT_OPTIONS } from '@/lib/resume/templates';

const inputCls =
  'h-8 bg-[#090A0F] border border-white/[0.09] focus:border-[#C88A58]/70 text-zinc-100 placeholder:text-zinc-600 rounded-lg px-2.5 text-[12px] w-full focus:outline-none transition-colors';

const labelCls = 'text-[10px] text-zinc-500 uppercase tracking-[0.14em] font-medium';

const cardCls = 'pb-5 border-b border-white/[0.07] last:border-b-0 space-y-2.5';

export default function ResumeHeaderEditor() {
  const header = useResumeStore((s) => s.header);
  const updateHeader = useResumeStore((s) => s.updateHeader);

  const [showCustomLinks, setShowCustomLinks] = useState(
    Array.isArray(header?.customLinks) && header.customLinks.length > 0
  );
  const [showStyle, setShowStyle] = useState(false);
  const [showAdvancedHtml, setShowAdvancedHtml] = useState(false);

  const handleChange = (key, value) => {
    updateHeader({ [key]: value });
  };

  const handleDividerChange = (key, value) => {
    updateHeader({ divider: { ...(header.divider || {}), [key]: value } });
  };

  const customLinks = Array.isArray(header?.customLinks) ? header.customLinks : [];

  const handleAddLink = () => {
    const next = [...customLinks, { id: `link-${Date.now()}`, label: '', url: '' }];
    updateHeader({ customLinks: next });
    setShowCustomLinks(true);
  };

  const handleUpdateLink = (index, field, value) => {
    const next = customLinks.map((item, i) => (i === index ? { ...item, [field]: value } : item));
    updateHeader({ customLinks: next });
  };

  const handleRemoveLink = (index) => {
    const next = customLinks.filter((_, i) => i !== index);
    updateHeader({ customLinks: next });
  };

  return (
    <div className="space-y-3 text-xs">
      {/* Primary Identity & Contact (2-way synced with contactLine & ATS scorer) */}
      <div className={cardCls}>
        <div className="flex items-center justify-between">
          <h3 className={labelCls}>Identity &amp; Contact</h3>
          <span className="text-[9.5px] font-mono text-zinc-500">Synced</span>
        </div>

        <div className="space-y-1">
          <label className="text-[10.5px] text-zinc-400">Full Name</label>
          <input
            type="text"
            className={inputCls}
            value={header.name ?? ''}
            onChange={(e) => handleChange('name', e.target.value)}
            placeholder="Your full name"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10.5px] text-zinc-400">Location (City, State)</label>
          <input
            type="text"
            className={inputCls}
            value={header.location ?? ''}
            onChange={(e) => handleChange('location', e.target.value)}
            placeholder="e.g. Mumbai, India"
          />
        </div>

        <div className="grid grid-cols-1 gap-2">
          <div className="space-y-1">
            <label className="text-[10.5px] text-zinc-400">Email</label>
            <input
              type="email"
              className={inputCls}
              value={header.email ?? ''}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="name@example.com"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10.5px] text-zinc-400">Phone</label>
            <input
              type="text"
              className={inputCls}
              value={header.phone ?? ''}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="+91 98765 43210"
            />
          </div>
        </div>
      </div>

      {/* Profiles & Links */}
      <div className={cardCls}>
        <h3 className={labelCls}>Profiles &amp; Links</h3>

        <div className="space-y-1">
          <label className="text-[10.5px] text-zinc-400">LinkedIn</label>
          <input
            type="text"
            className={inputCls}
            value={header.linkedin ?? ''}
            onChange={(e) => handleChange('linkedin', e.target.value)}
            placeholder="linkedin.com/in/username"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10.5px] text-zinc-400">GitHub</label>
          <input
            type="text"
            className={inputCls}
            value={header.github ?? ''}
            onChange={(e) => handleChange('github', e.target.value)}
            placeholder="github.com/username"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10.5px] text-zinc-400">Portfolio / Website</label>
          <input
            type="text"
            className={inputCls}
            value={header.website ?? ''}
            onChange={(e) => handleChange('website', e.target.value)}
            placeholder="https://yoursite.com"
          />
        </div>

        <div className="pt-1 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={() => setShowCustomLinks((v) => !v)}
            className="w-full flex items-center justify-between text-[10.5px] text-zinc-400 hover:text-zinc-200 py-1 cursor-pointer"
          >
            <span>Additional Links ({customLinks.length})</span>
            {showCustomLinks ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showCustomLinks && (
            <div className="space-y-1.5 mt-1.5">
              {customLinks.map((item, idx) => (
                <div key={item.id || idx} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={item.label ?? ''}
                    onChange={(e) => handleUpdateLink(idx, 'label', e.target.value)}
                    placeholder="Label"
                    className={`${inputCls} w-2/5 h-7 text-[11px]`}
                  />
                  <input
                    type="text"
                    value={item.url ?? ''}
                    onChange={(e) => handleUpdateLink(idx, 'url', e.target.value)}
                    placeholder="https://..."
                    className={`${inputCls} flex-1 h-7 text-[11px] font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveLink(idx)}
                    className="p-1 text-zinc-500 hover:text-rose-400 cursor-pointer shrink-0"
                    title="Remove link"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={handleAddLink}
                className="w-full h-7 rounded-lg border border-dashed border-white/[0.12] hover:border-[#C88A58]/50 text-zinc-400 hover:text-zinc-200 text-[11px] flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Add Link</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Alignment, Typography & Divider */}
      <div className="rounded-xl bg-[#141821]/60 border border-white/[0.07] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowStyle((v) => !v)}
          className="w-full px-3 py-2.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-400 hover:text-zinc-200 cursor-pointer"
        >
          <span>Layout &amp; Typography</span>
          {showStyle ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {showStyle && (
          <div className="px-3 pb-3 pt-2 border-t border-white/[0.06] space-y-3">
            {/* Alignment */}
            <div className="space-y-1">
              <label className="text-[10.5px] text-zinc-400">Alignment</label>
              <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#090B11] border border-white/[0.07]">
                {[
                  { id: 'left', icon: AlignLeft, label: 'Left' },
                  { id: 'center', icon: AlignCenter, label: 'Center' },
                  { id: 'right', icon: AlignRight, label: 'Right' },
                ].map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleChange('alignment', id)}
                    title={label}
                    className={`h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                      (header.alignment || 'center') === id
                        ? 'bg-[#C88A58]/20 text-[#D49A6A] border border-[#C88A58]/35'
                        : 'text-zinc-500 hover:text-zinc-200 border border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>

            {/* Name Size & Weight */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10.5px] text-zinc-400">Name Size (pt)</label>
                <input
                  type="number"
                  min={14}
                  max={44}
                  className={inputCls}
                  value={header.nameFontSize ?? 22}
                  onChange={(e) => handleChange('nameFontSize', Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10.5px] text-zinc-400">Weight</label>
                <select
                  className={inputCls}
                  value={header.nameFontWeight ?? 'bold'}
                  onChange={(e) => handleChange('nameFontWeight', e.target.value)}
                >
                  <option value="normal" className="bg-[#0E1118]">Normal</option>
                  <option value="bold" className="bg-[#0E1118]">Bold</option>
                  <option value="800" className="bg-[#0E1118]">Extra Bold</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10.5px] text-zinc-400">Name Font</label>
              <select
                className={inputCls}
                value={FONT_OPTIONS.some((f) => f.value === (header.nameFont ?? 'Georgia, serif')) ? header.nameFont ?? 'Georgia, serif' : 'custom'}
                onChange={(e) => handleChange('nameFont', e.target.value === 'custom' ? '' : e.target.value)}
              >
                {FONT_OPTIONS.map((font) => (
                  <option key={font.value} value={font.value} className="bg-[#0E1118]">
                    {font.label}
                  </option>
                ))}
                <option value="custom" className="bg-[#0E1118]">Custom font...</option>
              </select>
            </div>

            {/* Contact Size & Color */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10.5px] text-zinc-400">Contact (pt)</label>
                <input
                  type="number"
                  min={7.5}
                  max={16}
                  step={0.5}
                  className={inputCls}
                  value={header.contactFontSize ?? 9.5}
                  onChange={(e) => handleChange('contactFontSize', Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10.5px] text-zinc-400">Contact Color</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    className="h-8 w-8 rounded-lg border border-white/[0.08] bg-[#141821] cursor-pointer p-0.5 shrink-0"
                    value={header.contactColor ?? '#4b5563'}
                    onChange={(e) => handleChange('contactColor', e.target.value)}
                  />
                  <input
                    type="text"
                    className={`${inputCls} flex-1 font-mono text-[11px]`}
                    value={header.contactColor ?? '#4b5563'}
                    onChange={(e) => handleChange('contactColor', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Divider toggle & controls */}
            <div className="pt-2 border-t border-white/[0.06] space-y-2">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="w-3.5 h-3.5 rounded accent-[#C88A58]"
                  checked={header.showDivider ?? false}
                  onChange={(e) => handleChange('showDivider', e.target.checked)}
                />
                <span className="text-[11px] text-zinc-300">Show divider under header</span>
              </label>

              {header.showDivider && (
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500">Color</label>
                    <input
                      type="color"
                      className="h-7 w-full rounded-md border border-white/[0.08] bg-[#141821] cursor-pointer p-0.5"
                      value={header.divider?.color ?? '#d1d5db'}
                      onChange={(e) => handleDividerChange('color', e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500">Width</label>
                    <input
                      type="number"
                      min={1}
                      max={4}
                      className={`${inputCls} h-7`}
                      value={header.divider?.thickness ?? 1}
                      onChange={(e) => handleDividerChange('thickness', Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500">Style</label>
                    <select
                      className={`${inputCls} h-7 px-1`}
                      value={header.divider?.style ?? 'solid'}
                      onChange={(e) => handleDividerChange('style', e.target.value)}
                    >
                      <option value="solid" className="bg-[#0E1118]">Solid</option>
                      <option value="dashed" className="bg-[#0E1118]">Dashed</option>
                      <option value="dotted" className="bg-[#0E1118]">Dotted</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Advanced Raw HTML Override (collapsed by default) */}
      <div className="rounded-xl bg-[#141821]/40 border border-white/[0.06] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvancedHtml((v) => !v)}
          className="w-full px-3 py-2 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-500 hover:text-zinc-300 cursor-pointer"
        >
          <span>Advanced Contact HTML</span>
          {showAdvancedHtml ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
        {showAdvancedHtml && (
          <div className="px-3 pb-3 pt-1.5 border-t border-white/[0.06] space-y-1.5">
            <textarea
              rows={3}
              className="bg-[#090B11] border border-white/[0.08] text-zinc-200 font-mono text-[10.5px] rounded-lg p-2 w-full focus:outline-none focus:border-[#C88A58]/60"
              value={header.contactLine ?? ''}
              onChange={(e) => handleChange('contactLine', e.target.value)}
            />
            <p className="text-[10px] text-zinc-500">
              Changes to Email, Phone, Location, or Profiles above automatically regenerate this line.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
