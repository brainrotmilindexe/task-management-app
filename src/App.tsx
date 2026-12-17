import { Component, lazy, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AlertTriangle, CheckSquare } from 'lucide-react';
import { AppProvider, useApp } from './store/AppContext';
import { AppShell } from './components/Layout';
import { applyTheme } from './themes';
import { Button } from './components/ui';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Tasks = lazy(() => import('./pages/Tasks'));
const Projects = lazy(() => import('./pages/Projects'));
const CalendarPage = lazy(() => import('./pages/Calendar'));
const Planner = lazy(() => import('./pages/Planner'));
const Focus = lazy(() => import('./pages/Focus'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Notes = lazy(() => import('./pages/Notes'));
const Settings = lazy(() => import('./pages/Settings'));

function ThemeSync() {
  const { prefs, loaded } = useApp();

  useEffect(() => {
    if (!loaded) return;
    applyTheme(prefs.theme, prefs.accent);
  }, [loaded, prefs.theme, prefs.accent]);

  useEffect(() => {
    if (prefs.theme !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system', prefs.accent);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [prefs.theme, prefs.accent]);

  return null;
}

function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm text-center" role="status" aria-live="polite">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-sm">
          <CheckSquare size={24} strokeWidth={2.5} aria-hidden="true" />
        </div>
        <p className="font-display text-lg font-bold text-ink">Task Management App</p>
        <p className="mt-1 text-sm text-muted">Opening your local workspace…</p>
        <div className="mx-auto mt-5 max-w-[220px] space-y-2">
          <div className="skeleton h-3 w-full" />
          <div className="skeleton mx-auto h-3 w-3/4" />
        </div>
      </div>
    </div>
  );
}

function LoadErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="card w-full max-w-md p-6 text-center" role="alert">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-error-soft text-error">
          <AlertTriangle size={22} aria-hidden="true" />
        </div>
        <h1 className="font-display text-lg font-bold text-ink">Local storage is unavailable</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          This app keeps your tasks in this browser with IndexedDB. The database could not be opened, so your data cannot
          be loaded or saved right now.
        </p>
        <p className="mt-2 rounded-lg bg-elevated px-3 py-2 text-xs text-muted">{message}</p>
        <p className="mt-3 text-xs text-muted">
          Check that your browser allows site data for this page (private windows and strict privacy settings can block
          it), then try again.
        </p>
        <Button className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Dashboard />} />
        <Route path="tasks" element={<Navigate to="/tasks/all" replace />} />
        <Route path="tasks/:view" element={<Tasks />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:projectId" element={<Projects />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="planner" element={<Planner />} />
        <Route path="focus" element={<Focus />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="notes" element={<Notes />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function Bootstrap() {
  const { loaded, loadError, retryLoad } = useApp();

  if (loadError) return <LoadErrorScreen message={loadError} onRetry={retryLoad} />;
  if (!loaded) return <Splash />;

  return (
    <>
      <ThemeSync />
      <AppRoutes />
    </>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unexpected application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-bg px-4">
          <div className="card w-full max-w-md p-6 text-center" role="alert">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-error-soft text-error">
              <AlertTriangle size={22} aria-hidden="true" />
            </div>
            <h1 className="font-display text-lg font-bold text-ink">Something went wrong</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              An unexpected error stopped this page from showing. Your saved data is still on this device. Reload the app
              to continue.
            </p>
            <Button className="mt-4" onClick={() => window.location.reload()}>
              Reload the app
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppProvider>
          <Bootstrap />
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
