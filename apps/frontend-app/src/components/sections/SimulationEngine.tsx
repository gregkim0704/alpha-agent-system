'use client';

/**
 * Simulation Engine Section
 * Corresponds to wireframe #simulation-engine
 * Contains Run Simulation button and Payoff Matrix visualization
 */

import { useState } from 'react';

interface SimulationResult {
  id: string;
  equilibrium: {
    equilibriumType: string;
    pureEquilibria: Array<{
      rowStrategyId: string;
      colStrategyId: string;
      rowPayoff: number;
      colPayoff: number;
    }>;
    mixedEquilibrium: {
      expectedRowPayoff: number;
      expectedColPayoff: number;
    } | null;
    stabilityScore: number;
  };
  recommendations: Array<{
    strategyName: string;
    recommendationScore: number;
    rationale: string;
    expectedPayoff: number;
  }>;
  summary: string;
}

export function SimulationEngine() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runSimulation = async () => {
    setRunning(true);
    setError(null);

    try {
      // TODO: Get actual IDs from context/state
      const response = await fetch('/api/simulation/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ceoContextId: 'demo-ceo-id',
          marketScenarioId: 'demo-scenario-id',
          strategyOptionIds: ['strategy-1', 'strategy-2'],
          includesSensitivityAnalysis: true,
        }),
      });

      if (!response.ok) {
        throw new Error('Simulation failed');
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulation failed');
    } finally {
      setRunning(false);
    }
  };

  return (
    <section id="simulation-engine" className="section">
      <div className="section-header">
        <h2 className="section-title">Game Theory Simulation (Nash Equilibrium)</h2>
        <button
          id="run-simulation"
          className="btn btn-primary"
          onClick={runSimulation}
          disabled={running}
        >
          {running ? (
            <>
              <span className="spinner" style={{ width: '1rem', height: '1rem', marginRight: '0.5rem' }} />
              Running Analysis...
            </>
          ) : (
            'Run Strategic Analysis'
          )}
        </button>
      </div>

      <div id="simulation-display">
        {error && (
          <div className="card" style={{ borderColor: '#e53e3e', backgroundColor: '#fff5f5' }}>
            <p style={{ color: '#c53030' }}>Error: {error}</p>
          </div>
        )}

        {!result && !error && (
          <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
            <p style={{ color: '#718096' }}>
              Select market scenario and strategies, then click "Run Strategic Analysis"
              to compute Nash Equilibrium and view the Payoff Matrix visualization.
            </p>
          </div>
        )}

        {result && (
          <div className="grid grid-cols-2">
            {/* Payoff Matrix Visualization */}
            <div className="card">
              <h4 className="card-title">Payoff Matrix</h4>
              <div className="matrix-visualization">
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '2px',
                    backgroundColor: '#e2e8f0',
                    borderRadius: '0.5rem',
                    overflow: 'hidden',
                    marginTop: '1rem',
                  }}
                >
                  <div className="matrix-cell matrix-header">Player / Opponent</div>
                  <div className="matrix-cell matrix-header">Strategy A</div>
                  <div className="matrix-cell matrix-header">Strategy B</div>

                  <div className="matrix-cell matrix-header">Strategy 1</div>
                  <div className="matrix-cell" style={{ backgroundColor: '#c6f6d5' }}>
                    ({result.equilibrium.pureEquilibria[0]?.rowPayoff.toFixed(1) || '0'},
                    {result.equilibrium.pureEquilibria[0]?.colPayoff.toFixed(1) || '0'})
                  </div>
                  <div className="matrix-cell">
                    (0, 0)
                  </div>

                  <div className="matrix-cell matrix-header">Strategy 2</div>
                  <div className="matrix-cell">
                    (0, 0)
                  </div>
                  <div className="matrix-cell">
                    (0, 0)
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '1rem' }}>
                <span className="badge badge-success">
                  {result.equilibrium.equilibriumType.replace('_', ' ')} equilibrium
                </span>
                <span style={{ marginLeft: '0.5rem', color: '#718096', fontSize: '0.875rem' }}>
                  Stability: {(result.equilibrium.stabilityScore * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            {/* Optimal Path */}
            <div className="card">
              <h4 className="card-title">Optimal Strategy Path</h4>
              <div style={{ marginTop: '1rem' }}>
                {result.recommendations.slice(0, 3).map((rec, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '1rem',
                      marginBottom: '0.5rem',
                      backgroundColor: i === 0 ? '#ebf8ff' : '#f7fafc',
                      borderRadius: '0.375rem',
                      borderLeft: i === 0 ? '4px solid #3182ce' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontWeight: 600 }}>
                        {i + 1}. {rec.strategyName}
                      </span>
                      <span className={`badge ${i === 0 ? 'badge-success' : ''}`}>
                        Score: {rec.recommendationScore.toFixed(0)}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.875rem', color: '#718096', marginTop: '0.5rem' }}>
                      Expected Payoff: {rec.expectedPayoff.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
