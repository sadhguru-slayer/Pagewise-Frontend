'use client';

import React from 'react';
import Link from 'next/link';
import {
  Plus,
  Upload,
  ArrowRight,
  Download,
  Target,
  Trash2,
  Loader2,
  FileText,
} from 'lucide-react';
import { BUTTON_STYLES } from '@/lib/brand';
import { PageHeader, MetricStat, EmptyState } from '../Primitives';
import { relativeDate, atsTextTone } from '../helpers';

function MiniPaperStub({ resume }) {
  return (
    <div className="relative aspect-[210/297] w-full bg-white text-zinc-900 rounded-[2px] overflow-hidden shadow-[0_12px_32px_-16px_rgba(0,0,0,0.8)] p-4 flex flex-col justify-between transition-transform duration-300 group-hover:-translate-y-0.5">
      <div>
        <div className="h-[3px] w-1/2 bg-zinc-900 rounded-[1px]" />
        <div className="h-[2px] w-2/3 bg-zinc-300 rounded-[1px] mt-1.5" />
        <div className="mt-3 pt-2 border-t border-zinc-200 space-y-1.5">
          <div className="h-[2px] w-1/3 bg-zinc-700 rounded-[1px]" />
          <div className="h-[1.5px] w-full bg-zinc-200 rounded-[1px]" />
          <div className="h-[1.5px] w-11/12 bg-zinc-200 rounded-[1px]" />
          <div className="h-[1.5px] w-4/5 bg-zinc-200 rounded-[1px]" />
        </div>
        <div className="mt-3 space-y-1.5">
          <div className="h-[2px] w-1/4 bg-zinc-700 rounded-[1px]" />
          <div className="h-[1.5px] w-full bg-zinc-200 rounded-[1px]" />
          <div className="h-[1.5px] w-5/6 bg-zinc-200 rounded-[1px]" />
          <div className="h-[1.5px] w-3/4 bg-zinc-200 rounded-[1px]" />
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
        <span className="text-[8px] font-mono uppercase tracking-wider text-zinc-400">
          {resume?.is_primary ? 'Master' : 'A4'}
        </span>
        {resume?.target_ats_score !== null && resume?.target_ats_score !== undefined && (
          <span className="text-[8px] font-mono font-semibold text-zinc-700 tabular-nums">
            {Math.round(resume.target_ats_score)}%
          </span>
        )}
      </div>
    </div>
  );
}

