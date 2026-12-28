import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { MapPin, ZoomIn, X, ChevronDown, ChevronUp } from 'lucide-react';
import {
  SST_VISUAL_MAP_ATLAS,
  SstMapVisualAtlasItem,
} from '../data/inAppResourceReader';

interface SstMapAtlasWidgetProps {
  id?: string;
  defaultOpen?: boolean;
  collapsible?: boolean;
}

export const SstMapAtlasWidget: React.FC<SstMapAtlasWidgetProps> = ({
  id = 'sst-map-atlas-panel',
  defaultOpen = true,
  collapsible = false,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [activeAtlasId, setActiveAtlasId] = useState<string>(SST_VISUAL_MAP_ATLAS[0].id);
  const [zoomedMapAtlas, setZoomedMapAtlas] = useState<SstMapVisualAtlasItem | null>(null);

  const activeMap =
    SST_VISUAL_MAP_ATLAS.find((m) => m.id === activeAtlasId) || SST_VISUAL_MAP_ATLAS[0];

  return (
    <>
      <div
        id={id}
        className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 text-xs text-[var(--accent-primary)] font-bold">
              <MapPin className="w-4 h-4 shrink-0" />
              <span>Visual CBSE Class 10 India Map Atlas (History + Geography · 5 Marks)</span>
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
              Annotated Board Exam Map Diagrams &amp; Pin Locations
            </h3>
          </div>
          {collapsible ? (
            <button
              type="button"
              onClick={() => setIsOpen((v) => !v)}
              className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--text-primary)] cursor-pointer transition-colors shrink-0"
            >
              <span>{isOpen ? 'Hide Maps' : 'Open Map Atlas'}</span>
              {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">
              Tap any map card or click Zoom to inspect pins
            </span>
          )}
        </div>

        {isOpen && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {SST_VISUAL_MAP_ATLAS.map((atlas) => {
                const isActive = atlas.id === activeAtlasId;
                return (
                  <button
                    key={atlas.id}
                    type="button"
                    onClick={() => setActiveAtlasId(atlas.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                      isActive
                        ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
                        : 'bg-[var(--bg-elevated)]/60 border-[var(--border-color)] hover:border-[var(--accent-primary)]/50'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full rounded-lg overflow-hidden border border-[var(--border-color)] bg-slate-950">
                      <img
                        src={atlas.imageSrc}
                        alt={atlas.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="text-[10px] font-black uppercase text-[var(--accent-primary)]">
                      {atlas.subjectTag}
                    </div>
                    <div className="text-xs font-bold text-[var(--text-primary)] line-clamp-2 leading-snug">
                      {atlas.title}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1 items-start">
              <div className="lg:col-span-6 space-y-2">
                <div className="relative rounded-xl overflow-hidden border border-[var(--border-color)] bg-slate-950 group">
                  <img
                    src={activeMap.imageSrc}
                    alt={activeMap.title}
                    referrerPolicy="no-referrer"
                    onClick={() => setZoomedMapAtlas(activeMap)}
                    className="w-full h-auto max-h-[420px] object-contain mx-auto cursor-zoom-in"
                  />
                  <button
                    type="button"
                    onClick={() => setZoomedMapAtlas(activeMap)}
                    className="absolute bottom-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-cyan-400/60 text-cyan-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-lg"
                  >
                    <ZoomIn className="w-3.5 h-3.5 shrink-0" />
                    <span>Zoom Full Map</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[10px] font-black uppercase">
                    {activeMap.subjectTag}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                    {activeMap.marksLabel}
                  </span>
                </div>

                <h4 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] leading-snug">
                  {activeMap.title}
                </h4>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {activeMap.summary}
                </p>

                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                  <div className="text-[11px] font-black uppercase tracking-wider text-[var(--accent-primary)]">
                    Pinned CBSE Board Locations on This Map
                  </div>
                  <ul className="space-y-1.5 list-disc pl-4 text-xs text-[var(--text-primary)] leading-relaxed">
                    {activeMap.keyLocations.map((loc, idx) => (
                      <li key={idx}>{loc}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-[var(--text-secondary)] leading-relaxed">
                  <span className="font-extrabold text-amber-400">Board Examiner Tip: </span>
                  {activeMap.examTips}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {zoomedMapAtlas &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-label={zoomedMapAtlas.title}
            onClick={(e) => {
              if (e.target === e.currentTarget) setZoomedMapAtlas(null);
            }}
          >
            <div className="relative w-full max-w-4xl max-h-[92vh] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl flex flex-col overflow-hidden">
              <div className="flex items-center justify-between gap-3 p-3.5 sm:p-4 border-b border-[var(--border-color)] bg-[var(--bg-elevated)]">
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase text-[var(--accent-primary)]">
                    {zoomedMapAtlas.subjectTag} · {zoomedMapAtlas.marksLabel}
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] truncate">
                    {zoomedMapAtlas.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setZoomedMapAtlas(null)}
                  className="p-1.5 rounded-xl bg-[var(--bg-card)] hover:bg-rose-500/20 text-rose-400 border border-rose-500/80 hover:border-rose-400 cursor-pointer shrink-0"
                  title="Close Zoom Map"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 sm:p-5 overflow-y-auto space-y-3 bg-slate-950/60">
                <img
                  src={zoomedMapAtlas.imageSrc}
                  alt={zoomedMapAtlas.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto max-h-[65vh] object-contain mx-auto rounded-xl border border-[var(--border-color)] bg-slate-950"
                />
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
                  <span className="font-bold text-amber-400">Exam Tip: </span>
                  {zoomedMapAtlas.examTips}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
