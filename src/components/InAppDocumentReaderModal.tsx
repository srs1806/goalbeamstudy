import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  BookOpen,
  ShieldCheck,
  Printer,
  Copy,
  Check,
  Compass,
  CheckCircle2,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { InAppReaderDocument } from '../data/inAppResourceReader';

interface InAppDocumentReaderModalProps {
  document: InAppReaderDocument | null;
  onClose: () => void;
  onRecordStudyActivity?: () => void;
  onOpenDigrajTest?: () => void;
}

export const InAppDocumentReaderModal: React.FC<InAppDocumentReaderModalProps> = ({
  document: doc,
  onClose,
  onRecordStudyActivity,
  onOpenDigrajTest,
}) => {
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, onClose]);

  if (!doc || typeof window === 'undefined' || typeof window.document === 'undefined') {
    return null;
  }

  const handleCopyNotes = async () => {
    const plain = [
      doc.title,
      doc.subtitle,
      '',
      doc.summary,
      '',
      ...doc.sections.flatMap((sec) => [sec.heading, ...sec.bullets.map((b) => `- ${b}`), '']),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(plain);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl max-h-[90vh] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-[var(--border-color)] bg-[var(--bg-elevated)]">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                <span>In-App CBSE Reader</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                {doc.badge}
              </span>
              {doc.year && (
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  {doc.year}
                </span>
              )}
            </div>
            <h3 className="text-sm sm:text-lg font-extrabold text-[var(--text-primary)] leading-snug break-words">
              {doc.title}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">{doc.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[var(--bg-card)] hover:bg-rose-500/20 text-rose-400 border border-rose-500/80 hover:border-rose-400 transition-colors cursor-pointer shrink-0"
            title="Close Reader (Escape)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Strip */}
        <div className="px-4 py-2.5 border-b border-[var(--border-color)] bg-[var(--bg-card)] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span>{doc.sourceLabel}</span>
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {doc.opensDigrajTest && onOpenDigrajTest && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDigrajTest();
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] text-slate-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer hover:opacity-90"
              >
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>Start DIGRAJ SINGH RAJPUT test</span>
              </button>
            )}

            {doc.officialUrl && /^https?:\/\//i.test(doc.officialUrl) && (
              <a
                href={doc.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onRecordStudyActivity?.()}
                className="px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>Open Official Source</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleCopyNotes}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-blue-400 text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-bold">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Copy Notes</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onRecordStudyActivity?.();
                window.print();
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-emerald-500/65 hover:border-emerald-400 text-xs font-semibold text-emerald-300 flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
            {doc.summary}
          </div>

          {doc.sections.map((sec, sIdx) => (
            <div
              key={sIdx}
              className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2.5"
            >
              <h4 className="text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <span>{sec.heading}</span>
              </h4>
              <ul className="space-y-2 list-disc pl-5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                {sec.bullets.map((bullet, bIdx) => (
                  <li key={bIdx}>{bullet}</li>
                ))}
              </ul>
            </div>
          ))}

          {doc.sampleQuestions && doc.sampleQuestions.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-amber-400">
                High-Yield Board Q&amp;A Walkthrough
              </div>
              {doc.sampleQuestions.map((qa, qIdx) => (
                <div
                  key={qIdx}
                  className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2"
                >
                  <div className="text-[11px] font-bold text-amber-400">
                    Q{qIdx + 1} · {qa.marks}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    {qa.question}
                  </div>
                  <div className="pt-2 border-t border-[var(--border-color)]/60 text-xs sm:text-sm text-emerald-300/95 whitespace-pre-line leading-relaxed">
                    <span className="font-bold text-emerald-400">Model Answer: </span>
                    {qa.answer}
                  </div>
                </div>
              ))}
            </div>
          )}

          {doc.markingTips && doc.markingTips.length > 0 && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/35 space-y-2">
              <div className="text-xs font-extrabold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>CBSE Marking Scheme Tips</span>
              </div>
              <ul className="space-y-1.5 list-disc pl-5 text-xs text-[var(--text-secondary)] leading-relaxed">
                {doc.markingTips.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>,
    window.document.body
  );
};
