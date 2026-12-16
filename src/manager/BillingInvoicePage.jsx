import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Printer, Receipt, Search } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { StatusBadge } from '../components/StatusBadge';
import { TableHighlightBadge } from '../components/TableHighlightBadge';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export function BillingInvoicePage() {
  const { bills, tables, settings } = useRestaurant();
  const [selectedBillId, setSelectedBillId] = useState(bills[0]?.id || null);
  const [search, setSearch] = useState('');

  const filteredBills = bills.filter(
    (b) =>
      b.id.toLowerCase().includes(search.toLowerCase()) ||
      b.orderId.toLowerCase().includes(search.toLowerCase()) ||
      b.customerName.toLowerCase().includes(search.toLowerCase()) ||
      b.tableId.toLowerCase().includes(search.toLowerCase())
  );

  const activeBill = bills.find((b) => b.id === selectedBillId) || filteredBills[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
            Financial Ledger
          </p>
          <h1 className="font-serif text-3xl font-bold text-cream-100 mt-1">
            Billing &amp; GST Invoices ({bills.length})
          </h1>
        </div>
        {activeBill && (
          <button type="button" onClick={() => window.print()} className="btn-primary text-xs">
            <Printer className="h-4 w-4" />
            Print Selected Invoice
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-5 p-4 space-y-3 no-print">
          <div className="relative">
            <Search className="h-4 w-4 text-cream-300/50 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice, order, table..."
              className="input-glass pl-10"
            />
          </div>

          <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
            {filteredBills.length === 0 ? (
              <p className="py-8 text-center text-xs text-cream-300/65">
                No invoices generated yet.
              </p>
            ) : (
              filteredBills.map((bill) => {
                const selected = activeBill?.id === bill.id;
                return (
                  <button
                    key={bill.id}
                    type="button"
                    onClick={() => setSelectedBillId(bill.id)}
                    className={`w-full text-left rounded-xl border p-3.5 transition ${
                      selected
                        ? 'border-amber-400/60 bg-amber-500/15'
                        : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-amber-300">{bill.id}</span>
                      <StatusBadge status={bill.paymentStatus} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-cream-100">{bill.customerName}</span>
                        <TableHighlightBadge tableId={bill.tableId} tables={tables} showZone={false} />
                      </div>
                      <span className="font-mono font-bold text-cream-100">
                        {formatCurrency(bill.total, settings.currencySymbol)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-cream-300/60">
                      Order {bill.orderId} • {bill.paymentMethod}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </GlassCard>

        <div className="lg:col-span-7">
          {activeBill ? (
            <GlassCard className="print-only-card p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/15 pb-5">
                <div>
                  <div className="flex items-center gap-2 text-amber-300">
                    <Receipt className="h-5 w-5" />
                    <span className="text-xs uppercase tracking-[0.2em] font-bold">Tax Invoice</span>
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-cream-100 mt-1">
                    {settings.restaurantName}
                  </h2>
                  <p className="text-xs text-cream-300/75 mt-0.5">{settings.address}</p>
                  <p className="text-xs font-mono text-cream-300/75 mt-0.5">
                    GSTIN: {settings.gstin} • {settings.phone}
                  </p>
                </div>

                <div className="sm:text-right space-y-1 text-xs">
                  <p className="font-mono font-bold text-base text-amber-300">{activeBill.id}</p>
                  <p className="text-cream-200">Order: {activeBill.orderId}</p>
                  <p className="text-cream-200">Table: {activeBill.tableId}</p>
                  <p className="text-cream-300/70">{formatDateTime(activeBill.issuedAt)}</p>
                  <div className="pt-1">
                    <StatusBadge status={activeBill.paymentStatus} />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-cream-300/65">Billed To:</span>{' '}
                  <strong className="text-sm text-cream-100">{activeBill.customerName}</strong>
                  <TableHighlightBadge tableId={activeBill.tableId} tables={tables} />
                </div>
                <div>
                  <span className="text-cream-300/65">Method:</span>{' '}
                  <strong className="text-cream-100">{activeBill.paymentMethod}</strong>
                  {activeBill.transactionRef && (
                    <span className="ml-2 font-mono text-amber-300">
                      ({activeBill.transactionRef})
                    </span>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-white/15 text-cream-300/70">
                      <th className="py-2 font-medium">Item</th>
                      <th className="py-2 font-medium text-center">Qty</th>
                      <th className="py-2 font-medium text-right">Rate</th>
                      <th className="py-2 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {activeBill.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 text-cream-100 font-medium">{item.name}</td>
                        <td className="py-2.5 text-center font-mono">{item.quantity}</td>
                        <td className="py-2.5 text-right font-mono">
                          {formatCurrency(item.price, settings.currencySymbol)}
                        </td>
                        <td className="py-2.5 text-right font-mono font-semibold">
                          {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-white/15 pt-4 space-y-2 text-sm max-w-xs ml-auto">
                <div className="flex justify-between text-cream-200/80">
                  <span>Subtotal</span>
                  <span className="font-mono">
                    {formatCurrency(activeBill.subtotal, settings.currencySymbol)}
                  </span>
                </div>
                <div className="flex justify-between text-cream-200/80">
                  <span>GST ({settings.taxRate}%)</span>
                  <span className="font-mono">
                    {formatCurrency(activeBill.tax, settings.currencySymbol)}
                  </span>
                </div>
                <div className="flex justify-between text-cream-200/80">
                  <span>Service Charge ({settings.serviceChargeRate}%)</span>
                  <span className="font-mono">
                    {formatCurrency(activeBill.serviceCharge, settings.currencySymbol)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/15 pt-2.5 text-base font-bold text-amber-300">
                  <span>Grand Total</span>
                  <span className="font-mono">
                    {formatCurrency(activeBill.total, settings.currencySymbol)}
                  </span>
                </div>
              </div>

              {activeBill.paymentStatus !== 'Paid' && (
                <div className="pt-2 flex justify-end no-print">
                  <Link to="/manager/payments" className="btn-primary text-xs">
                    <CreditCard className="h-4 w-4" />
                    Verify Payment in Cashier Dashboard
                  </Link>
                </div>
              )}
            </GlassCard>
          ) : (
            <GlassCard className="p-8 text-center text-sm text-cream-300/70">
              Select an invoice from the list to view or print.
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
}
