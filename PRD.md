# Conversational Task Operating System
## Master PRD & Autonomous Agent Execution Plan

## 1. Document Purpose

This document is the authoritative product, architecture, implementation, and execution reference for the project.

An implementation agent must repeatedly review this document before and during execution. The agent must identify the next incomplete requirement, implement it, validate it, update the relevant implementation status, and continue systematically without requiring repeated user commands.

This document defines:

- Product vision
- Product scope
- Functional requirements
- UX requirements
- Conversational interaction model
- Zero-cost NLP architecture
- Task management domain
- Dependencies and blockers
- Reminders and alarms
- Calendar
- Day planning and execution
- Reviews
- Reporting
- Automation
- Notifications
- Data model direction
- Agent execution protocol
- Quality gates
- Completion criteria

---

# 2. Product Vision

Build a **conversational-first task and life/work execution management application**.

The primary interface must feel similar to a modern chat application:

> User communicates naturally in chat → system understands the supported task-management intent → system executes actions → results appear inside the conversation.

The product must not require the user to navigate through deep forms or hierarchical task-management pages for normal operations.

The system should become a unified operational layer for:

- Tasks
- Subtasks
- Dependencies
- Blockers
- Reminders
- Alarms
- Calendar events
- Birthdays and anniversaries
- Reviews
- Progress reporting
- Daily planning
- Day-plan execution
- Notifications
- Automation
- Team collaboration

---

# 3. Core Product Principle

```text
CHAT IS THE PRIMARY INTERFACE

TASKS ARE THE OPERATIONAL DATA

CALENDAR IS THE TIME VISUALIZATION LAYER

DAY PLAN IS THE EXECUTION LAYER

AUTOMATION IS THE MONITORING LAYER

RULE/NLP ENGINE IS THE UNDERSTANDING LAYER
```

The application must not depend on paid AI APIs.

The initial product must operate with zero AI API cost.

---

# 4. Hard Product Constraints

## 4.1 No Paid AI Dependency

The core application must not require:

- OpenAI API
- Anthropic API
- Gemini paid API
- Any paid LLM API

The conversational system must work through:

- Rule-based intent detection
- Pattern matching
- Keyword dictionaries
- Regex extraction
- Entity extraction
- Context resolution
- Conversation state machines
- Fuzzy matching
- Date/time parsing
- Domain-specific command processing

Local/self-hosted AI may be added in the future as an optional enhancement, but the core system must remain functional without it.

---

## 4.2 Conversational First

Normal operations should be executable from chat.

Examples:

- Create task
- Update task
- Assign task
- Set deadline
- Create reminder
- Set alarm
- Request review
- Approve/reject review
- Generate report
- Ask for today's work
- Create day plan
- Re-plan the day

---

## 4.3 No Deep Navigation Dependency

The user must not be forced into flows such as:

```text
Project
→ Task List
→ Task
→ Settings
→ Edit
```

for normal operations.

Instead:

```text
Chat
→ Action
→ Result Card
→ Optional Detail Panel
```

---

# 5. Primary UX Architecture

## 5.1 Desktop Layout

```text
┌────────────────┬──────────────────────────────┬──────────────────┐
│                │                              │                  │
│ SIDEBAR        │ CHAT                         │ CONTEXT PANEL    │
│                │                              │                  │
│ Navigation     │ User conversation            │ Selected task    │
│ Chats          │ Action results               │ Dependencies     │
│ Tools          │ Task cards                   │ Activity         │
│ Settings       │ Suggestions                  │ Edit controls    │
│                │                              │                  │
└────────────────┴──────────────────────────────┴──────────────────┘
```

---

## 5.2 Sidebar

Suggested primary structure:

```text
+ New Chat

HOME
- Today
- My Work
- Inbox
- Calendar

WORK
- Projects
- Reviews
- Reports

TOOLS
- Reminders
- Alarms
- Automations

CHAT HISTORY

SETTINGS
```

Sidebar is for navigation and context switching.

Chat remains the primary operational interface.

---

# 6. Chat System

## 6.1 Chat Features

- New conversation
- Conversation history
- Conversation context
- Context switching
- Task-linked conversations
- Project-linked conversations
- Message history
- Action history
- Interactive action cards
- Suggested replies
- Slash commands
- Quick actions

---

## 6.2 Conversation Context

The system must maintain active context.

Example:

