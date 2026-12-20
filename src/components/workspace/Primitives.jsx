'use client';

import React from 'react';

/**
 * Editorial page header — Newsreader serif title, calm subtitle, right-aligned actions, bottom hairline.
 */
export function PageHeader({ title, subtitle, eyebrow, actions, className = '' }) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.07] ${className}`}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[10px] uppercase tracking-[0.16em] text-zinc-500 font-medium mb-1.5">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-[28px] sm:text-[32px] font-normal tracking-[-0.015em] text-white leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[13px] text-zinc-400 mt-1.5 leading-relaxed max-w-xl">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}

/**
 * Minimal horizontal underline tabs (replaces boxed segmented controls).
 */
export function UnderlineTabs({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div
      className={`flex items-center gap-6 border-b border-white/[0.07] overflow-x-auto no-scrollbar ${className}`}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            disabled={tab.disabled}
            className={`relative pb-3 text-[13px] whitespace-nowrap transition-colors cursor-pointer disabled:opacity-40 ${
              isActive
                ? 'text-white font-medium'
                : 'text-zinc-500 hover:text-zinc-200 font-normal'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count !== null && (
                <span className="text-[11px] font-mono tabular-nums text-zinc-600">
                  {tab.count}
                </span>
              )}
            </span>
            {isActive && (
              <span className="absolute inset-x-0 -bottom-px h-[1.5px] bg-[#C88A58]" />
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Borderless typographic metric — large tabular numeral, muted label, zero box, zero icon tile.
 */
export function MetricStat({ label, value, subtext, className = '' }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <p className="text-[11px] text-zinc-500 font-normal tracking-wide">{label}</p>
      <p className="font-display text-[32px] sm:text-[36px] text-white leading-none mt-2 tabular-nums tracking-[-0.02em]">
        {value ?? '—'}
      </p>
      {subtext && (
        <p className="text-[11px] text-zinc-500 mt-2 font-mono tabular-nums truncate">
          {subtext}
        </p>
      )}
    </div>
  );
}

/**
 * Crisp 2px horizontal quota meter — neutral by default, copper when >=80%, rose only at 100%.
 */
export function HairlineMeter({
  label,
  used = 0,
  limit = 1,
  remaining,
  unit = '',
  secondaryLabel = null,
}) {
  const safeLimit = Math.max(limit || 0, 1);
  const ratio = Math.min(1, used / safeLimit);
  const pct = Math.round(ratio * 100);
  const isExhausted = remaining !== undefined ? remaining <= 0 && limit > 0 : used >= safeLimit && limit > 0;
  const isHigh = !isExhausted && ratio >= 0.8;

  const fillColor = isExhausted
    ? 'bg-rose-400/90'
    : isHigh
    ? 'bg-[#C88A58]'
    : 'bg-zinc-200';

  return (
    <div className="space-y-2 py-3 border-b border-white/[0.06] last:border-b-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-zinc-200 font-normal truncate">{label}</span>
        <div className="flex items-baseline gap-2 shrink-0 font-mono tabular-nums">
          <span className="text-[13px] text-white font-medium">{used}</span>
          <span className="text-[11px] text-zinc-500">
            / {limit} {unit}
          </span>
        </div>
      </div>

      <div className="h-[2px] w-full bg-white/[0.08] overflow-hidden">
        <div
          className={`h-full transition-all duration-500 ${fillColor}`}
          style={{ width: `${used > 0 ? Math.max(pct, 2) : 0}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-[11px] text-zinc-500 font-mono tabular-nums">
        <span>
          {remaining !== undefined
            ? isExhausted
              ? 'Limit reached'
              : `${remaining} remaining`
            : `${pct}% used`}
        </span>
        {secondaryLabel && <span className="text-zinc-500">{secondaryLabel}</span>}
      </div>
    </div>
  );
}

/**
 * Quiet status indicator: 6px dot + plain text label (replaces tinted rounded pills).
 */
export function StatusDot({ tone = 'neutral', label, className = '' }) {
  const dotClass =
    tone === 'success'
      ? 'bg-emerald-400'
      : tone === 'accent'
      ? 'bg-[#C88A58]'
      : tone === 'danger'
      ? 'bg-rose-400'
      : tone === 'warning'
      ? 'bg-amber-400'
      : 'bg-zinc-500';

  const textClass =
    tone === 'success'
      ? 'text-emerald-400'
      : tone === 'accent'
      ? 'text-[#D49A6A]'
      : tone === 'danger'
      ? 'text-rose-400'
      : tone === 'warning'
      ? 'text-amber-300'
      : 'text-zinc-400';

  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap ${textClass} ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} />
      <span>{label}</span>
    </span>
  );
}

/**
 * Calm borderless empty state.
 */
export function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div className={`py-16 px-4 text-center ${className}`}>
      {Icon && (
        <Icon className="w-5 h-5 text-zinc-600 mx-auto mb-3" strokeWidth={1.5} />
      )}
      <h3 className="font-display text-xl text-white font-normal">{title}</h3>
      {description && (
        <p className="text-[13px] text-zinc-500 max-w-sm mx-auto mt-2 leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

/**
 * European two-column hairline settings row: label/description left, control right.
 */
export function SettingsRow({ label, description, children, className = '' }) {
  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 md:gap-10 py-7 border-b border-white/[0.07] ${className}`}
    >
      <div className="min-w-0">
        <h3 className="text-[13px] font-medium text-zinc-100">{label}</h3>
        {description && (
          <p className="text-[12px] text-zinc-500 mt-1 leading-relaxed">{description}</p>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
