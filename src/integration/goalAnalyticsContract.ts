import type { GoalsCoreData } from '../domain/types';

export interface GoalAnalyticsReadModel {
  contractVersion: 2;
  generatedAt: number;
  projectGoals: Readonly<GoalsCoreData['projectGoals']>;
  milestones: Readonly<GoalsCoreData['milestones']>;
}

export const createGoalAnalyticsReadModel = (core: GoalsCoreData): GoalAnalyticsReadModel => ({
  contractVersion: 2,
  generatedAt: Date.now(),
  projectGoals: structuredClone(core.projectGoals),
  milestones: structuredClone(core.milestones),
});
