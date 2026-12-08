import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../../src/i18n/i18n.js';
import {
  COMPETITIVE_ERROR_CODES,
  GemParseError,
  competitiveErrorCode,
  competitiveErrorKey,
  parseGem,
} from '../../src/services/competitiveService.js';

describe('competitiveErrorCode', () => {
  it('maps known backend codes to themselves', () => {
    expect(competitiveErrorCode({ code: 'admission_closed' })).toBe('admission_closed');
    expect(competitiveErrorCode({ code: 'version_conflict' })).toBe('version_conflict');
    expect(competitiveErrorCode(new GemParseError('gem_invalid_amount'))).toBe('gem_invalid_amount');
  });

  it('falls back to the generic code and keeps the original as a diagnostic', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      expect(competitiveErrorCode(new Error('Connection lost'))).toBe('unexpected');
      expect(competitiveErrorCode({ code: 'some_future_backend_code' })).toBe('unexpected');
      expect(competitiveErrorCode(undefined)).toBe('unexpected');
      expect(warn).toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it('resolves every known code to a translated catalog message', () => {
    for (const code of COMPETITIVE_ERROR_CODES) {
      const key = competitiveErrorKey(code);
      expect(i18n.t(key), key).toBeTruthy();
      expect(i18n.t(key), key).not.toBe(key);
    }
    expect(i18n.t(competitiveErrorKey('unexpected'))).toBe('Could not complete the request. Refresh and try again.');
  });
});

describe('parseGem', () => {
  it('parses comma decimal input and rejects invalid amounts with coded errors', () => {
    expect(parseGem('1,5')).toBe('1500000000000000000');
    const codeOf = (input: string) => {
      try {
        parseGem(input);
        return expect.unreachable(`'${input}' should have thrown`) as never;
      } catch (error) {
        return (error as GemParseError).code;
      }
    };
    expect(codeOf('-1')).toBe('gem_invalid_amount');
    expect(codeOf('0.1234567890123456789')).toBe('gem_fraction_too_long');
    expect(codeOf('0')).toBe('gem_invalid_amount');
  });
});
