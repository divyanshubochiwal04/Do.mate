# IMPLEMENTATION_GUIDE.md

# 1. Purpose

This file is the autonomous implementation guide for the Conversational Task Operating System.

The implementation agent must use this document as its execution roadmap.

The agent must not require repeated high-level commands such as:

```text
What should I do next?
Which module should I build now?
Where should I start?
Should I continue?
```

The answer must be determined from:

```text
PRD.md
+
TECH_STACK.md
+
ARCHITECTURE.md
+
DEVELOPMENT_RULES.md
+
IMPLEMENTATION_GUIDE.md
```

---

# 2. Mandatory Document Reading Order

Before writing or changing any production code, read the following files in this exact order:

```text
1. DEVELOPMENT_RULES.md
2. TECH_STACK.md
3. ARCHITECTURE.md
4. PRD.md
5. IMPLEMENTATION_GUIDE.md
```

## Reading Purpose

### DEVELOPMENT_RULES.md

Read this first.

Use it to understand:

- Non-negotiable coding rules
- File size limits
- No hardcoding requirements
- Migration rules
- Quality gates
- Completion requirements

### TECH_STACK.md

Read this second.

Use it to understand:

- Approved technologies
- Monorepo tooling
- Backend stack
- Web stack
- Mobile stack
- Database stack
- Queue stack
- NLP stack

Do not replace approved technologies without a genuine architectural reason.

### ARCHITECTURE.md

Read this third.

Use it to understand:

- System boundaries
- Data flow
- Module boundaries
- Source of truth
- Event flow
- Security flow
- Background job architecture
- Reminder and alarm separation

### PRD.md

Read this fourth.

Use it to understand:

- Product requirements
- User flows
- Functional requirements
- Expected behavior
- Task lifecycle
- Calendar behavior
- Day planning
- Reviews
- Reporting

### IMPLEMENTATION_GUIDE.md

Read this last.

Use it to determine:

- Current phase
- Execution order
- Validation requirements
- Completion gates
- Next action

---

# 3. Agent Execution Model

The agent must operate using the following loop:

```text
READ PROJECT STATE
        │
        ▼
READ REQUIRED DOCUMENTS
        │
        ▼
IDENTIFY CURRENT IMPLEMENTATION PHASE
        │
        ▼
INSPECT EXISTING CODE
        │
        ▼
COMPARE AGAINST REQUIRED PHASE
        │
        ▼
PLAN MISSING WORK
        │
        ▼
IMPLEMENT
        │
        ▼
RUN VALIDATION
        │
        ├── PASS ─────► REVIEW
        │                  │
        │                  ▼
        │               CONTINUE
        │
        └── FAIL ─────► FIX
                           │
                           └────► REVALIDATE
```

The agent must not repeatedly ask the user what to do next if the roadmap clearly defines the next phase.

---

# 4. Implementation State Source

The agent must determine implementation progress from repository state.

Primary evidence:

```text
Source code
Database schema
Migration history
Tests
Build output
Typecheck output
Lint output
Existing documentation
```

Do not determine progress from:

```text
Assumptions
File names alone
Comments alone
TODO labels alone
Mock implementations
Unverified claims
```

A phase is complete only when implementation evidence exists and validation passes.

---

# 5. Global Implementation Workflow

Every implementation phase follows this workflow:

```text
EXPLORE
   │
   ▼
UNDERSTAND
   │
   ▼
MAP REQUIREMENTS
   │
   ▼
PLAN FILE CHANGES
   │
   ▼
IMPLEMENT
   │
   ▼
VERIFY LOC LIMIT
   │
   ▼
LINT
   │
   ▼
TYPECHECK
   │
   ▼
TEST
   │
   ▼
BUILD
   │
   ▼
REVIEW
   │
   ▼
NEXT PHASE
```

Never skip verification merely because code appears correct.

---
MANDATORY PRE-TASK CONTEXT REFRESH

Before starting ANY new task, feature, bug fix, refactor, audit, or implementation:

