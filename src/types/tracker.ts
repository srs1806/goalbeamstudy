export type StageKey = string;

export type StageStatus = 'none' | 'in_progress' | 'done';

export interface StageDefinition {
  key: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: string;
  emoji?: string;
  isCompulsory?: boolean;
}

export type PriorityZone = 'red' | 'yellow' | 'green';

export interface Chapter {
  id: string;
  no: number;
  name: string;
  subTitle?: string;
  highYield?: boolean;
  priorityZone?: PriorityZone;
  pyqCount?: number;
  cbqCount?: number;
  importantTopics?: string[];
}

export interface ChapterGroup {
  id: string;
  name: string | null;
  chapters: Chapter[];
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  description: string;
  bookNames?: string[];
  groups: ChapterGroup[];
  color: string;
  accentBg: string;
}

export interface ChapterProgress {
  stages: Record<StageKey, StageStatus>;
  notes?: string;
  lastUpdated?: string;
  completed?: boolean;
}

export const EXAM_NAME_OPTIONS = [
  'Board Exam (Finals)',
  'Pre-Board 1',
  'Pre-Board 2',
  'Pre-Board 3',
  'Pre-Board 4',
  'Unit Test 1',
  'Unit Test 2',
  'Unit Test 3',
  'Unit Test 4',
  'Unit Test 5',
  'Unit Test 6',
] as const;

export type ExamNameType = typeof EXAM_NAME_OPTIONS[number];

export type MorningSoundType =
  | 'zenith-symphony'
  | 'himalayan-chimes'
  | 'marimba-sunrise'
  | 'cyber-awakening';

export interface Profile {
  id: string;
  name: string;
  username?: string;
  lastCloudSyncedAt?: string;
  grade: 10; // strictly Class 10th
  board?: string; // Strictly CBSE Class 10 ('CBSE')
  targetPercentage: number;
  firstPaperDate: string; // DD/MM/YYYY format
  targetExamName?: string; // e.g., 'Board Exam (Finals)', 'Pre-Board 1', 'Unit Test 1', etc.
  pomodoroMinutes?: number; // 5 to 60 minutes
  dailyHourGoal: number;
  selectedSubjectIds?: string[]; // array of subject IDs student is enrolled in
  selectedStages?: StageDefinition[]; // customizable study stages / references (min 4, NCERT compulsory)
  examSyllabus: Record<string, string[]>; // subjectId -> array of chapter IDs included
  progress: Record<string, Record<string, ChapterProgress>>; // subjectId -> chapterId -> ChapterProgress
  streak: {
    count: number;
    lastActiveDate: string;
  };
  xp?: number; // Total Experience Points (XP) earned
  focusPoints?: number; // 10 points per focus minute
  totalFocusMinutes?: number; // Total focused study minutes
  treesGrown?: number; // Number of successfully grown 3D focus trees
  examDateSheet?: Record<string, string>; // subjectId -> YYYY-MM-DD
  dailyTimetable?: TimetableSlot[];
  flashcardProgress?: Record<string, FlashcardProgress>;
  customFlashcards?: FlashcardItem[];
  quizHistory?: QuizAttempt[];
  mistakeBank?: MistakeEntry[];
  subjectiveAttempts?: SubjectiveAttempt[];
  mockPaperAttempts?: MockPaperAttempt[];
  activeMockDraft?: MockPaperDraft | null;
  notificationSettings?: {
    enabled: boolean;
    morningReminderTime: string;
    studyStartTime?: string;
    studyEndTime?: string;
    lastNotifiedDate?: string;
    soundType?: MorningSoundType;
  };
  createdAt: string;
}

export interface TimetableSlot {
  id: string;
  startTime: string;
  endTime: string;
  subjectId: string;
  chapterId?: string;
  taskType: 'study' | 'mcq' | 'flashcards' | 'revision';
  title?: string;
  completedDate?: string;
}

export interface FlashcardItem {
  id: string;
  subjectId: string;
  chapterName: string;
  front: string;
  back: string;
  hint?: string;
  isCustom?: boolean;
}

export interface FlashcardProgress {
  status: 'new' | 'review' | 'mastered';
  reviewCount: number;
  lastReviewedDate: string;
  nextReviewDate: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topicTag: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export interface QuizSourceLink {
  title: string;
  uri: string;
}

export interface QuizAttempt {
  id: string;
  subjectId: string;
  subjectName: string;
  chapterName: string;
  mode: 'chapter' | 'random';
  score: number;
  totalQuestions: number;
  xpEarned: number;
  timeSpentSeconds: number;
  completedAt: string;
}

export type BoardPracticeTab = 'mcq' | 'competency' | 'mock' | 'tracker' | 'flashcards';

export interface AssertionReasonItem {
  id: string;
  subjectId: string;
  chapterId: string;
  chapterName: string;
  assertion: string;
  reason: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topicTag: string;
}

export interface CaseStudySubQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  marks: number;
}

export interface CaseStudyPassage {
  id: string;
  subjectId: string;
  chapterId: string;
  chapterName: string;
  title: string;
  passage: string;
  subQuestions: CaseStudySubQuestion[];
}

