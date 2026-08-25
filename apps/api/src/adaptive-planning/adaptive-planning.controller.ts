import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  applyAdaptivePlanProposalSchema,
  ApplyAdaptivePlanProposalDto,
  createAdaptivePlanProposalSchema,
  CreateAdaptivePlanProposalDto,
  queryAdaptivePlanningSchema,
  QueryAdaptivePlanningDto,
} from '@domate/contracts';
import { AdaptivePlanningService } from './adaptive-planning.service';

@ApiTags('Adaptive Planning')
@Controller('adaptive-planning')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AdaptivePlanningController {
  constructor(private readonly adaptiveService: AdaptivePlanningService) {}

  @Get('today')
  @ApiOperation({ summary: 'Get current adaptive execution assessment, drift signals, and proposal' })
  async getToday(
    @CurrentUser('sub') userId: string,
    @Query(new ZodValidationPipe(queryAdaptivePlanningSchema)) query: QueryAdaptivePlanningDto
  ) {
    return this.adaptiveService.getTodayAssessment(userId, query.date);
  }

  @Post('propose')
  @ApiOperation({ summary: 'Create an adaptive plan proposal without any database mutations' })
  async createProposal(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(createAdaptivePlanProposalSchema)) dto: CreateAdaptivePlanProposalDto
  ) {
    return this.adaptiveService.createProposal(userId, dto);
  }

  @Post('apply')
  @ApiOperation({ summary: 'Apply an approved adaptive plan proposal (verifies freshness)' })
  async applyProposal(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(applyAdaptivePlanProposalSchema)) dto: ApplyAdaptivePlanProposalDto
  ) {
    return this.adaptiveService.applyProposal(userId, dto);
  }
}
