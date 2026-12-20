'use client';

import React from 'react';
import { FileDown, Download, Trash2, Loader2 } from 'lucide-react';
import { exportsApi } from '@/lib/api';
import { PageHeader, EmptyState } from '../Primitives';
import { relativeDate } from '../helpers';

export default function ExportsView({
  exportsList,
  loadingData,
  onDeleteExport,
}) {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Exports"
        subtitle="Archive of generated PDF, PNG, and HTML files with their targeted role metadata."
      />

      {loadingData ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-zinc-500" />
        </div>
      ) : exportsList.length === 0 ? (
        <EmptyState
          icon={FileDown}
          title="No exports yet"
          description="When you download a PDF, PNG, or HTML document from the builder, it will be logged here for quick redownload."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.07] text-[10px] uppercase tracking-[0.14em] text-zinc-500 font-medium">
                <th className="py-3 pr-4 font-medium">Document</th>
                <th className="py-3 px-4 font-medium">Format</th>
                <th className="py-3 px-4 font-medium">Target</th>
                <th className="py-3 px-4 font-medium">Template</th>
                <th className="py-3 px-4 font-medium">Exported</th>
                <th className="py-3 pl-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {exportsList.map((exp) => (
                <tr
                  key={exp.id}
                  className="group hover:bg-white/[0.02] transition-colors"
                >
                  <td className="py-4 pr-4">
                    <p className="text-[13px] font-medium text-zinc-100 truncate max-w-[220px]">
                      {exp.resume_name || exp.file_name}
                    </p>
                    <p className="text-[11px] font-mono text-zinc-600 truncate max-w-[220px] mt-0.5">
                      {exp.file_name}
                    </p>
                  </td>

                  <td className="py-4 px-4">
                    <span className="text-[11px] font-mono uppercase text-zinc-300">
                      {exp.file_type || 'pdf'}
                    </span>
                  </td>

                  <td className="py-4 px-4">
                    {exp.target_job_title ? (
                      <span className="text-[12px] text-zinc-300 truncate block max-w-[200px]">
                        {exp.target_company ? `${exp.target_company} · ` : ''}
                        {exp.target_job_title}
                      </span>
                    ) : (
                      <span className="text-[12px] text-zinc-600">Master</span>
                    )}
                  </td>

                  <td className="py-4 px-4 text-[12px] text-zinc-500">
                    {exp.template_name || 'Standard'}
                  </td>

                  <td className="py-4 px-4 text-[12px] font-mono tabular-nums text-zinc-500 whitespace-nowrap">
                    {relativeDate(exp.created_at)}
                  </td>

                  <td className="py-4 pl-4 text-right">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          exportsApi.downloadFile(
                            exp.id,
                            exp.download_name ||
                              `${exp.resume_name || 'Resume'}.${exp.file_type || 'pdf'}`
                          )
                        }
                        className="text-[12px] text-zinc-300 hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" strokeWidth={1.6} />
                        <span>Download</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteExport(exp)}
                        title="Delete export record"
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
      )}
    </div>
  );
}
