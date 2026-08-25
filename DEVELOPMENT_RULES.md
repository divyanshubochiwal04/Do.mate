# Development Rules

## 1. Purpose

This document defines the **mandatory engineering rules, quality standards, architecture constraints, security requirements, and execution discipline** for this project.

These rules are **non-negotiable**.

Every implementation agent, developer, reviewer, or automated system working on this repository must read and follow this document before making changes.

If any implementation conflicts with these rules, the implementation must be redesigned.

---

# 2. Rule Priority

The following priority order must always be respected:

```text
Security
    ↓
Data Integrity
    ↓
Correctness
    ↓
Architecture
    ↓
Maintainability
    ↓
Performance
    ↓
Developer Convenience
```

Convenience must never override security, correctness, or data integrity.

---

# 3. Mandatory Execution Protocol

Before writing or modifying code:

```text
READ REQUIREMENTS
        ↓
READ DEVELOPMENT_RULES.md
        ↓
INSPECT EXISTING ARCHITECTURE
        ↓
UNDERSTAND DEPENDENCIES
        ↓
CREATE IMPLEMENTATION PLAN
        ↓
IMPLEMENT
        ↓
VALIDATE
        ↓
TEST
        ↓
REVIEW
        ↓
FIX ALL ISSUES
        ↓
VERIFY COMPLETE
```

Blind implementation is prohibited.

The agent must understand the existing implementation before changing it.

---

# 4. No Hardcoded Business Logic

Business data must never be arbitrarily hardcoded.

The following must come from the correct source:

- Database
- Environment variables
- Configuration
- Centralized constants
- Domain configuration

Do not hardcode:

- User IDs
- Emails
- Database IDs
- Business statuses
- User-specific values
- API URLs
- Secrets
- SMTP credentials
- Environment-specific values
- Dynamic settings
- Business rules that require configuration

Hardcoding is only acceptable for genuine technical constants where external configuration provides no benefit.

---

# 5. No Dummy, Mock, or Fake Production Data

Production application code must not contain:

- Dummy users
- Fake tasks
- Mock API responses
- Placeholder database records
- Fake statistics
- Artificial dashboard numbers
- Simulated production responses

When real data does not exist, the UI must correctly display:

- Empty state
- Loading state
- Error state

Testing fixtures are allowed only inside isolated test environments.

Test data must never leak into production application logic.

---

# 6. Strict Monorepo Discipline

The repository must strictly follow the approved monorepo architecture.

Responsibilities must be separated correctly.

Shared logic must not be duplicated across applications.

Possible shared concerns include:

```text
contracts
types
config
utilities
NLP
validation
shared components
```

Do not create unnecessary cross-app dependencies.

Do not import internal implementation details across unrelated boundaries.

Every shared package must have a clear responsibility.

---

# 7. Maximum 400 Lines of Code Per File

No source file may exceed:

```text
400 LOC
```

This is a strict maximum.

If a file approaches the limit:

```text
SPLIT RESPONSIBILITIES
        ↓
CREATE FOCUSED MODULES
        ↓
EXTRACT LOGIC
        ↓
REUSE SHARED ABSTRACTIONS
```

God files are prohibited.

Do not bypass this rule by compressing unreadable code.

Maintain readability.

---

# 8. Single Responsibility Principle

Each module must have a clear responsibility.

Avoid mixing unrelated concerns.

Examples:

```text
Controller
    → HTTP handling

Service
    → Application logic

Repository
    → Data access

DTO / Schema
    → Validation and transport contracts

Domain Logic
    → Business rules

Mapper
    → Data transformation
```

A module that performs unrelated responsibilities must be split.

---

# 9. No Duplicate Code

Copy-paste programming is prohibited.

Before implementing logic:

1. Search the repository.
2. Check for an existing abstraction.
3. Reuse it if appropriate.
4. Extract shared logic when duplication is emerging.

However, do not create unnecessary abstractions for hypothetical future reuse.

Follow:

> Reuse when the abstraction is real, not imaginary.

---

# 10. No Dead Code

The repository must not contain:

- Unused functions
- Unused variables
- Unused imports
- Unused components
- Unreachable code
- Obsolete files
- Commented-out production code
- Disabled implementations without reason
- Forgotten experimental logic

When code becomes obsolete, remove it completely.

Do not leave code behind "just in case."

Git history is the archive.

---

# 11. No Fake or Invalid Imports

Every import must be valid and necessary.

Rules:

- No unused imports
- No speculative imports
- No stale imports
- No invalid aliases
- No circular dependencies
- Use type-only imports where appropriate

The build and lint process must catch import issues.

---

# 12. Strict Type Safety

TypeScript strict mode must be enabled.

Avoid:

```ts
any
```

Use:

- Proper interfaces
- Types
- Generics
- Discriminated unions
- Type guards
- Unknown with validation

`any` must never be used merely to bypass a type problem.

Fix the actual type problem.

---

# 13. Only Two RBAC Roles

The application must contain exactly two primary roles:

```text
SUPER_ADMIN
USER
```

No additional roles may be introduced without explicit approval.

---

## 13.1 SUPER_ADMIN

The Super Admin has platform-level access.

Capabilities include:

- View all users
- Access user-specific data where authorized by platform design
- Platform-level management
- System-level visibility
- Administrative controls

---

## 13.2 USER

A normal user:

- Uses their own platform experience
- Accesses only authorized personal data
- Must not access another user's private data
- Must not gain administrative visibility

Ownership and authorization must always be enforced server-side.

---

# 14. Authentication Is Mandatory

All protected functionality must require proper authentication.

The application must use:

- Secure authentication
- Access token validation
- Refresh token strategy
- Session protection
- Secure logout
- Invalid token handling

Authentication must never rely only on frontend state.

Backend verification is mandatory.

---

# 15. Authorization and Guards

Backend authorization must use proper guards and access checks.

Required categories include:

```text
Authentication Guard
Role Guard
Ownership Guard
Resource Access Guard
```

Frontend hiding is not security.

Every protected backend operation must validate access independently.

---

# 16. Email-Based Authentication Only

Authentication must use email.

Phone-number authentication is out of scope.

The system must support:

- Registration
- Email identity
- Login
- Logout
- Password management
- Forgot password
- Password reset

SMTP will be used for transactional email delivery.

---

# 17. SMTP-Based Forgot Password OTP

Forgot password must use SMTP-based OTP verification.

Required protections:

- Secure OTP generation
- OTP expiration
- OTP hashing/storage strategy
- Attempt limits
- Rate limiting
- OTP invalidation after successful use
- OTP reuse prevention
- Secure password reset flow

The system must not expose whether unnecessary account details exist during sensitive flows.

---

# 18. Password Security

Passwords must:

- Never be stored in plain text
- Use secure hashing
- Be excluded from normal API responses
- Be handled through dedicated authentication flows

Sensitive authentication events should be auditable.

---

# 19. Secrets Must Never Enter Source Code

Never commit:

- Passwords
- SMTP credentials
- JWT secrets
- API secrets
- Private keys
- Database production credentials

Use environment variables.

A complete:

```text
.env.example
```

must be maintained.

---

# 20. Environment Validation

Application startup must validate required environment variables.

The application should fail early when critical configuration is missing.

Do not use unsafe fallback secrets.

Do not silently replace missing production configuration with insecure defaults.

---

# 21. No Console Errors

The application must run without known console errors.

Before considering work complete:

- Inspect browser console
- Inspect backend logs
- Resolve runtime errors
- Resolve actionable warnings
- Remove accidental debugging output

Production code must not depend on random `console.log()` debugging.

Use structured logging where logging is required.

---

# 22. Database Changes Through Migrations Only

Any database schema modification must happen through tracked migrations.

Required process:

```text
CHANGE SCHEMA
      ↓
GENERATE MIGRATION
      ↓
REVIEW MIGRATION
      ↓
APPLY MIGRATION
      ↓
VERIFY
```

Prohibited:

- Manual production schema changes
- Untracked database changes
- Editing tables directly outside migration workflows
- Schema drift

