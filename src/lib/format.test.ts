import { describe, it, expect } from 'vitest';
import { formatTaille, extensionDe, nomSansExtension } from './format';

describe('format', () => {
  it('formatTaille', () => {
    expect(formatTaille(0)).toBe('0 o');
    expect(formatTaille(1024)).toBe('1.00 Ko');
    expect(formatTaille(1048576)).toBe('1.00 Mo');
  });
  it('extensionDe', () => {
    expect(extensionDe('a.PDF')).toBe('pdf');
    expect(extensionDe('sans')).toBe('');
  });
  it('nomSansExtension', () => {
    expect(nomSansExtension('fichier.docx')).toBe('fichier');
    expect(nomSansExtension('sans')).toBe('sans');
  });
});