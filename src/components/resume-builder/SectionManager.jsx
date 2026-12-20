'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useResumeStore } from '@/lib/resume/store';
import SectionListItem from './SectionListItem';
import AddSectionModal from './AddSectionModal';

export default function SectionManager() {
  const sections = useResumeStore((s) => s.sections);
  const addSection = useResumeStore((s) => s.addSection);
  const reorderSections = useResumeStore((s) => s.reorderSections);
  const activeSectionId = useResumeStore((s) => s.activeSectionId);
  const setActiveSectionId = useResumeStore((s) => s.setActiveSectionId);
  const deleteSection = useResumeStore((s) => s.deleteSection);
  const renameSection = useResumeStore((s) => s.renameSection);
  const toggleSectionVisibility = useResumeStore((s) => s.toggleSectionVisibility);

  const [newSectionTitle, setNewSectionTitle] = useState('');

  const sortedSections = [...sections].sort((a, b) => a.order - b.order);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor),
  );

  function handleDragEnd(event) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const fromIndex = sortedSections.findIndex((s) => s.id === active.id);
    const toIndex = sortedSections.findIndex((s) => s.id === over.id);

    if (fromIndex !== -1 && toIndex !== -1) {
      reorderSections(fromIndex, toIndex);
    }
  }

  function handleAddSection() {
    const title = newSectionTitle.trim();
    if (!title) return;
    addSection(title);
    setNewSectionTitle('');
  }

  function handleInputKeyDown(e) {
    if (e.key === 'Enter') handleAddSection();
  }

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  return (
    <div className="flex flex-col">
      <div className="px-3.5 py-2.5 flex items-center justify-between shrink-0">
        <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 font-medium">
          Sections
        </span>
        <span className="text-[11px] text-zinc-600 font-mono tabular-nums">
          {sections.length}
        </span>
      </div>

      <div className="px-2 pb-2 space-y-0.5">
        {sortedSections.length === 0 ? (
          <p className="text-[12px] text-zinc-500 text-center py-4 px-3">
            No sections yet. Add one below.
          </p>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={sortedSections.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              {sortedSections.map((section) => (
                <SectionListItem
                  key={section.id}
                  section={section}
                  isActive={activeSectionId === section.id}
                  onSelect={(id) => setActiveSectionId(id)}
                  onDelete={(id) => deleteSection(id)}
                  onRename={(id, title) => renameSection(id, title)}
                  onToggleVisibility={(id) => toggleSectionVisibility(id)}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>

      <div className="px-3 pb-3 pt-1 shrink-0">
        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="w-full h-8 px-3 rounded-lg bg-transparent hover:bg-white/[0.04] text-zinc-300 hover:text-white border border-white/[0.10] font-medium text-[12px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.6} />
          <span>Add section</span>
        </button>
      </div>

      <AddSectionModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />
    </div>
  );
}
