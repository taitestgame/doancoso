"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Crown,
  Loader2,
  NotebookPen,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  api,
  type DashboardCourse,
  type DashboardOverview,
  type ProgressHistoryItem,
} from "@/lib/api";
import { getCurrentUser, getDiagnosticResult, getOnboardingPreferences } from "@/lib/session";

const previewUserId = 1;

function formatMinutes(minutes: number) {
  if (minutes <= 0) return "0 phút";
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.floor(minutes / 60);
  const remain = minutes % 60;
  return remain > 0 ? `${hours}h ${remain}m` : `${hours}h`;
}

function formatDateTime(value?: string | null) {
  if (!value) return "Chưa có";
  return new Date(value).toLocaleString("vi-VN");
}

function formatRoadmapLabel(value?: string | null) {
  if (!value) return "N/A";
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatWeekStatus(status?: string | null) {
  if (!status) return "not_started";
  return status.replace(/_/g, " ");
}

export default function DashboardOverviewPage() {
  const currentUser = typeof window !== "undefined" ? getCurrentUser() : null;
  const diagnosticResult = typeof window !== "undefined" ? getDiagnosticResult() : null;
  const onboarding = typeof window !== "undefined" ? getOnboardingPreferences() : {};
  const userId = currentUser?.id ?? previewUserId;

  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [courses, setCourses] = useState<DashboardCourse[]>([]);
  const [history, setHistory] = useState<ProgressHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        setLoading(true);
        setError("");

        const [overviewData, historyData, coursesData] = await Promise.all([
          api.getDashboardOverview(),
          api.getProgressHistory(7),
          api.getCourses(userId).catch(() => []),
        ]);

        if (!active) return;

        setOverview(overviewData);
        setHistory(historyData);
        setCourses(coursesData);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Không tải được dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [userId]);

  const latestDiagnostic = overview?.latestDiagnostic
    ? {
        score: overview.latestDiagnostic.estimatedScore,
        levelName: overview.latestDiagnostic.estimatedLevel,
        accuracy: overview.recentAccuracy,
        weakSubskills: overview.latestDiagnostic.weakSubskills,
        submittedAtUtc: overview.latestDiagnostic.submittedAtUtc,
      }
    : diagnosticResult?.analysis
      ? {
          score: diagnosticResult.analysis.score,
          levelName: diagnosticResult.analysis.level.name,
          accuracy: diagnosticResult.analysis.accuracyPct,
          weakSubskills: diagnosticResult.analysis.weakSubskills,
          submittedAtUtc: null,
        }
      : null;

  const maxStudyMinutes = useMemo(
    () => Math.max(...history.map((item) => item.studyMinutes), 1),
    [history],
  );

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Dang tai bang dieu khien...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tổng quan học tập</h1>
          <p className="mt-1 text-muted-foreground">
            {currentUser
              ? `Tong hop moi nhat danh cho ${currentUser.name}.`
              : "Theo doi tien do hoc tap va cac noi dung can uu tien."}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/placement-test">Làm placement test</Link>
          </Button>
          <Button asChild>
            <Link href="/progress">Xem tiến độ chi tiết</Link>
          </Button>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="rounded-3xl border-border bg-card shadow-sm">
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="rounded-2xl bg-primary/10 p-3 text-primary">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Buổi luyện đã lưu</p>
              <p className="text-2xl font-bold">{overview?.totalPracticeAttempts ?? 0}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-border bg-card shadow-sm">
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Accuracy gần đây</p>
              <p className="text-2xl font-bold">{overview?.recentAccuracy ?? 0}%</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-border bg-card shadow-sm">
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="rounded-2xl bg-yellow-500/10 p-3 text-yellow-600">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Tổng thời gian học</p>
              <p className="text-2xl font-bold">{formatMinutes(overview?.totalStudyMinutes ?? 0)}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-border bg-card shadow-sm">
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="rounded-2xl bg-orange-500/10 p-3 text-orange-600">
              <NotebookPen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Review đang chờ</p>
              <p className="text-2xl font-bold">{overview?.pendingReviewCount ?? 0}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-3xl border-border shadow-sm">
        <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>Roadmap 8 tuần</CardTitle>
            <CardDescription>
              Mở từng tuần để xem các đề gợi ý và bắt đầu luyện tập trong trang practice.
            </CardDescription>
          </div>
          <Button asChild variant="outline">
            <Link href="/placement-test">Lam moi lo trinh</Link>
          </Button>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border bg-muted/20 p-4">
              <p className="text-sm text-muted-foreground">Weakest skill</p>
              <p className="mt-2 text-lg font-bold">
                {overview?.activeRoadmap?.weakestSkillLabel ||
                  overview?.weakestSkill?.skill ||
                  "Chưa có dữ liệu"}
              </p>
              <p className="text-sm text-muted-foreground">
                Tap trung cai thien trong lo trinh hien tai.
              </p>
            </div>

            <div className="rounded-2xl border bg-muted/20 p-4">
              <p className="text-sm text-muted-foreground">Weakest part</p>
              <p className="mt-2 text-lg font-bold">
                {overview?.activeRoadmap?.weakestPart
                  ? `Part ${overview.activeRoadmap.weakestPart}`
                  : overview?.weakestPart
                    ? `Part ${overview.weakestPart.part}`
                    : "Chưa có dữ liệu"}
              </p>
              <p className="text-sm text-muted-foreground">
                {overview?.activeRoadmap?.analytics?.topWeakSubskills?.length
                  ? `Top weak subskills: ${overview.activeRoadmap.analytics.topWeakSubskills
                      .slice(0, 3)
                      .map(formatRoadmapLabel)
                      .join(", ")}`
                  : "Placement test se cap nhat nhung noi dung can uu tien tiep theo."}
              </p>
            </div>
          </div>

          {overview?.activeRoadmap?.weeks?.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {overview.activeRoadmap.weeks.map((week) => (
                <Link
                  key={week.id}
                  href={`/practice?roadmapWeekId=${week.id}`}
                  className="group rounded-3xl border border-border bg-card p-5 transition hover:border-primary/40 hover:bg-primary/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Badge variant="secondary">Week {week.weekNumber}</Badge>
                      <h3 className="mt-3 text-base font-semibold group-hover:text-primary">
                        {week.title}
                      </h3>
                    </div>
                    <Badge variant="outline">{formatWeekStatus(week.status)}</Badge>
                  </div>

                  <p className="mt-3 text-sm text-muted-foreground">{week.description}</p>

                  <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                    <div>
                      Focus skill:{" "}
                      <span className="font-medium text-foreground">
                        {formatRoadmapLabel(week.focusSkill)}
                      </span>
                    </div>
                    <div>
                      Focus part:{" "}
                      <span className="font-medium text-foreground">
                        {week.focusPart ? `Part ${week.focusPart}` : "Mixed"}
                      </span>
                    </div>
                    <div>
                      Sets:{" "}
                      <span className="font-medium text-foreground">
                        {week.suggestedSets?.length || 0}
                      </span>
                    </div>
                    <div>
                      Estimated:{" "}
                      <span className="font-medium text-foreground">
                        {week.estimatedMinutes} mins
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
              Chua co lo trinh phu hop. Hay lam placement test de nhan ke hoach hoc tap ca nhan hoa.
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="rounded-3xl border-border shadow-sm h-full">
          <CardHeader>
            <CardTitle>Diagnostic gần nhất</CardTitle>
            <CardDescription>
              {latestDiagnostic
                ? "Duoc cap nhat tu bai danh gia gan nhat cua ban."
                : "Lam placement test de cap nhat muc diem va ky nang can uu tien."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex h-[calc(100%-88px)] flex-col space-y-4">
            {latestDiagnostic ? (
              <>
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Điểm ước lượng</p>
                    <p className="text-3xl font-bold">{latestDiagnostic.score}</p>
                  </div>
                  <Badge>{latestDiagnostic.levelName ?? "Diagnostic"}</Badge>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span>Accuracy gần đây</span>
                    <span>{latestDiagnostic.accuracy}%</span>
                  </div>
                  <Progress value={latestDiagnostic.accuracy || 0} className="h-2" />
                </div>

                <div className="flex flex-wrap gap-2">
                  {latestDiagnostic.weakSubskills.slice(0, 4).map((item) => (
                    <Badge key={item} variant="outline">
                      {item}
                    </Badge>
                  ))}
                </div>

                <p className="text-xs text-muted-foreground">
                  Cập nhật: {formatDateTime(latestDiagnostic.submittedAtUtc)}
                </p>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                Diem muc tieu hien tai: <strong>{onboarding.targetScore || "750"}</strong>. Hoan thanh placement test de nhan phan tich moi nhat.
              </div>
            )}

            <div className="mt-auto">
              <Button asChild className="w-full">
                <Link href="/placement-test">
                  {latestDiagnostic ? "Làm lại placement test" : "Bắt đầu placement test"}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-border shadow-sm h-full">
          <CardHeader>
            <CardTitle>Mock test gần nhất</CardTitle>
            <CardDescription>
              Tong hop tu bai test gan nhat cua ban.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex h-[calc(100%-88px)] flex-col">
            {overview?.latestMockTest ? (
              <div className="space-y-4">
                <div>
                  <p className="font-semibold">{overview.latestMockTest.title || "Mock test"}</p>
                  <p className="text-sm text-muted-foreground">
                    Cập nhật: {formatDateTime(overview.latestMockTest.submittedAtUtc)}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border p-3 text-center">
                    <p className="text-xs text-muted-foreground">Total</p>
                    <p className="text-xl font-bold">{overview.latestMockTest.totalScaledScore}</p>
                  </div>
                  <div className="rounded-2xl border p-3 text-center">
                    <p className="text-xs text-muted-foreground">Listening</p>
                    <p className="text-xl font-bold">{overview.latestMockTest.listeningScaledScore}</p>
                  </div>
                  <div className="rounded-2xl border p-3 text-center">
                    <p className="text-xs text-muted-foreground">Reading</p>
                    <p className="text-xl font-bold">{overview.latestMockTest.readingScaledScore}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                Ban chua hoan thanh bai mock test nao.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-border shadow-sm bg-gradient-to-br from-primary/5 to-transparent h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-yellow-500" />
              Tăng tốc với Pro
            </CardTitle>
            <CardDescription>
              Mo rong trai nghiem hoc tap voi them nhieu tinh nang ho tro va phan tich sau hon.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex h-[calc(100%-88px)] flex-col">
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Buổi học chủ động hơn với AI tutor theo lỗi sai thật</li>
              <li>Mock test full + analytics sâu hơn</li>
              <li>Review queue và notebook cá nhân hóa</li>
            </ul>

            <div className="mt-auto">
              <Button asChild className="mt-4 w-full">
                <Link href="/pricing">
                  Xem bảng giá
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-3xl border-border shadow-sm">
        <CardHeader>
          <CardTitle>Nhịp học 7 ngày gần nhất</CardTitle>
          <CardDescription>
            Theo doi so phut hoc va so lan luyen tap trong tung ngay.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-7">
            {history.map((item) => (
              <div key={item.date} className="rounded-2xl border p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium">{item.date.slice(5)}</p>
                  <Badge variant="secondary">{item.attemptsCount} lượt</Badge>
                </div>

                <div className="mt-4 h-2 rounded-full bg-muted">
                  <div
                    className="h-2 rounded-full bg-primary"
                    style={{
                      width: `${Math.max(
                        (item.studyMinutes / maxStudyMinutes) * 100,
                        item.studyMinutes > 0 ? 10 : 0,
                      )}%`,
                    }}
                  />
                </div>

                <p className="mt-3 text-2xl font-bold">{item.studyMinutes}</p>
                <p className="text-xs text-muted-foreground">
                  phút · accuracy {item.accuracy}%
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
