'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Menu,
  X,
  Home,
  FileText,
  Target,
  Palette,
  FileDown,
  BarChart3,
  Settings,
  MessageSquare,
  LogOut,
  ArrowUpRight,
} from 'lucide-react';
import { BrandLockup } from '@/lib/brand';
import WorkspaceSidebar from './WorkspaceSidebar';
import { formatPlanLabel } from './helpers';

export default function WorkspaceShell({
  activeSection,
  onNavigate,
  user,
  onLogout,
  onOpenFeedback,
  onOpenPricing,
  planStatus,
  counts = {},
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const mobileLinks = [
    { id: 'overview', label: 'Overview', icon: Home, href: '/dashboard' },
    { id: 'resumes', label: 'Resumes', icon: FileText, href: '/dashboard?tab=resumes', count: counts.resumes },
    { id: 'targets', label: 'Targets', icon: Target, href: '/dashboard?tab=targets', count: counts.targets },
    { id: 'templates', label: 'Templates', icon: Palette, href: '/dashboard?tab=templates' },
    { id: 'exports', label: 'Exports', icon: FileDown, href: '/dashboard?tab=exports' },
    { id: 'metrics', label: 'Metrics', icon: BarChart3, href: '/dashboard?tab=metrics' },
  ];

  const handleMobileNav = (id) => {
    setMobileOpen(false);
    if (onNavigate) onNavigate(id);
  };

  return (
    <div className="h-screen w-full bg-[#090A0F] text-[#EDEDF2] flex font-sans overflow-hidden selection:bg-[#C88A58]/25 selection:text-[#F3D5B5]">
      <WorkspaceSidebar
        activeSection={activeSection}
        onNavigate={onNavigate}
        user={user}
        onLogout={onLogout}
        onOpenFeedback={onOpenFeedback}
        onOpenPricing={onOpenPricing}
        planStatus={planStatus}
        counts={counts}
      />

      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="md:hidden flex items-center justify-between px-4 h-14 shrink-0 border-b border-white/[0.06] bg-[#090A0F]/95 backdrop-blur-sm sticky top-0 z-40">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="p-1.5 -ml-1 text-zinc-400 hover:text-white rounded-md transition-colors cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" strokeWidth={1.6} />
            </button>
            <Link href="/">
              <BrandLockup size={20} showBadge={false} />
            </Link>
          </div>
          <Link
            href="/settings"
            className="p-1.5 text-zinc-400 hover:text-white rounded-md transition-colors"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" strokeWidth={1.6} />
          </Link>
        </header>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative w-72 max-w-[82vw] bg-[#08090D] border-r border-white/[0.07] h-full flex flex-col px-3 py-4 z-10">
              <div className="flex items-center justify-between px-2 pb-4 border-b border-white/[0.06]">
                <BrandLockup size={22} showBadge={false} />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 text-zinc-400 hover:text-white rounded-md cursor-pointer"
                  aria-label="Close navigation menu"
                >
                  <X className="w-4 h-4" strokeWidth={1.6} />
                </button>
              </div>

              <nav className="flex-1 py-4 space-y-0.5 overflow-y-auto">
                {mobileLinks.map(({ id, label, icon: Icon, href, count }) => {
                  const isActive = activeSection === id;
                  const cls = `relative w-full flex items-center justify-between px-3 py-2 rounded-md text-[13px] transition-colors ${
                    isActive
                      ? 'text-white bg-white/[0.05] font-medium'
                      : 'text-zinc-400 hover:text-white'
                  }`;
                  const inner = (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-[#C88A58] rounded-full" />
                      )}
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" strokeWidth={1.6} />
                        <span>{label}</span>
                      </span>
                      {count > 0 && (
                        <span className="text-[11px] font-mono tabular-nums text-zinc-600">
                          {count}
                        </span>
                      )}
                    </>
                  );

                  if (onNavigate) {
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleMobileNav(id)}
                        className={cls}
                      >
                        {inner}
                      </button>
                    );
                  }

                  return (
                    <Link
                      key={id}
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      className={cls}
                    >
                      {inner}
                    </Link>
                  );
                })}
              </nav>

              <div className="pt-3 border-t border-white/[0.06] space-y-1">
                {onOpenPricing && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenPricing();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 text-[13px] text-zinc-300 hover:text-white rounded-md"
                  >
                    <span>{formatPlanLabel(planStatus)} plan</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" />
                  </button>
                )}
                <Link
                  href="/settings"
                  onClick={() => setMobileOpen(false)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-zinc-400 hover:text-white rounded-md"
                >
                  <Settings className="w-4 h-4" strokeWidth={1.6} />
                  <span>Settings</span>
                </Link>
                {onOpenFeedback && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenFeedback();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-zinc-400 hover:text-white rounded-md text-left"
                  >
                    <MessageSquare className="w-4 h-4" strokeWidth={1.6} />
                    <span>Feedback</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-zinc-500 hover:text-rose-400 rounded-md text-left"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.6} />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Editorial Scroll Canvas */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden px-5 py-7 sm:px-10 sm:py-10">
          <div className="max-w-[1040px] w-full mx-auto pb-20 md:pb-12">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