1. Identify all governing .md files in the repository.
2. Re-read every relevant governing document.
3. At minimum, always check:
   - DEVELOPMENT_RULES.md
   - TECH_STACK.md
   - ARCHITECTURE.md
   - PRD.md
   - IMPLEMENTATION_GUIDE.md
4. Also inspect any feature-specific .md files related to the current work.
5. Compare the planned implementation against all applicable rules.
6. Do not implement based only on the current user command or memory.
7. If any conflict exists, resolve it using the governing document hierarchy.
8. Only then begin repository exploration and implementation.

Required execution flow:

CURRENT TASK
      ↓
READ ALL GOVERNING MD FILES
      ↓
IDENTIFY RELEVANT FEATURE DOCUMENTS
      ↓
EXPLORE EXISTING IMPLEMENTATION
      ↓
COMPARE TASK AGAINST:
- Rules
- Tech Stack
- Architecture
- PRD
- Implementation Plan
      ↓
PLAN EXACT CHANGES
      ↓
IMPLEMENT
      ↓
VALIDATE AGAINST ALL GOVERNING DOCUMENTS
      ↓
CLOSE TASK

# 6. Phase 0 — Repository Exploration

## Objective

Understand the actual repository before implementation.

## Agent Actions

First inspect:

```text
/
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── DEVELOPMENT_RULES.md
├── TECH_STACK.md
├── ARCHITECTURE.md
├── PRD.md
└── IMPLEMENTATION_GUIDE.md
```

Then inspect:

```text
/apps
/packages
/infrastructure
/docs
```

Determine:

- Existing monorepo state
- Existing applications
- Existing packages
- Existing database state
- Existing tests
- Existing CI
- Existing environment configuration

## Completion Gate

Repository structure is understood.

Do not start feature development before this exploration is complete.

---

# 7. Phase 1 — Monorepo Foundation

## Explore

Inspect:

```text
package.json
pnpm-workspace.yaml
turbo.json
```

## Implement

Create or complete:

```text
apps/
packages/
infrastructure/
docs/
```

Required applications:

```text
apps/web
apps/mobile
apps/api
```

Required shared packages:

```text
packages/contracts
packages/config
packages/nlp
packages/types
packages/utils
```

## Verify

Run appropriate:

```text
install
lint
typecheck
build
```

## Completion Gate

All workspace applications and packages resolve correctly.

---

# 8. Phase 2 — Shared Configuration

## Explore

Inspect:

```text
packages/config
environment files
application configuration
```

## Implement

Create centralized configuration for:

- Environment validation
- Database configuration
- Redis configuration
- SMTP configuration
- JWT configuration
- Application configuration

## Rules

- No secrets in source code
- No hardcoded production credentials
- Fail fast for invalid required configuration

## Completion Gate

Configuration loads correctly and invalid required configuration fails predictably.

---

# 9. Phase 3 — Database Foundation

## Explore

Inspect:

```text
apps/api/prisma
schema files
migration history
database configuration
```

## Implement

Create the initial domain model incrementally.

Recommended early entities:

```text
User
Role
Session / Refresh Token state
Password Reset OTP
Audit Log
```

Then add:

```text
Task
Task Dependency
Task Blocker
Subtask
Reminder
Alarm
Calendar Event
Day Plan
Day Plan Item
Review
Notification
Chat Conversation
Chat Message
```

Do not create unrelated schema complexity before required domain flows exist.

## Database Rule

Every schema change must follow:

```text
Schema Change
      ↓
Migration
      ↓
Apply
      ↓
Verify
```

No direct database mutation outside approved migration workflows.

## Completion Gate

Migration history is clean and reproducible.

---

# 10. Phase 4 — Backend Application Foundation

## Explore

Inspect:

```text
apps/api/src
main bootstrap
module registration
configuration loading
```

## Implement

Foundation concerns:

```text
NestJS bootstrap
Fastify
Global validation
Global error handling
Authentication foundation
Swagger/OpenAPI
Health checks
Structured logging
```

Add security foundation:

```text
Helmet
CORS policy
Rate limiting where required
Secure configuration
```

## Completion Gate

Backend starts cleanly with:

- No console errors
- No invalid configuration warnings
- Health endpoint working
- API documentation available