Migration history is part of the application source of truth.

---

# 23. Data Integrity Is Critical

Multi-step critical operations must be evaluated for transactional requirements.

Examples:

- Authentication state changes
- Task dependency updates
- Multi-record updates
- Automation execution
- Review transitions

Where partial failure could corrupt state, use database transactions.

---

# 24. Input Validation Is Mandatory

Never trust client input.

All external input must be validated.

Validate:

- Request body
- Query parameters
- Route parameters
- File metadata
- Authentication inputs
- OTP inputs
- Automation rules

Validation must happen at the appropriate backend boundary.

---

# 25. API Contract Discipline

API requests and responses must follow defined contracts.

Rules:

- No undocumented random response shapes
- No frontend assumptions about hidden backend structures
- Consistent error responses
- Strong typing
- Shared contracts where appropriate

Breaking changes must be intentional and managed.

---

# 26. Consistent Error Handling

Errors must be:

- Meaningful
- Structured
- Safe
- Consistent

Never expose:

- Stack traces
- Secrets
- Internal credentials
- Sensitive database details

User-facing errors must be understandable.

---

# 27. Pagination for Growing Data

Any collection that can grow significantly must support pagination or an appropriate bounded loading strategy.

Examples:

- Tasks
- Users
- Messages
- Notifications
- Audit logs
- Reports
- Activity history

Do not load unlimited datasets by default.

---

# 28. Query Efficiency

Avoid:

- N+1 queries
- Repeated unnecessary queries
- Full table loading
- Unbounded relation loading

Use:

- Proper indexes
- Query constraints
- Pagination
- Selective loading
- Appropriate database relations

Performance must be considered during implementation, not only after problems appear.

---

# 29. Audit Logging

Sensitive or important operations must be traceable.

Capture where appropriate:

- Actor
- Action
- Resource
- Previous state
- New state
- Timestamp
- Source

Audit logging must not store secrets.

---

# 30. Idempotency

Any operation that may be retried or accidentally executed multiple times must be evaluated for idempotency.

Examples include:

- Scheduled jobs
- Automation execution
- Reminder delivery
- Notification delivery
- Critical state transitions

Repeated execution must not silently create harmful duplicate state.

---

# 31. No Partial Implementations

The following are prohibited in completed production features:

```text
TODO
FIXME
Coming Soon
Placeholder
Temporary Fake Logic
Stub Implementation
Mock Production Flow
Half Implemented Feature
```

If implementation starts, complete the logical unit.

Workflow:

```text
PLAN
→ IMPLEMENT
→ TEST
→ FIX
→ VERIFY
→ COMPLETE
```

Only then move to the next unit.

---

# 32. No Orphaned Work

Do not begin unrelated work while another planned implementation unit remains incomplete.

Before moving forward:

- Resolve implementation failures
- Resolve test failures
- Resolve lint failures
- Resolve type errors
- Verify acceptance criteria

The repository must remain in a healthy state.

---

# 33. Testing Is Part of Implementation

A feature is not complete when code merely compiles.

Testing must cover relevant:

- Happy paths
- Failure paths
- Authorization
- Validation
- Edge cases
- Critical state transitions

Tests must use isolated test data only.

---

# 34. Mandatory Quality Checks

Before marking a work unit complete, run the relevant checks:

```text
TYPECHECK
LINT
TESTS
BUILD
RUNTIME VALIDATION
```

Failures must be fixed before moving to unrelated work.

---

# 35. UX Must Be Easy and Fast

Every implementation must prioritize:

- Minimum clicks
- Minimum navigation
- Fast interaction
- Clear feedback
- Predictable behavior
- Mobile usability
- Accessible controls

Avoid unnecessary forms and unnecessary pages.

Do not make users navigate deeply for common actions.

---

# 36. Chat-First UX Rule

Normal operations should be possible through chat.

The user should be able to:

```text
SAY / TYPE
    ↓
SYSTEM UNDERSTANDS
    ↓
SYSTEM CONFIRMS IF REQUIRED
    ↓
SYSTEM EXECUTES
    ↓
RESULT APPEARS IN CHAT
```

