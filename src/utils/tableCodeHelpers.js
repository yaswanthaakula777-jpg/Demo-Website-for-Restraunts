export function generateUniqueTableDigits(existingTables = [], excludeTableId = null) {
  const used = new Set(
    existingTables
      .filter((t) => t.id !== excludeTableId)
      .map((t) => String(t.bookingCode || t.pin || ''))
  );

  let candidate = '';
  let attempts = 0;
  do {
    candidate = String(Math.floor(1000 + Math.random() * 9000));
    attempts += 1;
  } while (used.has(candidate) && attempts < 200);

  return candidate;
}

export function buildTableBookingUrl(tableId) {
  if (typeof window === 'undefined') {
    return `/book?table=${encodeURIComponent(tableId)}`;
  }
  return `${window.location.origin}/book?table=${encodeURIComponent(tableId)}`;
}

export function downloadTablePassText(table, restaurantName = 'Aurum Bistro') {
  const content = [
    `${restaurantName} — Table Access Pass`,
    `====================================`,
    `Table: ${table.name} (${table.id})`,
    `Zone: ${table.zone}`,
    `Capacity: ${table.capacity} Seats`,
    `Unique Table Booking Digits: ${table.bookingCode || table.pin}`,
    ``,
    `Enter these 4 unique digits on the restaurant booking screen to book this table and place orders.`,
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Aurum-Bistro-${table.id}-Code-${table.bookingCode || table.pin}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printSingleTableTent(table, restaurantName = 'Aurum Bistro') {
  const digits = String(table.bookingCode || table.pin || '1001').split('');
  const printWindow = window.open('', '_blank', 'width=520,height=640');
  if (!printWindow) {
    window.print();
    return;
  }
  printWindow.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>Table Tent — ${table.name}</title>
        <style>
          body { font-family: system-ui, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #f8f5ef; }
          .card { border: 2px solid #d4af37; border-radius: 24px; padding: 40px 32px; text-align: center; background: #111115; color: #f7f1e5; width: 330px; }
          .brand { font-size: 12px; letter-spacing: 3px; text-transform: uppercase; color: #f5d67b; margin-bottom: 10px; }
          .table { font-size: 30px; font-weight: 700; margin: 0 0 6px; }
          .zone { font-size: 13px; color: #d4c2a3; margin-bottom: 24px; }
          .code-label { font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #f97316; margin-bottom: 12px; font-weight: 700; }
          .digits { display: flex; justify-content: center; gap: 10px; margin-bottom: 22px; }
          .digit { width: 52px; height: 64px; border-radius: 12px; border: 2px solid #d4af37; background: #1d1d24; color: #f5d67b; font-family: monospace; font-size: 32px; font-weight: 800; display: flex; align-items: center; justify-content: center; }
          .hint { font-size: 13px; color: #eadec8; line-height: 1.5; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="brand">${restaurantName}</div>
          <h1 class="table">${table.name}</h1>
          <div class="zone">${table.zone} • Seats ${table.capacity}</div>
          <div class="code-label">Unique Table Booking Digits</div>
          <div class="digits">
            ${digits.map((d) => `<div class="digit">${d}</div>`).join('')}
          </div>
          <div class="hint">Enter these 4 unique digits on our digital dining app to book this table &amp; order.</div>
        </div>
        <script>window.onload = function(){ window.print(); };</script>
      </body>
    </html>
  `);
  printWindow.document.close();
}
