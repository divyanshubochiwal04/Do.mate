import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DayPlansService } from './day-plans.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  createDayPlanSchema,
  updateDayPlanItemSchema,
  replanDaySchema,
  addSingleDayPlanItemSchema,
  CreateDayPlanDto,
  UpdateDayPlanItemDto,
  ReplanDayDto,
  AddSingleDayPlanItemDto,
} from '@domate/contracts';

@ApiTags('Day Plans')
@Controller('day-plans')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DayPlansController {
  constructor(private readonly dayPlansService: DayPlansService) {}

  @Get('today')
  @ApiOperation({ summary: 'Get or auto-generate today plan' })
  async getTodayPlan(
    @CurrentUser('sub') userId: string,
    @Query('date') date?: string
  ) {
    return this.dayPlansService.getTodayPlan(userId, date);
  }

  @Post()
  @ApiOperation({ summary: 'Create explicit day plan' })
  async create(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(createDayPlanSchema)) dto: CreateDayPlanDto
  ) {
    return this.dayPlansService.create(userId, dto);
  }

  @Post('items')
  @ApiOperation({ summary: 'Add a single task to day plan' })
  async addItem(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(addSingleDayPlanItemSchema)) dto: AddSingleDayPlanItemDto
  ) {
    return this.dayPlansService.addItem(userId, dto);
  }

  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Update day plan item status or duration' })
  async updateItem(
    @CurrentUser('sub') userId: string,
    @Param('itemId') itemId: string,
    @Body(new ZodValidationPipe(updateDayPlanItemSchema)) dto: UpdateDayPlanItemDto
  ) {
    return this.dayPlansService.updateItem(userId, itemId, dto);
  }

  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Remove an item from day plan' })
  async deleteItem(
    @CurrentUser('sub') userId: string,
    @Param('itemId') itemId: string
  ) {
    return this.dayPlansService.deleteItem(userId, itemId);
  }

  @Post('replan')
  @ApiOperation({ summary: 'Live recalculation/replanning of day schedule' })
  async replan(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(replanDaySchema)) dto: ReplanDayDto
  ) {
    return this.dayPlansService.replan(userId, dto);
  }
}
