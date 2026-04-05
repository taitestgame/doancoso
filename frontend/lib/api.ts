import { getAuthToken } from "@/lib/session";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:5188";

async function parseError(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    const data = await response.json().catch(() => null);
    return data?.message || data?.error || data?.reply || JSON.stringify(data);
  }

  return response.text().catch(() => "Unexpected error");
}

interface FetchJsonOptions extends RequestInit {
  auth?: boolean;
}

export async function fetchJson<T>(path: string, init?: FetchJsonOptions): Promise<T> {
  const headers = new Headers(init?.headers || {});
  const hasJsonBody = init?.body != null && !headers.has("Content-Type");

  if (hasJsonBody) {
    headers.set("Content-Type", "application/json");
  }

  if (init?.auth) {
    const token = getAuthToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    const message = await parseError(response);
    throw new Error(message || `Request failed: ${response.status}`);
  }

  if (response.status === 204) {
    return null as T;
  }

  return response.json() as Promise<T>;
}

export interface ApiUser {
  id: number;
  name: string;
  email: string;
  plan: string;
  planExpiredAt?: string | null;
  onboardingCompleted?: boolean;
}

export interface AuthUser extends ApiUser {
  avatarUrl?: string;
  provider?: string;
  currentScore?: number | null;
  targetScore?: number | null;
  examDate?: string | null;
  studyMinutesPerDay?: number | null;
  weakSkills: string[];
  createdAtUtc?: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  remember?: boolean;
}

export interface ForgotPasswordResponse {
  message: string;
  emailOrUsername?: string;
}

export interface ResetPasswordDirectPayload {
  emailOrUsername: string;
  newPassword: string;
  confirmPassword: string;
}

export interface GoogleVerifyPayload {
  idToken: string;
}

export interface OnboardingPayload {
  currentScore: number;
  targetScore: number;
  examDate?: string | null;
  studyMinutesPerDay: number;
  weakSkills: string[];
}

export interface DashboardSummary {
  completed: number;
  inProgress: number;
}

export interface DashboardCourse {
  id: number;
  title: string;
  author: string;
  rating: number;
  progress: number;
}

export interface WeeklyHoursItem {
  day: string;
  hours: number;
}

export interface WeakMetric {
  skill: string;
  accuracy: number;
  attemptCount: number;
}

export interface WeakPartMetric {
  part: number;
  accuracy: number;
  attemptCount: number;
}

export interface LatestMockTest {
  title: string;
  totalScaledScore: number;
  listeningScaledScore: number;
  readingScaledScore: number;
  accuracy: number;
  submittedAtUtc?: string | null;
}

export interface LatestDiagnostic {
  estimatedScore: number;
  estimatedLevel?: string | null;
  levelRange?: string | null;
  theta?: number | null;
  submittedAtUtc?: string | null;
  weakSubskills: string[];
}

export interface DashboardOverview {
  totalPracticeAttempts: number;
  recentAccuracy: number;
  totalStudyMinutes: number;
  pendingReviewCount: number;
  weakestSkill?: WeakMetric | null;
  weakestPart?: WeakPartMetric | null;
  latestMockTest?: LatestMockTest | null;
  latestDiagnostic?: LatestDiagnostic | null;
  recentActiveDays: number;
  streakDays: number;
  activeRoadmap?: RoadmapCurrent | null;
}

export interface ProgressHistoryItem {
  date: string;
  studyMinutes: number;
  attemptsCount: number;
  correctAnswers: number;
  wrongAnswers: number;
  accuracy: number;
}

export interface SkillProfile {
  skillCode: string;
  skillName: string;
  accuracy: number;
  correctCount: number;
  attemptCount: number;
  lastPracticedAtUtc?: string | null;
}

export interface PartStat {
  part: number;
  accuracy: number;
  correctCount: number;
  attemptCount: number;
  averageTimeSeconds: number;
  updatedAtUtc?: string | null;
}

