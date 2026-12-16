import QRCode from 'qrcode';

export function buildTableMenuUrl(tableOrId) {
  const tableId = typeof tableOrId === 'object' && tableOrId !== null ? tableOrId.id : tableOrId;
  const query = `/menu?table=${encodeURIComponent(String(tableId || ''))}`;
  if (typeof window === 'undefined') return query;
  return `${window.location.origin}${query}`;
}

export async function generateQrDataUrl(text, options = {}) {
  return QRCode.toDataURL(text, {
    width: options.width || 320,
    margin: 2,
    color: {
      dark: options.dark || '#111115',
      light: options.light || '#F7F1E5',
    },
  });
}

export async function downloadQrPng(tableOrId, tableName) {
  const tableId = typeof tableOrId === 'object' && tableOrId !== null ? tableOrId.id : tableOrId;
  const url = buildTableMenuUrl(tableId);
  const dataUrl = await generateQrDataUrl(url, { width: 512 });
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `Aurum-Bistro-${tableId}-${(tableName || 'QR').replace(/\s+/g, '-')}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function printSingleTableQr(table, restaurantName = 'Aurum Bistro') {
  const url = buildTableMenuUrl(table.id);
  const dataUrl = await generateQrDataUrl(url, { width: 420 });
  const printWindow = window.open('', '_blank', 'width=520,height=700');
  if (!printWindow) {
    window.print();
    return;
  }
  printWindow.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>Table QR Card — ${table.name}</title>
        <style>
          body { font-family: system-ui, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #f8f5ef; }
          .card { border: 2px solid #d4af37; border-radius: 20px; padding: 36px; text-align: center; background: #111115; color: #f7f1e5; width: 320px; }
          .brand { font-size: 13px; letter-spacing: 3px; text-transform: uppercase; color: #f5d67b; margin-bottom: 8px; }
          .table { font-size: 28px; font-weight: 700; margin: 0 0 6px; }
          .zone { font-size: 13px; color: #d4c2a3; margin-bottom: 20px; }
          img { width: 220px; height: 220px; border-radius: 14px; border: 4px solid #d4af37; background: #f7f1e5; }
          .hint { margin-top: 18px; font-size: 13px; color: #eadec8; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="brand">${restaurantName}</div>
          <h1 class="table">${table.name}</h1>
          <div class="zone">${table.zone} • Seats ${table.capacity}</div>
          <img src="${dataUrl}" alt="QR Code for ${table.name}" />
          <div class="hint">Scan this QR code with your phone camera inside the restaurant to order food to ${table.name}.</div>
        </div>
        <script>window.onload = function(){ window.print(); };</script>
      </body>
    </html>
  `);
  printWindow.document.close();
}
