export enum DependencyType {
  BLOCKS = 'BLOCKS',
  BLOCKED_BY = 'BLOCKED_BY',
  DEPENDS_ON = 'DEPENDS_ON',
  RELATED_TO = 'RELATED_TO',
  DUPLICATES = 'DUPLICATES',
  FOLLOWS = 'FOLLOWS',
  PRECEDES = 'PRECEDES',
}

export interface TaskDependency {
  id: string;
  sourceTaskId: string;
  targetTaskId: string;
  type: DependencyType;
  createdAt: Date;
}

export interface DependencyGraphNode {
  taskId: string;
  title: string;
  status: string;
  isBlocked: boolean;
  dependencies: Array<{
    targetTaskId: string;
    type: DependencyType;
  }>;
  dependents: Array<{
    sourceTaskId: string;
    type: DependencyType;
  }>;
}

export interface BlockerImpactAnalysis {
  blockedTaskId: string;
  blockingTaskId: string;
  downstreamTaskIds: string[];
  isCircular: boolean;
}
