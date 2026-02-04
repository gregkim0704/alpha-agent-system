'use client';

/**
 * Report Output Component
 * Displays strategic recommendation report
 */

import { useState, useEffect } from 'react';

interface SimulationSummary {
  id: string;
  summary: string;
  createdAt: string;
  ceoContext?: { name: string };
  marketScenario?: { name: string };
}

export function ReportOutput() {
  const [recentSimulations, setRecentSimulations] = useState<SimulationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecentSimulations();
  }, []);

  const loadRecentSimulations = async () => {
    try {
      const res = await fetch('/api/simulation/recent?limit=5');
      const data = await res.json();
      setRecentSimulations(data || []);
    } catch (error) {
      console.error('Failed to load simulations:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="report-output">
      <div className="grid grid-cols-3">
        {/* Recent Analyses */}
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <h4 className="card-title">Strategic Recommendation Reports</h4>

          {loading ? (
            <div className="loading">
              <div className="spinner" />
            </div>
          ) : recentSimulations.length === 0 ? (
            <p style={{ color: '#718096', textAlign: 'center', padding: '2rem' }}>
              No simulation reports yet. Run a strategic analysis to generate insights.
            </p>
          ) : (
            <div className="table-container" style={{ marginTop: '1rem' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>CEO Context</th>
                    <th>Market Scenario</th>
                    <th>Summary</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSimulations.map((sim) => (
                    <tr key={sim.id}>
                      <td>{new Date(sim.createdAt).toLocaleDateString('ko-KR')}</td>
                      <td>{sim.ceoContext?.name || '-'}</td>
                      <td>{sim.marketScenario?.name || '-'}</td>
                      <td style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {sim.summary?.substring(0, 100)}...
                      </td>
                      <td>
                        <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
                          View Report
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Stats */}
        <div className="card">
          <h4 className="card-title">Knowledge Dashboard</h4>

          <div style={{ marginTop: '1rem' }}>
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '2rem', fontWeight: '700', color: '#3182ce' }}>
                {recentSimulations.length}
              </div>
              <div style={{ color: '#718096', fontSize: '0.875rem' }}>
                Total Analyses
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '2rem', fontWeight: '700', color: '#38a169' }}>
                -
              </div>
              <div style={{ color: '#718096', fontSize: '0.875rem' }}>
                Avg. Confidence Score
              </div>
            </div>

            <div>
              <div style={{ fontSize: '2rem', fontWeight: '700', color: '#805ad5' }}>
                -
              </div>
              <div style={{ color: '#718096', fontSize: '0.875rem' }}>
                Strategies Analyzed
              </div>
            </div>
          </div>

          <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
            <button className="btn btn-success" style={{ width: '100%' }}>
              Export All Reports
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
