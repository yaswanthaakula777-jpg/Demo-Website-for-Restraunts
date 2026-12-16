import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  History,
  IndianRupee,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { StatusBadge } from '../components/StatusBadge';
import { TableHighlightBadge } from '../components/TableHighlightBadge';
import { useRestaurant } from '../context/RestaurantContext';
import { KpiGrid } from '../dashboards/KpiGrid';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const STATUS_FILTERS = ['ALL', 'VERIFYING', 'INITIATED', 'PAID', 'REJECTED'];

export function CashierVerificationPage() {
  const {
    tables,
    settings,
    fetchAdminPayments,
    verifyPayment,
    rejectPayment,
  } = useRestaurant();

  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    totalCount: 0,
    verifyingCount: 0,
    initiatedCount: 0,
    paidCount: 0,
    rejectedCount: 0,
    settledAmount: 0,
  });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [rejectingId, setRejectingId] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [expandedAuditId, setExpandedAuditId] = useState('');
  const [banner, setBanner] = useState({ type: '', text: '' });

  const loadPayments = useCallback(async () => {
    try {
      const data = await fetchAdminPayments(statusFilter);
      setPayments(data.payments || []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Unable to load payments.' });
    } finally {
      setLoading(false);
    }
  }, [fetchAdminPayments, statusFilter]);

  useEffect(() => {
    loadPayments();
    const timer = setInterval(loadPayments, 3000);
    return () => clearInterval(timer);
  }, [loadPayments]);

  const handleApprove = async (payment) => {
    setBanner({ type: '', text: '' });
    setBusyId(payment.paymentId);
    try {
      const res = await verifyPayment(payment.paymentId);
      setBanner({
        type: 'success',
        text: res.message || `Payment ${payment.paymentId} approved and marked PAID.`,
      });
      await loadPayments();
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Approval failed.' });
    } finally {
      setBusyId('');
    }
  };

  const handleConfirmReject = async (paymentId) => {
    setBanner({ type: '', text: '' });
    setBusyId(paymentId);
    try {
      const res = await rejectPayment(paymentId, rejectReason.trim());
      setBanner({
        type: 'success',
        text: res.message || `Payment ${paymentId} marked REJECTED.`,
      });
      setRejectingId('');
      setRejectReason('');
      await loadPayments();
    } catch (err) {
      setBanner({ type: 'error', text: err.message || 'Rejection failed.' });
    } finally {
      setBusyId('');
    }
  };

  const filtered = payments.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.paymentId || '').toLowerCase().includes(q) ||
      String(p.orderId || '').toLowerCase().includes(q) ||
      String(p.tableId || '').toLowerCase().includes(q) ||
      String(p.customerName || '').toLowerCase().includes(q) ||
      String(p.transactionId || '').toLowerCase().includes(q) ||
      String(p.paymentReference || '').toLowerCase().includes(q)
    );
  });

  const kpis = [
    {
      label: 'Awaiting Verification',
      value: String(summary.verifyingCount || 0),
      icon: Clock,
      subtitle: 'Verify credited amount in bank before approving',
    },
    {
      label: 'UPI Intent Started',
      value: String(summary.initiatedCount || 0),
      icon: Smartphone,
      subtitle: 'Waiting for customer UTR submission',
    },
    {
      label: 'Verified Paid',
      value: String(summary.paidCount || 0),
      icon: CheckCircle2,
      subtitle: `${summary.rejectedCount || 0} rejected`,
    },
    {
      label: 'Verified Collection',
      value: formatCurrency(summary.settledAmount || 0, settings.currencySymbol),
      icon: IndianRupee,
      subtitle: 'Manual cashier confirmed total',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
            Cashier Verification Ledger
          </p>
          <h1 className="font-serif text-3xl font-bold text-cream-100 mt-1">
            UPI &amp; Cash Payment Verification
          </h1>
        </div>
        <button type="button" onClick={loadPayments} className="btn-glass text-xs">
          <RefreshCw className="h-4 w-4 text-amber-300" />
          Refresh Live Queue
        </button>
      </div>

      <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-100">
        <ShieldCheck className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-amber-200">
            Bank Account Verification Required Before Approval
          </p>
          <p className="text-cream-200/80">
            Automatic bank payment verification is unavailable without an authorized bank or payment provider integration.
            Check your restaurant&apos;s UPI/bank statement to confirm the exact credited amount and UTR/Transaction Reference (or collect physical cash) before clicking <strong>Approve Payment</strong>.
          </p>
        </div>
      </div>

      <KpiGrid items={kpis} />

      {banner.text && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
            banner.type === 'error'
              ? 'border-rose-400/45 bg-rose-500/15 text-rose-100'
              : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
          }`}
        >
          {banner.type === 'error' ? (
            <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      <GlassCard className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-cream-300/50 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search table, order ID, UTR reference..."
            className="input-glass pl-10"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-amber-400 text-charcoal-950'
                  : 'bg-white/5 text-cream-200 hover:bg-white/10'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </GlassCard>

      {loading ? (
        <GlassCard className="p-10 text-center space-y-2">
          <Loader2 className="h-6 w-6 animate-spin text-amber-300 mx-auto" />
          <p className="text-xs text-cream-300/75">Loading payment requests...</p>
        </GlassCard>
      ) : filtered.length === 0 ? (
        <GlassCard className="p-10 text-center text-sm text-cream-300/70">
          No payments matching the current filter.
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {filtered.map((payment) => {
            const isBusy = busyId === payment.paymentId;
            const canApprove =
              payment.paymentStatus === 'VERIFYING' ||
              (payment.paymentMethod === 'CASH' && payment.paymentStatus === 'INITIATED');
            const canReject = !['PAID', 'REJECTED'].includes(payment.paymentStatus);
            const showAudit = expandedAuditId === payment.paymentId;

            return (
              <GlassCard
                key={payment.paymentId}
                className={`p-5 space-y-4 ${
                  payment.paymentStatus === 'VERIFYING'
                    ? 'border-amber-400/45 bg-amber-500/[0.06]'
                    : ''
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-amber-300">
                        {payment.orderId}
                      </span>
                      <span className="font-mono text-xs text-cream-300/70">
                        • {payment.paymentId}
                      </span>
                      <TableHighlightBadge tableId={payment.tableId} tables={tables} />
                      <StatusBadge status={payment.paymentStatus} />
                      <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-0.5 text-xs font-semibold text-cream-100">
                        {payment.paymentMethod === 'CASH' ? (
                          <Banknote className="h-3.5 w-3.5 text-emerald-300" />
                        ) : (
                          <CreditCard className="h-3.5 w-3.5 text-amber-300" />
                        )}
                        {payment.paymentMethod}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-cream-200/85">
                      <div>
                        <span className="text-cream-300/60">Guest:</span>{' '}
                        <strong className="text-cream-100">{payment.customerName}</strong>
                      </div>
                      <div>
                        <span className="text-cream-300/60">Requested:</span>{' '}
                        <span>{formatDateTime(payment.createdAt)}</span>
                      </div>
                      <div>
                        <span className="text-cream-300/60">System TR Ref:</span>{' '}
                        <span className="font-mono text-amber-200">{payment.paymentReference}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-charcoal-950/60 px-3.5 py-2.5 text-xs">
                      <div>
                        <span className="text-cream-300/65">Customer UTR / Txn Reference: </span>
                        {payment.transactionId ? (
                          <strong className="font-mono text-sm text-emerald-300">
                            {payment.transactionId}
                          </strong>
                        ) : (
                          <span className="italic text-cream-300/55">
                            {payment.paymentMethod === 'CASH'
                              ? 'Cash settlement at counter'
                              : 'Not submitted yet'}
                          </span>
                        )}
                      </div>
                      {payment.verifiedBy && (
                        <span className="text-cream-300/70">
                          • Actioned by <strong>{payment.verifiedBy}</strong> (
                          {formatDateTime(payment.verifiedAt)})
                        </span>
                      )}
                    </div>

                    {payment.rejectionReason && (
                      <p className="text-xs text-rose-200">
                        Rejection Reason: {payment.rejectionReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:items-end justify-between gap-3 shrink-0">
                    <div className="sm:text-right">
                      <p className="text-[11px] text-cream-300/65">Total Bill Amount</p>
                      <p className="font-mono text-2xl font-bold text-amber-300">
                        {formatCurrency(payment.amount, settings.currencySymbol)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {canApprove && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleApprove(payment)}
                          className="btn-primary py-2 px-4 text-xs disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Approve Payment
                        </button>
                      )}

                      {canReject && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRejectingId(
                              rejectingId === payment.paymentId ? '' : payment.paymentId
                            );
                            setRejectReason('');
                          }}
                          className="btn-glass py-2 px-3.5 text-xs border-rose-400/35 text-rose-200 hover:bg-rose-500/15"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject Payment
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedAuditId(showAudit ? '' : payment.paymentId)
                        }
                        className="btn-glass py-2 px-3 text-xs"
                      >
                        <History className="h-3.5 w-3.5 text-amber-300" />
                        Audit ({payment.auditLogs?.length || 0})
                      </button>
                    </div>
                  </div>
                </div>

                {rejectingId === payment.paymentId && (
                  <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3.5 flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Reason (e.g. Amount/UTR not credited in bank statement)"
                      className="input-glass text-xs flex-1"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleConfirmReject(payment.paymentId)}
                        className="btn-glass py-2 px-4 text-xs border-rose-400/50 bg-rose-500/20 text-rose-100"
                      >
                        Confirm Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectingId('')}
                        className="btn-glass py-2 px-3 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {showAudit && payment.auditLogs?.length > 0 && (
                  <div className="rounded-xl border border-white/10 bg-charcoal-950/75 p-3.5 space-y-2 text-xs">
                    <p className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
                      Payment Verification Audit Log
                    </p>
                    {payment.auditLogs.map((entry, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-white/5 pb-1.5 last:border-b-0 last:pb-0"
                      >
                        <div>
                          <span className="font-mono font-semibold text-amber-200">
                            {entry.action}
                          </span>{' '}
                          <span className="text-cream-300/75">
                            ({entry.previousStatus} → {entry.nextStatus}) by{' '}
                            <strong>{entry.actor}</strong>
                          </span>
                          {entry.note && (
                            <p className="text-[11px] text-cream-300/70">{entry.note}</p>
                          )}
                        </div>
                        <span className="font-mono text-[11px] text-cream-300/60 shrink-0">
                          {formatDateTime(entry.timestamp)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
