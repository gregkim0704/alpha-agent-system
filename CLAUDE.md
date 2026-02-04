# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Alpha-Risk Strategy Simulator - A CEO decision support system using game theory (Nash Equilibrium) to analyze market competition scenarios and generate risk assessments for new business ventures.

## Commands

```bash
# Development
pnpm dev              # Start frontend (3000) + API (4000)
pnpm dev:frontend     # Start only frontend
pnpm dev:api          # Start only API server

# Build
pnpm build            # Build all apps and libraries (production)

# Testing
pnpm test             # Run all unit tests (Vitest)
pnpm test:e2e         # Run end-to-end tests (Playwright)

# Linting
pnpm lint             # Run ESLint on all projects

# Database
pnpm migrate          # Deploy migrations to production database
pnpm migrate:dev      # Create and apply new migration
pnpm db:generate      # Generate Prisma client
pnpm db:studio        # Open Prisma Studio GUI
```

## Architecture

### Monorepo Structure (Nx)

```
apps/
├── api-app/          # NestJS + Fastify backend (port 4000)
└── frontend-app/     # Next.js 14 App Router (port 3000)

libs/
├── shared/
│   ├── types/        # Domain entity interfaces (@alpha-risk/types)
│   ├── validation/   # Zod schemas - single source of truth (@alpha-risk/validation)
│   └── db/           # Prisma ORM + repositories (@alpha-risk/db)
├── features/
│   └── game-theory/  # Nash Equilibrium solver (@alpha-risk/game-theory)
└── infrastructure/
    └── self-healing/ # Circuit breaker, health monitoring (@alpha-risk/self-healing)
```

### Path Aliases

- `@alpha-risk/types` → `libs/shared/types/src`
- `@alpha-risk/validation` → `libs/shared/validation/src`
- `@alpha-risk/db` → `libs/shared/db/src`
- `@alpha-risk/game-theory` → `libs/features/game-theory/src`
- `@alpha-risk/self-healing` → `libs/infrastructure/self-healing/src`

### Core Domain Entities

1. **CEOContext** - Decision-maker profile with risk tolerance and available assets
2. **MarketScenario** - Macro-economic and competitor trend data (JSONB for flexibility)
3. **StrategyOption** - Selectable business strategies (market_entry, expansion, diversification, consolidation, innovation)
4. **SimulationResult** - Game theory output with Nash Equilibrium solution and recommendations

### Key Services

- **NashEquilibriumSolver** (`libs/features/game-theory/src/services/nash-equilibrium-solver.service.ts`) - Core game theory computation engine supporting pure and mixed strategy equilibrium
- **PayoffMatrixBuilder** - Constructs payoff matrices from strategies and market conditions
- **SimulationService** (`apps/api-app/src/modules/simulation/simulation.service.ts`) - Orchestrates the simulation workflow
- **SelfHealingOrchestrator** - Coordinates health monitoring, circuit breakers, and automated recovery

### Validation Pattern

All validation uses Zod schemas as the single source of truth, shared between frontend and backend. Schema files are in `libs/shared/validation/src/schemas/`.

### Self-Healing Infrastructure

The system includes resilience patterns:
- **@Resilient()** decorator - Applies circuit breaker + retry logic
- **@Timeout()** decorator - Enforces timeout with fallback
- Circuit breaker states tracked in database (closed → open → half_open)

### API Documentation

Swagger UI available at `http://localhost:4000/api/docs` when API is running.

## Database

- PostgreSQL 15+ with JSONB columns for extensible ontology fields
- Prisma schema at `libs/shared/db/prisma/schema.prisma`
- Repository pattern implementation in `libs/shared/db/src/repositories/`

## Environment Setup

Copy `.env.example` to `.env.local` and configure:
- `DATABASE_URL` - PostgreSQL connection string
- `CORS_ORIGIN` - Frontend URL (default: http://localhost:3000)
- `PORT` - API port (default: 4000)
