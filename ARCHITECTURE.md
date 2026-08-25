# ARCHITECTURE.md

# 1. Purpose

This document defines the complete technical architecture of the Conversational Task Operating System.

It is the architectural source of truth for developers and implementation agents. Every implementation must preserve the boundaries, data flows, security model, and modular responsibilities defined here.

The system is designed as:

```text
CHAT-FIRST
+
TASK-CENTRIC
+
EVENT-DRIVEN
+
REALTIME
+
MOBILE + WEB
+
ZERO PAID AI DEPENDENCY
```

---

# 2. Architecture Principles

The architecture must follow these principles:

- PostgreSQL is the primary source of truth.
- Redis is never the authoritative business data store.
- Business rules belong primarily in backend/domain layers.
- Web and mobile consume shared contracts instead of duplicating domain rules.
- Chat is the primary operational interface.
- Secondary screens provide visualization, management, review, reporting, and settings.
- Critical background operations must not depend on frontend timers.
- Reminder and alarm systems are separate concerns.
- Task dependencies and blockers are first-class domain concepts.
- Modules communicate through explicit contracts and domain events where appropriate.
- Every user-owned resource must enforce ownership server-side.
- Super Admin visibility must not bypass auditability.

---

# 3. High-Level System Architecture

```text
                              ┌─────────────────────────┐
                              │          USER           │
                              └────────────┬────────────┘
                                           │
                    ┌──────────────────────┴──────────────────────┐
                    │                                             │
          ┌─────────▼──────────┐                      ┌───────────▼──────────┐
          │      WEB APP       │                      │      MOBILE APP      │
          │  Next.js + React   │                      │    React Native      │
          │                    │                      │       + Expo         │
          └─────────┬──────────┘                      └───────────┬──────────┘
                    │                                             │
                    └──────────────────────┬──────────────────────┘
                                           │
                                  REST + WebSocket
                                           │
                              ┌────────────▼────────────┐
                              │       NESTJS API        │
                              │                         │
                              │ Auth   │ Users          │
                              │ Chat   │ NLP            │
                              │ Tasks  │ Calendar       │
                              │ Plans  │ Reminders      │
                              │ Alarms │ Reviews        │
                              │ Reports│ Notifications  │
                              │ Admin  │ Automation     │
                              └───────────┬────────┬────┘
                                          │        │
                             ┌────────────▼─┐   ┌──▼──────────────┐
                             │ PostgreSQL   │   │ Redis + BullMQ  │
                             │ Source Truth │   │ Jobs + Queue    │
                             └──────────────┘   └───────┬─────────┘
                                                        │
                                             ┌──────────▼──────────┐
                                             │ Delivery Layer      │
                                             │ Notifications       │
                                             │ Emails              │
                                             │ Alarm Integration   │
                                             └─────────────────────┘
```

## Responsibilities

### Web Application

- Chat-first desktop experience
- Calendar visualization
- Task management
- Reviews and reports
- Administration
- Settings

### Mobile Application

- Conversational task management
- Mobile notifications
- Reminder interaction
- Day-plan execution
- Calendar access
- Native alarm integration where supported

### Backend

The backend is responsible for authoritative:

- Authentication
- Authorization
- Business rules
- Ownership validation
- Task state transitions
- Dependency and blocker resolution
- Scheduling
- Background jobs
- Realtime events
- Reporting
- Automation

### PostgreSQL

PostgreSQL stores persistent business state.

### Redis + BullMQ

Redis supports:

- Job queues
- Scheduling
- Retries
- Temporary coordination
- Optional cache

Redis must not become the source of truth for tasks, users, or business state.

---

# 4. Monorepo Architecture

