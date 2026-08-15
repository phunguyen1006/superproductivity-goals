import type { GoalMilestone, GoalsCoreData, GoalsSettings, ProjectGoalConfig } from './types';

export const PLUGIN_VERSION = '2.0.2';
export const SCHEMA_VERSION = 2;
export const CORE_STORAGE_KEY = 'goals-core';

export const DEFAULT_SETTINGS: GoalsSettings = {
  dueSoonDays: 7,
  sidebarCollapsed: false,
  healthThresholds: { ahead: 10, onTrack: -5, atRisk: -20 },
};

export const newId = (prefix: string): string =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;

export const createEmptyCore = (now = Date.now()): GoalsCoreData => ({
  schemaVersion: SCHEMA_VERSION,
  revision: 0,
  updatedAt: now,
  projectGoals: {},
  milestones: {},
  settings: structuredClone(DEFAULT_SETTINGS),
  deletedEntities: [],
});

export const createProjectGoalConfig = (
  projectId: string,
  input: Partial<ProjectGoalConfig> = {},
  now = Date.now(),
): ProjectGoalConfig => ({
  projectId,
  description: input.description,
  notes: input.notes,
  priority: input.priority ?? 'medium',
  startDate: input.startDate ?? null,
  targetDate: input.targetDate ?? null,
  isPinned: input.isPinned ?? false,
  createdAt: input.createdAt ?? now,
  updatedAt: input.updatedAt ?? now,
});

export const createMilestone = (
  projectId: string,
  title: string,
  order: number,
  input: Partial<GoalMilestone> = {},
  now = Date.now(),
): GoalMilestone => ({
  id: input.id ?? newId('milestone'),
  projectId,
  title: title.trim(),
  description: input.description,
  dueDate: input.dueDate ?? null,
  order,
  taskIds: [...new Set(input.taskIds ?? [])],
  createdAt: input.createdAt ?? now,
  updatedAt: input.updatedAt ?? now,
});
