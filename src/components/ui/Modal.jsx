'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, AlertCircle, Info, CheckCircle2 } from 'lucide-react';

const VARIANT_ICONS = {
  danger: AlertTriangle,
  warning: AlertCircle,
  info: Info,
  success: CheckCircle2,
  default: null,
};

const VARIANT_ICON_COLOR = {
  danger: 'text-rose-400',
  warning: 'text-amber-300',
  info: 'text-zinc-300',
  success: 'text-emerald-400',
  default: 'text-zinc-400',
};

const SIZE_CLASSES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
};

/**
 * Universal Modal Component — calm European editorial chrome matching Landing & Dashboard.
 * Mounts via React Portal directly into document.body.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  icon: CustomIcon,
  variant = 'default',
  size = 'md',
  hideCloseButton = false,
  closeOnBackdrop = true,
  closeOnEscape = true,
  footer,
  children,
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && closeOnEscape && onClose) {
        e.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeOnEscape, onClose]);

  if (!mounted || !isOpen) return null;

  const IconComponent = CustomIcon || VARIANT_ICONS[variant];
  const iconColor = VARIANT_ICON_COLOR[variant] || VARIANT_ICON_COLOR.default;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && closeOnBackdrop && onClose) {
      onClose();
    }
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm transition-opacity duration-150"
      style={{ isolation: 'isolate' }}
    >
      <div
        className={`w-full ${sizeClass} bg-[#0C0E14] border border-white/[0.09] rounded-xl shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col max-h-[90vh]`}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || IconComponent) && (
          <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-white/[0.07] shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                {IconComponent && (
                  <IconComponent
                    className={`w-4 h-4 shrink-0 ${iconColor}`}
                    strokeWidth={1.6}
                  />
                )}
                {title && (
                  <h3
                    id="modal-title"
                    className="font-display text-[22px] font-normal text-white tracking-[-0.01em] leading-snug truncate"
                  >
                    {title}
                  </h3>
                )}
              </div>
              {description && (
                <p className="text-[12px] text-zinc-400 mt-1 leading-relaxed">
                  {description}
                </p>
              )}
            </div>

            {!hideCloseButton && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="text-zinc-500 hover:text-white p-1 -mr-1 rounded-md hover:bg-white/[0.04] transition-colors cursor-pointer shrink-0"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" strokeWidth={1.6} />
              </button>
            )}
          </div>
        )}

        {children && (
          <div className="px-6 py-5 overflow-y-auto text-[13px] text-zinc-300 leading-relaxed flex-1">
            {children}
          </div>
        )}

        {footer && (
          <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-white/[0.07] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
