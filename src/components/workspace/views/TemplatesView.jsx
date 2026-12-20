'use client';

import React, { useState } from 'react';
import { Lock, Bookmark, Trash2 } from 'lucide-react';
import TemplateThumbnail from '@/components/resume-builder/TemplateThumbnail';
import { PageHeader, UnderlineTabs, EmptyState } from '../Primitives';
import { relativeDate } from '../helpers';

export default function TemplatesView({
  systemTemplates,
  userTemplates,
  onUseTemplate,
  onUsePreset,
  onDeleteTemplate,
  onOpenPricing,
}) {
  const [subTab, setSubTab] = useState('formats'); // 'formats' | 'saved'

  return (
    <div className="space-y-8">
      <PageHeader
        title="Templates"
        subtitle="Calibrated A4 type specimens built for legibility and reliable ATS parsing."
      />

      <UnderlineTabs
        activeTab={subTab}
        onChange={setSubTab}
        tabs={[
          { id: 'formats', label: 'Library', count: systemTemplates.length },
          { id: 'saved', label: 'Saved presets', count: userTemplates.length },
        ]}
      />

      {subTab === 'formats' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
          {systemTemplates.map((tpl) => {
            const isLocked = tpl.is_locked;
            const isPro = tpl.min_plan_tier === 'pro_monthly';
            const isDayPass = tpl.min_plan_tier === 'day_pass';
            const tierLabel = isPro ? 'Pro' : isDayPass ? 'Day Pass' : 'Free';
            const fontLabel = tpl.settings?.bodyFont?.split(',')[0] || 'Serif';

            return (
              <div key={tpl.id} className="group flex flex-col">
                {/* Specimen tray */}
                <button
                  type="button"
                  onClick={() => (isLocked ? onOpenPricing() : onUseTemplate(tpl))}
                  className="block w-full text-left rounded-lg bg-white/[0.02] hover:bg-white/[0.04] p-4 transition-colors cursor-pointer"
                >
                  <TemplateThumbnail
                    template={tpl}
                    heightClass="h-56"
                    scale={0.28}
                  />
                </button>

                {/* Minimal specimen caption */}
                <div className="mt-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-xl text-white leading-snug truncate">
                      {tpl.name}
                    </h3>
                    <p className="text-[11px] text-zinc-500 mt-1 font-mono truncate">
                      {fontLabel} · {tpl.category?.split(',')[0]} · {tierLabel}
                    </p>
                  </div>

                  {isLocked && (
                    <Lock
                      className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-1.5"
                      strokeWidth={1.6}
                    />
                  )}
                </div>

                <p className="text-[12px] text-zinc-400 mt-2 leading-relaxed line-clamp-2">
                  {tpl.description}
                </p>

                <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between">
                  {isLocked ? (
                    <button
                      type="button"
                      onClick={onOpenPricing}
                      className="text-[12px] text-zinc-400 hover:text-[#D49A6A] transition-colors cursor-pointer"
                    >
                      Unlock with {isPro ? 'Pro' : 'Day Pass'} →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUseTemplate(tpl)}
                      className="text-[12px] text-zinc-200 hover:text-white font-medium transition-colors cursor-pointer"
                    >
                      Use template →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'saved' && (
        <>
          {userTemplates.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No saved presets yet"
              description='Customize typography, margins, and dividers inside the builder, then choose "Save as Template" to reuse it here.'
            />
          ) : (
            <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
              {userTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.015] transition-colors"
                >
                  <div className="min-w-0">
                    <h3 className="font-display text-xl text-white truncate">
                      {tpl.name}
                    </h3>
                    <p className="text-[12px] text-zinc-500 mt-1 font-mono tabular-nums">
                      {tpl.settings_json?.bodyFont?.split(',')[0] || 'Default font'}
                      {' · '}
                      Saved {relativeDate(tpl.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUsePreset(tpl)}
                      className="text-[12px] font-medium text-zinc-200 hover:text-white transition-colors cursor-pointer"
                    >
                      Create resume →
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(tpl)}
                      title="Delete preset"
                      className="p-1 text-zinc-600 hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
