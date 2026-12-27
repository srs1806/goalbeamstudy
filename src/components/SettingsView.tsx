import React, { useState, useEffect, useRef } from 'react';
import {
  Profile,
  FontMode,
  LanguageMode,
  TrackerState,
  Subject,
  Chapter,
  ChapterGroup,
  StageDefinition,
} from '../types/tracker';
import { CLASS_10_SUBJECTS } from '../data/chaptersData';
import {
  CATALOG_STAGES_OPTIONS,
  STAGE_EMOJI_OPTIONS,
  getProfileStages,
  sortStagesByPriority,
} from '../data/stagesCatalog';
import { getDynamicAcademicYear } from '../utils/academicYear';
import { CardSnowCap, CardSectionSnowfall } from './seasonal/CardSnowOverlay';
import {
  Type,
  Check,
  ChevronDown,
  ChevronUp,
  BookOpen,
  CheckSquare,
  Square,
  Search,
  Globe,
  Bell,
  BellRing,
  User,
  Film,
  Save,
  FileText,
  X,
  Bookmark,
  Plus,
  RotateCcw,
  Users,
  Calendar,
  Cloud,
  LogOut,
  RefreshCw,
  Loader2,
  ShieldCheck,
  AlertCircle,
  Play,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';
import {
  getInMemoryAuthToken,
  getInMemoryAuthUsername,
  signInWithGoogleAccount,
  saveAccountProfile,
  fetchAccountProfile,
} from '../utils/accountSync';
import { SUPPORTED_LANGUAGES } from '../utils/translations';
import {
  getLocalizedSubjectName,
  getLocalizedGroupName,
  getLocalizedChapterName,
  getLocalizedChapterPrefix,
} from '../utils/chapterTranslations';
import { DEFAULT_SELECTED_SUBJECT_IDS } from '../utils/storage';
import {
  requestNotificationPermission,
  getNotificationPermission,
  sendMorningStudyReminder,
  setDeviceDailyNotifConfirmed,
  syncDailyNotificationScheduleToSW,
  ensurePushSubscription,
  unsubscribePushNotifications,
} from '../utils/notifications';
import { AutoGrowPromptInput, ExpandableText } from './ui/ResponsiveTextControls';
import { InfoTooltip } from './InfoTooltip';
import { PWAInstallButton } from './PWAInstallButton';
import { LockedFeatureOverlay } from './LockedFeatureOverlay';
import { ScholarBoyAvatar } from './ScholarBoyAvatar';
import { SubTabs } from './ui/SubTabs';
import {
  buildSubjectSyllabusDocument,
  IN_APP_OFFICIAL_PORTALS,
  InAppReaderDocument,
} from '../data/inAppResourceReader';
import { InAppDocumentReaderModal } from './InAppDocumentReaderModal';

interface SettingsViewProps {
  profile: Profile;
  profiles?: Profile[];
  onSelectProfile?: (profileId: string) => void;
  onNewProfile?: () => void;
  currentFont: FontMode;
  onFontChange: (font: FontMode) => void;
  currentLanguage: LanguageMode;
  onLanguageChange: (lang: LanguageMode) => void;
  onResetTracker: () => void;
  onLogoutThisDeviceOnly?: () => void;
  onResetActivities?: () => void;
  onOpenVideoTour?: () => void;
  onSimulateAutoReset?: () => void;
  onUpdatePomodoroMinutes?: (minutes: number) => void;
  onUpdateSelectedSubjects?: (subjectIds: string[]) => void;
  onUpdateProfile?: (profile: Profile) => void;
  onTriggerLaunchTransition?: () => void;
  onOpenSubjectChapters?: (subjectId: string) => void;
  onNavigateToFocus?: () => void;
  isIncompleteProfile?: boolean;
  onCompleteProfile?: () => void;
  trackerState?: TrackerState;
  onCloudAccountConnected?: (
    profile: Profile,
    authInfo?: { token: string; username: string }
  ) => void;
  onCloudAccountLogout?: () => Promise<void> | void;
  cloudAuthSessionTick?: number;
  isCloudSessionVerified?: boolean;
  initialOpenSection?: 'cloud' | 'goals' | 'alerts' | null;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  profiles = [],
  onSelectProfile,
  onNewProfile,
  currentFont,
  onFontChange,
  currentLanguage,
  onLanguageChange,
  onResetTracker,
  onLogoutThisDeviceOnly,
  onResetActivities,
  onOpenVideoTour,
  onSimulateAutoReset,
  onUpdateSelectedSubjects,
  onUpdateProfile,
  onTriggerLaunchTransition,
  isIncompleteProfile = false,
  onCompleteProfile,
  onCloudAccountConnected,
  onCloudAccountLogout,
  cloudAuthSessionTick = 0,
  isCloudSessionVerified = false,
  initialOpenSection = null,
}) => {
  const isGuestLocked = isIncompleteProfile || !profile?.id || profile.id === 'guest-preview';
  const [showProfileResetConfirm, setShowProfileResetConfirm] = useState(false);
  const triggerCompleteProfile = () => {
    onCompleteProfile?.();
  };

  // Toast alert notification
  const [notificationToast, setNotificationToast] = useState<string | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const showToast = (message: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setNotificationToast(message);
    toastTimeoutRef.current = setTimeout(() => {
      setNotificationToast(null);
    }, 3500);
  };

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  // Sub-tab organization & profile menu state
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [activeSettingsTab, setActiveSettingsTab] = useState<'account' | 'syllabus' | 'preferences'>(() => {
    if (initialOpenSection === 'alerts') return 'preferences';
    return 'account';
  });
  const [openPrefAccordion, setOpenPrefAccordion] = useState<'medium' | 'font' | null>(null);

  useEffect(() => {
    if (initialOpenSection === 'alerts') {
      setActiveSettingsTab('preferences');
    } else if (initialOpenSection === 'cloud' || initialOpenSection === 'goals') {
      setActiveSettingsTab('account');
    }
  }, [initialOpenSection]);

  // ========================================================
  // 0. Cross-Device Google Account Live Sync State
  // ========================================================
  const [cloudBusy, setCloudBusy] = useState<boolean>(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const activeCloudToken = getInMemoryAuthToken();
  const activeCloudUsername = getInMemoryAuthUsername() || profile.username || '';
  const isCloudSessionActive = Boolean(activeCloudToken || isCloudSessionVerified);

  useEffect(() => {
    setCloudError(null);
  }, [profile.username, cloudAuthSessionTick]);

  const handleCloudGoogleSignIn = async () => {
    if (isGuestLocked || cloudBusy) return;
    setCloudError(null);
    setCloudBusy(true);
    try {
      const res = await signInWithGoogleAccount(profile);
      if (!res.ok || !res.profile || !res.token || !res.username) {
        setCloudError(res.error || 'Google sign-in failed. Please try again.');
        return;
      }
      onCloudAccountConnected?.(res.profile, {
        token: res.token,
        username: res.username,
      });
      showToast(
        res.action === 'restored'
          ? `Signed in & restored ${res.username} ✓`
          : `Google live sync enabled for ${res.username} ✓`
      );
    } catch (err: any) {
      setCloudError(err?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleManualCloudPush = async () => {
    if (!isCloudSessionActive || cloudBusy) return;
    setCloudError(null);
    setCloudBusy(true);
    try {
      const res = await saveAccountProfile(profile, activeCloudToken);
      if (!res.ok) {
        setCloudError(res.error || 'Could not push progress to cloud.');
        return;
      }
      if (onUpdateProfile) {
        onUpdateProfile({
          ...profile,
          username: activeCloudUsername || profile.username,
          lastCloudSyncedAt: res.lastSyncedAt || new Date().toISOString(),
        });
      }
      showToast('Progress saved to your cloud account ✓');
    } catch (err: any) {
      setCloudError(err?.message || 'Could not push progress to cloud.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleManualCloudPull = async () => {
    if (!isCloudSessionActive || cloudBusy) return;
    setCloudError(null);
    setCloudBusy(true);
    try {
      const res = await fetchAccountProfile(activeCloudToken);
      if (!res.ok || !res.profile) {
        setCloudError(res.error || 'Could not restore progress from cloud.');
        return;
      }
      onCloudAccountConnected?.(res.profile, {
        token: activeCloudToken || '',
        username: res.username || activeCloudUsername,
      });
      showToast(`Restored latest progress for ${res.username || activeCloudUsername} ✓`);
    } catch (err: any) {
      setCloudError(err?.message || 'Could not restore progress from cloud.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleCloudSignOut = async () => {
    setCloudError(null);
    await onCloudAccountLogout?.();
    showToast('Signed out from cloud session (local progress kept safely)');
  };

  const profileMenuRef = useRef<HTMLDivElement>(null);
  const mediumDropdownRef = useRef<HTMLDivElement>(null);
  const fontDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setIsProfileMenuOpen(false);
      }
      if (
        !mediumDropdownRef.current?.contains(target) &&
        !fontDropdownRef.current?.contains(target)
      ) {
        setOpenPrefAccordion(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsProfileMenuOpen(false);
        setOpenPrefAccordion(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // ========================================================
  // 1. Scholar Profile Form State (Strictly CBSE Class 10)
  // ========================================================
  const [name, setName] = useState(profile.name || '');
  const board = 'CBSE';
  const [targetPercentage, setTargetPercentage] = useState(profile.targetPercentage || 95);
  const [firstPaperDate, setFirstPaperDate] = useState(profile.firstPaperDate || '15/02/2027');
  const [dailyHourGoal, setDailyHourGoal] = useState(profile.dailyHourGoal || 4);

  useEffect(() => {
    setName(profile.name || '');
    setTargetPercentage(profile.targetPercentage || 95);
    setFirstPaperDate(profile.firstPaperDate || '15/02/2027');
    setDailyHourGoal(profile.dailyHourGoal || 4);
  }, [profile.id, profile.name, profile.targetPercentage, profile.firstPaperDate, profile.dailyHourGoal]);

  const handleSaveProfile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!onUpdateProfile) return;

    const trimmedName = name.trim() || 'Class 10 Scholar';
    try {
      localStorage.setItem('zenith_student_name', trimmedName);
    } catch {}
    const updated: Profile = {
      ...profile,
      name: trimmedName,
      board: 'CBSE',
      targetPercentage: Math.max(50, Math.min(100, Number(targetPercentage) || 95)),
      firstPaperDate: firstPaperDate.trim() || '15/02/2027',
      dailyHourGoal: Math.max(1, Math.min(16, Number(dailyHourGoal) || 4)),
    };

    onUpdateProfile(updated);
    showToast('Scholar profile saved ✓');
  };

  // ========================================================
  // 2. Daily Exam Countdown Notifications (Default Device Sound Only)
  // ========================================================
  const [reminderEnabled, setReminderEnabled] = useState(
    profile.notificationSettings?.enabled !== false
  );

  useEffect(() => {
    setReminderEnabled(profile.notificationSettings?.enabled !== false);
  }, [profile.notificationSettings?.enabled]);

  const handleToggleReminder = async (newEnabled: boolean) => {
    setReminderEnabled(newEnabled);
    setDeviceDailyNotifConfirmed(newEnabled);
    const updatedProfile: Profile = {
      ...profile,
      notificationSettings: {
        ...profile.notificationSettings,
        enabled: newEnabled,
        morningReminderTime: profile.notificationSettings?.morningReminderTime || '05:00',
      },
    };

    if (newEnabled) {
      try {
        localStorage.removeItem('zenith_notifs_paused_inactivity');
        localStorage.setItem('zenith_last_visit_timestamp', String(Date.now()));
      } catch {}
      // Request permission synchronously first so browser keeps the user-gesture token
      const perm = await requestNotificationPermission();
      if (perm === 'granted') {
        void ensurePushSubscription(updatedProfile, { forceSync: true });
        const result = await sendMorningStudyReminder(
          updatedProfile,
          currentLanguage,
          false,
          'targets',
          { bypassInactivityPause: true }
        );
        if (result.sentToDevice) {
          showToast('Daily alerts active for 5 AM, 12 PM, 4 PM & 8 PM 🔔');
        } else {
          showToast('Notifications allowed — open in your main browser tab if preview blocks alerts.');
        }
      } else if (perm === 'denied') {
        showToast('Blocked in browser settings — allow notifications for this site to receive device alerts.');
      } else {
        showToast('Tap "Allow" on your browser popup to send notifications to your device.');
      }
    } else {
      void unsubscribePushNotifications();
      void syncDailyNotificationScheduleToSW(updatedProfile, currentLanguage);
      showToast('Exam countdown notifications turned off.');
    }

    if (onUpdateProfile) {
      onUpdateProfile(updatedProfile);
    }
  };

  const handleTestMorningReminder = async () => {
    await sendMorningStudyReminder(profile, currentLanguage, true, 'screens');
    showToast('Notification preview launched 🔔');
  };

  const handleSendLiveCountdownNotification = async () => {
    // Request permission FIRST before any other await so browser shows the prompt
    const perm = await requestNotificationPermission();
    if (perm === 'granted') {
      void ensurePushSubscription(profile, { forceSync: true });
    }
    const result = await sendMorningStudyReminder(profile, currentLanguage, false, 'targets', {
      bypassInactivityPause: true,
    });
    if (result.sentToDevice) {
      showToast('Sent to your device notification bar (default sound) 🔔');
    } else if (perm === 'denied') {
      showToast('Blocked in browser settings — allow notifications in your browser lock icon.');
    } else if (typeof window !== 'undefined' && window.self !== window.top) {
      showToast('Open Goalbeam in a standalone browser tab to receive device notifications.');
    } else {
      showToast('Allow browser notification permission to send alerts to your device.');
    }
  };

  // ========================================================
  // 3. Enrolled CBSE Subjects & Chapter Checkbox Picker
  // ========================================================
  const enrolledSubjectIds = Array.isArray(profile.selectedSubjectIds)
    ? profile.selectedSubjectIds
    : DEFAULT_SELECTED_SUBJECT_IDS;

  const [chapterPickerSubject, setChapterPickerSubject] = useState<Subject | null>(null);
  const [tempSelectedChapterIds, setTempSelectedChapterIds] = useState<string[]>([]);
  const [settingsSubjectSearch, setSettingsSubjectSearch] = useState('');
  const [settingsMediumSearch, setSettingsMediumSearch] = useState('');
  const [subjectStreamTab, setSubjectStreamTab] = useState<'all' | 'core' | 'language' | 'elective' | 'skill'>('all');
  const [modalChapterSearch, setModalChapterSearch] = useState('');
  const [catalogSearchLoading, setCatalogSearchLoading] = useState(false);
  const [catalogSearchPanel, setCatalogSearchPanel] = useState<{
    section: 'subjects' | 'boards' | 'languages';
    summary: string;
    pdfLinks: Array<{ title: string; url: string; isPdf?: boolean }>;
  } | null>(null);
  const [inAppSyllabusDoc, setInAppSyllabusDoc] = useState<InAppReaderDocument | null>(null);

  const handleSettingsGoogleCatalogSearch = async (
    section: 'subjects' | 'boards' | 'languages',
    customQuery?: string
  ) => {
    setCatalogSearchLoading(true);
    try {
      const res = await fetch('/api/search-education-catalog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: section,
          board,
          query: customQuery || '',
        }),
      });
      const data = await res.json();
      setCatalogSearchPanel({
        section,
        summary: data.summary || '',
        pdfLinks: Array.isArray(data.pdfLinks) ? data.pdfLinks : [],
      });
    } catch {
      setCatalogSearchPanel({
        section,
        summary: 'Verified CBSE Class 10 official syllabus & NCERT academic guides (open inside app).',
        pdfLinks: [
          { title: 'CBSE Class 10 Official Curriculum Blueprint', url: '#portal-curriculum', isPdf: false },
          { title: 'NCERT Rationalized Textbooks Directory', url: '#portal-ncert-books', isPdf: false },
        ],
      });
    } finally {
      setCatalogSearchLoading(false);
    }
  };

  const openInAppSyllabusViewer = (subjectObj?: Subject, chapterFocus?: { no: number; name: string }) => {
    const targetSub = subjectObj || enrolledSubjects[0] || CLASS_10_SUBJECTS[0];
    const baseDoc = buildSubjectSyllabusDocument(targetSub);
    if (chapterFocus) {
      setInAppSyllabusDoc({
        ...baseDoc,
        title: `${targetSub.name} · Ch ${chapterFocus.no}: ${chapterFocus.name}`,
        subtitle: `Official CBSE Class 10 Syllabus Unit Breakdown · Code ${targetSub.code}`,
      });
      return;
    }
    setInAppSyllabusDoc(baseDoc);
  };

  const handleSubjectClick = (sub: Subject) => {
    const isEnrolled = enrolledSubjectIds.includes(sub.id);

    if (isEnrolled) {
      if (enrolledSubjectIds.length <= 1) {
        showToast('At least 1 CBSE subject must remain active.');
        return;
      }
      const updatedSubjectIds = enrolledSubjectIds.filter((id) => id !== sub.id);
      const updatedSyllabus = { ...profile.examSyllabus, [sub.id]: [] };

      if (onUpdateProfile) {
        onUpdateProfile({
          ...profile,
          selectedSubjectIds: updatedSubjectIds,
          examSyllabus: updatedSyllabus,
        });
      } else {
        onUpdateSelectedSubjects?.(updatedSubjectIds);
      }
      showToast(`${sub.name} turned OFF.`);
    } else {
      const allChIds = sub.groups.flatMap((g) => g.chapters.map((c) => c.id));
      const existing = profile.examSyllabus[sub.id];
      const initialSelection = existing && existing.length > 0 ? existing : allChIds;
      setTempSelectedChapterIds(initialSelection);
      setChapterPickerSubject(sub);
    }
  };

  const handleEditChaptersOnly = (e: React.MouseEvent, sub: Subject) => {
    e.stopPropagation();
    const allChIds = sub.groups.flatMap((g) => g.chapters.map((c) => c.id));
    const existing = profile.examSyllabus[sub.id];
    setTempSelectedChapterIds(existing && existing.length > 0 ? existing : allChIds);
    setChapterPickerSubject(sub);
  };

  const handleToggleChapterCheckbox = (chId: string) => {
    setTempSelectedChapterIds((prev) =>
      prev.includes(chId) ? prev.filter((id) => id !== chId) : [...prev, chId]
    );
  };

  const handleSelectAllChaptersInModal = () => {
    if (!chapterPickerSubject) return;
    const allIds = chapterPickerSubject.groups.flatMap((g) => g.chapters.map((c) => c.id));
    setTempSelectedChapterIds(allIds);
  };

  const handleDeselectAllChaptersInModal = () => {
    setTempSelectedChapterIds([]);
  };

  const handleSaveChaptersAndEnable = () => {
    if (!chapterPickerSubject) return;
    if (tempSelectedChapterIds.length === 0) {
      showToast('Please select at least 1 chapter.');
      return;
    }

    const updatedSubjectIds = Array.from(new Set([...enrolledSubjectIds, chapterPickerSubject.id]));
    const updatedSyllabus = {
      ...profile.examSyllabus,
      [chapterPickerSubject.id]: tempSelectedChapterIds,
    };

    if (onUpdateProfile) {
      onUpdateProfile({
        ...profile,
        selectedSubjectIds: updatedSubjectIds,
        examSyllabus: updatedSyllabus,
      });
    } else {
      onUpdateSelectedSubjects?.(updatedSubjectIds);
    }

    const subName = chapterPickerSubject.name;
    const count = tempSelectedChapterIds.length;
    setChapterPickerSubject(null);
    showToast(`${subName} saved with ${count} chapters ✓`);
  };

  const handleSelectCoreSubjects = () => {
    const core = DEFAULT_SELECTED_SUBJECT_IDS;
    const updatedSyllabus = { ...profile.examSyllabus };
    CLASS_10_SUBJECTS.forEach((sub) => {
      if (core.includes(sub.id) && (!updatedSyllabus[sub.id] || updatedSyllabus[sub.id].length === 0)) {
        updatedSyllabus[sub.id] = sub.groups.flatMap((g) => g.chapters.map((c) => c.id));
      }
    });
    if (onUpdateProfile) {
      onUpdateProfile({
        ...profile,
        selectedSubjectIds: core,
        examSyllabus: updatedSyllabus,
      });
    } else {
      onUpdateSelectedSubjects?.(core);
    }
    showToast('Reset to 5 core subjects ✓');
  };

  const handleSelectAllSubjects = () => {
    const all = CLASS_10_SUBJECTS.map((s) => s.id);
    const updatedSyllabus = { ...profile.examSyllabus };
    CLASS_10_SUBJECTS.forEach((sub) => {
      if (!updatedSyllabus[sub.id] || updatedSyllabus[sub.id].length === 0) {
        updatedSyllabus[sub.id] = sub.groups.flatMap((g) => g.chapters.map((c) => c.id));
      }
    });
    if (onUpdateProfile) {
      onUpdateProfile({
        ...profile,
        selectedSubjectIds: all,
        examSyllabus: updatedSyllabus,
      });
    } else {
      onUpdateSelectedSubjects?.(all);
    }
    showToast(`All ${all.length} subjects selected ✓`);
  };

  // ========================================================
  // 4. Font Options
  // ========================================================
  const fontOptions: Array<{ key: FontMode; name: string; tag: string; sample: string; fontFamily: string }> = [
    { key: 'sans', name: 'System Clean', tag: 'Default Sans', sample: 'Class 10 CBSE Board Mastery', fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' },
    { key: 'cursive', name: 'Handwritten Notes', tag: 'Topper Notes', sample: 'CBSE 10th Handwriting Formulae', fontFamily: '"Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Sans MS", cursive' },
    { key: 'dancing', name: 'Script Signature', tag: 'Calligraphy', sample: 'Toppers Vault Signature 100%', fontFamily: '"Brush Script MT", "Snell Roundhand", "Segoe Script", cursive' },
    { key: 'serif', name: 'Classical Textbook', tag: 'NCERT Textbook', sample: 'Theorem 1.1 Fundamental Arithmetic', fontFamily: 'Georgia, Cambria, "Times New Roman", serif' },
    { key: 'mono', name: 'System Monospace', tag: 'STEM / Coding', sample: 'def cbse_target(): return 100', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' },
    { key: 'rounded', name: 'Rounded Friendly', tag: 'Youth Focus', sample: 'Daily 4-Hour Focused Study Habit', fontFamily: 'ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, sans-serif' },
    { key: 'display', name: 'Bold Editorial', tag: 'Syllabus Matrix', sample: '7 Stages Milestones Completed', fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
  ];

  const handleFontSelect = (key: FontMode) => {
    onFontChange(key);
    setOpenPrefAccordion(null);
    const label = fontOptions.find((f) => f.key === key)?.name || key;
    showToast(`Font updated to ${label} ✓`);
  };

  // ========================================================
  // 5. Language Selection
  // ========================================================
  const handleLanguageSelect = (lang: LanguageMode) => {
    onLanguageChange(lang);
    setOpenPrefAccordion(null);
    showToast(`Study medium set to ${SUPPORTED_LANGUAGES.find((l) => l.code === lang)?.name} ✓`);
  };

  // ========================================================
  // 6. Study References & Completion Stages Management
  // ========================================================
  const [selectedStages, setSelectedStages] = useState<StageDefinition[]>(() => {
    return getProfileStages(profile);
  });
  const [stagesSearchQuery, setStagesSearchQuery] = useState('');
  const [isAddCustomStageOpen, setIsAddCustomStageOpen] = useState(false);
  const [customStageName, setCustomStageName] = useState('');
  const [customStageShortLabel, setCustomStageShortLabel] = useState('');
  const [customStageEmoji, setCustomStageEmoji] = useState('📌');
  const [customStageDesc, setCustomStageDesc] = useState('');
  const [customStagesList, setCustomStagesList] = useState<StageDefinition[]>(() => {
    if (profile?.selectedStages) {
      const defaultKeys = new Set(CATALOG_STAGES_OPTIONS.map((s) => s.key));
      return profile.selectedStages.filter((s) => s.key !== 'oswaal_arihant' && !defaultKeys.has(s.key));
    }
    return [];
  });

  useEffect(() => {
    setSelectedStages(getProfileStages(profile));
  }, [profile.id, profile.selectedStages]);

  const handleToggleStage = (st: StageDefinition) => {
    if (st.isCompulsory || st.key === 'ncert' || st.key === 'ref_book') {
      showToast('NCERT (#1) & Reference Books (#2) are compulsory and cannot be removed.');
      return;
    }
    const isSelected = selectedStages.some((s) => s.key === st.key);
    if (isSelected) {
      const updated = sortStagesByPriority(selectedStages.filter((s) => s.key !== st.key));
      setSelectedStages(updated);
      if (onUpdateProfile) {
        onUpdateProfile({ ...profile, selectedStages: updated });
      }
      showToast(`Removed "${st.shortLabel}"`);
    } else {
      const updated = sortStagesByPriority([...selectedStages, st]);
      setSelectedStages(updated);
      if (onUpdateProfile) {
        onUpdateProfile({ ...profile, selectedStages: updated });
      }
      showToast(`Added "${st.shortLabel}" ✓`);
    }
  };

  const handleAddCustomStage = () => {
    if (!customStageName.trim()) {
      showToast('Please enter a name for your custom reference.');
      return;
    }
    const newKey = `custom_${Date.now()}`;
    const newStage: StageDefinition = {
      key: newKey,
      label: customStageName.trim(),
      shortLabel: customStageShortLabel.trim() || customStageName.trim().slice(0, 10),
      description: customStageDesc.trim() || customStageName.trim(),
      emoji: customStageEmoji || '📌',
      icon: 'Bookmark',
    };
    const updatedCustom = [...customStagesList, newStage];
    const updatedSelected = sortStagesByPriority([...selectedStages, newStage]);
    setCustomStagesList(updatedCustom);
    setSelectedStages(updatedSelected);
    if (onUpdateProfile) {
      onUpdateProfile({ ...profile, selectedStages: updatedSelected });
    }
    setCustomStageName('');
    setCustomStageShortLabel('');
    setCustomStageDesc('');
    setIsAddCustomStageOpen(false);
    showToast(`Added "${newStage.shortLabel}" ✓`);
  };

  // Derived concise summaries for compact triggers
  const enrolledSubjects = CLASS_10_SUBJECTS.filter((s) => enrolledSubjectIds.includes(s.id));
  const totalActiveChapters = enrolledSubjects.reduce(
    (sum, s) => sum + (profile.examSyllabus[s.id]?.length || 0),
    0
  );
  const activeLanguageObj =
    SUPPORTED_LANGUAGES.find((l) => l.code === currentLanguage) || SUPPORTED_LANGUAGES[0];
  const activeFontObj = fontOptions.find((f) => f.key === currentFont) || fontOptions[0];
  const activeSoundName = 'Default Device Sound';

  return (
    <div className="space-y-3 pb-16 animate-in fade-in min-w-0 max-w-5xl mx-auto">
      {/* Toast Alert */}
      {notificationToast && (
        <div className="fixed top-16 right-3 left-3 sm:left-auto sm:right-4 z-50 bg-[var(--bg-card)] text-[var(--text-primary)] px-4 py-2 rounded-xl shadow-2xl flex items-center gap-2 border border-[var(--accent-primary)] text-xs font-bold max-w-sm sm:max-w-md ml-auto animate-in slide-in-from-top-3">
          <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
          <span>{notificationToast}</span>
        </div>
      )}

      {/* ========================================================
          1. COMPACT PROFILE HERO & ACCOUNT ACTION BAR
         ======================================================== */}
      <div
        data-guide-target="settings-workspace"
        className="relative z-20 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-3.5 pb-3 pt-5 sm:px-4 sm:pb-3.5 sm:pt-6 shadow-sm"
      >
        <CardSnowCap variant="wide" className="rounded-t-xl" />
        <CardSectionSnowfall density="hero" className="rounded-t-xl" />
        <div className="relative z-30 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Identity Summary */}
          <div className="flex items-center gap-3 min-w-0">
            <ScholarBoyAvatar size="md" className="shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h1 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] truncate leading-tight">
                  {isGuestLocked ? 'Edit Profile' : profile.name}
                </h1>
                <InfoTooltip text="Switch scholar profiles, add a new profile, or open any dropdown below to update your goals, subjects, study medium & alerts." />
              </div>
              <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
                {isGuestLocked ? (
                  <span>Complete setup to unlock personalized goals, switching &amp; sync</span>
                ) : (
                  <>
                    <span className="font-semibold text-[var(--text-primary)]">Target {profile.targetPercentage}%</span>
                    <span aria-hidden="true">·</span>
                    <span>{profile.dailyHourGoal || 4}h/day</span>
                    <span aria-hidden="true">·</span>
                    <span>{enrolledSubjectIds.length} Subjects</span>
                    <span aria-hidden="true">·</span>
                    <span>1st Paper {profile.firstPaperDate || '15/02/2027'}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Compact Action Strip: Profile Switcher Dropdown + Add New + Reset */}
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {profiles.length > 1 && onSelectProfile && (
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsProfileMenuOpen((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:border-blue-400 border border-blue-500/65 text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-normal text-center max-w-full"
                >
                  <Users className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span>Switch ({profiles.length})</span>
                  {isProfileMenuOpen ? (
                    <ChevronUp className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
                  )}
                </button>

                {isProfileMenuOpen && (
                  <div className="absolute left-0 md:left-auto md:right-0 top-full mt-1.5 w-60 max-w-[calc(100vw-2.5rem)] max-h-[60dvh] overflow-y-auto rounded-xl bg-[var(--bg-card)] border border-[var(--accent-primary)] shadow-2xl p-1.5 z-50 space-y-1 animate-in fade-in zoom-in-95">
                    {profiles.map((p) => {
                      const isActive = !isGuestLocked && p.id === profile.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onSelectProfile(p.id);
                            setIsProfileMenuOpen(false);
                            showToast(`Switched profile to ${p.name} ✓`);
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-[var(--bg-elevated)] text-[var(--accent-primary)] font-extrabold'
                              : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] font-semibold'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="block truncate">{p.name}</span>
                            <span className="text-[10px] text-[var(--text-muted)] font-normal tabular-nums block">
                              Target {p.targetPercentage}% · {p.dailyHourGoal || 4}h/day
                            </span>
                          </div>
                          {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {onNewProfile && (
              <button
                type="button"
                onClick={onNewProfile}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] hover:border-blue-400 border border-blue-500/65 text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-normal text-center max-w-full"
              >
                <Plus className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                <span>Add Profile</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowProfileResetConfirm(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] hover:border-rose-400 border border-rose-500/80 text-rose-400 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-normal text-center max-w-full"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Three-Option Reset Modal: 1. Reset Profile  2. Reset Activities  3. Logout from this device only */}
      {showProfileResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl p-5 space-y-3.5 animate-in zoom-in-95 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <RotateCcw className="w-5 h-5 shrink-0 text-rose-400" />
                <h3 className="font-extrabold text-sm sm:text-base text-[var(--text-primary)]">
                  Choose Reset / Logout Option
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileResetConfirm(false)}
                className="p-1.5 rounded-lg text-rose-400 border border-rose-500/75 hover:border-rose-400 hover:bg-rose-500/15 cursor-pointer transition-colors"
                aria-label="Close reset options"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {/* Option 1: Reset Profile */}
              <button
                type="button"
                onClick={() => {
                  setShowProfileResetConfirm(false);
                  onResetTracker();
                }}
                className="w-full text-left p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-rose-500/80 hover:border-rose-400 transition-colors cursor-pointer flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-[var(--bg-card)] border border-rose-500/50 text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                    1. Reset Profile
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                    Clears your profile and takes you straight to Step 1 to enter your name and choose all setup steps again.
                  </p>
                </div>
              </button>

              {/* Option 2: Reset Activities */}
              <button
                type="button"
                onClick={() => {
                  setShowProfileResetConfirm(false);
                  onResetActivities?.();
                  showToast('Chapter activities cleared! All In Progress & Completed marks reset ✓');
                }}
                className="w-full text-left p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-amber-500/75 hover:border-amber-400 transition-colors cursor-pointer flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-[var(--bg-card)] border border-amber-500/50 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                    2. Reset Activities
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                    Resets only what you marked In Progress or Completed in the Chapters section while keeping your profile.
                  </p>
                </div>
              </button>

              {/* Option 3: Logout from this device only */}
              <button
                type="button"
                onClick={() => {
                  setShowProfileResetConfirm(false);
                  if (onLogoutThisDeviceOnly) {
                    onLogoutThisDeviceOnly();
                  } else {
                    onResetTracker();
                  }
                }}
                className="w-full text-left p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-blue-500/70 hover:border-blue-400 transition-colors cursor-pointer flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-[var(--bg-card)] border border-blue-500/50 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                  <LogOut className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                    3. Logout from this device only
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                    {activeCloudUsername
                      ? `Signs out and clears local storage on this browser only. Your Google-synced progress (${activeCloudUsername}) remains safely stored for any device.`
                      : 'Signs out from this browser only without deleting any Google-synced progress.'}
                  </p>
                </div>
              </button>
            </div>

            <div className="flex items-center justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowProfileResetConfirm(false)}
                className="px-3.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-blue-400 text-[var(--text-primary)] text-xs font-semibold cursor-pointer transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          2. CLEAN 3-TAB SETTINGS WORKSPACE
         ======================================================== */}
      <div
        data-guide-target="settings-sections"
        className="space-y-3"
      >
        <SubTabs
          ariaLabel="Settings sections"
          activeTab={activeSettingsTab}
          onChange={setActiveSettingsTab}
          tabs={[
            { id: 'account', label: 'Account & Targets', icon: Cloud },
            { id: 'syllabus', label: 'Subjects & Stages', icon: BookOpen, badge: enrolledSubjectIds.length },
            { id: 'preferences', label: 'Appearance & Alerts', icon: Bell },
          ]}
        />

        {/* TAB 1: ACCOUNT & TARGETS */}
        {activeSettingsTab === 'account' && (
          <div className="space-y-3 animate-in fade-in">
            {/* Cross-Device Google Account Live Sync */}
            <div
              className={`rounded-xl bg-[var(--bg-card)] border p-4 space-y-3 shadow-sm ${
                isCloudSessionActive ? 'border-emerald-500/55' : 'border-[var(--border-color)]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  <Cloud className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
                      Cross-Device Google Account Sync
                    </h2>
                    <InfoTooltip text="Sign in once with your Google account. Any updates you make automatically sync live on every other device using the same Google account." />
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {isCloudSessionActive
                      ? `Connected (${activeCloudUsername}) · Live auto-sync active`
                      : profile.username
                      ? `Previously synced (${profile.username}) · Sign in with Google to resume`
                      : 'Connect your Google account to auto-update changes across all devices'}
                  </p>
                </div>
              </div>

              {isGuestLocked ? (
                <LockedFeatureOverlay
                  variant="compact"
                  featureLabel="Google Account Sync"
                  onCompleteProfile={triggerCompleteProfile}
                >
                  <div className="h-12" />
                </LockedFeatureOverlay>
              ) : isCloudSessionActive ? (
                <div className="space-y-3">
                  <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                          Connected with Google: {activeCloudUsername}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {profile.lastCloudSyncedAt
                            ? `Live auto-sync active · Last synced ${new Date(profile.lastCloudSyncedAt).toLocaleString()}`
                            : 'Any changes automatically update on all devices signed into this Google account'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {cloudError && (
                    <div className="rounded-lg bg-[var(--bg-elevated)] border border-rose-500/40 px-3 py-2 text-xs text-rose-400 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{cloudError}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={cloudBusy}
                      onClick={handleManualCloudPush}
                      className="px-3.5 py-2 rounded-lg bg-[var(--accent-primary)] border border-blue-500/70 hover:opacity-90 disabled:opacity-60 text-[var(--text-inverse)] font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-opacity"
                    >
                      {cloudBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>Sync Now</span>
                    </button>

                    <button
                      type="button"
                      disabled={cloudBusy}
                      onClick={handleManualCloudPull}
                      className="px-3.5 py-2 rounded-lg bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-blue-400 disabled:opacity-60 text-[var(--text-primary)] font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors max-w-full whitespace-normal text-left"
                    >
                      <Cloud className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                      <span>Restore Latest from Cloud</span>
                    </button>

                    <button
                      type="button"
                      disabled={cloudBusy}
                      onClick={handleCloudSignOut}
                      className="sm:ml-auto px-3 py-2 rounded-lg bg-[var(--bg-elevated)] hover:border-rose-400 text-rose-400 border border-rose-500/80 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5 shrink-0" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {cloudError && (
                    <div className="rounded-lg bg-[var(--bg-elevated)] border border-rose-500/40 px-3 py-2 text-xs text-rose-400 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{cloudError}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Uses Google sign-in — no separate password needed.
                    </span>
                    <button
                      type="button"
                      disabled={cloudBusy}
                      onClick={handleCloudGoogleSignIn}
                      className="w-full sm:w-auto py-2.5 px-4 rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition-opacity shadow-sm disabled:opacity-60"
                    >
                      {cloudBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : (
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>Continue with Google</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Scholar Profile & Board Goals */}
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3 shadow-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
                    Scholar Profile &amp; Board Goals
                  </h2>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate tabular-nums">
                    {name || 'Class 10 Scholar'} · Target {targetPercentage}% · {dailyHourGoal}h/day
                  </p>
                </div>
              </div>

              {(() => {
                const goalsPanel = (
                  <form onSubmit={handleSaveProfile} className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                      <div>
                        <label className="text-[10px] font-bold text-[var(--text-muted)] block mb-1">
                          Scholar Name
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Enter name..."
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] focus:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-[var(--text-muted)] block mb-1">
                          Target Score (%)
                        </label>
                        <input
                          type="number"
                          min="50"
                          max="100"
                          value={targetPercentage}
                          onChange={(e) => setTargetPercentage(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] focus:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] tabular-nums focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-[var(--text-muted)] block mb-1">
                          1st Paper (DD/MM/YYYY)
                        </label>
                        <input
                          type="text"
                          value={firstPaperDate}
                          onChange={(e) => setFirstPaperDate(e.target.value)}
                          placeholder="15/02/2027"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] focus:border-[var(--accent-primary)] text-xs font-mono font-semibold text-[var(--text-primary)] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-[var(--text-muted)] block mb-1">
                          Daily Goal (Hours)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="16"
                          value={dailyHourGoal}
                          onChange={(e) => setDailyHourGoal(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] focus:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] tabular-nums focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="py-1.5 px-4 rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-opacity shadow-sm whitespace-nowrap shrink-0"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Changes</span>
                      </button>
                    </div>
                  </form>
                );

                return isGuestLocked ? (
                  <LockedFeatureOverlay
                    variant="compact"
                    featureLabel="Scholar Profile"
                    onCompleteProfile={triggerCompleteProfile}
                  >
                    {goalsPanel}
                  </LockedFeatureOverlay>
                ) : (
                  goalsPanel
                );
              })()}
            </div>
          </div>
        )}

        {/* TAB 2: SUBJECTS & STAGES */}
        {activeSettingsTab === 'syllabus' && (
          <div className="space-y-3 animate-in fade-in">
            {/* CBSE Subjects Card */}
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
                      CBSE Subjects ({enrolledSubjectIds.length}/{CLASS_10_SUBJECTS.length})
                    </h2>
                    <p className="text-[11px] text-[var(--text-secondary)] tabular-nums truncate">
                      {totalActiveChapters} Active Exam Chapters across enrolled subjects
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                  <button
                    type="button"
                    onClick={handleSelectCoreSubjects}
                    className="text-[11px] font-semibold text-[var(--text-primary)] hover:border-blue-400 bg-[var(--bg-elevated)] px-2.5 py-1 rounded-md border border-blue-500/65 cursor-pointer whitespace-normal text-center transition-colors"
                  >
                    5 Core
                  </button>
                  <button
                    type="button"
                    onClick={handleSelectAllSubjects}
                    className="text-[11px] font-semibold text-[var(--text-primary)] hover:border-blue-400 bg-[var(--bg-elevated)] px-2.5 py-1 rounded-md border border-blue-500/65 cursor-pointer whitespace-normal text-center transition-colors"
                  >
                    All {CLASS_10_SUBJECTS.length}
                  </button>
                  <button
                    type="button"
                    onClick={() => openInAppSyllabusViewer()}
                    className="text-[11px] font-semibold text-[var(--accent-primary)] bg-[var(--bg-elevated)] hover:border-blue-400 px-2.5 py-1 rounded-md border border-blue-500/65 inline-flex items-center gap-1 cursor-pointer whitespace-normal text-center transition-colors"
                  >
                    <FileText className="w-3 h-3 shrink-0" />
                    <span>View Syllabus</span>
                  </button>
                </div>
              </div>

              {(() => {
                const subjectsPanel = (
                  <div className="space-y-2.5">
                    {/* Active Enrolled Subjects Compact Chips */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {enrolledSubjects.map((sub) => {
                        const chCount = (profile.examSyllabus[sub.id] || []).length;
                        return (
                          <div
                            key={sub.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-emerald-500/50 text-[11px]"
                          >
                            <button
                              type="button"
                              onClick={() => handleSubjectClick(sub)}
                              className="flex items-center gap-1 font-bold text-[var(--text-primary)] hover:text-rose-400 cursor-pointer"
                              title={`Click to turn OFF ${sub.name}`}
                            >
                              <CheckSquare className="w-3 h-3 text-emerald-500 shrink-0" />
                              <span>{getLocalizedSubjectName(sub.id, sub.name, currentLanguage)}</span>
                              <span className="text-[10px] text-[var(--text-muted)] font-mono tabular-nums">({chCount})</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                setModalChapterSearch('');
                                handleEditChaptersOnly(e, sub);
                              }}
                              className="text-[10px] px-1 rounded bg-[var(--bg-card)] text-[var(--accent-primary)] hover:underline font-bold cursor-pointer"
                              title={`Edit exam chapters for ${sub.name}`}
                            >
                              Edit
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Search + Google Search PDFs */}
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1 min-w-0">
                        <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-2 pointer-events-none" />
                        <AutoGrowPromptInput
                          value={settingsSubjectSearch}
                          onValueChange={setSettingsSubjectSearch}
                          placeholder={`Search ${CLASS_10_SUBJECTS.length} subjects or code (086, 041)...`}
                          maxHeightPx={80}
                          ariaLabel="Search CBSE subjects"
                          className="w-full pl-8 pr-6 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                        {settingsSubjectSearch && (
                          <button
                            type="button"
                            onClick={() => setSettingsSubjectSearch('')}
                            className="absolute right-2 top-1.5 text-[10px] text-[var(--text-secondary)] cursor-pointer"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSettingsGoogleCatalogSearch('subjects', settingsSubjectSearch)}
                        disabled={catalogSearchLoading}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:border-blue-400 border border-blue-500/65 text-[var(--accent-primary)] font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50 whitespace-nowrap transition-colors"
                      >
                        <Globe className="w-3 h-3" />
                        <span>{catalogSearchLoading ? '...' : 'PDFs'}</span>
                      </button>
                    </div>

                    {/* Stream Tabs */}
                    <div className="flex items-center gap-1 flex-wrap">
                      {([
                        { id: 'all', label: `All (${CLASS_10_SUBJECTS.length})` },
                        { id: 'core', label: 'Core' },
                        { id: 'language', label: 'Languages' },
                        { id: 'elective', label: 'Electives' },
                        { id: 'skill', label: 'Skill' },
                      ] as const).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setSubjectStreamTab(tab.id)}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer border whitespace-nowrap ${
                            subjectStreamTab === tab.id
                              ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-bold'
                              : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {catalogSearchPanel?.section === 'subjects' && (
                      <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[var(--accent-primary)] text-[10px]">Verified Syllabus PDFs</span>
                          <button
                            type="button"
                            onClick={() => setCatalogSearchPanel(null)}
                            className="text-[10px] text-[var(--text-muted)] cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                        <p className="text-[var(--text-secondary)]">{catalogSearchPanel.summary}</p>
                        {catalogSearchPanel.pdfLinks.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {catalogSearchPanel.pdfLinks.slice(0, 4).map((lnk, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  const matchedPortal = IN_APP_OFFICIAL_PORTALS.find((p) =>
                                    lnk.url?.includes(p.id)
                                  );
                                  setInAppSyllabusDoc(
                                    matchedPortal ? matchedPortal.document : IN_APP_OFFICIAL_PORTALS[4].document
                                  );
                                }}
                                className="px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 border bg-[var(--bg-card)] text-[var(--accent-primary)] border-[var(--border-color)] cursor-pointer"
                              >
                                <span className="truncate max-w-[180px]">{lnk.title}</span>
                                <FileText className="w-2.5 h-2.5 shrink-0" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Scrollable Subjects List */}
                    <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                      {CLASS_10_SUBJECTS.filter((sub) => {
                        const codeNum = Number(sub.code);
                        const isSkill = codeNum >= 400;
                        const isElective = [
                          'computer_applications',
                          'home_science',
                          'painting',
                          'elements_business_154',
                          'book_keeping_254',
                          'carnatic_music_031',
                          'hindustani_music_034',
                          'ncc_076',
                        ].includes(sub.id);
                        const isCore = ['science', 'maths', 'maths_basic', 'sst', 'english'].includes(sub.id);
                        if (subjectStreamTab === 'core' && !isCore) return false;
                        if (subjectStreamTab === 'skill' && !isSkill) return false;
                        if (subjectStreamTab === 'elective' && !isElective) return false;
                        if (subjectStreamTab === 'language' && (isCore || isSkill || isElective)) return false;

                        if (!settingsSubjectSearch.trim()) return true;
                        const q = settingsSubjectSearch.toLowerCase();
                        return (
                          sub.name.toLowerCase().includes(q) ||
                          sub.code.toLowerCase().includes(q) ||
                          sub.description.toLowerCase().includes(q) ||
                          sub.groups.some((g) => g.chapters.some((c) => c.name.toLowerCase().includes(q)))
                        );
                      }).map((sub) => {
                        const isEnrolled = enrolledSubjectIds.includes(sub.id);
                        const selectedChaptersCount = (profile.examSyllabus[sub.id] || []).length;
                        const totalCh = sub.groups.reduce((acc, g) => acc + g.chapters.length, 0);

                        return (
                          <div
                            key={sub.id}
                            onClick={() => {
                              setModalChapterSearch('');
                              handleSubjectClick(sub);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                              isEnrolled
                                ? 'bg-[var(--bg-elevated)] border-emerald-500/50 text-[var(--text-primary)]'
                                : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              {isEnrolled ? (
                                <CheckSquare className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              ) : (
                                <Square className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                              )}
                              <div className="min-w-0 flex-1">
                                <span className="text-xs font-bold block truncate">
                                  {getLocalizedSubjectName(sub.id, sub.name, currentLanguage)}{' '}
                                  <span className="text-[10px] font-mono opacity-75">({sub.code})</span>
                                </span>
                                <span className="text-[10px] text-[var(--text-muted)] block tabular-nums">
                                  {isEnrolled ? `${selectedChaptersCount}/${totalCh} Ch Active` : `${totalCh} Ch`}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              {isEnrolled ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    setModalChapterSearch('');
                                    handleEditChaptersOnly(e, sub);
                                  }}
                                  className="text-[10px] font-bold text-[var(--accent-primary)] bg-[var(--bg-card)] hover:border-blue-400 px-2 py-0.5 rounded border border-blue-500/65 cursor-pointer whitespace-nowrap transition-colors"
                                >
                                  Edit Ch
                                </button>
                              ) : (
                                <span className="text-[10px] font-bold text-[var(--accent-primary)] whitespace-nowrap">+ Select</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );

                return isGuestLocked ? (
                  <LockedFeatureOverlay
                    variant="compact"
                    featureLabel="CBSE Subjects"
                    onCompleteProfile={triggerCompleteProfile}
                  >
                    {subjectsPanel}
                  </LockedFeatureOverlay>
                ) : (
                  subjectsPanel
                );
              })()}
            </div>

            {/* Study References & Completion Stages Card */}
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3 shadow-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  <Bookmark className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
                    Study References ({selectedStages.length} Selected)
                  </h2>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {selectedStages.map((s) => s.shortLabel).join(' · ')}
                  </p>
                </div>
              </div>

              {(() => {
                const referencesPanel = (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1 min-w-0">
                        <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-2 pointer-events-none" />
                        <AutoGrowPromptInput
                          value={stagesSearchQuery}
                          onValueChange={setStagesSearchQuery}
                          placeholder="Search NCERT, Reference Books, PYQ..."
                          maxHeightPx={80}
                          ariaLabel="Search study references"
                          className="w-full pl-8 pr-6 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                        {stagesSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setStagesSearchQuery('')}
                            className="absolute right-2 top-1.5 text-[10px] text-[var(--text-secondary)] cursor-pointer"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAddCustomStageOpen((v) => !v)}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:border-blue-400 border border-blue-500/65 text-[var(--accent-primary)] font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Custom</span>
                      </button>
                    </div>

                    {isAddCustomStageOpen && (
                      <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/50 space-y-2 animate-in fade-in">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-[var(--accent-primary)]">Add Custom Reference</span>
                          <button
                            type="button"
                            onClick={() => setIsAddCustomStageOpen(false)}
                            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          <AutoGrowPromptInput
                            value={customStageName}
                            onValueChange={setCustomStageName}
                            placeholder="Full name (e.g. Topper Notes)"
                            maxHeightPx={72}
                            ariaLabel="Custom reference name"
                            className="w-full px-2 py-1 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                          />
                          <AutoGrowPromptInput
                            value={customStageShortLabel}
                            onValueChange={setCustomStageShortLabel}
                            placeholder="Short badge (e.g. Notes)"
                            maxHeightPx={72}
                            ariaLabel="Custom reference short badge"
                            className="w-full px-2 py-1 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-1 flex-wrap max-h-16 overflow-y-auto p-1 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)]">
                          {STAGE_EMOJI_OPTIONS.map((emo) => (
                            <button
                              key={emo}
                              type="button"
                              onClick={() => setCustomStageEmoji(emo)}
                              className={`w-6 h-6 rounded text-sm flex items-center justify-center cursor-pointer ${
                                customStageEmoji === emo ? 'bg-[var(--bg-elevated)] border border-[var(--accent-primary)]' : 'hover:bg-[var(--bg-elevated)]'
                              }`}
                            >
                              {emo}
                            </button>
                          ))}
                        </div>
                        <AutoGrowPromptInput
                          value={customStageDesc}
                          onValueChange={setCustomStageDesc}
                          placeholder="Brief description (optional)..."
                          maxHeightPx={72}
                          ariaLabel="Brief description"
                          className="w-full px-2 py-1 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={handleAddCustomStage}
                            className="px-3 py-1 rounded-md bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] font-bold text-xs cursor-pointer"
                          >
                            Add Reference
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                      {[...CATALOG_STAGES_OPTIONS, ...customStagesList]
                        .filter((st, index, self) => {
                          if (self.findIndex((s) => s.key === st.key) !== index) return false;
                          if (!stagesSearchQuery.trim()) return true;
                          const q = stagesSearchQuery.toLowerCase();
                          return (
                            st.label.toLowerCase().includes(q) ||
                            st.shortLabel.toLowerCase().includes(q) ||
                            (st.description && st.description.toLowerCase().includes(q))
                          );
                        })
                        .map((st) => {
                          const isSelected = selectedStages.some((s) => s.key === st.key);
                          const isCompulsory = st.isCompulsory || st.key === 'ncert' || st.key === 'ref_book';

                          return (
                            <div
                              key={st.key}
                              onClick={() => handleToggleStage(st)}
                              className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                isCompulsory
                                  ? 'bg-[var(--bg-elevated)] border-emerald-500/50 text-[var(--text-primary)] cursor-default'
                                  : isSelected
                                  ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)]/60 text-[var(--text-primary)]'
                                  : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <span className="text-sm shrink-0">{st.emoji || '📖'}</span>
                                <div className="min-w-0 flex-1">
                                  <span className="font-bold text-xs text-[var(--text-primary)] block truncate">
                                    {st.label}
                                  </span>
                                  {st.description && (
                                    <div className="text-[10px] text-[var(--text-muted)]">
                                      <ExpandableText text={st.description} maxChars={64} />
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="shrink-0 flex items-center">
                                {isCompulsory ? (
                                  <span className="text-[10px] font-bold text-emerald-500">Required</span>
                                ) : isSelected ? (
                                  <CheckSquare className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                                ) : (
                                  <Square className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                );

                return isGuestLocked ? (
                  <LockedFeatureOverlay
                    variant="compact"
                    featureLabel="Study References"
                    onCompleteProfile={triggerCompleteProfile}
                  >
                    {referencesPanel}
                  </LockedFeatureOverlay>
                ) : (
                  referencesPanel
                );
              })()}
            </div>
          </div>
        )}

        {/* TAB 3: APPEARANCE & ALERTS */}
        {activeSettingsTab === 'preferences' && (
          <div className="space-y-3 animate-in fade-in">
            {/* Study Notifications & Sound Chime */}
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                    {reminderEnabled ? <BellRing className="w-4 h-4 text-emerald-500" /> : <Bell className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] truncate">
                      Study Notifications (Default Device Sound)
                    </h2>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      {reminderEnabled ? 'Active · Exam Days Alert' : 'Paused'} · {activeSoundName}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (isGuestLocked) {
                      triggerCompleteProfile();
                      return;
                    }
                    void handleToggleReminder(!reminderEnabled);
                  }}
                  className={`w-9 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors duration-200 shrink-0 ${
                    reminderEnabled ? 'bg-emerald-500 justify-end' : 'bg-slate-600 justify-start'
                  }`}
                  title={reminderEnabled ? 'Turn notifications off' : 'Turn notifications on'}
                  aria-label="Toggle study notifications"
                >
                  <div className="bg-white w-4 h-4 rounded-full shadow-sm" />
                </button>
              </div>

              {(() => {
                const alertsPanel = (
                  <div className="space-y-2.5 pt-1">
                    <div className="px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2 text-xs flex-wrap">
                      <span className="font-bold text-[var(--text-secondary)]">
                        Daily Schedule
                      </span>
                      <span className="font-bold text-emerald-400">
                        5:00 AM · 12:00 PM · 4:00 PM · 8:00 PM
                      </span>
                    </div>

                    <div className="px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[var(--text-secondary)]">
                        Notification Sound
                      </span>
                      <span className="font-bold text-emerald-400">
                        Default Device Notification Sound
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-[var(--bg-elevated)] px-3 py-2 rounded-lg border border-[var(--border-color)] flex-wrap">
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Sends automatically even when the app is closed (allow once per device).
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={handleSendLiveCountdownNotification}
                          className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] text-[var(--text-primary)] font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>Send Test Alert</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleTestMorningReminder}
                          className="px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition-opacity whitespace-nowrap shrink-0"
                        >
                          <span>Preview Alert</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );

                return isGuestLocked ? (
                  <LockedFeatureOverlay
                    variant="compact"
                    featureLabel="Notifications"
                    onCompleteProfile={triggerCompleteProfile}
                  >
                    {alertsPanel}
                  </LockedFeatureOverlay>
                ) : (
                  alertsPanel
                );
              })()}
            </div>

            {/* Study Medium (Textbook Language) */}
            <div
              className={`rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-4 py-3 shadow-sm relative ${
                openPrefAccordion === 'medium' ? 'z-30' : 'z-10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] block truncate">
                      Study Medium (Textbook Language)
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)] block truncate tabular-nums">
                      {SUPPORTED_LANGUAGES.length} Official CBSE Languages
                    </span>
                  </div>
                </div>

                <div className="relative shrink-0 ml-auto" ref={mediumDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setOpenPrefAccordion((prev) => (prev === 'medium' ? null : 'medium'))}
                    aria-expanded={openPrefAccordion === 'medium'}
                    aria-haspopup="listbox"
                    className="min-h-[36px] inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] cursor-pointer transition-colors whitespace-nowrap max-w-[220px]"
                    title="Select Study Medium"
                  >
                    <span className="truncate">
                      {activeLanguageObj.flag} {activeLanguageObj.name}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 transition-transform ${
                        openPrefAccordion === 'medium' ? 'rotate-180' : ''
                      }`}
                      strokeWidth={1.75}
                    />
                  </button>

                  {openPrefAccordion === 'medium' && (
                    <div
                      role="listbox"
                      className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl shadow-black/25 p-2 z-50 space-y-2 animate-in fade-in zoom-in-95"
                    >
                      <div className="px-1.5 pb-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-color)] flex items-center gap-1.5">
                        <Globe className="w-3 h-3 text-[var(--accent-primary)]" strokeWidth={1.65} />
                        <span>Select Study Medium</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1 min-w-0">
                          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-2 pointer-events-none" />
                          <AutoGrowPromptInput
                            value={settingsMediumSearch}
                            onValueChange={setSettingsMediumSearch}
                            placeholder="Filter language..."
                            maxHeightPx={80}
                            ariaLabel="Filter study medium language"
                            className="w-full pl-8 pr-6 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] focus:outline-none"
                          />
                          {settingsMediumSearch && (
                            <button
                              type="button"
                              onClick={() => setSettingsMediumSearch('')}
                              className="absolute right-2 top-1.5 text-[10px] text-[var(--text-secondary)] cursor-pointer"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSettingsGoogleCatalogSearch('languages')}
                          disabled={catalogSearchLoading}
                          className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:border-blue-400 border border-blue-500/65 text-[var(--accent-primary)] font-bold text-[11px] cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors"
                        >
                          {catalogSearchLoading ? '...' : 'Verify'}
                        </button>
                      </div>

                      {catalogSearchPanel?.section === 'languages' && (
                        <div className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1 text-[11px]">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[var(--accent-primary)] text-[10px]">Verified Textbook Mediums</span>
                            <button
                              type="button"
                              onClick={() => setCatalogSearchPanel(null)}
                              className="text-[10px] text-[var(--text-muted)] cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                          <p className="text-[var(--text-secondary)]">{catalogSearchPanel.summary}</p>
                        </div>
                      )}

                      <div className="max-h-56 overflow-y-auto space-y-1 pr-0.5">
                        {SUPPORTED_LANGUAGES.filter((lang) => {
                          if (!settingsMediumSearch.trim()) return true;
                          const q = settingsMediumSearch.toLowerCase();
                          return (
                            lang.name.toLowerCase().includes(q) ||
                            lang.nativeName.toLowerCase().includes(q) ||
                            lang.code.toLowerCase().includes(q)
                          );
                        }).map((lang) => {
                          const isSelected = currentLanguage === lang.code;
                          return (
                            <button
                              key={lang.code}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => handleLanguageSelect(lang.code as LanguageMode)}
                              className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-[color-mix(in_srgb,var(--accent-primary)_14%,transparent)] text-[var(--accent-primary)] font-bold'
                                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                              }`}
                            >
                              <span className="truncate">
                                {lang.flag} {lang.name}{' '}
                                <span className="text-[10px] text-[var(--text-muted)]">({lang.nativeName})</span>
                              </span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Font Style & Typography */}
            <div
              className={`rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] px-4 py-3 shadow-sm relative ${
                openPrefAccordion === 'font' ? 'z-30' : 'z-10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                    <Type className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] block truncate">
                      Font Style &amp; Typography
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)] block truncate">
                      {activeFontObj.tag}
                    </span>
                  </div>
                </div>

                <div className="relative shrink-0 ml-auto" ref={fontDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setOpenPrefAccordion((prev) => (prev === 'font' ? null : 'font'))}
                    aria-expanded={openPrefAccordion === 'font'}
                    aria-haspopup="listbox"
                    className="min-h-[36px] inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] border border-blue-500/65 hover:border-[var(--accent-primary)] text-[var(--text-primary)] cursor-pointer transition-colors whitespace-nowrap max-w-[220px]"
                    title="Select Font Style"
                  >
                    <span style={{ fontFamily: activeFontObj.fontFamily }} className="truncate">
                      {activeFontObj.name}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 transition-transform ${
                        openPrefAccordion === 'font' ? 'rotate-180' : ''
                      }`}
                      strokeWidth={1.75}
                    />
                  </button>

                  {openPrefAccordion === 'font' && (
                    <div
                      role="listbox"
                      className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl shadow-black/25 p-1.5 z-50 space-y-1 animate-in fade-in zoom-in-95"
                    >
                      <div className="px-2.5 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-color)] mb-1 flex items-center gap-1.5">
                        <Type className="w-3 h-3 text-[var(--accent-primary)]" strokeWidth={1.65} />
                        <span>Select Font Style</span>
                      </div>

                      <div className="max-h-64 overflow-y-auto space-y-0.5 pr-0.5">
                        {fontOptions.map((font) => {
                          const isSelected = currentFont === font.key;
                          return (
                            <button
                              key={font.key}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => handleFontSelect(font.key)}
                              className={`w-full px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'bg-[color-mix(in_srgb,var(--accent-primary)_14%,transparent)] text-[var(--accent-primary)] font-bold'
                                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <span style={{ fontFamily: font.fontFamily }} className="text-xs block truncate">
                                  {font.name}
                                </span>
                                <span className="text-[10px] text-[var(--text-muted)] block truncate">
                                  {font.tag} · {font.sample}
                                </span>
                              </div>
                              {isSelected && <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Interactive Guide, Entrance Video & Offline App Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 items-stretch">
              {onOpenVideoTour && (
                <button
                  type="button"
                  onClick={onOpenVideoTour}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-card)] border border-blue-500/65 hover:border-blue-400 text-left cursor-pointer transition-colors flex items-center justify-between gap-2.5 shadow-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] text-[var(--accent-primary)] border border-[var(--border-color)] flex items-center justify-center shrink-0">
                      <Film className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                        Interactive Website Guide
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)] truncate">
                        Guided voice-first walkthrough in Hindi, English &amp; Hinglish
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[var(--accent-primary)] whitespace-nowrap shrink-0">Start</span>
                </button>
              )}

              {onTriggerLaunchTransition && (
                <button
                  type="button"
                  onClick={onTriggerLaunchTransition}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-card)] border border-cyan-500/65 hover:border-cyan-400 text-left cursor-pointer transition-colors flex items-center justify-between gap-2.5 shadow-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] text-cyan-400 border border-[var(--border-color)] flex items-center justify-center shrink-0">
                      <Play className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                        Replay Entrance Video
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)] truncate">
                        Watch the GOALBEAM logo reveal entrance again
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-cyan-400 whitespace-nowrap shrink-0">Play</span>
                </button>
              )}

              <PWAInstallButton variant="card" />

              <a
                href="https://forms.gle/eewfQ26Tv169FLrQ9"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-card)] border border-amber-500/60 hover:border-amber-400 text-left cursor-pointer transition-colors flex items-center justify-between gap-2.5 shadow-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] text-amber-400 border border-[var(--border-color)] flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                      Feedback &amp; Contact Us
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)] truncate">
                      Share suggestions, report bugs, or reach out directly
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-amber-400 whitespace-nowrap shrink-0 inline-flex items-center gap-1">
                  <span>Open</span>
                  <ExternalLink className="w-3 h-3" />
                </span>
              </a>
            </div>

            {/* Academic Session Strip */}
            <div className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between flex-wrap gap-2 text-xs shadow-sm">
              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <Calendar className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  CBSE Academic Session {getDynamicAcademicYear()}
                </span>
              </div>
              {onSimulateAutoReset && (
                <button
                  type="button"
                  onClick={onSimulateAutoReset}
                  className="text-xs font-bold text-[var(--accent-primary)] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Test Rollover (+5 Days)
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Chapter Checkbox Picker Modal (Visible When Selecting or Editing a Subject) */}
      {chapterPickerSubject && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
          <div className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-3.5 sm:p-4 border-b border-[var(--border-color)] bg-[var(--bg-elevated)] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-base font-black text-[var(--text-primary)] break-words">
                    {chapterPickerSubject.name} — Exam Chapters
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)] font-bold shrink-0">
                    Code {chapterPickerSubject.code}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Check chapters coming in your exam, then click <strong>Save</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChapterPickerSubject(null)}
                className="p-1.5 rounded-lg text-rose-400 border border-rose-500/80 hover:border-rose-400 hover:bg-rose-500/15 cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Online Web Syllabus Lookup Bar inside Modal */}
            <div className="px-3.5 py-2 bg-[var(--bg-main)] border-b border-[var(--border-color)] space-y-2">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-2.5 pointer-events-none" />
                  <AutoGrowPromptInput
                    value={modalChapterSearch}
                    onValueChange={setModalChapterSearch}
                    placeholder={`Filter chapters in ${chapterPickerSubject.name}...`}
                    maxHeightPx={96}
                    ariaLabel="Filter subject chapters"
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  {modalChapterSearch && (
                    <button
                      type="button"
                      onClick={() => setModalChapterSearch('')}
                      className="absolute right-2 top-2 text-[10px] text-[var(--text-secondary)] cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openInAppSyllabusViewer(chapterPickerSubject)}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] text-[var(--accent-primary)] font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
                  title="Read official CBSE syllabus inside Goalbeam"
                >
                  <FileText className="w-3 h-3" />
                  <span>View Syllabus</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                <span className="font-extrabold text-[var(--accent-primary)]">
                  {tempSelectedChapterIds.length} of{' '}
                  {chapterPickerSubject.groups.reduce((acc, g) => acc + g.chapters.length, 0)} Chapters Checked
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleSelectAllChaptersInModal}
                    className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-emerald-500/65 hover:border-emerald-400 text-[11px] font-bold text-emerald-400 cursor-pointer transition-colors"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={handleDeselectAllChaptersInModal}
                    className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-rose-500/80 hover:border-rose-400 text-[11px] font-bold text-rose-400 cursor-pointer transition-colors"
                  >
                    Deselect All
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Body: Chapter Checkbox List */}
            <div className="p-3 sm:p-4 overflow-y-auto space-y-3 flex-1 text-xs">
              {chapterPickerSubject.groups.map((group: ChapterGroup) => {
                const visibleChapters = group.chapters.filter((ch: Chapter) => {
                  if (!modalChapterSearch.trim()) return true;
                  const q = modalChapterSearch.toLowerCase();
                  return ch.name.toLowerCase().includes(q) || String(ch.no).includes(q);
                });
                if (visibleChapters.length === 0) return null;

                return (
                  <div key={group.name || group.id} className="space-y-1.5">
                    <div className="font-extrabold text-[11px] uppercase tracking-wider text-[var(--accent-primary)] bg-[var(--bg-elevated)] px-2.5 py-1 rounded-md border border-[var(--border-color)]">
                      {getLocalizedGroupName(group.name, currentLanguage) || 'Core Chapters'} ({visibleChapters.length})
                    </div>
                    <div className="space-y-1">
                      {visibleChapters.map((ch: Chapter) => {
                        const isChecked = tempSelectedChapterIds.includes(ch.id);
                        return (
                          <div
                            key={ch.id}
                            onClick={() => handleToggleChapterCheckbox(ch.id)}
                            className={`p-2.5 rounded-xl border flex items-start sm:items-center justify-between gap-2.5 cursor-pointer transition-colors select-none ${
                              isChecked
                                ? 'bg-[var(--bg-elevated)] border-emerald-500/50 text-[var(--text-primary)]'
                                : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/40'
                            }`}
                          >
                            <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                              {isChecked ? (
                                <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5 sm:mt-0" />
                              ) : (
                                <Square className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5 sm:mt-0" />
                              )}
                              <span className="font-bold leading-snug break-words flex-1 min-w-0 text-xs sm:text-sm">
                                {getLocalizedChapterPrefix(currentLanguage)} {ch.no}:{' '}
                                {getLocalizedChapterName(ch.id, ch.name, currentLanguage)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {ch.highYield && (
                                <span className="px-1.5 py-0.5 rounded bg-[var(--bg-card)] text-rose-400 text-[9px] font-extrabold shrink-0 border border-rose-500/30">
                                  High-Yield
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openInAppSyllabusViewer(chapterPickerSubject, { no: ch.no, name: ch.name });
                                }}
                                className="p-1 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)] hover:border-[var(--accent-primary)] cursor-pointer inline-flex items-center"
                                title={`Inspect "${ch.name}" syllabus inside Goalbeam`}
                              >
                                <FileText className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer: Cancel and Save button */}
            <div className="p-3 sm:p-4 border-t border-[var(--border-color)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setChapterPickerSubject(null)}
                className="px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-blue-500/65 hover:border-blue-400 text-[var(--text-primary)] text-xs font-semibold cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveChaptersAndEnable}
                className="px-5 py-2 rounded-xl bg-[var(--accent-primary)] border border-emerald-500/70 hover:opacity-90 text-[var(--text-inverse)] font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition-opacity max-w-full whitespace-normal text-center"
              >
                <span>Save &amp; Enable ({tempSelectedChapterIds.length})</span>
                <Check className="w-4 h-4 stroke-[3] shrink-0" />
              </button>
            </div>
          </div>
        </div>
      )}

      <InAppDocumentReaderModal
        document={inAppSyllabusDoc}
        onClose={() => setInAppSyllabusDoc(null)}
      />
    </div>
  );
};
