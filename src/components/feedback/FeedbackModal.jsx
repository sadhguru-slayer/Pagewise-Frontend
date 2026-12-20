'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Star, Loader2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { feedbackApi } from '@/lib/api';
import { BUTTON_STYLES } from '@/lib/brand';

const CATEGORIES = [
  { id: 'pilot_feedback', label: 'Pilot' },
  { id: 'bug', label: 'Bug' },
  { id: 'feature_request', label: 'Idea' },
  { id: 'wiser_ai', label: 'Wiser AI' },
  { id: 'general', label: 'General' },
];

export default function FeedbackModal({
  isOpen,
  onClose,
  initialCategory = 'pilot_feedback',
  contextMetadata = {},
}) {
  const [mounted, setMounted] = useState(false);
  const [category, setCategory] = useState(initialCategory);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setCategory(initialCategory);
      setIsSuccess(false);
      setMessage('');
      setTitle('');
      setRating(0);
    }
  }, [isOpen, initialCategory]);

  useEffect(() => {
    if (!isOpen) return;
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = origOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !mounted) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!message || message.trim().length < 5) {
      toast.error('Please share at least a few words (5+ characters).');
      return;
    }

    try {
      setIsSubmitting(true);

      const metadata = {
        ...contextMetadata,
        path: typeof window !== 'undefined' ? window.location.pathname : '',
        referrer: typeof document !== 'undefined' ? document.referrer : '',
        screen:
          typeof window !== 'undefined'
            ? `${window.innerWidth}x${window.innerHeight}`
            : '',
        timestamp: new Date().toISOString(),
      };

      await feedbackApi.submit({
        category,
        rating: rating > 0 ? rating : null,
        title: title.trim() || null,
        message: message.trim(),
        email: null,
        metadata_json: metadata,
        website_hp: honeypot || null,
      });

      setIsSuccess(true);
      toast.success('Feedback received — thank you.');
      setTimeout(() => onClose(), 1400);
    } catch (err) {
      toast.error(err.message || 'Failed to submit feedback');
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="relative w-full max-w-md bg-[#0C0E14] border border-white/[0.09] rounded-xl shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)] overflow-hidden text-[#EDEDF2]">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="absolute top-5 right-5 p-1 text-zinc-500 hover:text-white rounded-md hover:bg-white/[0.04] transition-colors cursor-pointer"
          aria-label="Close feedback"
        >
          <X className="w-4 h-4" strokeWidth={1.6} />
        </button>

        {isSuccess ? (
          <div className="px-6 py-12 text-center space-y-2.5">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" strokeWidth={1.6} />
            <h3 className="font-display text-2xl font-normal text-white">Thank you</h3>
            <p className="text-[13px] text-zinc-400 max-w-xs mx-auto leading-relaxed">
              Your note went straight to the team building PageWise.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="px-6 pt-6 pb-4 border-b border-white/[0.07]">
              <h2 className="font-display text-[22px] font-normal text-white tracking-[-0.01em]">
                Share feedback
              </h2>
              <p className="text-[12px] text-zinc-400 mt-1">
                Found a layout quirk, bug, or idea? We read every note.
              </p>
            </div>

            <div className="px-6 py-5 space-y-5">
              {/* Quiet text chips */}
              <div>
                <label className="block text-[10px] uppercase tracking-[0.14em] text-zinc-500 mb-2">
                  Topic
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => {
                    const isSelected = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`px-3 py-1 rounded-md text-[12px] transition-colors cursor-pointer border ${
                          isSelected
                            ? 'bg-white/[0.07] text-white border-[#C88A58]/60 font-medium'
                            : 'bg-transparent text-zinc-400 border-white/[0.08] hover:text-zinc-200 hover:border-white/[0.15]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Rating */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                    Experience (optional)
                  </label>
                  {rating > 0 && (
                    <span className="text-[11px] font-mono tabular-nums text-[#D49A6A]">
                      {rating} / 5
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (hoverRating || rating) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star === rating ? 0 : star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-0.5 cursor-pointer transition-colors"
                        aria-label={`${star} star`}
                      >
                        <Star
                          className={`w-4 h-4 transition-colors ${
                            active
                              ? 'text-[#C88A58] fill-[#C88A58]'
                              : 'text-zinc-600 hover:text-zinc-400'
                          }`}
                          strokeWidth={1.6}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-[10px] uppercase tracking-[0.14em] text-zinc-500 mb-1.5">
                  Subject (optional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Export margins, ATS match..."
                  maxLength={120}
                  className="w-full px-3 py-2 rounded-lg bg-[#090A0F] border border-white/[0.10] text-[13px] text-white placeholder-zinc-600 focus:outline-none focus:border-[#C88A58]/70 transition-colors"
                />
              </div>

              {/* Message */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                    Details
                  </label>
                  <span className="text-[10px] font-mono tabular-nums text-zinc-600">
                    {message.length} / 5000
                  </span>
                </div>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what worked, what broke, or what felt awkward."
                  rows={4}
                  required
                  maxLength={5000}
                  className="w-full px-3 py-2 rounded-lg bg-[#090A0F] border border-white/[0.10] text-[13px] text-white placeholder-zinc-600 focus:outline-none focus:border-[#C88A58]/70 transition-colors resize-none leading-relaxed"
                />
              </div>

              {/* Honeypot */}
              <div
                style={{
                  position: 'absolute',
                  left: '-9999px',
                  top: '-9999px',
                  opacity: 0,
                  pointerEvents: 'none',
                }}
                aria-hidden="true"
                tabIndex={-1}
              >
                <label htmlFor="website_hp">Leave empty</label>
                <input
                  type="text"
                  id="website_hp"
                  name="website_hp"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-white/[0.07] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className={`${BUTTON_STYLES.ghost} px-3.5 py-2 text-[12px]`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || message.trim().length < 5}
                className={`${BUTTON_STYLES.primary} px-4 py-2 text-[12px] inline-flex items-center gap-1.5`}
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isSubmitting ? 'Sending…' : 'Send feedback'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
