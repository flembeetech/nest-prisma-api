import { generateApiKey, hashApiKey, isAllowedReturnUrl, normalizeOrigins } from './api-key.util';

describe('api-key util', () => {
  it('genera keys únicas con prefijo, y el hash corresponde a la key', () => {
    const a = generateApiKey();
    const b = generateApiKey();
    expect(a.key).toMatch(/^fpk_[A-Za-z0-9_-]{32}$/);
    expect(a.key).not.toEqual(b.key);
    expect(a.hash).toEqual(hashApiKey(a.key));
    expect(a.hash).not.toContain(a.key);
    expect(a.prefix).toEqual(a.key.slice(0, 12));
  });

  it('normaliza a origen y deduplica', () => {
    expect(normalizeOrigins(['https://delivera.app/x?y=1', 'https://delivera.app/otra', 'http://localhost:5173/'])).toEqual([
      'https://delivera.app',
      'http://localhost:5173',
    ]);
  });

  describe('isAllowedReturnUrl', () => {
    const allowed = ['https://delivera.app'];
    it('acepta el mismo origen', () => expect(isAllowedReturnUrl('https://delivera.app/pago/ok?x=1', allowed)).toBe(true));
    it('rechaza otro host, otro esquema o subdominio parecido', () => {
      expect(isAllowedReturnUrl('https://evil.com/', allowed)).toBe(false);
      expect(isAllowedReturnUrl('http://delivera.app/', allowed)).toBe(false);
      expect(isAllowedReturnUrl('https://delivera.app.evil.com/', allowed)).toBe(false);
      expect(isAllowedReturnUrl('https://delivera.app@evil.com/', allowed)).toBe(false);
    });
    it('rechaza basura y esquemas peligrosos', () => {
      expect(isAllowedReturnUrl('javascript:alert(1)', allowed)).toBe(false);
      expect(isAllowedReturnUrl('no es url', allowed)).toBe(false);
    });
  });
});