---

# 11. Phase 5 — Authentication

## Explore

Before implementation inspect:

```text
User schema
configuration
SMTP configuration
shared contracts
backend module structure
```

## Implement

Features:

```text
Register
Login
Logout
Refresh token
Forgot password request
OTP verification
Password reset
Session invalidation
```

## Required Security

```text
Argon2
JWT
Refresh token rotation strategy
OTP expiration
OTP attempt limits
OTP one-time usage
Rate limiting
```

## Verify

Test:

- Valid login
- Invalid password
- Expired token
- Invalid refresh token
- OTP expiration
- OTP reuse prevention
- Password reset
- Unauthorized access

## Completion Gate

Authentication is fully functional and tested before feature modules depend on it.

---

# 12. Phase 6 — Authorization and Ownership

## Explore

Inspect:

```text
Auth Guard
Role definitions
Resource ownership patterns
```

## Implement

Only roles:

```text
SUPER_ADMIN
USER
```

Implement:

```text
Authentication Guard
Role Guard
Ownership Guard
Resource Access Guard
```

## Rules

Super Admin:

- Platform-wide authorized visibility
- User-specific inspection
- Auditability

User:

- Access only to authorized own resources

## Completion Gate

Unauthorized cross-user access attempts fail server-side.

---

# 13. Phase 7 — Shared API Contracts

## Explore

Inspect:

```text
packages/contracts
backend DTO patterns
web API usage
mobile API usage
```

## Implement

Shared contracts for completed domains.

Include:

```text
Request schemas
Response types
Domain enums
Shared validation schemas where appropriate
```

## Rule

Do not duplicate API shapes manually in web and mobile applications.

## Completion Gate

Backend and clients consume consistent contracts.

---

# 14. Phase 8 — Core Task Domain

## Explore

Read:

```text
PRD.md
ARCHITECTURE.md
```

Specifically inspect task requirements and dependency diagrams.

## Implement

Core task capabilities:

```text
Create task
View task
Update task
Delete task
Complete task
Reopen task
Prioritize task
Schedule task
Task metadata
```

Then implement:

```text
Subtasks
Dependencies
Blockers
Task state transitions
Task activity history
```

## Required Logic

When a dependency changes:

```text
TASK CHANGE
     │
     ▼
DEPENDENCY CHECK
     │
     ▼
BLOCKER RECALCULATION
     │
     ├── READY
     └── BLOCKED
```

## Completion Gate

Task state transitions and dependency behavior are tested.

---

# 15. Phase 9 — Reminder System

## Explore

Inspect:

```text
Task domain
Redis configuration
BullMQ setup
Notification architecture
```

## Implement

Reminder capabilities:

```text
One-time reminder
Recurring reminder
Task reminder
Custom event reminder
Snooze where supported
Reminder cancellation
Reminder rescheduling
```

## Required Architecture

```text
Persistent schedule
       │
       ▼
BullMQ Job
       │
       ▼
Worker
       │
       ▼
Notification delivery
```

## Completion Gate

Reminders survive application restart and do not depend on frontend timers.

---

# 16. Phase 10 — Alarm System

## Explore

Read:

```text
ARCHITECTURE.md
Mobile platform requirements
Alarm abstraction
```

## Implement

First define:

```text
Alarm Scheduler Interface
```

Then create platform implementations.

Keep alarm logic separate from ordinary reminder logic.

## Completion Gate

Alarm domain behavior is defined clearly and platform limitations are handled explicitly.

---

# 17. Phase 11 — Calendar

## Explore

Inspect:

```text
Task scheduling
Reminder model
Custom event requirements
```

## Implement

Calendar capabilities:

```text
Automatic task visibility
Custom events
Birthdays
Custom reminders
Day view
Create from calendar
Edit from calendar
Delete from calendar
Task inspection
```

## Rule

Calendar must not duplicate authoritative task state.

## Completion Gate

Task changes are reflected consistently in calendar views.

---

# 18. Phase 12 — Day Plan Engine

## Explore

Read:

```text
Task priority rules
Dependencies
Blockers
Calendar data
Day plan requirements
```