```text
task-operating-system/
│
├── apps/
│   │
│   ├── web/
│   │   └── Next.js + React
│   │
│   ├── mobile/
│   │   └── React Native + Expo
│   │
│   └── api/
│       └── NestJS + Fastify
│
├── packages/
│   │
│   ├── contracts/
│   │   ├── API contracts
│   │   ├── DTO types
│   │   ├── response types
│   │   └── domain enums
│   │
│   ├── config/
│   │   ├── shared configuration
│   │   └── validation
│   │
│   ├── nlp/
│   │   ├── normalization
│   │   ├── parsing helpers
│   │   └── shared NLP primitives
│   │
│   ├── types/
│   │   └── shared TypeScript types
│   │
│   └── utils/
│       └── shared pure utilities
│
├── infrastructure/
│   ├── docker/
│   ├── deployment/
│   └── environment/
│
├── docs/
│
├── ARCHITECTURE.md
├── DEVELOPMENT_RULES.md
├── TECH_STACK.md
├── PRD.md
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

## Boundary Rules

- Apps must not duplicate shared contracts.
- Shared packages must not depend on application-specific UI.
- Backend business logic must not depend on web or mobile code.
- Frontend applications must not become the source of critical business rules.
- Packages must have narrow, explicit responsibilities.
- Circular dependencies are prohibited.

---

# 5. Chat Command Execution Architecture

The primary user interaction begins in chat.

```text
USER MESSAGE
      │
      ▼
CHAT INPUT
      │
      ▼
TEXT NORMALIZATION
      │
      ▼
NLP PIPELINE
      │
      ├── Intent Detection
      ├── Entity Extraction
      ├── Date Parsing
      ├── Context Resolution
      ├── Ambiguity Detection
      └── Confidence Evaluation
      │
      ▼
COMMAND ROUTER
      │
      ├──────────────► TASK
      ├──────────────► REMINDER
      ├──────────────► CALENDAR
      ├──────────────► DAY PLAN
      ├──────────────► REVIEW
      ├──────────────► REPORT
      ├──────────────► ALARM
      └──────────────► QUERY / SEARCH
      │
      ▼
DOMAIN EXECUTION
      │
      ▼
VALIDATION + AUTHORIZATION
      │
      ▼
DATABASE TRANSACTION
      │
      ▼
DOMAIN EVENT
      │
      ├──────────► REALTIME UPDATE
      ├──────────► BACKGROUND JOB
      ├──────────► NOTIFICATION
      └──────────► CHAT RESPONSE
```

## Command Execution Rule

The NLP engine determines intent and extracted entities.

The NLP engine must not directly mutate the database.

All state changes pass through the appropriate domain/application service.

---

# 6. NLP Architecture

The NLP system is deterministic and zero-cost.

```text
RAW MESSAGE
     │
     ▼
NORMALIZATION
     │
     ├── lowercase
     ├── whitespace cleanup
     ├── punctuation normalization
     ├── Roman Hindi normalization
     └── typo preparation
     │
     ▼
INTENT CANDIDATE DETECTION
     │
     ▼
ENTITY EXTRACTION
     │
     ├── task references
     ├── dates
     ├── times
     ├── durations
     ├── recurrence
     └── action parameters
     │
     ▼
CONTEXT RESOLUTION
     │
     ├── current conversation
     ├── referenced task
     └── previous command state
     │
     ▼
CONFIDENCE + AMBIGUITY CHECK
     │
     ├── HIGH ─────► EXECUTE
     │
     ├── MEDIUM ───► CONFIRM
     │
     └── LOW ──────► CLARIFY
```

## Core Components

- Text normalizer
- Roman Hindi normalizer
- Intent detector
- Pattern matcher
- Fuzzy matcher
- Date/time parser
- Entity extractor
- Context resolver
- Conversation state machine
- Clarification resolver
- Command router

---

# 7. Core Task Domain Architecture

```text
                            TASK
                              │
          ┌───────────────────┼────────────────────┐
          │                   │                    │
          ▼                   ▼                    ▼
       SUBTASK            DEPENDENCY            BLOCKER
          │                   │                    │
          ▼                   ▼                    ▼
      EXECUTION          TASK GRAPH         BLOCKER STATE
                              │
                              ▼
                     READY / BLOCKED
                              │
                              ▼
                         DAY PLAN
                              │
                              ▼
                         CALENDAR
                              │
                              ▼
                       REVIEW / REPORT
```

## Task Principles

A task may have:

- Parent/child relationships
- Subtasks
- Dependencies
- Blockers
- Due dates
- Start dates
- Reminders
- Alarms
- Recurrence
- Reviews
- Activity history

Task state must not be duplicated separately in calendar, day plan, or reporting modules.

Those systems consume the same authoritative task domain state.

---

# 8. Dependency and Blocker Architecture

```text
TASK A
  │
  │ blocks completion/start of
  ▼
