import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Feather,
  FileText,
  Layers,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  ALL_POETIC_DEVICE_NAMES,
  ENGLISH_ASSETS,
  FIRST_FLIGHT_POETIC_DEVICES,
} from '../data/englishStudyPack';
import type { DocumentPreviewTarget } from './DocumentPreviewModal';
import { InfoTooltip } from './InfoTooltip';

interface EnglishStudyHubProps {
  onOpenPreview: (doc: DocumentPreviewTarget) => void;
}

export const EnglishStudyHub: React.FC<EnglishStudyHubProps> = ({ onOpenPreview }) => {
  const [showPoemsPanel, setShowPoemsPanel] = useState(true);
  const [selectedPoemId, setSelectedPoemId] = useState<string>(FIRST_FLIGHT_POETIC_DEVICES[0].id);
  const [poemSearch, setPoemSearch] = useState('');
  const [deviceFilter, setDeviceFilter] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedPoem = useMemo(
    () =>
      FIRST_FLIGHT_POETIC_DEVICES.find((p) => p.id === selectedPoemId) ||
      FIRST_FLIGHT_POETIC_DEVICES[0],
    [selectedPoemId]
  );

  const filteredDevices = useMemo(() => {
    const q = poemSearch.trim().toLowerCase();
    return selectedPoem.devices.filter((d) => {
      if (deviceFilter !== 'all' && d.device !== deviceFilter) return false;
      if (!q) return true;
      return (
        d.device.toLowerCase().includes(q) ||
        d.example.toLowerCase().includes(q) ||
        d.explanation.toLowerCase().includes(q)
      );
    });
  }, [selectedPoem, poemSearch, deviceFilter]);

  const matchingPoems = useMemo(() => {
    const q = poemSearch.trim().toLowerCase();
    return FIRST_FLIGHT_POETIC_DEVICES.filter((p) => {
      const matchesDevice =
        deviceFilter === 'all' || p.devices.some((d) => d.device === deviceFilter);
      if (!matchesDevice) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.poet.toLowerCase().includes(q) ||
        p.toneLabel.toLowerCase().includes(q) ||
        p.devices.some(
          (d) =>
            d.device.toLowerCase().includes(q) ||
            d.example.toLowerCase().includes(q) ||
            d.explanation.toLowerCase().includes(q)
        )
      );
    });
  }, [poemSearch, deviceFilter]);

  const copyPoemSummary = () => {
    const lines = [
      `${selectedPoem.number}. ${selectedPoem.title} — ${selectedPoem.poet}`,
      `Rhyme Scheme: ${selectedPoem.rhymeScheme}`,
      `Tone: ${selectedPoem.toneLabel} — ${selectedPoem.toneDescription}`,
      '',
      ...selectedPoem.devices.map((d) => `• ${d.device}: ${d.example} — ${d.explanation}`),
    ];
    navigator.clipboard?.writeText(lines.join('\n')).then(() => {
      setCopiedId(selectedPoem.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    });
  };

  return (
    <div className="space-y-4">
      {/* Top English Mastery Pack Launch Cards */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
              English Class 10 Mastery Vault
            </h3>
            <InfoTooltip
              text="Instant in-app access to the 73-slide Character Sketches deck, Complete Grammar Guide PDF, Reading/Writing Notes PDF, and all 10 First Flight Poems' Poetic Devices & Tone."
              label="English Mastery Vault info"
            />
          </div>
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
            Opens directly inside Goalbeam
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {ENGLISH_ASSETS.map((asset) => {
            const isHtml = asset.fileType === 'html';
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() =>
                  onOpenPreview({
                    title: asset.title,
                    subtitle: asset.subtitle,
                    badge: asset.badge,
                    url: asset.url,
                    fileType: asset.fileType,
                    downloadFilename:
                      asset.fileType === 'pdf' ? `${asset.id}.pdf` : undefined,
                  })
                }
                className="group text-left rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-color)] hover:border-[var(--accent-primary)]/70 p-3.5 flex flex-col gap-2 cursor-pointer transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                    {isHtml ? (
                      <Layers className="w-4 h-4" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)]">
                    {asset.badge}
                  </span>
                </div>
                <div className="space-y-1 flex-1">
                  <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] leading-snug transition-colors">
                    {asset.title}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed line-clamp-3">
                    {asset.description}
                  </p>
                </div>
                <div className="text-[10px] font-bold text-[var(--text-muted)] pt-1 border-t border-[var(--border-color)]/60 flex items-center justify-between gap-1">
                  <span className="truncate">{asset.metaLabel}</span>
                  <span className="text-[var(--accent-primary)] shrink-0">Open →</span>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowPoemsPanel((v) => !v)}
            className={`group text-left rounded-xl border p-3.5 flex flex-col gap-2 cursor-pointer transition-all ${
              showPoemsPanel
                ? 'bg-[var(--accent-primary)]/10 border-[var(--accent-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-color)] hover:border-[var(--accent-primary)]/70'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                <Feather className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-amber-400">
                10 Poems
              </span>
            </div>
            <div className="space-y-1 flex-1">
              <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] leading-snug transition-colors">
                First Flight Poetic Devices &amp; Tone
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Complete poem-wise revision deck with exact extract examples, simple meanings, rhyme schemes, and tone analysis.
              </p>
            </div>
            <div className="text-[10px] font-bold text-[var(--text-muted)] pt-1 border-t border-[var(--border-color)]/60 flex items-center justify-between gap-1">
              <span>Search &amp; Device Filter</span>
              <span className="text-[var(--accent-primary)] shrink-0">
                {showPoemsPanel ? 'Showing' : 'Show ↓'}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Native Theme-Adaptive First Flight Poetic Devices Interactive Deck */}
      {showPoemsPanel && (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-color)]">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>First Flight Poetry · Complete 10-Poem Revision Deck</span>
              </div>
              <h4 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
                Poetic Devices, Rhyme Scheme &amp; Tone Analysis
              </h4>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={poemSearch}
                  onChange={(e) => setPoemSearch(e.target.value)}
                  placeholder="Search device or quote..."
                  className="h-8 pl-8 pr-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] outline-none w-44 sm:w-48"
                />
              </div>
              <select
                aria-label="Filter by poetic device"
                value={deviceFilter}
                onChange={(e) => setDeviceFilter(e.target.value)}
                className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] focus:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] outline-none cursor-pointer"
              >
                <option value="all">All Devices</option>
                {ALL_POETIC_DEVICE_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Poem Selector Strip */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
            {matchingPoems.map((poem) => {
              const active = poem.id === selectedPoem.id;
              return (
                <button
                  key={poem.id}
                  type="button"
                  onClick={() => setSelectedPoemId(poem.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer transition-all shrink-0 ${
                    active
                      ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-slate-950'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50'
                  }`}
                >
                  {poem.number}. {poem.title}
                </button>
              );
            })}
          </div>

          {/* Active Poem Header + Tone Summary */}
          <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm sm:text-base font-black text-[var(--text-primary)]">
                  {selectedPoem.number}. {selectedPoem.title}
                </span>
                <span className="text-xs text-[var(--text-muted)] font-medium">
                  — {selectedPoem.poet}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-[var(--accent-primary)]">
                  Rhyme: {selectedPoem.rhymeScheme}
                </span>
                <span className="text-[var(--text-muted)]" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold text-amber-400">
                  Tone: {selectedPoem.toneLabel}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {selectedPoem.toneDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={copyPoemSummary}
              className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-center transition-colors"
            >
              {copiedId === selectedPoem.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Notes</span>
                </>
              )}
            </button>
          </div>

          {/* Device Cards Grid */}
          {filteredDevices.length === 0 ? (
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-6 text-center text-xs text-[var(--text-muted)]">
              No devices in &ldquo;{selectedPoem.title}&rdquo; match your filter. Try selecting another poem above or clearing the search.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredDevices.map((entry) => (
                <div
                  key={`${selectedPoem.id}-${entry.device}`}
                  className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3.5 space-y-2"
                >
                  <div className="text-xs font-extrabold text-[var(--accent-primary)] uppercase tracking-wide">
                    {entry.device}
                  </div>
                  <div className="text-xs font-semibold text-[var(--text-primary)] bg-[var(--bg-card)] border border-[var(--border-color)]/70 rounded-lg px-2.5 py-2 leading-snug">
                    {entry.example}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {entry.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
