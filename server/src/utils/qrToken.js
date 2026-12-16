import crypto from 'node:crypto';

const QR_HMAC_SECRET =
  process.env.QR_TOKEN_SECRET || 'aurum-bistro-rotating-qr-secret-2026';

export function generateQrNonce() {
  return crypto.randomBytes(6).toString('hex');
}

export function signTableQr({ tableId, nonce, exp }) {
  const payload = `${String(tableId).toUpperCase()}:${String(nonce)}:${String(exp)}`;
  return crypto
    .createHmac('sha256', QR_HMAC_SECRET)
    .update(payload)
    .digest('base64url');
}

export function verifyTableQrSignature({ tableId, nonce, exp, sig }) {
  if (!tableId || !nonce || !exp || !sig) return false;
  const expected = signTableQr({ tableId, nonce, exp });
  const a = Buffer.from(String(sig), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function buildSignedQrToken(table) {
  const exp = Number(table.qrExpiresAt) || Date.now() + 120 * 60 * 1000;
  const nonce = String(table.activeQrNonce || generateQrNonce());
  const sig = signTableQr({ tableId: table.id, nonce, exp });
  return { nonce, exp, sig };
}
