# TECH_STACK.md

# 1. Purpose

This document defines the approved technology stack for the Conversational Task Operating System.

All developers and implementation agents must follow this stack unless a technology change is explicitly approved.

Do not introduce alternative frameworks, databases, ORMs, state managers, or infrastructure tools without first verifying whether the approved stack already solves the requirement.

---

# 2. Core Architecture

The project will use a strict monorepo architecture.

```text
pnpm + Turborepo
```

The monorepo will contain:

- Web application
- Mobile application
- Backend API
- Shared contracts
- Shared configuration
- Shared types
- Shared NLP engine
- Shared utilities

---

# 3. Monorepo Tooling

## Package Manager

```text
pnpm
```

Reasons:

- Fast dependency installation
- Efficient disk usage
- Strong workspace support
- Strict dependency management

## Build System

```text
Turborepo
```

Responsibilities:

- Build orchestration
- Task caching
- Parallel execution
- Dependency-aware pipelines
- Monorepo task management

---

# 4. Web Application

## Framework

```text
Next.js
React
TypeScript
```

The web application will provide:

- Chat-first interface
- Calendar
- Task visualization
- Reviews
- Reports
- Administration
- Settings

## Styling

```text
Tailwind CSS
```

## UI Components

```text
shadcn/ui
Radix UI
```

Use cases:

- Dialogs
- Popovers
- Dropdowns
- Sheets
- Tabs
- Menus
- Accessible primitives

Components should remain customizable and owned by the repository.

## Server State

```text
TanStack Query
```

Responsibilities:

- API caching
- Data synchronization
- Request lifecycle
- Background refetching
- Loading states
- Error states
- Cache invalidation

## Client/UI State

```text
Zustand
```

Use only for client-side state such as:

- UI state
- Sidebar state
- Active chat context
- Local interaction state
- Temporary client preferences

Do not duplicate backend/server state unnecessarily.

## Form Management

```text
React Hook Form
Zod
```

Backend validation remains mandatory.

---

# 5. Mobile Application

## Framework

```text
React Native
TypeScript
```

The mobile application will provide:

- Conversational task management
- Task execution
- Reminders
- Notifications
- Calendar access
- Day plan execution
- Alarm management

## Runtime

```text
Expo
```

Expo will be used initially for:

- Development
- Build tooling
- Device integration
- Notifications
- Faster mobile development

If a platform capability requires native implementation, the application may use:

```text
Expo Prebuild
Custom Native Modules
Native Android/iOS Integration
```

The project must not remain restricted by Expo Managed Workflow if critical alarm functionality requires native capabilities.

## Mobile Styling

```text
NativeWind
```

## Mobile Server State

```text
TanStack Query
```

## Mobile Client State

```text
Zustand
```

---

# 6. Backend

## Framework

```text
NestJS
TypeScript
```

NestJS responsibilities:

- API layer
- Authentication
- Authorization
- RBAC
- Business logic
- Background integration
- WebSockets
- Notifications
- Automation
- Scheduler integration

## HTTP Adapter

```text
Fastify
```

## API Style

Primary API:

```text
REST API
```

Realtime communication:

```text
WebSocket
Socket.IO
```

Architecture:

```text
REST
    ↓
CRUD + Request/Response Operations

WebSocket
    ↓
Realtime Events + Live Updates
```

Do not use WebSockets for normal CRUD where REST is simpler.

## API Documentation

```text
OpenAPI
Swagger
```

API documentation must remain synchronized with implementation.

---

# 7. Database

## Primary Database

```text
PostgreSQL
```

Reasons:

- Strong relational support
- Transactions
- Complex queries
- Reporting
- Calendar queries
- Dependency graphs
- Full-text capabilities
- JSON support
- Strong indexing

## Database ORM

```text
Prisma
```

Responsibilities:

- Schema definition
- Type-safe database access
- Migrations
- Relations
- Transaction support

All database schema changes must follow:

```text
Schema Change
      ↓
Migration
      ↓
Review
      ↓
Apply
      ↓
Verify
```

No untracked schema modifications.

---

# 8. Cache and Background Jobs

## Cache / Queue Infrastructure

```text
Redis
```

Redis will support:

- Background job queues
- Temporary caching
- Rate limiting support where appropriate
- Distributed coordination where required

## Job Queue

```text
BullMQ
```

BullMQ will manage:

- Reminders
- Scheduled notifications
- Alarm-related background work
- Report generation
- Automation execution
- Follow-ups
- Escalations
- Retryable jobs

Every critical background job must consider:

- Retry strategy
- Failure handling
- Idempotency
- Duplicate execution prevention
- Observability

---

# 9. Scheduling

Scheduling responsibilities will use:

```text
BullMQ
Redis
Application Scheduler
```

Use cases:

- One-time reminders
- Recurring reminders
- Daily planning
- Scheduled reports
- Follow-ups
- Automation checks

Do not depend on frontend timers for critical server-side schedules.

---

# 10. Realtime System