## Implement

Day plan flow:

```text
Load day context
      ↓
Load active tasks
      ↓
Check blockers
      ↓
Identify ready tasks
      ↓
Prioritize
      ↓
Build plan
      ↓
Track execution
      ↓
Recalculate when state changes
```

## Required Recalculation Triggers

- Task completed
- Task delayed
- Blocker added
- Blocker resolved
- Priority changed
- New urgent task added

## Completion Gate

Day plan reacts correctly to blocker and task changes.

---

# 19. Phase 13 — Review System

## Explore

Read PRD review requirements.

## Implement

Review capabilities:

```text
Daily review
Task review
Completion review
Delay review
Blocker review
```

Reviews should consume real task history.

Do not generate fake conclusions.

## Completion Gate

Review data is traceable to real task activity.

---

# 20. Phase 14 — Reporting System

## Explore

Inspect:

```text
Task history
Review data
Completion data
Blocker data
```

## Implement

Reports:

```text
Daily
Weekly
Monthly
Custom range
```

Possible measurements:

- Completion
- Delay
- Blocker frequency
- Planned vs executed
- Overdue work

All reporting must derive from real persisted data.

## Completion Gate

Reports match underlying task records.

---

# 21. Phase 15 — Notification System

## Explore

Inspect:

```text
Domain events
Reminder jobs
Notification requirements
Mobile capabilities
Web capabilities
```

## Implement

Channels:

```text
In-App
Web
Mobile Push
Email
```

Create an internal delivery abstraction.

Domain modules should request notification intent rather than directly coupling to delivery providers.

## Completion Gate

Notification failure does not corrupt task state.

---

# 22. Phase 16 — Chat Infrastructure

## Explore

Inspect:

```text
Chat requirements
Realtime architecture
Task command requirements
```

## Implement

Core chat:

```text
Conversation
Messages
Message history
Command result messages
System responses
Realtime updates
```

The chat layer is responsible for interaction, not direct domain mutation.

## Completion Gate

Chat can persist and render operational conversation state.

---

# 23. Phase 17 — NLP Engine

## Explore

Read:

```text
PRD chat examples
ARCHITECTURE NLP flow
packages/nlp
```

## Implement in layers

### Layer 1

```text
Text normalization
```

### Layer 2

```text
Intent detection
```

### Layer 3

```text
Entity extraction
```

### Layer 4

```text
Date/time parsing
```

### Layer 5

```text
Context resolution
```

### Layer 6

```text
Confidence evaluation
```

### Layer 7

```text
Clarification flow
```

## Execution Rule

```text
NLP
 ↓
Command
 ↓
Domain Service
 ↓
Validation
 ↓
Database
```

Never:

```text
NLP → direct database mutation
```

## Completion Gate

Supported chat commands work deterministically without paid AI APIs.

---

# 24. Phase 18 — Command Router

## Explore

Inspect:

```text
NLP output contract
Domain services
Command definitions
```

## Implement

Route commands to domains:

```text
TASK
REMINDER
ALARM
CALENDAR
DAY_PLAN
REVIEW
REPORT
QUERY
```

The router must:

- Validate command shape
- Resolve domain target
- Handle unsupported commands
- Return structured execution results

## Completion Gate

NLP parsing and domain execution remain decoupled.

---

# 25. Phase 19 — Realtime System

## Explore

Inspect:

```text
Socket.IO setup
Authentication
Domain events
User ownership
```

## Implement

Realtime events for:

```text
Chat updates
Task updates
Reminder updates
Day plan updates
Notifications
```

## Rules

- Authenticate socket connections
- Scope events by user authorization
- Avoid global private broadcasts
- Avoid unnecessary event volume

## Completion Gate

Realtime events do not leak another user's data.

---

# 26. Phase 20 — Web Application

## Explore

Inspect:

```text
apps/web
shared contracts
API client
design system
```

## Implement in this order

### 1. Application Shell

```text
Sidebar
Main chat area
Secondary views
Settings access
```

### 2. Authentication Screens

```text
Login
Forgot password
OTP
Reset password
```

