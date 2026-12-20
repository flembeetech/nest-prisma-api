import { createHmac } from 'crypto';
import { isValidSpidiSignature } from './spidi-signature.util';

const secret = 'whsec_test';
const ts = '2026-12-18T19:23:47.152Z';
const body = '{"data":{"session_payment":{"id":"ses_1"}},"event":"payment_session.paid"}';
const sign = (t: string, b: string) => createHmac('sha256', secret).update(`${t}.${b}`).digest('hex');

describe('isValidSpidiSignature', () => {
  it('acepta una firma legítima (timestamp + "." + cuerpo crudo)', () => {
    expect(isValidSpidiSignature(Buffer.from(body), ts, sign(ts, body), secret)).toBe(true);
  });
  it('rechaza una firma con un carácter corrompido (misma longitud)', () => {
    const s = sign(ts, body);
    const bad = s.slice(0, -1) + (s.endsWith('0') ? '1' : '0');
    expect(isValidSpidiSignature(Buffer.from(body), ts, bad, secret)).toBe(false);
  });
  it('rechaza si el cuerpo fue alterado', () => {
    expect(isValidSpidiSignature(Buffer.from(body + ' '), ts, sign(ts, body), secret)).toBe(false);
  });
  it('rechaza si cambia el timestamp (anti-replay)', () => {
    expect(isValidSpidiSignature(Buffer.from(body), '2026-12-19T00:00:00Z', sign(ts, body), secret)).toBe(false);
  });
  it('rechaza si falta el timestamp o la firma', () => {
    expect(isValidSpidiSignature(Buffer.from(body), undefined, sign(ts, body), secret)).toBe(false);
    expect(isValidSpidiSignature(Buffer.from(body), ts, undefined, secret)).toBe(false);
  });
  it('rechaza si la firma firma solo el cuerpo (sin timestamp)', () => {
    const onlyBody = createHmac('sha256', secret).update(body).digest('hex');
    expect(isValidSpidiSignature(Buffer.from(body), ts, onlyBody, secret)).toBe(false);
  });
});
