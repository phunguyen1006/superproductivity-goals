import type { GoalHealth, GoalPriority } from '../domain/types';

export const escapeHtml = (value: unknown): string => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
export const formatPercent = (value: number, precision = 0): string => `${Number.isFinite(value) ? value.toFixed(precision) : '0'}%`;
export const formatDuration = (milliseconds: number | null | undefined): string => { if (!milliseconds || milliseconds < 0) return '0m'; const minutes = Math.round(milliseconds / 60_000); const hours = Math.floor(minutes / 60); return hours ? `${hours}h${minutes % 60 ? ` ${minutes % 60}m` : ''}` : `${minutes}m`; };
export const formatDate = (iso: string | null | undefined): string => { if (!iso) return 'No deadline'; const date = new Date(`${iso}T00:00:00Z`); return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: date.getUTCFullYear() !== new Date().getUTCFullYear() ? 'numeric' : undefined, timeZone: 'UTC' }).format(date); };
export const titleCase = (value: string): string => value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
export const healthLabel = (health: GoalHealth): string => health === 'ahead' ? 'Ahead' : health === 'no_data' ? 'No data' : titleCase(health);
export const priorityLabel = (priority: GoalPriority): string => titleCase(priority);
export const progressBar = (value: number, label = `${Math.round(value)}%`): string => `<div class="progress-track" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.min(100, Math.max(0, value)))}"><span class="progress-fill" style="width:${Math.min(100, Math.max(0, value))}%"></span></div>`;
export const safeJsonSize = (value: unknown): number => new Blob([JSON.stringify(value)]).size;
