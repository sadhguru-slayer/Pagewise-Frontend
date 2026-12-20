'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/lib/auth-context';
import { BUTTON_STYLES } from '@/lib/brand';
import { authApi, paymentsApi } from '@/lib/api';
import PricingModal from '@/components/pricing/PricingModal';
import BillingHistoryCard from '@/components/billing/BillingHistoryCard';
import FeedbackModal from '@/components/feedback/FeedbackModal';
import WorkspaceShell from '@/components/workspace/WorkspaceShell';
import {
  PageHeader,
  UnderlineTabs,
  SettingsRow,
  HairlineMeter,
} from '@/components/workspace/Primitives';

const VALID_SETTINGS_TABS = ['profile', 'preferences', 'subscription', 'billing'];

function getAllowBoldPref(usr) {
  if (!usr?.preferences_json) return true;
  let prefs = usr.preferences_json;
  if (typeof prefs === 'string') {
    try {
      prefs = JSON.parse(prefs);
    } catch {
      return true;
    }
  }
  return prefs?.allow_bold_text !== false;
}

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('tab');

  const { user, logout, isAuthenticated, loading, refreshUser } = useAuth();

  const [activeTab, setActiveTab] = useState(
    VALID_SETTINGS_TABS.includes(requestedTab) ? requestedTab : 'profile'
  );

  useEffect(() => {
    if (requestedTab && VALID_SETTINGS_TABS.includes(requestedTab)) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    const url = tabId === 'profile' ? '/settings' : `/settings?tab=${tabId}`;
    router.push(url, { scroll: false });
  };

  // Preferences
  const [allowBoldText, setAllowBoldText] = useState(getAllowBoldPref(user));
  const [isUpdatingPrefs, setIsUpdatingPrefs] = useState(false);

  // Authenticated OTP password reset flow
  const [pwStage, setPwStage] = useState('INIT'); // 'INIT' | 'OTP_FORM' | 'NEW_PW_FORM'
  const [profileOtp, setProfileOtp] = useState('');
  const [profileResetToken, setProfileResetToken] = useState('');
  const [profileNewPassword, setProfileNewPassword] = useState('');
  const [profileConfirmPassword, setProfileConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwCountdown, setPwCountdown] = useState(0);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [planStatus, setPlanStatus] = useState(null);

  useEffect(() => {
    if (user) setAllowBoldText(getAllowBoldPref(user));
  }, [user]);

  useEffect(() => {
    if (!loading && !isAuthenticated) router.replace('/login');
  }, [loading, isAuthenticated, router]);

  useEffect(() => {
    if (pwCountdown <= 0) return;
    const timer = setTimeout(() => setPwCountdown(pwCountdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [pwCountdown]);

  const loadPlan = async () => {
    try {
      const res = await paymentsApi.getStatus();
      setPlanStatus(res);
    } catch (err) {
      console.warn('Failed to fetch plan in settings:', err);
    }
  };

  useEffect(() => {
    if (isAuthenticated) loadPlan();
  }, [isAuthenticated]);

  const handleToggleBoldPreference = async (newValue) => {
    setAllowBoldText(newValue);
    setIsUpdatingPrefs(true);
    try {
      await authApi.updatePreferences({ allowBoldText: newValue });
      if (refreshUser) await refreshUser();
      toast.success(
        newValue ? 'Bold emphasis enabled for AI output' : 'Plain-text AI output enabled'
      );
    } catch (err) {
      toast.error('Failed to update preferences: ' + err.message);
      setAllowBoldText(!newValue);
    } finally {
      setIsUpdatingPrefs(false);
    }
  };

  const handleRequestProfileOtp = async () => {
    setPwLoading(true);
    try {
      const res = await authApi.profileRequestResetOTP();
      toast.success(res?.message || 'Verification code sent to your email.');
      setPwStage('OTP_FORM');
      setPwCountdown(60);
    } catch (err) {
      toast.error(err.message || 'Failed to send verification code.');
    } finally {
      setPwLoading(false);
    }
  };

  const handleVerifyProfileOtp = async (e) => {
    e.preventDefault();
    const cleanOtp = profileOtp.trim();
    if (!cleanOtp || cleanOtp.length < 4) {
      toast.error('Enter the 6-digit verification code.');
      return;
    }

    setPwLoading(true);
    try {
      const res = await authApi.profileVerifyResetOTP(cleanOtp);
      if (!res?.reset_token) {
        throw new Error('Verification failed. Please re-enter the code.');
      }
      setProfileResetToken(res.reset_token);
      toast.success('Code verified. Set your new password.');
      setPwStage('NEW_PW_FORM');
    } catch (err) {
      toast.error(err.message || 'Invalid or expired code.');
    } finally {
      setPwLoading(false);
    }
  };

  const handleResetProfilePassword = async (e) => {
    e.preventDefault();
    if (!profileNewPassword || profileNewPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (profileNewPassword !== profileConfirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    setPwLoading(true);
    try {
      const res = await authApi.profileResetPassword(profileResetToken, profileNewPassword);
      toast.success(res?.message || 'Password updated.');
      handleCancelPasswordReset();
    } catch (err) {
      toast.error(err.message || 'Failed to update password.');
    } finally {
      setPwLoading(false);
    }
  };

  const handleCancelPasswordReset = () => {
    setPwStage('INIT');
    setProfileOtp('');
    setProfileResetToken('');
    setProfileNewPassword('');
    setProfileConfirmPassword('');
  };

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      })
    : 'Recently';

  const initial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';

  return (
    <WorkspaceShell
      activeSection="settings"
      user={user}
      onLogout={logout}
      onOpenFeedback={() => setFeedbackOpen(true)}
      onOpenPricing={() => setPricingOpen(true)}
      planStatus={planStatus}
    >
      <div className="space-y-8">
        <PageHeader
          title="Settings"
          subtitle="Account identity, AI typography preferences, plan quotas, and billing records."
        />

        <UnderlineTabs
          activeTab={activeTab}
          onChange={handleTabChange}
          tabs={[
            { id: 'profile', label: 'Profile & security' },
            { id: 'preferences', label: 'Preferences' },
            { id: 'subscription', label: 'Plan & quotas' },
            { id: 'billing', label: 'Billing' },
          ]}
        />

        {/* 1. Profile & Security */}
        {activeTab === 'profile' && (
          <div>
            <SettingsRow
              label="Account"
              description="Identity details associated with your PageWise workspace."
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-full bg-zinc-200 text-zinc-950 flex items-center justify-center text-[15px] font-semibold shrink-0">
                  {initial}
                </div>
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-white truncate">
                    {user?.name || 'Member'}
                  </p>
                  <p className="text-[13px] text-zinc-400 truncate mt-0.5">
                    {user?.email || '—'}
                  </p>
                  <p className="text-[11px] font-mono text-zinc-500 mt-1">
                    Member since {memberSince}
                  </p>
                </div>
              </div>
            </SettingsRow>

            <SettingsRow
              label="Password"
              description="Protected with a one-time email verification code."
            >
              {pwStage === 'INIT' && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-[13px] text-zinc-400 leading-relaxed max-w-md">
                    We&apos;ll send a 6-digit verification code to{' '}
                    <span className="text-zinc-200">{user?.email}</span> before updating your password.
                  </p>
                  <button
                    type="button"
                    onClick={handleRequestProfileOtp}
                    disabled={pwLoading}
                    className={`${BUTTON_STYLES.secondary} px-4 py-2 text-[12px] inline-flex items-center justify-center gap-2 shrink-0`}
                  >
                    {pwLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{pwLoading ? 'Sending…' : 'Send verification code'}</span>
                  </button>
                </div>
              )}

              {pwStage === 'OTP_FORM' && (
                <form onSubmit={handleVerifyProfileOtp} className="space-y-4 max-w-sm">
                  <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#D49A6A]">
                    Step 2 of 3 · Verify code
                  </p>
                  <p className="text-[12px] text-zinc-400">
                    Enter the 6-digit code sent to{' '}
                    <span className="text-zinc-200">{user?.email}</span>.
                  </p>
                  <input
                    type="text"
                    maxLength={8}
                    value={profileOtp}
                    onChange={(e) => setProfileOtp(e.target.value.replace(/\s+/g, ''))}
                    placeholder="123456"
                    required
                    autoFocus
                    className="w-full px-3.5 py-2.5 bg-[#0C0E14] border border-white/[0.10] rounded-lg text-[15px] tracking-[0.28em] font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-[#C88A58]/70 text-center"
                  />

                  <div className="flex items-center justify-between text-[12px]">
                    <button
                      type="button"
                      onClick={handleRequestProfileOtp}
                      disabled={pwLoading || pwCountdown > 0}
                      className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-[#D49A6A] disabled:opacity-45 cursor-pointer transition-colors"
                    >
                      <RefreshCw className={`w-3 h-3 ${pwLoading ? 'animate-spin' : ''}`} />
                      <span>
                        {pwCountdown > 0 ? `Resend in ${pwCountdown}s` : 'Resend code'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelPasswordReset}
                      className="text-zinc-500 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={pwLoading}
                    className={`${BUTTON_STYLES.primary} w-full py-2 text-[12px] inline-flex items-center justify-center gap-2`}
                  >
                    {pwLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{pwLoading ? 'Verifying…' : 'Verify code'}</span>
                  </button>
                </form>
              )}

              {pwStage === 'NEW_PW_FORM' && (
                <form onSubmit={handleResetProfilePassword} className="space-y-4 max-w-sm">
                  <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-emerald-400">
                    Step 3 of 3 · Code verified
                  </p>

                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1.5">
                      New password (min. 6 characters)
                    </label>
                    <input
                      type="password"
                      value={profileNewPassword}
                      onChange={(e) => setProfileNewPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      autoFocus
                      className="w-full px-3.5 py-2.5 bg-[#0C0E14] border border-white/[0.10] rounded-lg text-[13px] text-white placeholder-zinc-600 focus:outline-none focus:border-[#C88A58]/70"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1.5">
                      Confirm new password
                    </label>
                    <input
                      type="password"
                      value={profileConfirmPassword}
                      onChange={(e) => setProfileConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full px-3.5 py-2.5 bg-[#0C0E14] border border-white/[0.10] rounded-lg text-[13px] text-white placeholder-zinc-600 focus:outline-none focus:border-[#C88A58]/70"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={pwLoading}
                      className={`${BUTTON_STYLES.primary} px-4 py-2 text-[12px] inline-flex items-center gap-2`}
                    >
                      {pwLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{pwLoading ? 'Saving…' : 'Update password'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelPasswordReset}
                      className={`${BUTTON_STYLES.ghost} px-3 py-2 text-[12px]`}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </SettingsRow>

            <SettingsRow
              label="Delete account"
              description="Permanently remove your resumes, presets, and export archive."
              className="border-b-0"
            >
              {showDeleteConfirm ? (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      toast.error('Account deletion is locked during pilot release.');
                      setShowDeleteConfirm(false);
                    }}
                    className="px-3.5 py-2 rounded-lg text-[12px] font-medium bg-rose-500/90 hover:bg-rose-500 text-white cursor-pointer transition-colors"
                  >
                    Confirm deletion
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    className={`${BUTTON_STYLES.ghost} px-3 py-2 text-[12px]`}
                  >
                    Cancel
                  </button>
                  <span className="text-[11px] text-zinc-500">
                    Self-serve deletion is paused during the pilot.
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className={`${BUTTON_STYLES.dangerText} px-3 py-1.5 text-[12px] -ml-3`}
                >
                  Delete account…
                </button>
              )}
            </SettingsRow>
          </div>
        )}

        {/* 2. Preferences */}
        {activeTab === 'preferences' && (
          <div>
            <SettingsRow
              label="AI bold emphasis"
              description="Allow Wiser AI and PDF imports to emphasize key metrics and technologies with bold text."
            >
              <div className="space-y-4 max-w-lg">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[13px] text-zinc-200">
                    {allowBoldText ? 'Enabled (recommended)' : 'Disabled (plain text)'}
                  </span>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={allowBoldText}
                      onChange={(e) => handleToggleBoldPreference(e.target.checked)}
                      disabled={isUpdatingPrefs}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-zinc-800 rounded-full peer peer-checked:bg-[#C88A58] transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:after:translate-x-4" />
                  </label>
                </div>

                {/* Calm live typography sample */}
                <div className="pt-4 border-t border-white/[0.06]">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 mb-2">
                    Output preview
                  </p>
                  <p className="text-[13px] text-zinc-300 leading-relaxed">
                    {allowBoldText ? (
                      <>
                        Rebuilt the billing pipeline in <strong className="text-white font-semibold">Go &amp; Kafka</strong>, cutting p95 latency from <strong className="text-white font-semibold">640 ms to 180 ms</strong>.
                      </>
                    ) : (
                      'Rebuilt the billing pipeline in Go & Kafka, cutting p95 latency from 640 ms to 180 ms.'
                    )}
                  </p>
                </div>
              </div>
            </SettingsRow>

            <SettingsRow
              label="Formatting defaults"
              description="Built-in safeguards applied automatically on every export."
              className="border-b-0"
            >
              <div className="space-y-2 text-[12px] text-zinc-400 leading-relaxed max-w-lg">
                <p>
                  <span className="text-zinc-200 font-medium">A4 geometry:</span>{' '}
                  Margins and line wraps use identical millimeter measurements in preview and exported PDF.
                </p>
                <p>
                  <span className="text-zinc-200 font-medium">ATS tags:</span>{' '}
                  Skills and headings are emitted as selectable vector text compatible with standard parsers.
                </p>
              </div>
            </SettingsRow>
          </div>
        )}

        {/* 3. Plan & Quotas */}
        {activeTab === 'subscription' && (
          <div className="space-y-10">
            <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/[0.07]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#D49A6A] font-medium">
                  Active plan
                </p>
                <h2 className="font-display text-3xl text-white font-normal mt-1">
                  {planStatus?.plan_name || 'PageWise Free'}
                </h2>
                <p className="text-[12px] text-zinc-500 mt-1.5 font-mono tabular-nums">
                  {planStatus?.expires_at
                    ? `Active until ${new Date(planStatus.expires_at).toLocaleDateString()} (${Math.max(
                        0,
                        Math.ceil(
                          (new Date(planStatus.expires_at) - new Date()) /
                            (1000 * 60 * 60 * 24)
                        )
                      )} days left)`
                    : 'Free forever · Quotas reset each calendar month'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPricingOpen(true)}
                className={`${BUTTON_STYLES.primary} px-4 py-2 text-[12px] self-start sm:self-auto`}
              >
                {planStatus?.plan_type === 'pro_monthly' ? 'Manage plan' : 'Change plan'}
              </button>
            </section>

            <section className="max-w-2xl">
              <h3 className="text-[13px] font-medium text-zinc-200 mb-3">
                Current cycle allowances
              </h3>
              <div>
                <HairlineMeter
                  label="Resume workspaces"
                  used={planStatus?.usage?.active_resumes ?? 0}
                  limit={planStatus?.limits?.resumes ?? 1}
                  remaining={planStatus?.remaining?.resumes ?? 0}
                />
                <HairlineMeter
                  label="Exports"
                  used={planStatus?.usage?.exports_used ?? 0}
                  limit={planStatus?.limits?.exports ?? 1}
                  remaining={planStatus?.remaining?.exports ?? 0}
                />
                <HairlineMeter
                  label="Wiser Job Help (JD analyses)"
                  used={planStatus?.usage?.wiser_job_help_used ?? 0}
                  limit={planStatus?.limits?.wiser_job_help ?? 1}
                  remaining={planStatus?.remaining?.wiser_job_help ?? 0}
                />
                <HairlineMeter
                  label="Wiser ATS audits"
                  used={planStatus?.usage?.wiser_ats_used ?? 0}
                  limit={planStatus?.limits?.wiser_ats ?? 1}
                  remaining={planStatus?.remaining?.wiser_ats ?? 0}
                />
              </div>
            </section>
          </div>
        )}

        {/* 4. Billing & Invoices */}
        {activeTab === 'billing' && (
          <BillingHistoryCard user={user} onUpgradeClick={() => setPricingOpen(true)} />
        )}
      </div>

      <PricingModal
        isOpen={pricingOpen}
        onClose={() => setPricingOpen(false)}
        currentPlan={planStatus?.plan_type || 'free'}
        planStatus={planStatus}
        onNavigateUsage={() => router.push('/dashboard?tab=metrics')}
        onPlanUpdated={(newPlan) => {
          setPlanStatus(newPlan);
          loadPlan();
        }}
      />

      <FeedbackModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        initialCategory="pilot_feedback"
        contextMetadata={{ source: 'settings' }}
      />
    </WorkspaceShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090A0F] flex items-center justify-center text-zinc-500">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