TASK B
  │
  │ blocks
  ▼
TASK C
```

When a task changes state:

```text
TASK STATE CHANGE
       │
       ▼
DEPENDENCY GRAPH CHECK
       │
       ▼
AFFECTED TASKS IDENTIFIED
       │
       ├── newly blocked
       ├── newly unblocked
       └── unchanged
       │
       ▼
BLOCKER STATE RECALCULATED
       │
       ├── DAY PLAN RECALCULATION
       ├── NOTIFICATION IF REQUIRED
       └── REALTIME UPDATE
```

## Rule

A dependency is domain data.

A blocker must not be inferred only by frontend UI state.

---

# 9. Day Plan Architecture

```text
DAY START / PLAN REQUEST
          │
          ▼
LOAD DAY PLAN
          │
          ▼
LOAD RELEVANT TASKS
          │
          ▼
CHECK DEPENDENCIES
          │
     ┌────┴────┐
     │         │
 BLOCKED      READY
     │         │
     ▼         ▼
 ALERT      PRIORITIZE
 USER         │
              ▼
       BUILD EXECUTION PLAN
              │
              ▼
       TRACK PROGRESS
              │
              ▼
       RECALCULATE WHEN:
       - task completed
       - blocker appears
       - blocker resolves
       - priority changes
       - task delayed
              │
              ▼
          DAY REVIEW
```

The day plan is connected to:

- Tasks
- Dependencies
- Blockers
- Calendar
- Reminders
- Reviews

It must not become an isolated list.

---

# 10. Calendar Architecture

```text
                    CALENDAR
                       │
       ┌───────────────┼────────────────┐
       │               │                │
       ▼               ▼                ▼
     TASKS         REMINDERS        CUSTOM EVENTS
       │               │                │
       └───────────────┼────────────────┘
                       │
                       ▼
                    DAY VIEW
                       │
             ┌─────────┼─────────┐
             ▼         ▼         ▼
           VIEW       ADD       EDIT
                       │
                       ▼
                     DELETE
```

Calendar operations must support:

- Automatic task visibility
- Reminder visibility
- Custom dates
- Birthday/event reminders
- Day-level task inspection
- Create from calendar
- Edit from calendar
- Delete from calendar
- Navigation to related task context

Calendar must operate on authoritative domain records.

---

# 11. Reminder and Alarm Architecture

Reminder and alarm are separate systems.

```text
TASK / EVENT / CUSTOM DATE
             │
             ▼
       SCHEDULE ENGINE
             │
      ┌──────┴───────┐
      │              │
      ▼              ▼
  REMINDER         ALARM
      │              │
      ▼              ▼
 BACKGROUND      PLATFORM
    JOB          ABSTRACTION
      │              │
      ▼              ▼
 NOTIFICATION   NATIVE ALARM
      │              │
      └──────┬───────┘
             ▼
           USER
```

## Reminder

Typical reminder behavior:

- Notification
- Sound
- Vibration
- Snooze where supported
- Recurrence

## Alarm

Alarm behavior may include:

- Strong persistent alert
- Snooze
- Dismiss
- Repeat schedule
- Platform-specific native capabilities

Alarm implementation must sit behind an abstraction:

```text
Alarm Scheduler Interface
│
├── Web Implementation
├── Android Implementation
└── iOS Implementation
```

Do not assume ordinary push notifications provide true operating-system alarm behavior.

---

# 12. Event-Driven Architecture

```text
DOMAIN ACTION
      │
      ▼
STATE CHANGE
      │
      ▼
DOMAIN EVENT
      │
      ├────────────► REALTIME EVENT
      │
      ├────────────► BACKGROUND JOB
      │
      ├────────────► NOTIFICATION
      │
      ├────────────► DAY PLAN RECALCULATION
      │
      ├────────────► REVIEW UPDATE
      │
      └────────────► REPORTING DATA
