'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import { BUTTON_STYLES } from '@/lib/brand';
import { PageHeader, UnderlineTabs, MetricStat, HairlineMeter } from '../Primitives';
import { relativeDate } from '../helpers';

const BILLING_PERIODS = [
  { id: 'all', label: 'All time' },
  { id: 'this_billing', label: 'This cycle' },
  { id: 'prev_billing', label: 'Previous' },
  { id: 'last_3_months', label: '3 months' },
];

export default function MetricsView({
  resumes,
  userTemplates,
  usageStats,
  selectedPeriod,
  loadingStats,
  planStatus,
  stats,
  onSelectPeriod,
  onOpenPricing,
}) {
  const periodLabel = usageStats?.period_label || 'All time';
  const periodRange = usageStats?.period_start
    ? `${new Date(usageStats.period_start).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })} — ${
        usageStats?.period_end
          ? new Date(usageStats.period_end).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })
          : 'Present'
      }`
    : 'Cumulative workspace history';

  return (
    <div className="space-y-10">
      <PageHeader
        title="Metrics"
        subtitle="Usage allowances, document output, and Wiser AI activity across your workspace."
        actions={
          <button
            type="button"
            onClick={onOpenPricing}
            className={`${BUTTON_STYLES.secondary} px-3.5 py-2 text-[12px]`}
          >
            {planStatus?.plan_type === 'pro_monthly' ? 'Manage plan' : 'Change plan'}
          </button>
        }
      />

      {/* Period Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.07]">
        <UnderlineTabs
          className="border-b-0"
          activeTab={selectedPeriod}
          onChange={onSelectPeriod}
          tabs={BILLING_PERIODS.map((bp) => ({ ...bp, disabled: loadingStats }))}
        />
        <div className="flex items-center gap-2 pb-2.5 text-[11px] font-mono text-zinc-500">
          {loadingStats && <Loader2 className="w-3 h-3 animate-spin" />}
          <span>{periodRange}</span>
        </div>
      </div>

      {/* Period Totals — Open Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 py-2">
        <MetricStat
          label={selectedPeriod === 'all' ? 'Resumes crafted' : `Resumes (${periodLabel})`}
          value={
            selectedPeriod === 'all'
              ? stats.totalResumes
              : usageStats?.period_resumes_created ?? 0
          }
          subtext={`${stats.resumeCount} active`}
        />
        <MetricStat
          label="Wiser AI runs"
          value={stats.wiserTotal}
          subtext={`${stats.wiserJobHelps} JD · ${stats.wiserAtsChecks} ATS`}
        />
        <MetricStat
          label={selectedPeriod === 'all' ? 'Exports' : `Exports (${periodLabel})`}
          value={
            selectedPeriod === 'all'
              ? stats.totalExports
              : usageStats?.period_exports_generated ?? 0
          }
          subtext={`${stats.exportCount} archived`}
        />
        <MetricStat
          label="Custom presets"
          value={
            selectedPeriod === 'all'
              ? stats.totalCustomTemplates
              : usageStats?.period_templates_created ?? 0
          }
          subtext={`${userTemplates.length} active`}
        />
      </div>

      {/* Two Hairline Columns: Plan Quotas & Cumulative Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 pt-6 border-t border-white/[0.07]">
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-[13px] font-medium text-zinc-100">Plan allowances</h2>
            <span className="text-[11px] font-mono text-[#D49A6A]">
              {planStatus?.plan_name || 'PageWise Free'}
            </span>
          </div>

          <div>
            <HairlineMeter
              label="Resume workspaces"
              used={planStatus?.usage?.active_resumes ?? 0}
              limit={planStatus?.limits?.resumes ?? 1}
              remaining={planStatus?.remaining?.resumes ?? 0}
            />
            <HairlineMeter
              label="Exports"
              used={planStatus?.usage?.exports_used ?? 0}
              limit={planStatus?.limits?.exports ?? 1}
              remaining={planStatus?.remaining?.exports ?? 0}
            />
            <HairlineMeter
              label="Wiser Job Help (JD match)"
              used={planStatus?.usage?.wiser_job_help_used ?? 0}
              limit={planStatus?.limits?.wiser_job_help ?? 1}
              remaining={planStatus?.remaining?.wiser_job_help ?? 0}
            />
            <HairlineMeter
              label="Wiser ATS audits"
              used={planStatus?.usage?.wiser_ats_used ?? 0}
              limit={planStatus?.limits?.wiser_ats ?? 1}
              remaining={planStatus?.remaining?.wiser_ats ?? 0}
            />
            <HairlineMeter
              label="Custom style presets"
              used={planStatus?.usage?.custom_templates_count ?? 0}
              limit={planStatus?.limits?.custom_templates ?? 1}
              remaining={planStatus?.remaining?.custom_templates ?? 0}
            />
          </div>
        </section>

        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-[13px] font-medium text-zinc-100">Cumulative footprint</h2>
            <span className="text-[11px] font-mono text-zinc-500">{periodLabel}</span>
          </div>

          <div>
            <HairlineMeter
              label="Crafted resumes"
              used={
                selectedPeriod === 'all'
                  ? stats.totalResumes
                  : usageStats?.period_resumes_created ?? 0
              }
              limit={Math.max(25, stats.totalResumes)}
              secondaryLabel={`${stats.resumeCount} active`}
            />
            <HairlineMeter
              label="Targeted branches"
              used={stats.targetedCount}
              limit={Math.max(20, stats.targetedCount)}
            />
            <HairlineMeter
              label="Generated exports"
              used={
                selectedPeriod === 'all'
                  ? stats.totalExports
                  : usageStats?.period_exports_generated ?? 0
              }
              limit={Math.max(50, stats.totalExports)}
              secondaryLabel={`${stats.exportCount} archived`}
            />
            <HairlineMeter
              label="Wiser AI invocations"
              used={stats.wiserTotal}
              limit={Math.max(100, stats.wiserTotal)}
              secondaryLabel={`${stats.lifetimeWiserTotal} lifetime`}
            />
          </div>
        </section>
      </div>

      {/* Recent Modifications Feed */}
      <section className="pt-6 border-t border-white/[0.07]">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-[13px] font-medium text-zinc-100">Recent activity</h2>
          <span className="text-[11px] font-mono tabular-nums text-zinc-500">
            {resumes.length} tracked
          </span>
        </div>

        {resumes.length === 0 ? (
          <p className="text-[12px] text-zinc-500 py-4">No activity recorded yet.</p>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {resumes.slice(0, 6).map((r) => (
              <div
                key={r.id}
                className="py-3 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-[13px] text-zinc-200 truncate">{r.name}</p>
                  {r.target_job_title && (
                    <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                      Targeted · {r.target_company ? `${r.target_company} — ` : ''}
                      {r.target_job_title}
                    </p>
                  )}
                </div>
                <span className="text-[11px] font-mono tabular-nums text-zinc-500 shrink-0">
                  {relativeDate(r.updated_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quiet Policy Footnote */}
      <p className="text-[11px] text-zinc-500 leading-relaxed pt-4 border-t border-white/[0.06] max-w-2xl">
        Creation records, export logs, and style presets remain preserved in your workspace ledger for accurate metering even after items are deleted. Plan allowances reset at the start of each billing cycle.
      </p>
    </div>
  );
}
