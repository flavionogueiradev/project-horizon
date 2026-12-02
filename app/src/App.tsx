import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.tsx';
import { SessionProvider } from './components/session/SessionContext.tsx';
import { BeecrowdDetailPage } from './pages/BeecrowdDetailPage.tsx';
import { BeecrowdListPage } from './pages/BeecrowdListPage.tsx';
import { DomainPage } from './pages/DomainPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LessonPage } from './pages/LessonPage.tsx';
import { ReviewPage } from './pages/ReviewPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { SprintBossPage } from './pages/SprintBossPage.tsx';
import { TrailsPage } from './pages/TrailsPage.tsx';
import { PersistenceProvider } from './storage/PersistenceContext.tsx';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Erro inesperado na interface.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
          <div className="max-w-md rounded-[var(--radius-lg)] border border-[var(--sem-coral-border)] bg-[var(--bg-surface)] p-5 space-y-3">
            <h1 className="text-base font-bold text-[var(--sem-coral-text)]">
              Ops! Algo falhou nesta tela
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-3.5 py-2 text-xs font-semibold text-white"
            >
              Recarregar Aplicação
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  return (
    <AppErrorBoundary>
      <HashRouter>
        <PersistenceProvider>
          <SessionProvider>
            <AppShell>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/trilhas" element={<TrailsPage />} />
                <Route path="/licao/:id" element={<LessonPage />} />
                <Route path="/sprint/:sprintId/boss" element={<SprintBossPage />} />
                <Route path="/beecrowd" element={<BeecrowdListPage />} />
                <Route path="/beecrowd/:id" element={<BeecrowdDetailPage />} />
                <Route path="/revisao" element={<ReviewPage />} />
                <Route path="/dominio" element={<DomainPage />} />
                <Route path="/config" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AppShell>
          </SessionProvider>
        </PersistenceProvider>
      </HashRouter>
    </AppErrorBoundary>
  );
}

export default App;