```text
User:
Create a task

System:
What is the task?

User:
Website testing

System:
Who should handle it?

User:
Rahul
```

The system must understand that:

```text
Rahul = Assignee
Website testing = Current pending task
```

The user should not need to repeat the full request.

---

# 7. Zero-Cost NLP Engine

## 7.1 NLP Processing Pipeline

```text
USER MESSAGE
      ↓
TEXT NORMALIZATION
      ↓
LANGUAGE NORMALIZATION
      ↓
CONTEXT CHECK
      ↓
SENTENCE CHUNKING
      ↓
INTENT DETECTION
      ↓
ENTITY EXTRACTION
      ↓
ENTITY RESOLUTION
      ↓
CONFIDENCE SCORING
      ↓
ACTION BUILDING
      ↓
VALIDATION
      ↓
EXECUTION OR CLARIFICATION
```

---

## 7.2 NLP Modules

- Text Normalization Engine
- Roman Hindi Normalizer
- Keyword Dictionary
- Phrase Dictionary
- Pattern Matching Engine
- Regex Rule Engine
- Intent Detection Engine
- Intent Scoring Engine
- Entity Extraction Engine
- Entity Resolver
- Context Resolver
- Ambiguity Resolver
- Fuzzy Matching Engine
- Typo Correction Engine
- Synonym Engine
- Sentence Chunking Engine
- Multi-Action Parser
- Confidence Engine
- Clarification Engine

---

## 7.3 Supported Core Intents

- CREATE_TASK
- UPDATE_TASK
- DELETE_TASK
- COMPLETE_TASK
- REOPEN_TASK
- START_TASK
- PAUSE_TASK
- RESUME_TASK
- ASSIGN_TASK
- UNASSIGN_TASK
- SET_PRIORITY
- SET_DEADLINE
- SET_START_DATE
- CREATE_REMINDER
- UPDATE_REMINDER
- DELETE_REMINDER
- CREATE_ALARM
- UPDATE_ALARM
- DELETE_ALARM
- CREATE_EVENT
- UPDATE_EVENT
- DELETE_EVENT
- CREATE_DEPENDENCY
- REMOVE_DEPENDENCY
- MARK_BLOCKED
- RESOLVE_BLOCKER
- REQUEST_REVIEW
- APPROVE_REVIEW
- REJECT_REVIEW
- SUBMIT_PROGRESS
- GET_TODAY_PLAN
- CREATE_DAY_PLAN
- START_DAY_PLAN
- REPLAN_DAY
- GET_REPORT
- GET_TASKS
- GET_OVERDUE_TASKS
- GET_PENDING_TASKS
- GET_BLOCKED_TASKS

---

# 8. Task Management

## 8.1 Task Features

Every task should support:

- Title
- Description
- Status
- Priority
- Creator
- Assignee
- Multiple contributors where supported
- Project
- Tags
- Labels
- Start date
- Due date
- Estimated duration
- Actual duration
- Reminder links
- Calendar representation
- Dependency links
- Blocker state
- Review workflow
- Progress updates
- Activity history
- Attachments
- Comments

---

## 8.2 Task Status System

Initial default lifecycle:

```text
BACKLOG
→ TODO
→ IN_PROGRESS
→ BLOCKED
→ READY_FOR_REVIEW
→ COMPLETED
```

The architecture must support configurable/custom statuses later.

---

## 8.3 Subtasks

Tasks may contain:

- Nested subtasks
- Independent subtasks
- Sequential subtasks
- Parallel subtasks
- Completion rules

Parent completion behavior must be configurable.

---

# 9. Dependency & Blocker Management

This is a core system, not an optional feature.

## 9.1 Relationship Types

- BLOCKS
- BLOCKED_BY
- DEPENDS_ON
- RELATED_TO
- DUPLICATES
- FOLLOWS
- PRECEDES

---

## 9.2 Dependency Engine

Must provide:

- Dependency graph
- Blocker detection
- Cascading impact detection
- Circular dependency detection
- Auto-unblock detection
- Upstream monitoring
- Downstream impact analysis
- Dependency health monitoring
- Dependency deadline risk
- Critical dependency alerts
- Dependency reminders
- Dependency escalation

Example:

```text
Design
  ↓ BLOCKS
Development
  ↓ BLOCKS
Testing
  ↓ BLOCKS
Deployment
```

If Design becomes delayed:

```text
Design = LATE
Development = BLOCKED / AT RISK
Testing = DOWNSTREAM RISK
Deployment = DOWNSTREAM RISK
```

