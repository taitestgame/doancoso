"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { UnifiedAttemptResultView } from "@/src/components/results/unified-attempt-result-view";
import { api, type AttemptResultPayload } from "@/lib/api";
import { loadAttemptResult, saveAttemptResult } from "@/lib/attempt-result-session";

function parseAttemptId(raw: string | null) {
  const value = Number(raw || "");
  return Number.isFinite(value) && value > 0 ? value : null;
}

export default function WeeklyCheckResultPage() {
  const searchParams = useSearchParams();
  const [result, setResult] = useState<AttemptResultPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      const attemptId = parseAttemptId(searchParams.get("attemptId"));
      const cachedResult = loadAttemptResult(attemptId, "weekly_check");

      if (cachedResult) {
        setResult(cachedResult);
        setLoading(false);
        return;
      }

      if (!attemptId) {
        setError("Khong tim thay attemptId cua Weekly Check.");
        setLoading(false);
        return;
      }

      try {
        const response = await api.getWeeklyCheckResult(attemptId);
        if (cancelled) return;
        saveAttemptResult(response);
        setResult(response);
      } catch (requestError) {
        if (cancelled) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Khong the tai ket qua Weekly Check.",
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
  }, [searchParams]);

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Dang tai ket qua Weekly Check...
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
              Khong tai duoc ket qua Weekly Check
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              {error || "Chua co du lieu ket qua phu hop de hien thi."}
            </p>
          </div>
          <div className="flex gap-3">
            <Button asChild variant="outline">
              <Link href="/mock-test">Quay lai Mock Test</Link>
            </Button>
            <Button asChild>
              <Link href="/weekly-check/runner">Lam lai Weekly Check</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <UnifiedAttemptResultView
      result={result}
      retryHref="/weekly-check/runner"
      continueHref="/mock-test"
      showScaledScore={false}
      continueCardTitle="Quay ve Mock Test"
      continueCardDescription="Tro lai khu Mock Test de bat dau bai kiem tra tiep theo."
      practiceHref="/practice"
      practiceTitle="Sang Practice theo diem yeu"
      practiceDescription="On lai skill dang yeu nhat ngay sau khi xem review."
    />
  );
}
