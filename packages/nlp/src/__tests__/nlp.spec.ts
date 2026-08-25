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

    const res2 = defaultNlpEngine.parse('Aaj ka plan dikhao');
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

  it('detects CREATE_ALARM with Roman Hindi time', () => {
    const result = defaultNlpEngine.parse('subah 5 baje uthana');
    expect(result.intent).toBe(CoreIntent.CREATE_ALARM);
    expect(result.entities.alarmTime).toBe('05:00');

    const result2 = defaultNlpEngine.parse('raat 10 baje sone ka alarm');
    expect(result2.intent).toBe(CoreIntent.CREATE_ALARM);
    expect(result2.entities.alarmTime).toBe('22:00');
  });

  it('detects dependencies correctly', () => {
    const result = defaultNlpEngine.parse('Website testing depends on Backend deployment');
    expect(result.intent).toBe(CoreIntent.CREATE_DEPENDENCY);
    expect(result.entities.dependencyTargetTitle).toBe('Backend deployment');
  });

  it('safely rejects negated commands as UNKNOWN instead of creating tasks', () => {
    const res1 = defaultNlpEngine.parse('task create nahi karna');
    expect(res1.intent).toBe(CoreIntent.UNKNOWN);
    expect(res1.isAmbiguous).toBe(true);

    const res2 = defaultNlpEngine.parse("don't create any task");
    expect(res2.intent).toBe(CoreIntent.UNKNOWN);
    expect(res2.isAmbiguous).toBe(true);
  });

  it('detects DELETE_TASK properly', () => {
    const res1 = defaultNlpEngine.parse('task delete karna hai');
    expect(res1.intent).toBe(CoreIntent.DELETE_TASK);

    const res2 = defaultNlpEngine.parse('pehle wala task delete kar do');
    expect(res2.intent).toBe(CoreIntent.DELETE_TASK);
  });

  // P0 Regression Test Cases
  it('detects COMPLETE_TASK from "Mera task complete kar do" and overrides noun task', () => {
    const result = defaultNlpEngine.parse('Mera task complete kar do');
    expect(result.intent).toBe(CoreIntent.COMPLETE_TASK);
  });

  it('detects COMPLETE_TASK from "Mera kal ka task complete kar do"', () => {
    const result = defaultNlpEngine.parse('Mera kal ka task complete kar do');
    expect(result.intent).toBe(CoreIntent.COMPLETE_TASK);
  });

  it('detects COMPLETE_TASK from "Deploy backend task complete kar do"', () => {
    const result = defaultNlpEngine.parse('Deploy backend task complete kar do');
    expect(result.intent).toBe(CoreIntent.COMPLETE_TASK);
  });

  it('detects SET_PRIORITY from "Is task ki priority high kar do"', () => {
    const result = defaultNlpEngine.parse('Is task ki priority high kar do');
    expect(result.intent).toBe(CoreIntent.SET_PRIORITY);
    expect(result.entities.priority).toBe(TaskPriority.HIGH);
  });

  it('detects UPDATE_TASK from "Kal ka task Friday par shift kar do"', () => {
    const result = defaultNlpEngine.parse('Kal ka task Friday par shift kar do');
    expect(result.intent).toBe(CoreIntent.UPDATE_TASK);
  });

  it('detects DELETE_TASK from "Delete my task"', () => {
    const result = defaultNlpEngine.parse('Delete my task');
    expect(result.intent).toBe(CoreIntent.DELETE_TASK);
  });

  it('detects CREATE_TASK from "Task create kar do deploy backend"', () => {
    const result = defaultNlpEngine.parse('Task create kar do deploy backend');
    expect(result.intent).toBe(CoreIntent.CREATE_TASK);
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
