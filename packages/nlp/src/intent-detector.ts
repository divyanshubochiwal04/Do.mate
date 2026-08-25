import { CoreIntent } from '@domate/types';

interface IntentRule {
  intent: CoreIntent;
  patterns: RegExp[];
  keywords: string[];
  weight: number;
}

const INTENT_RULES: IntentRule[] = [
  // Day Plan
  {
    intent: CoreIntent.GET_TODAY_PLAN,
    patterns: [
      /(today('s)? plan|what (should|do) i do today|plan for today|my day)/i,
      /(show|get|view) (today|my)?\s*(schedule|plan)/i,
      /today.*plan/i,
      /plan.*today/i,
      /(aaj ka plan|aaj kya karna|plan dikha)/i,
    ],
    keywords: ['today plan', 'day plan', 'today schedule', 'what to do today', 'aaj ka plan'],
    weight: 1.0,
  },
  {
    intent: CoreIntent.CREATE_DAY_PLAN,
    patterns: [
      /(create|make|build|generate) (today('s)?|day) plan/i,
      /plan my day/i,
    ],
    keywords: ['create day plan', 'build plan', 'plan my day'],
    weight: 0.95,
  },
  {
    intent: CoreIntent.REPLAN_DAY,
    patterns: [/(re-?plan|adjust|recalculate) (my day|today|the plan)/i],
    keywords: ['replan', 'recalculate plan', 'adjust day'],
    weight: 0.95,
  },

  // Alarms
  {
    intent: CoreIntent.CREATE_ALARM,
    patterns: [
      /(set|create|wake me up) (an? )?alarm (at|for)/i,
      /alarm (at|for) \d+/i,
      /(\d{1,2}(:\d{2})?\s*(am|pm)?\s*ka alarm)/i,
    ],
    keywords: ['set alarm', 'create alarm', 'wake me up'],
    weight: 0.95,
  },

  // Reminders
  {
    intent: CoreIntent.CREATE_REMINDER,
    patterns: [
      /(remind me( to)?|set (a )?reminder( to)?|create reminder)/i,
      /(yaad dila dena|yaad dilana|yaad dilao)/i,
    ],
    keywords: ['remind me', 'create reminder', 'set reminder', 'reminder to', 'yaad dila'],
    weight: 0.95,
  },

  // Task Completion / State
  {
    intent: CoreIntent.COMPLETE_TASK,
    patterns: [
      /(mark|set) .+ (as )?(complete|done|finished)/i,
      /(finish|complete|done with) task/i,
      /task .+ is (done|finished|complete)/i,
      /(kaam khatam|task complete karo)/i,
    ],
    keywords: ['complete task', 'mark as done', 'mark complete', 'task finished', 'kaam khatam'],
    weight: 0.9,
  },
  {
    intent: CoreIntent.MARK_BLOCKED,
    patterns: [
      /(mark|set) .+ (as )?blocked/i,
      /task .+ is blocked( by)?/i,
    ],
    keywords: ['mark blocked', 'is blocked', 'task blocked'],
    weight: 0.9,
  },
  {
    intent: CoreIntent.CREATE_DEPENDENCY,
    patterns: [
      /.+ depends on .+/i,
      /.+ is blocked by .+/i,
      /.+ blocks .+/i,
      /.+ tab tak block hai jab tak .+/i,
    ],
    keywords: ['depends on', 'blocked by', 'blocks', 'tab tak block'],
    weight: 0.9,
  },

  // Reviews
  {
    intent: CoreIntent.REQUEST_REVIEW,
    patterns: [
      /(request|submit|ask for) review/i,
      /ready for review/i,
    ],
    keywords: ['request review', 'ready for review', 'submit for review'],
    weight: 0.9,
  },
  {
    intent: CoreIntent.APPROVE_REVIEW,
    patterns: [/(approve|accept) review/i],
    keywords: ['approve review', 'accept review'],
    weight: 0.9,
  },

  // Reports
  {
    intent: CoreIntent.GET_REPORT,
    patterns: [
      /(show|get|view|generate) (my |the )?(weekly|daily|monthly)? report/i,
      /how productive was i/i,
      /productivity report/i,
    ],
    keywords: ['get report', 'show report', 'productivity report', 'weekly report'],
    weight: 0.9,
  },

  // Task Querying
  {
    intent: CoreIntent.GET_OVERDUE_TASKS,
    patterns: [/(show|list|get) (all )?overdue tasks?/i],
    keywords: ['overdue tasks', 'late tasks'],
    weight: 0.9,
  },
  {
    intent: CoreIntent.GET_PENDING_TASKS,
    patterns: [
      /(show|list|get) (all )?(pending|todo) tasks?/i,
      /(pending kaam|mera next pending|kya pending hai)/i,
    ],
    keywords: ['pending tasks', 'my tasks', 'todo list', 'pending kaam'],
    weight: 0.9,
  },

  // Task Creation
  {
    intent: CoreIntent.CREATE_TASK,
    patterns: [
      /(create|add|new|make|schedule) (a )?(task|meeting|call|event)?/i,
      /(add|todo):/i,
      /task:/i,
      /(kaam banao|task banao|ek kaam|schedule karo|meeting schedule|rakhna hai)/i,
    ],
    keywords: ['create task', 'add task', 'new task', 'task', 'kaam banao', 'schedule karo', 'meeting schedule', 'rakhna hai'],
    weight: 0.8,
  },
];

export function detectIntent(text: string): { intent: CoreIntent; confidence: number } {
  for (const rule of INTENT_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(text)) {
        return { intent: rule.intent, confidence: rule.weight };
      }
    }
  }

  for (const rule of INTENT_RULES) {
    for (const kw of rule.keywords) {
      if (text.includes(kw)) {
        return { intent: rule.intent, confidence: rule.weight * 0.9 };
      }
    }
  }

  return { intent: CoreIntent.UNKNOWN, confidence: 0.1 };
}
