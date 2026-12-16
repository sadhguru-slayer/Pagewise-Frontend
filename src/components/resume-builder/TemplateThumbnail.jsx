'use client';

import React, { useMemo } from 'react';
import {
  A4_PX_WIDTH,
  buildResumeCss,
  renderResumeInnerHtml,
} from '@/lib/resume/renderDocument';

const SAMPLE_PREVIEW_HEADER = {
  name: 'Maya Iyer',
  title: 'Senior Backend Engineer',
  email: 'maya.iyer@example.com',
  phone: '+91 98201 44210',
  location: 'Bengaluru, India',
  linkedin: 'linkedin.com/in/mayaiyer',
  github: 'github.com/mayaiyer',
  website: 'mayaiyer.dev',
};

const SAMPLE_PREVIEW_SECTIONS = [
  {
    id: 'preview-summary',
    type: 'summary',
    title: 'Summary',
    visible: true,
    order: 0,
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Backend systems engineer with 6+ years building high-throughput distributed services in Go, Python, and Kafka. Reduced p95 API latency by 72% and led platform migrations across 40+ microservices.',
            },
          ],
        },
      ],
    },
  },
  {
    id: 'preview-experience',
    type: 'experience',
    title: 'Experience',
    visible: true,
    order: 1,
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'Senior Backend Engineer' },
            { type: 'text', text: ' — Northwind Cloud (2022 – Present)' },
          ],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: 'Rebuilt the real-time billing pipeline in Go & Kafka, cutting p95 latency from 640ms to 180ms at 12k req/s.',
                    },
                  ],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: 'Led migration of 40+ services to Kubernetes with automated canary rollouts, reducing release time by 65%.',
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'Software Engineer' },
            { type: 'text', text: ' — Apex Payments (2019 – 2022)' },
          ],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: 'Designed idempotent webhook delivery in Python & PostgreSQL, achieving 99.98% delivery reliability.',
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: 'preview-skills',
    type: 'skills',
    title: 'Skills',
    visible: true,
    order: 2,
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'Languages: ' },
            { type: 'text', text: 'Go, Python, TypeScript, SQL' },
          ],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'Infrastructure: ' },
            { type: 'text', text: 'Kubernetes, Kafka, PostgreSQL, Redis, Terraform, AWS' },
          ],
        },
      ],
    },
  },
  {
    id: 'preview-projects',
    type: 'projects',
    title: 'Projects',
    visible: true,
    order: 3,
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'Distributed Rate Limiter' },
            { type: 'text', text: ' — Go, Redis, Lua' },
          ],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: 'Built a token-bucket rate limiter supporting 50k RPS with sub-millisecond Redis Lua scripts.',
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: 'preview-education',
    type: 'education',
    title: 'Education',
    visible: true,
    order: 4,
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'B.Tech in Computer Science' },
            { type: 'text', text: ' — National Institute of Technology, Surathkal (2015 – 2019) · GPA: 8.9/10' },
          ],
        },
      ],
    },
  },
  {
    id: 'preview-certifications',
    type: 'certifications',
    title: 'Certifications',
    visible: true,
    order: 5,
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'AWS Certified Solutions Architect · Certified Kubernetes Administrator (CKA)' },
          ],
        },
      ],
    },
  },
];

/**
 * Renders a crisp, scaled-down live A4 miniature of any predefined or custom template.
 * Uses buildResumeCss + renderResumeInnerHtml directly (no iframe) so content is always visible.
 */
export default function TemplateThumbnail({
  template,
  heightClass = 'h-44',
  scale = 0.24,
  className = '',
}) {
  const { css, innerHtml } = useMemo(() => {
    const baseHeader = {
      ...SAMPLE_PREVIEW_HEADER,
      ...(template?.header_style_json || {}),
      ...(template?.header || {}),
    };
    const baseSettings = {
      ...(template?.settings_json || {}),
      ...(template?.settings || {}),
    };
    const baseSections =
      Array.isArray(template?.sections) && template.sections.length > 0
        ? template.sections
        : SAMPLE_PREVIEW_SECTIONS;

    return {
      css: buildResumeCss(baseSettings),
      innerHtml: renderResumeInnerHtml({
        header: baseHeader,
        sections: baseSections,
        settings: baseSettings,
      }),
    };
  }, [template]);

  const scaledWidthPx = Math.round(A4_PX_WIDTH * scale);

  return (
    <div
      className={`relative w-full ${heightClass} rounded-lg overflow-hidden bg-white border border-white/[0.08] shadow-inner select-none pointer-events-none flex justify-center ${className}`}
    >
      <div
        style={{
          width: `${scaledWidthPx}px`,
          height: '100%',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <div
          className="resume-page"
          style={{
            width: `${A4_PX_WIDTH}px`,
            minHeight: '1123px',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            pointerEvents: 'none',
            background: '#ffffff',
            color: '#111827',
          }}
          dangerouslySetInnerHTML={{ __html: innerHtml }}
        />
      </div>
    </div>
  );
}
