import type { Task } from '@super-productivity/plugin-api';
import { buildNativeIndexes } from '../src/api/taskLoader';
import { createMilestone, createProjectGoalConfig } from '../src/domain/defaults';
import type { GoalMilestone, NativeData, NativeProject, ProjectGoalConfig } from '../src/domain/types';

export const task = (id: string, input: Partial<Task> = {}): Task => ({
  id,
  title: input.title ?? id,
  notes: input.notes,
  timeEstimate: input.timeEstimate ?? 0,
  timeSpent: input.timeSpent ?? 0,
  isDone: input.isDone ?? false,
  projectId: input.projectId ?? null,
  tagIds: input.tagIds ?? [],
  parentId: input.parentId ?? null,
  created: input.created ?? 1,
  subTaskIds: input.subTaskIds ?? [],
  timeSpentOnDay: input.timeSpentOnDay,
  doneOn: input.doneOn ?? null,
  dueDay: input.dueDay,
} as Task);

export const project = (id: string, input: Partial<NativeProject> = {}): NativeProject => ({
  id,
  title: input.title ?? id,
  taskIds: input.taskIds ?? [],
  backlogTaskIds: input.backlogTaskIds ?? [],
  noteIds: input.noteIds ?? [],
  isArchived: input.isArchived ?? false,
  created: input.created ?? 1,
  theme: input.theme ?? {},
  advancedCfg: input.advancedCfg ?? {},
  ...input,
} as NativeProject);

export const native = (
  tasks: Task[] = [],
  archivedTasks: Task[] = [],
  projects: NativeProject[] = [],
): NativeData => ({ tasks, archivedTasks, projects, tags: [], loadedAt: 1 });

export const indexes = (tasks: Task[] = [], archivedTasks: Task[] = [], projects: NativeProject[] = []) =>
  buildNativeIndexes(native(tasks, archivedTasks, projects));

export const config = (projectId = 'project', input: Partial<ProjectGoalConfig> = {}): ProjectGoalConfig =>
  createProjectGoalConfig(projectId, input, 1);

export const milestone = (
  id = 'milestone',
  projectId = 'project',
  taskIds: string[] = [],
  input: Partial<GoalMilestone> = {},
): GoalMilestone => createMilestone(projectId, input.title ?? id, input.order ?? 0, { id, taskIds, ...input }, 1);
