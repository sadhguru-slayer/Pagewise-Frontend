'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Target,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  X,
  Plus,
  Check,
  ChevronDown,
  ChevronUp,
  FileSearch,
  Briefcase,
  HelpCircle,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { resumesApi, paymentsApi } from '@/lib/api';
import { useResumeStore } from '@/lib/resume/store';
import { buildCurrentResumeSnapshot } from '@/lib/resume/buildResumeSnapshot';
import {
  applyWiserEnhancementsToSections,
  applyActionProposal,
  applyAllSafeProposals,
} from '@/lib/resume/applyWiserEnhancements';
import PricingModal from '@/components/pricing/PricingModal';

/* ─── Minimal Hairline Score Ring ─────────────────────────────────────────── */
function ScoreRing({ score }) {
  const radius = 24;
  const strokeWidth = 3.5;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  let strokeColor = '#e11d48';
  if (score >= 85) strokeColor = '#10b981';
  else if (score >= 70) strokeColor = '#C88A58';
  else if (score >= 50) strokeColor = '#f59e0b';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      <svg
        width={radius * 2 + strokeWidth * 2}
        height={radius * 2 + strokeWidth * 2}
        className="-rotate-90"
      >
        <circle
          cx={radius + strokeWidth}
          cy={radius + strokeWidth}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={radius + strokeWidth}
          cy={radius + strokeWidth}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.45s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-semibold text-zinc-100 font-mono tabular-nums">
          {score}
        </span>
      </div>
    </div>
  );
}

const ACTION_LABELS = {
  bullet_consolidate: 'Consolidate',
  entry_reorder: 'Reorder',
  entry_move: 'Move',
  section_modernize: 'Modernize',
  section_remove_flagged: 'Optional Trim',
  header_modernize: 'Header',
  typo_cleanup: 'Typo Fix',
  clarification_request: 'Clarify',
  bullet_polish: 'Polish',
};

