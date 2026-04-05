import type { AuthUser, DiagnosticSubmitResponse } from "@/lib/api";

export interface OnboardingPreferences {
  currentScore?: number;
  targetScore?: number;
  examDate?: string;
  studyMinutesPerDay?: number;
  weakSkills?: string[];
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export interface LocalSessionUser extends AuthUser {
  isLocalOnly?: boolean;
}

const SESSION_KEY = "getgoals.session.auth";
const ONBOARDING_KEY = "getgoals.onboarding";
const DIAGNOSTIC_KEY = "getgoals.diagnostic.result";
const REGISTER_DRAFT_KEY = "getgoals.register.draft";

function canUseStorage() {
  return typeof window !== "undefined";
}

function readJson<T>(key: string): T | null {
  if (!canUseStorage()) return null;

  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  if (!canUseStorage()) return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getAuthSession(): AuthSession | null {
  return readJson<AuthSession>(SESSION_KEY);
}

export function setAuthSession(session: AuthSession) {
  writeJson(SESSION_KEY, session);
}

export function updateSessionUser(user: LocalSessionUser) {
  const existing = getAuthSession();
  if (!existing) return;
  setAuthSession({ ...existing, user });
}

export function getAuthToken(): string {
  return getAuthSession()?.token || "";
}

export function getCurrentUser(): LocalSessionUser | null {
  return getAuthSession()?.user || null;
}

export function setCurrentUser(user: LocalSessionUser) {
  const existing = getAuthSession();
  if (existing?.token) {
    setAuthSession({ ...existing, user });
    return;
  }

  writeJson(SESSION_KEY, { token: "", user });
}

export function clearCurrentUser() {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(SESSION_KEY);
}

export function getOnboardingPreferences(): OnboardingPreferences {
  return readJson<OnboardingPreferences>(ONBOARDING_KEY) || {};
}

export function setOnboardingPreferences(value: OnboardingPreferences) {
  writeJson(ONBOARDING_KEY, value);
}

export function syncOnboardingFromUser(user?: LocalSessionUser | null) {
  if (!user) return;
  setOnboardingPreferences({
    currentScore: user.currentScore ?? undefined,
    targetScore: user.targetScore ?? undefined,
    examDate: user.examDate ? String(user.examDate).slice(0, 10) : undefined,
    studyMinutesPerDay: user.studyMinutesPerDay ?? undefined,
    weakSkills: Array.isArray(user.weakSkills) ? user.weakSkills : [],
  });
}

export function getDiagnosticResult(): DiagnosticSubmitResponse | null {
  return readJson<DiagnosticSubmitResponse>(DIAGNOSTIC_KEY);
}

export function setDiagnosticResult(value: DiagnosticSubmitResponse) {
  writeJson(DIAGNOSTIC_KEY, value);
}

export function getRegisterDraft() {
  return readJson<{ name: string; email: string }>(REGISTER_DRAFT_KEY);
}

export function setRegisterDraft(value: { name: string; email: string }) {
  writeJson(REGISTER_DRAFT_KEY, value);
}

export function clearRegisterDraft() {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(REGISTER_DRAFT_KEY);
}

export function getUserInitials(name?: string) {
  return (name || "GG")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}
