import { SCHEMA_VERSION } from '../domain/defaults';

export interface MigrationOutcome {
  document: Record<string, unknown>;
  fromVersion: number;
  toVersion: number;
  changed: boolean;
  notes: string[];
}

export const migrateDocument = (input: Record<string, unknown>): MigrationOutcome => {
  const fromVersion = typeof input.schemaVersion === 'number' ? input.schemaVersion : 0;
  if (fromVersion > SCHEMA_VERSION) return { document: structuredClone(input), fromVersion, toVersion: fromVersion, changed: false, notes: [`Document schema v${fromVersion} is newer than supported v${SCHEMA_VERSION}.`] };
  if (fromVersion === SCHEMA_VERSION) return { document: structuredClone(input), fromVersion, toVersion: SCHEMA_VERSION, changed: false, notes: [] };
  return { document: structuredClone(input), fromVersion, toVersion: SCHEMA_VERSION, changed: true, notes: ['Legacy data is normalized by parseCoreData into the Project Kanban schema.'] };
};
