import { describe, expect, it } from 'vitest';
import { createEmptyCore } from '../src/domain/defaults';
import type { GoalsCoreData } from '../src/domain/types';
import { MilestoneService } from '../src/services/services';
import type { GoalsStore } from '../src/stores/goalsStore';

const setup = () => {
  const core = createEmptyCore(1);
  const store = {
    core,
    mutateCore(mutator: (draft: GoalsCoreData) => void) { mutator(core); },
  } as unknown as GoalsStore;
  return { core, service: new MilestoneService(store) };
};

describe('milestone Kanban assignment', () => {
  it('creates ordered columns for a project', () => {
    const { service } = setup();
    expect(service.create('p', 'Plan').order).toBe(0);
    expect(service.create('p', 'Ship').order).toBe(1);
  });

  it('moves a task to exactly one milestone in its project', () => {
    const { core, service } = setup();
    const first = service.create('p', 'Plan');
    const second = service.create('p', 'Ship');
    service.moveTask('p', 'task', first.id);
    service.moveTask('p', 'task', second.id);
    expect(core.milestones[first.id]?.taskIds).toEqual([]);
    expect(core.milestones[second.id]?.taskIds).toEqual(['task']);
  });

  it('moves a task back to Unassigned without deleting the task', () => {
    const { core, service } = setup();
    const column = service.create('p', 'Plan');
    service.moveTask('p', 'task', column.id);
    service.moveTask('p', 'task', null);
    expect(core.milestones[column.id]?.taskIds).toEqual([]);
  });

  it('rejects a destination from another project', () => {
    const { service } = setup();
    const column = service.create('other', 'Other');
    expect(() => service.moveTask('p', 'task', column.id)).toThrow(/does not belong/);
  });

  it('deletes only the milestone relationship', () => {
    const { core, service } = setup();
    const column = service.create('p', 'Plan');
    service.moveTask('p', 'task', column.id);
    service.delete(column.id);
    expect(core.milestones[column.id]).toBeUndefined();
    expect(core.deletedEntities.at(-1)).toMatchObject({ entityType: 'milestone', entityId: column.id });
  });
});
