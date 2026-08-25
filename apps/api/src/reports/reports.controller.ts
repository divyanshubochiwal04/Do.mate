import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { generateReportQuerySchema, GenerateReportQueryDto } from '@domate/contracts';

@ApiTags('Reports')
@Controller('reports')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  @ApiOperation({ summary: 'Generate real productivity report from task activity' })
  async getReport(
    @CurrentUser('sub') userId: string,
    @Query(new ZodValidationPipe(generateReportQuerySchema)) query: GenerateReportQueryDto
  ) {
    return this.reportsService.generateReport(userId, query);
  }
}