export interface RecentPracticeAttempt {
  id: number;
  title: string;
  subtitle?: string | null;
  mode: string;
  parts: string;
  correctCount: number;
  totalQuestions: number;
  accuracy: number;
  timeSpentSeconds: number;
  submittedAtUtc?: string | null;
}

export interface RecentMockTest {
  id: number;
  title: string;
  totalScaledScore: number;
  listeningScaledScore: number;
  readingScaledScore: number;
  accuracy: number;
  timeSpentSeconds: number;
  submittedAtUtc?: string | null;
}

export interface ProgressSummaryResponse {
  weeklyStudyMinutes: ProgressHistoryItem[];
  totalAttempts: number;
  totalCorrectAnswers: number;
  totalWrongAnswers: number;
  averageAccuracy: number;
  skillProfiles: SkillProfile[];
  partStats: PartStat[];
  recentPracticeAttempts: RecentPracticeAttempt[];
  recentMockTests: RecentMockTest[];
  pendingReviewCount: number;
}

export interface ReviewQueueItem {
  id: number;
  questionId: number;
  part?: number | null;
  skill?: string | null;
  status: string;
  sourceAttemptType?: string | null;
  sourceAttemptId?: number | null;
  note?: string | null;
  addedAtUtc: string;
  reviewedAtUtc?: string | null;
}

export interface ReviewSummaryResponse {
  pendingCount: number;
  reviewedCount: number;
  topWeakSkills: WeakMetric[];
  recentReviewItems: ReviewQueueItem[];
}

export interface ProfileSummaryResponse {
  currentScore?: number | null;
  targetScore?: number | null;
  weakSkills: string[];
  latestDiagnostic?: LatestDiagnostic | null;
  pendingReviewCount: number;
}

export interface ProgressLogPayload {
  courseId: number;
  minutesLearned: number;
  progressDelta: number;
}

export interface ProgressLogResponse {
  updatedCourse: DashboardCourse;
  summary: DashboardSummary;
  weeklyHours: WeeklyHoursItem[];
}

export interface DiagnosticQuestionRaw {
  id: number;
  question: string;
  options: string[];
  correct: number;
  skill?: string;
  subskill?: string;
  prompt_type?: string;
  image?: { path?: string };
  audio?: { path?: string };
}

export interface DiagnosticTestPayload {
  test_info?: {
    name?: string;
    duration_minutes?: number;
    total_questions?: number;
  };
  questions: DiagnosticQuestionRaw[];
}

export interface DiagnosticAnalysis {
  score: number;
  level: {
    code: string;
    name: string;
    range: string;
  };
  accuracyPct: number;
  correctCount: number;
  answeredCount: number;
  total: number;
  skillStats: Record<string, { correct: number; total: number; acc: number }>;
  subskillRows: Array<{
    subskill: string;
    correct: number;
    total: number;
    acc: number;
  }>;
  weakSubskills: string[];
  strongSubskills: string[];
  topErrors: Array<{ type: string; count: number }>;
  wrongList: Array<{
    id: number;
    skill: string;
    subskill: string;
    questionText: string;
    chosen: number;
    correct: number;
    options: string[];
  }>;
}

export interface DiagnosticSubmitResponse {
  analysis: DiagnosticAnalysis;
  roadmap: Array<{
    week: number;
    focus: string;
    title: string;
    tasks: string[];
  }>;
}

export interface DiagnosticSubmitPayload {
  answers: Record<string, number>;
  target_score: number;
  weeks: number;
  minutes_per_day: number;
}

export interface SaveAttemptResponse {
  attemptId: number;
  reviewQueuedCount: number;
  skillStatsUpdated: number;
  partStatsUpdated: number;
  result?: AttemptResultPayload | null;
}

export interface AttemptAsset {
  path: string;
}

export interface AttemptResultSkillBreakdown {
  skill: string;
  total: number;
  correct: number;
  accuracyPct: number;
}

export interface AttemptResultPartBreakdown {
  part: number;
  total: number;
  correct: number;
  accuracyPct: number;
}

