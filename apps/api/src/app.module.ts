import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';

import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { MailModule } from './mail/mail.module';
import { RealtimeModule } from './realtime/realtime.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { TasksModule } from './tasks/tasks.module';
import { RemindersModule } from './reminders/reminders.module';
import { AlarmsModule } from './alarms/alarms.module';
import { CalendarModule } from './calendar/calendar.module';
import { DayPlansModule } from './day-plans/day-plans.module';
import { ReviewsModule } from './reviews/reviews.module';
import { ReportsModule } from './reports/reports.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ChatModule } from './chat/chat.module';
import { AdminModule } from './admin/admin.module';
import { HealthModule } from './health/health.module';
import { IntelligenceModule } from './intelligence/intelligence.module';
import { AdaptivePlanningModule } from './adaptive-planning/adaptive-planning.module';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
    PrismaModule,
    RedisModule,
    MailModule,
    RealtimeModule,
    AuditModule,
    AuthModule,
    UsersModule,
    TasksModule,
    RemindersModule,
    AlarmsModule,
    CalendarModule,
    DayPlansModule,
    ReviewsModule,
    ReportsModule,
    NotificationsModule,
    ChatModule,
    AdminModule,
    HealthModule,
    IntelligenceModule,
    AdaptivePlanningModule,
  ],
})
export class AppModule {}
