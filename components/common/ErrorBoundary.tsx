/**
 * ErrorBoundary - React error boundary component
 * 
 * Catches render errors and displays user-friendly error UI
 */

"use client";

import React, { ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: (error: Error) => ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error);
      }

      return (
        <div className="min-h-screen w-full bg-surface flex items-center justify-center p-4">
          <div className="max-w-md w-full space-y-4">
            <div className="text-center">
              <h1 className="font-headline text-3xl font-black uppercase text-on-surface mb-2">
                Algo salió mal
              </h1>
              <p className="font-body text-sm text-outline-variant">
                Ocurrió un error inesperado. Por favor, recarga la página.
              </p>
            </div>
            <div className="bg-surface-container-low p-4 border-l-4 border-red-500">
              <p className="font-mono text-xs text-outline break-all">
                {this.state.error.message}
              </p>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-primary text-on-primary font-headline font-bold uppercase hover:brightness-110 active:scale-95 transition-all"
            >
              Recargar Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
