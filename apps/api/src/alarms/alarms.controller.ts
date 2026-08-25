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
import { AlarmsService } from './alarms.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  createAlarmSchema,
  updateAlarmSchema,
  CreateAlarmDto,
  UpdateAlarmDto,
} from '@domate/contracts';

@ApiTags('Alarms')
@Controller('alarms')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AlarmsController {
  constructor(private readonly alarmsService: AlarmsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new alarm' })
  async create(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(createAlarmSchema)) dto: CreateAlarmDto
  ) {
    return this.alarmsService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all user alarms' })
  async findAll(@CurrentUser('sub') userId: string) {
    return this.alarmsService.findAll(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get alarm by ID' })
  async findOne(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.alarmsService.findOne(userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update alarm' })
  async update(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateAlarmSchema)) dto: UpdateAlarmDto
  ) {
    return this.alarmsService.update(userId, id, dto);
  }

  @Post(':id/snooze')
  @ApiOperation({ summary: 'Snooze ringing alarm' })
  async snooze(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.alarmsService.snooze(userId, id);
  }

  @Post(':id/dismiss')
  @ApiOperation({ summary: 'Dismiss ringing alarm' })
  async dismiss(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.alarmsService.dismiss(userId, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete alarm' })
  async delete(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.alarmsService.delete(userId, id);
  }
}
