'use client';

import { useState, useEffect } from 'react';
import { Monitor, X } from 'lucide-react';

export default function MobileBlocker() {
  const [mounted, setMounted] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || dismissed) {
    return null;
  }

  return (
    <div
      id="pagewise-mobile-notice"
      className="md:hidden bg-[#12151f] border-b border-amber-500/25 px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-zinc-300 shrink-0"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Monitor className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="truncate">
          Mobile quick-edit mode — use desktop for fine A4 layout tuning.
        </span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="text-zinc-400 hover:text-white p-1 rounded cursor-pointer shrink-0"
        aria-label="Dismiss mobile notice"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
