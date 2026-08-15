import { createEmptyCore, createProjectGoalConfig, DEFAULT_SETTINGS, SCHEMA_VERSION } from '../domain/defaults';
import type { GoalMilestone, GoalsCoreData, GoalsDataBundle, ProjectGoalConfig } from '../domain/types';
import { isIsoDate } from '../domain/validation';

export interface ParseResult<T> { data: T; recovered: boolean; warnings: string[]; }

const isRecord = (value: unknown): value is Record<string, any> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const number = (value: unknown, fallback = 0): number => typeof value === 'number' && Number.isFinite(value) ? value : fallback;
const string = (value: unknown, fallback = ''): string => typeof value === 'string' ? value : fallback;
const strings = (value: unknown): string[] => Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === 'string' && Boolean(item)))] : [];
const date = (value: unknown): string | null => typeof value === 'string' && isIsoDate(value) ? value : null;

const normalizeConfig = (raw: Record<string, any>, projectId: string, now: number): ProjectGoalConfig => createProjectGoalConfig(projectId, {
  description: typeof raw.description === 'string' ? raw.description : undefined,
  notes: typeof raw.notes === 'string' ? raw.notes : undefined,
  priority: ['low', 'medium', 'high', 'critical'].includes(raw.priority) ? raw.priority : 'medium',
  startDate: date(raw.startDate),
  targetDate: date(raw.targetDate),
  isPinned: Boolean(raw.isPinned),
  createdAt: number(raw.createdAt, now),
  updatedAt: number(raw.updatedAt, now),
}, now);

const normalizeMilestone = (raw: Record<string, any>, id: string, projectId: string, now: number): GoalMilestone => ({
  id,
  projectId,
  title: string(raw.title, 'Untitled milestone').trim() || 'Untitled milestone',
  description: typeof raw.description === 'string' ? raw.description : undefined,
  dueDate: date(raw.dueDate),
  order: Math.max(0, number(raw.order)),
  taskIds: strings(raw.taskIds ?? raw.linkedTaskIds),
  createdAt: number(raw.createdAt, now),
  updatedAt: number(raw.updatedAt, now),
});

const migrateV1 = (raw: Record<string, any>, now: number, warnings: string[]): GoalsCoreData => {
  const core = createEmptyCore(now);
  core.revision = number(raw.revision);
  core.updatedAt = number(raw.updatedAt, now);
  const goalToProject = new Map<string, string>();
  if (isRecord(raw.goals)) {
    for (const [goalId, goal] of Object.entries(raw.goals)) {
      if (!isRecord(goal)) continue;
      const link = Array.isArray(goal.links) ? goal.links.find((item) => isRecord(item) && item.sourceType === 'project' && typeof item.sourceId === 'string') : null;
      const projectId = isRecord(link) ? string(link.sourceId) : isRecord(goal.metadata) ? string(goal.metadata.projectId) : '';
      if (!projectId) { warnings.push(`Legacy goal ${goalId} had no project link and was not migrated.`); continue; }
      goalToProject.set(goalId, projectId);
      core.projectGoals[projectId] = normalizeConfig(goal, projectId, now);
    }
  }
  if (isRecord(raw.milestones)) {
    for (const [id, item] of Object.entries(raw.milestones)) {
      if (!isRecord(item)) continue;
      const projectId = goalToProject.get(string(item.goalId));
      if (projectId) core.milestones[id] = normalizeMilestone(item, id, projectId, now);
    }
  }
  warnings.push('Migrated project-linked goals and milestones to the Project Kanban model; Areas, Key Results, Check-ins and manual lifecycle data were retired.');
  return core;
};

export const parseCoreData = (rawText: string | null): ParseResult<GoalsCoreData> => {
  if (!rawText) return { data: createEmptyCore(), recovered: false, warnings: [] };
  const warnings: string[] = [];
  try {
    const raw = JSON.parse(rawText) as unknown;
    if (!isRecord(raw)) throw new Error('Root is not an object.');
    const now = Date.now();
    if (raw.schemaVersion !== SCHEMA_VERSION) {
      const migrated = migrateV1(raw, now, warnings);
      return { data: migrated, recovered: true, warnings };
    }
    const core = createEmptyCore(now);
    core.revision = number(raw.revision);
    core.updatedAt = number(raw.updatedAt, now);
    if (isRecord(raw.projectGoals)) for (const [projectId, config] of Object.entries(raw.projectGoals)) if (isRecord(config)) core.projectGoals[projectId] = normalizeConfig(config, projectId, now);
    if (isRecord(raw.milestones)) for (const [id, item] of Object.entries(raw.milestones)) if (isRecord(item)) {
      const projectId = string(item.projectId);
      if (projectId) core.milestones[id] = normalizeMilestone(item, id, projectId, now);
      else warnings.push(`Milestone ${id} had no project and was skipped.`);
    }
    core.settings = {
      ...DEFAULT_SETTINGS,
      ...(isRecord(raw.settings) ? raw.settings : {}),
      dueSoonDays: Math.max(1, number(raw.settings?.dueSoonDays, DEFAULT_SETTINGS.dueSoonDays)),
      sidebarCollapsed: Boolean(raw.settings?.sidebarCollapsed),
      healthThresholds: { ...DEFAULT_SETTINGS.healthThresholds, ...(isRecord(raw.settings?.healthThresholds) ? raw.settings.healthThresholds : {}) },
    };
    core.deletedEntities = Array.isArray(raw.deletedEntities) ? raw.deletedEntities.filter(isRecord).map((item) => ({ entityType: item.entityType, entityId: string(item.entityId), deletedAt: number(item.deletedAt) })).filter((item) => ['milestone', 'project_config'].includes(item.entityType) && item.entityId) as GoalsCoreData['deletedEntities'] : [];
    return { data: core, recovered: warnings.length > 0, warnings };
  } catch (error) {
    return { data: createEmptyCore(), recovered: true, warnings: [`Goals data could not be parsed: ${error instanceof Error ? error.message : 'unknown error'}`] };
  }
};

export const parseImportBundle = (text: string): GoalsDataBundle => {
  const raw = JSON.parse(text) as unknown;
  if (!isRecord(raw) || !isRecord(raw.core)) throw new Error('This is not a Goals export bundle.');
  const parsed = parseCoreData(JSON.stringify(raw.core));
  return { exportVersion: 2, exportedAt: number(raw.exportedAt, Date.now()), pluginVersion: string(raw.pluginVersion, 'unknown'), core: parsed.data };
};
