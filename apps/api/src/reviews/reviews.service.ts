import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DependenciesService } from '../tasks/dependencies.service';
import { RequestReviewDto, SubmitReviewVerdictDto } from '@domate/contracts';
import { ReviewStatus, TaskStatus } from '@domate/types';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dependenciesService: DependenciesService
  ) {}

  async requestReview(userId: string, dto: RequestReviewDto) {
    const task = await this.prisma.task.findFirst({
      where: { id: dto.taskId, userId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    // Set task status to READY_FOR_REVIEW
    await this.prisma.task.update({
      where: { id: dto.taskId },
      data: { status: TaskStatus.READY_FOR_REVIEW },
    });

    return this.prisma.review.create({
      data: {
        taskId: dto.taskId,
        requesterId: userId,
        reviewerId: dto.reviewerId,
        status: ReviewStatus.PENDING,
        checklist: dto.checklist as any,
      },
      include: { task: true, requester: true },
    });
  }

  async getReviewQueue(userId: string) {
    return this.prisma.review.findMany({
      where: {
        OR: [{ reviewerId: userId }, { requesterId: userId }],
      },
      include: { task: true, requester: true, reviewer: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async submitVerdict(userId: string, reviewId: string, dto: SubmitReviewVerdictDto) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      include: { task: true },
    });

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    let nextTaskStatus: TaskStatus;
    if (dto.status === ReviewStatus.APPROVED) {
      nextTaskStatus = TaskStatus.COMPLETED;
    } else if (dto.status === ReviewStatus.REJECTED || dto.status === ReviewStatus.CHANGES_REQUESTED) {
      nextTaskStatus = TaskStatus.IN_PROGRESS;
    } else {
      throw new BadRequestException('Invalid verdict');
    }

    const [updatedReview] = await this.prisma.$transaction([
      this.prisma.review.update({
        where: { id: reviewId },
        data: {
          status: dto.status as any,
          feedback: dto.feedback,
          reviewerId: userId,
          reviewedAt: new Date(),
        },
      }),
      this.prisma.task.update({
        where: { id: review.taskId },
        data: {
          status: nextTaskStatus,
          completedAt: nextTaskStatus === TaskStatus.COMPLETED ? new Date() : null,
        },
      }),
    ]);

    if (nextTaskStatus === TaskStatus.COMPLETED) {
      await this.dependenciesService.handleTaskCompletion(review.taskId);
    }

    return updatedReview;
  }
}
