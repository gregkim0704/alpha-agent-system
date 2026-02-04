# Project: Alpha-Risk Strategy Simulator

## 1. Service Objective
- CEO의 신규 사업 진출 의사결정을 지원하기 위해 시장 경쟁 시나리오별 리스크와 기대 수익을 게임이론 기반으로 시뮬레이션하는 시스템 구축.

## 2. Domain Ontology
- **Entities**: 
  - `CEO_Context`: 의사결정 주체의 성향 및 가용 자산
  - `Market_Scenario`: 거시 경제 및 경쟁사 동향 데이터
  - `Strategy_Option`: 선택 가능한 경영 전략 집합
  - `Simulation_Result`: 게임이론 적용 후 도출된 최적해
- **Relations**:
  - `CEO_Context` *defines* `Strategy_Option`
  - `Market_Scenario` *impacts* `Simulation_Result`
  - `Strategy_Option` *undergoes* `Simulation`

## 3. Technical Requirements
- **Structure**: Nx Monorepo (Next.js + NestJS)
- **Database**: PostgreSQL (Prisma) - '지식 자산화'를 위해 JSONB 타입을 활용한 온톨로지 확장 지원
- **Validation**: Zod (End-to-End Type Safety)
- **Principle**: Strict SOLID Implementation & Self-Documenting Code

## 4. Strategic Logic
- **Game Theory Engine**: 하위 모듈로 `NashEquilibriumSolver`를 구현할 것. 
- 각 전략 옵션에 대해 보수 행렬(Payoff Matrix)을 생성하고 최적의 평형점을 도출하여 보고서 형태로 제공.