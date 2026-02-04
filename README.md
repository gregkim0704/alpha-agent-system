# Alpha-Risk Strategy Simulator

CEO 의사결정 지원 시스템 - 게임이론 기반 전략 리스크 시뮬레이터

## Overview

Alpha-Risk Strategy Simulator는 CEO의 신규 사업 진출 의사결정을 지원하기 위해 시장 경쟁 시나리오별 리스크와 기대 수익을 **게임이론(Nash Equilibrium)** 기반으로 시뮬레이션하는 시스템입니다.

### Core Principles

1. **SOLID 원칙 준수** - 모든 코드가 Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion 원칙을 따름
2. **자가 치유(Self-Healing)** - Circuit Breaker, Health Monitor, Recovery Manager를 통한 자동 장애 복구
3. **게임이론 기반 자율 의사결정** - NashEquilibriumSolver를 통한 전략적 균형점 도출

## Architecture

```
alpha-agent-system/
├── apps/
│   ├── api-app/          # NestJS + Fastify Backend
│   └── frontend-app/     # Next.js App Router Frontend
├── libs/
│   ├── shared/
│   │   ├── types/        # Domain Entity Types
│   │   ├── validation/   # Zod Schemas
│   │   └── db/           # Prisma Schema & Repositories
│   ├── features/
│   │   └── game-theory/  # NashEquilibriumSolver Core Module
│   └── infrastructure/
│       └── self-healing/ # Circuit Breaker, Health Monitor, Recovery
└── ...
```

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript
- **Backend**: NestJS 10, Fastify, TypeScript
- **Database**: PostgreSQL with Prisma ORM (JSONB for ontology extension)
- **Validation**: Zod (End-to-End Type Safety)
- **Build**: Nx Monorepo with pnpm
- **Testing**: Vitest, Playwright (E2E)

## Domain Entities

| Entity | Description |
|--------|-------------|
| `CEO_Context` | 의사결정 주체의 성향 및 가용 자산 |
| `Market_Scenario` | 거시 경제 및 경쟁사 동향 데이터 |
| `Strategy_Option` | 선택 가능한 경영 전략 집합 |
| `Simulation_Result` | 게임이론 적용 후 도출된 최적해 |

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+
- PostgreSQL 15+

### Installation

```bash
# Install dependencies
pnpm install

# Generate Prisma client
pnpm db:generate

# Setup database
pnpm migrate:dev

# Start development servers
pnpm dev
```

### Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start both frontend and API in development mode |
| `pnpm dev:frontend` | Start only frontend (port 3000) |
| `pnpm dev:api` | Start only API (port 4000) |
| `pnpm build` | Build all apps and libraries |
| `pnpm test` | Run all tests |
| `pnpm migrate` | Deploy database migrations |
| `pnpm migrate:dev` | Create and apply new migration |
| `pnpm db:studio` | Open Prisma Studio |

## API Endpoints

### CEO Context
- `POST /api/ceo-context` - Create CEO Context
- `GET /api/ceo-context` - List CEO Contexts
- `GET /api/ceo-context/:id` - Get CEO Context by ID
- `PUT /api/ceo-context/:id` - Update CEO Context
- `DELETE /api/ceo-context/:id` - Delete CEO Context

### Market Scenario
- `POST /api/market-scenario` - Create Market Scenario
- `GET /api/market-scenario` - List Market Scenarios
- `GET /api/market-scenario/:id` - Get Market Scenario by ID
- `PUT /api/market-scenario/:id` - Update Market Scenario
- `DELETE /api/market-scenario/:id` - Delete Market Scenario

### Strategy Option
- `POST /api/strategy-option` - Create Strategy Option
- `GET /api/strategy-option` - List Strategy Options
- `GET /api/strategy-option/ceo/:ceoContextId` - Get Strategies by CEO Context
- `PUT /api/strategy-option/:id` - Update Strategy Option
- `DELETE /api/strategy-option/:id` - Delete Strategy Option

### Simulation (Game Theory)
- `POST /api/simulation/run` - Run Nash Equilibrium Simulation
- `GET /api/simulation` - List Simulation Results
- `GET /api/simulation/recent` - Get Recent Simulations
- `GET /api/simulation/:id` - Get Simulation Result by ID
- `GET /api/simulation/:id/report` - Get Full Simulation Report

### Health & Self-Healing
- `GET /api/health` - Basic Health Check
- `GET /api/health/detailed` - Detailed Component Health
- `GET /api/health/self-healing` - Self-Healing System Status

## Game Theory Engine

### NashEquilibriumSolver

The core module implements Nash Equilibrium computation for strategic decision support:

```typescript
import { createNashSolver, createPayoffMatrixBuilder } from '@alpha-risk/game-theory';

// Build payoff matrix from strategies
const matrixBuilder = createPayoffMatrixBuilder();
const payoffMatrix = matrixBuilder.build({
  selfStrategies: [...],
  competitorStrategies: [...],
  marketConditions: {...}
});

// Solve for Nash Equilibrium
const solver = createNashSolver();
const result = await solver.solve(payoffMatrix);

// Result includes:
// - equilibrium: Pure/Mixed strategy equilibrium
// - analysis: Strategic interpretation
// - computationMetrics: Performance data
```

### Supported Game Types

- 2-player games (any size)
- Pure strategy equilibrium detection
- Mixed strategy equilibrium computation
- Multiple equilibria identification
- Pareto optimality analysis

## Self-Healing Infrastructure

### Components

1. **Health Monitor** - Periodic health checks for all components
2. **Circuit Breaker** - Prevents cascade failures
3. **Recovery Manager** - Automated recovery with retry strategies
4. **Self-Healing Orchestrator** - Coordinates all self-healing activities

### Usage

```typescript
import { Resilient, Retry, Timeout } from '@alpha-risk/self-healing';

class MyService {
  @Resilient({ maxRetries: 3, circuitThreshold: 5 })
  async riskyOperation() {
    // Automatically protected with circuit breaker and retry
  }

  @Timeout(5000, 'default-value')
  async timedOperation() {
    // Fails after 5 seconds, returns fallback
  }
}
```

## Testing

```bash
# Run all tests
pnpm test

# Run tests with coverage
pnpm test -- --coverage

# Run specific test file
pnpm test -- libs/features/game-theory/src/services/nash-equilibrium-solver.service.spec.ts
```

## OpenAPI Documentation

After starting the API server, access Swagger UI at:

```
http://localhost:4000/api/docs
```

## Environment Variables

Create `.env.local` file:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/alpha_risk?schema=public"
CORS_ORIGIN="http://localhost:3000"
PORT=4000
```

## License

MIT

## Contact

한국인프라연구원(주)
- Email: infrastructure@kakao.com
- Phone: 010-9143-0800
