'use client';

/**
 * Market Scenario Input Component
 * Client Component - handles form interactions
 */

import { useState } from 'react';

interface MarketScenario {
  id: string;
  name: string;
  description: string;
  probabilityWeight: number;
}

export function MarketScenarioInput() {
  const [scenarios, setScenarios] = useState<MarketScenario[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const loadScenarios = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/market-scenario');
      const data = await res.json();
      setScenarios(data.data || []);
    } catch (error) {
      console.error('Failed to load scenarios:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="market-scenario-input" className="card">
      <h3 className="card-title">Market Scenario Context</h3>

      <div className="form-group">
        <label className="form-label">Select Market Scenario</label>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <select
            className="form-select"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            disabled={loading}
          >
            <option value="">-- Select Scenario --</option>
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} (Prob: {(s.probabilityWeight * 100).toFixed(0)}%)
              </option>
            ))}
          </select>
          <button
            className="btn btn-secondary"
            onClick={loadScenarios}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </div>

      {selectedId && (
        <div className="scenario-preview">
          <p className="text-muted">
            {scenarios.find((s) => s.id === selectedId)?.description}
          </p>
        </div>
      )}

      <div className="form-group" style={{ marginTop: '1rem' }}>
        <button className="btn btn-primary" style={{ width: '100%' }}>
          + Create New Scenario
        </button>
      </div>
    </div>
  );
}
