# ISSUES.md - Open Questions and TODOs

이 문서는 개발 과정에서 발견된 미해결 문제와 추가 확인이 필요한 사항들을 기록합니다.

## Open Questions

### 1. Database Schema

**Issue**: Field type ambiguity for JSONB columns
- **Location**: `libs/shared/db/prisma/schema.prisma`
- **Description**: The following JSONB fields have assumed structures based on spec.md, but exact field requirements need confirmation:
  - `CEOContext.riskTolerance` - Assumed structure: `{ level, maxLossThreshold, volatilityAcceptance }`
  - `CEOContext.availableAssets` - Assumed structure: `{ liquidCapital, creditLine, humanResources, technologyStack }`
  - `MarketScenario.macroeconomicIndicators` - GDP, inflation, interest rates assumed
  - `MarketScenario.competitors` - Array of competitor profiles assumed
- **TODO**: Validate exact field requirements with domain experts
- **Priority**: Medium

### 2. Payoff Calculation Algorithm

**Issue**: Payoff function assumptions
- **Location**: `libs/features/game-theory/src/services/payoff-matrix-builder.service.ts:26-47`
- **Description**: The default payoff calculation uses linear combinations of:
  - Base payoff adjusted for risk
  - Competition penalty
  - Market growth adjustment
  - Regulatory impact
  - Disruption risk
- **TODO**: Review payoff formula with business stakeholders for accuracy
- **Priority**: High

### 3. Nash Equilibrium Solver

**Issue**: Large game performance
- **Location**: `libs/features/game-theory/src/services/nash-equilibrium-solver.service.ts`
- **Description**: Current implementation uses iterative best response for games larger than 2x2. For very large strategy spaces (>10x10), computation time may be significant.
- **TODO**: Consider implementing Lemke-Howson algorithm for better performance
- **Priority**: Low (current use cases are small games)

### 4. Authentication & Authorization

**Issue**: No authentication implemented
- **Location**: `apps/api-app/src/`
- **Description**: Current implementation has no authentication or authorization. All endpoints are publicly accessible.
- **TODO**: Implement JWT-based authentication if multi-tenant access is required
- **Priority**: High (for production deployment)

### 5. Wireframe Route Derivation

**Issue**: Routes derived from wireframe container IDs
- **Location**: `apps/frontend-app/src/app/`
- **Description**: Page routes were derived from wireframe.html section IDs:
  - `#input-ontology` → Domain Ontology Inputs section
  - `#simulation-engine` → Simulation Engine section
  - `#knowledge-asset` → Knowledge Asset section
- **TODO**: Confirm if separate route pages are needed or single-page dashboard is sufficient
- **Priority**: Low

### 6. Self-Healing Configuration

**Issue**: Default thresholds assumed
- **Location**: `libs/infrastructure/self-healing/src/`
- **Description**: Self-healing configuration uses default values:
  - Circuit breaker threshold: 5 failures
  - Reset timeout: 30 seconds
  - Health check interval: 30 seconds
- **TODO**: Tune thresholds based on production monitoring data
- **Priority**: Medium (post-deployment)

### 7. Market Scenario Probability

**Issue**: Probability weight usage unclear
- **Location**: `libs/shared/db/prisma/schema.prisma:39`
- **Description**: `MarketScenario.probabilityWeight` field exists but its exact usage in simulation weighting is not specified.
- **TODO**: Clarify if probability weights should be used for Monte Carlo simulation or weighted averaging
- **Priority**: Medium

### 8. Strategy Risk Profile Calculation

**Issue**: Overall risk score weighting
- **Location**: `apps/api-app/src/modules/strategy-option/strategy-option.service.ts:22-27`
- **Description**: Overall risk score is calculated with assumed weights:
  - Execution risk: 30%
  - Market risk: 30%
  - Financial risk: 25%
  - Regulatory risk: 15%
- **TODO**: Confirm weighting formula with risk management team
- **Priority**: Medium

## Architectural Decisions

### ADR-001: Server vs Client Components

**Decision**: Use Server Components by default, Client Components only for interactive regions
**Rationale**: Better performance, reduced client bundle size, SEO benefits
**Affected Files**: `apps/frontend-app/src/components/`

### ADR-002: Zod as Single Source of Truth

**Decision**: Use Zod schemas for both frontend and backend validation
**Rationale**: End-to-end type safety, single definition, runtime validation
**Affected Files**: `libs/shared/validation/src/`

### ADR-003: JSONB for Ontology Extension

**Decision**: Use PostgreSQL JSONB for flexible schema extension
**Rationale**: Supports "knowledge assetization" requirement from spec.md
**Affected Files**: `libs/shared/db/prisma/schema.prisma`

## TODO Tests

The following test scenarios are marked as TODO and should be implemented:

```typescript
// TODO: Integration test - Full simulation workflow
// TODO: E2E test - CEO Dashboard page load
// TODO: E2E test - Run simulation button click
// TODO: Performance test - Large payoff matrix computation
// TODO: Load test - Concurrent simulation requests
```

## Version History

| Date | Author | Changes |
|------|--------|---------|
| 2024-01-19 | AI Developer Agent | Initial creation |

---

**Note**: This document should be updated as issues are resolved or new questions arise.