---

# 10. Reminder System

Reminder must be a first-class domain entity.

It must support:

- Task reminder
- Independent reminder
- Event reminder
- Birthday reminder
- Anniversary reminder
- Follow-up reminder
- Recurring reminder
- Multiple reminder times
- Snooze
- Dismiss
- Reschedule
- Missed reminder tracking
- Reminder priority

---

# 11. Alarm System

Alarm must work separately from ordinary reminders.

## Alarm Features

- One-time alarm
- Recurring alarm
- Multiple alarms
- Custom labels
- Repeat days
- Snooze
- Dismiss
- Auto-stop configuration
- Missed alarm tracking
- Task-linked alarms
- Independent alarms

Alarm UX should resemble a normal alarm experience.

---

# 12. Calendar System

Calendar is a complete time-management interface.

## 12.1 Automatic Calendar Sync

The following must automatically appear where applicable:

- Tasks with due dates
- Tasks with start dates
- Multi-day tasks
- Deadlines
- Reminders
- Alarms
- Reviews
- Meetings
- Events
- Birthdays
- Anniversaries
- Recurring events
- Milestones

Changes must sync both ways.

```text
CHAT UPDATE
    ↓
DOMAIN DATA UPDATE
    ↓
CALENDAR AUTO UPDATE
```

```text
CALENDAR EDIT
    ↓
DOMAIN DATA UPDATE
    ↓
CHAT CONTEXT REFLECTS CHANGE
```

---

## 12.2 Calendar Interactions

From a calendar date, users must be able to:

- View items
- Create task
- Create reminder
- Create alarm
- Create event
- Edit item
- Delete item
- Complete task
- Reschedule item

Calendar item interaction should preferably open an inline card, panel, or contextual editor rather than forcing unnecessary navigation.

---

## 12.3 Calendar Views

- Day View
- Week View
- Month View
- Agenda View
- Timeline View

---

# 13. Day Plan Management

Day Plan is a major core module.

Its purpose is to transform all existing operational data into an executable daily schedule.

It must consume data from:

- Tasks
- Priorities
- Deadlines
- Dependencies
- Blockers
- Calendar
- Reminders
- Reviews
- Estimated durations
- Existing plan
- Working hours
- Available time

---

## 13.1 Existing Plan Detection

Before creating a new plan, the system must check whether a plan already exists.

Possible actions:

- Continue existing plan
- Update existing plan
- Rebuild plan
- View current plan

The system must never silently overwrite an existing day plan.

---

## 13.2 Day Plan Validation

Before execution:

```text
CHECK TASK STATUS
CHECK BLOCKERS
CHECK DEPENDENCIES
CHECK CALENDAR CONFLICTS
CHECK TIME AVAILABILITY
CHECK PRIORITY
CHECK DEADLINES
CHECK DURATION
```

---

## 13.3 Blocker Popup

If a planned task becomes blocked, the system must surface the issue immediately.

Example:

```text
PLAN BLOCKER DETECTED

Development cannot start.

Blocked by:
Design Approval

Impact:
2:00 PM – 5:00 PM slot affected.

Actions:
- Replace Task
- Reschedule
- Wait
- Re-plan
```

---

## 13.4 Automatic Alternative Selection

When a task cannot execute, the system should search for another executable task based on:

- Priority
- Deadline
- Dependency state
- Estimated duration
- Available time
- Existing plan

---

## 13.5 Day Plan Execution Mode

The active plan should clearly show:

```text
CURRENT TASK
NEXT TASK
UPCOMING TASKS
BLOCKED TASKS
FREE TIME
PLAN HEALTH
```

Supported actions:

- Start
- Complete
- Pause
- Resume
- Skip
- Extend
- Move
- Replace
- Mark blocked

---

## 13.6 Live Replanning

The plan must respond to execution changes.

Examples:

```text
TASK FINISHED EARLY
→ Detect free time
→ Suggest next executable work
```

```text
TASK TAKING LONGER
→ Detect future schedule conflict
→ Recalculate remaining day
```

```text
TASK BECOMES BLOCKED
→ Show blocker
→ Find alternative
→ Suggest re-plan
```

---

# 14. Review System

## Features

- Review request
- Reviewer assignment
- Review queue
- Approval
- Rejection
- Request changes
- Rework
- Review comments
- Review checklist
- Review history
- Review reminders
- Review escalation