### 3. Chat-First Experience

```text
Conversation list
Main chat
Input
Command responses
Loading states
Error states
```

### 4. Operational Views

```text
Tasks
Calendar
Day Plan
Reviews
Reports
Notifications
```

### 5. Settings

Keep configuration separate from operational flow.

## Completion Gate

Primary workflows are fast and accessible from chat.

---

# 27. Phase 21 — Mobile Application

## Explore

Inspect:

```text
apps/mobile
shared contracts
notification abstraction
alarm abstraction
```

## Implement

Priority order:

```text
Authentication
      ↓
Chat
      ↓
Task interaction
      ↓
Notifications
      ↓
Calendar
      ↓
Day plan
      ↓
Alarm integration
```

## Completion Gate

Mobile experience supports core daily operations without requiring desktop access.

---

# 28. Phase 22 — Super Admin

## Explore

Inspect:

```text
Role guard
Audit requirements
User ownership boundaries
```

## Implement

Super Admin capabilities:

```text
User visibility
User-specific inspection
Platform-level overview
Operational monitoring
```

Do not give users administrative data.

## Completion Gate

Admin access is role-protected and auditable.

---

# 29. Phase 23 — Audit and Activity History

## Explore

Identify important state-changing actions.

## Implement audit coverage for appropriate actions:

```text
Authentication events
Password reset events
Administrative access
Task changes
Critical settings changes
```

Audit logs must not expose secrets.

## Completion Gate

Important state changes are traceable.

---

# 30. Phase 24 — Error Handling and UX States

Inspect every implemented feature.

For each screen and async operation verify:

```text
Loading
Success
Empty
Error
Retry
```

For each backend endpoint verify:

```text
Validation failure
Unauthorized
Forbidden
Not found
Conflict
Unexpected failure
```

## Completion Gate

No known broken UX state remains.

---

# 31. Phase 25 — Test Implementation

For each completed module add appropriate tests.

Priority:

```text
1. Domain logic
2. Security
3. API integration
4. Critical workflows
```

Required categories:

```text
Unit
Integration
End-to-End
```

Do not write meaningless tests only to increase coverage numbers.

Test important behavior and failure paths.

---

# 32. Phase 26 — Quality Sweep

Run the complete quality process:

```text
INSTALL
   ↓
LINT
   ↓
TYPECHECK
   ↓
TEST
   ↓
BUILD
```

Then inspect:

- Console output
- Dead code
- Duplicate code
- Unused imports
- Fake imports
- Mock data
- Hardcoded values
- Files above 400 LOC
- Incomplete TODOs
- Broken contracts

Fix all confirmed issues before final closure.

---

# 33. Per-Feature Execution Protocol

For every new feature:

```text
1. Read relevant PRD section.
2. Read relevant architecture section.
3. Explore existing implementation.
4. Identify contracts.
5. Identify database impact.
6. Identify security impact.
7. Identify background/realtime impact.
8. Plan exact file changes.
9. Implement.
10. Verify 400 LOC limit.
11. Run tests.
12. Run lint.
13. Run typecheck.
14. Run build where relevant.
15. Review for duplication/dead code.
16. Continue only after closure.
```

---

# 34. How to Decide the Next Task

The agent must use this priority order:

```text
1. BLOCKING FOUNDATION
2. SECURITY
3. DATA MODEL
4. CORE DOMAIN
5. REQUIRED BACKEND CAPABILITY
6. REQUIRED CLIENT CAPABILITY
7. REALTIME / AUTOMATION
8. TESTING
9. QUALITY CLOSURE
```

If multiple tasks are available:

```text
Choose the task whose completion unlocks the most downstream work.
```

Do not jump to UI polish while foundational behavior is incomplete.

---

# 35. Handling Existing Partial Work

If a module already exists:

```text
EXPLORE
   ↓
VERIFY AGAINST PRD
   ↓
VERIFY AGAINST ARCHITECTURE
   ↓
VERIFY AGAINST DEVELOPMENT RULES
   ↓
TEST
   ↓
FIX GAPS
   ↓
CONTINUE
```

Do not rewrite working code unnecessarily.

