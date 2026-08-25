import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  queryDailyIntelligenceSchema,
  QueryDailyIntelligenceDto,
  queryWeeklyIntelligenceSchema,
  QueryWeeklyIntelligenceDto,
} from '@domate/contracts';
import { IntelligenceService } from './intelligence.service';

@ApiTags('Intelligence')
@Controller('intelligence')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class IntelligenceController {
  constructor(private readonly intelligenceService: IntelligenceService) {}

  @Get('daily')
  @ApiOperation({ summary: 'Get daily deterministic workload, health score, and recommendations' })
  async getDaily(
    @CurrentUser('sub') userId: string,
    @Query(new ZodValidationPipe(queryDailyIntelligenceSchema)) query: QueryDailyIntelligenceDto
  ) {
    return this.intelligenceService.getDailyIntelligence(userId, query.date);
  }

  @Get('weekly')
  @ApiOperation({ summary: 'Get 7-day retrospective intelligence trends and recurring patterns' })
  async getWeekly(
    @CurrentUser('sub') userId: string,
    @Query(new ZodValidationPipe(queryWeeklyIntelligenceSchema)) query: QueryWeeklyIntelligenceDto
  ) {
    return this.intelligenceService.getWeeklyIntelligence(userId, query.date);
  }
}
