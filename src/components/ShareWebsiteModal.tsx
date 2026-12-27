import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Share2,
  X,
  Download,
  ExternalLink,
  Check,
  Loader2,
  Sparkles,
  Mail,
  Send,
  MessageCircle,
} from 'lucide-react';
import {
  buildShareInvitationMessage,
  copyInvitationTextToClipboard,
  GeneratedShareBanner,
  getShareBannerWithFallback,
  getShareWebsiteUrl,
  triggerBannerDownload,
} from '../utils/shareBannerGenerator';
import { SITE_CATALOG } from '../data/siteManifest';
import { getAppAssetUrl } from '../utils/seoMetadata';

interface ShareWebsiteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShareWebsiteModal: React.FC<ShareWebsiteModalProps> = ({ isOpen, onClose }) => {
  const [banner, setBanner] = useState<GeneratedShareBanner | null>(null);
  const [loadingBanner, setLoadingBanner] = useState<boolean>(false);
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [workingAction, setWorkingAction] = useState<'share' | 'save-copy' | null>(null);

  const liveUrl = useMemo(() => getShareWebsiteUrl(), []);
  const formattedMessage = useMemo(() => buildShareInvitationMessage(liveUrl), [liveUrl]);
  const fallbackBannerUrl = useMemo(
    () => getAppAssetUrl(SITE_CATALOG.bannerPath || 'share-banner.png'),
    []
  );

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setActionStatus(null);
    setLoadingBanner(true);

    getShareBannerWithFallback(liveUrl)
      .then((res) => {
        if (!cancelled) {
          setBanner(res);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingBanner(false);
      });

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, liveUrl, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const triggerCombinedSaveAndCopy = async (activeBanner: GeneratedShareBanner, prefixNote?: string) => {
    const objectUrl = URL.createObjectURL(activeBanner.blob);
    try {
      triggerBannerDownload(objectUrl, 'goalbeam-share-banner.png');
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    }
    const copied = await copyInvitationTextToClipboard(formattedMessage);
    setActionStatus(
      copied
        ? `${prefixNote ? `${prefixNote} ` : ''}Banner PNG saved & full message with link copied!`
        : `${prefixNote ? `${prefixNote} ` : ''}Banner PNG saved! Copy failed — please copy the message above manually.`
    );
  };

  const handlePrimaryShareBannerAndMessage = async () => {
    setWorkingAction('share');
    setActionStatus(null);
    try {
      const activeBanner = banner || (await getShareBannerWithFallback(liveUrl));
      if (!banner) setBanner(activeBanner);

      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };

      const canShareWithFiles =
        typeof nav !== 'undefined' &&
        typeof nav.share === 'function' &&
        typeof nav.canShare === 'function' &&
        nav.canShare({ files: [activeBanner.file], text: formattedMessage, url: liveUrl });

      if (canShareWithFiles) {
        try {
          await nav.share({
            files: [activeBanner.file],
            title: `⚡ ${SITE_CATALOG.displayName}`,
            text: formattedMessage,
            url: liveUrl,
          });
          setActionStatus('Shared Banner + Full Invitation Message!');
          return;
        } catch (err: any) {
          if (err?.name === 'AbortError') {
            return;
          }
          // Non-abort share error falls through cleanly to unified Save + Copy fallback
        }
      }

      await triggerCombinedSaveAndCopy(
        activeBanner,
        'Direct file sharing is unavailable in this browser —'
      );
    } finally {
      setWorkingAction(null);
    }
  };

  const handleSaveBannerAndCopyMessage = async () => {
    setWorkingAction('save-copy');
    setActionStatus(null);
    try {
      const activeBanner = banner || (await getShareBannerWithFallback(liveUrl));
      if (!banner) setBanner(activeBanner);
      await triggerCombinedSaveAndCopy(activeBanner);
    } finally {
      setWorkingAction(null);
    }
  };

  const encodedMessage = encodeURIComponent(formattedMessage);
  const encodedUrl = encodeURIComponent(liveUrl);
  const encodedShortPitch = encodeURIComponent(
    `${SITE_CATALOG.name} ⚡ — ${SITE_CATALOG.tagline} (${SITE_CATALOG.featureCards
      .map((c) => c.title)
      .join(', ')})`
  );
  const emailSubject = encodeURIComponent(`⚡ ${SITE_CATALOG.displayName}`);

