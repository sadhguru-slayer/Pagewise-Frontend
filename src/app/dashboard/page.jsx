'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { resumesApi, exportsApi, templatesApi, paymentsApi } from '@/lib/api';
import { BrandLogo, BUTTON_STYLES } from '@/lib/brand';
import { RESUME_TEMPLATES as builtInTemplates } from '@/lib/resume/templates';
import TemplateThumbnail from '@/components/resume-builder/TemplateThumbnail';
import { defaultHeader, defaultSections, defaultSettings } from '@/lib/resume/defaults';
import { generateResumeDocumentHtml } from '@/lib/resume/renderDocument';
import ImportPdfModal from '@/components/resume-builder/ImportPdfModal';
import JDAnalyzerModal from '@/components/resume-builder/JDAnalyzerModal';
import FeedbackModal from '@/components/feedback/FeedbackModal';
import Modal from '@/components/ui/Modal';
import PricingModal from '@/components/pricing/PricingModal';
import MobileNotice from '@/components/layout/MobileNotice';
import WorkspaceShell from '@/components/workspace/WorkspaceShell';
import OverviewView from '@/components/workspace/views/OverviewView';
import ResumesView from '@/components/workspace/views/ResumesView';
import TargetsView from '@/components/workspace/views/TargetsView';
import TemplatesView from '@/components/workspace/views/TemplatesView';
import ExportsView from '@/components/workspace/views/ExportsView';
import MetricsView from '@/components/workspace/views/MetricsView';
import { useModal } from '@/lib/modal-context';
import { Loader2, Check, Lock, FilePlus } from 'lucide-react';
import toast from 'react-hot-toast';

const VALID_TABS = ['overview', 'resumes', 'targets', 'templates', 'exports', 'metrics'];

