'use client';

import MobileBlocker from '@/components/MobileBlocker';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  FileText,
  Save,
  Loader2,
  Eye,
  EyeOff,
  Edit3,
  Check,
  LayoutTemplate,
  Sliders,
  Type,
  Maximize2,
  Minimize2,
  X,
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  GripVertical,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRight,
  PanelRightClose,
  PanelRightOpen,
  Layers,
  Heading,
  Settings,
  Upload,
  Target,
  CreditCard,
  Receipt,
  Bookmark,
  BookmarkPlus,
  MoreVertical,
  Download,
  Star,
  Undo2,
  Redo2,
  Lock,
  MessageSquare,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/lib/auth-context';
import { resumesApi, templatesApi, paymentsApi } from '@/lib/api';
import { useResumeStore } from '@/lib/resume/store';
import { BrandLogo, BUTTON_STYLES } from '@/lib/brand';
import SectionManager from '@/components/resume-builder/SectionManager';
import SectionTitleStyleEditor from '@/components/resume-builder/SectionTitleStyleEditor';
import StructuredSectionEditor from '@/components/resume-builder/StructuredSectionEditor';
import ResumeHeaderEditor from '@/components/resume-builder/ResumeHeaderEditor';
import PageSettingsEditor from '@/components/resume-builder/PageSettingsEditor';
import SectionDividerEditor from '@/components/resume-builder/SectionDividerEditor';
import LinkManager from '@/components/resume-builder/LinkManager';
import ResumePreview from '@/components/resume-builder/ResumePreview';
import ExportMenu from '@/components/resume-builder/ExportMenu';
import TemplateModal from '@/components/resume-builder/TemplateModal';
import ImportPdfModal from '@/components/resume-builder/ImportPdfModal';
import JDAnalyzerModal from '@/components/resume-builder/JDAnalyzerModal';
import WiserAnalysisPanel from '@/components/resume-builder/WiserAnalysisPanel';
import PricingModal from '@/components/pricing/PricingModal';
import FeedbackModal from '@/components/feedback/FeedbackModal';
import Modal from '@/components/ui/Modal';
import MobileNotice from '@/components/layout/MobileNotice';

function BuilderContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resumeQueryId = searchParams.get('id');

  const { isAuthenticated, loading: authLoading } = useAuth();

  const isDirty = useResumeStore((s) => s.isDirty);
  const isSaving = useResumeStore((s) => s.isSaving);
  const lastSaved = useResumeStore((s) => s.lastSaved);
  const resumeId = useResumeStore((s) => s.resumeId);
  const resumeName = useResumeStore((s) => s.resumeName);
  const sections = useResumeStore((s) => s.sections);
  const header = useResumeStore((s) => s.header);
  const settings = useResumeStore((s) => s.settings);
  const setSaving = useResumeStore((s) => s.setSaving);
  const markSaved = useResumeStore((s) => s.markSaved);
  const setSaveError = useResumeStore((s) => s.setSaveError);
  const setResumeId = useResumeStore((s) => s.setResumeId);
  const setResumeName = useResumeStore((s) => s.setResumeName);
  const loadResume = useResumeStore((s) => s.loadResume);
  const activeSectionId = useResumeStore((s) => s.activeSectionId);
  const setActiveSectionId = useResumeStore((s) => s.setActiveSectionId);
  const undo = useResumeStore((s) => s.undo);
  const redo = useResumeStore((s) => s.redo);
  const canUndo = useResumeStore((s) => s.canUndo);
  const canRedo = useResumeStore((s) => s.canRedo);
  const targetAtsScore = useResumeStore((s) => s.targetAtsScore);

  const saveTimeoutRef = useRef(null);
  const lastSaveStartedRef = useRef(0);
  const [initialLoading, setInitialLoading] = useState(true);
  const [leftTab, setLeftTab] = useState('sections'); // 'sections' | 'header' | 'settings'
  const [mobileView, setMobileView] = useState('editor'); // 'editor' | 'preview'
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isJdModalOpen, setIsJdModalOpen] = useState(false);
  const [isWiserPanelOpen, setIsWiserPanelOpen] = useState(false);
  const [wiserWidth, setWiserWidth] = useState(380);
  const [isStudioMenuOpen, setIsStudioMenuOpen] = useState(false);
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isPrimary, setIsPrimary] = useState(false);
  const [planStatus, setPlanStatus] = useState(null);
  const studioMenuRef = useRef(null);

  const fetchPlan = useCallback(async () => {
    try {
      const p = await paymentsApi.getStatus();
      setPlanStatus(p);
    } catch {}
  }, []);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const handleSetMasterFromBuilder = async () => {
    if (!resumeId) return;
    try {
      await resumesApi.setPrimary(resumeId);
      setIsLocked(false);
      setIsPrimary(true);
      toast.success('Resume promoted to Primary Master! Editing enabled.');
      fetchPlan();
    } catch (err) {
      toast.error(err.message || 'Failed to set as master resume');
    }
  };

  // Close studio quick menu on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (studioMenuRef.current && !studioMenuRef.current.contains(event.target)) {
        setIsStudioMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ─── Save-as-Template modal state ─────────────────────────────────────────
  const [isSaveTemplateModalOpen, setIsSaveTemplateModalOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);

  // ─── Panel Widths & Collapsing States ──────────────────────────────────────
  const [leftWidth, setLeftWidth] = useState(310);
  const [editorWidth, setEditorWidth] = useState(440);
  const [isLeftCollapsed, setIsLeftCollapsed] = useState(true);
  const [isEditorCollapsed, setIsEditorCollapsed] = useState(false);
  const [isPreviewCollapsed, setIsPreviewCollapsed] = useState(false);

  // Dragging indicators
  const [isDraggingLeft, setIsDraggingLeft] = useState(false);
  const [isDraggingEditor, setIsDraggingEditor] = useState(false);
  const [isDraggingWiser, setIsDraggingWiser] = useState(false);

  // ─── Guest Sandbox vs. Authenticated Load ──────────────────────────────────
  const isGuestDemo = !authLoading && !isAuthenticated;

  useEffect(() => {
    if (isGuestDemo) {
      setInitialLoading(false);
    }
  }, [isGuestDemo]);

  // ─── Unsaved Changes Guard (beforeunload) ─────────────────────────────────
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // ─── Load Resume Data ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!isAuthenticated) return;

    async function fetchResume() {
      setInitialLoading(true);
      try {
        if (resumeQueryId) {
          const data = await resumesApi.get(resumeQueryId);
          setIsLocked(Boolean(data.is_locked));
          setIsPrimary(Boolean(data.is_primary));
          loadResume({
            id: data.id,
            name: data.name,
            headerJson: data.header_json,
            settingsJson: data.settings_json,
            sectionsJson: data.sections_json,
            target_job_title: data.target_job_title,
            target_company: data.target_company,
            target_job_description: data.target_job_description,
            target_ats_score: data.target_ats_score,
            jd_analysis_json: data.jd_analysis_json,
            updatedAt: data.updated_at,
          });
        } else {
          const list = await resumesApi.list();
          if (list && list.length > 0) {
            router.replace(`/builder?id=${list[0].id}`);
            return;
          } else {
            const created = await resumesApi.create({
              name: 'My Professional Resume',
            });
            router.replace(`/builder?id=${created.id}`);
            return;
          }
        }
      } catch (err) {
        toast.error('Failed to load resume: ' + err.message);
      } finally {
        setInitialLoading(false);
      }
    }

    fetchResume();
  }, [resumeQueryId, isAuthenticated, loadResume, router]);

  // Open Wiser AI modal if triggered via URL param (e.g. from Dashboard)
  const wiserParam = searchParams.get('wiser');
  useEffect(() => {
    if ((wiserParam === 'true' || wiserParam === 'ats') && !initialLoading) {
      setIsJdModalOpen(true);
    }
  }, [wiserParam, initialLoading]);

  // ─── Auto-Save ─────────────────────────────────────────────────────────────
  const saveResume = useCallback(async () => {
    const store = useResumeStore.getState();
    const { resumeId: rid, resumeName: rname, header: hdr, settings: sett, sections: secs } = store;
    if (!rid || isLocked || !isAuthenticated) return;
    const saveId = Date.now();
    lastSaveStartedRef.current = saveId;
    setSaving(true);
    try {
      const data = await resumesApi.update(rid, {
        name: rname,
        headerJson: hdr,
        settingsJson: sett,
        sectionsJson: secs,
      });
      if (lastSaveStartedRef.current === saveId) {
        markSaved(data.updated_at);
      }
    } catch (err) {
      setSaveError(err.message);
      toast.error('Auto-save error: ' + err.message);
    }
  }, [isLocked, setSaving, markSaved, setSaveError]);

  const handleManualSave = async () => {
    const store = useResumeStore.getState();
    const { resumeId: rid, resumeName: rname, header: hdr, settings: sett, sections: secs } = store;
    if (!rid) return;
    if (isLocked) {
      toast.error('This resume is in Read-Only mode under your workspace limit. Click "Set as Master Resume" above to edit.');
      return;
    }
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    const saveId = Date.now();
    lastSaveStartedRef.current = saveId;
    setSaving(true);
    try {
      const data = await resumesApi.update(rid, {
        name: rname,
        headerJson: hdr,
        settingsJson: sett,
        sectionsJson: secs,
      });
      if (lastSaveStartedRef.current === saveId) {
        markSaved(data.updated_at);
      }
      toast.success('Resume saved successfully!');
    } catch (err) {
      setSaveError(err.message);
      toast.error('Failed to save resume: ' + err.message);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      const isCmdOrCtrl = e.ctrlKey || e.metaKey;
      if (!isCmdOrCtrl) return;

      if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        handleManualSave();
      } else if (e.key === 'z' || e.key === 'Z') {
        if (e.shiftKey) {
          e.preventDefault();
          if (canRedo) {
            redo();
            toast('Redo', { icon: '↷', duration: 1000 });
          } else {
            toast('Nothing left to redo', { icon: 'ℹ️', duration: 1000 });
          }
        } else {
          // If actively typing inside a rich-text Tiptap editor, let Tiptap handle local text undo
          const isTiptap = Boolean(document.activeElement?.closest('.tiptap, .ProseMirror, [data-tiptap-editor]'));
          if (isTiptap) {
            return;
          }

          e.preventDefault();
          if (canUndo) {
            undo();
            toast('Undo', { icon: '↶', duration: 1000 });
          } else {
            toast('Nothing left to undo', { icon: 'ℹ️', duration: 1000 });
          }
        }
      } else if (e.key === 'y' || e.key === 'Y') {
        e.preventDefault();
        if (canRedo) {
          redo();
          toast('Redo', { icon: '↷', duration: 1000 });
        } else {
          toast('Nothing left to redo', { icon: 'ℹ️', duration: 1000 });
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [resumeId, isLocked, resumeName, sections, header, settings, undo, redo, canUndo, canRedo]);

  useEffect(() => {
    if (!isDirty || !resumeId || isLocked) return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(saveResume, 1500);
    return () => clearTimeout(saveTimeoutRef.current);
  }, [isDirty, resumeId, isLocked, saveResume]);



  // ─── Save as Template Handler ──────────────────────────────────────────────
  const handleOpenSaveTemplate = () => {
    setTemplateName(resumeName || '');
    setTemplateDescription('');
    setIsSaveTemplateModalOpen(true);
  };

  const handleSaveTemplate = async () => {
    if (!templateName.trim()) {
      toast.error('Please enter a template name.');
      return;
    }
    setIsSavingTemplate(true);
    try {
      await templatesApi.save({
        name: templateName.trim(),
        description: templateDescription.trim() || null,
        settingsJson: settings,
        headerStyleJson: header,
        sectionDefaultsJson: {},
      });
      toast.success('Template saved!');
      setIsSaveTemplateModalOpen(false);
    } catch (err) {
      toast.error('Failed to save template: ' + err.message);
    } finally {
      setIsSavingTemplate(false);
    }
  };

  // ─── Canva-like Click-to-Edit Handlers ────────────────────────────────────
  const handleSelectSectionFromPreview = (sectionId) => {
    setActiveSectionId(sectionId);
    // Expand editor if it was collapsed
    if (isEditorCollapsed) {
      setIsEditorCollapsed(false);
    }
    // Switch left tab to sections for immediate access
    setLeftTab('sections');
  };

  const handleSelectHeaderFromPreview = () => {
    // Expand left sidebar if it was collapsed
    if (isLeftCollapsed) {
      setIsLeftCollapsed(false);
    }
    setLeftTab('header');
  };

  // ─── Draggable Resizers (LeetCode / VS Code style) ─────────────────────────
  const startDragLeft = (e) => {
    e.preventDefault();
    setIsDraggingLeft(true);
    const startX = e.clientX;
    const startW = leftWidth;

    const onMouseMove = (moveEvt) => {
      const delta = moveEvt.clientX - startX;
      const newW = Math.max(220, Math.min(520, startW + delta));
      setLeftWidth(newW);
    };

    const onMouseUp = () => {
      setIsDraggingLeft(false);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const startDragEditor = (e) => {
    e.preventDefault();
    setIsDraggingEditor(true);
    const startX = e.clientX;
    const startW = editorWidth;

    const onMouseMove = (moveEvt) => {
      const delta = moveEvt.clientX - startX;
      const newW = Math.max(280, Math.min(850, startW + delta));
      setEditorWidth(newW);
    };

    const onMouseUp = () => {
      setIsDraggingEditor(false);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const startDragWiser = (e) => {
    e.preventDefault();
    setIsDraggingWiser(true);
    const startX = e.clientX;
    const startW = wiserWidth;

    const onMouseMove = (moveEvt) => {
      const delta = startX - moveEvt.clientX;
      const newW = Math.max(300, Math.min(540, startW + delta));
      setWiserWidth(newW);
    };

    const onMouseUp = () => {
      setIsDraggingWiser(false);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  if (authLoading || initialLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090A0F] text-zinc-100">
        <div className="flex flex-col items-center gap-3">
          <BrandLogo size={28} />
          <Loader2 className="w-4 h-4 animate-spin text-zinc-500 mt-1" />
          <p className="text-[11px] text-zinc-500 font-mono">Loading PageWise Studio…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen max-h-screen bg-[#090A0F] text-[#EDEDF2] flex flex-col overflow-hidden select-none selection:bg-[#C88A58]/25 selection:text-[#F3D5B5]">
      <MobileNotice className="mx-2 mt-2 z-40" />

      {/* ─── STUDIO HEADER ─────────────────────────────────────────────────── */}
      <header className="h-12 border-b border-white/[0.07] bg-[#08090D] px-3 sm:px-4 flex items-center justify-between shrink-0 z-30">
        {/* Left: Back + Logo + Resume Name + Save Status */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/dashboard"
            className="flex items-center justify-center p-1.5 rounded-md text-zinc-500 hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer shrink-0"
            title="Return to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
          </Link>

          <Link href="/dashboard" title="PageWise Studio" className="hidden sm:inline-flex shrink-0">
            <BrandLogo size={20} />
          </Link>

          <div className="h-4 w-px bg-white/[0.08] shrink-0 hidden sm:block" />

          <input
            type="text"
            value={resumeName}
            onChange={(e) => setResumeName(e.target.value)}
            className="bg-transparent focus:bg-white/[0.03] border border-transparent focus:border-white/[0.10] px-2 py-1 rounded-md text-[13px] font-medium text-zinc-100 tracking-tight focus:outline-none max-w-[140px] sm:max-w-[240px] transition-colors placeholder:text-zinc-600"
            placeholder="Untitled resume"
          />

          {/* Quiet save status dot */}
          <div className="hidden md:flex items-center gap-1.5 ml-0.5 shrink-0">
            {isSaving ? (
              <Loader2 className="w-3 h-3 animate-spin text-zinc-500" />
            ) : isDirty ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-[#C88A58]" />
                <span className="text-[11px] text-zinc-400">Unsaved</span>
              </>
            ) : (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
                <span className="text-[11px] text-zinc-500">Saved</span>
              </>
            )}
          </div>
        </div>

        {/* Center: Minimal Panel Toggles */}
        <div className="hidden lg:flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setIsLeftCollapsed(!isLeftCollapsed)}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              !isLeftCollapsed
                ? 'bg-white/[0.07] text-white'
                : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.03]'
            }`}
            title={isLeftCollapsed ? 'Show menu panel' : 'Hide menu panel'}
          >
            <PanelLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => setIsEditorCollapsed(!isEditorCollapsed)}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              !isEditorCollapsed
                ? 'bg-white/[0.07] text-white'
                : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.03]'
            }`}
            title={isEditorCollapsed ? 'Show editor' : 'Hide editor'}
          >
            <Edit3 className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => setIsPreviewCollapsed(!isPreviewCollapsed)}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              !isPreviewCollapsed
                ? 'bg-white/[0.07] text-white'
                : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.03]'
            }`}
            title={isPreviewCollapsed ? 'Show preview' : 'Hide preview'}
          >
            <Eye className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Wiser AI Toggle */}
          <button
            type="button"
            onClick={() => {
              if (useResumeStore.getState().isDirty) saveResume();
              const nextOpen = !isWiserPanelOpen;
              if (nextOpen && !isLeftCollapsed && typeof window !== 'undefined' && window.innerWidth < 1440) {
                setIsLeftCollapsed(true);
              }
              setIsWiserPanelOpen(nextOpen);
            }}
            className={`rounded-lg px-2.5 py-1.5 text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer border ${
              isWiserPanelOpen
                ? 'bg-[#C88A58]/15 border-[#C88A58]/50 text-white'
                : 'bg-transparent border-white/[0.08] hover:border-white/[0.18] text-zinc-300 hover:text-white'
            }`}
            title="Toggle Wiser AI panel"
          >
            <Target className={`w-3.5 h-3.5 ${isWiserPanelOpen ? 'text-[#D49A6A]' : 'text-zinc-400'}`} strokeWidth={1.6} />
            {targetAtsScore !== null && targetAtsScore !== undefined ? (
              <span className="font-mono tabular-nums text-[11px]">
                {targetAtsScore}%
              </span>
            ) : (
              <span className="hidden sm:inline">Wiser</span>
            )}
          </button>

          {/* In-House Feedback Button (matches Dashboard & Settings) */}
          <button
            type="button"
            onClick={() => setIsFeedbackModalOpen(true)}
            className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] text-zinc-400 hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer"
            title="Share feedback with the PageWise team"
          >
            <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>Feedback</span>
          </button>

          {/* Undo / Redo */}
          <div className="hidden sm:flex items-center">
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                canUndo
                  ? 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                  : 'text-zinc-700 cursor-not-allowed'
              }`}
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                canRedo
                  ? 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                  : 'text-zinc-700 cursor-not-allowed'
              }`}
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
          </div>

          {/* Templates */}
          <button
            type="button"
            onClick={() => setIsTemplateModalOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] text-zinc-400 hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer"
          >
            <LayoutTemplate className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>Templates</span>
          </button>

          {/* Mobile view switch */}
          <div className="flex lg:hidden items-center bg-white/[0.03] p-0.5 rounded-lg border border-white/[0.07]">
            <button
              type="button"
              onClick={() => setMobileView('editor')}
              className={`p-1.5 rounded-md text-xs ${
                mobileView === 'editor' ? 'bg-white/[0.10] text-white' : 'text-zinc-500'
              }`}
              title="Editor"
            >
              <Edit3 className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => setMobileView('preview')}
              className={`p-1.5 rounded-md text-xs ${
                mobileView === 'preview' ? 'bg-white/[0.10] text-white' : 'text-zinc-500'
              }`}
              title="Preview"
            >
              <Eye className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileView('wiser');
                setIsWiserPanelOpen(true);
              }}
              className={`p-1.5 rounded-md text-xs ${
                mobileView === 'wiser' ? 'bg-[#C88A58]/20 text-[#D49A6A]' : 'text-zinc-500'
              }`}
              title="Wiser AI"
            >
              <Target className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
          </div>

          {/* Studio Overflow Menu */}
          <div className="relative" ref={studioMenuRef}>
            <button
              type="button"
              onClick={() => setIsStudioMenuOpen(!isStudioMenuOpen)}
              className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
              title="More actions"
            >
              <MoreVertical className="w-4 h-4" strokeWidth={1.6} />
            </button>

            {isStudioMenuOpen && (
              <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-xl bg-[#0C0E14] border border-white/[0.09] shadow-[0_18px_48px_-12px_rgba(0,0,0,0.8)] p-1.5 z-50">
                <button
                  type="button"
                  onClick={() => { setIsStudioMenuOpen(false); handleOpenSaveTemplate(); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12px] text-zinc-200 hover:bg-white/[0.05] hover:text-white transition-colors text-left cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.6} />
                  <span>Save format as template</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setIsStudioMenuOpen(false); setIsTemplateModalOpen(true); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12px] text-zinc-200 hover:bg-white/[0.05] hover:text-white transition-colors text-left cursor-pointer"
                >
                  <LayoutTemplate className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.6} />
                  <span>Browse templates</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setIsStudioMenuOpen(false); setIsImportModalOpen(true); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12px] text-zinc-200 hover:bg-white/[0.05] hover:text-white transition-colors text-left cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.6} />
                  <span>Import PDF / Word</span>
                </button>

                <div className="my-1 border-t border-white/[0.06]" />

                <button
                  type="button"
                  onClick={() => { setIsStudioMenuOpen(false); setIsPricingModalOpen(true); }}
                  className="w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-[12px] text-zinc-200 hover:bg-white/[0.05] hover:text-white transition-colors text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <CreditCard className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.6} />
                    <span>Plan &amp; quotas</span>
                  </span>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {planStatus?.plan_type === 'pro_monthly'
                      ? 'Pro'
                      : planStatus?.plan_type === 'pilot'
                      ? 'Pilot'
                      : planStatus?.plan_type === 'day_pass'
                      ? 'Pass'
                      : 'Free'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => { setIsStudioMenuOpen(false); setIsFeedbackModalOpen(true); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12px] text-zinc-200 hover:bg-white/[0.05] hover:text-white transition-colors text-left cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.6} />
                  <span>Share feedback</span>
                </button>

                {!isPrimary && (
                  <>
                    <div className="my-1 border-t border-white/[0.06]" />
                    <button
                      type="button"
                      onClick={() => { setIsStudioMenuOpen(false); handleSetMasterFromBuilder(); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12px] text-[#D49A6A] hover:bg-white/[0.05] transition-colors text-left cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" strokeWidth={1.6} />
                      <span>Set as master resume</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <ExportMenu />

          {/* Save or Read-Only */}
          {isLocked ? (
            <button
              type="button"
              onClick={handleSetMasterFromBuilder}
              className="border border-[#C88A58]/40 text-[#D49A6A] hover:bg-[#C88A58]/10 rounded-lg px-2.5 py-1.5 text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Set as master resume to enable editing"
            >
              <Lock className="w-3 h-3" strokeWidth={1.6} />
              <span className="hidden sm:inline">Read-only</span>
            </button>
          ) : isDirty ? (
            <button
              type="button"
              onClick={handleManualSave}
              disabled={isSaving}
              className={`${BUTTON_STYLES.secondary} px-3 py-1.5 text-[12px] inline-flex items-center gap-1.5`}
              title="Save resume (Ctrl+S)"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5 text-[#D49A6A]" strokeWidth={1.6} />
              )}
              <span>Save</span>
            </button>
          ) : null}
        </div>
      </header>

      {/* Read-Only Banner */}
      {isLocked && (
        <div className="bg-[#0C0E14] border-b border-[#C88A58]/30 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-zinc-300 z-30 shrink-0">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-[#D49A6A] shrink-0" strokeWidth={1.6} />
            <span>
              <strong className="text-white font-medium">Read-only workspace</strong>
              <span className="text-zinc-400 hidden md:inline">
                {' '}— active workspace limit reached for {planStatus?.plan_name || 'your plan'}. You can inspect and export this copy.
              </span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSetMasterFromBuilder}
              className="text-[12px] font-medium text-[#D49A6A] hover:text-[#F3D5B5] transition-colors cursor-pointer"
            >
              Set as master
            </button>
            <button
              type="button"
              onClick={() => setIsPricingModalOpen(true)}
              className="text-[12px] text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              Change plan
            </button>
          </div>
        </div>
      )}

      {/* ─── 3-PANEL WORKSPACE ──────────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden relative min-h-0 bg-[#090A0F]">
        {/* 1. LEFT PANEL */}
        {isLeftCollapsed ? (
          <div className="w-10 bg-[#08090D] border-r border-white/[0.06] flex flex-col items-center py-3 gap-2 shrink-0 z-10">
            <button
              type="button"
              onClick={() => setIsLeftCollapsed(false)}
              title="Expand menu"
              className="p-1.5 rounded-md text-zinc-500 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <ChevronsRight className="w-4 h-4" strokeWidth={1.6} />
            </button>
            <div className="h-px w-5 bg-white/[0.07] my-1" />
            <button
              type="button"
              onClick={() => { setIsLeftCollapsed(false); setLeftTab('sections'); }}
              title="Sections"
              className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                leftTab === 'sections' ? 'text-[#D49A6A] bg-white/[0.05]' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              <Layers className="w-4 h-4" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => { setIsLeftCollapsed(false); setLeftTab('header'); }}
              title="Header"
              className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                leftTab === 'header' ? 'text-[#D49A6A] bg-white/[0.05]' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              <Heading className="w-4 h-4" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => { setIsLeftCollapsed(false); setLeftTab('settings'); }}
              title="Page settings"
              className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                leftTab === 'settings' ? 'text-[#D49A6A] bg-white/[0.05]' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              <Settings className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>
        ) : (
          <div
            style={{ width: `${leftWidth}px` }}
            className={`h-full border-r border-white/[0.07] bg-[#0B0D12] flex flex-col shrink-0 min-h-0 overflow-hidden ${
              isDraggingLeft ? '' : 'transition-[width,opacity] duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
            } ${
              mobileView === 'preview' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Left Underline Tabs + Collapse */}
            <div className="flex items-center justify-between border-b border-white/[0.07] px-3 shrink-0">
              <div className="flex items-center gap-4">
                {[
                  { id: 'sections', label: 'Sections' },
                  { id: 'header', label: 'Header' },
                  { id: 'settings', label: 'Page' },
                ].map((t) => {
                  const active = leftTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setLeftTab(t.id)}
                      className={`relative py-2.5 text-[12px] transition-colors cursor-pointer ${
                        active ? 'text-white font-medium' : 'text-zinc-500 hover:text-zinc-200'
                      }`}
                    >
                      {t.label}
                      {active && (
                        <span className="absolute inset-x-0 -bottom-px h-[1.5px] bg-[#C88A58]" />
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setIsLeftCollapsed(true)}
                title="Collapse menu"
                className="p-1 rounded-md text-zinc-500 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                <ChevronsLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
            </div>

            {/* Left Scrollable Content */}
            <div className="flex-1 overflow-y-auto min-h-0 divide-y divide-white/[0.06]">
              {leftTab === 'sections' && (
                <>
                  <SectionManager />
                  <div className="p-3.5 space-y-5">
                    <SectionTitleStyleEditor sectionId={activeSectionId || sections[0]?.id} />
                    <SectionDividerEditor sectionId={activeSectionId || sections[0]?.id} />
                    <LinkManager sectionId={activeSectionId || sections[0]?.id} />
                  </div>
                </>
              )}

              {leftTab === 'header' && (
                <div className="p-3.5">
                  <ResumeHeaderEditor />
                </div>
              )}

              {leftTab === 'settings' && (
                <div className="p-3.5">
                  <PageSettingsEditor />
                </div>
              )}
            </div>

            {/* Quiet Save-as-Template footer action */}
            <div className="px-3.5 py-2.5 border-t border-white/[0.06] shrink-0">
              <button
                type="button"
                onClick={handleOpenSaveTemplate}
                className={`${BUTTON_STYLES.ghost} w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-[12px]`}
                title="Save current typography and margins as a reusable template"
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.6} />
                <span>Save as template</span>
              </button>
            </div>
          </div>
        )}

        {/* Hairline Resize Divider 1 */}
        {!isLeftCollapsed && !isEditorCollapsed && (
          <div
            onMouseDown={startDragLeft}
            onDoubleClick={() => setLeftWidth(310)}
            title="Drag to resize (double-click to reset)"
            className={`w-1 cursor-col-resize shrink-0 transition-colors z-20 hover:bg-[#C88A58]/70 ${
              isDraggingLeft ? 'bg-[#C88A58]' : 'bg-transparent'
            }`}
          />
        )}

        {/* 2. CENTER PANEL: EDITOR */}
        {isEditorCollapsed ? (
          <div className="w-10 bg-[#08090D] border-r border-white/[0.06] flex flex-col items-center py-3 gap-3 shrink-0 z-10">
            <button
              type="button"
              onClick={() => setIsEditorCollapsed(false)}
              title="Expand editor"
              className="p-1.5 rounded-md text-zinc-500 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <ChevronsRight className="w-4 h-4" strokeWidth={1.6} />
            </button>
            <div className="flex-1 flex items-center justify-center [writing-mode:vertical-lr] rotate-180 text-[10px] font-mono text-zinc-600 tracking-[0.16em] uppercase">
              Editor
            </div>
          </div>
        ) : (
          <div
            style={{
              width: isPreviewCollapsed ? '100%' : `${editorWidth}px`,
            }}
            className={`h-full flex flex-col bg-[#090A0F] border-r border-white/[0.07] overflow-hidden shrink-0 min-h-0 ${
              isDraggingEditor ? '' : 'transition-[width,opacity] duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
            } ${
              isPreviewCollapsed ? 'flex-1' : ''
            } ${mobileView === 'preview' ? 'hidden lg:flex' : 'flex'}`}
          >
            <StructuredSectionEditor onCollapse={() => setIsEditorCollapsed(true)} />
          </div>
        )}

        {/* Hairline Resize Divider 2 */}
        {!isEditorCollapsed && !isPreviewCollapsed && (
          <div
            onMouseDown={startDragEditor}
            onDoubleClick={() => setEditorWidth(440)}
            title="Drag to resize (double-click to reset)"
            className={`w-1 cursor-col-resize shrink-0 transition-colors z-20 hover:bg-[#C88A58]/70 ${
              isDraggingEditor ? 'bg-[#C88A58]' : 'bg-transparent'
            }`}
          />
        )}

        {/* 3. RIGHT PANEL: LIVE A4 PREVIEW */}
        {isPreviewCollapsed ? (
          <div className="w-10 bg-[#08090D] flex flex-col items-center py-3 gap-3 shrink-0 z-10">
            <button
              type="button"
              onClick={() => setIsPreviewCollapsed(false)}
              title="Expand preview"
              className="p-1.5 rounded-md text-zinc-500 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <ChevronsLeft className="w-4 h-4" strokeWidth={1.6} />
            </button>
            <div className="flex-1 flex items-center justify-center [writing-mode:vertical-lr] rotate-180 text-[10px] font-mono text-zinc-600 tracking-[0.16em] uppercase">
              Preview
            </div>
          </div>
        ) : (
          <div
            className={`h-full flex-1 min-w-0 bg-[#0E1016] flex flex-col overflow-hidden min-h-0 ${
              mobileView === 'editor' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="px-4 h-10 border-b border-white/[0.07] bg-[#0B0D12] flex items-center justify-between shrink-0">
              <span className="text-[10px] text-zinc-500 uppercase tracking-[0.16em] font-medium">
                Preview
              </span>

              <button
                type="button"
                onClick={() => setIsPreviewCollapsed(true)}
                title="Collapse preview"
                className="p-1 rounded-md text-zinc-500 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer text-[11px] flex items-center gap-1"
              >
                <span className="hidden sm:inline">Collapse</span>
                <ChevronsRight className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
            </div>

            <div
              id="preview-panel"
              tabIndex={-1}
              className="flex-1 min-w-0 flex flex-col overflow-hidden min-h-0 outline-none bg-[#0E1016] bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:18px_18px]"
            >
              <ResumePreview
                onSelectSection={handleSelectSectionFromPreview}
                onSelectHeader={handleSelectHeaderFromPreview}
              />
            </div>
          </div>
        )}

        {/* Hairline Resize Divider 3 */}
        {isWiserPanelOpen && !isPreviewCollapsed && (
          <div
            onMouseDown={startDragWiser}
            onDoubleClick={() => setWiserWidth(380)}
            title="Drag to resize Wiser panel (double-click to reset)"
            className={`hidden lg:block w-1 cursor-col-resize shrink-0 transition-colors z-20 hover:bg-[#C88A58]/70 ${
              isDraggingWiser ? 'bg-[#C88A58]' : 'bg-transparent'
            }`}
          />
        )}

        {/* 4. DOCKED WISER AI PANEL */}
        <div
          style={{ width: isWiserPanelOpen ? `${wiserWidth}px` : '0px' }}
          aria-hidden={!isWiserPanelOpen}
          className={`h-full flex flex-col overflow-hidden shrink-0 min-h-0 z-20 ${
            isDraggingWiser ? '' : 'transition-[width,opacity] duration-[180ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
          } ${
            isWiserPanelOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          } ${
            mobileView === 'wiser' && isWiserPanelOpen ? 'flex flex-1 w-full' : 'hidden lg:flex'
          }`}
        >
          {isWiserPanelOpen && (
            <WiserAnalysisPanel
              onClose={() => {
                setIsWiserPanelOpen(false);
                if (mobileView === 'wiser') setMobileView('preview');
              }}
              isLocked={isLocked}
            />
          )}
        </div>
      </div>

      {/* Template Modal */}
      {isTemplateModalOpen && (
        <TemplateModal isOpen={isTemplateModalOpen} onClose={() => setIsTemplateModalOpen(false)} />
      )}

      {/* Import PDF Modal */}
      {isImportModalOpen && (
        <ImportPdfModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          mode="current"
          currentResumeId={resumeId}
          currentResumeName={resumeName}
          onPlanUpgradeRequest={() => {
            setIsImportModalOpen(false);
            setIsPricingModalOpen(true);
          }}
        />
      )}

      {/* JD Analyzer & Strict ATS Checker Modal (v2.5) */}
      {isJdModalOpen && (
        <JDAnalyzerModal
          isOpen={isJdModalOpen}
          onClose={() => setIsJdModalOpen(false)}
          onEnhancementsReady={(analysis) => {
            useResumeStore.getState().setActiveJdAnalysis(analysis);
          }}
        />
      )}

      {/* Save as Template Modal (unified Modal shell) */}
      <Modal
        isOpen={isSaveTemplateModalOpen}
        onClose={() => !isSavingTemplate && setIsSaveTemplateModalOpen(false)}
        title="Save as template"
        description="Preserve your current fonts, margins, and section styling."
        size="sm"
        hideCloseButton={isSavingTemplate}
        closeOnBackdrop={!isSavingTemplate}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-zinc-500 mb-1.5">
              Template name
            </label>
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="e.g. Clean Engineering A4"
              className="w-full bg-[#090A0F] border border-white/[0.10] focus:border-[#C88A58]/70 rounded-lg px-3 py-2 text-[13px] text-white placeholder:text-zinc-600 focus:outline-none transition-colors"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-zinc-500 mb-1.5">
              Description (optional)
            </label>
            <textarea
              value={templateDescription}
              onChange={(e) => setTemplateDescription(e.target.value)}
              placeholder="Short note about this layout style"
              rows={3}
              className="w-full bg-[#090A0F] border border-white/[0.10] focus:border-[#C88A58]/70 rounded-lg px-3 py-2 text-[13px] text-white placeholder:text-zinc-600 focus:outline-none transition-colors resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-white/[0.07]">
            <button
              type="button"
              onClick={() => setIsSaveTemplateModalOpen(false)}
              className={`${BUTTON_STYLES.ghost} px-3.5 py-2 text-[12px]`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveTemplate}
              disabled={isSavingTemplate || !templateName.trim()}
              className={`${BUTTON_STYLES.primary} px-4 py-2 text-[12px] inline-flex items-center gap-1.5`}
            >
              {isSavingTemplate && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save template</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* In-House Feedback Modal (same structure as Dashboard & Settings) */}
      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        initialCategory="pilot_feedback"
        contextMetadata={{ source: 'builder', resumeId }}
      />

      {/* Unified Plan & Pricing Modal */}
      <PricingModal
        isOpen={isPricingModalOpen}
        onClose={() => setIsPricingModalOpen(false)}
        currentPlan={planStatus?.plan_type || 'free'}
        planStatus={planStatus}
        onNavigateUsage={() => router.push('/dashboard?tab=metrics')}
        onPlanUpdated={(newPlan) => {
          setPlanStatus(newPlan);
          fetchPlan();
        }}
      />
    </div>
  );
}

export default function ResumeBuilderPage() {
  return (
    <>
      <MobileBlocker />
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#090A0F] text-zinc-500">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        }
      >
        <BuilderContent />
      </Suspense>
    </>
  );
}
