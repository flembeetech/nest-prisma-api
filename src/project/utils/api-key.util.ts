import { createHash, randomBytes } from 'crypto';

export const hashApiKey = (key: string): string =>
  createHash('sha256').update(key).digest('hex');

/** La key en claro solo existe en el momento de crearla/rotarla; en base de datos va el hash. */
export function generateApiKey() {
  const key = `fpk_${randomBytes(24).toString('base64url')}`;
  return { key, hash: hashApiKey(key), prefix: key.slice(0, 12) };
}

/** Normaliza URLs a su origen (esquema + host + puerto) y quita repetidas. */
export function normalizeOrigins(urls: string[] = []): string[] {
  return [...new Set(urls.map((u) => new URL(u).origin))];
}

/** Una returnUrl solo vale si su origen está en la lista del proyecto (evita open redirect). */
export function isAllowedReturnUrl(url: string, allowedOrigins: string[]): boolean {
  try {
    const u = new URL(url);
    return ['http:', 'https:'].includes(u.protocol) && allowedOrigins.includes(u.origin);
  } catch {
    return false;
  }
}
