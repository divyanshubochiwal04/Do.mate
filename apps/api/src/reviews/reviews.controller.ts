import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  requestReviewSchema,
  submitReviewVerdictSchema,
  RequestReviewDto,
  SubmitReviewVerdictDto,
} from '@domate/contracts';

@ApiTags('Reviews')
@Controller('reviews')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  @ApiOperation({ summary: 'Request a task review' })
  async requestReview(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(requestReviewSchema)) dto: RequestReviewDto
  ) {
    return this.reviewsService.requestReview(userId, dto);
  }

  @Get('queue')
  @ApiOperation({ summary: 'Get assigned and requested review queue' })
  async getQueue(@CurrentUser('sub') userId: string) {
    return this.reviewsService.getReviewQueue(userId);
  }

  @Post(':id/verdict')
  @ApiOperation({ summary: 'Approve, reject, or request changes on review' })
  async submitVerdict(
    @CurrentUser('sub') userId: string,
    @Param('id') reviewId: string,
    @Body(new ZodValidationPipe(submitReviewVerdictSchema)) dto: SubmitReviewVerdictDto
  ) {
    return this.reviewsService.submitVerdict(userId, reviewId, dto);
  }
}
