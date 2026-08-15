import type { Task } from '@super-productivity/plugin-api';
import type { GoalMilestone, NativeIndexes, TaskProgress } from '../domain/types';
import { clamp } from '../domain/validation';
import { daysUntil } from './healthEngine';

export const projectTasks = (projectId: string, indexes: NativeIndexes): Task[] =>
  [...(indexes.tasksByProject.get(projectId) ?? [])]
    .map((id) => indexes.taskById.get(id))
    .filter((task): task is Task => Boolean(task) && !task?.parentId);

export const calculateTaskProgress = (
  taskIds: Iterable<string>,
  indexes: NativeIndexes,
  dueSoonDays = 7,
  now = Date.now(),
): TaskProgress => {
  const ids = [...new Set(taskIds)];
  const tasks: Task[] = [];
  const missingIds: string[] = [];
  for (const id of ids) {
    const task = indexes.taskById.get(id);
    if (!task) missingIds.push(id);
    else if (!task.parentId) tasks.push(task);
  }
  const completed = tasks.filter((task) => task.isDone).length;
  const total = tasks.length + missingIds.length;
  const due = tasks.filter((task) => !task.isDone && task.dueDay).map((task) => daysUntil(task.dueDay!, now));
  return {
    taskIds: [...tasks.map((task) => task.id), ...missingIds],
    completed,
    open: Math.max(0, total - completed),
    total,
    progress: total ? clamp(completed / total * 100) : 0,
    trackedTimeMs: tasks.reduce((sum, task) => sum + Math.max(0, task.timeSpent || 0), 0),
    estimatedTimeMs: tasks.reduce((sum, task) => sum + Math.max(0, task.timeEstimate || 0), 0),
    overdue: due.filter((days) => days < 0).length,
    dueSoon: due.filter((days) => days >= 0 && days <= dueSoonDays).length,
    missingIds,
  };
};

export const calculateProjectProgress = (
  projectId: string,
  indexes: NativeIndexes,
  dueSoonDays = 7,
  now = Date.now(),
): TaskProgress => calculateTaskProgress(projectTasks(projectId, indexes).map((task) => task.id), indexes, dueSoonDays, now);

export const calculateMilestoneProgress = (
  milestone: GoalMilestone,
  indexes: NativeIndexes,
  dueSoonDays = 7,
  now = Date.now(),
): TaskProgress => calculateTaskProgress(
  milestone.taskIds.filter((id) => {
    const task = indexes.taskById.get(id);
    return !task || task.projectId === milestone.projectId;
  }),
  indexes,
  dueSoonDays,
  now,
);