export default function WiserAnalysisPanel({ onClose, isLocked = false }) {
  const resumeId = useResumeStore((s) => s.resumeId);
  const targetJobDescription = useResumeStore((s) => s.targetJobDescription);
  const activeJdAnalysis = useResumeStore((s) => s.activeJdAnalysis);
  const currentResumeSignature = useResumeStore((s) => s.currentResumeSignature);
  const lastAnalyzedSignature = useResumeStore((s) => s.lastAnalyzedSignature);
  const setActiveJdAnalysis = useResumeStore((s) => s.setActiveJdAnalysis);
  const replaceSections = useResumeStore((s) => s.replaceSections);
  const addKeywordToResume = useResumeStore((s) => s.addKeywordToResume);
  const dismissedSuggestionKeys = useResumeStore((s) => s.dismissedSuggestionKeys);
  const dismissSuggestion = useResumeStore((s) => s.dismissSuggestion);
  const clearDismissedSuggestions = useResumeStore((s) => s.clearDismissedSuggestions);
  const appliedSuggestionKeys = useResumeStore((s) => s.appliedSuggestionKeys);
  const markSuggestionApplied = useResumeStore((s) => s.markSuggestionApplied);
  const appliedProposalKeys = useResumeStore((s) => s.appliedProposalKeys);
  const dismissedProposalKeys = useResumeStore((s) => s.dismissedProposalKeys);
  const markProposalApplied = useResumeStore((s) => s.markProposalApplied);
  const dismissProposal = useResumeStore((s) => s.dismissProposal);
  const clearDismissedProposals = useResumeStore((s) => s.clearDismissedProposals);
  const updateActiveProposal = useResumeStore((s) => s.updateActiveProposal);
  const applyAtomicWiserUpdate = useResumeStore((s) => s.applyAtomicWiserUpdate);
  const setActiveSectionId = useResumeStore((s) => s.setActiveSectionId);
  const setHighlightedSectionId = useResumeStore((s) => s.setHighlightedSectionId);
  const undo = useResumeStore((s) => s.undo);
  const canUndo = useResumeStore((s) => s.canUndo);

  const [wiserMode, setWiserMode] = useState(
    targetJobDescription && targetJobDescription.trim().length > 30 ? 'jobhelp' : 'standalone_ats'
  );
  const [jobDescription, setJobDescription] = useState(targetJobDescription || '');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisPhase, setAnalysisPhase] = useState('idle');
  const [analysisError, setAnalysisError] = useState(null);
  const [activeTab, setActiveTab] = useState('plan'); // 'summary' | 'plan' | 'keywords'
  const [showFindings, setShowFindings] = useState(false);
  const [clarifyDrafts, setClarifyDrafts] = useState({});
  const [refiningProposalId, setRefiningProposalId] = useState(null);
  const [addedKeywords, setAddedKeywords] = useState(new Set());
  const [planStatus, setPlanStatus] = useState(null);
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);

  // Sync JD input cleanly whenever the active resume changes (prevents stale JD bleed)
  useEffect(() => {
    setJobDescription(targetJobDescription || '');
    setAddedKeywords(new Set());
    setAnalysisError(null);
    if (targetJobDescription && targetJobDescription.trim().length > 30) {
      setWiserMode('jobhelp');
    }
  }, [resumeId, targetJobDescription]);

  useEffect(() => {
    if (!isAnalyzing) {
      setAnalysisPhase('idle');
      return;
    }
    setAnalysisPhase('reading');
    const t1 = setTimeout(() => setAnalysisPhase('diagnosing'), 2000);
    const t2 = setTimeout(() => setAnalysisPhase('verifying'), 6500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isAnalyzing]);

  const fetchPlanStatus = useCallback(async () => {
    try {
      const data = await paymentsApi.getStatus();
      setPlanStatus(data);
    } catch {}
  }, []);

  useEffect(() => {
    fetchPlanStatus();
  }, [fetchPlanStatus]);

  const getStatusMessage = () => {
    switch (analysisPhase) {
      case 'reading':
        return 'Reading current resume...';
      case 'diagnosing':
        return wiserMode === 'jobhelp' ? 'Checking alignment against role...' : 'Scanning structure & clarity...';
      case 'verifying':
        return 'Verifying facts & building plan...';
      default:
        return 'Analyzing...';
    }
  };

  const currentAnalysis = activeJdAnalysis;
  const atsCheck = currentAnalysis?.ats_check || null;
  const score = atsCheck?.overall_score ?? null;
  const grade = atsCheck?.grade || (score >= 85 ? 'Strong' : score >= 70 ? 'Good' : 'Needs Work');
  const diagnosis = currentAnalysis?.diagnosis || null;
  const outlierFlags = Array.isArray(currentAnalysis?.outlier_flags) ? currentAnalysis.outlier_flags : [];
  const actionProposals = Array.isArray(currentAnalysis?.action_proposals) ? currentAnalysis.action_proposals : [];
  const sectionEnhancements = Array.isArray(currentAnalysis?.section_enhancements) ? currentAnalysis.section_enhancements : [];
  const isCacheHit = Boolean(currentAnalysis?.meta?.cache_hit);

  const isAnalysisOutdated = Boolean(
    currentAnalysis &&
      lastAnalyzedSignature &&
      currentResumeSignature &&
      lastAnalyzedSignature !== currentResumeSignature
  );

  const visibleProposals = actionProposals.filter((p) => {
    const pid = String(p.id);
    const isApplied = appliedProposalKeys?.includes(pid);
    const isDismissed = dismissedProposalKeys?.includes(pid) && !isApplied;
    return !isDismissed;
  });

  const pendingProposals = visibleProposals.filter((p) => !appliedProposalKeys?.includes(String(p.id)));
  const safePendingProposals = pendingProposals.filter(
    (p) =>
      p.auto_apply_safe === true &&
      p.risk_level === 'low' &&
      (!Array.isArray(p.dropped_facts) || p.dropped_facts.length === 0) &&
      p.action_type !== 'section_remove_flagged' &&
      p.action_type !== 'clarification_request'
  );

  const proposalIds = new Set(actionProposals.map((p) => String(p.id)));
  const legacySections = sectionEnhancements
    .map((sec) => ({
      ...sec,
      suggestions: (sec.suggestions || []).filter((sug) => {
        const sid = String(sug.id);
        if (proposalIds.has(sid)) return false;
        const isApplied = appliedSuggestionKeys?.includes(sid);
        const isDismissed = dismissedSuggestionKeys?.includes(sid) && !isApplied;
        return !isDismissed;
      }),
    }))
    .filter((sec) => sec.suggestions.length > 0);

  const pendingLegacyCount = legacySections.reduce(
    (acc, sec) => acc + sec.suggestions.filter((s) => !appliedSuggestionKeys?.includes(String(s.id))).length,
    0
  );
  const totalPendingCount = pendingProposals.length + pendingLegacyCount;

  const handleStartAnalysis = async ({ forceRefresh = false } = {}) => {
    if (wiserMode === 'jobhelp' && (!jobDescription || jobDescription.trim().length < 30)) {
      toast.error('Paste a target job description (at least 30 characters).');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);
    const toastId = toast.loading(
      wiserMode === 'jobhelp' ? 'Running job match on current resume...' : 'Running audit on current resume...'
    );

    try {
      // ALWAYS pull the freshest state directly from Zustand right before running
      const liveState = useResumeStore.getState();
      const activeRid = liveState.resumeId;

      if (liveState.isDirty && activeRid && !isLocked) {
        try {
          await resumesApi.update(activeRid, {
            name: liveState.resumeName,
            headerJson: liveState.header,
            settingsJson: liveState.settings,
            sectionsJson: liveState.sections,
          });
          useResumeStore.getState().markSaved(new Date().toISOString());
        } catch (e) {
          console.warn('Auto-save prior to analysis failed:', e);
        }
      }

      const snap = buildCurrentResumeSnapshot(useResumeStore.getState());
      const shouldForce = Boolean(
        forceRefresh ||
          (liveState.lastAnalyzedSignature && liveState.lastAnalyzedSignature !== snap.clientSignature)
      );

      let res;
      if (wiserMode === 'jobhelp') {
        res = await resumesApi.analyzeJobDescription({
          resumeId: activeRid || null,
          jobDescription: jobDescription.trim(),
          currentResumeOverride: snap.currentResumeOverride,
          appliedBulletIds: snap.appliedBulletIds,
          templateKey: liveState.settings?.templateKey || null,
          clientSignature: snap.clientSignature,
          forceRefresh: shouldForce,
        });
      } else {
        res = await resumesApi.analyzeStandaloneAts({
          resumeId: activeRid || null,
          currentResumeOverride: snap.currentResumeOverride,
          appliedBulletIds: snap.appliedBulletIds,
          templateKey: liveState.settings?.templateKey || null,
          clientSignature: snap.clientSignature,
          forceRefresh: shouldForce,
        });
      }

      if (res?.success && res.data) {
        setActiveJdAnalysis(res.data, snap.clientSignature);
        const jobAn = res.data.job_analysis || {};
        const atsCk = res.data.ats_check || {};
        useResumeStore.setState({
          targetJobDescription: jobAn.summary || (wiserMode === 'jobhelp' ? jobDescription.trim().slice(0, 300) : null),
          targetJobTitle: jobAn.title || res.data.inferred_domain?.title || null,
          targetCompany: jobAn.company || null,
          targetAtsScore: atsCk.overall_score ?? null,
        });
        setActiveTab(res.data.action_proposals?.length > 0 ? 'plan' : 'summary');
        toast.success(
          res.cache_hit
            ? 'Unchanged resume — loaded verified result (no credit used).'
            : res.data.diagnosis?.mode === 'optimal'
              ? 'No material changes needed.'
              : 'Analysis updated from your latest resume.',
          { id: toastId }
        );
        fetchPlanStatus();
      } else {
        throw new Error('Analysis completed with an unexpected response.');
      }
    } catch (err) {
      const msg = err?.message || 'Wiser AI is temporarily unavailable. Please try again.';
      setAnalysisError(msg);
      toast.error(msg, { id: toastId });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplyProposal = (prop) => {
    const state = useResumeStore.getState();
    const res = applyActionProposal(
      { header: state.header, sections: state.sections, settings: state.settings },
      prop
    );
    if (res.applied) {
      applyAtomicWiserUpdate({ header: res.header, sections: res.sections });
      markProposalApplied(String(prop.id));
      toast.success(res.message || 'Applied change.');
    } else {
      toast.error(res.message || 'Could not apply this change.');
    }
  };

  const handleApplyAllSafe = () => {
    const state = useResumeStore.getState();
    const res = applyAllSafeProposals(
      { header: state.header, sections: state.sections, settings: state.settings },
      pendingProposals
    );
    if (res.appliedCount > 0) {
      applyAtomicWiserUpdate({ header: res.header, sections: res.sections });
      res.appliedIds.forEach((id) => markProposalApplied(id));
      toast.success(`Applied ${res.appliedCount} safe fix(es). Press Ctrl+Z to undo.`);
    }
  };

  const handleRefineProposal = async (prop) => {
    const draft = clarifyDrafts[prop.id] || {};
    const nonEmpty = Object.fromEntries(Object.entries(draft).filter(([, v]) => String(v || '').trim()));
    if (!Object.keys(nonEmpty).length) {
      toast.error('Enter a brief detail before refining.');
      return;
    }
    setRefiningProposalId(prop.id);
    try {
      const snap = buildCurrentResumeSnapshot(useResumeStore.getState());
      const res = await resumesApi.refineWiserProposal({
        resumeId: snap.currentResumeOverride.id,
        proposal: prop,
        answers: nonEmpty,
        jobDescription: wiserMode === 'jobhelp' ? jobDescription.trim() : null,
        currentResumeOverride: snap.currentResumeOverride,
      });
      if (res?.success && res.proposal) {
        updateActiveProposal(prop.id, res.proposal);
        setClarifyDrafts((prev) => ({ ...prev, [prop.id]: {} }));
        toast.success('Updated proposal with your answer.');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to refine proposal.');
    } finally {
      setRefiningProposalId(null);
    }
  };

  const handleApplyLegacySuggestion = (sug, secId) => {
    const state = useResumeStore.getState();
    const { sections: nextSections, appliedCount } = applyWiserEnhancementsToSections(
      state.sections,
      { section_enhancements: [{ section_id: secId, suggestions: [sug] }] },
      state.settings
    );
    if (appliedCount > 0) {
      replaceSections(nextSections);
      const bulletKey = sug.item_id != null && sug.point_index != null ? `${sug.item_id}:${sug.point_index}` : null;
      if (sug?.id) markSuggestionApplied(String(sug.id), bulletKey);
      dismissSuggestion(String(sug.id));
      toast.success('Applied upgrade.');
    } else {
      toast.error('Could not match original bullet.');
    }
  };

  const handleAddKeyword = (kw) => {
    addKeywordToResume(kw);
    setAddedKeywords((prev) => new Set(prev).add(kw));
    toast.success(`Added "${kw}" to skills.`);
  };

  const diagnosisLabel =
    diagnosis?.mode === 'optimal'
      ? 'No changes needed'
      : diagnosis?.mode === 'restructure_recommended'
        ? 'Restructure advised'
        : 'Targeted polish';

  const diagnosisDot =
    diagnosis?.mode === 'optimal'
      ? 'bg-emerald-400'
      : diagnosis?.mode === 'restructure_recommended'
        ? 'bg-amber-400'
        : 'bg-[#C88A58]';

  return (
    <div className="h-full flex flex-col bg-[#0E1118] text-zinc-100 select-none min-h-0 border-l border-white/[0.07]">
      {/* Header */}
      <div className="h-11 px-3.5 border-b border-white/[0.07] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Target className="w-3.5 h-3.5 text-[#D49A6A] shrink-0" />
          <span className="text-xs font-semibold tracking-tight text-zinc-100">Wiser AI</span>
          {score !== null && (
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                isAnalysisOutdated
                  ? 'border-amber-500/30 text-amber-300 bg-amber-500/10'
                  : 'border-white/[0.08] text-zinc-400 bg-white/[0.03]'
              }`}
            >
              {isAnalysisOutdated ? 'Outdated' : `${score}/100`}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
          title="Close Wiser AI"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="px-3.5 pt-3 pb-2 shrink-0 space-y-2.5">
        <div className="grid grid-cols-2 p-0.5 rounded-lg bg-[#090B11] border border-white/[0.07]">
          <button
            type="button"
            onClick={() => setWiserMode('standalone_ats')}
            className={`h-7 rounded-md text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              wiserMode === 'standalone_ats'
                ? 'bg-[#141821] text-zinc-100 border border-white/[0.09]'
                : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
            }`}
          >
            <FileSearch className="w-3 h-3" />
            <span>General Audit</span>
          </button>
          <button
            type="button"
            onClick={() => setWiserMode('jobhelp')}
            className={`h-7 rounded-md text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              wiserMode === 'jobhelp'
                ? 'bg-[#141821] text-zinc-100 border border-white/[0.09]'
                : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
            }`}
          >
            <Briefcase className="w-3 h-3" />
            <span>Job Match</span>
          </button>
        </div>

        {wiserMode === 'jobhelp' && (
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste target job description..."
            rows={3}
            className="w-full bg-[#141821] border border-white/[0.08] focus:border-[#C88A58]/60 rounded-lg px-2.5 py-2 text-[11.5px] text-zinc-100 placeholder:text-zinc-600 focus:outline-none resize-none leading-relaxed"
          />
        )}

        <button
          type="button"
          onClick={() => handleStartAnalysis({ forceRefresh: isAnalysisOutdated })}
          disabled={isAnalyzing}
          className="w-full h-8 rounded-lg bg-[#C88A58] hover:bg-[#B87A47] disabled:opacity-50 text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{getStatusMessage()}</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-3.5 h-3.5" />
              <span>
                {isAnalysisOutdated
                  ? 'Re-run on latest changes'
                  : score !== null
                    ? 'Re-run analysis'
                    : 'Analyze resume'}
              </span>
            </>
          )}
        </button>

        {isAnalysisOutdated && !isAnalyzing && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-amber-500/[0.08] border border-amber-500/20 text-[10.5px] text-amber-200">
            <span>Resume changed since last check.</span>
            <button
              type="button"
              onClick={() => handleStartAnalysis({ forceRefresh: true })}
              className="font-semibold text-amber-300 hover:underline cursor-pointer shrink-0"
            >
              Update
            </button>
          </div>
        )}

        {analysisError && (
          <div className="px-2.5 py-2 rounded-lg bg-rose-500/[0.08] border border-rose-500/20 text-[11px] text-rose-200">
            {analysisError}
          </div>
        )}
      </div>

      {/* Scrollable Results */}
      <div className="flex-1 overflow-y-auto px-3.5 pb-4 pt-1 space-y-3 min-h-0">
        {score !== null ? (
          <>
            {/* Compact Score & Diagnosis Row */}
            <div className="rounded-xl bg-[#141821] border border-white/[0.07] p-3 space-y-2.5">
              <div className="flex items-center gap-3">
                <ScoreRing score={score} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-100">{grade}</span>
                    {isCacheHit && (
                      <span className="text-[9px] font-mono text-zinc-400 border border-white/[0.08] px-1.5 py-0.5 rounded">
                        Cached
                      </span>
                    )}
                  </div>
                  {diagnosis && (
                    <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-zinc-400">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${diagnosisDot}`} />
                      <span className="truncate">{diagnosisLabel}</span>
                    </div>
                  )}
                </div>
              </div>

              {diagnosis && (
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  {diagnosis.mode === 'optimal' && diagnosis.no_change_reason
                    ? diagnosis.no_change_reason
                    : diagnosis.summary}
                </p>
              )}

              {(safePendingProposals.length > 0 || canUndo) && (
                <div className="flex items-center gap-2 pt-0.5">
                  {safePendingProposals.length > 0 && (
                    <button
                      type="button"
                      onClick={handleApplyAllSafe}
                      className="h-7 px-2.5 rounded-md bg-emerald-600/90 hover:bg-emerald-500 text-white text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Check className="w-3 h-3 stroke-[2.5]" />
                      <span>Apply safe ({safePendingProposals.length})</span>
                    </button>
                  )}
                  {canUndo && (
                    <button
                      type="button"
                      onClick={() => {
                        undo();
                        toast('Reverted last change.');
                      }}
                      className="h-7 px-2.5 rounded-md border border-white/[0.08] text-zinc-300 hover:text-white hover:bg-white/[0.04] text-[11px] cursor-pointer transition-colors"
                    >
                      Undo
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Quiet Findings Disclosure */}
            {outlierFlags.length > 0 && (
              <div className="rounded-xl bg-[#141821] border border-white/[0.07] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowFindings((v) => !v)}
                  className="w-full px-3 py-2 flex items-center justify-between text-[11px] text-zinc-300 hover:bg-white/[0.02] cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 font-medium">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    <span>Structural findings ({outlierFlags.length})</span>
                  </span>
                  {showFindings ? (
                    <ChevronUp className="w-3.5 h-3.5 text-zinc-500" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
                  )}
                </button>
                {showFindings && (
                  <div className="px-3 pb-2.5 pt-1.5 border-t border-white/[0.06] space-y-1.5">
                    {outlierFlags.map((fl, idx) => (
                      <div key={`${fl.code}-${idx}`} className="flex items-start gap-2 text-[11px] text-zinc-400 leading-snug">
                        <span
                          className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                            fl.severity === 'critical'
                              ? 'bg-rose-400'
                              : fl.severity === 'warning'
                                ? 'bg-amber-400'
                                : 'bg-zinc-500'
                          }`}
                        />
                        <span>{fl.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tabs */}
            <div className="flex items-center gap-4 border-b border-white/[0.07] text-[11.5px]">
              {[
                { key: 'plan', label: totalPendingCount > 0 ? `Plan (${totalPendingCount})` : 'Plan' },
                { key: 'summary', label: 'Summary' },
                { key: 'keywords', label: 'Keywords' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`pb-2 transition-colors cursor-pointer border-b-2 -mb-px ${
                    activeTab === t.key
                      ? 'text-zinc-100 border-[#C88A58] font-medium'
                      : 'text-zinc-500 border-transparent hover:text-zinc-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB: PLAN */}
            {activeTab === 'plan' && (
              <div className="space-y-2.5">
                {visibleProposals.length === 0 && legacySections.length === 0 ? (
                  <div className="rounded-xl bg-[#141821] border border-white/[0.07] p-5 text-center space-y-1.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto" />
                    <p className="text-xs font-medium text-zinc-200">Everything looks clean</p>
                    <p className="text-[11px] text-zinc-500">
                      No unnecessary rewrites or formatting edits suggested.
                    </p>
                    {(dismissedProposalKeys?.length > 0 || dismissedSuggestionKeys?.length > 0) && (
                      <button
                        type="button"
                        onClick={() => {
                          clearDismissedProposals();
                          clearDismissedSuggestions();
                        }}
                        className="text-[11px] text-[#D49A6A] hover:underline cursor-pointer pt-1"
                      >
                        Restore dismissed items
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {visibleProposals.map((prop) => {
                      const pid = String(prop.id);
                      const isApplied = appliedProposalKeys?.includes(pid);
                      const label = ACTION_LABELS[prop.action_type] || 'Edit';
                      const draftMap = clarifyDrafts[pid] || {};
                      const isRefining = refiningProposalId === pid;
                      const hasQuestions = Array.isArray(prop.missing_information) && prop.missing_information.length > 0;
                      const hasRetained = Array.isArray(prop.retained_facts) && prop.retained_facts.length > 0;
                      const hasDropped = Array.isArray(prop.dropped_facts) && prop.dropped_facts.length > 0;

                      return (
                        <div
                          key={pid}
                          className={`rounded-xl bg-[#141821] border p-3 space-y-2 ${
                            isApplied
                              ? 'border-emerald-500/25'
                              : hasDropped || prop.risk_level === 'high'
                                ? 'border-amber-500/30'
                                : 'border-white/[0.07]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[9.5px] font-mono uppercase tracking-wider text-zinc-300 bg-white/[0.05] border border-white/[0.07] px-1.5 py-0.5 rounded shrink-0">
                                {label}
                              </span>
                              {prop.auto_apply_safe && !isApplied && (
                                <span className="text-[9.5px] font-mono text-emerald-400">Safe</span>
                              )}
                              {prop.risk_level === 'high' && !isApplied && (
                                <span className="text-[9.5px] font-mono text-amber-300">Verify</span>
                              )}
                            </div>
                            {!isApplied && (
                              <button
                                type="button"
                                onClick={() => dismissProposal(pid)}
                                className="p-0.5 text-zinc-600 hover:text-zinc-300 rounded cursor-pointer"
                                title="Keep original"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="text-[11.5px] font-medium text-zinc-100 leading-snug">
                            {prop.title || prop.section_title || label}
                          </div>

                          {prop.before_preview?.length > 0 && (
                            <div className="pl-2.5 border-l border-zinc-700 space-y-0.5 text-[10.5px] text-zinc-500">
                              {prop.before_preview.slice(0, 5).map((b, i) => (
                                <div key={i} className="leading-snug">{b}</div>
                              ))}
                            </div>
                          )}

                          {prop.after_preview?.length > 0 && (
                            <div className="pl-2.5 border-l-2 border-emerald-500/50 space-y-0.5 text-[11px] text-zinc-200">
                              {prop.after_preview.map((a, i) => (
                                <div key={i} className="leading-snug">{a}</div>
                              ))}
                            </div>
                          )}

                          {(hasRetained || hasDropped) && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {prop.retained_facts.slice(0, 8).map((f) => (
                                <span
                                  key={`r-${f}`}
                                  className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/[0.03] text-zinc-400 border border-white/[0.06]"
                                >
                                  {f}
                                </span>
                              ))}
                              {prop.dropped_facts.slice(0, 5).map((f) => (
                                <span
                                  key={`d-${f}`}
                                  className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25"
                                >
                                  Missing: {f}
                                </span>
                              ))}
                            </div>
                          )}

                          {prop.rationale && (
                            <p className="text-[10.5px] text-zinc-500 leading-snug">{prop.rationale}</p>
                          )}

                          {!isApplied && hasQuestions && (
                            <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
                              <div className="flex items-center gap-1 text-[9.5px] font-mono uppercase tracking-wider text-zinc-400">
                                <HelpCircle className="w-3 h-3 text-[#D49A6A]" />
                                <span>Clarify (optional)</span>
                              </div>
                              {prop.missing_information.slice(0, 2).map((q, qi) => (
                                <input
                                  key={qi}
                                  type="text"
                                  value={draftMap[q] || ''}
                                  onChange={(e) =>
                                    setClarifyDrafts((prev) => ({
                                      ...prev,
                                      [pid]: { ...(prev[pid] || {}), [q]: e.target.value },
                                    }))
                                  }
                                  placeholder={q}
                                  className="w-full bg-[#090B11] border border-white/[0.08] focus:border-[#C88A58]/60 rounded-md px-2 py-1 text-[10.5px] text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                                />
                              ))}
                              <button
                                type="button"
                                disabled={isRefining}
                                onClick={() => handleRefineProposal(prop)}
                                className="h-6 px-2 rounded-md border border-[#C88A58]/35 text-[#D49A6A] hover:bg-[#C88A58]/10 text-[10px] font-medium flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                {isRefining && <Loader2 className="w-3 h-3 animate-spin" />}
                                <span>Refine</span>
                              </button>
                            </div>
                          )}

                          <div className="pt-1.5 border-t border-white/[0.05] flex items-center justify-between">
                            {isApplied ? (
                              <span className="text-[10.5px] text-emerald-400 font-medium flex items-center gap-1">
                                <Check className="w-3 h-3" /> Applied
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  if (prop.section_id) {
                                    setActiveSectionId(prop.section_id);
                                    setHighlightedSectionId(prop.section_id);
                                  }
                                }}
                                className="text-[10.5px] text-zinc-500 hover:text-zinc-200 cursor-pointer"
                              >
                                {prop.section_id ? 'Open section' : ''}
                              </button>
                            )}
                            {!isApplied && prop.action_type !== 'clarification_request' && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => dismissProposal(pid)}
                                  className="h-6 px-2 rounded-md text-[10.5px] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] cursor-pointer"
                                >
                                  Keep
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleApplyProposal(prop)}
                                  className="h-6 px-2.5 rounded-md bg-emerald-600/90 hover:bg-emerald-500 text-white text-[10.5px] font-medium cursor-pointer"
                                >
                                  {prop.action_type === 'section_remove_flagged' ? 'Hide' : 'Apply'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* Legacy bullet suggestions (deduplicated) */}
                    {legacySections.map((sec) =>
                      sec.suggestions.map((sug) => {
                        const sid = String(sug.id);
                        const isApplied = appliedSuggestionKeys?.includes(sid);
                        return (
                          <div key={sid} className="rounded-xl bg-[#141821] border border-white/[0.07] p-3 space-y-2">
                            <span className="text-[9.5px] font-mono uppercase tracking-wider text-zinc-400">
                              {sec.section_title}
                            </span>
                            <div className="pl-2.5 border-l border-zinc-700 text-[10.5px] text-zinc-500">
                              {String(sug.original_text || '').replace(/<[^>]+>/g, '').trim()}
                            </div>
                            <div
                              className="pl-2.5 border-l-2 border-emerald-500/50 text-[11px] text-zinc-200"
                              dangerouslySetInnerHTML={{ __html: sug.enhanced_html }}
                            />
                            <div className="flex justify-end gap-1.5 pt-1 border-t border-white/[0.05]">
                              {isApplied ? (
                                <span className="text-[10.5px] text-emerald-400 flex items-center gap-1">
                                  <Check className="w-3 h-3" /> Applied
                                </span>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => dismissSuggestion(sid)}
                                    className="h-6 px-2 text-[10.5px] text-zinc-400 hover:text-zinc-100 cursor-pointer"
                                  >
                                    Keep
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleApplyLegacySuggestion(sug, sec.section_id)}
                                    className="h-6 px-2.5 rounded-md bg-emerald-600/90 hover:bg-emerald-500 text-white text-[10.5px] font-medium cursor-pointer"
                                  >
                                    Apply
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </>
                )}
              </div>
            )}

            {/* TAB: SUMMARY */}
            {activeTab === 'summary' && (
              <div className="space-y-3">
                {atsCheck?.category_scores && (
                  <div className="rounded-xl bg-[#141821] border border-white/[0.07] p-3 space-y-2.5">
                    {Object.entries(atsCheck.category_scores).map(([cat, val]) => (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-zinc-300 capitalize">{cat.replace(/_/g, ' ')}</span>
                          <span className="font-mono text-zinc-400 tabular-nums">{val}%</span>
                        </div>
                        <div className="w-full h-1 bg-white/[0.07] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#C88A58] rounded-full transition-all duration-300"
                            style={{ width: `${val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {(atsCheck?.improvements || atsCheck?.critical_issues) && (
                  <div className="rounded-xl bg-[#141821] border border-white/[0.07] p-3 space-y-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                      Notes
                    </span>
                    {(atsCheck.improvements || atsCheck.critical_issues).map((item, idx) => (
                      <p key={idx} className="text-[11px] text-zinc-300 leading-relaxed">
                        • {item}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: KEYWORDS */}
            {activeTab === 'keywords' && (
              <div className="space-y-3">
                <div className="rounded-xl bg-[#141821] border border-white/[0.07] p-3 space-y-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                    Missing / Recommended
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(atsCheck?.missing_keywords || atsCheck?.recommended_keywords || []).map((kw) => {
                      const isAdded = addedKeywords.has(kw);
                      return (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => !isAdded && handleAddKeyword(kw)}
                          disabled={isAdded}
                          className={`px-2 py-1 rounded-md text-[10.5px] border flex items-center gap-1 transition-colors cursor-pointer ${
                            isAdded
                              ? 'border-emerald-500/25 text-emerald-400 bg-emerald-500/[0.06] cursor-default'
                              : 'border-white/[0.08] text-zinc-200 bg-white/[0.03] hover:border-[#C88A58]/50'
                          }`}
                        >
                          {isAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3 text-zinc-500" />}
                          <span>{kw}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="rounded-xl bg-[#141821] border border-white/[0.07] p-3 space-y-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                    Matched
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(atsCheck?.matched_keywords || []).map((kw) => (
                      <span
                        key={kw}
                        className="px-2 py-1 rounded-md text-[10.5px] border border-emerald-500/20 text-emerald-300 bg-emerald-500/[0.05]"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-xl bg-[#141821] border border-white/[0.07] p-5 text-center space-y-2 mt-2">
            <p className="text-xs font-medium text-zinc-200">Ready to review your current resume</p>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Run a General Audit for structure, chronology, and clarity, or paste a job description to check alignment.
            </p>
            <p className="text-[10px] font-mono text-zinc-500 pt-1">
              Tip: Press Ctrl+L inside any bullet or editor for quick edits.
            </p>
          </div>
        )}
      </div>

      {planStatus && (
        <div className="px-3.5 py-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] font-mono text-zinc-500 shrink-0">
          <span>
            {wiserMode === 'jobhelp'
              ? `Job Match: ${planStatus?.remaining?.wiser_job_help ?? 0} left`
              : `Audit: ${planStatus?.remaining?.wiser_ats ?? 0} left`}
          </span>
          <button
            type="button"
            onClick={() => setIsPricingModalOpen(true)}
            className="text-zinc-400 hover:text-[#D49A6A] cursor-pointer"
          >
            Plan
          </button>
        </div>
      )}

      {isPricingModalOpen && (
        <PricingModal isOpen={isPricingModalOpen} onClose={() => setIsPricingModalOpen(false)} />
      )}
    </div>
  );
}