```

Events must be explicit and purposeful.

Avoid hidden side effects spread across unrelated modules.

Critical events must consider:

- Retry
- Idempotency
- Failure handling
- Duplicate delivery

---

# 13. Backend Module Architecture

```text
API
│
├── Auth Module
├── Users Module
├── Chat Module
├── NLP Module
├── Tasks Module
│   ├── Tasks
│   ├── Subtasks
│   ├── Dependencies
│   └── Blockers
│
├── Reminders Module
├── Alarms Module
├── Calendar Module
├── Day Plans Module
├── Reviews Module
├── Reports Module
├── Notifications Module
├── Automation Module
├── Realtime Module
├── Audit Module
└── Admin Module
```

Each module should contain focused concerns such as:

```text
module/
├── controllers/
├── services/
├── repositories/
├── dto/
├── domain/
├── events/
├── guards/
└── tests/
```

The exact structure may vary, but no module may become a god module.

---

# 14. Request Lifecycle

```text
HTTP REQUEST
      │
      ▼
RATE LIMIT CHECK
      │
      ▼
AUTHENTICATION
      │
      ▼
ROLE CHECK
      │
      ▼
OWNERSHIP / ACCESS CHECK
      │
      ▼
INPUT VALIDATION
      │
      ▼
CONTROLLER
      │
      ▼
APPLICATION / DOMAIN SERVICE
      │
      ▼
DATABASE TRANSACTION IF REQUIRED
      │
      ▼
EVENT EMISSION
      │
      ▼
STANDARD RESPONSE
```

Frontend route protection does not replace backend authorization.

---

# 15. Authentication Architecture

```text
USER
 │
 ▼
EMAIL + PASSWORD
 │
 ▼
AUTH SERVICE
 │
 ├── USER LOOKUP
 ├── PASSWORD VERIFY
 └── SESSION / TOKEN CREATION
 │
 ▼
ACCESS TOKEN + REFRESH TOKEN
 │
 ▼
PROTECTED REQUEST
 │
 ▼
AUTH GUARD
 │
 ▼
AUTHORIZED DOMAIN ACCESS
```

Authentication is email-based only.

Passwords must use secure hashing with Argon2.

---

# 16. Forgot Password OTP Flow

```text
USER REQUESTS RESET
         │
         ▼
RATE LIMIT CHECK
         │
         ▼
GENERATE SECURE OTP
         │
         ▼
STORE SECURE OTP STATE
         │
         ▼
SEND THROUGH SMTP
         │
         ▼
USER SUBMITS OTP
         │
         ▼
VALIDATE:
- expiration
- attempts
- one-time usage
         │
         ▼
ALLOW PASSWORD RESET
         │
         ▼
INVALIDATE OTP
         │
         ▼
INVALIDATE RELEVANT SESSIONS/TOKENS
```

The flow must avoid leaking unnecessary account information.

---

# 17. Realtime Architecture

```text
CLIENT
   │
   │ WebSocket Connection
   ▼
SOCKET.IO GATEWAY
   │
   ▼
AUTHENTICATED CONNECTION
   │
   ▼
USER-SCOPED CHANNEL
   │
   ├── CHAT EVENTS
   ├── TASK EVENTS
   ├── REMINDER EVENTS
   ├── DAY PLAN EVENTS
   └── NOTIFICATION EVENTS
```

Realtime delivery must be scoped to authorized users.

Do not broadcast private task data globally.

---

# 18. Background Job Lifecycle

```text
DOMAIN EVENT / SCHEDULE REQUEST
             │
             ▼
         JOB CREATED
             │
             ▼
           REDIS
             │
             ▼
          BULLMQ
             │
             ▼
         JOB WORKER
             │
      ┌──────┴───────┐
      │              │
   SUCCESS         FAILURE
      │              │
      ▼              ▼
 COMPLETE      RETRY POLICY
                     │
                     ▼
                 FINAL FAILURE
                     │
                     ▼
               OBSERVABILITY
```

Every critical job must consider idempotency.

Repeated execution must not create duplicate harmful state.

---

# 19. Notification Architecture

```text
DOMAIN EVENT
     │
     ▼
NOTIFICATION POLICY
     │
     ├── Is notification required?
     ├── Which user?
     ├── Which channel?
     └── Which priority?
     │
     ▼
