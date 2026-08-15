import type { GoalsCoreData, NativeIndexes } from '../domain/types';
import { isIsoDate } from '../domain/validation';

export interface DataQualityIssue { severity: 'warning' | 'error'; type: string; entityId?: string; message: string; }

export const inspectDataQuality = (core: GoalsCoreData, indexes: NativeIndexes): DataQualityIssue[] => {
  const issues: DataQualityIssue[] = [];
  for (const config of Object.values(core.projectGoals)) {
    if (!indexes.projectById.has(config.projectId)) issues.push({ severity: 'warning', type: 'missing_project', entityId: config.projectId, message: `Configuration references missing project ${config.projectId}.` });
    if (config.startDate && !isIsoDate(config.startDate) || config.targetDate && !isIsoDate(config.targetDate) || config.startDate && config.targetDate && config.targetDate < config.startDate) issues.push({ severity: 'error', type: 'invalid_date', entityId: config.projectId, message: `Project ${config.projectId} has an invalid date range.` });
  }
  for (const milestone of Object.values(core.milestones)) {
    if (!indexes.projectById.has(milestone.projectId)) issues.push({ severity: 'warning', type: 'orphan_milestone', entityId: milestone.id, message: `${milestone.title} references a missing project.` });
    milestone.taskIds.filter((id) => !indexes.taskById.has(id)).forEach((id) => issues.push({ severity: 'warning', type: 'missing_task', entityId: milestone.id, message: `${milestone.title} references missing task ${id}.` }));
    milestone.taskIds.filter((id) => {
      const task = indexes.taskById.get(id);
      return Boolean(task) && task?.projectId !== milestone.projectId;
    }).forEach((id) => issues.push({ severity: 'error', type: 'wrong_project', entityId: milestone.id, message: `Task ${id} no longer belongs to the milestone project.` }));
  }
  return issues;
};
