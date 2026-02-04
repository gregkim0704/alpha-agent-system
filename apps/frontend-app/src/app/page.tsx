/**
 * CEO Dashboard - Main Page
 * Server Component with Client Component islands
 * Structure derived from wireframe.html
 */

import { Suspense } from 'react';
import { DomainOntologyInputs } from '@/components/sections/DomainOntologyInputs';
import { SimulationEngine } from '@/components/sections/SimulationEngine';
import { KnowledgeAsset } from '@/components/sections/KnowledgeAsset';
import { LoadingSection } from '@/components/ui/LoadingSection';

export default function CEODashboard() {
  return (
    <div className="dashboard">
      {/* Section: Domain Ontology Inputs */}
      <Suspense fallback={<LoadingSection title="Domain Ontology Inputs" />}>
        <DomainOntologyInputs />
      </Suspense>

      {/* Section: Game Theory Simulation (Nash Equilibrium) */}
      <Suspense fallback={<LoadingSection title="Game Theory Simulation" />}>
        <SimulationEngine />
      </Suspense>

      {/* Section: Decision Insights & Assetization */}
      <Suspense fallback={<LoadingSection title="Decision Insights" />}>
        <KnowledgeAsset />
      </Suspense>
    </div>
  );
}
