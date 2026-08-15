import { describe, expect, it } from 'vitest';
import { createEmptyCore, createMilestone } from '../src/domain/defaults';
import { migrateDocument } from '../src/persistence/migration';
import { parseCoreData, parseImportBundle } from '../src/persistence/schema';

describe('schema v2 and migration', () => {
  it('loads empty v2 data', () => expect(parseCoreData(null).data.schemaVersion).toBe(2));
  it('defaults the sidebar to expanded and preserves a collapsed preference', () => {
    expect(parseCoreData(null).data.settings.sidebarCollapsed).toBe(false);
    const core = createEmptyCore(1);
    core.settings.sidebarCollapsed = true;
    expect(parseCoreData(JSON.stringify(core)).data.settings.sidebarCollapsed).toBe(true);
  });
  it('round-trips project configs and milestones', () => {
    const core = createEmptyCore(1);
    core.projectGoals.p = { projectId: 'p', priority: 'high', startDate: null, targetDate: null, isPinned: true, createdAt: 1, updatedAt: 1 };
    core.milestones.m = createMilestone('p', 'Plan', 0, { id: 'm', taskIds: ['a'] }, 1);
    const parsed = parseCoreData(JSON.stringify(core)).data;
    expect(parsed.projectGoals.p?.priority).toBe('high');
    expect(parsed.milestones.m?.taskIds).toEqual(['a']);
  });
  it('recovers invalid JSON without crashing', () => {
    const parsed = parseCoreData('{broken');
    expect(parsed.recovered).toBe(true);
    expect(parsed.data.projectGoals).toEqual({});
  });
  it('migrates project-linked v1 goals and their milestones', () => {
    const parsed = parseCoreData(JSON.stringify({
      schemaVersion: 1,
      goals: { g: { id: 'g', title: 'Old', priority: 'high', links: [{ sourceType: 'project', sourceId: 'p' }] } },
      milestones: { m: { id: 'm', goalId: 'g', title: 'Ship', linkedTaskIds: ['a'] } },
      keyResults: { retired: {} },
      checkIns: { retired: {} },
    }));
    expect(parsed.data.projectGoals.p?.priority).toBe('high');
    expect(parsed.data.milestones.m).toMatchObject({ projectId: 'p', taskIds: ['a'] });
    expect(parsed.warnings.join(' ')).toMatch(/Key Results, Check-ins/);
  });
  it('drops legacy goals that have no project link', () => {
    const parsed = parseCoreData(JSON.stringify({ schemaVersion: 1, goals: { g: { id: 'g', title: 'Standalone' } } }));
    expect(parsed.data.projectGoals).toEqual({});
    expect(parsed.warnings.join(' ')).toMatch(/no project link/);
  });
  it('rejects an unrelated import', () => expect(() => parseImportBundle('{}')).toThrow(/not a Goals export/));
  it('loads a complete export bundle', () => {
    const bundle = parseImportBundle(JSON.stringify({ exportVersion: 2, exportedAt: 1, pluginVersion: '2.0.0', core: createEmptyCore(1) }));
    expect(bundle).toMatchObject({ exportVersion: 2, pluginVersion: '2.0.0' });
  });
  it('provides a migration entrypoint', () => {
    const result = migrateDocument({ schemaVersion: 1, goals: {} });
    expect(result).toMatchObject({ changed: true, toVersion: 2 });
  });
});
