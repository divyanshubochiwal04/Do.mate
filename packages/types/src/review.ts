export enum ReviewStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CHANGES_REQUESTED = 'CHANGES_REQUESTED',
  REWORK = 'REWORK',
}

export interface Review {
  id: string;
  taskId: string;
  requesterId: string;
  reviewerId?: string | null;
  status: ReviewStatus;
  feedback?: string | null;
  checklist: Array<{
    item: string;
    checked: boolean;
  }>;
  submittedAt: Date;
  reviewedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
