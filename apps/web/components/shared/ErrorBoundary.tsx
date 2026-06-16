"use client";

import { Component, type ReactNode } from "react";
import Link from "next/link";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: object) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: object) {
    if (typeof window !== "undefined") {
      import("@sentry/nextjs").then((Sentry) => {
        Sentry.captureException(error, { extra: errorInfo as Record<string, unknown> });
      }).catch(() => {});
    }
    this.props.onError?.(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="empty-state" role="alert">
          <div className="empty-state-icon">⚠️</div>
          <h2 className="text-lg font-bold mb-2">حدث خطأ غير متوقع</h2>
          <p className="empty-state-text">نعتذر، حدث خطأ أثناء تحميل هذه الصفحة. يرجى المحاولة مرة أخرى.</p>
          <div className="empty-state-action flex gap-3">
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="btn btn-primary"
            >
              إعادة المحاولة
            </button>
            <Link href="/" className="btn btn-secondary">
              العودة للرئيسية
            </Link>
          </div>
          {process.env.NODE_ENV === "development" && this.state.error && (
            <pre className="mt-4 p-4 bg-surface-container rounded-lg text-xs text-left max-w-full overflow-auto" dir="ltr">
              {this.state.error.message}
              {"\n"}
              {this.state.error.stack}
            </pre>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export function withErrorBoundary<P extends object>(Component: React.ComponentType<P>, fallback?: ReactNode) {
  return function WithErrorBoundary(props: P) {
    return (
      <ErrorBoundary fallback={fallback}>
        <Component {...props} />
      </ErrorBoundary>
    );
  };
}
