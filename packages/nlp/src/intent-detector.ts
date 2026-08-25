import { CoreIntent } from '@domate/types';

interface IntentRule {
  intent: CoreIntent;
  patterns: RegExp[];
  keywords: string[];
  weight: number;
}

/**
 * Strict Intent Precedence:
 * 1. DELETE_TASK
 * 2. COMPLETE_TASK
 * 3. SET_PRIORITY
 * 4. UPDATE_TASK / RESCHEDULE_TASK / SET_DEADLINE
 * 5. MARK_BLOCKED
 * 6. CREATE_DEPENDENCY
 * 7. REPLAN_DAY
 * 8. CREATE_ALARM
 * 9. CREATE_REMINDER
 * 10. GET_REPORT
 * 11. GET_PENDING_TASKS / GET_OVERDUE_TASKS
 * 12. GET_TODAY_PLAN / CREATE_DAY_PLAN
 * 13. CREATE_TASK (Fallback for task creation)
 */
const INTENT_RULES: IntentRule[] = [
  // 1. DELETE_TASK
  {
    intent: CoreIntent.DELETE_TASK,
    patterns: [
      /(delete|remove|cancel|discard) (the |my |this |pehle wala )?task/i,
      /(task|kaam) (delete|hata|mitao|hatao|cancel) (karna hai|karo|kar do|do|kariye)/i,
      /delete (task|meeting|call)/i,
      /delete my task/i,
      /(pehle wala|last|yeh|wo) task (delete|hatao|cancel)/i,
      /task (delete|hata do|cancel kar do)/i,
    ],
    keywords: ['delete task', 'remove task', 'cancel task', 'delete my task', 'task hatao', 'task hata do', 'delete karna hai', 'cancel kar do'],
    weight: 1.0,
  },

  // 2. COMPLETE_TASK
  {
    intent: CoreIntent.COMPLETE_TASK,
    patterns: [
      /(mark|set) .+ (as )?(complete|done|finished)/i,
      /(finish|complete|done with) (the |my |this )?task/i,
      /task .+ is (done|finished|complete)/i,
      /(kaam khatam|task complete karo|task complete kar do|task complete karna hai|complete task|mark done|mark complete)/i,
      /task (ko )?complete (mark )?(kar do|karo|karna hai)/i,
      /(complete|pura|khatam) (kar do|karo|dijiye)/i,
      /.+ (task )?complete kar do/i,
      /deploy .+ complete kar do/i,
      /wo task complete kar do/i,
      /kal ka task complete kar do/i,
    ],
    keywords: ['complete task', 'mark as done', 'mark complete', 'task finished', 'kaam khatam', 'complete kar do', 'pura kar do', 'complete karna hai'],
    weight: 0.98,
  },

  // 3. SET_PRIORITY (Only for mutating existing task priority, NOT creating new tasks)
  {
    intent: CoreIntent.SET_PRIORITY,
    patterns: [
      /(set|make|change|update) (the )?priority (of |for )?.+ (to |= )?(urgent|high|medium|low|critical)/i,
      /(task|kaam) (ki )?priority (urgent|high|medium|low|critical) (kar do|karo|set karo)/i,
      /(is|this|last|existing) task (ki )?(priority )?(urgent|high|medium|low|critical) (kar do|karo)/i,
      /(existing|is|yeh) task (ko )?urgent kar do/i,
      /priority (urgent|high|medium|low|critical) (kar do|karo|set karo)/i,
      /priority (badlo|change karo)/i,
      /sabse important kar do/i,
      /set priority/i,
    ],
    keywords: ['set priority', 'priority high kar do', 'priority urgent kar do', 'priority low kar do', 'priority badlo', 'existing task urgent'],
    weight: 0.96,
  },

  // 4. UPDATE_TASK / RESCHEDULE_TASK
  {
    intent: CoreIntent.UPDATE_TASK,
    patterns: [
      /(shift|move|reschedule|postpone|change date of) (the |my |this )?task/i,
      /task (reschedule|postpone|update|shift) (kar do|karo|karna hai)/i,
      /task (ka )?(time|date) (change|badal) (kar do|karo|karna hai)/i,
      /(shift|move|postpone) .+ (to |on |par |tak )/i,
      /task .+ (friday|monday|tuesday|wednesday|thursday|saturday|sunday|kal|parso|tomorrow|aaj) (par|me)? shift/i,
      /reschedule (task|my day|meeting)/i,
      /(rename|update title of) (the |this )?task/i,
      /title .+ kar do/i,
    ],
    keywords: ['shift kar do', 'reschedule task', 'postpone task', 'reschedule kar do', 'task update karna hai', 'time change kar do', 'update task'],
    weight: 0.95,
  },

  // 5. MARK_BLOCKED
  {
    intent: CoreIntent.MARK_BLOCKED,
    patterns: [
      /(mark|set) .+ (as )?blocked/i,
      /task .+ is blocked( by)?/i,
      /(block|atki|ruki) hai/i,
      /block kar do/i,
    ],
    keywords: ['mark blocked', 'is blocked', 'task blocked', 'block kar do'],
    weight: 0.94,
  },

  // 6. CREATE_DEPENDENCY
  {
    intent: CoreIntent.CREATE_DEPENDENCY,
    patterns: [
      /.+ depends on .+/i,
      /.+ is blocked by .+/i,
      /.+ blocks .+/i,
      /.+ tab tak block hai jab tak .+/i,
    ],
    keywords: ['depends on', 'blocked by', 'blocks', 'tab tak block'],
    weight: 0.93,
  },

  // 7. REPLAN_DAY
  {
    intent: CoreIntent.REPLAN_DAY,
    patterns: [
      /(re-?plan|adjust|recalculate) (my day|today|the plan|schedule|day|kal|aaj)(?!.*remaining)/i,
      /(plan|schedule) (re-?plan|adjust|recalculate|karo|kar do)/i,
      /kal ka plan replan/i,
      /aaj ka plan replan/i,
      /\bre-?plan\b(?!.*remaining)/i,
      /replan my day(?!.*remaining)/i,
      /plan adjust karo/i,
    ],
    keywords: ['replan my day', 'replan day', 'recalculate plan', 'adjust day', 're-plan', 'replan', 'plan replan'],
    weight: 0.91,
  },

  // 8. CREATE_ALARM
  {
    intent: CoreIntent.CREATE_ALARM,
    patterns: [
      /(set|create|wake me up) (an? )?alarm/i,
      /alarm (at|for) \d+/i,
      /(\d{1,2}(:\d{2})?\s*(am|pm)?\s*ka alarm)/i,
      /alarm (lagao|lagana|laga do|set karo)/i,
      /(subah|shaam|raat|dopahar)?\s*\d{1,2}(:\d{2})?\s*(baje)?\s*(ka )?(sone ka )?alarm/i,
      /(subah|shaam|raat|dopahar)?\s*\d{1,2}(:\d{2})?\s*(baje)?\s*(uthana|jgana|wake me up)/i,
    ],
    keywords: ['set alarm', 'create alarm', 'wake me up', 'alarm lagana', 'alarm lagao', 'alarm for', 'ka alarm', 'uthana'],
    weight: 0.91,
  },

  // 9. CREATE_REMINDER
  {
    intent: CoreIntent.CREATE_REMINDER,
    patterns: [
      /(remind me( to)?|set (a )?reminder( to)?|create reminder)/i,
      /(yaad dila dena|yaad dilana|yaad dilao|yaad dila do|yaad rakhna)/i,
      /reminder (for|at|to|bana do|lagao|laga do)/i,
      /.+ (yaad dilana|remind)/i,
      /\bremind\b/i,
    ],
    keywords: ['remind me', 'create reminder', 'set reminder', 'reminder to', 'yaad dila', 'yaad dilana', 'yaad dilao', 'reminder bana do', 'remind'],
    weight: 0.90,
  },

  // 10. GET_INTELLIGENCE_INSIGHTS / GET_WORKLOAD_STATUS
  {
    intent: CoreIntent.GET_WORKLOAD_STATUS,
    patterns: [
      /(workload|load|schedule health|capacity) (kaisa hai|check|status|batao|dikhao)/i,
      /(mera|aaj ka) (workload|load) (kaisa hai|batao|kya hai)/i,
      /(am i|are we) (overloaded|busy) (today)?/i,
      /workload (status|analysis|report)/i,
      /how is my (workload|schedule|day capacity)/i,
    ],
    keywords: ['workload kaisa hai', 'aaj ka workload', 'am i overloaded', 'workload check', 'schedule health', 'overloaded today'],
    weight: 0.89,
  },
  {
    intent: CoreIntent.GET_INTELLIGENCE_INSIGHTS,
    patterns: [
      /(intelligence|insights|recommendations|analysis) (dikhao|batao|show|get)/i,
      /(what should i do about my (pending|overdue)? tasks?|mere pending tasks ka kya karna chahiye)/i,
      /(is week meri productivity|weekly intelligence|weekly insights)/i,
      /(should i replan my day|kya mujhe plan replan karna chahiye|should i replan)/i,
      /today('s)? intelligence/i,
    ],
    keywords: ['intelligence', 'today intelligence', 'weekly intelligence', 'weekly insights', 'pending tasks ka kya karna', 'should i replan'],
    weight: 0.89,
  },

  // 11. ADAPTIVE PLANNING & EXECUTION INTENTS
  {
    intent: CoreIntent.GET_NEXT_BEST_ACTION,
    patterns: [
      /(what should i (work on|do) next|ab mujhe kya karna chahiye|which task should i do first)/i,
      /(next (task|kaam|action) kya hai|kya karu ab|what to do next|next best action)/i,
      /(kaunsa task pehle karu|first priority task)/i,
      /what should i work on/i,
    ],
    keywords: ['what should i do next', 'what should i work on next', 'what should i work on', 'ab mujhe kya karna chahiye', 'which task should i do first', 'next task kya hai', 'next best action', 'kya karu ab'],
    weight: 0.95,
  },
  {
    intent: CoreIntent.REPLAN_REMAINING_DAY,
    patterns: [
      /re-?plan (my )?remaining (day|work|time)/i,
      /(mera din recover kaise hoga|recover (my )?day|how to recover my day)/i,
      /re-?plan remaining/i,
    ],
    keywords: ['replan my remaining day', 'replan remaining day', 'mera din recover kaise hoga', 'recover my day', 'how to recover my day', 'replan remaining'],
    weight: 0.95,
  },
  {
    intent: CoreIntent.GET_RECOVERY_PLAN,
    patterns: [
      /(kal ke liye pending tasks? plan karo|plan carryover for tomorrow|carryover plan)/i,
      /(carry over tasks|tomorrow carryover)/i,
    ],
    keywords: ['kal ke liye pending tasks plan karo', 'plan carryover for tomorrow', 'carryover plan', 'carry over tasks'],
    weight: 0.94,
  },

  // 12. GET_REPORT
  {
    intent: CoreIntent.GET_REPORT,
    patterns: [
      /(show|get|view|generate) (my |the )?(weekly|daily|monthly)? report/i,
      /how productive was i/i,
      /productivity report/i,
      /report (dikhao|dikha do|batao)/i,
    ],
    keywords: ['get report', 'show report', 'productivity report', 'weekly report', 'report dikha'],
    weight: 0.88,
  },

  // 11. GET_PENDING_TASKS / GET_OVERDUE_TASKS
  {
    intent: CoreIntent.GET_OVERDUE_TASKS,
    patterns: [/(show|list|get) (all )?overdue tasks?/i],
    keywords: ['overdue tasks', 'late tasks'],
    weight: 0.87,
  },
  {
    intent: CoreIntent.GET_PENDING_TASKS,
    patterns: [
      /(show|list|get) (all )?(pending|todo|completed|my) tasks?/i,
      /(pending kaam|mera next pending|kya pending hai)/i,
      /(tasks?|kaam) dikhao/i,
      /(completed|done) tasks? (dikhao|show)/i,
      /pending tasks/i,
      /show (my )?tasks/i,
    ],
    keywords: ['pending tasks', 'my tasks', 'todo list', 'pending kaam', 'tasks dikhao', 'show tasks', 'completed tasks', 'kya pending hai'],
    weight: 0.87,
  },

  // 12. GET_TODAY_PLAN / CREATE_DAY_PLAN
  {
    intent: CoreIntent.CREATE_DAY_PLAN,
    patterns: [
      /(create|make|build|generate) (today('s)?|day) plan/i,
      /plan my day (today)?/i,
      /plan today/i,
    ],
    keywords: ['create day plan', 'build plan', 'plan my day today', 'plan my day'],
    weight: 0.86,
  },
  {
    intent: CoreIntent.GET_TODAY_PLAN,
    patterns: [
      /(today('s)? plan|what (should|do) i do today|plan for today|my day)/i,
      /(show|get|view) (today|my)?\s*(schedule|plan)/i,
      /(aaj ka plan|aaj kya karna|plan dikha|today ka plan|today.*plan)/i,
      /plan (dikhao|batao)/i,
    ],
    keywords: ['today plan', 'day plan', 'today schedule', 'what to do today', 'aaj ka plan', 'plan dikhao'],
    weight: 0.85,
  },

  // 13. CREATE_TASK (Fallback for task creation)
  {
    intent: CoreIntent.CREATE_TASK,
    patterns: [
      /(high priority|urgent|low priority|medium priority) task (create|add|new|make|banana)/i,
      /(create|add|new|make|schedule) (a )?([a-zA-Z0-9_\s]+ )?(task|meeting|call|event)/i,
      /task (create|banao|banana|add) (kar do|karo|hai)/i,
      /(add|todo):/i,
      /task:/i,
      /(kaam banao|task banao|ek kaam banao|task schedule|urgent task banana hai)/i,
      /([a-zA-Z0-9_\s]+ ko call karna( hai)?)/i,
      /(meeting schedule|call schedule)/i,
      /complete hone wala task create/i,
      /.+ (finish karna|karna hai|karni hai)/i,
    ],
    keywords: ['create task', 'add task', 'new task', 'task create', 'kaam banao', 'task banao', 'task banana', 'meeting schedule', 'task kal karna hai'],
    weight: 0.80,
  },
];

function isPurelyNegated(clause: string): boolean {
  return /\b(nahi karna|mat karna|mat karo|mat lagana|nahi chahiye|don't|do not|never|stop)\b/i.test(clause);
}

function matchSingleClause(clause: string): { intent: CoreIntent; confidence: number } {
  const trimmed = clause.trim();
  if (!trimmed) return { intent: CoreIntent.UNKNOWN, confidence: 0.1 };

  if (isPurelyNegated(trimmed)) {
    return { intent: CoreIntent.UNKNOWN, confidence: 0.1 };
  }

  // 1. Evaluate high-precedence regex patterns in strict order
  for (const rule of INTENT_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(trimmed)) {
        return { intent: rule.intent, confidence: rule.weight };
      }
    }
  }

  // 2. Evaluate keyword matches with strict priority order
  for (const rule of INTENT_RULES) {
    for (const kw of rule.keywords) {
      if (trimmed.includes(kw)) {
        return { intent: rule.intent, confidence: rule.weight * 0.9 };
      }
    }
  }

  // 3. Fallback check for action words with "call karna" or "karna"
  if (
    /(call karna|bhejna|email karna|karna hai|karni hai|finish karna)/i.test(trimmed) &&
    !/(complete|done|khatam|pura|delete|hata|cancel|update|shift|reschedule)/i.test(trimmed)
  ) {
    return { intent: CoreIntent.CREATE_TASK, confidence: 0.75 };
  }

  return { intent: CoreIntent.UNKNOWN, confidence: 0.1 };
}

export function detectIntent(text: string): { intent: CoreIntent; confidence: number } {
  const trimmed = text.trim();
  if (!trimmed) return { intent: CoreIntent.UNKNOWN, confidence: 0.1 };

  // Contextual Clause Negation & Split:
  // Split on commas, semicolons, or contrast conjunctions ("lekin", "but", "instead", "parantu")
  const clauses = trimmed.split(/[,;\n]|\blekin\b|\bbut\b|\binstead\b|\bparantu\b/i).map(c => c.trim()).filter(Boolean);

  if (clauses.length > 1) {
    // Check non-negated clauses first!
    for (const clause of clauses) {
      if (!isPurelyNegated(clause)) {
        const res = matchSingleClause(clause);
        if (res.intent !== CoreIntent.UNKNOWN) {
          return res;
        }
      }
    }
  }

  // Also check single-string spaces if phrase is "alarm mat lagana reminder bana do"
  if (/\bmat lagana\b/i.test(trimmed) && /\breminder\b/i.test(trimmed)) {
    return { intent: CoreIntent.CREATE_REMINDER, confidence: 0.90 };
  }
  if (/\bdelete nahi karna\b/i.test(trimmed) && /\bcomplete\b/i.test(trimmed)) {
    return { intent: CoreIntent.COMPLETE_TASK, confidence: 0.98 };
  }
  if (/\bcomplete nahi karna\b/i.test(trimmed) && /\bpriority\b/i.test(trimmed)) {
    return { intent: CoreIntent.SET_PRIORITY, confidence: 0.96 };
  }

  return matchSingleClause(trimmed);
}
