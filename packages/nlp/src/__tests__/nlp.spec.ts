import { describe, it, expect } from 'vitest';
import { defaultNlpEngine, normalizeRomanHindi } from '../index';
import { CoreIntent, TaskPriority } from '@domate/types';

describe('Zero-Cost NLP Engine Tests', () => {
  it('normalizes Roman Hindi words properly', () => {
    expect(normalizeRomanHindi('kal subah ek kaam banao')).toBe('tomorrow morning ek task create');
  });

  it('detects CREATE_TASK with title, due date, and priority', () => {
    const result = defaultNlpEngine.parse('Create task Design landing page due tomorrow high priority');
    expect(result.intent).toBe(CoreIntent.CREATE_TASK);
    expect(result.entities.taskTitle).toContain('Design landing page');
    expect(result.entities.priority).toBe(TaskPriority.HIGH);
    expect(result.entities.dueDate).toBeInstanceOf(Date);
  });

  it('detects GET_TODAY_PLAN intent from English and Roman Hindi', () => {
    const res1 = defaultNlpEngine.parse("What is today's plan?");
    expect(res1.intent).toBe(CoreIntent.GET_TODAY_PLAN);

    const res2 = defaultNlpEngine.parse('Aaj ka plan dikha');
    expect(res2.intent).toBe(CoreIntent.GET_TODAY_PLAN);
  });

  it('detects CREATE_REMINDER from Roman Hindi "Kal 10 baje report banana yaad dila dena"', () => {
    const result = defaultNlpEngine.parse('Kal 10 baje report banana yaad dila dena');
    expect(result.intent).toBe(CoreIntent.CREATE_REMINDER);
  });

  it('detects GET_PENDING_TASKS from "Mera next pending kaam kya hai?"', () => {
    const result = defaultNlpEngine.parse('Mera next pending kaam kya hai?');
    expect(result.intent).toBe(CoreIntent.GET_PENDING_TASKS);
  });

  it('detects CREATE_ALARM with time', () => {
    const result = defaultNlpEngine.parse('Set an alarm at 07:30');
    expect(result.intent).toBe(CoreIntent.CREATE_ALARM);
    expect(result.entities.alarmTime).toBe('07:30');
  });

  it('detects dependencies correctly', () => {
    const result = defaultNlpEngine.parse('Website testing depends on Backend deployment');
    expect(result.intent).toBe(CoreIntent.CREATE_DEPENDENCY);
    expect(result.entities.dependencyTargetTitle).toBe('Backend deployment');
  });

  it('resolves multi-turn conversation context correctly', () => {
    const multiTurnResult = defaultNlpEngine.parse('Alex', {
      conversationId: 'conv-123',
      pendingIntent: CoreIntent.ASSIGN_TASK,
      pendingField: 'assignee',
      lastTaskTitle: 'Website testing',
    });
    expect(multiTurnResult.intent).toBe(CoreIntent.ASSIGN_TASK);
    expect(multiTurnResult.entities.assigneeName).toBe('Alex');
  });

  it('produces clarification prompt on ambiguous single-word input', () => {
    const result = defaultNlpEngine.parse('hey');
    expect(result.isAmbiguous).toBe(true);
    expect(result.clarificationPrompt).toBeDefined();
  });
});
