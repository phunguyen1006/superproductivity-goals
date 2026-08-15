import type { ProjectGoalDerived } from '../domain/types';

const mean = (values: number[]): number => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
const median = (values: number[]): number => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
};

export interface GoalAnalytics {
  activeProjects: number;
  archivedProjects: number;
  totalTasks: number;
  completedTasks: number;
  openTasks: number;
  taskCompletionRate: number;
  averageProjectProgress: number;
  medianProjectProgress: number;
  onTrack: number;
  atRisk: number;
  offTrack: number;
  overdueTasks: number;
  dueSoonTasks: number;
  totalTrackedTimeMs: number;
  totalEstimatedTimeMs: number;
  milestones: number;
  completedMilestones: number;
  milestoneCompletionRate: number;
  assignedTasks: number;
  assignmentCoverage: number;
}

export const calculateAnalytics = (derived: ProjectGoalDerived[]): GoalAnalytics => {
  const active = derived.filter((item) => !item.project.isArchived);
  const totalTasks = active.reduce((sum, item) => sum + item.progress.total, 0);
  const completedTasks = active.reduce((sum, item) => sum + item.progress.completed, 0);
  const milestones = active.flatMap((item) => item.milestones);
  const completedMilestones = milestones.filter((item) => item.progress.total > 0 && item.progress.completed === item.progress.total).length;
  const assignedTasks = active.reduce((sum, item) => sum + item.assignedCount, 0);
  return {
    activeProjects: active.length,
    archivedProjects: derived.length - active.length,
    totalTasks,
    completedTasks,
    openTasks: Math.max(0, totalTasks - completedTasks),
    taskCompletionRate: totalTasks ? completedTasks / totalTasks * 100 : 0,
    averageProjectProgress: mean(active.map((item) => item.progress.progress)),
    medianProjectProgress: median(active.map((item) => item.progress.progress)),
    onTrack: active.filter((item) => item.health.health === 'ahead' || item.health.health === 'on_track').length,
    atRisk: active.filter((item) => item.health.health === 'at_risk').length,
    offTrack: active.filter((item) => item.health.health === 'off_track').length,
    overdueTasks: active.reduce((sum, item) => sum + item.progress.overdue, 0),
    dueSoonTasks: active.reduce((sum, item) => sum + item.progress.dueSoon, 0),
    totalTrackedTimeMs: active.reduce((sum, item) => sum + item.progress.trackedTimeMs, 0),
    totalEstimatedTimeMs: active.reduce((sum, item) => sum + item.progress.estimatedTimeMs, 0),
    milestones: milestones.length,
    completedMilestones,
    milestoneCompletionRate: milestones.length ? completedMilestones / milestones.length * 100 : 0,
    assignedTasks,
    assignmentCoverage: totalTasks ? assignedTasks / totalTasks * 100 : 0,
  };
};
