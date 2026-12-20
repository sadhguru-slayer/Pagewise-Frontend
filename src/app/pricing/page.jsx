'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import { DEFAULT_PLANS } from '@/lib/plans';
import { paymentsApi } from '@/lib/api';
import { Check, ArrowRight, ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'Is vector PDF, PNG, and HTML export really free?',
    a: 'Yes. You can draft your complete resume, format it with our calibrated templates, and export high-resolution vector A4 PDFs, 2x Retina PNGs, and HTML files without entering credit card details or encountering watermarks.',
  },
  {
    q: 'What is the Wiser Day Pass?',
    a: 'The Day Pass (₹49 for 24 hours) is designed for candidates with an immediate application deadline who need quick ATS evaluations and a few tailored exports without committing to an ongoing subscription.',
  },
  {
    q: 'Can I cancel or change my plan anytime?',
    a: 'Yes. All subscriptions can be managed from your account settings with instant effect. There are no lock-in contracts or cancellation penalties.',
  },
  {
    q: 'Will you ever hold my resume hostage?',
    a: 'Never. Your data remains yours. Even if your subscription lapses, all previously created resumes remain safely saved in your account and can be viewed or exported under the Free tier.',
  },
];

export default function PricingPage() {
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [openFaqIdx, setOpenFaqIdx] = useState(null);

  useEffect(() => {
    paymentsApi
      .getPublicPlans()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const formatted = data.map((t) => ({
            id: t.tier_key,
            name: t.name,
            tagline: t.tagline || '',
            price: t.discount_price_inr === 0 ? '₹0' : `₹${t.discount_price_inr}`,
            period:
              t.billing_period_text ||
              (t.duration_days ? `for ${t.duration_days} days` : 'forever'),
            badge: t.badge || '',
            popular: t.tier_key === 'pro_monthly',
            buttonText:
              t.tier_key === 'pro_monthly'
                ? 'Upgrade to Pro'
                : t.tier_key === 'day_pass'
                ? 'Get 24h Day Pass'
                : 'Start Free',
            features: t.features || [],
          }));
          setPlans(formatted);
        }
      })
      .catch((err) => {
        console.warn('Falling back to static plans:', err);
      });
  }, []);

  return (
    <div className="min-h-screen bg-[#090A0F] text-[#EDEDF2] flex flex-col font-sans selection:bg-[#C88A58]/25 selection:text-[#F3D5B5]">
      <SiteHeader activePage="pricing" />

      {/* Hero */}
      <section className="pt-20 pb-16 px-5 sm:px-6 text-center max-w-3xl mx-auto">
        <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">Pricing</p>
        <h1 className="mt-4 font-display text-4xl sm:text-6xl font-normal text-white tracking-[-0.02em] leading-[1.08]">
          Simple, honest pricing. Zero checkout traps.
        </h1>
        <p className="mt-5 text-[15px] text-zinc-400 max-w-xl mx-auto leading-relaxed">
          No surprise paywalls when clicking download. Start free forever or unlock more workspaces, exports, and Wiser ATS evaluations.
        </p>
      </section>

      {/* Pricing Columns */}
      <section className="max-w-5xl mx-auto px-5 sm:px-6 pb-20 w-full">
        <div
          className={`grid gap-6 items-stretch ${
            plans.length === 1
              ? 'max-w-md mx-auto grid-cols-1'
              : plans.length === 2
              ? 'max-w-3xl mx-auto grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-3'
          }`}
        >
          {plans.map((plan) => {
            const isHighlighted = plan.popular || plan.id === 'pilot';

            return (
              <div
                key={plan.id}
                className={`rounded-xl p-6 flex flex-col justify-between border transition-colors ${
                  isHighlighted
                    ? 'bg-[#0E1016] border-[#C88A58]/45'
                    : 'bg-[#0C0E14] border-white/[0.08] hover:border-white/[0.15]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 min-h-[20px]">
                    <h2 className="text-[15px] font-medium text-white">{plan.name}</h2>
                    {plan.badge && (
                      <span
                        className={`text-[10px] uppercase tracking-[0.12em] font-mono ${
                          isHighlighted ? 'text-[#D49A6A]' : 'text-zinc-500'
                        }`}
                      >
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <p className="text-[12px] text-zinc-400 mt-1.5 min-h-[34px] leading-relaxed">
                    {plan.tagline}
                  </p>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl text-white tracking-tight tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-[11px] text-zinc-500 font-mono">{plan.period}</span>
                  </div>

                  <ul className="mt-6 pt-5 border-t border-white/[0.07] space-y-2.5 text-[12px] text-zinc-300">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#C88A58] shrink-0 mt-0.5" strokeWidth={2} />
                        <span className="leading-snug">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8">
                  <Link
                    href="/register"
                    className={`w-full py-2.5 px-4 rounded-lg text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                      isHighlighted
                        ? 'bg-white text-zinc-950 hover:bg-zinc-200'
                        : 'bg-transparent hover:bg-white/[0.05] text-zinc-200 border border-white/[0.10]'
                    }`}
                  >
                    <span>{plan.buttonText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quiet Pledge */}
        <div className="mt-12 pt-8 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-white">No-watermark pledge</p>
            <p className="text-[12px] text-zinc-400 mt-1 max-w-xl leading-relaxed">
              Every exported PDF, PNG, and HTML resume is unbranded and ready for recruiters — on free and paid plans alike.
            </p>
          </div>
          <Link
            href="/register"
            className="text-[12px] text-[#D49A6A] hover:text-[#F3D5B5] transition-colors shrink-0 inline-flex items-center gap-1"
          >
            <span>Start free</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Hairline FAQ */}
      <section className="border-t border-white/[0.07] w-full">
        <div className="max-w-3xl mx-auto px-5 sm:px-6 py-20">
          <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">Questions</p>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl text-white font-normal tracking-[-0.01em]">
            Billing and exports.
          </h2>

          <div className="mt-10 border-t border-white/[0.07]">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.q} className="border-b border-white/[0.07]">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full py-5 flex items-start justify-between gap-6 text-left cursor-pointer group"
                    aria-expanded={isOpen}
                  >
                    <span className="text-[14px] font-medium text-zinc-100 group-hover:text-white transition-colors">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 mt-0.5 text-zinc-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#C88A58]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 pr-10 text-[13px] leading-relaxed text-zinc-400">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