export interface AttemptResultWeakArea {
  type: string;
  label: string;
  accuracyPct: number;
  total: number;
  correct: number;
  suggestion: string;
}

export interface AttemptResultQuestion {
  questionId: number;
  questionNumber: number;
  test: number;
  part: number;
  section: string;
  partLabel?: string | null;
  type?: string | null;
  groupId?: string | null;
  skill: string;
  subskill?: string | null;
  question: string;
  options: string[];
  userAnswer?: string | null;
  userAnswerIndex?: number | null;
  correctAnswer?: string | null;
  correctAnswerIndex?: number | null;
  isCorrect: boolean;
  explanation?: string | null;
  audio?: AttemptAsset | null;
  graphic?: AttemptAsset | null;
  image?: AttemptAsset | null;
}

export interface AttemptResultPayload {
  attemptId: number;
  attemptType: string;
  title: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  accuracyPct: number;
  startedAt?: string | null;
  submittedAt?: string | null;
  durationSeconds: number;
  durationMinutes?: number | null;
  scaledScore?: number | null;
  listeningScore?: number | null;
  readingScore?: number | null;
  skillBreakdown: AttemptResultSkillBreakdown[];
  partBreakdown: AttemptResultPartBreakdown[];
  weakAreas: AttemptResultWeakArea[];
  questions: AttemptResultQuestion[];
}

export interface SavePracticeAttemptPayload {
  userId?: number;
  title: string;
  subtitle?: string | null;
  mode: string;
  parts: string;
  difficulty: string;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  accuracyPct: number;
  score?: number | null;
  timeSpentSeconds: number;
  startedAtUtc?: string | null;
  submittedAtUtc?: string | null;
  answers: Array<{
    questionId: number;
    questionNumber: number;
    test: number;
    part: number;
    section?: string | null;
    partLabel?: string | null;
    skill?: string | null;
    subskill?: string | null;
    type?: string | null;
    groupId?: string | null;
    question?: string | null;
    options: string[];
    selectedAnswerIndex?: number | null;
    selectedAnswerText?: string | null;
    correctAnswer?: string | null;
    correctAnswerIndex?: number | null;
    correctAnswerText?: string | null;
    isCorrect: boolean;
    isFlagged: boolean;
    explanation?: string | null;
    audio?: AttemptAsset | null;
    graphic?: AttemptAsset | null;
    image?: AttemptAsset | null;
  }>;
}

export interface SaveMockTestAttemptPayload {
  userId?: number;
  attemptType: string;
  title: string;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  listeningScore: number;
  readingScore: number;
  totalScore: number;
  accuracyPct: number;
  timeSpentSeconds: number;
  status: string;
  startedAtUtc?: string | null;
  submittedAtUtc?: string | null;
  answers: Array<{
    questionId: number;
    questionNumber: number;
    test: number;
    part: number;
    section?: string | null;
    partLabel?: string | null;
    skill?: string | null;
    subskill?: string | null;
    type?: string | null;
    groupId?: string | null;
    question?: string | null;
    options: string[];
    selectedAnswerIndex?: number | null;
    selectedAnswerText?: string | null;
    correctAnswer?: string | null;
    correctAnswerIndex?: number | null;
    correctAnswerText?: string | null;
    isCorrect: boolean;
    isFlagged: boolean;
    explanation?: string | null;
    audio?: AttemptAsset | null;
    graphic?: AttemptAsset | null;
    image?: AttemptAsset | null;
  }>;
}

export interface SaveDiagnosticAttemptPayload {
  userId?: number;
  targetScore?: number | null;
  weeks?: number | null;
  minutesPerDay?: number | null;
  score: number;
  accuracyPct: number;
  correctCount: number;
  totalQuestions: number;
  levelName?: string | null;
  levelRange?: string | null;
  weakSubskillsJson?: string | null;
  topErrorsJson?: string | null;
  answers: Array<{
    questionId: number;
    questionNumber: number;
    part?: number | null;
    skill?: string | null;
    subskill?: string | null;
    selectedAnswerIndex?: number | null;
    correctAnswerIndex?: number | null;
    isCorrect: boolean;
  }>;
}

