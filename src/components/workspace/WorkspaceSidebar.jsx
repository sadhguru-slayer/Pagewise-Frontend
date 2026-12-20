'use client';

import React from 'react';
import Link from 'next/link';
import {
  Home,
  FileText,
  Target,
  Palette,
  FileDown,
  BarChart3,
  Settings,
  MessageSquare,
  LogOut,
  Shield,
  ArrowUpRight,
} from 'lucide-react';
import { BrandLockup } from '@/lib/brand';
import { formatPlanLabel } from './helpers';

export default function WorkspaceSidebar({
  activeSection,
  onNavigate,
  user,
  onLogout,
  onOpenFeedback,
  onOpenPricing,
  planStatus,
  counts = {},
}) {
  const workspaceLinks = [
    { id: 'overview', label: 'Overview', icon: Home, href: '/dashboard' },
    { id: 'resumes', label: 'Resumes', icon: FileText, href: '/dashboard?tab=resumes', count: counts.resumes },
    { id: 'targets', label: 'Targets', icon: Target, href: '/dashboard?tab=targets', count: counts.targets },
    { id: 'templates', label: 'Templates', icon: Palette, href: '/dashboard?tab=templates' },
    { id: 'exports', label: 'Exports', icon: FileDown, href: '/dashboard?tab=exports' },
  ];

  const insightLinks = [
    { id: 'metrics', label: 'Metrics', icon: BarChart3, href: '/dashboard?tab=metrics' },
  ];

  const initial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';
  const planLabel = formatPlanLabel(planStatus);
  const exportsUsed = planStatus?.usage?.exports_used;
  const exportsLimit = planStatus?.limits?.exports;
  const quotaLine =
    exportsUsed !== undefined && exportsLimit !== undefined
      ? `${exportsUsed} / ${exportsLimit} exports`
      : null;

  const renderLink = ({ id, label, icon: Icon, href, count }) => {
    const isActive = activeSection === id;
    const sharedClass = `group relative w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-md text-[13px] transition-colors cursor-pointer ${
      isActive
        ? 'text-white bg-white/[0.05] font-medium'
        : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.03] font-normal'
    }`;

    const content = (
      <>
        {isActive && (
          <span
            className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-[#C88A58] rounded-full"
            aria-hidden="true"
          />
        )}
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon
            className={`w-[15px] h-[15px] shrink-0 transition-colors ${
              isActive ? 'text-zinc-100' : 'text-zinc-500 group-hover:text-zinc-300'
            }`}
            strokeWidth={1.6}
          />
          <span className="truncate">{label}</span>
        </span>
        {count !== undefined && count !== null && count > 0 && (
          <span className="text-[11px] font-mono tabular-nums text-zinc-600 group-hover:text-zinc-400">
            {count}
          </span>
        )}
      </>
    );

    if (onNavigate && href.startsWith('/dashboard')) {
      return (
        <button
          key={id}
          type="button"
          onClick={() => onNavigate(id)}
          className={sharedClass}
        >
          {content}
        </button>
      );
    }

    return (
      <Link key={id} href={href} className={sharedClass}>
        {content}
      </Link>
    );
  };

  const isSettingsActive = activeSection === 'settings';

  return (
    <aside className="hidden md:flex flex-col w-[224px] shrink-0 h-full overflow-hidden bg-[#08090D] border-r border-white/[0.06] select-none">
      {/* Brand */}
      <div className="px-5 h-16 flex items-center shrink-0">
        <Link href="/" className="group inline-flex items-center">
          <BrandLockup size={22} showTagline={false} showBadge={false} />
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2.5 py-2 overflow-y-auto space-y-6">
        <div className="space-y-0.5">
          <p className="px-3 pb-1.5 text-[10px] uppercase tracking-[0.16em] text-zinc-600 font-medium">
            Workspace
          </p>
          {workspaceLinks.map(renderLink)}
        </div>

        <div className="space-y-0.5">
          <p className="px-3 pb-1.5 text-[10px] uppercase tracking-[0.16em] text-zinc-600 font-medium">
            Insights
          </p>
          {insightLinks.map(renderLink)}
        </div>
      </nav>

      {/* Bottom Utility */}
      <div className="shrink-0 px-2.5 pb-4 pt-3 border-t border-white/[0.06] space-y-3">
        {/* Subtle Plan / Quota trigger */}
        <button
          type="button"
          onClick={onOpenPricing}
          className="w-full px-3 py-2 flex items-center justify-between text-left rounded-md hover:bg-white/[0.03] transition-colors cursor-pointer group"
        >
          <div className="min-w-0">
            <p className="text-[12px] text-zinc-300 group-hover:text-white font-medium truncate">
              {planLabel} plan
            </p>
            {quotaLine && (
              <p className="text-[11px] font-mono tabular-nums text-zinc-500 mt-0.5">
                {quotaLine}
              </p>
            )}
          </div>
          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-[#D49A6A] shrink-0 transition-colors" />
        </button>

        {/* Utility Links */}
        <div className="space-y-0.5">
          {user?.is_admin && (
            <Link
              href="/admin-290123-7234878"
              className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md text-[13px] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.03] transition-colors"
            >
              <Shield className="w-[15px] h-[15px] text-zinc-500" strokeWidth={1.6} />
              <span className="truncate">Admin</span>
            </Link>
          )}

          <Link
            href="/settings"
            className={`group relative w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md text-[13px] transition-colors ${
              isSettingsActive
                ? 'text-white bg-white/[0.05] font-medium'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.03]'
            }`}
          >
            {isSettingsActive && (
              <span
                className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-[#C88A58] rounded-full"
                aria-hidden="true"
              />
            )}
            <Settings
              className={`w-[15px] h-[15px] shrink-0 ${
                isSettingsActive ? 'text-zinc-100' : 'text-zinc-500 group-hover:text-zinc-300'
              }`}
              strokeWidth={1.6}
            />
            <span>Settings</span>
          </Link>

          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="group w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md text-[13px] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.03] transition-colors cursor-pointer text-left"
            >
              <MessageSquare className="w-[15px] h-[15px] text-zinc-500 group-hover:text-zinc-300" strokeWidth={1.6} />
              <span>Feedback</span>
            </button>
          )}
        </div>

        {/* User Row */}
        <div className="pt-2 border-t border-white/[0.06] flex items-center gap-2.5 px-2.5 py-1">
          <div className="w-6 h-6 rounded-full bg-zinc-200 text-zinc-950 flex items-center justify-center text-[11px] font-semibold shrink-0">
            {initial}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] text-zinc-200 font-medium truncate">
              {user?.name || 'Member'}
            </p>
            <p className="text-[10px] text-zinc-500 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            className="p-1 text-zinc-500 hover:text-rose-400 rounded transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </aside>
  );
}
