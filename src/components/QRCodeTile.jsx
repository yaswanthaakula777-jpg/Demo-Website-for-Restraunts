import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Download, ExternalLink, Printer } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { buildTableMenuUrl, downloadQrPng, generateQrDataUrl, printSingleTableQr } from '../utils/qrHelpers';

export function QRCodeTile({ table, restaurantName }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const menuUrl = buildTableMenuUrl(table.id);

  useEffect(() => {
    let active = true;
    generateQrDataUrl(menuUrl, { width: 240 }).then((url) => {
      if (active) setQrDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [menuUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(menuUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="glass-panel print-only-card flex flex-col p-4">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h3 className="font-serif text-xl font-bold text-cream-100">{table.name}</h3>
          <p className="text-xs text-cream-300/70">
            {table.zone} • {table.capacity} Seats
          </p>
        </div>
        <StatusBadge status={table.status} />
      </div>

      <div className="my-2 flex flex-col items-center justify-center rounded-xl border border-amber-300/20 bg-cream-100 p-3">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`QR Code for ${table.name}`}
            className="h-40 w-40 object-contain"
          />
        ) : (
          <div className="h-40 w-40 animate-pulse rounded bg-charcoal-900/20" />
        )}
        <span className="mt-2 font-mono text-[11px] font-bold text-charcoal-950">
          SCAN FOR {table.name.toUpperCase()} ({table.id})
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 no-print">
        <button
          type="button"
          onClick={() => downloadQrPng(table.id, table.name)}
          className="btn-glass py-2 px-2.5 text-xs"
        >
          <Download className="h-3.5 w-3.5 text-amber-300" />
          Download QR
        </button>
        <button
          type="button"
          onClick={() => printSingleTableQr(table, restaurantName)}
          className="btn-glass py-2 px-2.5 text-xs"
        >
          <Printer className="h-3.5 w-3.5 text-amber-300" />
          Print Card
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="btn-glass py-2 px-2.5 text-xs"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied Link' : 'Copy QR URL'}
        </button>
        <Link
          to={`/menu?table=${table.id}`}
          className="btn-primary py-2 px-2.5 text-xs"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Test Table QR
        </Link>
      </div>
    </div>
  );
}
