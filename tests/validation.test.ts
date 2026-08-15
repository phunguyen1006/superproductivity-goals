import { describe, expect, it } from 'vitest';
import { assertNonEmpty, clamp, isIsoDate, unique, validateDateRange } from '../src/domain/validation';

describe('input validation', () => {
  it('validates ISO dates including leap years', () => {
    expect(isIsoDate('2028-02-29')).toBe(true);
    expect(isIsoDate('2027-02-29')).toBe(false);
  });
  it('prevents target before start', () => expect(() => validateDateRange('2026-08-15', '2026-08-14')).toThrow(/on or after/));
  it('allows an equal start and target', () => expect(() => validateDateRange('2026-08-15', '2026-08-15')).not.toThrow());
  it('rejects blank required text', () => expect(() => assertNonEmpty('  ', 'Title')).toThrow(/required/));
  it('clamps percentages and deduplicates relationships', () => {
    expect(clamp(140)).toBe(100);
    expect(unique(['a', 'a', 'b'])).toEqual(['a', 'b']);
  });
});