function normalizeTab(raw) {
  if (!raw) return 'overview';
  if (raw === 'home') return 'overview';
  if (raw === 'usage') return 'metrics';
  if (VALID_TABS.includes(raw)) return raw;
  return 'overview';
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, logout, isAuthenticated } = useAuth();
  const modal = useModal();

  const rawTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(() => normalizeTab(rawTab));

  // Redirect orphaned billing tab to canonical Settings -> Billing route
  useEffect(() => {
    if (rawTab === 'billing') {
      router.replace('/settings?tab=billing');
      return;
    }
    setActiveTab(normalizeTab(rawTab));
  }, [rawTab, router]);

  const handleNavigateTab = useCallback(
    (tabId) => {
      const next = normalizeTab(tabId);
      setActiveTab(next);
      const url = next === 'overview' ? '/dashboard' : `/dashboard?tab=${next}`;
      router.push(url, { scroll: false });
    },
    [router]
  );

  // Data state
  const [resumes, setResumes] = useState([]);
  const [exportsList, setExportsList] = useState([]);
  const [userTemplates, setUserTemplates] = useState([]);
  const [usageStats, setUsageStats] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [loadingStats, setLoadingStats] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [systemTemplates, setSystemTemplates] = useState(builtInTemplates);
  const [planStatus, setPlanStatus] = useState(null);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isWiserModalOpen, setIsWiserModalOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [pricingModalOpen, setPricingModalOpen] = useState(false);
  const [selectedResumeForWiser, setSelectedResumeForWiser] = useState(null);
  const [wiserTargetResumeId, setWiserTargetResumeId] = useState(null);
  const [newResumeName, setNewResumeName] = useState('Senior Engineer Resume');
  const [selectedTemplateKey, setSelectedTemplateKey] = useState(builtInTemplates[0].id);
  const [creatingResume, setCreatingResume] = useState(false);
  const [exportingId, setExportingId] = useState(null);

  // Auth guard
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  const fetchPlanStatus = useCallback(async () => {
    try {
      const data = await paymentsApi.getStatus();
      setPlanStatus(data);
    } catch (e) {
      console.warn('Could not load plan status:', e);
    }
  }, []);

  const loadDashboardData = useCallback(async () => {
    try {
      setLoadingData(true);
      const [resumesData, exportsData, templatesData, statsData, sysTemplatesData] =
        await Promise.all([
          resumesApi.list().catch(() => []),
          exportsApi.list().catch(() => []),
          templatesApi.list().catch(() => []),
          resumesApi.getUsageStats({ period: selectedPeriod }).catch(() => null),
          templatesApi.getSystemTemplates().catch(() => []),
        ]);

      setResumes(Array.isArray(resumesData) ? resumesData : []);
      setExportsList(Array.isArray(exportsData) ? exportsData : []);
      setUserTemplates(Array.isArray(templatesData) ? templatesData : []);
      setUsageStats(statsData);

      if (Array.isArray(sysTemplatesData) && sysTemplatesData.length > 0) {
        const mapped = sysTemplatesData.map((t) => ({
          id: t.template_key || String(t.id),
          dbId: t.id,
          name: t.name,
          category: t.category || 'General',
          tag:
            t.badge ||
            (t.min_plan_tier === 'pro_monthly'
              ? 'PageWise Pro'
              : t.min_plan_tier === 'day_pass'
              ? 'Day Pass'
              : 'Free'),
          min_plan_tier: t.min_plan_tier || 'free',
          is_locked: Boolean(t.is_locked),
          description: t.description || '',
          settings: t.settings_json || {},
          header: t.header_style_json || {},
          sectionDefaults: t.section_defaults_json || {},
        }));
        setSystemTemplates(mapped);
      }
    } catch (err) {
      console.error('[Dashboard fetch error]:', err);
      toast.error('Could not load dashboard data');
    } finally {
      setLoadingData(false);
    }
  }, [selectedPeriod]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchPlanStatus();
      loadDashboardData();
    }
  }, [isAuthenticated, fetchPlanStatus, loadDashboardData]);

  const handleSelectPeriod = async (periodKey) => {
    setSelectedPeriod(periodKey);
    try {
      setLoadingStats(true);
      const updatedStats = await resumesApi.getUsageStats({ period: periodKey });
      if (updatedStats) setUsageStats(updatedStats);
    } catch (err) {
      console.error('[Error fetching usage stats by period]:', err);
    } finally {
      setLoadingStats(false);
    }
  };

  const handleCreateResume = async (e) => {
    e.preventDefault();
    if (!newResumeName.trim()) {
      toast.error('Please enter a resume title');
      return;
    }

    try {
      setCreatingResume(true);
      const selectedTpl =
        systemTemplates.find((t) => t.id === selectedTemplateKey) || systemTemplates[0];

      if (selectedTpl?.is_locked) {
        toast.error(
          `'${selectedTpl.name}' requires ${
            selectedTpl.min_plan_tier === 'pro_monthly' ? 'PageWise Pro' : 'Wiser Day Pass'
          }.`
        );
        setPricingModalOpen(true);
        return;
      }

      const headerData = typeof defaultHeader === 'function' ? defaultHeader() : defaultHeader;
      const settingsData =
        typeof defaultSettings === 'function' ? defaultSettings() : defaultSettings;
      const sectionsData =
        typeof defaultSections === 'function' ? defaultSections() : defaultSections;

      const newResume = await resumesApi.create({
        name: newResumeName.trim(),
        template_key: selectedTemplateKey,
        header_json: { ...headerData, ...(selectedTpl?.header || {}) },
        settings_json: { ...settingsData, ...(selectedTpl?.settings || {}) },
        sections_json: (Array.isArray(sectionsData) ? sectionsData : []).map((s) => ({
          ...s,
          ...(selectedTpl?.sectionDefaults || {}),
        })),
      });

      toast.success('Resume created');
      setIsCreateModalOpen(false);
      router.push(`/builder?id=${newResume.id}`);
    } catch (err) {
      toast.error('Failed to create resume: ' + err.message);
    } finally {
      setCreatingResume(false);
    }
  };

  const handleDeleteResume = async (resume) => {
    if (!resume) return;
    const ok = await modal.confirm({
      title: 'Delete resume?',
      message: `Permanently delete "${resume.name}"? All sections, tailoring, and styling will be lost.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'danger',
    });
    if (!ok) return;

    try {
      await resumesApi.delete(resume.id);
      toast.success('Resume deleted');
      loadDashboardData();
    } catch (err) {
      toast.error('Failed to delete resume: ' + err.message);
    }
  };

  const handleSetPrimary = async (resumeId) => {
    try {
      const updated = await resumesApi.setPrimary(resumeId);
      toast.success(`"${updated.name}" set as master resume.`);
      await Promise.all([loadDashboardData(), fetchPlanStatus()]);
    } catch (err) {
      toast.error(err.message || 'Failed to set master resume');
    }
  };

  const handleDeleteTemplate = async (template) => {
    if (!template) return;
    const ok = await modal.confirm({
      title: 'Delete custom preset?',
      message: `Permanently remove "${template.name}" from your saved presets?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'danger',
    });
    if (!ok) return;

    try {
      await templatesApi.delete(template.id);
      toast.success('Preset deleted');
      loadDashboardData();
    } catch (err) {
      toast.error('Failed to delete template: ' + err.message);
    }
  };

  const handleDeleteExport = async (exp) => {
    if (!exp) return;
    const ok = await modal.confirm({
      title: 'Delete export record?',
      message: `Remove "${exp.file_name}" from your export archive?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'danger',
    });
    if (!ok) return;

    try {
      await exportsApi.delete(exp.id);
      toast.success('Export deleted');
      loadDashboardData();
    } catch (err) {
      toast.error('Failed to delete export: ' + err.message);
    }
  };

  const handleQuickExportPdf = async (resumeId) => {
    try {
      setExportingId(resumeId);
      const detail = await resumesApi.get(resumeId);
      const fullHtml = generateResumeDocumentHtml({
        header: detail.header_json || {},
        sections: detail.sections_json || [],
        settings: detail.settings_json || {},
      });

      const res = await exportsApi.exportPdf({
        resumeId: detail.id,
        name: detail.name || 'Resume',
        html: fullHtml,
      });

      if (res && res.id) {
        toast.success('PDF ready — downloading');
        await exportsApi.downloadFile(
          res.id,
          res.download_name || `${detail.name || 'Resume'}.pdf`
        );
        loadDashboardData();
      }
    } catch (err) {
      toast.error('PDF export failed: ' + err.message);
    } finally {
      setExportingId(null);
    }
  };

  const handleOpenAudit = (resumeId = null) => {
    const quota =
      planStatus?.remaining?.wiser_ai_combined ??
      planStatus?.remaining?.wiser_job_help ??
      null;
    if (planStatus && quota !== null && quota <= 0) {
      setPricingModalOpen(true);
      toast('Wiser AI quota reached. Change plan to continue.');
      return;
    }
    setWiserTargetResumeId(resumeId);
    setIsWiserModalOpen(true);
  };

  if (authLoading || (!isAuthenticated && !authLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090A0F] text-zinc-100">
        <div className="flex flex-col items-center gap-3">
          <BrandLogo size={32} />
          <Loader2 className="w-4 h-4 animate-spin text-zinc-500 mt-1" />
          <p className="text-[11px] text-zinc-500 font-mono">Loading PageWise Studio…</p>
        </div>
      </div>
    );
  }

  const resumeCount = usageStats?.resume_count ?? resumes.length;
  const totalResumes = Math.max(usageStats?.total_resumes_generated ?? 0, resumeCount);
  const targetedCount =
    usageStats?.targeted_resume_count ??
    resumes.filter((r) => r.target_job_title || r.target_company).length;
  const exportCount = usageStats?.export_count ?? exportsList.length;
  const totalExports = Math.max(usageStats?.total_exports_generated ?? 0, exportCount);
  const totalCustomTemplates = Math.max(
    usageStats?.total_templates_created ?? 0,
    userTemplates.length
  );
  const wiserJobHelps = Math.max(usageStats?.wiser_job_helps_count ?? 0, targetedCount);
  const wiserAtsChecks = usageStats?.wiser_ats_checks_count ?? 0;
  const wiserTotal =
    usageStats?.wiser_total_invocations ?? wiserJobHelps + wiserAtsChecks;
  const lifetimeWiserTotal = Math.max(
    usageStats?.lifetime_wiser_invocations ?? 0,
    wiserTotal
  );

  const stats = {
    resumeCount,
    totalResumes,
    targetedCount,
    exportCount,
    totalExports,
    totalCustomTemplates,
    wiserJobHelps,
    wiserAtsChecks,
    wiserTotal,
    lifetimeWiserTotal,
  };

  return (
    <WorkspaceShell
      activeSection={activeTab}
      onNavigate={handleNavigateTab}
      user={user}
      onLogout={logout}
      onOpenFeedback={() => setIsFeedbackModalOpen(true)}
      onOpenPricing={() => setPricingModalOpen(true)}
      planStatus={planStatus}
      counts={{
        resumes: resumes.length,
        targets: targetedCount,
      }}
    >
      <MobileNotice className="mb-6" />

      {activeTab === 'overview' && (
        <OverviewView
          user={user}
          resumes={resumes}
          loadingData={loadingData}
          stats={stats}
          planStatus={planStatus}
          exportingId={exportingId}
          onNavigate={handleNavigateTab}
          onOpenCreate={() => {
            setNewResumeName('Senior Engineer Resume');
            setIsCreateModalOpen(true);
          }}
          onOpenImport={() => {
            setSelectedResumeForWiser(null);
            setIsImportModalOpen(true);
          }}
          onOpenAudit={handleOpenAudit}
          onQuickExport={handleQuickExportPdf}
          onDeleteResume={handleDeleteResume}
        />
      )}

      {activeTab === 'resumes' && (
        <ResumesView
          resumes={resumes}
          loadingData={loadingData}
          exportingId={exportingId}
          onOpenCreate={() => {
            setNewResumeName('Senior Engineer Resume');
            setIsCreateModalOpen(true);
          }}
          onOpenImport={() => {
            setSelectedResumeForWiser(null);
            setIsImportModalOpen(true);
          }}
          onOpenAudit={handleOpenAudit}
          onQuickExport={handleQuickExportPdf}
          onDeleteResume={handleDeleteResume}
          onSetPrimary={handleSetPrimary}
        />
      )}

      {activeTab === 'targets' && (
        <TargetsView
          resumes={resumes}
          loadingData={loadingData}
          exportingId={exportingId}
          onOpenAudit={handleOpenAudit}
          onQuickExport={handleQuickExportPdf}
        />
      )}

      {activeTab === 'templates' && (
        <TemplatesView
          systemTemplates={systemTemplates}
          userTemplates={userTemplates}
          onUseTemplate={(tpl) => {
            setSelectedTemplateKey(tpl.id);
            setNewResumeName(`${tpl.name} Resume`);
            setIsCreateModalOpen(true);
          }}
          onUsePreset={(tpl) => {
            setNewResumeName(`${tpl.name} Resume`);
            setIsCreateModalOpen(true);
          }}
          onDeleteTemplate={handleDeleteTemplate}
          onOpenPricing={() => setPricingModalOpen(true)}
        />
      )}

      {activeTab === 'exports' && (
        <ExportsView
          exportsList={exportsList}
          loadingData={loadingData}
          onDeleteExport={handleDeleteExport}
        />
      )}

      {activeTab === 'metrics' && (
        <MetricsView
          resumes={resumes}
          userTemplates={userTemplates}
          usageStats={usageStats}
          selectedPeriod={selectedPeriod}
          loadingStats={loadingStats}
          planStatus={planStatus}
          stats={stats}
          onSelectPeriod={handleSelectPeriod}
          onOpenPricing={() => setPricingModalOpen(true)}
        />
      )}

      {/* Create Resume Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => !creatingResume && setIsCreateModalOpen(false)}
        title="New resume"
        icon={FilePlus}
        size="xl"
        hideCloseButton={creatingResume}
        closeOnBackdrop={!creatingResume}
        closeOnEscape={!creatingResume}
      >
        <form onSubmit={handleCreateResume} className="space-y-6">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-zinc-500 mb-2">
              Title
            </label>
            <input
              type="text"
              value={newResumeName}
              onChange={(e) => setNewResumeName(e.target.value)}
              placeholder="e.g. Senior Backend Engineer — Stripe"
              required
              autoFocus
              className="w-full px-3 py-2.5 bg-[#090A0F] border border-white/[0.10] rounded-lg text-[13px] text-white placeholder-zinc-500 focus:outline-none focus:border-[#C88A58]/70 transition-colors"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                Template ({systemTemplates.length})
              </label>
              <span className="text-[11px] text-zinc-500 font-mono">A4 calibrated</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
              {systemTemplates.map((tpl) => {
                const isLocked = tpl.is_locked;
                const isSelected = selectedTemplateKey === tpl.id;
                const isPro = tpl.min_plan_tier === 'pro_monthly';
                const tierLabel = isPro
                  ? 'Pro'
                  : tpl.min_plan_tier === 'day_pass'
                  ? 'Day Pass'
                  : 'Free';

                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      if (isLocked) {
                        toast.error(
                          `'${tpl.name}' requires ${
                            isPro ? 'PageWise Pro' : 'Wiser Day Pass'
                          }.`
                        );
                        setPricingModalOpen(true);
                        return;
                      }
                      setSelectedTemplateKey(tpl.id);
                    }}
                    className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-[#C88A58]/70 bg-[#C88A58]/[0.05]'
                        : isLocked
                        ? 'border-white/[0.05] opacity-65 hover:border-white/[0.12]'
                        : 'border-white/[0.08] hover:border-white/[0.18] bg-[#090A0F]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-white truncate">
                          {tpl.name}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-500">
                          {tpl.settings?.bodyFont?.split(',')[0]} · {tierLabel}
                        </p>
                      </div>
                      {isSelected ? (
                        <Check className="w-4 h-4 text-[#C88A58] shrink-0" strokeWidth={2.2} />
                      ) : isLocked ? (
                        <Lock className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                      ) : null}
                    </div>
                    <TemplateThumbnail template={tpl} heightClass="h-32" scale={0.22} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.07]">
            <button
              type="button"
              disabled={creatingResume}
              onClick={() => setIsCreateModalOpen(false)}
              className={`${BUTTON_STYLES.ghost} px-3.5 py-2 text-[12px]`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingResume}
              className={`${BUTTON_STYLES.primary} px-4 py-2 text-[12px] inline-flex items-center gap-1.5`}
            >
              {creatingResume ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Creating…</span>
                </>
              ) : (
                <span>Create and open</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {isImportModalOpen && (
        <ImportPdfModal
          isOpen={isImportModalOpen}
          onClose={() => {
            setIsImportModalOpen(false);
            setSelectedResumeForWiser(null);
            loadDashboardData();
          }}
          mode={selectedResumeForWiser ? 'existing' : 'new'}
          resumesList={resumes}
          currentResumeId={selectedResumeForWiser}
          onPlanUpgradeRequest={() => {
            setIsImportModalOpen(false);
            setPricingModalOpen(true);
          }}
        />
      )}

      {isWiserModalOpen && (
        <JDAnalyzerModal
          isOpen={isWiserModalOpen}
          onClose={() => {
            setIsWiserModalOpen(false);
            setWiserTargetResumeId(null);
            loadDashboardData();
          }}
          targetResume={
            wiserTargetResumeId ? resumes.find((r) => r.id === wiserTargetResumeId) : null
          }
          allResumes={resumes}
          onRequestImport={() => {
            setIsWiserModalOpen(false);
            setIsImportModalOpen(true);
          }}
        />
      )}

      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        initialCategory="pilot_feedback"
        contextMetadata={{ source: 'dashboard' }}
      />

      <PricingModal
        isOpen={pricingModalOpen}
        onClose={() => setPricingModalOpen(false)}
        currentPlan={planStatus?.plan_type || 'free'}
        planStatus={planStatus}
        onNavigateUsage={() => handleNavigateTab('metrics')}
        onPlanUpdated={(newPlan) => {
          setPlanStatus(newPlan);
          fetchPlanStatus();
          loadDashboardData();
        }}
      />
    </WorkspaceShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090A0F] flex items-center justify-center text-zinc-500">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
