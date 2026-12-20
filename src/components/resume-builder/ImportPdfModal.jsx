'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Upload,
  FileText,
  Loader2,
  AlertCircle,
  X,
    ChevronDown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { resumesApi, paymentsApi } from '@/lib/api';
import { useResumeStore } from '@/lib/resume/store';
import { BRAND_CONFIG } from '@/lib/brand';
import PricingModal from '@/components/pricing/PricingModal';

export default function ImportPdfModal({
  isOpen,
  onClose,
  mode = 'new', // 'new' | 'current' | 'existing'
  resumesList = null,
  currentResumeId = null,
  currentResumeName = '',
  onPlanUpgradeRequest = null,
}) {
  const router = useRouter();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [planStatus, setPlanStatus] = useState(null);
  const [userResumes, setUserResumes] = useState(resumesList || []);
  const [selectedResumeId, setSelectedResumeId] = useState(
    currentResumeId ? String(currentResumeId) : ''
  );
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);

  const isInsideBuilder = mode === 'current' || Boolean(currentResumeId && mode !== 'existing');
  const [importOption, setImportOption] = useState(
    mode === 'existing' ? 'existing' : isInsideBuilder ? 'current' : 'new'
  );

  useEffect(() => {
    if (isOpen) {
      paymentsApi
        .getStatus()
        .then((data) => {
          setPlanStatus(data);
          if (
            typeof data?.remaining?.resumes === 'number' &&
            data.remaining.resumes <= 0 &&
            !isInsideBuilder
          ) {
            setImportOption('existing');
          }
        })
        .catch(() => {});

      if (!resumesList || resumesList.length === 0) {
        resumesApi
          .list()
          .then((list) => {
            if (Array.isArray(list)) {
              setUserResumes(list);
              if (!selectedResumeId && list.length > 0) {
                const preferred =
                  list.find((r) => r.is_primary && !r.is_locked) ||
                  list.find((r) => !r.is_locked) ||
                  list[0];
                setSelectedResumeId(String(preferred.id));
              }
            }
          })
          .catch(() => {});
      } else {
        setUserResumes(resumesList);
        if (!selectedResumeId && resumesList.length > 0) {
          const preferred =
            resumesList.find((r) => r.is_primary && !r.is_locked) ||
            resumesList.find((r) => !r.is_locked) ||
            resumesList[0];
          setSelectedResumeId(String(preferred.id));
        }
      }
    }
  }, [isOpen, resumesList, isInsideBuilder, currentResumeId, selectedResumeId]);

  const updateHeader = useResumeStore((s) => s.updateHeader);

  if (!isOpen) return null;

  const remainingResumes = planStatus?.remaining?.resumes;
  const isResumeLimitReached =
    typeof remainingResumes === 'number' && remainingResumes <= 0;

  const wiserCredits =
    planStatus?.remaining?.wiser_ai_combined !== undefined
      ? planStatus.remaining.wiser_ai_combined
      : (planStatus?.remaining?.wiser_job_help ?? 0);

  const isWiserQuotaReached =
    planStatus !== null && typeof wiserCredits === 'number' && wiserCredits <= 0;

  const isSupportedImportFile = (file) => {
    const lower = file.name.toLowerCase();
    return lower.endsWith('.pdf') || lower.endsWith('.docx');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!isSupportedImportFile(file)) {
        setErrorMessage('Please select a valid PDF (.pdf) or Word (.docx) file.');
        return;
      }
      setSelectedFile(file);
      setErrorMessage('');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (!isSupportedImportFile(file)) {
        setErrorMessage('Please select a valid PDF (.pdf) or Word (.docx) file.');
        return;
      }
      setSelectedFile(file);
      setErrorMessage('');
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleOpenUpgrade = () => {
    if (onPlanUpgradeRequest) {
      onPlanUpgradeRequest();
    } else {
      setIsPricingModalOpen(true);
    }
  };

  const handleStartImport = async () => {
    if (!selectedFile) {
      setErrorMessage('Please select a PDF or Word (.docx) file to upload.');
      return;
    }

    if (isWiserQuotaReached) {
      setErrorMessage('Wiser AI credit limit reached for your plan.');
      return;
    }

    if (importOption === 'new' && isResumeLimitReached) {
      setErrorMessage('Workspace limit reached. Select an existing resume below to update.');
      return;
    }

    if (importOption === 'existing' && !selectedResumeId) {
      setErrorMessage('Please select an existing resume to update.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage('');

    try {
      const targetId =
        importOption === 'existing'
          ? Number(selectedResumeId)
          : importOption === 'current' && currentResumeId
          ? Number(currentResumeId)
          : null;

      const result = await resumesApi.parsePdf({
        file: selectedFile,
        createResume: importOption === 'new',
        resumeName: selectedFile.name.replace(/\.pdf$/i, ''),
        targetResumeId: targetId,
      });

      if (importOption === 'new' && result.created_resume_id) {
        toast.success('Resume imported successfully!');
        onClose();
        router.push(`/builder?id=${result.created_resume_id}`);
        return;
      }

      if (importOption === 'existing' && (result.updated_resume_id || targetId)) {
        const destId = result.updated_resume_id || targetId;
        const targetObj = userResumes.find((r) => String(r.id) === String(destId));
        toast.success(`"${targetObj?.name || 'Resume'}" updated!`);
        onClose();
        router.push(`/builder?id=${destId}`);
        return;
      }

      if (importOption === 'current') {
        if (result.header) {
          updateHeader(result.header);
        }

        if (result.sections && result.sections.length > 0) {
          const formattedSections = result.sections.map((sec, idx) => {
            const textContent = sec.content || sec.contentHtml || '';
            return {
              id: sec.id || `sec-${idx + 1}`,
              type: sec.type || 'custom',
              title: sec.title || `Section ${idx + 1}`,
              order: idx,
              visible: sec.visible !== false,
              content: textContent,
              contentHtml: textContent,
              items: sec.items || [],
              links: sec.links || [],
              headingAlign: sec.headingAlign || 'left',
              headingBold: sec.headingBold ?? true,
              headingUppercase: sec.headingUppercase ?? true,
              showDividerAfterHeading: sec.showDividerAfterHeading ?? true,
            };
          });

          const nextHeader = result.header ? { ...useResumeStore.getState().header, ...result.header } : useResumeStore.getState().header;
          useResumeStore.setState({
            sections: formattedSections,
            header: nextHeader,
            activeSectionId: formattedSections[0]?.id || null,
            activeJdAnalysis: null,
            lastAnalyzedSignature: null,
            targetAtsScore: null,
            targetJobTitle: null,
            targetCompany: null,
            appliedSuggestionKeys: [],
            appliedBulletIndexKeys: [],
            dismissedSuggestionKeys: [],
            appliedProposalKeys: [],
            dismissedProposalKeys: [],
            isDirty: true,
          });
        }

        toast.success('Resume sections extracted with Wiser AI!');
        onClose();
        return;
      }

      toast.success('Resume parsed successfully!');
      onClose();
    } catch (err) {
      console.error('Import error:', err);
      setErrorMessage(err.message || 'Failed to parse resume PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <div className="w-full max-w-md bg-[#0C0E14] border border-white/[0.09] rounded-xl shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)] overflow-hidden text-left">
          {/* Header */}
          <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-white/[0.07]">
            <div>
              <h3 className="font-display text-[22px] font-normal text-white leading-snug">
                Import resume
              </h3>
              <p className="text-[12px] text-zinc-500 mt-0.5 font-mono tabular-nums">
                PDF or Word (.docx) · {wiserCredits ?? 0} credits left
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="text-zinc-500 hover:text-white p-1 -mr-1 rounded-md hover:bg-white/[0.04] transition-colors cursor-pointer disabled:opacity-45"
              aria-label="Close"
            >
              <X className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>

          <div className="px-6 py-5 space-y-5">
            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[12px] text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" strokeWidth={1.6} />
                <span>{errorMessage}</span>
              </div>
            )}

            {isWiserQuotaReached && (
              <div className="pb-3 border-b border-white/[0.07] flex items-center justify-between text-[12px]">
                <span className="text-zinc-400">Wiser AI quota reached for this cycle.</span>
                <button
                  type="button"
                  onClick={handleOpenUpgrade}
                  className="text-[12px] font-medium text-[#D49A6A] hover:text-[#F3D5B5] cursor-pointer"
                >
                  Change plan
                </button>
              </div>
            )}

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
            />

            {!selectedFile ? (
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
                className="border border-dashed border-white/[0.14] hover:border-[#C88A58]/60 rounded-lg p-7 flex flex-col items-center justify-center text-center cursor-pointer transition-colors bg-[#090A0F]/60 hover:bg-white/[0.02]"
              >
                <Upload className="w-4 h-4 text-zinc-400 mb-2.5" strokeWidth={1.6} />
                <p className="text-[13px] font-medium text-zinc-200">
                  Drop PDF or .docx, or click to browse
                </p>
                <p className="text-[11px] text-zinc-500 mt-1">Up to 10 MB</p>
              </div>
            ) : (
              <div className="px-3.5 py-3 rounded-lg border border-white/[0.09] bg-[#090A0F] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 shrink-0 text-[#D49A6A]" strokeWidth={1.6} />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-white truncate max-w-[230px]">
                      {selectedFile.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 font-mono tabular-nums">
                      {Math.round(selectedFile.size / 1024)} KB
                    </p>
                  </div>
                </div>

                {!isProcessing && (
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    className="text-[12px] text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    Change
                  </button>
                )}
              </div>
            )}

            {/* Destination */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  Destination
                </span>
                <span className="text-[11px] text-zinc-500 font-mono tabular-nums">
                  {planStatus?.usage?.active_resumes ?? userResumes.length} / {planStatus?.limits?.resumes ?? 1} used
                </span>
              </div>

              <div className="flex items-center gap-6 border-b border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => setImportOption('new')}
                  disabled={isResumeLimitReached}
                  className={`relative pb-2.5 text-[12px] transition-colors ${
                    isResumeLimitReached
                      ? 'text-zinc-600 cursor-not-allowed'
                      : importOption === 'new'
                      ? 'text-white font-medium cursor-pointer'
                      : 'text-zinc-500 hover:text-zinc-200 cursor-pointer'
                  }`}
                >
                  <span>New resume{isResumeLimitReached ? ' (limit)' : ''}</span>
                  {importOption === 'new' && !isResumeLimitReached && (
                    <span className="absolute inset-x-0 -bottom-px h-[1.5px] bg-[#C88A58]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setImportOption('existing')}
                  className={`relative pb-2.5 text-[12px] transition-colors cursor-pointer ${
                    importOption === 'existing'
                      ? 'text-white font-medium'
                      : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  <span>Update existing</span>
                  {importOption === 'existing' && (
                    <span className="absolute inset-x-0 -bottom-px h-[1.5px] bg-[#C88A58]" />
                  )}
                </button>
              </div>

              {importOption === 'existing' && (
                <div className="pt-1 space-y-1.5">
                  <div className="relative">
                    <select
                      value={selectedResumeId}
                      onChange={(e) => setSelectedResumeId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#090A0F] border border-white/[0.10] text-[12px] text-zinc-100 focus:outline-none focus:border-[#C88A58]/70 appearance-none pr-8 cursor-pointer"
                    >
                      {userResumes.map((r) => (
                        <option key={r.id} value={r.id} disabled={r.is_locked}>
                          {r.name} {r.is_primary ? '(Master)' : r.is_locked ? '(Read-only)' : ''}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                  {isResumeLimitReached && (
                    <p className="text-[11px] text-zinc-500">
                      Workspace limit reached. Content will update your selected resume.
                    </p>
                  )}
                </div>
              )}
            </div>

            {isProcessing && (
              <div className="flex items-center gap-2 text-[12px] text-zinc-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D49A6A]" />
                <span>Extracting sections with Wiser AI…</span>
              </div>
            )}
          </div>

          <div className="px-6 py-4 border-t border-white/[0.07] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="px-3.5 py-2 text-[12px] text-zinc-400 hover:text-white transition-colors disabled:opacity-45 cursor-pointer"
            >
              Cancel
            </button>

            {isWiserQuotaReached ? (
              <button
                type="button"
                onClick={handleOpenUpgrade}
                className="px-4 py-2 rounded-lg text-[12px] font-medium bg-white text-zinc-950 hover:bg-zinc-200 transition-colors cursor-pointer"
              >
                Change plan
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartImport}
                disabled={isProcessing || !selectedFile || (importOption === 'new' && isResumeLimitReached)}
                className="px-4 py-2 rounded-lg text-[12px] font-medium bg-white text-zinc-950 hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {isProcessing ? 'Importing…' : 'Import'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Pricing Modal */}
      {isPricingModalOpen && (
        <PricingModal
          isOpen={isPricingModalOpen}
          onClose={() => setIsPricingModalOpen(false)}
          currentPlan={planStatus?.plan_type || 'free'}
          planStatus={planStatus}
          onPlanUpdated={(newPlan) => {
            setPlanStatus(newPlan);
            setIsPricingModalOpen(false);
          }}
        />
      )}
    </>
  );
}
