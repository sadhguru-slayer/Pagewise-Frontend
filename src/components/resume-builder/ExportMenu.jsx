'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Download, FileText, Image, Code, Loader2, ChevronDown, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useResumeStore } from '@/lib/resume/store';
import { generateResumeDocumentHtml } from '@/lib/resume/renderDocument';
import { exportsApi, formatDownloadFilename } from '@/lib/api';
import { BRAND_CONFIG } from '@/lib/brand';
import Modal from '@/components/ui/Modal';

export default function ExportMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [exportType, setExportType] = useState(null); // 'pdf' | 'png' | 'html'
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportFilename, setExportFilename] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const menuRef = useRef(null);

  const { resumeId, resumeName, header, sections, settings } = useResumeStore();

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const openExportPrompt = (type) => {
    setIsOpen(false);
    setExportType(type);
    setExportFilename(resumeName || 'My Resume');
    setIsExportModalOpen(true);
  };

  const handleExecuteExport = async (e) => {
    e.preventDefault();
    if (!exportFilename.trim()) {
      toast.error('Please enter a file name');
      return;
    }

    setIsProcessing(true);
    const targetName = exportFilename.trim();
    const typeLabel = exportType === 'pdf' ? 'PDF' : exportType === 'png' ? 'Retina Image' : 'HTML Document';
    const toastId = toast.loading(`Generating ${typeLabel}...`);

    try {
      const state = useResumeStore.getState();
      const currentHeader = state.header;
      const currentSections = state.sections;
      const currentSettings = state.settings;
      const currentResumeId = state.resumeId;

      const fullHtml = generateResumeDocumentHtml({
        header: currentHeader,
        sections: currentSections,
        settings: currentSettings,
      });

      let exportRecord;
      if (exportType === 'pdf') {
        exportRecord = await exportsApi.exportPdf({
          resumeId: currentResumeId || null,
          name: targetName,
          html: fullHtml,
        });
      } else if (exportType === 'png') {
        exportRecord = await exportsApi.exportImage({
          resumeId: currentResumeId || null,
          name: targetName,
          html: fullHtml,
        });
      } else {
        exportRecord = await exportsApi.exportHtml({
          resumeId: currentResumeId || null,
          name: targetName,
          html: fullHtml,
        });
      }

      const cleanDownloadName = exportRecord.download_name || formatDownloadFilename(targetName, exportType, exportRecord.file_name);
      await exportsApi.downloadFile(exportRecord.id, cleanDownloadName);
      toast.success(`${typeLabel} downloaded successfully!`, { id: toastId });
      setIsExportModalOpen(false);
    } catch (err) {
      console.error('Export error:', err);
      toast.error(err.message || `Failed to export ${typeLabel}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <div className="relative inline-block text-left" ref={menuRef}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          disabled={isProcessing}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-zinc-950 bg-white hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-45"
          title="Export resume in PDF, Image, or HTML formats"
        >
          {isProcessing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" strokeWidth={1.8} />
          )}
          <span>Export</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="origin-top-right absolute right-0 mt-2 w-60 rounded-xl bg-[#0C0E14] border border-white/[0.09] shadow-[0_18px_48px_-12px_rgba(0,0,0,0.8)] p-1.5 z-50 overflow-hidden">
            <button
              type="button"
              onClick={() => openExportPrompt('pdf')}
              className="w-full flex items-start gap-2.5 px-3 py-2 rounded-lg hover:bg-white/[0.05] transition-colors text-left cursor-pointer"
            >
              <FileText className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" strokeWidth={1.6} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-[12px] text-zinc-100">PDF document</p>
                  <span className="text-[10px] font-mono text-[#D49A6A]">Default</span>
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">Vector multi-page A4</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openExportPrompt('png')}
              className="w-full flex items-start gap-2.5 px-3 py-2 rounded-lg hover:bg-white/[0.05] transition-colors text-left cursor-pointer"
            >
              <Image className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" strokeWidth={1.6} />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-[12px] text-zinc-100">PNG image</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">2x Retina preview</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openExportPrompt('html')}
              className="w-full flex items-start gap-2.5 px-3 py-2 rounded-lg hover:bg-white/[0.05] transition-colors text-left cursor-pointer"
            >
              <Code className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" strokeWidth={1.6} />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-[12px] text-zinc-100">HTML file</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">Self-contained markup</p>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Export Confirmation / File Naming Modal */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => !isProcessing && setIsExportModalOpen(false)}
        title={`Export ${exportType === 'pdf' ? 'PDF' : exportType === 'png' ? 'PNG' : 'HTML'}`}
        size="sm"
        hideCloseButton={isProcessing}
        closeOnBackdrop={!isProcessing}
        closeOnEscape={!isProcessing}
      >
        <form onSubmit={handleExecuteExport} className="space-y-5">
          <div>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-zinc-500 mb-2">
              File name
            </label>
            <div className="flex items-center">
              <input
                type="text"
                value={exportFilename}
                onChange={(e) => setExportFilename(e.target.value)}
                required
                autoFocus
                placeholder="My Resume"
                className="flex-1 px-3 py-2 rounded-l-lg text-[13px] text-white bg-[#090A0F] border border-white/[0.10] focus:border-[#C88A58]/70 focus:outline-none transition-colors"
              />
              <span className="px-3 py-2 rounded-r-lg text-[12px] font-mono bg-white/[0.04] border border-l-0 border-white/[0.10] text-zinc-400">
                .{exportType}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-white/[0.07]">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => setIsExportModalOpen(false)}
              className="px-3 py-2 text-[12px] text-zinc-400 hover:text-white transition-colors cursor-pointer disabled:opacity-45"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="px-4 py-2 bg-white hover:bg-zinc-200 text-zinc-950 rounded-lg text-[12px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Generating…</span>
                </>
              ) : (
                <span>Download</span>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
