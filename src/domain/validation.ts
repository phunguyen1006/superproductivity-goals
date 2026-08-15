export class DomainValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainValidationError';
  }
}

export const clamp = (value: number, min = 0, max = 100): number =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;

export const isIsoDate = (value: string | null | undefined): value is string => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export const validateDateRange = (startDate: string | null, targetDate: string | null): void => {
  if (startDate && !isIsoDate(startDate)) throw new DomainValidationError('Start date is invalid.');
  if (targetDate && !isIsoDate(targetDate)) throw new DomainValidationError('Target date is invalid.');
  if (startDate && targetDate && targetDate < startDate) throw new DomainValidationError('Target date must be on or after the start date.');
};

export const assertNonEmpty = (value: string, label: string): void => {
  if (!value.trim()) throw new DomainValidationError(`${label} is required.`);
};

export const unique = <T>(values: T[]): T[] => [...new Set(values)];