Workflow:

```text
IN_PROGRESS
↓
READY_FOR_REVIEW
↓
APPROVED
OR
REJECTED
↓
REWORK
```

---

# 15. Reporting System

Reports should primarily derive from actual system data.

## Report Types

- Task report
- Daily report
- Weekly report
- Monthly report
- Personal report
- Team report
- Project report
- Review report
- Overdue report
- Blocker report
- Productivity report

---

## 15.1 Automatic Reporting Metrics

- Tasks completed
- Tasks pending
- Tasks overdue
- Tasks blocked
- Tasks in review
- Completion rate
- Estimated vs actual duration
- Workload
- Review turnaround
- Plan completion
- Project progress

---

# 16. Automation Engine

Automation must not depend on AI.

## Architecture

```text
EVENT
↓
TRIGGER
↓
CONDITION
↓
ACTION
```

Examples:

```text
TASK OVERDUE
↓
NOTIFY ASSIGNEE
↓
WAIT
↓
ESCALATE
```

```text
DEPENDENCY COMPLETED
↓
AUTO UNBLOCK DEPENDENT TASK
↓
NOTIFY ASSIGNEE
```

Automation features:

- Trigger Engine
- Condition Engine
- Action Engine
- Rule Engine
- Workflow Engine
- Event Listener
- Scheduled Jobs
- Escalation Rules
- Follow-up Rules

---

# 17. Notification System

All reminders and operational events must support proper device-style notifications where platform permissions allow.

Notification types:

- Task reminder
- Deadline reminder
- Alarm
- Review reminder
- Assignment
- Mention
- Blocker
- Dependency resolved
- Overdue alert
- Day plan event
- Report reminder

Features:

- In-app notification
- Mobile push notification
- Browser notification
- Notification preferences
- Quiet hours
- Notification history
- Snooze
- Dismiss

---

# 18. Search & Query System

Support:

- Global search
- Task search
- Project search
- Person search
- Calendar search
- Natural language task queries
- Quick filters
- Advanced filters
- Recent items

Examples:

```text
Show today's pending tasks
```

```text
Show Rahul's blocked tasks
```

```text
Show tasks overdue for more than 2 days
```

---

# 19. Collaboration

Features:

- Comments
- Task discussion
- Mentions
- Progress updates
- Activity timeline
- Handover
- Team availability
- Presence
- Focus mode

---

# 20. UX Components

Chat responses may render:

- Task cards
- Reminder cards
- Alarm cards
- Calendar cards
- Review cards
- Report cards
- Dependency cards
- Confirmation cards
- Error cards
- Suggested action cards

Interactive actions should work directly inside the chat.

---

# 21. Right Context Panel

Clicking an item should preserve chat context.

Panel may show:

- Task details
- Status
- Assignee
- Priority
- Deadline
- Dependencies
- Blockers
- Review state
- Activity
- Edit controls

Avoid unnecessary full-page navigation.

---

# 22. Data Principles

The system must use a single source of truth.

Example:

```text
TASK
    ↓
USED BY CHAT
USED BY CALENDAR
USED BY DAY PLAN
USED BY REPORTS
USED BY AUTOMATION
USED BY NOTIFICATIONS
```

Do not duplicate business state independently across modules.

---

# 23. Security & Access Control

Required:

- Authentication
- Session management
- Authorization
- Role-based access control
- Workspace isolation
- Private tasks
- Audit logs
- Change tracking
- Soft delete
- Restore capability

---

# 24. Auditability

Every important action must be traceable.

Track:

- Who created
- Who changed
- What changed
- Previous value
- New value
- Time
- Source of action
- Related conversation where relevant

---

# 25. Autonomous Agent Execution Protocol

The implementation agent must follow this cycle.

## Step 1: Read This PRD

Before implementation:

- Identify incomplete modules
- Identify dependencies
- Identify current implementation status
- Identify the next executable unit

---

## Step 2: Select Smallest Complete Work Unit

Do not attempt the entire product in one change.

Select a cohesive module or submodule.

Examples:

```text
Task Entity
→ Task Repository
→ Task Service
→ Task API
→ Tests
```

---

## Step 3: Inspect Existing Code

Before modifying:

- Inspect current architecture
- Reuse existing patterns
- Identify contracts
- Identify database relationships
- Avoid duplicate systems

---

## Step 4: Implement

Implementation must be:

