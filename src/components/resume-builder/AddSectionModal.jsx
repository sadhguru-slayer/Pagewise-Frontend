'use client';

import { useState } from 'react';
import {
  Briefcase,
  GraduationCap,
  FolderGit2,
  Code2,
  Award,
  FileText,
  Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '@/components/ui/Modal';
import { BUTTON_STYLES } from '@/lib/brand';
import { useResumeStore } from '@/lib/resume/store';
import { SECTION_TYPES } from '@/lib/resume/sectionSchemas';

const PREDEFINED_SECTIONS = [
  {
    type: SECTION_TYPES.EXPERIENCE,
    title: 'Work Experience',
    description: 'Roles, companies, dates, achievements, and links',
    mode: 'Structured',
    icon: Briefcase,
  },
  {
    type: SECTION_TYPES.EDUCATION,
    title: 'Education',
    description: 'Degrees, institutions, graduation dates, and honors',
    mode: 'Structured',
    icon: GraduationCap,
  },
  {
    type: SECTION_TYPES.PROJECTS,
    title: 'Projects',
    description: 'Systems, open-source work, stack, and repositories',
    mode: 'Structured',
    icon: FolderGit2,
  },
  {
    type: SECTION_TYPES.SKILLS,
    title: 'Skills & Technologies',
    description: 'Grouped languages, tools, and JD keyword matches',
    mode: 'Structured',
    icon: Code2,
  },
  {
    type: SECTION_TYPES.CERTIFICATIONS,
    title: 'Certifications',
    description: 'Credentials, issuers, dates, and verification links',
    mode: 'Structured',
    icon: Award,
  },
  {
    type: SECTION_TYPES.SUMMARY,
    title: 'Professional Summary',
    description: 'Concise career overview formatted with rich text',
    mode: 'Rich text',
    icon: FileText,
  },
];

export default function AddSectionModal({ isOpen, onClose }) {
  const addSection = useResumeStore((s) => s.addSection);
  const sections = useResumeStore((s) => s.sections);
  const [customTitle, setCustomTitle] = useState('');

  const handleAddPredefined = (item) => {
    const existingCount = sections.filter(
      (s) =>
        s.type === item.type ||
        s.title?.toLowerCase() === item.title.toLowerCase()
    ).length;

    const title = existingCount > 0 ? `${item.title} ${existingCount + 1}` : item.title;
    addSection(title, item.type);
    toast.success(`Added ${title}`);
    onClose();
  };

  const handleAddCustom = (e) => {
    e.preventDefault();
    const title = customTitle.trim();
    if (!title) {
      toast.error('Enter a section title');
      return;
    }
    addSection(title, SECTION_TYPES.CUSTOM);
    toast.success(`Added ${title}`);
    setCustomTitle('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add section"
      description="Choose a structured format or create a custom rich-text section."
      size="xl"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-white/[0.07]">
          {PREDEFINED_SECTIONS.map((sec, idx) => {
            const IconComponent = sec.icon;
            return (
              <button
                key={sec.type}
                type="button"
                onClick={() => handleAddPredefined(sec)}
                className={`group flex items-start gap-3 py-4 px-3 text-left border-b border-white/[0.07] hover:bg-white/[0.03] transition-colors cursor-pointer ${
                  idx % 2 === 0 ? 'sm:border-r sm:pr-5' : 'sm:pl-5'
                }`}
              >
                <IconComponent
                  className="w-4 h-4 text-zinc-500 group-hover:text-[#D49A6A] shrink-0 mt-0.5 transition-colors"
                  strokeWidth={1.6}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[13px] font-medium text-zinc-100 group-hover:text-white">
                      {sec.title}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                      {sec.mode}
                    </span>
                  </div>
                  <p className="text-[12px] text-zinc-500 mt-0.5 leading-snug">
                    {sec.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div>
          <label className="block text-[10px] uppercase tracking-[0.14em] text-zinc-500 mb-2">
            Custom section (rich text)
          </label>
          <form onSubmit={handleAddCustom} className="flex items-center gap-2.5">
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g. Publications, Volunteer Work, Awards"
              className="flex-1 px-3 py-2 bg-[#090A0F] border border-white/[0.10] rounded-lg text-[13px] text-white placeholder-zinc-600 focus:outline-none focus:border-[#C88A58]/70 transition-colors"
            />
            <button
              type="submit"
              disabled={!customTitle.trim()}
              className={`${BUTTON_STYLES.primary} px-4 py-2 text-[12px] inline-flex items-center gap-1.5 shrink-0`}
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Add</span>
            </button>
          </form>
        </div>
      </div>
    </Modal>
  );
}
