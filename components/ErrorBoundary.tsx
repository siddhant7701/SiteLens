'use client';
import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  section?: string;
}
interface State {
  error: Error | null;
}

// Catches render errors in any dashboard section so one failing panel never
// blanks the whole page — the user sees what broke instead of a white screen.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidUpdate(prev: Props) {
    // Reset when switching sections.
    if (prev.section !== this.props.section && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="panel p-6">
          <h3 className="font-semibold text-red-500 mb-1">This section hit an error</h3>
          <p className="text-sm muted mb-3">
            The data loaded fine — only this view failed to render. Other sections still work.
          </p>
          <pre className="text-xs panel-soft p-3 overflow-auto rounded-lg text-red-400">
            {this.state.error.message}
          </pre>
          <button
            onClick={() => this.setState({ error: null })}
            className="mt-3 panel px-3 py-1.5 rounded-lg text-sm"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
