import React, { Suspense, lazy } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.tsx';
import { SessionProvider } from './components/session/SessionContext.tsx';
import { PersistenceProvider } from './storage/PersistenceContext.tsx';
import { buttonClasses } from './components/ui/Button.tsx';
import { LoadingState } from './components/ui/LoadingState.tsx';

const BeecrowdDetailPage = lazy(() =>
  import('./pages/BeecrowdDetailPage.tsx').then((m) => ({ default: m.BeecrowdDetailPage })),
);
const BeecrowdListPage = lazy(() =>
  import('./pages/BeecrowdListPage.tsx').then((m) => ({ default: m.BeecrowdListPage })),
);
const DomainPage = lazy(() =>
  import('./pages/DomainPage.tsx').then((m) => ({ default: m.DomainPage })),
);
const GlossaryPage = lazy(() =>
  import('./pages/GlossaryPage.tsx').then((m) => ({ default: m.GlossaryPage })),
);
const HomePage = lazy(() =>
  import('./pages/HomePage.tsx').then((m) => ({ default: m.HomePage })),
);
const LabPage = lazy(() =>
  import('./pages/LabPage.tsx').then((m) => ({ default: m.LabPage })),
);
const LessonPage = lazy(() =>
  import('./pages/LessonPage.tsx').then((m) => ({ default: m.LessonPage })),
);
const MethodPage = lazy(() =>
  import('./pages/MethodPage.tsx').then((m) => ({ default: m.MethodPage })),
);
const ReviewPage = lazy(() =>
  import('./pages/ReviewPage.tsx').then((m) => ({ default: m.ReviewPage })),
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage.tsx').then((m) => ({ default: m.SettingsPage })),
);
const SprintBossPage = lazy(() =>
  import('./pages/SprintBossPage.tsx').then((m) => ({ default: m.SprintBossPage })),
);
const TrainingPage = lazy(() =>
  import('./pages/TrainingPage.tsx').then((m) => ({ default: m.TrainingPage })),
);
const TrailsPage = lazy(() =>
  import('./pages/TrailsPage.tsx').then((m) => ({ default: m.TrailsPage })),
);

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
              className={buttonClasses({ variant: 'primary' })}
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
              <Suspense
                fallback={
                  <LoadingState label="Carregando página..." />
                }
              >
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/trilhas" element={<TrailsPage />} />
                  <Route path="/licao/:id" element={<LessonPage />} />
                  <Route path="/sprint/:sprintId/boss" element={<SprintBossPage />} />
                  <Route path="/beecrowd" element={<BeecrowdListPage />} />
                  <Route path="/beecrowd/:id" element={<BeecrowdDetailPage />} />
                  <Route path="/lab" element={<LabPage />} />
                  <Route path="/treino" element={<TrainingPage />} />
                  <Route path="/revisao" element={<ReviewPage />} />
                  <Route path="/glossario" element={<GlossaryPage />} />
                  <Route path="/metodo" element={<MethodPage />} />
                  <Route path="/dominio" element={<DomainPage />} />
                  <Route path="/config" element={<SettingsPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </AppShell>
          </SessionProvider>
        </PersistenceProvider>
      </HashRouter>
    </AppErrorBoundary>
  );
}

export default App;
