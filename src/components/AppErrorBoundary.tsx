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
    let message = error?.message || 'Unexpected rendering error';
    try {
      const parsed = JSON.parse(message);
      if (parsed && typeof parsed.error === 'string') {
        message = `Cloud sync (${parsed.operationType || 'operation'}): ${parsed.error}`;
      }
    } catch {
      // Standard error message
    }
    return {
      hasError: true,
      errorMessage: message,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Goalbeam UI recovery boundary caught error:', error, info);
    const msg = String(error?.message || '');
    const isStaleBundleMismatch =
      msg.includes("reading 'useState'") ||
      msg.includes("reading 'useEffect'") ||
      msg.includes("reading 'useRef'") ||
      msg.includes('Invalid hook call') ||
      msg.includes('dynamically imported module');

    if (isStaleBundleMismatch) {
      try {
        const key = 'goalbeam_hook_recover';
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          window.location.reload();
        }
      } catch {
        // Ignore sessionStorage restrictions
      }
    }
  }

  private handleSimpleReload = () => {
    window.location.reload();
  };

  private handleHardResetCache = async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          regs.map((r) =>
            import.meta.env.PROD ? r.update().catch(() => {}) : r.unregister().catch(() => false)
          )
        );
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
              Page Load Interrupted
            </h2>
            <p className="text-xs sm:text-sm text-[#94a3b8] leading-relaxed">
              Your connection may have dipped while opening this section. Your saved study progress and offline cache are safe—tap below to try again.
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={this.handleSimpleReload}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#38bdf8] hover:opacity-90 text-[#0b0f17] font-bold text-sm transition-opacity cursor-pointer"
              >
                Retry Section
              </button>
              <button
                type="button"
                onClick={this.handleHardResetCache}
                className="w-full min-h-[40px] py-2 px-4 rounded-xl border border-slate-600/60 hover:border-slate-400 text-[#cbd5e1] font-semibold text-xs transition-colors cursor-pointer"
              >
                Clear App Cache &amp; Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
