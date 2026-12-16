import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  LogOut,
  Printer,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { StatusBadge } from '../components/StatusBadge';
import { TableHighlightBadge } from '../components/TableHighlightBadge';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency, formatDateTime } from '../utils/formatters';

function buildPrintableReceiptHtml({ payment, order, bill, paymentSettings }) {
  const symbol = paymentSettings?.currencySymbol || '₹';
  const rows = (order?.items || [])
    .map(
      (item) => `
      <tr>
        <td style="padding:6px 0;border-bottom:1px solid #e5e7eb;">${item.quantity}x ${item.name}</td>
        <td style="padding:6px 0;border-bottom:1px solid #e5e7eb;text-align:right;">${symbol}${(Number(item.price) * Number(item.quantity)).toFixed(2)}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Digital Receipt - ${payment.orderId}</title>
</head>
<body style="font-family:Arial,sans-serif;max-width:520px;margin:24px auto;padding:20px;border:1px solid #d1d5db;border-radius:12px;color:#111827;">
  <h2 style="margin:0 0 4px 0;">${paymentSettings?.merchantName || payment.merchantName}</h2>
  <p style="margin:0 0 14px 0;color:#4b5563;font-size:13px;">Verified Digital Payment Receipt</p>
  <hr style="border:none;border-top:1px solid #e5e7eb;margin:12px 0;" />
  <div style="font-size:13px;line-height:1.7;">
    <div><strong>Payment ID:</strong> ${payment.paymentId}</div>
    <div><strong>Invoice ID:</strong> ${payment.billId}</div>
    <div><strong>Order ID:</strong> ${payment.orderId}</div>
    <div><strong>Table:</strong> ${payment.tableId}</div>
    <div><strong>Guest:</strong> ${order?.customerName || payment.customerName}</div>
    <div><strong>Payment Method:</strong> ${payment.paymentMethod}</div>
    <div><strong>Merchant UPI ID:</strong> ${payment.merchantUpiId}</div>
    <div><strong>Payment Ref (TR):</strong> ${payment.paymentReference}</div>
    <div><strong>Transaction UTR:</strong> ${payment.transactionId || payment.paymentReference}</div>
    <div><strong>Status:</strong> ${payment.paymentStatus}</div>
    <div><strong>Verified By:</strong> ${payment.verifiedBy || 'Cashier'}</div>
    <div><strong>Verified At:</strong> ${payment.verifiedAt ? new Date(payment.verifiedAt).toLocaleString() : '-'}</div>
  </div>
  <hr style="border:none;border-top:1px solid #e5e7eb;margin:14px 0;" />
  <table style="width:100%;border-collapse:collapse;font-size:13px;">
    <thead>
      <tr>
        <th style="text-align:left;padding-bottom:6px;border-bottom:1px solid #9ca3af;">Dish</th>
        <th style="text-align:right;padding-bottom:6px;border-bottom:1px solid #9ca3af;">Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div style="margin-top:14px;font-size:13px;line-height:1.7;">
    <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>${symbol}${Number(bill?.subtotal || 0).toFixed(2)}</span></div>
    <div style="display:flex;justify-content:space-between;"><span>GST (${paymentSettings?.taxRate ?? 5}%)</span><span>${symbol}${Number(bill?.tax || 0).toFixed(2)}</span></div>
    <div style="display:flex;justify-content:space-between;"><span>Service Charge (${paymentSettings?.serviceChargeRate ?? 5}%)</span><span>${symbol}${Number(bill?.serviceCharge || 0).toFixed(2)}</span></div>
    <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:bold;margin-top:8px;padding-top:8px;border-top:1px solid #111827;">
      <span>Total Paid</span>
      <span>${symbol}${Number(payment.amount || 0).toFixed(2)}</span>
    </div>
  </div>
</body>
</html>`;
}

export function UpiPaymentPage() {
  const { orderId: paramOrderId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    tables,
    lastOrderId,
    bookedTableId,
    initiatePayment,
    submitPaymentReference,
    fetchPaymentStatus,
    fetchPaymentByOrder,
    vacateTableAndRotateCode,
    settings,
  } = useRestaurant();

  const resolvedOrderId = paramOrderId || lastOrderId;
  const preferredMethod =
    searchParams.get('method')?.toUpperCase() === 'CASH' ? 'CASH' : 'UPI';

  const [paymentData, setPaymentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initiating, setInitiating] = useState(false);
  const [submittingRef, setSubmittingRef] = useState(false);
  const [transactionId, setTransactionId] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [upiFallbackNotice, setUpiFallbackNotice] = useState(false);
  const [returnedFromApp, setReturnedFromApp] = useState(false);

  const launchedUpiRef = useRef(false);

  const loadOrInitiate = useCallback(async () => {
    if (!resolvedOrderId) {
      setLoading(false);
      return;
    }

    setError('');
    try {
      const existing = await fetchPaymentByOrder(resolvedOrderId);
      if (existing?.payment) {
        setPaymentData(existing);
        if (existing.payment.transactionId) {
          setTransactionId(existing.payment.transactionId);
        }
        setLoading(false);
        return;
      }

      const defaultMethod =
        preferredMethod === 'CASH' && existing?.paymentSettings?.cashEnabled !== false
          ? 'CASH'
          : existing?.paymentSettings?.upiEnabled !== false
          ? 'UPI'
          : 'CASH';

      const initiated = await initiatePayment({
        orderId: resolvedOrderId,
        paymentMethod: defaultMethod,
      });
      setPaymentData(initiated);
    } catch (err) {
      setError(err.message || 'Unable to load bill payment details.');
    } finally {
      setLoading(false);
    }
  }, [fetchPaymentByOrder, initiatePayment, preferredMethod, resolvedOrderId]);

  useEffect(() => {
    loadOrInitiate();
  }, [loadOrInitiate]);

  const payment = paymentData?.payment || null;
  const order = paymentData?.order || null;
  const bill = paymentData?.bill || null;
  const paymentSettings = paymentData?.paymentSettings || {
    merchantName: settings.merchantName || 'AAKULA YASWANTH',
    merchantUpiId: settings.upiId || '8886123253@ybl',
    upiEnabled: settings.upiEnabled !== false,
    cashEnabled: settings.cashEnabled !== false,
    currencySymbol: settings.currencySymbol || '₹',
    taxRate: settings.taxRate ?? 5,
    serviceChargeRate: settings.serviceChargeRate ?? 5,
  };
  const upiUri = paymentData?.upiUri || payment?.upiUri || null;
  const sessionClosed = Boolean(paymentData?.sessionClosed);

  const refreshLiveStatus = useCallback(async () => {
    if (!payment?.paymentId) return;
    try {
      const live = await fetchPaymentStatus(payment.paymentId);
      setPaymentData(live);
    } catch {
      // Transient polling errors ignored cleanly
    }
  }, [fetchPaymentStatus, payment?.paymentId]);

  useEffect(() => {
    if (!payment?.paymentId || ['PAID', 'FAILED'].includes(payment.paymentStatus)) {
      return undefined;
    }
    const timer = setInterval(refreshLiveStatus, 3000);
    return () => clearInterval(timer);
  }, [payment?.paymentId, payment?.paymentStatus, refreshLiveStatus]);

  useEffect(() => {
    const handleReturn = () => {
      if (document.visibilityState === 'visible' && launchedUpiRef.current) {
        launchedUpiRef.current = false;
        setReturnedFromApp(true);
        setUpiFallbackNotice(false);
        refreshLiveStatus();
      }
    };
    window.addEventListener('focus', handleReturn);
    document.addEventListener('visibilitychange', handleReturn);
    return () => {
      window.removeEventListener('focus', handleReturn);
      document.removeEventListener('visibilitychange', handleReturn);
    };
  }, [refreshLiveStatus]);

  const handleCopy = async (label, value) => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedField(label);
      setTimeout(() => setCopiedField(''), 2000);
    } catch {
      setError(`Could not copy ${label} automatically. Value: ${value}`);
    }
  };

  const handleLaunchUpiIntent = async () => {
    if (!resolvedOrderId) return;
    setError('');
    setFeedback('');

    let targetUri = upiUri;
    if (!payment || payment.paymentMethod !== 'UPI' || payment.paymentStatus === 'REJECTED') {
      setInitiating(true);
      try {
        const res = await initiatePayment({
          orderId: resolvedOrderId,
          paymentMethod: 'UPI',
        });
        setPaymentData(res);
        targetUri = res.upiUri;
      } catch (err) {
        setError(err.message || 'Unable to generate UPI payment link.');
        setInitiating(false);
        return;
      }
      setInitiating(false);
    }

    if (!targetUri) {
      setError('UPI payment link could not be generated. Use manual UPI ID fallback below.');
      setUpiFallbackNotice(true);
      return;
    }

    launchedUpiRef.current = true;
    setUpiFallbackNotice(false);
    window.location.href = targetUri;

    setTimeout(() => {
      if (document.visibilityState === 'visible' && launchedUpiRef.current) {
        setUpiFallbackNotice(true);
      }
    }, 2200);
  };

  const handleSwitchToCash = async () => {
    if (!resolvedOrderId) return;
    setError('');
    setFeedback('');
    setInitiating(true);
    try {
      const res = await initiatePayment({
        orderId: resolvedOrderId,
        paymentMethod: 'CASH',
      });
      setPaymentData(res);
      setFeedback('Cash payment request sent to cashier. Please pay at the counter/table for approval.');
    } catch (err) {
      setError(err.message || 'Unable to switch to Cash payment.');
    } finally {
      setInitiating(false);
    }
  };

  const handleSubmitReference = async (e) => {
    e.preventDefault();
    if (!payment?.paymentId) return;
    setError('');
    setFeedback('');
    setSubmittingRef(true);
    try {
      const res = await submitPaymentReference({
        paymentId: payment.paymentId,
        transactionId: transactionId.trim(),
      });
      setPaymentData(res);
      setFeedback(res.message || 'Transaction reference submitted for cashier verification.');
    } catch (err) {
      setError(err.message || 'Failed to submit transaction reference.');
    } finally {
      setSubmittingRef(false);
    }
  };

  const handleDownloadReceipt = () => {
    if (!payment || payment.paymentStatus !== 'PAID') return;
    const html = buildPrintableReceiptHtml({ payment, order, bill, paymentSettings });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Receipt-${payment.orderId}-${payment.paymentId}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleFinishDining = async () => {
    if (!order?.tableId) return;
    await vacateTableAndRotateCode(order.tableId);
    navigate('/');
  };

  if (loading) {
    return (
      <GlassCard className="p-10 max-w-xl mx-auto text-center space-y-3">
        <Loader2 className="h-8 w-8 animate-spin text-amber-300 mx-auto" />
        <p className="font-serif text-xl font-bold text-cream-100">
          Preparing Verified Bill...
        </p>
        <p className="text-xs text-cream-300/70">
          Calculating final bill amount on backend server.
        </p>
      </GlassCard>
    );
  }

  if (!resolvedOrderId || !order) {
    return (
      <GlassCard className="p-10 text-center max-w-lg mx-auto space-y-4">
        <p className="text-sm text-cream-200">{error || 'No order found for payment.'}</p>
        <Link to="/menu" className="btn-primary inline-flex text-xs">
          Back to Menu
        </Link>
      </GlassCard>
    );
  }

  const symbol = paymentSettings.currencySymbol || '₹';
  const payableAmount = Number(payment?.amount ?? bill?.total ?? order.total ?? 0);
  const isPaid = payment?.paymentStatus === 'PAID';
  const isRejected = payment?.paymentStatus === 'REJECTED';
  const isVerifying = payment?.paymentStatus === 'VERIFYING';

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
            Native UPI Intent &amp; Cashier Verification
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-cream-100 mt-1">
            {paymentSettings.merchantName}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TableHighlightBadge tableId={order.tableId} tables={tables} />
          {payment?.paymentStatus && <StatusBadge status={payment.paymentStatus} />}
        </div>
      </div>

      <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 flex items-start gap-2.5 no-print">
        <ShieldCheck className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold text-amber-200">
            Zero-Fee Native UPI Intent • Manual Cashier Bank Verification
          </p>
          <p className="text-cream-200/80">
            Payments open directly inside your phone&apos;s UPI app (GPay, PhonePe, Paytm, BHIM).
            Automatic bank payment verification is unavailable without an authorized bank/provider integration — our cashier verifies every payment before marking it PAID. Never share or enter UPI PINs, OTPs, or banking passwords here.
          </p>
        </div>
      </div>

      <GlassCard className="p-5 sm:p-7 space-y-5 print-only-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-amber-300">{order.id}</span>
              {bill?.id && (
                <span className="font-mono text-xs text-cream-300/75">• {bill.id}</span>
              )}
            </div>
            <p className="text-xs text-cream-200">
              Guest: <strong>{order.customerName}</strong> • {order.tableId}
            </p>
            {payment && (
              <p className="font-mono text-[11px] text-cream-300/70">
                Payment Ref: <span className="text-amber-200">{payment.paymentReference}</span>
              </p>
            )}
          </div>

          <div className="sm:text-right">
            <p className="text-xs text-cream-300/70">Final Payable Amount</p>
            <p className="font-mono text-3xl font-bold text-amber-300">
              {formatCurrency(payableAmount, symbol)}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-charcoal-950/60 p-4 space-y-2 text-xs sm:text-sm">
          <p className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
            Order Summary
          </p>
          {(order.items || []).map((item) => (
            <div key={item.id} className="flex justify-between text-cream-200">
              <span>
                <strong className="text-amber-300">{item.quantity}×</strong> {item.name}{' '}
                <span className="text-cream-300/60 text-xs">
                  ({formatCurrency(item.price, symbol)} each)
                </span>
              </span>
              <span className="font-mono">
                {formatCurrency(item.price * item.quantity, symbol)}
              </span>
            </div>
          ))}

          <div className="border-t border-white/10 pt-2.5 mt-2 space-y-1 text-xs text-cream-300/80">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-mono">
                {formatCurrency(bill?.subtotal ?? order.subtotal, symbol)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>GST ({paymentSettings.taxRate}%)</span>
              <span className="font-mono">{formatCurrency(bill?.tax ?? order.tax, symbol)}</span>
            </div>
            <div className="flex justify-between">
              <span>Service Charge ({paymentSettings.serviceChargeRate}%)</span>
              <span className="font-mono">
                {formatCurrency(bill?.serviceCharge ?? order.serviceCharge, symbol)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-white/10 text-sm font-bold text-amber-300">
              <span>Total Payable (Backend Verified)</span>
              <span className="font-mono">{formatCurrency(payableAmount, symbol)}</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-400/45 bg-rose-500/15 px-4 py-3 text-xs text-rose-100 flex items-start gap-2 no-print">
            <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-100 no-print">
            {feedback}
          </div>
        )}

        {isPaid ? (
          <div className="space-y-4 rounded-2xl border border-emerald-400/45 bg-emerald-500/10 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-emerald-200">
                <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
                <div>
                  <h2 className="font-serif text-xl font-bold">
                    Payment Verified &amp; Receipt Issued
                  </h2>
                  <p className="text-xs text-emerald-200/80">
                    Verified by {payment.verifiedBy || 'Cashier'} •{' '}
                    {formatDateTime(payment.verifiedAt)}
                  </p>
                </div>
              </div>
              <StatusBadge status="PAID" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-white/10 bg-charcoal-950/70 p-3.5 text-xs">
              <div>
                <span className="text-cream-300/65">Payment ID:</span>{' '}
                <strong className="font-mono text-cream-100">{payment.paymentId}</strong>
              </div>
              <div>
                <span className="text-cream-300/65">Method:</span>{' '}
                <strong className="text-cream-100">{payment.paymentMethod}</strong>
              </div>
              <div>
                <span className="text-cream-300/65">System Ref:</span>{' '}
                <strong className="font-mono text-amber-200">{payment.paymentReference}</strong>
              </div>
              <div>
                <span className="text-cream-300/65">UTR / Txn ID:</span>{' '}
                <strong className="font-mono text-emerald-300">
                  {payment.transactionId || payment.paymentReference}
                </strong>
              </div>
            </div>

            {sessionClosed && (
              <p className="text-xs text-emerald-200 bg-emerald-500/15 border border-emerald-400/30 rounded-xl px-3.5 py-2.5">
                All bills for {order.tableId} are paid and service is complete — table session closed for the next guest.
              </p>
            )}

            <div className="flex flex-wrap gap-2.5 no-print">
              <button type="button" onClick={handleDownloadReceipt} className="btn-primary text-xs">
                <Download className="h-4 w-4" />
                Download Digital Receipt
              </button>
              <button type="button" onClick={() => window.print()} className="btn-glass text-xs">
                <Printer className="h-4 w-4 text-amber-300" />
                Print Receipt
              </button>
              {bookedTableId === order.tableId && !sessionClosed && (
                <button
                  type="button"
                  onClick={handleFinishDining}
                  className="btn-glass text-xs border-emerald-400/35 text-emerald-200"
                >
                  <LogOut className="h-4 w-4" />
                  Finish Dining &amp; Leave Table
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-5 no-print">
            {isRejected && (
              <div className="rounded-xl border border-rose-400/50 bg-rose-500/15 p-4 space-y-1.5 text-xs text-rose-100">
                <div className="flex items-center gap-2 font-bold text-rose-200">
                  <XCircle className="h-4 w-4 text-rose-400" />
                  Cashier Rejected Payment Verification
                </div>
                <p>{payment.rejectionReason}</p>
                <p className="text-cream-200/80">
                  Please check your UPI transaction ID carefully and resubmit below, retry Pay via UPI, or choose Cash.
                </p>
              </div>
            )}

            {isVerifying && (
              <div className="rounded-xl border border-amber-400/45 bg-amber-500/15 p-4 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <Loader2 className="h-5 w-5 animate-spin text-amber-300 shrink-0" />
                  <div>
                    <p className="font-bold text-amber-200">
                      {payment.paymentMethod === 'CASH'
                        ? 'Awaiting Cashier Cash Confirmation'
                        : `Verifying UPI Reference: ${payment.transactionId}`}
                    </p>
                    <p className="text-cream-200/80">
                      Cashier is confirming ₹{payableAmount.toFixed(2)} in the restaurant ledger. This page updates automatically.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={refreshLiveStatus}
                  className="btn-glass py-1.5 px-3 text-xs shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </button>
              </div>
            )}

            {paymentSettings.upiEnabled && (
              <div className="rounded-2xl border border-amber-300/30 bg-charcoal-950/75 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                      Step 1 • Pay Using Any Installed UPI App
                    </p>
                    <p className="text-xs text-cream-300/75 mt-0.5">
                      Merchant UPI ID:{' '}
                      <span className="font-mono font-bold text-cream-100">
                        {paymentSettings.merchantUpiId}
                      </span>
                    </p>
                  </div>
                  <Smartphone className="h-5 w-5 text-amber-300 shrink-0" />
                </div>

                <button
                  type="button"
                  disabled={initiating}
                  onClick={handleLaunchUpiIntent}
                  className="btn-primary w-full py-3.5 text-sm font-bold justify-center disabled:opacity-60"
                >
                  {initiating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ExternalLink className="h-4 w-4" />
                  )}
                  Pay via UPI ({formatCurrency(payableAmount, symbol)})
                </button>

                {returnedFromApp && (
                  <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                    Returned from UPI app? Enter your UPI Transaction Reference / UTR number in Step 2 below so our cashier can verify it.
                  </div>
                )}

                {upiFallbackNotice && (
                  <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-100">
                    No compatible UPI app opened on this browser/device. Use the manual fallback options below to copy the UPI ID and exact amount, or switch to Cash.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleCopy('UPI ID', paymentSettings.merchantUpiId)}
                    className="btn-glass py-2.5 px-3 text-xs justify-between"
                  >
                    <span className="truncate font-mono">
                      Copy UPI ID: {paymentSettings.merchantUpiId}
                    </span>
                    {copiedField === 'UPI ID' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy('Amount', payableAmount.toFixed(2))}
                    className="btn-glass py-2.5 px-3 text-xs justify-between"
                  >
                    <span className="font-mono">
                      Copy Amount: {symbol}
                      {payableAmount.toFixed(2)}
                    </span>
                    {copiedField === 'Amount' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {paymentSettings.upiEnabled && payment?.paymentMethod === 'UPI' && (
              <form
                onSubmit={handleSubmitReference}
                className="rounded-2xl border border-white/15 bg-white/[0.03] p-4 sm:p-5 space-y-3"
              >
                <div>
                  <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                    Step 2 • Submit UPI Transaction Reference / UTR
                  </p>
                  <p className="text-xs text-cream-300/75 mt-0.5">
                    After completing payment in Google Pay, PhonePe, Paytm, or BHIM, enter the 12-digit UTR / transaction ID below.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    required
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g. 435128901234"
                    className="input-glass font-mono text-sm flex-1"
                    minLength={6}
                    maxLength={35}
                  />
                  <button
                    type="submit"
                    disabled={submittingRef || !payment?.paymentId}
                    className="btn-primary px-5 py-2.5 text-xs shrink-0 disabled:opacity-60"
                  >
                    {submittingRef ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Clock className="h-4 w-4" />
                    )}
                    {isVerifying ? 'Update Reference' : 'Submit Reference'}
                  </button>
                </div>
              </form>
            )}

            {paymentSettings.cashEnabled && (
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <Banknote className="h-5 w-5 text-emerald-300 shrink-0" />
                  <div>
                    <p className="font-semibold text-cream-100">Prefer Paying by Cash?</p>
                    <p className="text-cream-300/70">
                      Notify our cashier to collect {formatCurrency(payableAmount, symbol)} in cash.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={initiating || (payment?.paymentMethod === 'CASH' && isVerifying)}
                  onClick={handleSwitchToCash}
                  className="btn-glass py-2 px-4 text-xs border-emerald-400/35 text-emerald-200 disabled:opacity-60 shrink-0"
                >
                  {payment?.paymentMethod === 'CASH' && isVerifying
                    ? 'Cash Verification Requested'
                    : 'Pay by Cash'}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="pt-2 border-t border-white/10 flex flex-wrap justify-between gap-3 text-xs no-print">
          <Link to={`/track/${order.id}`} className="text-amber-300 hover:underline">
            ← Live Order Tracking
          </Link>
          {bookedTableId && (
            <Link to="/menu" className="text-cream-300/80 hover:underline">
              Order More Dishes
            </Link>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
