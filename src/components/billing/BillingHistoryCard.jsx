'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Loader2, Receipt } from 'lucide-react';
import { paymentsApi } from '@/lib/api';
import { BUTTON_STYLES } from '@/lib/brand';
import { StatusDot, EmptyState } from '@/components/workspace/Primitives';
import InvoiceModal from './InvoiceModal';

export default function BillingHistoryCard({ user, onUpgradeClick }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const data = await paymentsApi.getHistory();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load billing history:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4 pb-4 border-b border-white/[0.07]">
        <div>
          <h2 className="text-[13px] font-medium text-zinc-100">Invoices &amp; receipts</h2>
          <p className="text-[12px] text-zinc-500 mt-0.5">
            Printable tax receipts for PageWise Studio purchases.
          </p>
        </div>

        <button
          type="button"
          onClick={loadHistory}
          disabled={loading}
          className={`${BUTTON_STYLES.ghost} px-2.5 py-1.5 text-[12px] inline-flex items-center gap-1.5`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.6} />
          <span>Refresh</span>
        </button>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-zinc-500" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No invoices yet"
          description="You're currently on the free plan. When you upgrade to PageWise Pro or purchase a Day Pass, your receipts will appear here."
          action={
            onUpgradeClick && (
              <button
                type="button"
                onClick={onUpgradeClick}
                className={`${BUTTON_STYLES.secondary} px-4 py-2 text-[12px]`}
              >
                Explore plans
              </button>
            )
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.07] text-[10px] uppercase tracking-[0.14em] text-zinc-500 font-medium">
                <th className="py-3 pr-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Invoice</th>
                <th className="py-3 px-4 font-medium">Plan</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Reference</th>
                <th className="py-3 pl-4 font-medium text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {orders.map((o) => {
                const isPaid = o.status === 'paid';
                const isFailed = o.status === 'failed';
                const dateStr = o.created_at
                  ? new Date(o.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : '—';

                return (
                  <tr key={o.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 pr-4 font-mono tabular-nums text-[12px] text-zinc-400 whitespace-nowrap">
                      {dateStr}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[12px] text-white">
                      {o.invoice_number || `INV-${o.id}`}
                    </td>
                    <td className="py-3.5 px-4 text-[13px] text-zinc-200">
                      <span>{o.plan_name || o.plan_type}</span>
                      {o.duration_days && (
                        <span className="text-[11px] font-mono text-zinc-500 ml-1.5">
                          {o.duration_days}d
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[13px] text-white text-right">
                      ₹{Number(o.amount_inr || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusDot
                        tone={isPaid ? 'success' : isFailed ? 'danger' : 'warning'}
                        label={o.status ? o.status.charAt(0).toUpperCase() + o.status.slice(1) : 'Pending'}
                      />
                    </td>
                    <td
                      className="py-3.5 px-4 font-mono text-[11px] text-zinc-500 truncate max-w-[130px]"
                      title={o.payment_id || o.order_id}
                    >
                      {o.payment_id || o.order_id || '—'}
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(o)}
                        className="text-[12px] text-zinc-300 hover:text-[#D49A6A] transition-colors cursor-pointer"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedOrder && (
        <InvoiceModal
          isOpen={Boolean(selectedOrder)}
          onClose={() => setSelectedOrder(null)}
          order={selectedOrder}
          user={user}
        />
      )}
    </div>
  );
}
