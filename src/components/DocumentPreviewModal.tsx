import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, ExternalLink, Maximize2, Minimize2, X, FileText, Layers } from 'lucide-react';

export interface DocumentPreviewTarget {
  title: string;
  subtitle?: string;
  badge?: string;
  url: string;
  fileType: 'pdf' | 'html';
  downloadFilename?: string;
}

interface DocumentPreviewModalProps {
  doc: DocumentPreviewTarget | null;
  onClose: () => void;
}

/**
 * Single unified in-app viewer for local PDF guides and interactive HTML study decks.
 * Syncs dark/light mode into same-origin interactive HTML decks (e.g. Character Sketches).
 */
export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({ doc, onClose }) => {
  const [isMaximized, setIsMaximized] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!doc) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [doc, onClose]);

  const syncIframeTheme = () => {
    if (!doc || doc.fileType !== 'html') return;
    try {
      const iframeDoc = iframeRef.current?.contentDocument;
      if (!iframeDoc?.documentElement) return;
      const appIsLight = document.documentElement.classList.contains('theme-light');
      iframeDoc.documentElement.setAttribute('data-theme', appIsLight ? 'light' : 'dark');
    } catch {
      // ignore cross-origin restrictions if any
    }
  };

  if (!doc) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
      data-overlay-open="true"
      className="fixed inset-0 z-[10050] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className={`flex flex-col bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden transition-all duration-200 ${
          isMaximized
            ? 'w-full h-full max-w-[1600px] max-h-[100dvh] rounded-xl sm:rounded-2xl'
            : 'w-full h-[86dvh] max-w-5xl rounded-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-3 sm:px-4 py-2.5 border-b border-[var(--border-color)] bg-[var(--bg-elevated)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/35 flex items-center justify-center text-[var(--accent-primary)] shrink-0">
              {doc.fileType === 'html' ? (
                <Layers className="w-4 h-4" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
                  {doc.title}
                </h3>
                {doc.badge && (
                  <span className="hidden sm:inline-flex text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)] shrink-0">
                    {doc.badge}
                  </span>
                )}
              </div>
              {doc.subtitle && (
                <p className="text-[11px] text-[var(--text-muted)] truncate">{doc.subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-color)] text-[11px] font-bold text-[var(--text-primary)] inline-flex items-center gap-1 transition-colors"
              title="Open in new tab"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Open Tab</span>
            </a>
            {doc.fileType === 'pdf' && (
              <a
                href={doc.url}
                download={doc.downloadFilename || true}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--accent-primary)] text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 hover:opacity-90 transition-opacity"
                title="Download PDF"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">Download</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setIsMaximized((m) => !m)}
              className="hidden sm:inline-flex p-1.5 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
              title={isMaximized ? 'Compact view' : 'Expand view'}
              aria-label={isMaximized ? 'Compact view' : 'Expand view'}
            >
              {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[var(--bg-card)] hover:bg-rose-500/15 border border-[var(--border-color)] hover:border-rose-500/40 text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer transition-colors"
              title="Close viewer"
              aria-label="Close viewer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 bg-[var(--bg-surface)] relative">
          <iframe
            ref={iframeRef}
            src={doc.url}
            title={doc.title}
            onLoad={syncIframeTheme}
            className="w-full h-full border-0"
            allow="fullscreen"
          />
        </div>
      </div>
    </div>,
    document.body
  );
};