export interface WeeklyCheckCurrentResponse {
  weeklyCheckId: string;
  title: string;
  description: string;
  totalQuestions: number;
  estimatedMinutes: number;
  focusSkill: string;
  focusSkillLabel: string;
  focusPart?: number | null;
  sourceAnalytics: string;
  difficulty: string;
  topWeakSubskills: string[];
  questions: ToeicRunnerQuestion[];
}

export interface WeeklyCheckSubmitPayload {
  userId?: number;
  weeklyCheckId: string;
  title?: string | null;
  description?: string | null;
  totalQuestions: number;
  estimatedMinutes?: number | null;
  focusSkill?: string | null;
  focusPart?: number | null;
  sourceAnalytics?: string | null;
  startedAtUtc?: string | null;
  timeSpentSeconds: number;
  answers: Array<{
    questionId: number;
    part: number;
    selectedAnswerIndex?: number | null;
    isFlagged: boolean;
  }>;
}

export interface CreateProOrderRequest {
  userId?: string;
  planCode: "PRO_MONTHLY" | "PRO_QUARTERLY" | "PRO_YEARLY";
}

export interface CreateProOrderResponse {
  orderCode: string;
  amount: number;
  checkoutUrl: string;
  qrCode: string;
  bankCode: string;
  bankAccountNo: string;
  bankAccountName: string;
  description: string;
  expiredAt: string;
}

export interface PaymentStatusResponse {
  orderCode: string;
  status: "pending" | "paid" | "cancelled" | "expired" | "failed";
  amount: number;
  paidAt?: string | null;
  checkoutUrl?: string | null;
  qrCode?: string | null;
  expiredAt: string;
}

export interface PaymentConfigStatus {
  payosConfigured: boolean;
  bankTransferConfigured: boolean;
  missingKeys: string[];
  returnUrl: string;
  cancelUrl: string;
}

export interface EntitlementsResponse {
  plan: "free" | "pro";
  isPro: boolean;
  expiresAt?: string | null;
  features: {
    aiChatUnlimited: boolean;
    mockTestUnlimited: boolean;
    analyticsAdvanced: boolean;
    roadmapAdvanced: boolean;
    reviewNotebook: boolean;
    freeQuotaEnabled: boolean;
  };
}

export interface ChatResponse {
  reply: string;
}

export interface ToeicImportStatus {
  ready: boolean;
  mode: string;
  summaryPath: string;
  message: string;
  nextStep: string;
}

export interface ToeicPartInventory {
  part: number;
  name: string;
  skill: string;
  audioCount: number;
  testsAvailable: number[];
  sampleQuestionRange: string;
  audioReady: boolean;
}

export interface ToeicBundleSummary {
  sourceFiles: {
    docx: string;
    audioZip: string;
    mappingCsv: string;
  };
  inventory: {
    mappingRows: number;
    audioFiles: number;
    docxParagraphs: number;
    detectedParts: number[];
  };
  parts: ToeicPartInventory[];
  notes: string[];
}

export interface ToeicRecommendedPack {
  id: string;
  part: number;
  title: string;
  skill: string;
  why: string;
  difficulty: string;
  suggestedQuestionCount: number;
  suggestedTests: number[];
  audioReady: boolean;
}

export interface ToeicRecommendation {
  track: string;
  reason: string;
  currentScore?: number | null;
  targetScore?: number | null;
  weakSkills: string[];
  recommendedPacks: ToeicRecommendedPack[];
}

export interface ToeicRunnerAsset {
  path: string;
}

export interface ToeicRunnerPassage {
  title: string;
  text: string;
}

