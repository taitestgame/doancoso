import type { SaveMockTestAttemptPayload } from "@/lib/api";

export const MOCK_TEST_SUBMIT_DRAFT_KEY = "mock_test_submit_draft_v1";

export function saveMockTestSubmitDraft(payload: SaveMockTestAttemptPayload) {
  if (typeof window === "undefined") return;

  window.sessionStorage.setItem(
    MOCK_TEST_SUBMIT_DRAFT_KEY,
    JSON.stringify(payload),
  );
}

export function loadMockTestSubmitDraft(): SaveMockTestAttemptPayload | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(MOCK_TEST_SUBMIT_DRAFT_KEY);
    if (!raw) return null;

    return JSON.parse(raw) as SaveMockTestAttemptPayload;
  } catch {
    return null;
  }
}

export function clearMockTestSubmitDraft() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(MOCK_TEST_SUBMIT_DRAFT_KEY);
}
