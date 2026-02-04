'use client';

/**
 * Strategy Options Input Component
 * Client Component - handles strategy selection
 */

import { useState } from 'react';

interface StrategyOption {
  id: string;
  name: string;
  strategyType: string;
  isActive: boolean;
}

export function StrategyOptionsInput() {
  const [strategies, setStrategies] = useState<StrategyOption[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  const loadStrategies = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/strategy-option');
      const data = await res.json();
      setStrategies(data.data || []);
    } catch (error) {
      console.error('Failed to load strategies:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleStrategy = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      market_entry: '#3182ce',
      expansion: '#38a169',
      diversification: '#d69e2e',
      consolidation: '#805ad5',
      innovation: '#e53e3e',
    };
    return colors[type] || '#718096';
  };

  return (
    <div id="strategy-options" className="card">
      <h3 className="card-title">Strategic Option Set</h3>

      <div className="form-group">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="form-label">Available Strategies</span>
          <button
            className="btn btn-secondary"
            onClick={loadStrategies}
            disabled={loading}
            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
          >
            {loading ? 'Loading...' : 'Load'}
          </button>
        </div>
      </div>

      <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
        {strategies.length === 0 ? (
          <p style={{ color: '#718096', textAlign: 'center', padding: '1rem' }}>
            Click "Load" to fetch available strategies
          </p>
        ) : (
          strategies.map((strategy) => (
            <div
              key={strategy.id}
              onClick={() => toggleStrategy(strategy.id)}
              style={{
                padding: '0.75rem',
                marginBottom: '0.5rem',
                borderRadius: '0.375rem',
                border: selectedIds.has(strategy.id)
                  ? '2px solid #3182ce'
                  : '1px solid #e2e8f0',
                cursor: 'pointer',
                backgroundColor: selectedIds.has(strategy.id) ? '#ebf8ff' : 'white',
                transition: 'all 0.2s',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 500 }}>{strategy.name}</span>
                <span
                  className="badge"
                  style={{
                    backgroundColor: getTypeColor(strategy.strategyType),
                    color: 'white',
                  }}
                >
                  {strategy.strategyType.replace('_', ' ')}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#718096' }}>
        Selected: {selectedIds.size} strategies (minimum 2 required)
      </div>

      <div className="form-group" style={{ marginTop: '1rem' }}>
        <button className="btn btn-primary" style={{ width: '100%' }}>
          + Create New Strategy
        </button>
      </div>
    </div>
  );
}
