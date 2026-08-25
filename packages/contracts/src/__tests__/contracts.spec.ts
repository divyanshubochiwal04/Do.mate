import { describe, it, expect } from 'vitest';
import {
  registerSchema,
  createTaskSchema,
  createAlarmSchema,
  createDayPlanSchema,
} from '../index';
import { TaskPriority, TaskStatus } from '@domate/types';

describe('Contracts Package Tests', () => {
  it('validates register schema correctly', () => {
    const valid = {
      email: 'user@example.com',
      password: 'Password123',
      name: 'John Doe',
    };
    expect(registerSchema.safeParse(valid).success).toBe(true);

    const invalidPass = {
      email: 'user@example.com',
      password: 'password', // Missing uppercase and number
      name: 'John Doe',
    };
    expect(registerSchema.safeParse(invalidPass).success).toBe(false);
  });

  it('validates task creation schema with defaults', () => {
    const parsed = createTaskSchema.parse({
      title: 'Design UI Mockups',
    });
    expect(parsed.title).toBe('Design UI Mockups');
    expect(parsed.priority).toBe(TaskPriority.MEDIUM);
    expect(parsed.status).toBe(TaskStatus.TODO);
  });

  it('validates alarm schema time format HH:mm', () => {
    expect(
      createAlarmSchema.safeParse({
        title: 'Morning Wakeup',
        time: '07:30',
      }).success
    ).toBe(true);

    expect(
      createAlarmSchema.safeParse({
        title: 'Invalid',
        time: '25:99',
      }).success
    ).toBe(false);
  });

  it('validates day plan schema date format YYYY-MM-DD', () => {
    expect(
      createDayPlanSchema.safeParse({
        date: '2026-08-23',
        targetWorkingHours: 8,
      }).success
    ).toBe(true);

    expect(
      createDayPlanSchema.safeParse({
        date: '23-08-2026',
      }).success
    ).toBe(false);
  });
});