  const socialPlatforms = [
    {
      name: 'WhatsApp',
      href: `https://wa.me/?text=${encodedMessage}`,
      icon: MessageCircle,
      accent: 'text-emerald-400 border-emerald-500/50 hover:border-emerald-400',
    },
    {
      name: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedMessage}`,
      icon: Send,
      accent: 'text-sky-400 border-sky-500/50 hover:border-sky-400',
    },
    {
      name: 'X',
      href: `https://twitter.com/intent/tweet?text=${encodedMessage}`,
      icon: Share2,
      accent: 'text-[var(--text-primary)] border-[var(--border-color)] hover:border-[var(--accent-primary)]',
    },
    {
      name: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedMessage}`,
      icon: ExternalLink,
      accent: 'text-blue-400 border-blue-500/50 hover:border-blue-400',
    },
    {
      name: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}&summary=${encodedShortPitch}`,
      icon: ExternalLink,
      accent: 'text-cyan-400 border-cyan-500/50 hover:border-cyan-400',
    },
    {
      name: 'Email',
      href: `mailto:?subject=${emailSubject}&body=${encodedMessage}`,
      icon: Mail,
      accent: 'text-amber-400 border-amber-500/50 hover:border-amber-400',
    },
  ];

  // Highlight clickable URL cleanly in the preview message
  const messageLines = formattedMessage.split('\n');

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-sm animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goalbeam-share-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[var(--border-color)] sticky top-0 bg-[var(--bg-card)]/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="goalbeam-share-modal-title"
                className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] truncate"
              >
                Share {SITE_CATALOG.name} ⚡ (Banner + Message)
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                Always sends the 1200×630 {SITE_CATALOG.shortName} banner &amp; full invitation link together
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Share modal"
            className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-rose-400 text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* Single Combined Preview Card: 1200x630 Banner ON TOP + Formatted Invitation Message BELOW */}
          <div className="rounded-2xl overflow-hidden border border-[var(--border-color)] bg-[var(--bg-elevated)] shadow-sm">
            {/* Banner Image Preview (1200x630) */}
            <div className="relative w-full aspect-[1200/630] bg-[#060a13] border-b border-[var(--border-color)] flex items-center justify-center overflow-hidden">
              {loadingBanner && !banner ? (
                <div className="flex flex-col items-center gap-2 text-xs text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
                  <span>Rendering 1200×630 {SITE_CATALOG.shortName} Banner...</span>
                </div>
              ) : (
                <img
                  src={banner?.dataUrl || fallbackBannerUrl}
                  alt={`${SITE_CATALOG.name} Class 10 CBSE 1200x630 Share Banner`}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            {/* Invitation Message Preview directly attached below banner */}
            <div className="p-4 sm:p-5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Combined Feature Message &amp; Clickable Link</span>
                </span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">1200×630 + URL</span>
              </div>

              <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 text-xs sm:text-[13px] text-[var(--text-primary)] leading-relaxed space-y-1 break-words">
                {messageLines.map((line, idx) => {
                  const srsHubUrl = SITE_CATALOG.srsHubUrl || 'https://srshub.ai.studio/';
                  const feedbackUrl = SITE_CATALOG.feedbackUrl || 'https://forms.gle/eewfQ26Tv169FLrQ9';
                  const matchedUrl = line.includes(liveUrl)
                    ? liveUrl
                    : line.includes(feedbackUrl)
                      ? feedbackUrl
                      : line.includes(srsHubUrl)
                        ? srsHubUrl
                        : null;
                  if (matchedUrl) {
                    const [prefix, suffix] = line.split(matchedUrl);
                    const linkClass =
                      matchedUrl === liveUrl
                        ? 'text-[var(--accent-primary)] underline break-all hover:opacity-85'
                        : matchedUrl === feedbackUrl
                          ? 'text-sky-400 underline break-all hover:opacity-85'
                          : 'text-emerald-400 underline break-all hover:opacity-85';
                    return (
                      <p key={idx} className={matchedUrl === liveUrl ? 'pt-1 font-semibold' : 'font-semibold'}>
                        <span>{prefix}</span>
                        <a
                          href={matchedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={linkClass}
                        >
                          {matchedUrl}
                        </a>
                        {suffix ? <span>{suffix}</span> : null}
                      </p>
                    );
                  }
                  if (!line.trim()) {
                    return <div key={idx} className="h-1" />;
                  }
                  return (
                    <p key={idx} className={idx === 0 ? 'font-extrabold text-[var(--text-primary)]' : ''}>
                      {line}
                    </p>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Primary Strict Combined Actions (Zero standalone single-item buttons) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={workingAction !== null}
              onClick={handlePrimaryShareBannerAndMessage}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-90 disabled:opacity-60 text-[var(--text-inverse)] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-opacity text-center"
            >
              {workingAction === 'share' ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Share2 className="w-4 h-4 shrink-0" />
              )}
              <span>Share Banner + Message</span>
            </button>

            <button
              type="button"
              disabled={workingAction !== null}
              onClick={handleSaveBannerAndCopyMessage}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] disabled:opacity-60 text-[var(--text-primary)] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors text-center"
            >
              {workingAction === 'save-copy' ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0 text-[var(--accent-primary)]" />
              ) : (
                <Download className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
              )}
              <span>Save Banner + Copy Message</span>
            </button>
          </div>

          {actionStatus && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/40 px-3.5 py-2.5 text-xs font-semibold text-emerald-400 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{actionStatus}</span>
            </div>
          )}

          {/* Social Platform Share Links (Full Message + Clickable URL carrying OG Banner Preview) */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Send on Social Apps (Includes Clickable Link + OpenGraph Banner Preview)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {socialPlatforms.map((platform) => {
                const IconComp = platform.icon;
                return (
                  <a
                    key={platform.name}
                    href={platform.href}
                    target={platform.name === 'Email' ? undefined : '_blank'}
                    rel={platform.name === 'Email' ? undefined : 'noopener noreferrer'}
                    className={`min-h-[40px] px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors no-underline ${platform.accent}`}
                  >
                    <IconComp className="w-3.5 h-3.5 shrink-0" />
                    <span>{platform.name}</span>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
