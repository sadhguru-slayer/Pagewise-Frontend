'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  Check,
  Palette,
  LayoutTemplate,
  Eye,
  FolderOpen,
  Calendar,
  ArrowRight,
  GitBranch,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useResumeStore } from '@/lib/resume/store';
import { RESUME_TEMPLATES } from '@/lib/resume/templates';
import { renderTiptapJson } from '@/lib/resume/renderTiptap';
import { renderStructuredSectionHtml } from '@/lib/resume/sectionSchemas';
import { formatRelativeTime } from '@/lib/resume/utils';
import { getContactLineHtml, isPortfolioSection, normalizeFontFamily, renderResumeInnerHtml } from '@/lib/resume/renderDocument';
import { resumesApi } from '@/lib/api';

export default function TemplateModal({ isOpen, onClose }) {
  const router = useRouter();

  const resumeId = useResumeStore((s) => s.resumeId);
  const resumeName = useResumeStore((s) => s.resumeName);
  const header = useResumeStore((s) => s.header);
  const sections = useResumeStore((s) => s.sections);
  const settings = useResumeStore((s) => s.settings);
  const savedResumes = useResumeStore((s) => s.savedResumes);
  const setSavedResumes = useResumeStore((s) => s.setSavedResumes);
  const updateSettings = useResumeStore((s) => s.updateSettings);
  const updateHeader = useResumeStore((s) => s.updateHeader);
  const updateSectionSettings = useResumeStore((s) => s.updateSectionSettings);
  const applyFormatFromResume = useResumeStore((s) => s.applyFormatFromResume);
  const loadResume = useResumeStore((s) => s.loadResume);

  const [activeTab, setActiveTab] = useState('standard');
  const [selectedTemplateId, setSelectedTemplateId] = useState(RESUME_TEMPLATES[0].id);
  const [selectedSavedResumeId, setSelectedSavedResumeId] = useState(null);
  const [isBranching, setIsBranching] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    async function refreshResumes() {
      try {
        const list = await resumesApi.list();
        if (list) {
          setSavedResumes(list);
          if (!selectedSavedResumeId && list.length > 0) {
            setSelectedSavedResumeId(list[0].id);
          }
        }
      } catch (e) {
        // use local store fallback
      }
    }
    refreshResumes();
  }, [isOpen, selectedSavedResumeId, setSavedResumes]);

  useEffect(() => {
    if (savedResumes.length > 0 && !selectedSavedResumeId) {
      setSelectedSavedResumeId(savedResumes[0].id);
    }
  }, [savedResumes, selectedSavedResumeId]);

  if (!isOpen) return null;

  const currentTemplate =
    RESUME_TEMPLATES.find((t) => t.id === selectedTemplateId) || RESUME_TEMPLATES[0];

  const selectedSavedResume =
    savedResumes.find((r) => r.id === selectedSavedResumeId) || savedResumes[0] || null;

  const visibleSections = [...(sections || [])]
    .filter((s) => {
      if (s.visible === false) return false;
      if (isPortfolioSection(s)) {
        const linkCount = s.links?.length || 0;
        if (linkCount > 0 && linkCount <= 3) return false;
      }
      return true;
    })
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  // ── Option 1: Apply format to current resume ──────────────────────────────
  const handleApplyTemplate = (template) => {
    updateSettings({
      marginTop: template.settings.marginTop,
      marginBottom: template.settings.marginBottom,
      marginLeft: template.settings.marginLeft,
      marginRight: template.settings.marginRight,
      bodyFont: template.settings.bodyFont,
      bodyFontSize: template.settings.bodyFontSize,
      lineHeight: template.settings.lineHeight,
      headingColor: template.settings.headingColor,
      accentColor: template.settings.accentColor,
      sectionSpacing: template.settings.sectionSpacing,
      layoutStyle: template.settings.layoutStyle || template.layoutStyle || 'single-column',
    });

    updateHeader({
      alignment: template.header.alignment,
      nameFont: template.header.nameFont,
      nameFontSize: template.header.nameFontSize,
      nameFontWeight: template.header.nameFontWeight,
      contactFontSize: template.header.contactFontSize,
      contactColor: template.header.contactColor,
      showDivider: template.header.showDivider,
      divider: { ...template.header.divider },
    });

    sections.forEach((sec) => {
      updateSectionSettings(sec.id, {
        headingAlign: template.sectionDefaults.headingAlign,
        showDividerAfterHeading: template.sectionDefaults.showDividerAfterHeading,
        headingBold: template.sectionDefaults.headingBold,
        headingUppercase: template.sectionDefaults.headingUppercase,
        headingUnderline: template.sectionDefaults.headingUnderline,
        headingColor: undefined,
      });
    });

    toast.success(`Applied "${template.name}" format to current resume!`);
    onClose();
  };

  // ── Option 2: Create new resume branch with this format ───────────────────
  const handleCreateNewBranch = async (template) => {
    setIsBranching(true);
    const toastId = toast.loading(`Creating branch with "${template.name}"...`);

    try {
      const branchedHeader = {
        ...header,
        alignment: template.header.alignment,
        nameFont: template.header.nameFont,
        nameFontSize: template.header.nameFontSize,
        nameFontWeight: template.header.nameFontWeight,
        contactFontSize: template.header.contactFontSize,
        contactColor: template.header.contactColor,
        showDivider: template.header.showDivider,
        divider: template.header.divider ? { ...template.header.divider } : header?.divider,
      };

      const branchedSettings = {
        ...settings,
        marginTop: template.settings.marginTop,
        marginBottom: template.settings.marginBottom,
        marginLeft: template.settings.marginLeft,
        marginRight: template.settings.marginRight,
        bodyFont: template.settings.bodyFont,
        bodyFontSize: template.settings.bodyFontSize,
        lineHeight: template.settings.lineHeight,
        headingColor: template.settings.headingColor,
        accentColor: template.settings.accentColor,
        sectionSpacing: template.settings.sectionSpacing,
      };

      const branchedSections = (sections || []).map((sec) => ({
        ...sec,
        headingAlign: template.sectionDefaults.headingAlign,
        showDividerAfterHeading: template.sectionDefaults.showDividerAfterHeading,
        headingBold: template.sectionDefaults.headingBold,
        headingUppercase: template.sectionDefaults.headingUppercase,
        headingUnderline: template.sectionDefaults.headingUnderline,
        headingColor: undefined,
      }));

      const baseName = resumeName || 'Resume';
      const branchName = `${baseName} (${template.name})`;

      const created = await resumesApi.create({
        name: branchName,
        headerJson: branchedHeader,
        settingsJson: branchedSettings,
        sectionsJson: branchedSections,
      });

      loadResume({
        id: created.id,
        name: created.name,
        headerJson: created.header_json,
        settingsJson: created.settings_json,
        sectionsJson: created.sections_json,
        updatedAt: created.updated_at,
      });

      router.replace(`/builder?id=${created.id}`);
      toast.success(`Created new branch "${created.name}"!`, { id: toastId });
      onClose();
    } catch (err) {
      console.error('Failed to create resume branch:', err);
      toast.error('Failed to create branch: ' + (err.message || 'Error'), { id: toastId });
    } finally {
      setIsBranching(false);
    }
  };

  const handleApplySavedFormat = (savedResume) => {
    if (!savedResume) return;
    applyFormatFromResume(savedResume);
    toast.success(`Applied formatting & styling from "${savedResume.name}"!`);
    onClose();
  };

  const handleBranchFromSavedFormat = async (savedResume) => {
    if (!savedResume) return;
    setIsBranching(true);
    const toastId = toast.loading(`Branching with format from "${savedResume.name}"...`);

    try {
      const sHeader = savedResume.headerJson || {};
      const sSettings = savedResume.settingsJson || {};

      const branchedHeader = {
        ...header,
        alignment: sHeader.alignment ?? header.alignment,
        nameFont: sHeader.nameFont ?? header.nameFont,
        nameFontSize: sHeader.nameFontSize ?? header.nameFontSize,
        nameFontWeight: sHeader.nameFontWeight ?? header.nameFontWeight,
        contactFontSize: sHeader.contactFontSize ?? header.contactFontSize,
        contactColor: sHeader.contactColor ?? header.contactColor,
        showDivider: sHeader.showDivider ?? header.showDivider,
        divider: sHeader.divider ? { ...sHeader.divider } : header.divider,
      };

      const branchedSettings = {
        ...settings,
        ...sSettings,
      };

      const baseName = resumeName || 'Resume';
      const branchName = `${baseName} (${savedResume.name} Style)`;

      const created = await resumesApi.create({
        name: branchName,
        headerJson: branchedHeader,
        settingsJson: branchedSettings,
        sectionsJson: sections || [],
      });

      loadResume({
        id: created.id,
        name: created.name,
        headerJson: created.header_json,
        settingsJson: created.settings_json,
        sectionsJson: created.sections_json,
        updatedAt: created.updated_at,
      });

      router.replace(`/builder?id=${created.id}`);
      toast.success(`Created new branch "${created.name}"!`, { id: toastId });
      onClose();
    } catch (err) {
      console.error('Failed to branch from saved format:', err);
      toast.error('Failed to create branch: ' + (err.message || 'Error'), { id: toastId });
    } finally {
      setIsBranching(false);
    }
  };

  const handleOpenSavedResume = async (savedResume) => {
    if (!savedResume) return;
    try {
      const data = await resumesApi.get(savedResume.id);
      loadResume({
        id: data.id,
        name: data.name,
        headerJson: data.header_json,
        settingsJson: data.settings_json,
        sectionsJson: data.sections_json,
        updatedAt: data.updated_at,
      });
      router.replace(`/builder?id=${data.id}`);
      toast.success(`Loaded "${data.name}"`);
    } catch (e) {
      toast.error('Failed to load resume');
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-hidden">
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-6xl h-[92vh] max-h-[880px] bg-[#0C0E14] border border-white/[0.09] rounded-xl shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.07] bg-[#0C0E14] flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display text-[22px] font-normal text-white tracking-[-0.01em] leading-snug">
              Templates &amp; formats
            </h2>
            <p className="text-[12px] text-zinc-400 mt-0.5">
              Apply a calibrated A4 format to this resume or create a new copy.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-zinc-500 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Underline Tab Navigation */}
        <div className="flex items-center gap-6 border-b border-white/[0.07] bg-[#090A0F] px-6 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('standard')}
            className={`relative py-3 text-[12px] transition-colors cursor-pointer ${
              activeTab === 'standard'
                ? 'text-white font-medium'
                : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            <span>Library</span>
            <span className="ml-1.5 font-mono text-[11px] text-zinc-600 tabular-nums">
              {RESUME_TEMPLATES.length}
            </span>
            {activeTab === 'standard' && (
              <span className="absolute inset-x-0 -bottom-px h-[1.5px] bg-[#C88A58]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`relative py-3 text-[12px] transition-colors cursor-pointer ${
              activeTab === 'saved'
                ? 'text-white font-medium'
                : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            <span>From your resumes</span>
            <span className="ml-1.5 font-mono text-[11px] text-zinc-600 tabular-nums">
              {savedResumes.length}
            </span>
            {activeTab === 'saved' && (
              <span className="absolute inset-x-0 -bottom-px h-[1.5px] bg-[#C88A58]" />
            )}
          </button>
        </div>

        {/* Main Body */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Left Column: Template List */}
          <div className="w-full lg:w-[400px] xl:w-[430px] border-b lg:border-b-0 lg:border-r border-white/[0.07] bg-[#090A0F] flex flex-col shrink-0">
            {activeTab === 'standard' ? (
              <>
                <div className="px-5 py-2.5 border-b border-white/[0.06] flex items-center justify-between text-[10px] font-mono text-zinc-500 uppercase tracking-[0.14em]">
                  <span>Standard styles</span>
                  <span>Select to preview</span>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
                  {RESUME_TEMPLATES.map((tmpl) => {
                    const isSelected = selectedTemplateId === tmpl.id;

                    return (
                      <div
                        key={tmpl.id}
                        onClick={() => setSelectedTemplateId(tmpl.id)}
                        className={`relative px-5 py-4 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-white/[0.03]'
                            : 'hover:bg-white/[0.02]'
                        }`}
                      >
                        {isSelected && (
                          <span className="absolute left-0 top-3 bottom-3 w-[2px] bg-[#C88A58]" />
                        )}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-zinc-500">
                              {tmpl.tag}
                            </p>
                            <h3 className="font-display text-lg text-white mt-0.5 truncate">
                              {tmpl.name}
                            </h3>
                            <p className="text-[11px] text-zinc-500 mt-0.5 font-mono truncate">
                              {tmpl.settings.bodyFont.split(',')[0]} · {tmpl.settings.sectionSpacing}pt · {tmpl.header.alignment}
                            </p>
                          </div>

                          {isSelected && (
                            <Check className="w-4 h-4 text-[#C88A58] shrink-0 mt-1" strokeWidth={2} />
                          )}
                        </div>

                        <p className="text-[12px] text-zinc-400 mt-2 line-clamp-2 leading-relaxed">
                          {tmpl.description}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Action Controls */}
                <div className="p-4 border-t border-white/[0.07] bg-[#0C0E14] flex flex-col sm:flex-row items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isBranching}
                    onClick={() => handleApplyTemplate(currentTemplate)}
                    className="w-full sm:flex-1 py-2 px-3 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 font-medium text-[12px] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    <span>Apply to current</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBranching}
                    onClick={() => handleCreateNewBranch(currentTemplate)}
                    className="w-full sm:flex-1 py-2 px-3 rounded-lg bg-transparent hover:bg-white/[0.05] text-zinc-200 border border-white/[0.10] font-medium text-[12px] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    {isBranching ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Creating…</span>
                      </>
                    ) : (
                      <>
                        <GitBranch className="w-3.5 h-3.5" strokeWidth={1.6} />
                        <span>Create copy</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="px-5 py-2.5 border-b border-white/[0.06] flex items-center justify-between text-[10px] font-mono text-zinc-500 uppercase tracking-[0.14em]">
                  <span>Saved formats</span>
                  <span>{savedResumes.length} total</span>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
                  {savedResumes.length === 0 ? (
                    <div className="p-8 text-center text-[12px] text-zinc-500 space-y-2">
                      <FolderOpen className="w-5 h-5 text-zinc-600 mx-auto" strokeWidth={1.5} />
                      <p className="text-zinc-300 font-medium">No saved resumes yet</p>
                      <p className="text-[11px] leading-relaxed">
                        Saved resumes appear here so you can reuse their layout anytime.
                      </p>
                    </div>
                  ) : (
                    savedResumes.map((r) => {
                      const isSelected = selectedSavedResumeId === r.id;
                      const rFont = r.settingsJson?.bodyFont?.split(',')[0] || 'Georgia';
                      const rSpacing = r.settingsJson?.sectionSpacing ?? 12;
                      const rAlign = r.headerJson?.alignment || 'center';

                      return (
                        <div
                          key={r.id}
                          onClick={() => setSelectedSavedResumeId(r.id)}
                          className={`relative px-5 py-4 transition-colors cursor-pointer ${
                            isSelected ? 'bg-white/[0.03]' : 'hover:bg-white/[0.02]'
                          }`}
                        >
                          {isSelected && (
                            <span className="absolute left-0 top-3 bottom-3 w-[2px] bg-[#C88A58]" />
                          )}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <h3 className="text-[14px] font-medium text-white truncate">
                                {r.name || 'Untitled Resume'}
                              </h3>
                              <p className="text-[11px] text-zinc-500 mt-1 font-mono tabular-nums">
                                {formatRelativeTime(r.updatedAt || r.createdAt)} · {r.sectionsJson?.length || 0} sections
                              </p>
                              <p className="text-[11px] text-zinc-500 mt-0.5 font-mono">
                                {rFont} · {rSpacing}pt · {rAlign}
                              </p>
                            </div>

                            {isSelected && (
                              <Check className="w-4 h-4 text-[#C88A58] shrink-0 mt-1" strokeWidth={2} />
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {selectedSavedResume && (
                  <div className="p-4 border-t border-white/[0.07] bg-[#0C0E14] flex flex-col sm:flex-row items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBranching}
                      onClick={() => handleApplySavedFormat(selectedSavedResume)}
                      className="w-full flex-1 py-2 px-3 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 font-medium text-[12px] transition-colors disabled:opacity-45 cursor-pointer"
                    >
                      Apply format
                    </button>

                    <button
                      type="button"
                      disabled={isBranching}
                      onClick={() => handleBranchFromSavedFormat(selectedSavedResume)}
                      className="w-full flex-1 py-2 px-3 rounded-lg bg-transparent hover:bg-white/[0.05] text-zinc-200 border border-white/[0.10] font-medium text-[12px] transition-colors disabled:opacity-45 cursor-pointer"
                    >
                      Create copy
                    </button>

                    <button
                      type="button"
                      disabled={isBranching}
                      onClick={() => handleOpenSavedResume(selectedSavedResume)}
                      className="w-full sm:w-auto py-2 px-3 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.05] text-[12px] transition-colors disabled:opacity-45 cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right Column: Interactive Live Preview */}
          <div className="flex-1 flex flex-col bg-[#0E1016] overflow-hidden">
            <div className="px-5 py-2.5 border-b border-white/[0.07] bg-[#0B0D12] flex items-center justify-between text-[12px] text-zinc-400 shrink-0 gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Eye className="w-3.5 h-3.5 text-zinc-500 shrink-0" strokeWidth={1.6} />
                <span className="text-zinc-200 font-medium truncate">
                  {activeTab === 'standard'
                    ? currentTemplate.name
                    : selectedSavedResume?.name || 'Preview'}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeTab === 'standard' ? (
                  <>
                    <button
                      type="button"
                      disabled={isBranching}
                      onClick={() => handleApplyTemplate(currentTemplate)}
                      className="px-2.5 py-1 rounded-md bg-white hover:bg-zinc-200 text-zinc-950 text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      disabled={isBranching}
                      onClick={() => handleCreateNewBranch(currentTemplate)}
                      className="px-2.5 py-1 rounded-md text-zinc-300 hover:text-white border border-white/[0.10] hover:bg-white/[0.05] text-[11px] transition-colors cursor-pointer"
                    >
                      Create copy
                    </button>
                  </>
                ) : selectedSavedResume ? (
                  <>
                    <button
                      type="button"
                      disabled={isBranching}
                      onClick={() => handleApplySavedFormat(selectedSavedResume)}
                      className="px-2.5 py-1 rounded-md bg-white hover:bg-zinc-200 text-zinc-950 text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      disabled={isBranching}
                      onClick={() => handleBranchFromSavedFormat(selectedSavedResume)}
                      className="px-2.5 py-1 rounded-md text-zinc-300 hover:text-white border border-white/[0.10] hover:bg-white/[0.05] text-[11px] transition-colors cursor-pointer"
                    >
                      Create copy
                    </button>
                  </>
                ) : null}
              </div>
            </div>

            {/* Preview Sheet on Dark Studio Canvas */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex justify-center items-start bg-[#0E1016]">
              <link
                rel="stylesheet"
                href="https://fonts.googleapis.com/css2?family=Arimo:ital,wght@0,400;0,700;1,400&family=EB+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=Inter:wght@400;500;600;700;800&family=Lato:ital,wght@0,400;0,700;1,400&family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=Merriweather:ital,wght@0,400;0,700;1,400&family=Roboto:ital,wght@0,400;0,500;0,700;1,400&family=Tinos:ital,wght@0,400;0,700;1,400&display=swap"
              />
              <style>{`
                .tiptap-preview p { margin-bottom: 2pt; line-height: inherit; }
                .header-contact-line a {
                  color: inherit;
                  text-decoration: underline;
                }
                .tiptap-preview ul {
                  list-style-type: disc !important;
                  padding-left: 14pt !important;
                  margin-top: 1pt !important;
                  margin-bottom: 2pt !important;
                }
                .tiptap-preview ol {
                  list-style-type: decimal !important;
                  padding-left: 14pt !important;
                  margin-top: 1pt !important;
                  margin-bottom: 2pt !important;
                }
                .tiptap-preview li {
                  display: list-item !important;
                  list-style: inherit !important;
                  margin-bottom: 1pt !important;
                }
                .tiptap-preview li p {
                  display: inline !important;
                  margin-bottom: 0 !important;
                }
              `}</style>

              {activeTab === 'standard' ? (
                <div
                  style={{
                    width: '100%',
                    maxWidth: '700px',
                    minHeight: '880px',
                    padding: `${currentTemplate.settings.marginTop}mm ${currentTemplate.settings.marginRight}mm ${currentTemplate.settings.marginBottom}mm ${currentTemplate.settings.marginLeft}mm`,
                    fontFamily: normalizeFontFamily(currentTemplate.settings.bodyFont),
                    fontSize: `${currentTemplate.settings.bodyFontSize}pt`,
                    lineHeight: currentTemplate.settings.lineHeight,
                    background: '#ffffff',
                    color: '#111827',
                    boxSizing: 'border-box',
                  }}
                  className="shadow-[0_20px_60px_rgba(0,0,0,0.6)] ring-1 ring-white/10 rounded-[2px] transition-all text-left"
                  dangerouslySetInnerHTML={{
                    __html: renderResumeInnerHtml({
                      header: {
                        ...header,
                        ...currentTemplate.header,
                      },
                      sections: visibleSections.map((s) => ({
                        ...s,
                        ...currentTemplate.sectionDefaults,
                      })),
                      settings: {
                        ...currentTemplate.settings,
                        layoutStyle: currentTemplate.settings?.layoutStyle || currentTemplate.layoutStyle || 'single-column',
                      },
                    }),
                  }}
                />
              ) : selectedSavedResume ? (
                (() => {
                  const sSettings = selectedSavedResume.settingsJson || {};
                  const sHeader = selectedSavedResume.headerJson || {};
                  const sSections = (selectedSavedResume.sectionsJson || [])
                    .filter((s) => {
                      if (s.visible === false) return false;
                      if (isPortfolioSection(s)) {
                        const linkCount = s.links?.length || 0;
                        if (linkCount > 0 && linkCount <= 3) return false;
                      }
                      return true;
                    })
                    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

                  return (
                    <div
                      style={{
                        width: '100%',
                        maxWidth: '700px',
                        minHeight: '880px',
                        padding: `${sSettings.marginTop ?? 15}mm ${sSettings.marginRight ?? 15}mm ${sSettings.marginBottom ?? 15}mm ${sSettings.marginLeft ?? 15}mm`,
                        fontFamily: normalizeFontFamily(sSettings.bodyFont || 'Georgia, serif'),
                        fontSize: `${sSettings.bodyFontSize ?? 9}pt`,
                        lineHeight: sSettings.lineHeight ?? 1.3,
                        background: '#ffffff',
                        color: '#111827',
                        boxSizing: 'border-box',
                      }}
                      className="shadow-[0_20px_60px_rgba(0,0,0,0.6)] ring-1 ring-white/10 rounded-[2px] transition-all text-left"
                    >
                      <div style={{ textAlign: sHeader.alignment || 'center', paddingBottom: 6 }}>
                        <h1
                          style={{
                            fontFamily: normalizeFontFamily(sHeader.nameFont || 'Georgia, serif'),
                            fontSize: `${sHeader.nameFontSize ?? 22}pt`,
                            fontWeight: sHeader.nameFontWeight || 'bold',
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase',
                            color: '#111827',
                            margin: 0,
                          }}
                        >
                          {sHeader.name || selectedSavedResume.name}
                        </h1>
                        <div
                          className="header-contact-line"
                          style={{
                            fontSize: `${sHeader.contactFontSize ?? 9.5}pt`,
                            color: sHeader.contactColor || '#4b5563',
                            marginTop: 3,
                            marginBottom: 0,
                            lineHeight: 1.2,
                          }}
                          dangerouslySetInnerHTML={{
                            __html: getContactLineHtml(sHeader, sSections) || '',
                          }}
                        />
                        {sHeader.showDivider && sHeader.divider && (
                          <hr
                            style={{
                              marginTop: sHeader.divider.marginTop ?? 5,
                              marginBottom: sHeader.divider.marginBottom ?? 5,
                              border: 'none',
                              borderTopWidth: sHeader.divider.thickness ?? 1,
                              borderTopStyle: sHeader.divider.style ?? 'solid',
                              borderTopColor: sHeader.divider.color ?? '#d1d5db',
                            }}
                          />
                        )}
                      </div>

                      {sSections.map((sec) => (
                        <div
                          key={sec.id}
                          style={{
                            marginBottom: `${sSettings.sectionSpacing ?? 4}pt`,
                            fontFamily: sSettings.bodyFont || 'Georgia, serif',
                            fontSize: `${sSettings.bodyFontSize ?? 9}pt`,
                            lineHeight: sSettings.lineHeight ?? 1.3,
                          }}
                        >
                          <div style={{ textAlign: sec.headingAlign || 'left' }}>
                            <h2
                              style={{
                                fontSize: `${((sSettings.bodyFontSize ?? 9) * 1.18).toFixed(1)}pt`,
                                fontWeight: sec.headingBold !== false ? 'bold' : 'normal',
                                color: sec.headingColor || sSettings.headingColor || '#111827',
                                textTransform: sec.headingUppercase !== false ? 'uppercase' : 'none',
                                textDecoration: sec.headingUnderline ? 'underline' : 'none',
                                letterSpacing: '0.06em',
                                marginBottom: 2,
                                marginTop: 0,
                              }}
                            >
                              {sec.title}
                            </h2>
                            {sec.showDividerAfterHeading && (
                              <hr
                                style={{
                                  border: 'none',
                                  borderTop: `1px solid ${sec.headingColor || sSettings.headingColor || '#111827'}33`,
                                  marginBottom: 3,
                                }}
                              />
                            )}
                          </div>

                          {sec.links?.length > 0 && (
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: 8,
                                marginBottom: 3,
                              }}
                            >
                              {sec.links.map((link) => (
                                <span
                                  key={link.id}
                                  style={{
                                    color: sSettings.accentColor || '#1a56db',
                                    fontSize: `${(sSettings.bodyFontSize ?? 9) - 1}pt`,
                                    textDecoration: 'underline',
                                  }}
                                >
                                  {link.label || link.url}
                                </span>
                              ))}
                            </div>
                          )}

                          <div
                            className="tiptap-preview"
                            dangerouslySetInnerHTML={{
                              __html:
                                sec.items && sec.items.length > 0
                                  ? renderStructuredSectionHtml(sec, sSettings)
                                  : renderTiptapJson(sec.content),
                            }}
                            style={{ color: '#1f2937' }}
                          />
                        </div>
                      ))}
                    </div>
                  );
                })()
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
