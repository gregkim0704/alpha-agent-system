/**
 * Root Layout - Alpha-Risk Strategy Simulator
 * Server Component - No client-side hydration needed
 */

import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Alpha-Risk Strategy Simulator',
  description: 'CEO Decision Support System using Game Theory-based Risk Simulation',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>
        <div className="app-container">
          <header className="app-header">
            <h1>Alpha-Risk Strategy Simulator</h1>
            <p>Strategic Autonomous Agency Based on Game Theory</p>
          </header>

          <main className="app-main">{children}</main>

          <footer className="app-footer">
            <p>한국인프라연구원(주), infrastructure@kakao.com, 010-9143-0800</p>
          </footer>
        </div>
      </body>
    </html>
  );
}