export interface ToeicRunnerQuestion {
  id: number;
  section: string;
  part: number;
  partLabel: string;
  type: string;
  question: string;
  skill: string;
  subskill?: string | null;
  groupId?: string | null;
  test: number;
  questionNumber: number;
  options: string[];
  correctAnswer?: string | null;
  correctAnswerIndex?: number | null;
  explanation?: string | null;

  difficulty?: string | null;
  abilityBand?: string | null;
  minScore?: number | null;
  maxScore?: number | null;

  image?: ToeicRunnerAsset | null;
  graphic?: ToeicRunnerAsset | null;
  audio?: ToeicRunnerAsset | null;
  audioUrl?: string | null;
  passage?: ToeicRunnerPassage | null;
}

export interface AnalyticsBreakdownItem {
  code: string;
  label: string;
  accuracy: number;
  correctCount: number;
  attemptCount: number;
}

export interface AnalyticsPartBreakdownItem {
  part: number;
  accuracy: number;
  correctCount: number;
  attemptCount: number;
}

export interface UserSkillAnalytics {
  userId: number;
  weakestSkill: string;
  weakestSkillLabel: string;
  weakestPart?: number | null;
  topWeakSubskills: string[];
  skillBreakdown: AnalyticsBreakdownItem[];
  subskillBreakdown: AnalyticsBreakdownItem[];
  partBreakdown: AnalyticsPartBreakdownItem[];
  basedOnAttemptId?: number | null;
  updatedAtUtc?: string;
}

export interface RoadmapSuggestedSetCriteria {
  strategy: string;
  focusSkill: string;
  focusPart?: number | null;
  includeParts: number[];
  subskills: string[];
  difficulty: string;
  questionCount: number;
  tags: string[];
}

export interface RoadmapSuggestedSet {
  id: number;
  setKey: string;
  itemType: string;
  title: string;
  description: string;
  focusSkill: string;
  focusPart?: number | null;
  subskills: string[];
  questionCount: number;
  difficulty: string;
  tags: string[];
  criteria: RoadmapSuggestedSetCriteria;
}

export interface RoadmapWeek {
  id: number;
  weekNumber: number;
  title: string;
  description: string;
  focusSkill: string;
  focusPart?: number | null;
  subskills: string[];
  recommendedQuestionCount: number;
  estimatedMinutes: number;
  status: string;
  startedAtUtc?: string | null;
  completedAtUtc?: string | null;
  suggestedSets: RoadmapSuggestedSet[];
}

export interface RoadmapCurrent {
  id: number;
  userId: number;
  title: string;
  sourceType: string;
  weakestSkill: string;
  weakestSkillLabel: string;
  weakestPart?: number | null;
  totalWeeks: number;
  isActive: boolean;
  basedOnAttemptId?: number | null;
  createdAtUtc: string;
  updatedAtUtc: string;
  analytics?: UserSkillAnalytics | null;
  weeks: RoadmapWeek[];
}

export interface RoadmapWeekSetsResponse {
  roadmapId: number;
  weekId: number;
  weekNumber: number;
  title: string;
  description: string;
  focusSkill: string;
  focusPart?: number | null;
  subskills: string[];
  status: string;
  suggestedSets: RoadmapSuggestedSet[];
}

export interface RoadmapSetQuestionsResponse {
  weekId: number;
  setId: number;
  setKey: string;
  title: string;
  description: string;
  focusSkill: string;
  focusPart?: number | null;
  tags: string[];
  questions: ToeicRunnerQuestion[];
}

export function toAbsoluteAssetUrl(path?: string | null) {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  if (path.startsWith("/")) return `${API_BASE_URL}${path}`;
  return `${API_BASE_URL}/${path}`;
}

export const api = {
  register: (payload: RegisterPayload) =>
    fetchJson<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: (payload: LoginPayload) =>
    fetchJson<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  me: () => fetchJson<AuthUser>("/api/auth/me", { auth: true }),

  forgotPassword: (emailOrUsername: string) =>
  fetchJson<ForgotPasswordResponse>("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ emailOrUsername }),
  }),