Do not assume existing code is correct.

---

# 36. Handling Failures

If validation fails:

```text
FAILURE
   │
   ▼
IDENTIFY ROOT CAUSE
   │
   ▼
FIX ROOT CAUSE
   │
   ▼
RE-RUN FAILED CHECK
   │
   ▼
RE-RUN RELEVANT QUALITY CHECKS
```

Do not suppress errors merely to pass validation.

Do not disable checks.

Do not hide failures behind broad exception handling.

---

# 37. Definition of Done

A task is complete only when:

```text
REQUIREMENT IMPLEMENTED
+
ARCHITECTURE FOLLOWED
+
SECURITY CHECKED
+
DATABASE MIGRATION CREATED IF REQUIRED
+
CONTRACTS UPDATED
+
TESTS ADDED/UPDATED
+
NO KNOWN CONSOLE ERRORS
+
NO TYPE ERRORS
+
NO LINT ERRORS
+
NO DEAD CODE
+
NO DUPLICATE CODE
+
NO FILE > 400 LOC
+
BUILD PASSES
```

---

# 38. Final Autonomous Agent Rule

The agent should operate as:

```text
DOCUMENTS
    ↓
REPOSITORY EXPLORATION
    ↓
CURRENT STATE DETECTION
    ↓
PHASE SELECTION
    ↓
IMPLEMENTATION
    ↓
VALIDATION
    ↓
CLOSURE
    ↓
NEXT PHASE
```

The agent must not require repeated user commands when the next implementation step is determinable from repository state and this guide.

If a genuinely ambiguous product or architectural decision exists, the agent may stop and report the exact decision required.

It must not stop merely because it finished one obvious file or one obvious subtask.

---

# 39. Final Execution Order

```text
PHASE 0   Repository Exploration
PHASE 1   Monorepo Foundation
PHASE 2   Shared Configuration
PHASE 3   Database Foundation
PHASE 4   Backend Foundation
PHASE 5   Authentication
PHASE 6   Authorization
PHASE 7   Shared Contracts
PHASE 8   Core Task Domain
PHASE 9   Reminder System
PHASE 10  Alarm System
PHASE 11  Calendar
PHASE 12  Day Plan Engine
PHASE 13  Review System
PHASE 14  Reporting System
PHASE 15  Notification System
PHASE 16  Chat Infrastructure
PHASE 17  NLP Engine
PHASE 18  Command Router
PHASE 19  Realtime System
PHASE 20  Web Application
PHASE 21  Mobile Application
PHASE 22  Super Admin
PHASE 23  Audit and Activity History
PHASE 24  Error Handling and UX States
PHASE 25  Testing
PHASE 26  Quality Sweep
PHASE 27  Final Production Verification
```

The agent must execute phases sequentially unless repository evidence proves a later dependency is already complete and verified.

---

# 40. Final Production Verification

Before declaring the project complete:

```text
READ ALL CORE DOCUMENTS
        ↓
COMPARE PRD VS IMPLEMENTATION
        ↓
COMPARE ARCHITECTURE VS IMPLEMENTATION
        ↓
RUN DATABASE MIGRATION VALIDATION
        ↓
RUN LINT
        ↓
RUN TYPECHECK
        ↓
RUN TESTS
        ↓
RUN BUILD
        ↓
CHECK CONSOLE ERRORS
        ↓
CHECK DEAD CODE
        ↓
CHECK DUPLICATE CODE
        ↓
CHECK FILE LENGTHS
        ↓
VERIFY CRITICAL FLOWS
        ↓
FINAL CLOSURE REPORT
```

Do not mark production readiness based only on successful compilation.

Functional, security, data integrity, and operational behavior must all be verified.

---

# FINAL DIRECTIVE

Continue implementation autonomously.

At every stage:

```text
Explore the repository.
Read the relevant governing documents.
Identify the current phase.
Find the missing implementation.
Plan the exact changes.
Implement the smallest correct solution.
Validate it completely.
Fix confirmed issues.
Proceed to the next required phase.
```

Do not wait for repeated commands when the next action is already defined by the project roadmap.
