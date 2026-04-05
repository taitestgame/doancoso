"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { loadAttemptResult } from "@/lib/attempt-result-session";
import { loadMockTestSubmitDraft } from "@/lib/mock-test-submit-session";

export default function ReviewRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    const cached = loadAttemptResult();
    const draft = loadMockTestSubmitDraft();
    const attemptType =
      cached?.attemptType?.trim().toLowerCase() ||
      draft?.attemptType?.trim().toLowerCase() ||
      "full-test";

    router.replace(
      attemptType === "mini-test" ? "/mini-test/result" : "/full-test/result",
    );
  }, [router]);

  return (
    <div className="grid min-h-[40vh] place-items-center">
      <div className="flex items-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Dang chuyen sang trang ket qua...
      </div>
    </div>
  );
}
