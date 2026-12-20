'use client';

import React from 'react';
import { X, Printer } from 'lucide-react';
import { BRAND_CONFIG, BrandLockup, BUTTON_STYLES } from '@/lib/brand';
import { StatusDot } from '@/components/workspace/Primitives';

export default function InvoiceModal({ isOpen, onClose, order, user }) {
  if (!isOpen || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  const invoiceDate = order.created_at
    ? new Date(order.created_at).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-IN');

  const invoiceTime = order.created_at
    ? new Date(order.created_at).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const isPaid = order.status === 'paid';
  const amountText = `₹${Number(order.amount_inr || 0).toLocaleString('en-IN')}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-xl bg-[#0C0E14] border border-white/[0.10] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Top bar (hidden when printing) */}
        <div className="px-6 py-3.5 border-b border-white/[0.07] flex items-center justify-between print:hidden">
          <span className="text-[12px] font-mono tabular-nums text-zinc-300">
            Invoice #{order.invoice_number || `INV-${order.id}`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className={`${BUTTON_STYLES.secondary} px-3 py-1.5 text-[12px] inline-flex items-center gap-1.5`}
            >
              <Printer className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-white rounded-md transition-colors cursor-pointer"
              aria-label="Close invoice"
            >
              <X className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        {/* Invoice body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-8 text-zinc-200 print:p-8 print:text-black print:bg-white">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-white/[0.07] print:border-zinc-300">
            <div>
              <BrandLockup size={24} showTagline={false} showBadge={false} />
              <div className="text-[11px] text-zinc-500 mt-3 font-mono space-y-0.5 print:text-zinc-600">
                <p>PageWise Studio</p>
                <p>{BRAND_CONFIG.supportEmail}</p>
                <p>Bengaluru, Karnataka, India</p>
              </div>
            </div>

            <div className="sm:text-right">
              <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 font-medium print:text-zinc-600">
                Receipt
              </p>
              <p className="font-mono text-[14px] font-medium text-white mt-1 print:text-black tabular-nums">
                {order.invoice_number || `INV-${order.id}`}
              </p>
              <p className="text-[11px] font-mono text-zinc-500 mt-1 print:text-zinc-600">
                {invoiceDate} {invoiceTime}
              </p>
              <div className="mt-2 sm:flex sm:justify-end">
                <StatusDot
                  tone={isPaid ? 'success' : 'danger'}
                  label={order.status ? order.status.toUpperCase() : 'PAID'}
                />
              </div>
            </div>
          </div>

          {/* Billed to & payment metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-[12px]">
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500 mb-2 print:text-zinc-600">
                Billed to
              </p>
              <p className="text-[13px] font-medium text-white print:text-black">
                {user?.name || 'Customer'}
              </p>
              <p className="text-zinc-400 print:text-zinc-600 mt-0.5">{user?.email}</p>
              <p className="text-[11px] font-mono text-zinc-500 mt-1 print:text-zinc-500">
                Account #{user?.id || order.user_id || '—'}
              </p>
            </div>

            <div className="space-y-1.5 font-mono text-[11px]">
              <p className="font-sans text-[10px] uppercase tracking-[0.14em] text-zinc-500 mb-2 print:text-zinc-600">
                Payment
              </p>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Gateway</span>
                <span className="text-zinc-200 print:text-zinc-800">Razorpay</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Order</span>
                <span className="text-zinc-300 print:text-zinc-800 truncate max-w-[160px]" title={order.order_id}>
                  {order.order_id || '—'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Payment</span>
                <span className="text-zinc-300 print:text-zinc-800 truncate max-w-[160px]" title={order.payment_id}>
                  {order.payment_id || '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Line items */}
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="border-y border-white/[0.08] text-[10px] uppercase tracking-[0.14em] text-zinc-500 print:border-zinc-300 print:text-zinc-600">
                <th className="py-2.5 pr-4 font-medium">Item</th>
                <th className="py-2.5 px-4 font-medium text-center">Duration</th>
                <th className="py-2.5 pl-4 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="border-b border-white/[0.08] print:border-zinc-300">
              <tr>
                <td className="py-4 pr-4">
                  <p className="text-[13px] font-medium text-white print:text-black">
                    {order.plan_name || order.plan_type}
                  </p>
                  <p className="text-[11px] text-zinc-500 print:text-zinc-600 mt-0.5">
                    PageWise Studio access, export engine &amp; Wiser AI evaluations
                  </p>
                </td>
                <td className="py-4 px-4 font-mono text-center text-zinc-400 print:text-zinc-700 whitespace-nowrap">
                  {order.duration_days
                    ? `${order.duration_days} days`
                    : order.billing_period_text || 'Active cycle'}
                </td>
                <td className="py-4 pl-4 font-mono tabular-nums text-right text-white print:text-black font-medium">
                  {amountText}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <p className="text-[11px] text-zinc-500 max-w-xs leading-relaxed print:text-zinc-600">
              All amounts are inclusive of applicable taxes. Generated automatically after gateway confirmation.
            </p>
            <div className="w-full sm:w-52 space-y-1.5 font-mono text-[12px] tabular-nums">
              <div className="flex justify-between text-zinc-400 print:text-zinc-600">
                <span>Subtotal</span>
                <span>{amountText}</span>
              </div>
              <div className="flex justify-between text-[14px] font-medium text-white print:text-black pt-2 border-t border-white/[0.08] print:border-zinc-300">
                <span>Total paid</span>
                <span>{amountText}</span>
              </div>
            </div>
          </div>

          <p className="pt-4 text-center text-[11px] text-zinc-500 border-t border-white/[0.06] print:border-zinc-200">
            Thank you for using PageWise Studio.
          </p>
        </div>
      </div>
    </div>
  );
}
