'use client';

import { useState, useEffect } from 'react';
import { Check, X, Loader2, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { paymentsApi } from '@/lib/api';
import { loadRazorpayScript } from '@/lib/razorpay';
import { useAuth } from '@/lib/auth-context';
import { BUTTON_STYLES } from '@/lib/brand';
import { UnderlineTabs, HairlineMeter } from '@/components/workspace/Primitives';

export const PLANS = [
  {
    id: 'free',
    name: 'PageWise Free',
    tagline: 'Essential resume building forever',
    price: '₹0',
    period: 'forever',
    badge: 'Free',
    buttonText: 'Current Free Tier',
    features: [
      '1 resume workspace',
      'Unlimited manual editing',
      '10 exports per calendar month',
      '1 Wiser AI evaluation (Job Help & ATS)',
      '1 standard customizable template',
      'Resume remains saved',
    ],
  },
  {
    id: 'day_pass',
    name: 'Wiser Day Pass',
    tagline: 'High speed power for urgent job applications',
    price: '₹49',
    period: 'one-time (24h)',
    badge: '24 Hours',
    buttonText: 'Get 24h Day Pass',
    popular: false,
    features: [
      '1 resume workspace',
      'Unlimited manual editing',
      '3 premium templates',
      '5 exports',
      '3 Wiser Job Help analyses',
      '3 Wiser ATS evaluations',
      'AI improvement suggestions & application',
    ],
  },
  {
    id: 'pro_monthly',
    name: 'PageWise Pro',
    tagline: 'The complete job-hunting toolkit',
    price: '₹199',
    period: '/ month',
    badge: 'Recommended',
    buttonText: 'Upgrade to Pro',
    popular: true,
    features: [
      '5 resume workspaces',
      'Unlimited manual editing',
      '30 exports',
      '15 Wiser Job Help analyses',
      '15 Wiser ATS evaluations',
      'All premium templates',
      'AI improvement suggestions & application',
      'Resume version management',
      'All export formats (PDF, PNG, HTML)',
    ],
  },
];

export default function PricingModal({
  isOpen,
  onClose,
  currentPlan = 'free',
  planStatus = null,
  onPlanUpdated = null,
  onNavigateUsage = null,
}) {
  const { user } = useAuth();
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [activeTab, setActiveTab] = useState('benefits'); // 'benefits' | 'plans'
  const [plansList, setPlansList] = useState(PLANS);

  useEffect(() => {
    if (!isOpen) return;
    paymentsApi
      .getPlans()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const formatted = data.map((t) => ({
            id: t.tier_key,
            name: t.name,
            tagline: t.tagline || '',
            price: t.discount_price_inr === 0 ? '₹0' : `₹${t.discount_price_inr}`,
            basePrice:
              t.base_price_inr > t.discount_price_inr ? `₹${t.base_price_inr}` : null,
            period:
              t.billing_period_text ||
              (t.tier_key === 'pro_monthly'
                ? '/ month'
                : t.tier_key === 'day_pass'
                ? 'one-time (24h)'
                : 'forever'),
            badge:
              t.badge ||
              (t.tier_key === 'pro_monthly'
                ? 'Recommended'
                : t.tier_key === 'day_pass'
                ? '24 Hours'
                : 'Free'),
            buttonText:
              t.tier_key === 'pro_monthly'
                ? 'Upgrade to Pro'
                : t.tier_key === 'day_pass'
                ? 'Get 24h Day Pass'
                : t.tier_key === 'pilot'
                ? 'Active Plan'
                : 'Free Tier',
            popular: t.tier_key === 'pro_monthly',
            features: t.features || [],
            is_archived: t.is_archived,
          }));
          setPlansList(formatted);
        }
      })
      .catch((err) => console.warn('Could not load dynamic plans, using fallback:', err));
  }, [isOpen]);

  if (!isOpen) return null;

  const isPilot = currentPlan === 'pilot' || planStatus?.plan_type === 'pilot';
  const planName =
    planStatus?.plan_name ||
    (isPilot
      ? 'PageWise Pilot'
      : currentPlan === 'pro_monthly'
      ? 'PageWise Pro'
      : currentPlan === 'day_pass'
      ? 'Wiser Day Pass'
      : 'PageWise Free');
  const limits = planStatus?.limits || {};
  const usage = planStatus?.usage || {};
  const remaining = planStatus?.remaining || {};

  const handleSubscribe = async (plan) => {
    if (plan.id === 'free' || plan.id === 'pilot') {
      toast(`You are currently on ${plan.name}.`);
      return;
    }

    try {
      setLoadingPlan(plan.id);
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        toast.error('Could not connect to Razorpay gateway. Check your connection.');
        setLoadingPlan(null);
        return;
      }

      const orderData = await paymentsApi.createOrder(plan.id);

      const options = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'PageWise Studio',
        description: `Upgrade to ${orderData.plan_name}`,
        order_id: orderData.order_id,
        prefill: {
          name: orderData.user_name || user?.name || '',
          email: orderData.user_email || user?.email || '',
        },
        theme: { color: '#C88A58' },
        handler: async function (response) {
          try {
            const verifyRes = await paymentsApi.verifyPayment({
              razorpay_order_id: response.razorpay_order_id || orderData.order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature || 'test_verified_sig',
            });

            toast.success(verifyRes.message || `Activated ${plan.name}`);
            if (onPlanUpdated) onPlanUpdated(verifyRes.plan_status);
            onClose();
          } catch (err) {
            toast.error(err.message || 'Payment verification failed');
          } finally {
            setLoadingPlan(null);
          }
        },
        modal: {
          ondismiss: function () {
            setLoadingPlan(null);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error(err.message || 'Could not initiate payment');
      setLoadingPlan(null);
    }
  };

  const visiblePlans = plansList.filter((p) => !p.is_archived);
  const onlyPilot = visiblePlans.length === 1 && visiblePlans[0].id === 'pilot';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl bg-[#0C0E14] border border-white/[0.10] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-zinc-500 font-medium">
              Plans &amp; billing
            </p>
            <h2 className="font-display text-2xl sm:text-3xl text-white font-normal mt-1">
              {activeTab === 'benefits' ? 'Your active plan' : 'Compare plans'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-md transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Underline Tabs */}
        <div className="px-6">
          <UnderlineTabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'benefits', label: 'Active plan' },
              { id: 'plans', label: 'Compare plans' },
            ]}
          />
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {activeTab === 'benefits' ? (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
                <div>
                  <h3 className="font-display text-2xl text-white font-normal">{planName}</h3>
                  <p className="text-[12px] text-zinc-400 mt-1">
                    {isPilot
                      ? '20 workspaces · 100 exports · 100 Wiser AI runs · All formats unlocked'
                      : currentPlan === 'pro_monthly'
                      ? '5 workspaces · 30 exports · 30 Wiser AI runs per cycle'
                      : currentPlan === 'day_pass'
                      ? '1 workspace · 5 exports · 6 Wiser AI runs (24h pass)'
                      : 'Essential resume building workspace · 10 exports/month'}
                  </p>
                  {planStatus?.expires_at && (
                    <p className="text-[11px] font-mono text-zinc-500 mt-1.5">
                      Valid until {new Date(planStatus.expires_at).toLocaleDateString()}
                    </p>
                  )}
                </div>

                {!isPilot && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('plans')}
                    className={`${BUTTON_STYLES.primary} px-4 py-2 text-[12px] inline-flex items-center gap-1.5 self-start sm:self-auto`}
                  >
                    <span>Change plan</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10">
                <HairlineMeter
                  label="Workspaces"
                  used={usage.active_resumes ?? 0}
                  limit={limits.resumes ?? 1}
                  remaining={remaining.resumes ?? 0}
                />
                <HairlineMeter
                  label="Exports"
                  used={usage.exports_used ?? 0}
                  limit={limits.exports ?? 1}
                  remaining={remaining.exports ?? 0}
                />
                <HairlineMeter
                  label="Wiser AI evaluations"
                  used={usage.wiser_ai_total_used ?? 0}
                  limit={limits.wiser_ai_combined ?? 1}
                  remaining={remaining.wiser_ai_combined ?? 0}
                />
                <HairlineMeter
                  label="Custom templates"
                  used={usage.custom_templates_count ?? 0}
                  limit={limits.custom_templates ?? 1}
                  remaining={remaining.custom_templates ?? 0}
                />
              </div>

              {onNavigateUsage && (
                <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-4">
                  <p className="text-[12px] text-zinc-500">
                    Need full period breakdowns and activity logs?
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateUsage();
                      onClose();
                    }}
                    className="text-[12px] text-[#D49A6A] hover:text-[#F3D5B5] transition-colors inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <span>Open Metrics</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {isPilot && (
                <p className="text-[12px] text-zinc-400 pb-4 border-b border-white/[0.07]">
                  <span className="text-[#D49A6A] font-medium">Early pilot active:</span>{' '}
                  All workspaces, exports, and Wiser AI evaluations are unlocked at no cost.
                </p>
              )}

              <div
                className={`grid gap-5 ${
                  onlyPilot ? 'max-w-md mx-auto' : 'grid-cols-1 md:grid-cols-3'
                }`}
              >
                {visiblePlans.map((plan) => {
                  const isCurrent =
                    currentPlan === plan.id || (isPilot && plan.id === 'pilot');
                  const isLoading = loadingPlan === plan.id;
                  const isHighlighted = plan.popular || plan.id === 'pilot';
                  const isFree = plan.id === 'free';
                  const isDayPass = plan.id === 'day_pass';

                  let buttonLabel = plan.buttonText;
                  let isDisabled = isCurrent || isLoading;
                  if (isCurrent || plan.id === 'pilot') {
                    buttonLabel = 'Current plan';
                    isDisabled = true;
                  } else if (isFree) {
                    buttonLabel = 'Free forever';
                    isDisabled = true;
                  } else if (isDayPass && currentPlan === 'pro_monthly') {
                    buttonLabel = 'Included in Pro';
                    isDisabled = true;
                  }

                  return (
                    <div
                      key={plan.id}
                      className={`rounded-lg p-5 flex flex-col justify-between border transition-colors ${
                        isHighlighted
                          ? 'bg-[#0F1118] border-[#C88A58]/45'
                          : 'bg-transparent border-white/[0.08] hover:border-white/[0.15]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 min-h-[18px]">
                          <span
                            className={`text-[10px] font-mono uppercase tracking-[0.12em] ${
                              isHighlighted ? 'text-[#D49A6A]' : 'text-zinc-500'
                            }`}
                          >
                            {plan.badge}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] font-mono text-zinc-400">Active</span>
                          )}
                        </div>

                        <h3 className="text-[16px] font-medium text-white mt-2">
                          {plan.name}
                        </h3>
                        <p className="text-[12px] text-zinc-500 mt-1 min-h-[32px] leading-snug">
                          {plan.tagline}
                        </p>

                        <div className="mt-4 flex items-baseline gap-1.5">
                          <span className="font-display text-3xl text-white tabular-nums">
                            {plan.price}
                          </span>
                          {plan.basePrice && (
                            <span className="text-[12px] line-through text-zinc-600 font-mono">
                              {plan.basePrice}
                            </span>
                          )}
                          <span className="text-[11px] text-zinc-500 font-mono">
                            {plan.period}
                          </span>
                        </div>

                        <ul className="mt-5 pt-4 border-t border-white/[0.07] space-y-2 text-[12px] text-zinc-300">
                          {plan.features.map((feat, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <Check
                                className="w-3.5 h-3.5 text-[#C88A58] shrink-0 mt-0.5"
                                strokeWidth={2}
                              />
                              <span className="leading-snug">{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-6">
                        <button
                          type="button"
                          disabled={isDisabled}
                          onClick={() => handleSubscribe(plan)}
                          className={`w-full py-2 px-3 rounded-lg text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            isDisabled
                              ? 'bg-white/[0.03] text-zinc-500 border border-white/[0.06] cursor-not-allowed'
                              : isHighlighted
                              ? BUTTON_STYLES.primary
                              : BUTTON_STYLES.secondary
                          }`}
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Processing…</span>
                            </>
                          ) : (
                            <span>{buttonLabel}</span>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/[0.07] flex items-center justify-between text-[11px] text-zinc-500">
          <span>Encrypted Razorpay checkout · Instant quota activation</span>
          <span className="hidden sm:inline font-mono">No hidden fees</span>
        </div>
      </div>
    </div>
  );
}