resetPasswordDirect: (payload: ResetPasswordDirectPayload) =>
  fetchJson<{ message: string }>("/api/auth/reset-password-direct", {
    method: "POST",
    body: JSON.stringify(payload),
  }),

  changePassword: (currentPassword: string, newPassword: string) =>
    fetchJson<{ message: string }>("/api/auth/change-password", {
      method: "POST",
      auth: true,
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  completeOnboarding: (payload: OnboardingPayload) =>
    fetchJson<AuthResponse>("/api/auth/onboarding", {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  verifyGoogleIdToken: (payload: GoogleVerifyPayload) =>
    fetchJson<AuthResponse>("/api/auth/google/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getUsers: () => fetchJson<ApiUser[]>("/api/users"),

  getSummary: (userId: number | string) =>
    fetchJson<DashboardSummary>(`/api/dashboard/summary?userId=${userId}`),

  getCourses: (userId: number | string) =>
    fetchJson<DashboardCourse[]>(`/api/dashboard/courses?userId=${userId}`),

  getWeeklyHours: (userId: number | string) =>
    fetchJson<WeeklyHoursItem[]>(`/api/dashboard/weekly-hours?userId=${userId}`),

  getDashboardOverview: () =>
    fetchJson<DashboardOverview>("/api/dashboard/overview", {
      auth: true,
    }),

  logProgress: (userId: number | string, payload: ProgressLogPayload) =>
    fetchJson<ProgressLogResponse>(`/api/progress/log?userId=${userId}`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getProgressSummary: () =>
    fetchJson<ProgressSummaryResponse>("/api/progress/summary", {
      auth: true,
    }),

  getProgressHistory: (days = 30) =>
    fetchJson<ProgressHistoryItem[]>(`/api/progress/history?days=${days}`, {
      auth: true,
    }),

  getReviewSummary: () =>
    fetchJson<ReviewSummaryResponse>("/api/review/summary", {
      auth: true,
    }),

  getDiagnosticQuestions: () =>
    fetchJson<DiagnosticTestPayload>("/api/diagnostic/questions"),

  submitDiagnostic: (payload: DiagnosticSubmitPayload) =>
    fetchJson<DiagnosticSubmitResponse>("/api/diagnostic/submit", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  saveDiagnosticAttempt: (payload: SaveDiagnosticAttemptPayload) =>
    fetchJson<SaveAttemptResponse>("/api/Attempts/diagnostic", {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  savePracticeAttempt: (payload: SavePracticeAttemptPayload) =>
    fetchJson<SaveAttemptResponse>("/api/Attempts/practice", {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  saveMockTestAttempt: (payload: SaveMockTestAttemptPayload) =>
    fetchJson<SaveAttemptResponse>("/api/Attempts/mock-test", {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  generateRoadmap: (userId: number | string) =>
    fetchJson<RoadmapCurrent>(`/api/roadmap/generate/${userId}`, {
      method: "POST",
      auth: true,
    }),

  getCurrentRoadmap: (userId: number | string) =>
    fetchJson<RoadmapCurrent>(`/api/roadmap/current/${userId}`, {
      auth: true,
    }),

  getRoadmapWeekSets: (weekId: number | string) =>
    fetchJson<RoadmapWeekSetsResponse>(`/api/roadmap/week/${weekId}/sets`, {
      auth: true,
    }),

  getRoadmapSetQuestions: (weekId: number | string, setId: number | string) =>
    fetchJson<RoadmapSetQuestionsResponse>(`/api/roadmap/week/${weekId}/set/${setId}`, {
      auth: true,
    }),

  startRoadmapWeek: (weekId: number | string) =>
    fetchJson<RoadmapWeek>(`/api/roadmap/week/${weekId}/start`, {
      method: "POST",
      auth: true,
    }),

  completeRoadmapWeek: (weekId: number | string) =>
    fetchJson<RoadmapWeek>(`/api/roadmap/week/${weekId}/complete`, {
      method: "POST",
      auth: true,
    }),

  createProOrder: (payload: CreateProOrderRequest) =>
    fetchJson<CreateProOrderResponse>("/api/Payments/create-pro-order", {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  getPaymentStatus: (orderCode: string) =>
    fetchJson<PaymentStatusResponse>(`/api/Payments/status/${orderCode}`),

  getPaymentConfigStatus: () =>
    fetchJson<PaymentConfigStatus>("/api/Payments/config-status"),

  chat: (message: string) =>
    fetchJson<ChatResponse>("/api/chat", {
      method: "POST",
      auth: true,
      body: JSON.stringify({ message }),
    }),

  getSubscriptionCurrent: () =>
    fetchJson<{ plan: "free" | "pro"; planExpiredAt?: string | null }>("/api/subscription/current", {
      auth: true,
    }),

  getEntitlements: () =>
    fetchJson<EntitlementsResponse>("/api/me/entitlements", {
      auth: true,
    }),

  getProfileSummary: () =>
    fetchJson<ProfileSummaryResponse>("/api/me/profile-summary", {
      auth: true,
    }),

  getToeicImportStatus: () =>
    fetchJson<ToeicImportStatus>("/api/toeic/import-status"),

  getToeicSummary: () =>
    fetchJson<ToeicBundleSummary>("/api/toeic/summary"),

  getToeicRecommendations: (userId: number | string) =>
    fetchJson<ToeicRecommendation>(`/api/toeic/recommendations?userId=${userId}`),

  getToeicRunnerByPart: (
    part: number,
    limit = 30,
    difficulty?: string,
    currentScore?: number,
  ) => {
    const query = new URLSearchParams();
    query.set("limit", String(limit));

    if (difficulty) {
      query.set("difficulty", difficulty);
    }

    if (typeof currentScore === "number") {
      query.set("currentScore", String(currentScore));
    }

    return fetchJson<ToeicRunnerQuestion[]>(
      `/api/toeic/runner/part/${part}?${query.toString()}`
    );
  },

  getToeicRunnerMixed: (
    parts: number[],
    count = 30,
    difficulty?: string,
    currentScore?: number,
  ) => {
    const query = new URLSearchParams();
    query.set("parts", parts.join(","));
    query.set("count", String(count));

    if (difficulty) {
      query.set("difficulty", difficulty);
    }

    if (typeof currentScore === "number") {
      query.set("currentScore", String(currentScore));
    }

    return fetchJson<ToeicRunnerQuestion[]>(
      `/api/toeic/runner/mixed?${query.toString()}`
    );
  },

  getToeicMiniTestRunner: (
    test = 1,
    parts?: number[],
    count?: number,
  ) => {
    const query = new URLSearchParams();
    query.set("test", String(test));

    if (parts && parts.length > 0) {
      query.set("parts", parts.join(","));
    }

    if (typeof count === "number" && count > 0) {
      query.set("count", String(count));
    }

    return fetchJson<ToeicRunnerQuestion[]>(
      `/api/toeic/runner/minitest?${query.toString()}`
    );
  },

  getToeicFullTestRunner: (test = 1) => {
    const query = new URLSearchParams();
    query.set("test", String(test));

    return fetchJson<ToeicRunnerQuestion[]>(
      `/api/toeic/runner/fulltest?${query.toString()}`
    );
  },

  getWeeklyCheckCurrent: () =>
    fetchJson<WeeklyCheckCurrentResponse>("/api/weekly-check/current", {
      auth: true,
    }),

  submitWeeklyCheck: (payload: WeeklyCheckSubmitPayload) =>
    fetchJson<SaveAttemptResponse>("/api/weekly-check/submit", {
      method: "POST",
      auth: true,
      body: JSON.stringify(payload),
    }),

  getWeeklyCheckResult: (attemptId: number | string) =>
    fetchJson<AttemptResultPayload>(`/api/weekly-check/result/${attemptId}`, {
      auth: true,
    }),
};