DELIVERY ABSTRACTION
     │
     ├── In-App
     ├── Web
     ├── Mobile Push
     └── Email
     │
     ▼
DELIVERY RESULT
     │
     ├── Success
     └── Failure / Retry
```

Notification logic must remain separate from core task mutation logic.

---

# 20. Data Source of Truth

```text
                         POSTGRESQL
                              │
                   SINGLE SOURCE OF TRUTH
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
        ▼                     ▼                     ▼
      TASKS                CALENDAR              DAY PLAN
        │                     │                     │
        └─────────────────────┼─────────────────────┘
                              │
                              ▼
                           REVIEWS
                              │
                              ▼
                           REPORTS
```

Rules:

- PostgreSQL stores authoritative business state.
- Redis stores temporary queue/cache state.
- Frontend stores presentation and temporary interaction state.
- Reports derive from authoritative domain data.
- Calendar does not create duplicate task state.

---

# 21. Reporting Architecture

```text
TASK ACTIVITY
     │
     ├── creation
     ├── completion
     ├── delays
     ├── blockers
     └── reviews
     │
     ▼
REPORTING QUERIES / AGGREGATION
     │
     ▼
REPORT DOMAIN
     │
     ├── Daily
     ├── Weekly
     ├── Monthly
     └── Custom
     │
     ▼
CHAT RESPONSE / VISUAL REPORT
```

Reports must use real data.

No fake productivity numbers or generated placeholder analytics.

---

# 22. Super Admin and User Boundaries

```text
                     PLATFORM
                         │
             ┌───────────┴───────────┐
             │                       │
             ▼                       ▼
        SUPER_ADMIN                 USER
             │                       │
             ▼                       ▼
    Platform-wide visibility    Own platform/data
             │                       │
             ▼                       ▼
     User-specific inspection    Personal operations
             │
             ▼
         Audit trail
```

There are only two roles:

```text
SUPER_ADMIN
USER
```

Super Admin access must still be controlled and auditable.

User ownership checks must always happen server-side.

---

# 23. Error Handling Architecture

```text
ERROR OCCURS
     │
     ▼
ERROR CLASSIFICATION
     │
     ├── Validation
     ├── Authentication
     ├── Authorization
     ├── Domain
     ├── Infrastructure
     └── Unexpected
     │
     ▼
SAFE ERROR RESPONSE
     │
     ├── User-friendly message
     ├── Consistent error shape
     └── No secret leakage
     │
     ▼
STRUCTURED LOGGING
```

Frontend must handle:

- Loading
- Success
- Empty
- Error
- Retry where appropriate

No known console errors are acceptable in completed work.

---

# 24. Database Transaction Strategy

Use transactions where partial completion could corrupt state.

```text
MULTI-STEP OPERATION
        │
        ▼
BEGIN TRANSACTION
        │
        ├── Step 1
        ├── Step 2
        ├── Step 3
        │
        ▼
   ┌────SUCCESS────┐
   │               │
COMMIT          FAILURE
                  │
                  ▼
               ROLLBACK
```

Evaluate transactions for:

- Task dependency changes
- Multi-record state transitions
- Automation execution
- Critical review transitions
- Security-sensitive state changes

---

# 25. Shared Contracts Architecture

```text
                  packages/contracts
                         │
             ┌───────────┼───────────┐
             │           │           │
             ▼           ▼           ▼
            API         WEB        MOBILE
```

Shared contracts may include:

- Request types
- Response types
- Shared schemas
- Domain enums

Frontend applications must not manually recreate backend contracts.

---

# 26. Web Application Architecture

```text
NEXT.JS APP
│
├── Chat Experience
├── Calendar
├── Task Views
├── Day Plan
├── Reviews
├── Reports
├── Admin
└── Settings
     │
     ▼
API CLIENT + TANSTACK QUERY
     │
     ├── REST
     └── SOCKET.IO
```

Responsibilities:

- Presentation
- User interaction
- Local UI state
- Server state consumption

Critical authorization and business rules remain authoritative on the backend.

---

# 27. Mobile Application Architecture

```text
REACT NATIVE APP
│
├── Chat
├── Tasks
├── Calendar
├── Day Plan
├── Notifications
├── Alarm Interaction
└── Settings
     │
     ▼