## Technology

```text
Socket.IO
NestJS WebSocket Gateway
```

Use cases:

- Chat updates
- Task updates
- Notifications
- Day plan updates
- Dependency status changes
- Review changes
- Automation events

Realtime events must be event-driven.

Avoid broadcasting unnecessary data.

---

# 11. Zero-Cost NLP Engine

The application must not depend on paid AI APIs.

Core NLP will use:

```text
Custom TypeScript NLP Engine
```

Components:

- Text normalization
- Roman Hindi normalization
- Keyword detection
- Phrase dictionaries
- Pattern matching
- Regex parsing
- Intent classification
- Intent confidence scoring
- Entity extraction
- Entity resolution
- Context resolution
- Conversation state machine
- Fuzzy matching
- Typo tolerance
- Synonym matching
- Multi-action parsing
- Clarification handling

## NLP Supporting Libraries

```text
Fuse.js
chrono-node
```

### Fuse.js

- Fuzzy matching
- Typo tolerance
- Task/person matching

### chrono-node

- Natural date parsing
- Relative dates
- Date extraction

Roman Hindi support may require custom normalization rules.

---

# 12. Future Optional Local AI

Local AI may be added later as an enhancement.

Possible infrastructure:

```text
Ollama
Local Models
Self-hosted Inference
```

Rules:

- Core application must work without local AI.
- AI must not become a mandatory dependency.
- AI failure must not break task operations.
- Rule-based NLP remains the fallback and core deterministic layer.

---

# 13. Search

Initial search infrastructure:

```text
PostgreSQL Full-Text Search
PostgreSQL Trigram Search
```

Use for:

- Task search
- Message search
- User search
- Project search
- Fuzzy matching

Do not introduce Elasticsearch or other external search infrastructure unless PostgreSQL search becomes insufficient.

---

# 14. Authentication

Authentication will use:

```text
NestJS Authentication
Email + Password
JWT
Refresh Token Strategy
SMTP
```

Authentication is email-based.

Phone authentication is not included.

## Password Security

```text
Argon2
```

Requirements:

- Secure password hashing
- No plain-text passwords
- Proper password verification
- Password excluded from responses

## Tokens

```text
Access Token
Refresh Token
```

Requirements:

- Short-lived access token
- Refresh token rotation
- Secure invalidation strategy
- Logout invalidation

---

# 15. Authorization

RBAC contains only:

```text
SUPER_ADMIN
USER
```

Backend enforcement:

```text
Authentication Guard
Role Guard
Ownership Guard
Resource Access Guard
```

Authorization must always be enforced server-side.

---

# 16. Email Infrastructure

## Protocol

```text
SMTP
```

## Backend Library

```text
Nodemailer
```

SMTP will support:

- Forgot password OTP
- Password reset communication
- Reminder emails
- Review notifications
- System emails

SMTP credentials must only come from environment variables.

---

# 17. Forgot Password OTP

The system will use:

```text
Email
+
SMTP
+
Secure OTP
```

Requirements:

- Cryptographically secure generation
- Expiration
- Attempt limits
- Rate limiting
- One-time usage
- Invalidation after success
- Secure storage strategy

---

# 18. Validation

## Primary Validation

```text
Zod
```

Zod should be used for:

- Shared schemas
- Contract validation
- Frontend validation
- Common validation rules

Backend transport validation must remain properly integrated with NestJS.

Do not rely exclusively on frontend validation.

---

# 19. Shared Contracts

A shared package should contain:

```text
API contracts
Request schemas
Response types
Domain enums
Shared validation schemas
```

Example:

```text
packages/contracts
```

Web and mobile must not manually duplicate backend contracts.

---

# 20. Logging

Use structured logging.

Requirements:

- Request context
- Error context
- Job context
- Automation context
- Sensitive data filtering

Do not depend on random console logging.

---

# 21. Observability

The architecture must support:

- Health checks
- Structured logs
- Error tracking abstraction
- Job monitoring
- Request tracing where appropriate

Implementation should avoid tightly coupling the entire system to a single paid observability provider.

---

# 22. File Storage

Storage must use an abstraction.

Development:

```text
Local Filesystem
```

Architecture:

```text
Storage Strategy Interface
```

Future providers may be added without changing domain logic.

Do not hardcode the application to one storage provider.

---

# 23. Notifications

Notification architecture must support:

```text
In-App Notification
Web Notification
Mobile Push Notification
```

Notifications should be provider-agnostic through an internal abstraction.

---

# 24. Mobile Alarm Architecture

Alarms require special treatment.

The system must distinguish:

```text
REMINDER
    ≠
ALARM
```

### Reminder

Typical behavior:

- Notification
- Sound
- Vibration
- Snooze

### Alarm

Potential requirements:

- Persistent alarm experience
- Strong notification behavior
- Snooze
- Dismiss
- Repeat schedules
- Platform-specific native capabilities

Architecture must isolate alarm implementation behind a platform abstraction.

Example:

