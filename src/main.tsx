import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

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

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Erreur inattendue' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center p-6 bg-[#FAF7F2] text-[#1C1917]">
          <div className="max-w-md w-full rounded-3xl border border-[#E7E2D8] bg-white p-6 space-y-4 text-center">
            <h1 className="font-display text-2xl font-bold">Oups, un neurone a glissé !</h1>
            <p className="text-sm text-[#57534E]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('professeur_kawa_save_v1');
                window.location.reload();
              }}
              className="w-full min-h-[48px] rounded-2xl bg-[#E14D3B] text-white font-semibold text-sm"
            >
              Recharger le carnet
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
