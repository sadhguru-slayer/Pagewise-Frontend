'use client';

import { useResumeStore } from "@/lib/resume/store";
import { FONT_OPTIONS } from "@/lib/resume/templates";
import { Minimize2 } from "lucide-react";
import toast from "react-hot-toast";

const inputClass =
  "h-8 bg-[#090A0F] border border-white/[0.09] text-zinc-100 rounded-lg px-2.5 text-[12px] w-full focus:outline-none focus:border-[#C88A58]/70 transition-colors";

const labelClass = "text-[11px] text-zinc-400";

const sectionClass = "pb-5 border-b border-white/[0.07] last:border-b-0 space-y-2.5";

const sectionTitleClass =
  "text-[10px] uppercase tracking-[0.14em] text-zinc-500 font-medium";

export default function PageSettingsEditor() {
  const settings = useResumeStore((s) => s.settings);
  const updateSettings = useResumeStore((s) => s.updateSettings);
  const applyUltraCompactPreset = useResumeStore((s) => s.applyUltraCompactPreset);

  const handleChange = (key, value) => {
    updateSettings({ [key]: value });
  };

  const handleApplyCompactPreset = () => {
    applyUltraCompactPreset();
    toast.success("Applied Ultra-Compact 1-Page Layout Preset!");
  };

  return (
    <div className="space-y-3 text-xs">
      {/* Compact 1-Page Preset Action */}
      <div className={sectionClass}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-zinc-100">Fit to 1 Page</div>
            <p className="text-[10.5px] text-zinc-500 leading-snug">
              Tighten margins to 10mm, body to 8.5pt, spacing to 1pt.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleApplyCompactPreset}
          className="w-full h-8 px-3 rounded-lg bg-transparent hover:bg-white/[0.04] text-zinc-200 border border-white/[0.10] text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Minimize2 className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.6} />
          <span>Apply compact preset</span>
        </button>
      </div>

      {/* Page Margins */}
      <div className={sectionClass}>
        <h3 className={sectionTitleClass}>Page Margins (mm)</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className={labelClass}>Top</label>
            <input
              type="number"
              min={0}
              className={inputClass}
              value={settings.marginTop ?? 16}
              onChange={(e) =>
                handleChange("marginTop", Number(e.target.value))
              }
            />
          </div>
          <div className="space-y-1">
            <label className={labelClass}>Bottom</label>
            <input
              type="number"
              min={0}
              className={inputClass}
              value={settings.marginBottom ?? 16}
              onChange={(e) =>
                handleChange("marginBottom", Number(e.target.value))
              }
            />
          </div>
          <div className="space-y-1">
            <label className={labelClass}>Left</label>
            <input
              type="number"
              min={0}
              className={inputClass}
              value={settings.marginLeft ?? 16}
              onChange={(e) =>
                handleChange("marginLeft", Number(e.target.value))
              }
            />
          </div>
          <div className="space-y-1">
            <label className={labelClass}>Right</label>
            <input
              type="number"
              min={0}
              className={inputClass}
              value={settings.marginRight ?? 16}
              onChange={(e) =>
                handleChange("marginRight", Number(e.target.value))
              }
            />
          </div>
        </div>
      </div>

      {/* Typography */}
      <div className={sectionClass}>
        <h3 className={sectionTitleClass}>Typography</h3>
        <div className="space-y-1">
          <label className={labelClass}>Body Font</label>
          <select
            className={inputClass}
            value={
              FONT_OPTIONS.some((f) => f.value === (settings.bodyFont ?? "Georgia, serif"))
                ? settings.bodyFont ?? "Georgia, serif"
                : "custom"
            }
            onChange={(e) => {
              if (e.target.value !== "custom") {
                handleChange("bodyFont", e.target.value);
              } else {
                handleChange("bodyFont", "");
              }
            }}
          >
            {FONT_OPTIONS.map((font) => (
              <option key={font.value} value={font.value} className="bg-[#121520] text-white">
                {font.label}
              </option>
            ))}
            <option value="custom" className="bg-[#121520] text-white">
              Custom font...
            </option>
          </select>

          {/* Show manual input if custom font is selected */}
          {!FONT_OPTIONS.some((f) => f.value === settings.bodyFont) && (
            <input
              type="text"
              className={`${inputClass} mt-1.5`}
              value={settings.bodyFont ?? ""}
              onChange={(e) => handleChange("bodyFont", e.target.value)}
              placeholder="e.g. Fira Code, monospace"
            />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 mt-2">
          <div className="space-y-1">
            <label className={labelClass}>Font Size (pt)</label>
            <input
              type="number"
              min={7}
              max={16}
              step={0.5}
              className={inputClass}
              value={settings.bodyFontSize ?? 8.5}
              onChange={(e) =>
                handleChange("bodyFontSize", Number(e.target.value))
              }
            />
          </div>
          <div className="space-y-1">
            <label className={labelClass}>Line Height</label>
            <input
              type="number"
              min={1}
              max={2}
              step={0.05}
              className={inputClass}
              value={settings.lineHeight ?? 1.2}
              onChange={(e) =>
                handleChange("lineHeight", Number(e.target.value))
              }
            />
          </div>
        </div>
      </div>

      {/* Colors */}
      <div className={sectionClass}>
        <h3 className={sectionTitleClass}>Colors</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className={labelClass}>Heading Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                className="h-9 w-10 rounded-lg border border-white/10 bg-[#1a1d28] cursor-pointer p-0.5"
                value={settings.headingColor ?? "#111827"}
                onChange={(e) => handleChange("headingColor", e.target.value)}
              />
              <input
                type="text"
                className={`${inputClass} flex-1`}
                value={settings.headingColor ?? "#111827"}
                onChange={(e) => handleChange("headingColor", e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className={labelClass}>Accent Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                className="h-9 w-10 rounded-lg border border-white/10 bg-[#1a1d28] cursor-pointer p-0.5"
                value={settings.accentColor ?? "#2563eb"}
                onChange={(e) => handleChange("accentColor", e.target.value)}
              />
              <input
                type="text"
                className={`${inputClass} flex-1`}
                value={settings.accentColor ?? "#2563eb"}
                onChange={(e) => handleChange("accentColor", e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section Spacing */}
      <div className={sectionClass}>
        <h3 className={sectionTitleClass}>Section Spacing</h3>
        <div className="space-y-1">
          <label className={labelClass}>Spacing between sections (pt)</label>
          <input
            type="number"
            min={0}
            max={40}
            className={inputClass}
            value={settings.sectionSpacing ?? 1}
            onChange={(e) =>
              handleChange("sectionSpacing", Number(e.target.value))
            }
          />
          <p className="text-[11px] text-zinc-500">
            Set to 0 for a fully compressed, tight resume layout.
          </p>
        </div>
      </div>
    </div>
  );
}
