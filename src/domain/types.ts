import type { Project, Tag, Task } from '@super-productivity/plugin-api';

export type EntityId = string;
export type IsoDate = string;
export type GoalPriority = 'low' | 'medium' | 'high' | 'critical';
export type GoalHealth = 'ahead' | 'on_track' | 'at_risk' | 'off_track' | 'no_data';

export type NativeProject = Project & {
  isDone?: boolean;
  doneOn?: number | null;
};

export interface ProjectGoalConfig {
  projectId: EntityId;
  description?: string;
  notes?: string;
  priority: GoalPriority;
  startDate: IsoDate | null;
  targetDate: IsoDate | null;
  isPinned: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface GoalMilestone {
  id: EntityId;
  projectId: EntityId;
  title: string;
  description?: string;
  dueDate: IsoDate | null;
  order: number;
  taskIds: EntityId[];
  createdAt: number;
  updatedAt: number;
}

export interface HealthThresholds {
  ahead: number;
  onTrack: number;
  atRisk: number;
}

export interface GoalsSettings {
  dueSoonDays: number;
  sidebarCollapsed: boolean;
  healthThresholds: HealthThresholds;
}

export interface DeletedEntity {
  entityType: 'milestone' | 'project_config';
  entityId: EntityId;
  deletedAt: number;
}

export interface GoalsCoreData {
  schemaVersion: number;
  revision: number;
  updatedAt: number;
  projectGoals: Record<EntityId, ProjectGoalConfig>;
  milestones: Record<EntityId, GoalMilestone>;
  settings: GoalsSettings;
  deletedEntities: DeletedEntity[];
}

export interface GoalsDataBundle {
  exportVersion: 2;
  exportedAt: number;
  pluginVersion: string;
  core: GoalsCoreData;
}

export interface NativeData {
  tasks: Task[];
  archivedTasks: Task[];
  projects: NativeProject[];
  tags: Tag[];
  loadedAt: number;
}

export interface NativeIndexes {
  taskById: Map<string, Task>;
  archivedTaskIds: Set<string>;
  tasksByProject: Map<string, Set<string>>;
  tasksByTag: Map<string, Set<string>>;
  projectById: Map<string, NativeProject>;
  tagById: Map<string, Tag>;
}

export interface TaskProgress {
  taskIds: string[];
  completed: number;
  open: number;
  total: number;
  progress: number;
  trackedTimeMs: number;
  estimatedTimeMs: number;
  overdue: number;
  dueSoon: number;
  missingIds: string[];
}

export interface MilestoneDerived {
  milestone: GoalMilestone;
  tasks: Task[];
  progress: TaskProgress;
}

export interface HealthResult {
  health: GoalHealth;
  expectedProgress: number | null;
  actualProgress: number;
  difference: number | null;
  explanation: string;
}

export interface ProjectGoalDerived {
  project: NativeProject;
  config: ProjectGoalConfig;
  tasks: Task[];
  progress: TaskProgress;
  health: HealthResult;
  milestones: MilestoneDerived[];
  unassignedTasks: Task[];
  assignedCount: number;
}
