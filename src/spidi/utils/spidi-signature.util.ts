import { createHmac, timingSafeEqual } from 'crypto';

/**
 * spidi-signature = HMAC-SHA256(webhook_secret, spidi-timestamp + "." + cuerpo_crudo), en hex.
 * Se firma sobre los BYTES recibidos: nunca re-serialices el JSON.
 * Sin timestamp o sin firma no hay nada que verificar -> false.
 */
export function isValidSpidiSignature(
  rawBody: Buffer | string,
  timestamp: string | undefined,
  signature: string | undefined,
  secret: string,
): boolean {
  if (!timestamp || !signature || !secret) return false;
  const body = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody, 'utf8');
  const expected = createHmac('sha256', secret)
    .update(Buffer.concat([Buffer.from(`${timestamp}.`, 'utf8'), body]))
    .digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
