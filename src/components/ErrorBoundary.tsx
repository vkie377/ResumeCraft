import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Something went wrong while displaying the app.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed && parsed.operationType && parsed.error) {
        readable = `Could not complete ${parsed.operationType} request: ${parsed.error}`;
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error is already captured in state and logged at source.
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-line bg-surface p-8">
          <h1 className="font-display text-2xl font-normal text-ink tracking-tight">
            Unable to load ResumeCraft
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 h-10 px-5 bg-sage text-white text-sm font-medium hover:bg-sage-hover rc-transition"
          >
            Reload page
          </button>
        </div>
      </div>
    );
  }
}