export interface SubjectiveQuestionItem {
  id: string;
  subjectId: string;
  chapterId: string;
  chapterName: string;
  marks: 2 | 3 | 5;
  question: string;
  markingKeywords: string[];
  modelAnswer: string;
  topicTag: string;
}

export interface SubjectiveAiEvaluation {
  matchedKeywords: string[];
  missingKeywords: string[];
  awardedMarks: number;
  maxMarks: number;
  examinerFeedback: string;
  evaluatedAt: string;
  mode: 'ai' | 'offline-keyword';
}

export interface SubjectiveAttempt {
  id: string;
  subjectId: string;
  subjectName: string;
  chapterId: string;
  chapterName: string;
  marks: 2 | 3 | 5;
  question: string;
  studentAnswer: string;
  aiEvaluation?: SubjectiveAiEvaluation;
  checkedKeywords: string[];
  finalMarks: number;
  attemptedAt: string;
}

export interface MistakeEntry {
  id: string;
  source: 'mcq' | 'assertion_reason' | 'case_study' | 'subjective' | 'mock';
  subjectId: string;
  subjectName: string;
  chapterId: string;
  chapterName: string;
  topicTag: string;
  question: string;
  options?: string[];
  correctIndex?: number;
  userSelectedIndex?: number;
  userAnswerText?: string;
  expectedAnswer: string;
  keywords?: string[];
  missCount: number;
  lastMissedAt: string;
  status: 'active' | 'mastered';
}

export type MockSectionCode = 'A' | 'B' | 'C' | 'D' | 'E';

export interface MockQuestionItem {
  id: string;
  qNumber: number;
  section: MockSectionCode;
  marks: 1 | 2 | 3 | 4 | 5;
  kind: 'mcq' | 'assertion_reason' | 'subjective' | 'case_study';
  subjectId: string;
  chapterId: string;
  chapterName: string;
  topicTag: string;
  question: string;
  passage?: string;
  options?: string[];
  correctIndex?: number;
  subQuestions?: CaseStudySubQuestion[];
  markingKeywords?: string[];
  modelAnswer: string;
}

export interface MockPaperSectionScore {
  section: MockSectionCode;
  label: string;
  scored: number;
  maxMarks: number;
}

export interface MockChapterBreakdown {
  chapterId: string;
  chapterName: string;
  subjectId: string;
  marksEarned: number;
  marksPossible: number;
  marksLost: number;
}

export interface MockPaperAttempt {
  id: string;
  title: string;
  sourceType: 'simulated' | 'external_sqp';
  subjectId: string;
  subjectName: string;
  scoreOutOf80: number;
  totalMaxMarks: number;
  durationMinutes: number;
  sectionScores?: MockPaperSectionScore[];
  weakChapters?: MockChapterBreakdown[];
  notes?: string;
  completedAt: string;
}

export interface MockPaperDraft {
  id: string;
  subjectId: string;
  subjectName: string;
  title: string;
  startedAt: string;
  secondsRemaining: number;
  questions: MockQuestionItem[];
  objectiveAnswers: Record<string, number>;
  subjectiveAnswers: Record<string, string>;
  checkedRubrics: Record<string, string[]>;
  flaggedIds: string[];
}

export type FontMode = 'sans' | 'cursive' | 'dancing' | 'serif' | 'rounded' | 'mono' | 'display';

export type LanguageMode = 
  | 'en' // English Medium
  | 'hi' // Hindi Medium
  | 'ur' // Urdu Medium
  | 'mr' // Marathi Medium
  | 'sa' // Sanskrit Medium
  | 'bn' // Bengali Medium
  | 'gu' // Gujarati Medium
  | 'ta' // Tamil Medium
  | 'te' // Telugu Medium
  | 'pa' // Punjabi Medium
  | 'ml' // Malayalam Medium
  | 'kn' // Kannada Medium
  | 'or' // Odia Medium
  | 'as' // Assamese Medium
  | 'ne' // Nepali Medium
  | 'ks' // Kashmiri Medium
  | 'sd' // Sindhi Medium
  | 'kok' // Konkani Medium
  | 'mni' // Manipuri Medium
  | 'brx' // Bodo Medium
  | 'mai' // Maithili Medium
  | 'fr' // French
  | 'de' // German
  | 'es' // Spanish
  | 'ar'; // Arabic

export interface TrackerState {
  version: number;
  activeProfileId: string | null;
  profiles: Profile[];
  theme: ThemeMode;
  fontFamily?: FontMode;
  language?: LanguageMode;
  lastSyncedDate?: string;
  lastSyncedMonth?: string;
}

export type ThemeMode = 'dark' | 'light' | 'gold' | 'matrix' | 'cyberpunk';

export type ActiveScreen = 
  | 'onboarding' 
  | 'dashboard' 
  | 'chapters' 
  | 'practice'
  | 'planner'
  | 'resources'
  | 'focus' 
  | 'insights' 
  | 'settings'
  | 'aura-ai';

export interface SubjectPaceCalculation {
  subjectId: string;
  subjectName: string;
  totalChaptersInSyllabus: number;
  completedChapters: number;
  inProgressChapters: number;
  totalStages: number;
  completedStages: number;
  percentComplete: number;
  stagesRemaining: number;
  daysRemaining: number;
  stagesPerDayNeeded: number;
  status: 'on-track' | 'needs-attention' | 'urgent' | 'completed';
}
