import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Goalbeam UI recovery boundary caught error:', error, info);
  }

  private handleRecover = async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      }
    } catch {
      // Ignore cache cleanup errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0b0f17] text-[#f1f5f9] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl border border-slate-400/20 bg-[#131a26] p-6 text-center space-y-4">
            <div className="text-xs font-mono uppercase tracking-widest text-[#38bdf8]">
              GOALBEAM ⚡
            </div>
            <h2 className="text-lg font-bold tracking-tight text-[#f1f5f9]">
              Display Refresh Needed
            </h2>
            <p className="text-xs sm:text-sm text-[#94a3b8] leading-relaxed">
              A recent update or cached script interrupted loading. Tap below to reload the latest workspace cleanly without losing your saved progress.
            </p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#38bdf8] hover:opacity-90 text-[#0b0f17] font-bold text-sm transition-opacity cursor-pointer"
            >
              Reload Website
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
