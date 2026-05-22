import React from "react";

type InlineErrorBoundaryProps = {
  children: React.ReactNode;
  fallback?: React.ReactNode;
};

type InlineErrorBoundaryState = {
  hasError: boolean;
  error?: Error;
};

export class InlineErrorBoundary extends React.Component<
  InlineErrorBoundaryProps,
  InlineErrorBoundaryState
> {
  state: InlineErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(error: Error): InlineErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error) {
    // Keep logs concise; avoids leaking user data.
    console.error("Inline UI crashed:", error);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      this.props.fallback ?? (
        <div className="rounded-xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm font-medium text-foreground">This section failed to load.</p>
          <p className="mt-1 text-xs text-muted-foreground">Try again, or refresh the page.</p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="mt-3 inline-flex items-center justify-center rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
          >
            Retry
          </button>
          {this.state.error?.message ? (
            <pre className="mt-3 whitespace-pre-wrap rounded-md bg-muted p-2 text-[11px] text-foreground">
              {this.state.error.message}
            </pre>
          ) : null}
        </div>
      )
    );
  }
}
