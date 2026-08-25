import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CalendarService } from './calendar.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  createCalendarEventSchema,
  queryCalendarSchema,
  CreateCalendarEventDto,
  QueryCalendarDto,
} from '@domate/contracts';

@ApiTags('Calendar')
@Controller('calendar')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get()
  @ApiOperation({ summary: 'Get unified calendar items (tasks, reminders, events)' })
  async getUnifiedItems(
    @CurrentUser('sub') userId: string,
    @Query(new ZodValidationPipe(queryCalendarSchema)) query: QueryCalendarDto
  ) {
    return this.calendarService.getUnifiedCalendarItems(userId, query);
  }

  @Post('events')
  @ApiOperation({ summary: 'Create custom calendar event' })
  async createEvent(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(createCalendarEventSchema)) dto: CreateCalendarEventDto
  ) {
    return this.calendarService.createEvent(userId, dto);
  }

  @Delete('events/:id')
  @ApiOperation({ summary: 'Delete custom calendar event' })
  async deleteEvent(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.calendarService.deleteEvent(userId, id);
  }
}
