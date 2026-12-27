import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  Globe,
  X,
  FileText,
  ExternalLink,
} from 'lucide-react';
import { CLASS_10_SUBJECTS } from '../data/chaptersData';
import {
  OFFICIAL_RESOURCES,
  RESOURCE_CATEGORIES,
  searchAcrossAllDivisions,
  ResourceItem,
} from '../data/resourcesData';
import { IN_APP_OFFICIAL_PORTALS } from '../data/inAppResourceReader';
import { LanguageMode } from '../types/tracker';
import { getLocalizedSubjectName } from '../utils/chapterTranslations';
import { InfoTooltip } from './InfoTooltip';
import { AutoGrowPromptInput, ExpandableText } from './ui/ResponsiveTextControls';

interface LiveResourceSearchProps {
  onClose?: () => void;
  defaultSubjectId?: string;
  language?: LanguageMode;
  onRecordStudyActivity?: () => void;
}

type ResourceTypeFilter =
  | 'all'
  | 'notes'
  | 'pyq'
  | 'sample_papers'
  | 'pdfs'
  | 'extra_qa'
  | 'competency'
  | 'digraj_sst';

const RESOURCE_TYPE_FILTERS: Array<{
  id: ResourceTypeFilter;
  label: string;
  categoryMatch?: string[];
}> = [
  { id: 'all', label: 'All Study Packs' },
  { id: 'notes', label: 'Notes & Formulas', categoryMatch: ['revision_notes'] },
  { id: 'pyq', label: 'PYQs', categoryMatch: ['cbse_pyq'] },
  { id: 'sample_papers', label: 'Sample Papers', categoryMatch: ['cbse_sqp'] },
  {
    id: 'pdfs',
    label: 'NCERT & Question Banks',
    categoryMatch: ['ncert_books', 'cfpq_volumes', 'cbse_competency', 'cbse_topper_answers'],
  },
  {
    id: 'extra_qa',
    label: 'Extra Q&A',
    categoryMatch: ['extra_qa', 'ncert_solutions', 'reference_books'],
  },
  { id: 'competency', label: 'Competency', categoryMatch: ['cbse_competency', 'cfpq_volumes'] },
  { id: 'digraj_sst', label: 'Digraj SST Pack', categoryMatch: ['digraj_singh_rajput'] },
];

const QUICK_SEARCH_PRESETS: Array<{ label: string; query: string; type: ResourceTypeFilter }> = [
  {
    label: 'Chapter Revision Notes & Formula Sheets',
    query: 'CBSE Class 10 Chapter Revision Notes Formula Handbook',
    type: 'notes',
  },
  {
    label: 'Past 10-Yr Previous Year Papers (PYQ) & Topper Playbook',
    query: 'CBSE Class 10 Previous Year Board Papers PYQ Toppers Answers',
    type: 'pyq',
  },
  {
    label: '2026-27 Official SQP, APQ & Marking Schemes',
    query: 'CBSE Class 10 2026-27 Official Sample Question Paper Additional Practice',
    type: 'sample_papers',
  },
  {
    label: 'NCERT Textbooks, Exemplar & CBSE Question Bank',
    query: 'NCERT Class 10 Textbook Exemplar Problems Official Question Bank',
    type: 'pdfs',
  },
  {
    label: 'Extra Question Answers, HOTS & Exemplar Solutions',
    query: 'CBSE Class 10 Extra Important Questions Answers NCERT Exemplar Solutions',
    type: 'extra_qa',
  },
  {
    label: 'Digraj Singh Rajput Class 10 SST One-Shot Packs',
    query: 'Digraj Singh Rajput Class 10 SST History Geography Civics Economics Map Work',
    type: 'digraj_sst',
  },
];

function isSafeHttpUrl(url?: string): url is string {
  return Boolean(url && /^https?:\/\//i.test(url.trim()));
}

function getDomainLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return 'Official Link';
  }
}