TANSTACK QUERY
     │
     ├── REST API
     └── REALTIME EVENTS
     │
     ▼
PLATFORM ABSTRACTIONS
     │
     ├── Notifications
     ├── Alarm
     └── Device Integration
```

Native capabilities must remain behind explicit abstractions.

---

# 28. Security Architecture

```text
REQUEST
   │
   ▼
RATE LIMIT
   │
   ▼
AUTH GUARD
   │
   ▼
ROLE GUARD
   │
   ▼
OWNERSHIP CHECK
   │
   ▼
INPUT VALIDATION
   │
   ▼
BUSINESS LOGIC
   │
   ▼
DATABASE
```

Security rules:

- Authentication is mandatory for protected resources.
- Authorization is server-side.
- Ownership is validated server-side.
- Input is never trusted.
- Secrets remain in environment configuration.
- Sensitive endpoints use rate limiting.
- Sensitive actions should be auditable.

---

# 29. Scalability Path

The initial architecture is modular monolith oriented.

```text
                    MODULAR MONOLITH
                           │
                           ▼
                 CLEAR MODULE BOUNDARIES
                           │
                           ▼
                   INDEPENDENT JOBS
                           │
                           ▼
                 OPTIONAL FUTURE EXTRACTION
```

Do not prematurely create microservices.

Future extraction should only happen when justified by:

- Independent scaling requirements
- Operational isolation
- Clear ownership boundaries
- Measurable bottlenecks

---

# 30. Architecture Decision Rules

Before adding a new component or dependency:

1. Identify the exact problem.
2. Check whether the existing architecture solves it.
3. Avoid duplicate capability.
4. Define ownership.
5. Define input/output boundaries.
6. Define failure behavior.
7. Consider security impact.
8. Consider testing impact.
9. Consider observability.
10. Document the decision if architecturally significant.

---

# 31. Architecture Quality Gates

A module or feature is architecturally acceptable only when:

```text
CLEAR RESPONSIBILITY
+
NO UNNECESSARY DUPLICATION
+
NO INVALID BOUNDARY CROSSING
+
AUTHORIZATION ENFORCED
+
DATA SOURCE OF TRUTH PRESERVED
+
FAILURE HANDLING DEFINED
+
TESTABLE DESIGN
+
400 LOC FILE LIMIT RESPECTED
```

---

# 32. Final Architecture Summary

```text
                         USER
                           │
             ┌─────────────┴─────────────┐
             │                           │
             ▼                           ▼
           WEB                         MOBILE
             │                           │
             └─────────────┬─────────────┘
                           │
                    REST + REALTIME
                           │
                           ▼
                    NESTJS BACKEND
                           │
      ┌────────────────────┼────────────────────┐
      │                    │                    │
      ▼                    ▼                    ▼
 CHAT / NLP             DOMAIN              SECURITY
      │                    │                    │
      ▼                    ▼                    ▼
 COMMAND ROUTER       TASK SYSTEM        AUTH / RBAC
                           │
       ┌───────────────────┼─────────────────────┐
       │                   │                     │
       ▼                   ▼                     ▼
   CALENDAR            DAY PLAN            REMINDERS
       │                   │                     │
       └───────────────────┼─────────────────────┘
                           │
                           ▼
                       POSTGRESQL
                           │
                           ▼
                       DOMAIN EVENTS
                           │
             ┌─────────────┴──────────────┐
             │                            │
             ▼                            ▼
       SOCKET.IO                     REDIS + BULLMQ
             │                            │
             ▼                            ▼
      REALTIME UPDATES              BACKGROUND JOBS
                                          │
                                          ▼
                                 NOTIFICATIONS / ALARMS
```

The final architecture goal is:

```text
CHAT-FIRST
+
SIMPLE UX
+
STRICT SECURITY
+
SINGLE SOURCE OF TRUTH
+
REALTIME STATE
+
RELIABLE BACKGROUND EXECUTION
+
ZERO PAID AI DEPENDENCY
+
MODULAR MONOREPO
+
PRODUCTION-GRADE ENGINEERING
```