- Modular
- Type-safe
- Testable
- Maintainable
- Readable

Avoid God files.

Target small focused files and avoid files exceeding 500 LOC.

---

## Step 5: Validate

Run relevant:

- Typecheck
- Lint
- Unit tests
- Integration tests
- Build
- Runtime validation where possible

---

## Step 6: Review

Before proceeding:

- Check requirement coverage
- Check edge cases
- Check regressions
- Check domain consistency
- Check security
- Check UX consistency

---

## Step 7: Continue

After a module passes validation:

```text
RE-READ PRD
↓
FIND NEXT INCOMPLETE REQUIREMENT
↓
IMPLEMENT
↓
TEST
↓
REVIEW
↓
CONTINUE
```

Do not wait for a repeated user command unless:

- A critical product decision is genuinely ambiguous
- A destructive irreversible decision requires approval
- Required credentials/secrets are unavailable
- External infrastructure cannot be created autonomously

---

# 26. Recommended Execution Order

## Phase 1 — Foundation

- Repository setup
- Application architecture
- Authentication
- User/workspace foundation
- Database foundation
- Permissions
- Shared contracts
- Audit infrastructure

---

## Phase 2 — Core Task Domain

- Tasks
- Statuses
- Priorities
- Subtasks
- Assignment
- Projects
- Activity history

---

## Phase 3 — Dependency System

- Dependency relationships
- Blocker state
- Circular dependency detection
- Auto-unblock
- Downstream impact

---

## Phase 4 — Chat Foundation

- Conversations
- Messages
- Context
- Action cards
- Command routing

---

## Phase 5 — Zero-Cost NLP

- Normalization
- Intent detection
- Entity extraction
- Context resolver
- Confidence scoring
- Clarification flows

---

## Phase 6 — Time System

- Dates
- Reminders
- Scheduler
- Recurrence
- Notifications

---

## Phase 7 — Calendar

- Unified calendar data
- Automatic task sync
- Event management
- Edit/delete from calendar
- Views

---

## Phase 8 — Alarm System

- Alarm scheduling
- Snooze
- Dismiss
- Repeat
- Missed alarm tracking

---

## Phase 9 — Reviews & Reporting

- Reviews
- Rework
- Reporting
- Metrics
- Scheduled reports

---

## Phase 10 — Day Plan

- Plan creation
- Existing plan detection
- Validation
- Blocker detection
- Execution mode
- Live replanning

---

## Phase 11 — Automation

- Event system
- Trigger engine
- Conditions
- Actions
- Escalations
- Follow-ups

---

## Phase 12 — Advanced UX & Hardening

- Search
- Command palette
- Mobile optimization
- Offline strategy
- Accessibility
- Performance
- Security audit
- Production readiness

---

# 27. Agent Progress Tracking

Maintain a machine-readable execution tracker.

Every requirement should have a state:

```text
NOT_STARTED
IN_PROGRESS
BLOCKED
IMPLEMENTED
TESTED
VERIFIED
```

The agent must never claim a feature complete merely because code was written.

Completion requires:

```text
IMPLEMENTED
+
TESTED
+
VERIFIED
```

---

# 28. Final Product Definition

The completed application should behave like:

> A conversational operating system for managing work and life execution.

The user should be able to:

```text
SAY WHAT THEY WANT
↓
SYSTEM UNDERSTANDS SUPPORTED INTENT
↓
SYSTEM EXECUTES ACTION
↓
SYSTEM MONITORS EXECUTION
↓
SYSTEM DETECTS BLOCKERS
↓
SYSTEM REMINDS
↓
SYSTEM ESCALATES
↓
SYSTEM REVIEWS
↓
SYSTEM REPORTS
↓
SYSTEM REPLANS THE DAY
```

The user should not need to manually coordinate every component.

---

# 29. Definition of Done

The product is not complete until the following systems operate together:

- Conversational task control
- Zero-cost NLP
- Context-aware conversations
- Task lifecycle
- Dependencies
- Blockers
- Reminders
- Alarms
- Calendar synchronization
- Notifications
- Reviews
- Reports
- Automation
- Day planning
- Day plan execution
- Blocker detection during execution
- Replanning
- Audit history
- Role/permission controls
- Mobile-friendly UX

Final success condition:

> The user can manage tasks, reminders, alarms, calendar events, dependencies, blockers, reviews, reports, and an actively executing day plan primarily through a unified conversational interface, without requiring paid AI APIs.