export const LiveResourceSearch: React.FC<LiveResourceSearchProps> = ({
  onClose,
  defaultSubjectId,
  language = 'en',
  onRecordStudyActivity,
}) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(defaultSubjectId || 'all');
  const [selectedResourceType, setSelectedResourceType] = useState<ResourceTypeFilter>('all');
  const [query, setQuery] = useState<string>(() => {
    if (defaultSubjectId && defaultSubjectId !== 'all') {
      const sub = CLASS_10_SUBJECTS.find((s) => s.id === defaultSubjectId);
      return sub
        ? `${sub.name} Official Papers, NCERT & Study Links`
        : 'CBSE Class 10 2026-27 Official Study Resources';
    }
    return 'CBSE Class 10 2026-27 Official SQP, PYQs, NCERT & DIKSHA Links';
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<{
    query: string;
    summary: string;
    items: Array<{ title: string; url: string; badge: string }>;
    timestamp: string;
  } | null>(null);

  useEffect(() => {
    if (defaultSubjectId && defaultSubjectId !== selectedSubjectId) {
      setSelectedSubjectId(defaultSubjectId);
      const sub = CLASS_10_SUBJECTS.find((s) => s.id === defaultSubjectId);
      if (sub) {
        const nextQuery = `${sub.name} Official Papers, NCERT & Study Links`;
        setQuery(nextQuery);
        handleSearch(nextQuery, defaultSubjectId, selectedResourceType);
      }
    }
  }, [defaultSubjectId]);

  // Instant live matching across curated official CBSE/NCERT/DIKSHA resources
  const matchedOfficialDocs = useMemo<ResourceItem[]>(() => {
    let pool = OFFICIAL_RESOURCES.filter((r) => isSafeHttpUrl(r.url));
    if (selectedSubjectId !== 'all') {
      pool = pool.filter((r) => r.subjectId === selectedSubjectId || r.subjectId === 'all');
    }
    const activeFilterMeta = RESOURCE_TYPE_FILTERS.find((f) => f.id === selectedResourceType);
    if (activeFilterMeta?.categoryMatch && activeFilterMeta.categoryMatch.length > 0) {
      pool = pool.filter((r) => activeFilterMeta.categoryMatch!.includes(r.category));
    }
    const cleanQ = query.replace(/CBSE|Class 10|Official|latest|free|online/gi, '').trim();
    if (cleanQ) {
      const searched = searchAcrossAllDivisions(pool, cleanQ);
      if (searched.length > 0) {
        return searched.slice(0, 8);
      }
    }
    return pool.slice(0, 8);
  }, [query, selectedSubjectId, selectedResourceType]);

  const buildFallbackOfficialResult = (q: string, subId: string) => {
    const subObj = CLASS_10_SUBJECTS.find((s) => s.id === subId);
    const subLabel = subObj ? `${subObj.name} (Code ${subObj.code})` : 'All CBSE Class 10 Subjects';

    return {
      query: q,
      summary: `Direct official CBSE, NCERT, ePathshala, and DIKSHA portal links for ${subLabel}. Click any card below to open the real official page in a new tab.`,
      items: IN_APP_OFFICIAL_PORTALS.map((portal) => ({
        title: portal.title,
        url: portal.url,
        badge: portal.domain,
      })),
      timestamp: new Date().toISOString(),
    };
  };

  const handleSearch = async (
    customQuery?: string,
    customSubjectId?: string,
    customType?: ResourceTypeFilter
  ) => {
    const q = (customQuery ?? query).trim() || 'CBSE Class 10 2026-27 Official Sample Papers';
    const activeSubId = customSubjectId ?? selectedSubjectId;
    const activeType = customType ?? selectedResourceType;

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/search-resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          subjectId: activeSubId !== 'all' ? activeSubId : undefined,
          session: '2026-27',
          resourceType: activeType,
        }),
      });

      if (!res.ok) {
        throw new Error(`Status ${res.status}`);
      }

      const data = await res.json();
      const rawText = typeof data?.resultText === 'string' ? data.resultText : '';
      const cleanedSummary = rawText
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
        .replace(/^#{1,6}\s+/gm, '')
        .trim();

      const seen = new Set<string>();
      const realItems: Array<{ title: string; url: string; badge: string }> = [];
      const addRealLink = (title: string, url: string, badge?: string) => {
        if (!isSafeHttpUrl(url)) return;
        const cleanUrl = url.trim();
        if (seen.has(cleanUrl)) return;
        seen.add(cleanUrl);
        realItems.push({
          title: (title || getDomainLabel(cleanUrl)).trim(),
          url: cleanUrl,
          badge: badge || getDomainLabel(cleanUrl),
        });
      };

      if (Array.isArray(data?.pdfLinks)) {
        for (const p of data.pdfLinks) {
          addRealLink(String(p?.title || ''), String(p?.url || ''), p?.isPdf ? 'Direct PDF' : undefined);
        }
      }
      const chunks = data?.groundingMetadata?.groundingChunks || [];
      for (const c of chunks) {
        if (c?.web?.uri) {
          addRealLink(String(c.web.title || ''), String(c.web.uri));
        }
      }

      if (realItems.length > 0) {
        setSearchResult({
          query: q,
          summary:
            cleanedSummary ||
            `Verified real links found for "${q}". Tap any link below to open the source directly.`,
          items: realItems.slice(0, 10),
          timestamp: data.timestamp || new Date().toISOString(),
        });
      } else {
        setSearchResult(buildFallbackOfficialResult(q, activeSubId));
      }
    } catch {
      setSearchResult(buildFallbackOfficialResult(q, activeSubId));
      setError(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    handleSearch();
  }, []);

  const activeSubjectObj = CLASS_10_SUBJECTS.find((s) => s.id === selectedSubjectId);

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-cyan-500/40 p-3.5 sm:p-5 shadow-xl space-y-4 text-[var(--text-primary)] overflow-hidden min-w-0 max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[var(--border-color)] min-w-0">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-black text-[var(--text-primary)] break-words">
                CBSE, NCERT &amp; DIKSHA Official Resource Finder
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider border border-emerald-500/40 flex items-center gap-1 max-w-full">
                <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="break-words">Direct Real Links</span>
              </span>
              <InfoTooltip text="Search real official CBSE, NCERT, ePathshala, and DIKSHA URLs and direct PDFs — every card opens the real source website." />
            </div>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400 border border-rose-500/75 hover:border-rose-400 self-end sm:self-auto cursor-pointer shrink-0 transition-colors"
            title="Close Resource Finder"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Subject Filter Dropdown */}
      <div className="space-y-1.5 min-w-0">
        <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-secondary)] flex-wrap gap-1">
          <label htmlFor="live-resource-subject-select">Filter by CBSE Subject:</label>
          <span>{CLASS_10_SUBJECTS.length} Subjects Supported</span>
        </div>
        <select
          id="live-resource-subject-select"
          aria-label="Filter resources by CBSE subject"
          value={selectedSubjectId}
          onChange={(e) => {
            const val = e.target.value;
            setSelectedSubjectId(val);
            if (val === 'all') {
              const newQ = 'CBSE Class 10 2026-27 Official Sample Papers & Syllabus';
              setQuery(newQ);
              handleSearch(newQ, 'all');
            } else {
              const sub = CLASS_10_SUBJECTS.find((s) => s.id === val);
              const newQ = sub
                ? `${sub.name} (Code ${sub.code}) Official Sample Paper Marking Scheme & Syllabus`
                : 'CBSE Class 10 2026-27 Official Study Resources';
              setQuery(newQ);
              handleSearch(newQ, val);
            }
          }}
          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/60 hover:border-cyan-400 focus:border-cyan-400 text-xs sm:text-sm font-bold text-[var(--text-primary)] cursor-pointer outline-none"
        >
          <option value="all">All Subjects ({CLASS_10_SUBJECTS.length} Supported)</option>
          {CLASS_10_SUBJECTS.map((sub) => (
            <option key={sub.id} value={sub.id}>
              {getLocalizedSubjectName(sub.id, sub.name, language)} (Code {sub.code})
            </option>
          ))}
        </select>
      </div>

      {/* Search Input & Action Buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-3 pointer-events-none" />
          <AutoGrowPromptInput
            value={query}
            onValueChange={setQuery}
            onSubmit={() => handleSearch()}
            placeholder="Type chapter, subject code, sample paper, or syllabus topic..."
            maxHeightPx={110}
            ariaLabel="Search CBSE and NCERT resources"
            className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs border border-[var(--border-color)] focus:outline-none focus:border-cyan-400 transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-2.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1 cursor-pointer"
              title="Clear query"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => handleSearch()}
            disabled={isLoading}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 border border-emerald-500/70 hover:opacity-95 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-md min-w-0 disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>Searching...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Search Official Links</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Resource Type Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        {RESOURCE_TYPE_FILTERS.map((rt) => (
          <button
            key={rt.id}
            type="button"
            onClick={() => {
              setSelectedResourceType(rt.id);
              const subName = activeSubjectObj ? activeSubjectObj.name : 'All Subjects';
              const nextQ =
                rt.id === 'all'
                  ? `CBSE Class 10 ${subName} Notes, PYQs, Sample Papers & NCERT Guides`
                  : `CBSE Class 10 ${subName} ${rt.label}`;
              setQuery(nextQ);
              handleSearch(nextQ, selectedSubjectId, rt.id);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border max-w-full ${
              selectedResourceType === rt.id
                ? 'bg-emerald-500 text-slate-950 font-black border-emerald-400 shadow-sm'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-emerald-300 border-blue-500/55 hover:border-blue-400'
            }`}
          >
            {rt.label}
          </button>
        ))}
      </div>

      {/* Quick Search Presets */}
      <div className="flex flex-wrap gap-1.5 min-w-0">
        {QUICK_SEARCH_PRESETS.map((preset, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setSelectedResourceType(preset.type);
              setQuery(preset.query);
              handleSearch(preset.query, selectedSubjectId, preset.type);
            }}
            className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-cyan-400 text-[10px] sm:text-[11px] font-semibold text-[var(--text-secondary)] hover:text-cyan-300 transition-all cursor-pointer text-left break-words max-w-full"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Error Notice */}
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2 break-words">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
          <p className="leading-snug break-words">{error}</p>
        </div>
      )}

      {/* Curated Official Real Links Grid */}
      <div className="space-y-2.5 pt-1 min-w-0">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-extrabold text-cyan-400 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>Verified Official Links ({matchedOfficialDocs.length} Matched)</span>
          </span>
          <span className="text-[10px] text-[var(--text-secondary)]">
            Opens the real official website in a new tab
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
          {matchedOfficialDocs.map((doc) => {
            const catMeta = RESOURCE_CATEGORIES.find((c) => c.key === doc.category);
            return (
              <a
                key={doc.id}
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onRecordStudyActivity?.()}
                className="p-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-main)] border border-[var(--border-color)] hover:border-cyan-400 transition-all flex flex-col justify-between gap-2 group min-w-0 overflow-hidden text-left cursor-pointer no-underline"
              >
                <div className="min-w-0 space-y-1 w-full">
                  <div className="flex items-center justify-between gap-1.5 flex-wrap min-w-0">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 break-words max-w-full">
                      {catMeta?.shortLabel || doc.category}
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-400 break-words">
                      {doc.updatedDateLabel}
                    </span>
                  </div>
                  <div className="text-xs font-extrabold text-[var(--text-primary)] group-hover:text-cyan-400 transition-colors break-words [overflow-wrap:anywhere]">
                    <ExpandableText text={doc.title} maxChars={95} />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-color)]/60 text-[10px] text-[var(--text-secondary)] min-w-0 flex-wrap w-full">
                  <span className="break-words [overflow-wrap:anywhere] font-mono">
                    {getDomainLabel(doc.url)}
                  </span>
                  <span className="font-bold text-cyan-400 flex items-center gap-1 shrink-0 ml-auto">
                    <span>Open Link</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/50 border border-cyan-500/30 text-center space-y-2 animate-in fade-in">
          <div className="inline-flex items-center justify-center p-2.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <Globe className="w-5 h-5 animate-spin" />
          </div>
          <div className="text-xs font-bold text-[var(--text-primary)]">
            Searching Official CBSE, NCERT &amp; DIKSHA Links...
          </div>
        </div>
      )}

      {/* Live Web Search Real Links */}
      {searchResult && !isLoading && (
        <div className="space-y-3 p-3 sm:p-4 rounded-xl bg-[var(--bg-elevated)] border border-emerald-500/30 animate-in fade-in overflow-hidden min-w-0">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-[var(--border-color)] min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs font-bold text-emerald-400 break-words">
                Direct Official Web Results &amp; Portals
              </span>
            </div>
            <span className="text-[10px] text-[var(--text-secondary)] font-mono shrink-0">
              Updated{' '}
              {new Date(searchResult.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 min-w-0">
            {searchResult.items.map((item, i) => (
              <a
                key={`${item.url}-${i}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onRecordStudyActivity?.()}
                className="px-2.5 py-2 rounded-lg text-[11px] font-semibold bg-[var(--bg-card)] hover:bg-cyan-500/15 text-cyan-300 border border-blue-500/60 hover:border-blue-400 flex items-center justify-between gap-1.5 transition-colors min-w-0 overflow-hidden text-left cursor-pointer no-underline"
              >
                <div className="min-w-0 flex-1">
                  <div className="break-words [overflow-wrap:anywhere]">{item.title}</div>
                  <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                    {item.badge}
                  </div>
                </div>
                <span className="text-[10px] text-emerald-400 font-bold shrink-0 inline-flex items-center gap-1">
                  <span>Open</span>
                  <ExternalLink className="w-3 h-3" />
                </span>
              </a>
            ))}
          </div>

          {searchResult.summary && (
            <div className="text-xs text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] space-y-2 bg-[var(--bg-card)]/60 p-3 rounded-xl border border-[var(--border-color)] max-h-48 overflow-y-auto overflow-x-hidden min-w-0">
              {searchResult.summary}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
