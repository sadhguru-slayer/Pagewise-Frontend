"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { useResumeStore } from "@/lib/resume/store";

const inputClass =
  "bg-[#090A0F] border border-white/[0.09] text-zinc-100 rounded-lg px-2.5 py-1.5 text-[12px] w-full focus:outline-none focus:border-[#C88A58]/70 transition-colors";

const invalidInputClass =
  "bg-[#090A0F] border border-rose-500/70 text-zinc-100 rounded-lg px-2.5 py-1.5 text-[12px] w-full focus:outline-none focus:border-rose-500 transition-colors";

function isValidUrl(value) {
  if (!value) return true; // empty is OK until filled
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export default function LinkManager({ sectionId }) {
  const sections = useResumeStore((s) => s.sections);
  const addLink = useResumeStore((s) => s.addLink);
  const updateLink = useResumeStore((s) => s.updateLink);
  const removeLink = useResumeStore((s) => s.removeLink);

  const section = sections.find((s) => s.id === sectionId);
  const links = section?.links ?? [];

  // Track which link URLs have been blurred and found invalid
  const [invalidUrls, setInvalidUrls] = useState({});

  const handleUrlBlur = (linkId, value) => {
    setInvalidUrls((prev) => ({
      ...prev,
      [linkId]: !isValidUrl(value),
    }));
  };

  const handleAdd = () => {
    addLink(sectionId, { label: "Link", url: "" });
  };

  if (!section) {
    return null;
  }

  return (
    <div className="pt-4 border-t border-white/[0.07] space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 font-medium">
          Section links
        </h3>
        <span className="text-[10px] font-mono text-zinc-600 truncate max-w-[140px]">
          {section.title}
        </span>
      </div>

      {links.length === 0 && (
        <p className="text-[12px] text-zinc-600">No links added yet.</p>
      )}

      <div className="space-y-2">
        {links.map((link) => (
          <div
            key={link.id}
            className="flex items-start gap-2 pb-2 border-b border-white/[0.05] last:border-b-0"
          >
            <div className="flex-1 space-y-1.5 min-w-0">
              <input
                type="text"
                className={inputClass}
                value={link.label ?? ""}
                onChange={(e) =>
                  updateLink(sectionId, link.id, { label: e.target.value })
                }
                placeholder="Label"
              />
              <input
                type="text"
                className={
                  invalidUrls[link.id] ? invalidInputClass : inputClass
                }
                value={link.url ?? ""}
                onChange={(e) =>
                  updateLink(sectionId, link.id, { url: e.target.value })
                }
                onBlur={(e) => handleUrlBlur(link.id, e.target.value)}
                placeholder="https://..."
              />
              {invalidUrls[link.id] && (
                <p className="text-[11px] text-rose-400">Invalid URL</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeLink(sectionId, link.id)}
              className="mt-1 p-1 rounded text-zinc-500 hover:text-rose-400 transition-colors shrink-0 cursor-pointer"
              title="Remove link"
            >
              <X size={13} strokeWidth={1.6} />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={handleAdd}
        className="flex items-center gap-1.5 text-[12px] text-zinc-400 hover:text-white border border-white/[0.10] hover:border-white/[0.18] rounded-lg px-3 py-1.5 transition-colors w-full justify-center bg-transparent cursor-pointer"
      >
        <Plus size={13} strokeWidth={1.6} />
        <span>Add link</span>
      </button>
    </div>
  );
}
