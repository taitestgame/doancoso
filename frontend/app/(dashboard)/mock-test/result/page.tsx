"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { loadAttemptResult } from "@/lib/attempt-result-session";
import { loadMockTestSubmitDraft } from "@/lib/mock-test-submit-session";

export default function LegacyMockTestResultRedirectPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const attemptType = searchParams.get("attemptType")?.trim().toLowerCase();
    const cached = loadAttemptResult();
    const draft = loadMockTestSubmitDraft();
    const resolvedType =
      attemptType ||
      cached?.attemptType?.trim().toLowerCase() ||
      draft?.attemptType?.trim().toLowerCase() ||
      "full-test";

    const target =
      resolvedType === "mini-test" ? "/mini-test/result" : "/full-test/result";

    const query = searchParams.toString();
    router.replace(query ? `${target}?${query}` : target);
  }, [router, searchParams]);

  return (
    <div className="grid min-h-[50vh] place-items-center">
      <div className="flex items-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Dang chuyen sang trang ket qua phu hop...
      </div>
    </div>
  );
}
