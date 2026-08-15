import { describe, expect, it } from 'vitest';
import { calculateExpectedProgress, calculateGoalHealth, daysUntil } from '../src/engine/healthEngine';
import { config } from './helpers';

const thresholds = { ahead: 10, onTrack: -5, atRisk: -20 };
const mid = Date.parse('2026-01-06T00:00:00Z');
const dated = () => config('p', { startDate: '2026-01-01', targetDate: '2026-01-11' });

describe('project delivery health', () => {
  it('calculates elapsed schedule progress', () => expect(calculateExpectedProgress(dated(), mid)).toBe(50));
  it.each([[61, 'ahead'], [47, 'on_track'], [35, 'at_risk'], [20, 'off_track']] as const)(
    'classifies %s%% as %s',
    (actual, expected) => expect(calculateGoalHealth(dated(), actual, true, thresholds, false, mid).health).toBe(expected),
  );
  it('returns no data without tasks', () => expect(calculateGoalHealth(dated(), 0, false, thresholds, false, mid).health).toBe('no_data'));
  it('returns no data without a target date', () => expect(calculateGoalHealth(config('p'), 50, true, thresholds, false, mid).health).toBe('no_data'));
  it('returns no data for archived projects', () => expect(calculateGoalHealth(dated(), 50, true, thresholds, true, mid).health).toBe('no_data'));
  it('handles an identical start and deadline', () => {
    const value = config('p', { startDate: '2026-01-01', targetDate: '2026-01-01' });
    expect(calculateExpectedProgress(value, Date.parse('2025-12-31T23:00:00Z'))).toBe(0);
    expect(calculateExpectedProgress(value, Date.parse('2026-01-01T00:00:00Z'))).toBe(100);
  });
  it('handles date boundaries and leap days', () => {
    expect(daysUntil('2026-03-01', Date.parse('2026-02-28T23:30:00Z'))).toBe(1);
    expect(daysUntil('2028-02-29', Date.parse('2028-02-28T12:00:00Z'))).toBe(1);
  });
});