```text
Alarm Scheduler Interface
├── Web Implementation
├── Android Implementation
└── iOS Implementation
```

Do not assume normal push notifications can fully replicate operating-system alarm behavior.

---

# 25. Frontend Error Handling

## Web

```text
React Error Boundaries
Route-level error handling
API error handling
```

## Mobile

```text
Application-level error boundaries
Screen-level error handling
API error handling
```

Every async operation must handle:

- Loading
- Success
- Empty state
- Failure

---

# 26. Testing

Recommended stack:

```text
Vitest
Supertest
Playwright
```

### Vitest

- Unit tests
- Shared package tests
- Business logic tests

### Supertest

- Backend API integration tests

### Playwright

- End-to-end web testing
- Critical user flow testing

Mobile testing strategy will be added separately according to React Native runtime requirements.

---

# 27. Code Quality

Use:

```text
ESLint
Prettier
TypeScript Strict Mode
```

Required checks:

```text
Lint
Typecheck
Tests
Build
```

No feature is complete until relevant quality checks pass.

---

# 28. CI Pipeline

Recommended:

```text
GitHub Actions
```

Pipeline stages:

```text
Install
   ↓
Lint
   ↓
Typecheck
   ↓
Test
   ↓
Build
```

Future additions may include:

- Migration validation
- Dependency security checks
- E2E testing

---

# 29. Containerization

Use:

```text
Docker
Docker Compose
```

Development services may include:

```text
PostgreSQL
Redis
Mail Testing Service
```

The application must remain environment-configurable.

---

# 30. Configuration Management

Configuration must use:

```text
Environment Variables
Validated Configuration Layer
.env.example
```

Required principles:

- No secrets in source code
- No insecure production defaults
- Fail-fast validation
- Environment separation

---

# 31. Recommended Repository Structure

```text
task-operating-system/
│
├── apps/
│   ├── web/
│   ├── mobile/
│   └── api/
│
├── packages/
│   ├── contracts/
│   ├── config/
│   ├── nlp/
│   ├── types/
│   └── utils/
│
├── infrastructure/
│
├── docs/
│
├── DEVELOPMENT_RULES.md
├── TECH_STACK.md
├── PRD.md
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

The exact structure may evolve, but module boundaries must remain clear.

---

# 32. Final Approved Stack

```text
MONOREPO
├── pnpm
├── Turborepo
│
├── WEB
│   ├── Next.js
│   ├── React
│   ├── TypeScript
│   ├── Tailwind CSS
│   ├── shadcn/ui
│   ├── Radix UI
│   ├── TanStack Query
│   ├── Zustand
│   ├── React Hook Form
│   └── Zod
│
├── MOBILE
│   ├── React Native
│   ├── Expo
│   ├── Expo Prebuild when required
│   ├── TypeScript
│   ├── NativeWind
│   ├── TanStack Query
│   └── Zustand
│
├── BACKEND
│   ├── NestJS
│   ├── Fastify
│   ├── TypeScript
│   ├── REST
│   ├── Socket.IO
│   ├── Swagger / OpenAPI
│   └── Prisma
│
├── DATABASE
│   └── PostgreSQL
│
├── BACKGROUND
│   ├── Redis
│   ├── BullMQ
│   └── Scheduler
│
├── NLP
│   ├── Custom TypeScript Rule Engine
│   ├── Fuse.js
│   ├── chrono-node
│   └── Conversation Context Engine
│
├── AUTH
│   ├── Email + Password
│   ├── Argon2
│   ├── JWT
│   ├── Refresh Tokens
│   └── SMTP OTP
│
├── EMAIL
│   ├── SMTP
│   └── Nodemailer
│
├── TESTING
│   ├── Vitest
│   ├── Supertest
│   └── Playwright
│
├── QUALITY
│   ├── ESLint
│   ├── Prettier
│   └── Strict TypeScript
│
├── INFRASTRUCTURE
│   ├── Docker
│   └── Docker Compose
│
└── CI/CD
    └── GitHub Actions
```

---

# 33. Stack Change Rule

No technology in this document should be replaced merely because another tool is newer or more popular.

Before introducing a new technology:

1. Identify the actual problem.
2. Verify whether the approved stack solves it.
3. Evaluate maintenance cost.
4. Evaluate security implications.
5. Evaluate monorepo impact.
6. Avoid unnecessary dependencies.
7. Document the architectural reason.

The stack should evolve only when there is a genuine engineering reason.

---

# 34. Final Principle

The stack must support:

```text
ZERO PAID AI DEPENDENCY
+
CHAT-FIRST UX
+
REALTIME OPERATIONS
+
TASK MANAGEMENT
+
DEPENDENCY MANAGEMENT
+
BLOCKER DETECTION
+
REMINDERS
+
ALARMS
+
CALENDAR
+
DAY PLANNING
+
AUTOMATION
+
REVIEWS
+
REPORTING
```

The architecture must remain modular enough that individual systems can evolve independently without destabilizing the entire application.
