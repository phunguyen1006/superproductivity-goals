import { describe, expect, it } from 'vitest';
import { calculateMilestoneProgress, calculateProjectProgress, calculateTaskProgress, projectTasks } from '../src/engine/progressEngine';
import { indexes, milestone, project, task } from './helpers';

describe('project and milestone progress', () => {
  it('calculates project progress from completed top-level tasks', () => {
    const idx = indexes([
      task('a', { projectId: 'p', isDone: true }), task('b', { projectId: 'p', isDone: true }),
      task('c', { projectId: 'p' }), task('d', { projectId: 'p' }),
    ], [], [project('p')]);
    expect(calculateProjectProgress('p', idx).progress).toBe(50);
  });

  it('calculates each milestone only from its assigned tasks', () => {
    const idx = indexes([task('a', { projectId: 'p', isDone: true }), task('b', { projectId: 'p' })]);
    const value = calculateMilestoneProgress(milestone('m', 'p', ['a', 'b']), idx);
    expect(value).toMatchObject({ completed: 1, total: 2, progress: 50 });
  });

  it('does not double count subtasks', () => {
    const idx = indexes([task('parent', { projectId: 'p', subTaskIds: ['child'] }), task('child', { projectId: 'p', parentId: 'parent', isDone: true })]);
    expect(projectTasks('p', idx).map((item) => item.id)).toEqual(['parent']);
    expect(calculateProjectProgress('p', idx).total).toBe(1);
  });

  it('keeps missing milestone relationships visible in the denominator', () => {
    const idx = indexes([task('a', { projectId: 'p', isDone: true })]);
    const value = calculateMilestoneProgress(milestone('m', 'p', ['a', 'missing']), idx);
    expect(value.progress).toBe(50);
    expect(value.missingIds).toEqual(['missing']);
  });

  it('ignores a task that now belongs to another project', () => {
    const idx = indexes([task('a', { projectId: 'other', isDone: true })]);
    expect(calculateMilestoneProgress(milestone('m', 'p', ['a']), idx).total).toBe(0);
  });

  it('uses active task data when active and archived collections overlap', () => {
    const idx = indexes([task('a', { projectId: 'p', title: 'active', isDone: true })], [task('a', { projectId: 'p', title: 'archived' })]);
    expect(idx.taskById.get('a')?.title).toBe('active');
    expect(calculateProjectProgress('p', idx).progress).toBe(100);
  });

  it('aggregates time and due-date statistics', () => {
    const now = Date.parse('2026-08-15T12:00:00Z');
    const idx = indexes([
      task('late', { projectId: 'p', dueDay: '2026-08-14', timeSpent: 10, timeEstimate: 20 }),
      task('soon', { projectId: 'p', dueDay: '2026-08-18', timeSpent: 30, timeEstimate: 40 }),
    ]);
    expect(calculateTaskProgress(['late', 'soon'], idx, 7, now)).toMatchObject({ overdue: 1, dueSoon: 1, trackedTimeMs: 40, estimatedTimeMs: 60 });
  });

  it('reports zero progress for an empty project', () => expect(calculateProjectProgress('empty', indexes()).progress).toBe(0));
});
