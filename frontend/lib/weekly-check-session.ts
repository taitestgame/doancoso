import type { WeeklyCheckCurrentResponse } from "@/lib/api";

const WEEKLY_CHECK_SESSION_KEY = "weekly_check_current_v1";

export function saveWeeklyCheckSession(payload: WeeklyCheckCurrentResponse) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(WEEKLY_CHECK_SESSION_KEY, JSON.stringify(payload));
}

export function loadWeeklyCheckSession(): WeeklyCheckCurrentResponse | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(WEEKLY_CHECK_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WeeklyCheckCurrentResponse;
  } catch {
    return null;
  }
}

export function clearWeeklyCheckSession() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(WEEKLY_CHECK_SESSION_KEY);
}
