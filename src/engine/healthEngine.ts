import type { HealthResult, HealthThresholds, ProjectGoalConfig } from '../domain/types';

const utcDay = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

export const calculateExpectedProgress = (config: ProjectGoalConfig, now = Date.now()): number | null => {
  if (!config.targetDate) return null;
  const end = utcDay(config.targetDate);
  const start = config.startDate ? utcDay(config.startDate) : config.createdAt;
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  if (end === start) return now >= end ? 100 : 0;
  return Math.min(100, Math.max(0, (now - start) / (end - start) * 100));
};

export const calculateGoalHealth = (
  config: ProjectGoalConfig,
  actualProgress: number,
  hasTasks: boolean,
  thresholds: HealthThresholds,
  isArchived = false,
  now = Date.now(),
): HealthResult => {
  if (isArchived) return { health: 'no_data', expectedProgress: null, actualProgress, difference: null, explanation: 'Health is not calculated for archived projects.' };
  if (!hasTasks) return { health: 'no_data', expectedProgress: null, actualProgress, difference: null, explanation: 'This project has no tasks yet.' };
  const expectedProgress = calculateExpectedProgress(config, now);
  if (expectedProgress === null) return { health: 'no_data', expectedProgress: null, actualProgress, difference: null, explanation: 'Add a target date to calculate delivery health.' };
  const difference = actualProgress - expectedProgress;
  const health = difference >= thresholds.ahead ? 'ahead' : difference >= thresholds.onTrack ? 'on_track' : difference >= thresholds.atRisk ? 'at_risk' : 'off_track';
  return { health, expectedProgress, actualProgress, difference, explanation: `Expected ${expectedProgress.toFixed(1)}%, actual ${actualProgress.toFixed(1)}%, difference ${difference >= 0 ? '+' : ''}${difference.toFixed(1)}pp.` };
};

export const daysUntil = (isoDate: string, now = Date.now()): number => {
  const today = new Date(now); today.setUTCHours(0, 0, 0, 0);
  return Math.ceil((utcDay(isoDate) - today.getTime()) / 86_400_000);
};
