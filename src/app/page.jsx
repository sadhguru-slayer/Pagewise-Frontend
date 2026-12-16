'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import { useAuth } from '@/lib/auth-context';
import { RESUME_TEMPLATES as builtInTemplates } from '@/lib/resume/templates';
import TemplateThumbnail from '@/components/resume-builder/TemplateThumbnail';
import { DEFAULT_PLANS } from '@/lib/plans';
import { paymentsApi, blogsApi } from '@/lib/api';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Clock } from 'lucide-react';

const FAQS = [
  {
    q: 'Is the export really free?',
    a: 'Yes. You can download a print-ready PDF, a 2x Retina PNG, or an HTML file without paying, and none of them carry a watermark.',
  },
  {
    q: 'Will the file match what I see in the editor?',
    a: 'Yes. The editor works on a real A4 page (210 × 297 mm) with margins you set yourself. The preview and the export use the same measurements, so line breaks and page breaks stay where you put them.',
  },
  {
    q: 'What does Wiser AI actually change?',
    a: 'It rewrites bullets to be clearer and more specific: stronger verbs, tighter scope, less filler. It will not invent numbers, employers, or job titles. You review every suggestion before it is applied.',
  },
  {
    q: 'Can I keep different versions for different jobs?',
    a: 'Yes. Keep one master resume with your full history, then create tailored copies for individual job descriptions. The original stays untouched.',
  },
];

const PAGE_POINTS = [
  {
    n: '01',
    title: 'Margins in millimetres',
    body: 'Set top, bottom, left and right margins to the millimetre. The preview uses the same numbers as the export, so nothing shifts when you download.',
  },
  {
    n: '02',
    title: 'Page breaks you can see',
    body: 'The editor paginates as you type. You will know a section spills onto page two before you send it, not after a recruiter opens it.',
  },
  {
    n: '03',
    title: 'Exports that match',
    body: 'Export a vector PDF, a 2x Retina PNG, or a self-contained HTML file. Text stays selectable, headings stay headings, and no file carries a watermark.',
  },
];

