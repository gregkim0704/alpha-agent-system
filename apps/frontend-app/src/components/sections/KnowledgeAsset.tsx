/**
 * Knowledge Asset Section
 * Corresponds to wireframe #knowledge-asset
 * Contains Decision Insights and Strategic Recommendation Report
 */

import { ReportOutput } from './ReportOutput';

export function KnowledgeAsset() {
  return (
    <section id="knowledge-asset" className="section">
      <div className="section-header">
        <h2 className="section-title">Decision Insights &amp; Assetization</h2>
      </div>

      <ReportOutput />
    </section>
  );
}
