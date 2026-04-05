import type { AttemptResultPayload } from "@/lib/api";

export const ATTEMPT_RESULT_SESSION_KEY = "attempt_result_v1";

type StoredAttemptResult = {
  attemptId: number;
  attemptType: string;
  result: AttemptResultPayload;
};

export function saveAttemptResult(result: AttemptResultPayload) {
  if (typeof window === "undefined") return;

  const payload: StoredAttemptResult = {
    attemptId: result.attemptId,
    attemptType: result.attemptType,
    result,
  };

  window.sessionStorage.setItem(
    ATTEMPT_RESULT_SESSION_KEY,
    JSON.stringify(payload),
  );
}

export function loadAttemptResult(
  attemptId?: number | null,
  attemptType?: string | null,
): AttemptResultPayload | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(ATTEMPT_RESULT_SESSION_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as StoredAttemptResult;
    if (!parsed?.result) return null;

    if (
      typeof attemptId === "number" &&
      Number.isFinite(attemptId) &&
      parsed.attemptId !== attemptId
    ) {
      return null;
    }

    if (
      attemptType &&
      parsed.attemptType?.trim().toLowerCase() !==
        attemptType.trim().toLowerCase()
    ) {
      return null;
    }

    return parsed.result;
  } catch {
    return null;
  }
}