Secondary pages exist for visualization, management, and advanced controls.

They must not unnecessarily replace the conversational workflow.

---

# 37. Single Source of Truth

Domain state must not be duplicated between modules.

Example:

```text
TASK
   ↓
CHAT
CALENDAR
DAY PLAN
REPORTING
AUTOMATION
NOTIFICATIONS
```

All modules should operate on the appropriate shared domain state.

Do not create disconnected copies of the same business data.

---

# 38. Architecture Before Convenience

Do not introduce quick fixes that damage architecture.

Before adding a workaround, ask:

- Is this reusable?
- Does it violate boundaries?
- Will it create duplication?
- Does it create future technical debt?
- Is there a cleaner domain-level solution?

Prefer correct architecture over temporary shortcuts.

---

# 39. Keep Files Focused

If a file begins handling multiple concerns, split it.

Preferred structure:

```text
feature/
├── controller
├── service
├── repository
├── dto
├── domain
├── mapper
├── validator
├── tests
```

The exact structure may vary, but responsibilities must remain clear.

---

# 40. Naming Standards

Names must communicate purpose.

Avoid vague names such as:

```text
data
helper
utils
manager
service2
final
new
temp
misc
```

Prefer domain-specific names.

Examples:

```text
task-dependency.service
day-plan-validator
reminder-scheduler
conversation-context.resolver
```

---

# 41. No Unnecessary Dependencies

Before installing a dependency:

1. Check whether existing tools solve the problem.
2. Evaluate package quality and maintenance.
3. Avoid dependency duplication.
4. Avoid large dependencies for trivial functionality.

Every dependency adds maintenance and security surface.

---

# 42. Security by Default

Always consider:

- Authentication
- Authorization
- Ownership
- Input validation
- Rate limiting
- Secret management
- Data exposure
- Session security
- Injection risks

Security must be designed during implementation.

Not added only after development is complete.

---

# 43. Rate Limiting

Sensitive or abuse-prone endpoints must have appropriate rate limiting.

Examples:

- Login
- Forgot password
- OTP verification
- Password reset
- High-cost actions
- Automation triggers where required

---

# 44. Mobile and Web Consistency

Shared domain behavior must remain consistent across:

- Web
- Mobile
- Backend

Frontend applications may have different UX, but they must not implement conflicting business rules.

Business rules belong in the appropriate backend/domain layer.

---

# 45. No Business Logic in UI

Frontend should not become the source of truth for critical business rules.

Frontend may:

- Present data
- Collect input
- Manage UI state

Critical validation and authorization must exist on the backend.

---

# 46. Completion Definition

A feature is only considered complete when:

```text
REQUIREMENT UNDERSTOOD
+
ARCHITECTURE APPROPRIATE
+
IMPLEMENTED
+
VALIDATED
+
TESTED
+
REVIEWED
+
VERIFIED
+
NO KNOWN REGRESSIONS
```

Code written does not mean feature complete.

---

# 47. Autonomous Execution Rule

The implementation agent must operate in this cycle:

```text
READ PRD
        ↓
READ DEVELOPMENT RULES
        ↓
INSPECT CURRENT STATE
        ↓
FIND NEXT INCOMPLETE WORK UNIT
        ↓
IMPLEMENT COMPLETELY
        ↓
VALIDATE
        ↓
TEST
        ↓
FIX
        ↓
VERIFY
        ↓
REPEAT
```

The agent must not wait for repeated commands to continue planned execution.

Stop only when:

- All planned work is complete
- A genuine critical ambiguity requires a product decision
- Required credentials are unavailable
- External infrastructure requires user action
- A destructive irreversible decision requires explicit approval

---

# 48. Final Engineering Standard

The required engineering standard is:

> **Production-grade, secure, modular, maintainable, scalable, and rigorously verified.**

The target quality bar is not merely “working code.”

The target is:

```text
CORRECT
SECURE
CLEAN
MODULAR
TESTED
FAST
MAINTAINABLE
PRODUCTION-READY
```

No shortcuts that compromise these principles are acceptable.