export default function OverviewView({
  user,
  resumes,
  loadingData,
  stats,
  planStatus,
  exportingId,
  onNavigate,
  onOpenCreate,
  onOpenImport,
  onOpenAudit,
  onQuickExport,
  onDeleteResume,
}) {
  const firstName = user?.name?.split(' ')[0] || 'there';
  const sortedResumes = [...resumes].sort(
    (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
  );
  const latestResume = sortedResumes[0] || null;
  const recentResumes = sortedResumes.slice(0, 4);

  const aiRemaining =
    planStatus?.remaining?.wiser_ai_combined ??
    planStatus?.remaining?.wiser_job_help ??
    0;
  const aiLimit =
    planStatus?.limits?.wiser_ai_combined ??
    planStatus?.limits?.wiser_job_help ??
    null;

  return (
    <div className="space-y-10">
      <PageHeader
        title={`Good to see you, ${firstName}`}
        subtitle="Pick up where you left off, tailor for a role, or export a print-ready A4 PDF."
        actions={
          <>
            <button
              type="button"
              onClick={onOpenImport}
              className={`${BUTTON_STYLES.secondary} px-3.5 py-2 text-[12px] inline-flex items-center gap-1.5`}
            >
              <Upload className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.6} />
              <span>Import PDF</span>
            </button>
            <button
              type="button"
              onClick={onOpenCreate}
              className={`${BUTTON_STYLES.primary} px-4 py-2 text-[12px] inline-flex items-center gap-1.5`}
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              <span>New resume</span>
            </button>
          </>
        }
      />

      {/* Quiet Momentum Strip — Continue Drafting */}
      {!loadingData && latestResume && (
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-8 border-b border-white/[0.07]">
          <div className="flex items-center gap-5 min-w-0">
            <Link
              href={`/builder?id=${latestResume.id}`}
              className="group w-14 shrink-0 hidden sm:block"
            >
              <MiniPaperStub resume={latestResume} />
            </Link>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#D49A6A] font-medium">
                Continue drafting
              </p>
              <h2 className="font-display text-2xl text-white font-normal mt-1 truncate">
                {latestResume.name}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-zinc-500 mt-1.5">
                {latestResume.target_job_title ? (
                  <span className="text-zinc-300">
                    {latestResume.target_company ? `${latestResume.target_company} · ` : ''}
                    {latestResume.target_job_title}
                  </span>
                ) : (
                  <span>{latestResume.is_primary ? 'Master workspace' : 'Draft resume'}</span>
                )}
                <span className="text-zinc-700">·</span>
                <span className="font-mono text-[11px] tabular-nums">
                  Updated {relativeDate(latestResume.updated_at)}
                </span>
                {latestResume.target_ats_score !== null &&
                  latestResume.target_ats_score !== undefined && (
                    <>
                      <span className="text-zinc-700">·</span>
                      <span
                        className={`font-mono text-[11px] font-medium tabular-nums ${atsTextTone(
                          latestResume.target_ats_score
                        )}`}
                      >
                        {Math.round(latestResume.target_ats_score)}% match
                      </span>
                    </>
                  )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAudit(latestResume.id)}
              className={`${BUTTON_STYLES.ghost} px-3 py-2 text-[12px] inline-flex items-center gap-1.5`}
            >
              <Target className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.6} />
              <span>Audit</span>
            </button>
            <Link
              href={`/builder?id=${latestResume.id}`}
              className={`${BUTTON_STYLES.secondary} px-3.5 py-2 text-[12px] inline-flex items-center gap-1.5`}
            >
              <span>{latestResume.is_locked ? 'View' : 'Open'}</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
            </Link>
          </div>
        </section>
      )}

      {/* Open Typographic Metric Band */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-[10px] uppercase tracking-[0.16em] text-zinc-500 font-medium">
            Workspace snapshot
          </p>
          <button
            type="button"
            onClick={() => onNavigate('metrics')}
            className="text-[12px] text-zinc-400 hover:text-[#D49A6A] transition-colors inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Metrics</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 py-6 border-y border-white/[0.07]">
          <MetricStat
            label="Resumes"
            value={stats.resumeCount}
            subtext={`${stats.totalResumes} all-time`}
          />
          <MetricStat
            label="Targeted roles"
            value={stats.targetedCount}
            subtext="job-specific copies"
          />
          <MetricStat
            label="Exports"
            value={stats.totalExports}
            subtext={`${stats.exportCount} archived`}
          />
          <MetricStat
            label="Wiser AI left"
            value={aiLimit !== null ? `${aiRemaining}` : stats.wiserTotal}
            subtext={
              aiLimit !== null
                ? `of ${aiLimit} this cycle`
                : `${stats.lifetimeWiserTotal} lifetime runs`
            }
          />
        </div>
      </section>

      {/* Recent Resumes Shelf */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-medium text-zinc-200 tracking-tight">
            Recent resumes
          </h2>
          {resumes.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('resumes')}
              className="text-[12px] text-zinc-400 hover:text-[#D49A6A] transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View all</span>
              <span className="font-mono text-[11px] text-zinc-600 tabular-nums">
                {resumes.length}
              </span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>

        {loadingData ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-zinc-500" />
          </div>
        ) : recentResumes.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Start with a blank page"
            description="Create a resume from a calibrated A4 template or import an existing PDF to edit it with precision."
            action={
              <button
                type="button"
                onClick={onOpenCreate}
                className={`${BUTTON_STYLES.primary} px-4 py-2 text-[12px] inline-flex items-center gap-1.5`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create first resume</span>
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-8">
            {recentResumes.map((resume) => (
              <div key={resume.id} className="group flex flex-col">
                <Link
                  href={`/builder?id=${resume.id}`}
                  className="block rounded-lg bg-white/[0.02] hover:bg-white/[0.04] p-4 transition-colors"
                >
                  <MiniPaperStub resume={resume} />
                </Link>

                <div className="mt-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/builder?id=${resume.id}`}
                      className="text-[13px] font-medium text-zinc-100 hover:text-white truncate block"
                    >
                      {resume.name}
                    </Link>
                    <p className="text-[11px] text-zinc-500 mt-0.5 truncate font-mono tabular-nums">
                      {resume.is_primary
                        ? 'Master'
                        : resume.is_locked
                        ? 'Read-only'
                        : resume.target_company || 'Draft'}
                      {' · '}
                      {relativeDate(resume.updated_at)}
                    </p>
                  </div>

                  {/* Subtle hover-reveal quick actions */}
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenAudit(resume.id)}
                      title="Audit against a job description"
                      className="p-1 text-zinc-500 hover:text-white rounded transition-colors cursor-pointer"
                    >
                      <Target className="w-3.5 h-3.5" strokeWidth={1.6} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickExport(resume.id)}
                      disabled={exportingId === resume.id}
                      title="Export PDF"
                      className="p-1 text-zinc-500 hover:text-white rounded transition-colors cursor-pointer"
                    >
                      {exportingId === resume.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" strokeWidth={1.6} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteResume(resume)}
                      title="Delete resume"
                      className="p-1 text-zinc-500 hover:text-rose-400 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