const MATCH_FOUND = ['Go', 'Kafka', 'Kubernetes', 'PostgreSQL'];
const MATCH_MISSING = ['Terraform', 'gRPC', 'On-call ownership'];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [openFaqIdx, setOpenFaqIdx] = useState(null);
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [latestBlogs, setLatestBlogs] = useState([]);

  useEffect(() => {
    // Fetch live public plans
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
            badgeColor:
              t.tier_key === 'pilot'
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : t.tier_key === 'pro_monthly'
                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                : 'bg-white/[0.04] text-zinc-400 border-white/[0.08]',
            popular: t.tier_key === 'pilot' || t.tier_key === 'pro_monthly',
            buttonText: t.tier_key === 'pilot' ? 'Claim Pilot Access' : 'Get Started',
            features: t.features || [],
          }));
          setPlans(formatted);
        }
      })
      .catch((err) => {
        console.warn('Falling back to static plans:', err);
      });

    // Fetch latest blog posts for visibility
    blogsApi
      .list({ page: 1, limit: 3 })
      .then((res) => {
        setLatestBlogs(res.items || []);
      })
      .catch((err) => {
        console.warn('Failed to load blog posts on landing:', err);
      });
  }, []);

  const primaryHref = isAuthenticated ? '/dashboard' : '/register';
  const primaryLabel = isAuthenticated ? 'Open your workspace' : 'Start writing — free';

  return (
    <div className="min-h-screen bg-[#090a0f] text-[#EDEDF2] flex flex-col font-sans selection:bg-[#C88A58]/30 selection:text-[#F3D5B5]">
      <SiteHeader activePage="home" />

      {/* ─── Hero ─── */}
      <section className="relative">
        <div
          className="pointer-events-none absolute inset-0 subtle-grid opacity-50"
          style={{
            maskImage: 'radial-gradient(ellipse at top, black, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(ellipse at top, black, transparent 72%)',
          }}
        />

        <div className="relative max-w-6xl mx-auto px-5 sm:px-6 pt-14 pb-16 lg:pt-24 lg:pb-24 grid lg:grid-cols-[1.02fr_0.98fr] gap-14 lg:gap-16 items-center">
          <div>
            <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-zinc-500">
              <span className="h-px w-8 bg-[#C88A58]" />
              Resume builder
            </div>

            <h1 className="mt-6 font-display text-[2.6rem] leading-[1.06] sm:text-6xl tracking-[-0.02em] text-white">
              Your resume should look the same on paper as it does on screen.
            </h1>

            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-zinc-400">
              PageWise is a resume editor built around the A4 page. Set your margins in
              millimetres, see where the page breaks before you export, and download a PDF,
              PNG, or HTML file that matches the preview.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={primaryHref}
                className="py-3 px-6 rounded-xl font-semibold text-sm bg-white text-zinc-950 hover:bg-zinc-200 transition-all inline-flex items-center gap-2 active:scale-[0.98]"
              >
                <span>{primaryLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/builder"
                className="py-3 px-5 rounded-xl font-medium text-sm text-zinc-300 hover:text-white hover:bg-white/[0.05] border border-white/[0.08] transition-all"
              >
                Open a sample page
              </Link>
            </div>

            <p className="mt-5 text-xs text-zinc-500">
              Free to write and export. No card, no watermark.
            </p>
          </div>
          {/* A4 sheet */}
          <div className="mx-auto w-full max-w-[380px]">
            <div className="relative bg-white text-zinc-900 rounded-[3px] px-8 py-9 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.85)]">
              <div className="pointer-events-none absolute inset-4 border border-dashed border-[#C88A58]/40 rounded-[2px]" />
              <span className="absolute left-4 top-4 -translate-y-1/2 bg-white px-1 text-[8px] font-mono text-[#B87A47]">
                16 mm
              </span>

              <div className="text-center pb-3 border-b border-zinc-300">
                <h2 className="font-display text-[19px] leading-none tracking-tight text-zinc-900">
                  Maya Iyer
                </h2>
                <p className="mt-1.5 text-[8px] text-zinc-500">
                  Bengaluru, India · maya.iyer@email.com · +91 98••• ••210
                </p>
              </div>

              <div className="mt-4">
                <h3 className="text-[8px] font-semibold uppercase tracking-[0.14em] text-zinc-800">
                  Experience
                </h3>
                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <span className="text-[9px] font-semibold text-zinc-900">
                    Senior Backend Engineer, Northwind
                  </span>
                  <span className="text-[7.5px] text-zinc-500 shrink-0">2022 — Present</span>
                </div>
                <ul className="mt-1 space-y-1 text-[8px] leading-[1.5] text-zinc-600">
                  <li>
                    Rebuilt the billing service in Go, cutting p95 response time from 640 ms to
                    180 ms.
                  </li>
                  <li>
                    Led the migration of 40+ services to a shared deployment pipeline, reducing
                    release time from hours to minutes.
                  </li>
                  <li>
                    Mentored four engineers and introduced a weekly design review for the platform
                    team.
                  </li>
                </ul>
              </div>

              <div className="mt-3.5">
                <h3 className="text-[8px] font-semibold uppercase tracking-[0.14em] text-zinc-800">
                  Skills
                </h3>
                <p className="mt-1 text-[8px] leading-[1.5] text-zinc-600">
                  Go, PostgreSQL, Kafka, Kubernetes, Terraform, TypeScript
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between text-[10px] font-mono text-zinc-500">
              <span>A4 · 210 × 297 mm</span>
              <span>PDF / PNG / HTML</span>
            </div>
          </div>

        </div>
      </section>
      {/* ─── The page ─── */}
      <section className="border-t border-white/[0.07]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-20 grid lg:grid-cols-[0.85fr_1.15fr] gap-12 lg:gap-20">
          <div className="lg:sticky lg:top-24 self-start">
            <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">The page</p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl leading-[1.15] tracking-[-0.01em] text-white">
              Built around the page, not around a template gallery.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">
              Most builders treat the page as an afterthought: you type into a web form and hope
              the download looks right. PageWise starts from the sheet of paper and works
              backwards.
            </p>
          </div>

          <div className="border-t border-white/[0.07]">
            {PAGE_POINTS.map((point) => (
              <div
                key={point.n}
                className="grid sm:grid-cols-[3rem_1fr] gap-3 sm:gap-6 py-7 border-b border-white/[0.07]"
              >
                <span className="font-mono text-[11px] text-[#C88A58] pt-1">{point.n}</span>
                <div>
                  <h3 className="text-base font-semibold text-white">{point.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{point.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* ─── Matching & Wiser ─── */}
      <section className="border-t border-white/[0.07]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-20 grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">Matching</p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl leading-[1.15] tracking-[-0.01em] text-white">
              Check the resume against the job before you apply.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400">
              Paste a job description and PageWise compares it with your resume: which required
              skills are present, which are missing, and where the wording could be tighter.
            </p>

            <ul className="mt-7 space-y-3 text-sm text-zinc-300">
              <li className="flex gap-3">
                <span className="mt-2 h-px w-4 shrink-0 bg-[#C88A58]" />
                <span>See the exact keywords a posting asks for, and where you already match.</span>
              </li>
              <li className="flex gap-3">
                <span className="mt-2 h-px w-4 shrink-0 bg-[#C88A58]" />
                <span>Rewrite weak bullets with Wiser, then accept or reject each change.</span>
              </li>
              <li className="flex gap-3">
                <span className="mt-2 h-px w-4 shrink-0 bg-[#C88A58]" />
                <span>Nothing is invented: no new numbers, employers, or job titles.</span>
              </li>
            </ul>

            <Link
              href="/features"
              className="mt-8 inline-flex items-center gap-1.5 text-sm text-[#D49A6A] hover:text-[#F3D5B5] transition-colors"
            >
              <span>How the matching works</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#0d0f16] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07]">
              <span className="text-xs font-medium text-zinc-200">
                Match against job description
              </span>
              <span className="text-[11px] font-mono text-[#D49A6A]">78%</span>
            </div>

            <div className="p-4 space-y-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  Found in your resume
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {MATCH_FOUND.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded border border-[#C88A58]/25 bg-[#C88A58]/10 px-2 py-0.5 text-[11px] text-[#E0B48C]"
                    >
                      <Check className="w-3 h-3" />
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  Missing from your resume
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {MATCH_MISSING.map((skill) => (
                    <span
                      key={skill}
                      className="rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[11px] text-zinc-400"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
                <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  Wiser suggestion
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                  “Led the migration of 40+ services…” → “Led migration of 40+ services to a
                  shared pipeline, cutting release time from hours to minutes.”
                </p>
                <p className="mt-2 text-[10px] text-zinc-500">No new numbers were added.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* ─── Templates ─── */}
      <section className="border-t border-white/[0.07]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-20">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">Templates</p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl leading-[1.15] tracking-[-0.01em] text-white">
                Four formats, each with a reason to exist.
              </h2>
            </div>
            <Link
              href={primaryHref}
              className="text-sm text-[#D49A6A] hover:text-[#F3D5B5] transition-colors inline-flex items-center gap-1.5"
            >
              <span>Browse all templates</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {builtInTemplates.slice(0, 4).map((tpl) => (
              <Link
                key={tpl.id}
                href={primaryHref}
                className="group rounded-2xl border border-white/[0.08] bg-[#0D0F17] hover:border-[#C88A58]/40 hover:bg-[#111420] p-4 flex flex-col justify-between transition-all"
              >
                <div>
                  <TemplateThumbnail template={tpl} heightClass="h-52" scale={0.28} className="mb-3.5" />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg text-white group-hover:text-[#F3D5B5] transition-colors">
                        {tpl.name}
                      </h3>
                      <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                        {tpl.category}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-[#D49A6A] transition-colors shrink-0 mt-1" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                    {tpl.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      {/* ─── Pricing ─── */}
      <section id="pricing" className="border-t border-white/[0.07]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-20">
          <div className="max-w-xl mb-12">
            <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">Pricing</p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl leading-[1.15] tracking-[-0.01em] text-white">
              Free to build and export. Paid only if you want more.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400">
              No trial countdown, no watermark on the free plan. Paid tiers add more resumes,
              more exports, and more Wiser analyses.
            </p>
          </div>

          <div
            className={`grid gap-5 items-stretch ${
              plans.length === 1
                ? 'max-w-md grid-cols-1'
                : plans.length === 2
                ? 'max-w-3xl grid-cols-1 md:grid-cols-2'
                : plans.length === 3
                ? 'max-w-5xl grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                : 'max-w-6xl grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {plans.map((plan) => {
              const isPilot = plan.id === 'pilot';
              const isPro = plan.id === 'pro_monthly';
              const isDayPass = plan.id === 'day_pass';
              const isHighlighted = isPilot || isPro;

              return (
                <div
                  key={plan.id}
                  className={`rounded-xl p-6 flex flex-col justify-between border transition-colors ${
                    isHighlighted
                      ? 'border-[#C88A58]/40 bg-[#0f1118]'
                      : 'border-white/[0.08] bg-[#0c0e14] hover:border-white/[0.16]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 min-h-[20px]">
                      <h3 className="text-base font-semibold text-white">{plan.name}</h3>
                      {plan.badge && (
                        <span
                          className={`text-[10px] uppercase tracking-[0.1em] px-2 py-0.5 rounded border ${
                            plan.badgeColor || 'bg-white/[0.04] text-zinc-400 border-white/[0.08]'
                          }`}
                        >
                          {plan.badge}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-zinc-400 min-h-[32px]">
                      {plan.tagline}
                    </p>

                    <div className="mt-5 flex items-baseline gap-1.5">
                      <span className="font-display text-4xl text-white tracking-tight">
                        {plan.price}
                      </span>
                      <span className="text-[11px] text-zinc-500">{plan.period}</span>
                    </div>

                    <ul className="mt-6 pt-5 border-t border-white/[0.07] space-y-2.5 text-xs text-zinc-300">
                      {plan.features.map((feat, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#C88A58] shrink-0 mt-0.5" />
                          <span className="leading-snug">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7">
                    <Link
                      href={primaryHref}
                      className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] ${
                        isHighlighted
                          ? 'bg-white text-zinc-950 hover:bg-zinc-200'
                          : isDayPass
                          ? 'bg-[#C88A58] text-white hover:bg-[#B87A47]'
                          : 'bg-white/[0.06] text-white hover:bg-white/[0.12] border border-white/[0.08]'
                      }`}
                    >
                      <span>{isAuthenticated ? 'Go to workspace' : plan.buttonText || 'Get started'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8">
            <Link
              href="/pricing"
              className="text-sm text-[#D49A6A] hover:text-[#F3D5B5] transition-colors inline-flex items-center gap-1.5"
            >
              <span>Compare plans and billing details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>
      {/* ─── Writing ─── */}
      {latestBlogs.length > 0 && (
        <section className="border-t border-white/[0.07]">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-20">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">Writing</p>
                <h2 className="mt-3 font-display text-3xl sm:text-4xl leading-[1.15] tracking-[-0.01em] text-white">
                  Notes on resumes, hiring, and ATS parsing.
                </h2>
              </div>
              <Link
                href="/blog"
                className="text-sm text-[#D49A6A] hover:text-[#F3D5B5] transition-colors inline-flex items-center gap-1.5"
              >
                <span>All articles</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {latestBlogs.map((b) => (
                <article key={b.id} className="group">
                  {b.cover_image_url && (
                    <Link href={`/blog/${b.slug}`} className="block">
                      <div className="aspect-[16/10] overflow-hidden rounded-lg bg-zinc-900 border border-white/[0.06]">
                        <img
                          src={b.cover_image_url}
                          alt={b.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      </div>
                    </Link>
                  )}

                  <div className="mt-4 flex items-center gap-2 text-[11px] text-zinc-500">
                    {b.tags?.[0] && <span className="text-[#D49A6A]">{b.tags[0]}</span>}
                    {b.tags?.[0] && <span className="text-zinc-700">·</span>}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {b.reading_time_minutes} min read
                    </span>
                  </div>

                  <Link href={`/blog/${b.slug}`}>
                    <h3 className="mt-2 font-display text-xl leading-snug text-white group-hover:text-[#F3D5B5] transition-colors">
                      {b.title}
                    </h3>
                  </Link>

                  <p className="mt-2 text-sm leading-relaxed text-zinc-400 line-clamp-2">
                    {b.summary}
                  </p>

                  <p className="mt-3 text-[11px] text-zinc-500">{b.author_name}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
      {/* ─── FAQ ─── */}
      <section className="border-t border-white/[0.07]">
        <div className="max-w-3xl mx-auto px-5 sm:px-6 py-20">
          <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">Questions</p>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl leading-[1.15] tracking-[-0.01em] text-white">
            The things people ask first.
          </h2>

          <div className="mt-10 border-t border-white/[0.07]">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.q} className="border-b border-white/[0.07]">
                  <button
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full py-5 flex items-start justify-between gap-6 text-left cursor-pointer group"
                    aria-expanded={isOpen}
                  >
                    <span className="text-sm font-medium text-zinc-100 group-hover:text-white transition-colors">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 mt-0.5 text-zinc-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#C88A58]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 pr-10 text-sm leading-relaxed text-zinc-400">{faq.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── Closing ─── */}
      <section className="border-t border-white/[0.07]">
        <div className="max-w-3xl mx-auto px-5 sm:px-6 py-24 text-center">
          <h2 className="font-display text-3xl sm:text-[2.75rem] leading-[1.12] tracking-[-0.01em] text-white">
            Start with a blank page. Keep the one you export.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-zinc-400 max-w-md mx-auto">
            Write it once, check it against the job, and download a file that looks the way it
            did on screen.
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              href={primaryHref}
              className="py-3 px-6 rounded-xl font-semibold text-sm bg-white text-zinc-950 hover:bg-zinc-200 transition-all inline-flex items-center gap-2 active:scale-[0.98]"
            >
              <span>{primaryLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <p className="mt-4 text-xs text-zinc-500">No card required.</p>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

