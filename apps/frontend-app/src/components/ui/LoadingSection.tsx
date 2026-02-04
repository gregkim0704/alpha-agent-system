/**
 * Loading Section Component
 * Server Component - displays loading state for sections
 */

interface LoadingSectionProps {
  title: string;
}

export function LoadingSection({ title }: LoadingSectionProps) {
  return (
    <section className="section">
      <div className="section-header">
        <h2 className="section-title">{title}</h2>
      </div>
      <div className="loading">
        <div className="spinner" />
      </div>
    </section>
  );
}
