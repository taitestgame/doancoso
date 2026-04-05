"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Loader2 } from "lucide-react";

import { UnifiedAttemptResultView } from "@/src/components/results/unified-attempt-result-view";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { AttemptResultPayload } from "@/lib/api";
import { api } from "@/lib/api";
import {
  clearMockTestSubmitDraft,
  loadMockTestSubmitDraft,
} from "@/lib/mock-test-submit-session";
import { loadAttemptResult, saveAttemptResult } from "@/lib/attempt-result-session";

type Props = {
  expectedAttemptType: "mini-test" | "full-test";
  retryHref: string;
  continueHref: string;
  showScaledScore?: boolean;
};

function parseAttemptId(raw: string | null) {
  const value = Number(raw || "");
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function DedicatedMockResultPage({
  expectedAttemptType,
  retryHref,
  continueHref,
  showScaledScore = true,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [result, setResult] = useState<AttemptResultPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      const attemptId = parseAttemptId(searchParams.get("attemptId"));
      const attemptType = searchParams.get("attemptType")?.trim().toLowerCase();

      if (attemptType && attemptType !== expectedAttemptType) {
        router.replace(
          attemptType === "mini-test" ? "/mini-test/result" : "/full-test/result",
        );
        return;
      }

      const cachedResult = loadAttemptResult(attemptId, expectedAttemptType);
      if (cachedResult) {
        setResult(cachedResult);
        setLoading(false);
        return;
      }

      const draft = loadMockTestSubmitDraft();
      if (!draft) {
        setError("Khong tim thay du lieu ket qua cho bai test nay.");
        setLoading(false);
        return;
      }

      if (draft.attemptType !== expectedAttemptType) {
        router.replace(
          draft.attemptType === "mini-test"
            ? "/mini-test/result"
            : "/full-test/result",
        );
        return;
      }

      try {
        const response = await api.saveMockTestAttempt(draft);
        if (cancelled) return;

        if (!response.result) {
          setError("Ket qua chua san sang de hien thi.");
          setLoading(false);
          return;
        }

        saveAttemptResult(response.result);
        clearMockTestSubmitDraft();
        setResult(response.result);
      } catch (requestError) {
        if (cancelled) return;

        setError(
          requestError instanceof Error
            ? requestError.message
            : "Chua the hoan tat viec luu ket qua.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [expectedAttemptType, router, searchParams]);

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Dang cham bai va tai trang ket qua...
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <Card className="rounded-xl border-border">
        <CardContent className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
          <div className="rounded-full bg-orange-50 p-4 text-orange-500">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              Khong tai duoc ket qua
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              {error ||
                "Chua co du lieu ket qua phu hop de hien thi."}
            </p>
          </div>
          <div className="flex gap-3">
            <Button asChild variant="outline">
              <Link href={continueHref}>Quay lai</Link>
            </Button>
            <Button asChild>
              <Link href={retryHref}>Lam lai</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <UnifiedAttemptResultView
      result={result}
      retryHref={retryHref}
      continueHref={continueHref}
      showScaledScore={showScaledScore}
    />
  );
}
