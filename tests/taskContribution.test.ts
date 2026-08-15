import { describe, expect, it } from 'vitest';
import { buildNativeIndexes } from '../src/api/taskLoader';
import { createMilestone, createProjectGoalConfig } from '../src/domain/defaults';
import { calculateAnalytics } from '../src/engine/analyticsEngine';
import { GoalsStore } from '../src/stores/goalsStore';
import { native, project, task } from './helpers';

describe('statistics derived from native projects and tasks', () => {
  it('aggregates completion, time, milestones, health and assignment coverage', () => {
    const data = native([
      task('a', { projectId: 'p', isDone: true, timeSpent: 30, timeEstimate: 50 }),
      task('b', { projectId: 'p', timeSpent: 10, timeEstimate: 50 }),
      task('c', { projectId: 'q', isDone: true }),
    ], [], [project('p'), project('q'), project('archived', { isArchived: true })]);
    const store = new GoalsStore();
    store.core.projectGoals.p = createProjectGoalConfig('p', { startDate: '2026-08-01', targetDate: '2026-08-31' }, Date.parse('2026-08-01T00:00:00Z'));
    store.core.milestones.m = createMilestone('p', 'Plan', 0, { id: 'm', taskIds: ['a'] }, 1);
    const analytics = calculateAnalytics(store.deriveAll(data, buildNativeIndexes(data)));
    expect(analytics).toMatchObject({
      activeProjects: 2,
      archivedProjects: 1,
      totalTasks: 3,
      completedTasks: 2,
      openTasks: 1,
      totalTrackedTimeMs: 40,
      totalEstimatedTimeMs: 100,
      milestones: 1,
      completedMilestones: 1,
      assignedTasks: 1,
    });
    expect(analytics.taskCompletionRate).toBeCloseTo(200 / 3);
    expect(analytics.assignmentCoverage).toBeCloseTo(100 / 3);
  });

  it('does not count archived-project tasks in active statistics', () => {
    const data = native([task('a', { projectId: 'archived', isDone: true })], [], [project('archived', { isArchived: true })]);
    const store = new GoalsStore();
    const analytics = calculateAnalytics(store.deriveAll(data, buildNativeIndexes(data)));
    expect(analytics).toMatchObject({ activeProjects: 0, archivedProjects: 1, totalTasks: 0 });
  });

  it('does not expose the built-in Inbox as a goal', () => {
    const data = native(
      [task('inbox-task', { projectId: 'INBOX_PROJECT' }), task('work-task', { projectId: 'work' })],
      [],
      [project('INBOX_PROJECT', { title: 'Inbox', icon: 'inbox' }), project('work', { title: 'Work' })],
    );
    const store = new GoalsStore();
    expect(store.deriveAll(data, buildNativeIndexes(data)).map((item) => item.project.title)).toEqual(['Work']);
  });
});
