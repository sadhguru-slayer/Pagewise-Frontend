'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  Target,
  Download,
  Trash2,
  Loader2,
  FolderOpen,
  Upload,
} from 'lucide-react';
import { BUTTON_STYLES } from '@/lib/brand';
import { PageHeader, UnderlineTabs, StatusDot, EmptyState } from '../Primitives';
import { relativeDate, atsTextTone } from '../helpers';

export default function ResumesView({
  resumes,
  loadingData,
  exportingId,
  onOpenCreate,
  onOpenImport,
  onOpenAudit,
  onQuickExport,
  onDeleteResume,
  onSetPrimary,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'master' | 'targeted'
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'grid'

  const filtered = resumes
    .filter((r) => {
      if (filter === 'master') return r.is_primary;
      if (filter === 'targeted') return Boolean(r.target_job_title || r.target_company);
      return true;
    })
    .filter((r) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        (r.target_job_title && r.target_job_title.toLowerCase().includes(q)) ||
        (r.target_company && r.target_company.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

  const masterCount = resumes.filter((r) => r.is_primary).length;
  const targetedCount = resumes.filter((r) => r.target_job_title || r.target_company).length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Resumes"
        subtitle="Your master career record and tailored copies for individual applications."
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

      {/* Minimal Control Bar: Underline Filters + Underline Search + View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.07]">
        <UnderlineTabs
          className="border-b-0"
          activeTab={filter}
          onChange={setFilter}
          tabs={[
            { id: 'all', label: 'All', count: resumes.length },
            { id: 'master', label: 'Master', count: masterCount },
            { id: 'targeted', label: 'Targeted', count: targetedCount },
          ]}
        />

        <div className="flex items-center gap-4 pb-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-0 top-1/2 -translate-y-1/2" strokeWidth={1.6} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter resumes…"
              className="w-full pl-5 pr-2 py-1 bg-transparent text-[12px] text-white placeholder-zinc-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 border-l border-white/[0.08] pl-3">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              title="List view"
              className={`p-1 rounded transition-colors cursor-pointer ${
                viewMode === 'list' ? 'text-white' : 'text-zinc-600 hover:text-zinc-300'
              }`}
            >
              <List className="w-4 h-4" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="Grid view"
              className={`p-1 rounded transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'text-white' : 'text-zinc-600 hover:text-zinc-300'
              }`}
            >
              <LayoutGrid className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {loadingData ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-zinc-500" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title={searchQuery ? 'No matching resumes' : 'No resumes here yet'}
          description={
            searchQuery
              ? 'Try clearing your search term or switching filters.'
              : 'Create a master resume to begin building tailored applications.'
          }
        />
      ) : viewMode === 'list' ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.07] text-[10px] uppercase tracking-[0.14em] text-zinc-500 font-medium">
                <th className="py-3 pr-4 font-medium">Title</th>
                <th className="py-3 px-4 font-medium">Status / Target</th>
                <th className="py-3 px-4 font-medium text-right">ATS</th>
                <th className="py-3 px-4 font-medium">Updated</th>
                <th className="py-3 pl-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filtered.map((resume) => (
                <tr
                  key={resume.id}
                  className="group hover:bg-white/[0.02] transition-colors"
                >
                  <td className="py-4 pr-4">
                    <Link
                      href={`/builder?id=${resume.id}`}
                      className="text-[13px] font-medium text-zinc-100 hover:text-white transition-colors"
                    >
                      {resume.name}
                    </Link>
                    <p className="text-[11px] text-zinc-500 font-mono tabular-nums mt-0.5">
                      {resume.section_count || 0} sections
                    </p>
                  </td>

                  <td className="py-4 px-4">
                    {resume.is_primary ? (
                      <StatusDot tone="accent" label="Master" />
                    ) : resume.is_locked ? (
                      <StatusDot tone="danger" label="Read-only" />
                    ) : resume.target_job_title ? (
                      <span className="text-[12px] text-zinc-300 truncate block max-w-[240px]">
                        {resume.target_company ? `${resume.target_company} · ` : ''}
                        {resume.target_job_title}
                      </span>
                    ) : (
                      <span className="text-[12px] text-zinc-500">Draft</span>
                    )}
                  </td>

                  <td className="py-4 px-4 text-right font-mono text-[12px] tabular-nums">
                    {resume.target_ats_score !== null &&
                    resume.target_ats_score !== undefined ? (
                      <button
                        type="button"
                        onClick={() => onOpenAudit(resume.id)}
                        className={`${atsTextTone(resume.target_ats_score)} hover:underline cursor-pointer`}
                      >
                        {Math.round(resume.target_ats_score)}%
                      </button>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>

                  <td className="py-4 px-4 text-[12px] font-mono tabular-nums text-zinc-500 whitespace-nowrap">
                    {relativeDate(resume.updated_at)}
                  </td>

                  <td className="py-4 pl-4 text-right">
                    <div className="inline-flex items-center gap-3">
                      <Link
                        href={`/builder?id=${resume.id}`}
                        className="text-[12px] text-zinc-300 hover:text-white transition-colors"
                      >
                        {resume.is_locked ? 'View' : 'Open'}
                      </Link>
                      {!resume.is_primary && !resume.is_locked && onSetPrimary && (
                        <button
                          type="button"
                          onClick={() => onSetPrimary(resume.id)}
                          className="text-[11px] text-zinc-500 hover:text-[#D49A6A] opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                        >
                          Make master
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenAudit(resume.id)}
                        title="Audit with Wiser"
                        className="p-1 text-zinc-500 hover:text-white transition-colors cursor-pointer"
                      >
                        <Target className="w-3.5 h-3.5" strokeWidth={1.6} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickExport(resume.id)}
                        disabled={exportingId === resume.id}
                        title="Export PDF"
                        className="p-1 text-zinc-500 hover:text-white transition-colors cursor-pointer"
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
                        className="p-1 text-zinc-600 hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
          {filtered.map((resume) => (
            <div
              key={resume.id}
              className="group pb-5 border-b border-white/[0.07] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  {resume.is_primary ? (
                    <StatusDot tone="accent" label="Master" />
                  ) : resume.is_locked ? (
                    <StatusDot tone="danger" label="Read-only" />
                  ) : resume.target_job_title ? (
                    <span className="text-[11px] text-zinc-400 truncate">
                      {resume.target_company || 'Targeted'}
                    </span>
                  ) : (
                    <span className="text-[11px] text-zinc-500">Draft</span>
                  )}

                  {resume.target_ats_score !== null &&
                    resume.target_ats_score !== undefined && (
                      <span
                        className={`text-[11px] font-mono tabular-nums ${atsTextTone(
                          resume.target_ats_score
                        )}`}
                      >
                        {Math.round(resume.target_ats_score)}%
                      </span>
                    )}
                </div>

                <Link
                  href={`/builder?id=${resume.id}`}
                  className="font-display text-xl text-white hover:text-[#F3D5B5] transition-colors line-clamp-1 block"
                >
                  {resume.name}
                </Link>

                {resume.target_job_title && (
                  <p className="text-[12px] text-zinc-400 mt-1 truncate">
                    {resume.target_job_title}
                  </p>
                )}

                <p className="text-[11px] font-mono tabular-nums text-zinc-500 mt-2">
                  {resume.section_count || 0} sections · {relativeDate(resume.updated_at)}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2">
                <Link
                  href={`/builder?id=${resume.id}`}
                  className="text-[12px] font-medium text-zinc-200 hover:text-white transition-colors"
                >
                  {resume.is_locked ? 'View →' : 'Open studio →'}
                </Link>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenAudit(resume.id)}
                    title="Audit"
                    className="p-1 text-zinc-500 hover:text-white cursor-pointer"
                  >
                    <Target className="w-3.5 h-3.5" strokeWidth={1.6} />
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
                  <button
                    type="button"
                    onClick={() => onDeleteResume(resume)}
                    title="Delete"
                    className="p-1 text-zinc-600 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
