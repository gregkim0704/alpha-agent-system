/**
 * Domain Ontology Inputs Section
 * Corresponds to wireframe #input-ontology
 * Contains Market Scenario and Strategy Options inputs
 */

import { MarketScenarioInput } from './MarketScenarioInput';
import { StrategyOptionsInput } from './StrategyOptionsInput';

export function DomainOntologyInputs() {
  return (
    <section id="input-ontology" className="section">
      <div className="section-header">
        <h2 className="section-title">Domain Ontology Inputs</h2>
      </div>

      <div className="grid grid-cols-2">
        {/* Market Scenario Context - wireframe #market-scenario-input */}
        <MarketScenarioInput />

        {/* Strategic Option Set - wireframe #strategy-options */}
        <StrategyOptionsInput />
      </div>
    </section>
  );
}
