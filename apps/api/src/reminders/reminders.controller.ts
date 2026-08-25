import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RemindersService } from './reminders.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  createReminderSchema,
  updateReminderSchema,
  snoozeReminderSchema,
  CreateReminderDto,
  UpdateReminderDto,
  SnoozeReminderDto,
} from '@domate/contracts';

@ApiTags('Reminders')
@Controller('reminders')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new reminder' })
  async create(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(createReminderSchema)) dto: CreateReminderDto
  ) {
    return this.remindersService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all user reminders' })
  async findAll(@CurrentUser('sub') userId: string) {
    return this.remindersService.findAll(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get reminder by ID' })
  async findOne(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.remindersService.findOne(userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update reminder details' })
  async update(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateReminderSchema)) dto: UpdateReminderDto
  ) {
    return this.remindersService.update(userId, id, dto);
  }

  @Post(':id/snooze')
  @ApiOperation({ summary: 'Snooze reminder' })
  async snooze(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(snoozeReminderSchema)) dto: SnoozeReminderDto
  ) {
    return this.remindersService.snooze(userId, id, dto);
  }

  @Post(':id/dismiss')
  @ApiOperation({ summary: 'Dismiss reminder' })
  async dismiss(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.remindersService.dismiss(userId, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete reminder' })
  async delete(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.remindersService.delete(userId, id);
  }
}
