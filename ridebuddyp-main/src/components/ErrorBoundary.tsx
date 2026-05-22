import React from "react";

type Props = {
  children: React.ReactNode;
};

type State = {
  hasError: boolean;
  error?: Error;
};

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Keep logs concise; avoids leaking user data.
    // This is mainly to identify which component triggers the crash.
    console.error("UI crashed:", error);
    console.error("Component stack:", info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-xl border border-border bg-card p-6 shadow-card">
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The page crashed while rendering. Please refresh once. If it keeps happening, send the console message
            that starts with “A context consumer was rendered…” so I can pinpoint the exact component.
          </p>
          <div className="mt-4 flex gap-3">
            <button
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
              onClick={() => window.location.reload()}
            >
              Refresh
            </button>
            <button
              className="inline-flex items-center justify-center rounded-md border border-border bg-background px-4 py-2 text-sm font-medium"
              onClick={() => (window.location.href = "/")}
            >
              Go Home
            </button>
          </div>
          {this.state.error?.message ? (
            <pre className="mt-4 whitespace-pre-wrap rounded-md bg-muted p-3 text-xs text-foreground">
              {this.state.error.message}
            </pre>
          ) : null}
        </div>
      </div>
    );
  }
}
