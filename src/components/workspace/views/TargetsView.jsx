'use client';

import React from 'react';
import Link from 'next/link';
import { Target, Plus, Download, Loader2 } from 'lucide-react';
import { BUTTON_STYLES } from '@/lib/brand';
import { PageHeader, MetricStat, EmptyState } from '../Primitives';
import { relativeDate, atsTextTone } from '../helpers';

export default function TargetsView({
  resumes,
  loadingData,
  exportingId,
  onOpenAudit,
  onQuickExport,
}) {
  const targeted = resumes
    .filter((r) => Boolean(r.target_job_title || r.target_company))
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

  const scored = targeted.filter(
    (r) => r.target_ats_score !== null && r.target_ats_score !== undefined
  );
  const avgScore =
    scored.length > 0
      ? Math.round(
          scored.reduce((acc, r) => acc + Number(r.target_ats_score || 0), 0) /
            scored.length
        )
      : null;
  const readyCount = scored.filter((r) => Number(r.target_ats_score) >= 75).length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Targets"
        subtitle="Plan each application from a dedicated resume copy matched against the job description."
        actions={
          <button
            type="button"
            onClick={() => onOpenAudit(null)}
            className={`${BUTTON_STYLES.primary} px-4 py-2 text-[12px] inline-flex items-center gap-1.5`}
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Tailor for a role</span>
          </button>
        }
      />

      {/* Quiet Summary Band */}
      <div className="grid grid-cols-3 gap-8 py-5 border-b border-white/[0.07]">
        <MetricStat label="Targeted roles" value={targeted.length} />
        <MetricStat
          label="Average match"
          value={avgScore !== null ? `${avgScore}%` : '—'}
        />
        <MetricStat
          label="Ready to send"
          value={readyCount}
          subtext="≥ 75% ATS match"
        />
      </div>

      {loadingData ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-zinc-500" />
        </div>
      ) : targeted.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No targeted roles yet"
          description="Paste a job description to see missing keywords and create a tailored copy without touching your master resume."
          action={
            <button
              type="button"
              onClick={() => onOpenAudit(null)}
              className={`${BUTTON_STYLES.secondary} px-4 py-2 text-[12px] inline-flex items-center gap-1.5`}
            >
              <Target className="w-3.5 h-3.5 text-[#D49A6A]" strokeWidth={1.6} />
              <span>Run first job audit</span>
            </button>
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.07] text-[10px] uppercase tracking-[0.14em] text-zinc-500 font-medium">
                <th className="py-3 pr-4 font-medium">Role &amp; Company</th>
                <th className="py-3 px-4 font-medium">Resume copy</th>
                <th className="py-3 px-4 font-medium w-44">Match</th>
                <th className="py-3 px-4 font-medium">Updated</th>
                <th className="py-3 pl-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {targeted.map((resume) => {
                const score =
                  resume.target_ats_score !== null &&
                  resume.target_ats_score !== undefined
                    ? Math.round(resume.target_ats_score)
                    : null;

                return (
                  <tr
                    key={resume.id}
                    className="group hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-4 pr-4">
                      <p className="text-[13px] font-medium text-zinc-100">
                        {resume.target_job_title || 'Targeted role'}
                      </p>
                      <p className="text-[12px] text-zinc-500 mt-0.5">
                        {resume.target_company || 'Company not specified'}
                      </p>
                    </td>

                    <td className="py-4 px-4">
                      <Link
                        href={`/builder?id=${resume.id}`}
                        className="text-[12px] text-zinc-300 hover:text-white transition-colors"
                      >
                        {resume.name}
                      </Link>
                    </td>

                    <td className="py-4 px-4">
                      {score !== null ? (
                        <div className="space-y-1.5">
                          <span
                            className={`text-[12px] font-mono tabular-nums font-medium ${atsTextTone(
                              score
                            )}`}
                          >
                            {score}%
                          </span>
                          <div className="h-[2px] w-full bg-white/[0.08] overflow-hidden">
                            <div
                              className={`h-full ${
                                score >= 80
                                  ? 'bg-emerald-400'
                                  : score >= 60
                                  ? 'bg-[#C88A58]'
                                  : 'bg-rose-400'
                              }`}
                              style={{ width: `${Math.max(score, 2)}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-[12px] text-zinc-600 font-mono">
                          Unscored
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-4 text-[12px] font-mono tabular-nums text-zinc-500 whitespace-nowrap">
                      {relativeDate(resume.updated_at)}
                    </td>

                    <td className="py-4 pl-4 text-right">
                      <div className="inline-flex items-center gap-3">
                        <Link
                          href={`/builder?id=${resume.id}`}
                          className="text-[12px] text-zinc-300 hover:text-white"
                        >
                          Open
                        </Link>
                        <button
                          type="button"
                          onClick={() => onOpenAudit(resume.id)}
                          className="text-[12px] text-zinc-500 hover:text-[#D49A6A] cursor-pointer"
                        >
                          Re-audit
                        </button>
                        <button
                          type="button"
                          onClick={() => onQuickExport(resume.id)}
                          disabled={exportingId === resume.id}
                          title="Export PDF"
                          className="p-1 text-zinc-500 hover:text-white cursor-pointer"
                        >
                          {exportingId === resume.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" strokeWidth={1.6} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
