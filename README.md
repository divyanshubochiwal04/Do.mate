# ⚡ Do.mate — Conversational Task Operating System

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18.0.0-green.svg)](https://nodejs.org/)
[![pnpm](https://img.shields.io/badge/pnpm-%3E%3D9.0.0-orange.svg)](https://pnpm.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![Turborepo](https://img.shields.io/badge/Turborepo-Orchestrated-EF4444.svg)](https://turbo.build/)
[![NestJS](https://img.shields.io/badge/NestJS-10.x-E0234E.svg)](https://nestjs.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14.x-black.svg)](https://nextjs.org/)
[![React Native](https://img.shields.io/badge/React%20Native-Expo%2052-61DAFB.svg)](https://expo.dev/)

**A unified, conversational-first task and life-execution operating system designed to bridge thoughts to actions in real-time.**

[Explore Features](#-key-features) • [Architecture](#-architecture) • [Getting Started](#-getting-started) • [Project Structure](#-project-structure) • [Tech Stack](#-technology-stack)

</div>

---

## 📖 Overview

**Do.mate** reimagines task and productivity management by putting conversation at the center of execution. Instead of navigating deep menus, complex forms, or clunky hierarchical task boards, users communicate naturally through text or speech. 

The system extracts intents, resolves temporal contexts, builds dependency graphs, executes backend actions, and renders interactive action cards directly into the conversation stream.

---

## ✨ Key Features

### 💬 Conversational Task Ops
- **Natural Language Parsing**: Create, update, complete, and query tasks via colloquial language (*"Schedule team sync tomorrow at 3pm with high priority"*).
- **Interactive Action Cards**: Direct confirmation widgets inside the chat stream for fast confirmation, task edits, and one-tap toggling.
- **Contextual State Resolution**: Remembers recent task references (*"Add a subtask to it"* or *"Reschedule that to Friday"*).

### 🔗 Dependency Graph & Dynamic Subtasks
- **DAG Execution Engine**: Directed Acyclic Graph (DAG) for tasks with strict cycle detection and blocker propagation.
- **Hierarchical Subtasks**: Multi-level task breakdowns with auto-progress tracking and milestone rollup.
- **Blocker Awareness**: Automatically flags and notifies whenever prerequisite tasks are delayed or blocked.

### 📅 Day Planning & Smart Scheduling
- **Intelligent Time Boxing**: Plan your daily agenda with realistic capacity calculations and buffer margins.
- **Calendar Synchronization**: Unified view of scheduled tasks, deadlines, appointments, and recurring events.
- **Adaptive Re-planning**: One-click rollover and AI-suggested reallocations for overdue items.

### ⏰ Smart Alarms & Contextual Reminders
- **Multi-channel Notifications**: Real-time push, in-app badges, WebSocket toast alerts, and email notifications.
- **Advanced Snooze & Recurrence Rules**: Flexible recurring schedules (daily, weekly, custom cron intervals).

### 📊 Reviews & Productive Analytics
- **Continuous Reviews**: Automated prompts for morning kickoffs, evening reflections, and weekly retrospectives.
- **Actionable Metrics**: Focus scores, completion velocity, blocker bottlenecks, and burn-down distribution.

---

## 🏗️ Architecture

```mermaid
graph TD
    subgraph Clients["Clients Layer"]
        Web["Next.js 14 Web App<br/>(TailwindCSS, Radix UI, Zustand)"]
        Mobile["Expo / React Native App<br/>(Cross-Platform iOS & Android)"]
    end

    subgraph Gateway["API & Communication Layer"]
        API["NestJS API Gateway<br/>(REST API + Socket.io WebSockets)"]
    end

    subgraph SharedPackages["Shared Core Modules"]
        NLP["@domate/nlp<br/>(Intent Detection & Entity Extraction)"]
        Contracts["@domate/contracts<br/>(Zod DTOs & Validation)"]
        Types["@domate/types<br/>(Universal TypeScript Types)"]
        Utils["@domate/utils<br/>(Date, Math & Pagination Helpers)"]
        Config["@domate/config<br/>(Env Schemas & Constants)"]
    end

    subgraph Data["Persistence & Event Bus"]
        DB[(PostgreSQL + Prisma ORM)]
        Redis[(Redis Cache & Pub/Sub)]
    end

    Web -->|HTTP / WS| API
    Mobile -->|HTTP / WS| API
    API --> NLP
    API --> Contracts
    API --> Types
    API --> DB
    API --> Redis
    Web --> Contracts
    Mobile --> Contracts
```

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Monorepo Engine** | [pnpm Workspaces](https://pnpm.io/), [Turborepo](https://turbo.build/) |
| **Web Frontend** | [Next.js 14 (App Router)](https://nextjs.org/), [React 18](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), [Radix UI](https://www.radix-ui.com/), [Lucide Icons](https://lucide.dev/) |
| **Mobile App** | [Expo SDK 52](https://expo.dev/), [React Native](https://reactnative.dev/), [React Navigation](https://reactnavigation.org/) |
| **Backend Service** | [NestJS 10](https://nestjs.com/), [TypeScript](https://www.typescriptlang.org/), [Socket.io](https://socket.io/) |
| **Database & Cache** | [PostgreSQL](https://www.postgresql.org/), [Prisma ORM](https://www.prisma.io/), [Redis](https://redis.io/) |
| **Validation & Schema** | [Zod](https://zod.dev/) (End-to-end typed contracts) |
| **State Management** | [Zustand](https://github.com/pmndrs/zustand), [TanStack Query](https://tanstack.com/query) |

---

## 📂 Project Structure

```text
Do.mate/
├── apps/
│   ├── api/             # NestJS backend application (REST, WebSockets, Prisma)
│   ├── web/             # Next.js 14 App Router web client
│   └── mobile/          # Expo / React Native cross-platform application
├── packages/
│   ├── config/          # Shared environment configs and global constants
│   ├── contracts/       # Shared Zod validation schemas & API contracts
│   ├── nlp/             # Deterministic & zero-latency NLP intent engine
│   ├── types/           # Universal domain TypeScript definitions
│   └── utils/           # Shared utility functions (Date, Math, Formatting)
├── infrastructure/
│   └── docker/          # Docker Compose configurations (Postgres, Redis)
├── package.json         # Root workspace scripts & devDependencies
├── pnpm-workspace.yaml  # pnpm workspace definition
└── turbo.json           # Turborepo task pipeline configuration
```

---

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed on your machine:
- **Node.js**: `>= 18.18.0` (LTS recommended)
- **pnpm**: `>= 9.0.0` (`npm install -g pnpm`)
- **Docker**: For running PostgreSQL and Redis containers locally

---

### 1. Clone the Repository

```bash
git clone https://github.com/divyanshubochiwal04/Do.mate.git
cd Do.mate
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Setup Environment Variables

Copy the example environment file:
```bash
cp .env.example .env
```

Configure your `.env` variables for PostgreSQL, Redis, JWT Secret, and port bindings.

### 4. Start Infrastructure (Docker)

Start Postgres and Redis in the background:
```bash
cd infrastructure/docker
docker-compose up -d
cd ../..
```

### 5. Run Database Migrations & Seeds

```bash
# Generate Prisma Client
pnpm --filter @domate/api db:generate

# Push schema migrations
pnpm --filter @domate/api db:push

# (Optional) Seed the database with sample data
pnpm --filter @domate/api seed
```

### 6. Start the Development Servers

Run all workspace applications in parallel via Turborepo:
```bash
pnpm dev
```

- **Web Application**: `http://localhost:3000`
- **Backend API**: `http://localhost:4000`
- **Mobile Bundler (Expo)**: `http://localhost:8081`

---

## 🧪 Running Tests

Execute unit and integration test suites across all packages:

```bash
# Run tests across all apps and packages
pnpm test

# Run tests in a specific package
pnpm --filter @domate/nlp test
pnpm --filter @domate/api test
```

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  <sub>Built with ❤️ by <a href="https://github.com/divyanshubochiwal04">Divyanshu Sharma</a> and contributors.</sub>
</div>
