import { describe, expect, it } from 'vitest';
import { buildNativeIndexes } from '../src/api/taskLoader';
import { createMilestone } from '../src/domain/defaults';
import { GoalsStore } from '../src/stores/goalsStore';
import { renderDetail, type ViewContext } from '../src/ui/renderers';
import { native, project, task } from './helpers';

describe('milestone Kanban rendering', () => {
  it('renders Unassigned and milestone columns with task-based progress', () => {
    const data = native([
      task('planned', { title: 'Planned task', projectId: 'p', isDone: true }),
      task('loose', { title: 'Loose task', projectId: 'p' }),
    ], [], [project('p', { title: 'Launch project' })]);
    const store = new GoalsStore();
    store.core.milestones.plan = createMilestone('p', 'Planning', 0, { id: 'plan', taskIds: ['planned'] }, 1);
    const indexes = buildNativeIndexes(data);
    const ctx: ViewContext = {
      core: store.core,
      derived: store.deriveAll(data, indexes),
      indexes,
      selectedProjectId: 'p',
      search: '',
      capabilities: {
        hostRuntime: true, syncedPersistence: true, keyedPersistence: true, archivedTasks: true,
        taskCreation: true, taskUpdate: true, taskEvents: true, projectEvents: true,
        projectCreation: true, projectUpdate: true, appState: false, taskNavigation: true,
        notifications: true, downloads: true, pluginToPlugin: false, platform: 'test', appVersion: 'test',
      },
    };
    const html = renderDetail(ctx);
    expect(html).toContain('Milestone Kanban');
    expect(html).toContain('Unassigned');
    expect(html).toContain('Planning');
    expect(html).toContain('1/1 complete');
    expect(html).toContain('Planned task');
    expect(html).toContain('Loose task');
    expect(html).not.toContain('Key Results');
    expect(html).not.toContain('Check-ins');
    expect(html).not.toContain('No data');
    expect(html).not.toContain('Project progress from native tasks.');
  });
});
