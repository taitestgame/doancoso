"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCcw, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  api,
  type ProgressHistoryItem,
  type ProgressSummaryResponse,
  type ReviewSummaryResponse,
} from "@/lib/api";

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

export default function ProgressPage() {
  const [summary, setSummary] = useState<ProgressSummaryResponse | null>(null);
  const [history, setHistory] = useState<ProgressHistoryItem[]>([]);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [summaryData, historyData, reviewData] = await Promise.all([
        api.getProgressSummary(),
        api.getProgressHistory(30),
        api.getReviewSummary().catch(() => null),
      ]);

      setSummary(summaryData);
      setHistory(historyData);
      setReviewSummary(reviewData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được dữ liệu tiến độ.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const totalStudyMinutes = useMemo(
    () => history.reduce((sum, item) => sum + item.studyMinutes, 0),
    [history],
  );
  const maxStudyMinutes = useMemo(
    () => Math.max(...history.map((item) => item.studyMinutes), 1),
    [history],
  );
  const maxAccuracy = useMemo(
    () => Math.max(...history.map((item) => item.accuracy), 1),
    [history],
  );
  const recentHistory = useMemo(() => history.slice(-14), [history]);
  const weakestSkills = useMemo(() => (summary?.skillProfiles || []).slice(0, 5), [summary]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Dang tai tien do hoc tap...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tiến độ học tập</h1>
          <p className="mt-1 text-muted-foreground">
            Theo doi ket qua hoc tap, do chinh xac va nhung noi dung can on lai.
          </p>
        </div>
        <Button variant="outline" className="gap-2" onClick={() => void loadData()}>
          <RefreshCcw className="h-4 w-4" />
          Tải lại
        </Button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Card className="rounded-3xl"><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Tổng attempts</p><p className="text-2xl font-bold">{summary?.totalAttempts ?? 0}</p></CardContent></Card>
        <Card className="rounded-3xl"><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Câu đúng tích lũy</p><p className="text-2xl font-bold">{summary?.totalCorrectAnswers ?? 0}</p></CardContent></Card>
        <Card className="rounded-3xl"><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Câu sai tích lũy</p><p className="text-2xl font-bold">{summary?.totalWrongAnswers ?? 0}</p></CardContent></Card>
        <Card className="rounded-3xl"><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Average accuracy</p><p className="text-2xl font-bold">{summary?.averageAccuracy ?? 0}%</p></CardContent></Card>
        <Card className="rounded-3xl"><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Review pending</p><p className="text-2xl font-bold">{summary?.pendingReviewCount ?? 0}</p></CardContent></Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle>Lịch sử 30 ngày gần đây</CardTitle>
            <CardDescription>
              Tổng thời gian học: <strong>{formatMinutes(totalStudyMinutes)}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentHistory.length === 0 ? (
              <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                Chưa có lịch sử học tập nào được lưu.
              </div>
            ) : (
              recentHistory.map((item) => (
                <div key={item.date} className="rounded-2xl border p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-semibold">{item.date}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.attemptsCount} lượt · {item.correctAnswers} đúng · {item.wrongAnswers} sai
                      </p>
                    </div>
                    <Badge variant="secondary">{item.accuracy}%</Badge>
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <div>
                      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Study minutes</span>
                        <span>{item.studyMinutes} phút</span>
                      </div>
                      <Progress value={(item.studyMinutes / maxStudyMinutes) * 100} className="h-2" />
                    </div>
                    <div>
                      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Accuracy trend</span>
                        <span>{item.accuracy}%</span>
                      </div>
                      <Progress value={(item.accuracy / maxAccuracy) * 100} className="h-2" />
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle>Weekly progress</CardTitle>
              <CardDescription>Tom tat tien do hoc tap trong 7 ngay gan nhat.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 grid-cols-1 sm:grid-cols-2">
              {(summary?.weeklyStudyMinutes || []).map((item) => (
                <div key={item.date} className="rounded-2xl border p-4">
                  <p className="text-sm font-medium">{item.date.slice(5)}</p>
                  <p className="mt-2 text-2xl font-bold">{item.studyMinutes}</p>
                  <p className="text-xs text-muted-foreground">phút · {item.attemptsCount} lượt</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle>Review queue</CardTitle>
              <CardDescription>Theo doi nhung noi dung ban can quay lai on tap.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 grid-cols-2">
                <div className="rounded-2xl border p-4">
                  <p className="text-sm text-muted-foreground">Pending</p>
                  <p className="text-2xl font-bold">{reviewSummary?.pendingCount ?? 0}</p>
                </div>
                <div className="rounded-2xl border p-4">
                  <p className="text-sm text-muted-foreground">Reviewed</p>
                  <p className="text-2xl font-bold">{reviewSummary?.reviewedCount ?? 0}</p>
                </div>
              </div>

              <div>
                <p className="mb-3 text-sm font-medium">Ky nang can uu tien tu muc on tap</p>
                <div className="flex flex-wrap gap-2">
                  {(reviewSummary?.topWeakSkills || []).length ? (
                    reviewSummary?.topWeakSkills.map((item) => (
                      <Badge key={item.skill} variant="outline">
                        {item.skill} · {item.attemptCount}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-sm text-muted-foreground">Chưa có dữ liệu review queue.</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle>Breakdown theo skill</CardTitle>
            <CardDescription>Ưu tiên `UserSkillProfiles` đã được cập nhật khi submit attempt.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {weakestSkills.length === 0 ? (
              <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                Chưa có profile kỹ năng.
              </div>
            ) : (
              weakestSkills.map((skill) => (
                <div key={skill.skillCode} className="rounded-2xl border p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{skill.skillName || skill.skillCode}</p>
                      <p className="text-sm text-muted-foreground">
                        {skill.correctCount}/{skill.attemptCount} đúng · cập nhật {formatDateTime(skill.lastPracticedAtUtc)}
                      </p>
                    </div>
                    <Badge variant={skill.accuracy < 60 ? "destructive" : "secondary"}>{skill.accuracy}%</Badge>
                  </div>
                  <Progress value={skill.accuracy} className="mt-4 h-2" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle>Breakdown theo part</CardTitle>
            <CardDescription>Part stats được lấy trực tiếp từ `UserPartStats`.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {(summary?.partStats || []).length === 0 ? (
              <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                Chưa có thống kê part.
              </div>
            ) : (
              summary?.partStats.map((part) => (
                <div key={part.part} className="rounded-2xl border p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">Part {part.part}</p>
                      <p className="text-sm text-muted-foreground">
                        {part.correctCount}/{part.attemptCount} đúng · avg {part.averageTimeSeconds}s
                      </p>
                    </div>
                    <Badge>{part.accuracy}%</Badge>
                  </div>
                  <Progress value={part.accuracy} className="mt-4 h-2" />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle>Practice attempts gần đây</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(summary?.recentPracticeAttempts || []).length === 0 ? (
              <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                Chưa có practice attempt nào.
              </div>
            ) : (
              summary?.recentPracticeAttempts.map((attempt) => (
                <div key={attempt.id} className="rounded-2xl border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{attempt.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {attempt.mode} · parts {attempt.parts} · {attempt.correctCount}/{attempt.totalQuestions} đúng
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {attempt.accuracy < 60 ? (
                        <TrendingDown className="h-4 w-4 text-destructive" />
                      ) : (
                        <TrendingUp className="h-4 w-4 text-emerald-600" />
                      )}
                      <Badge>{attempt.accuracy}%</Badge>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {formatMinutes(Math.ceil(attempt.timeSpentSeconds / 60))} · {formatDateTime(attempt.submittedAtUtc)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle>Mock tests gần đây</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(summary?.recentMockTests || []).length === 0 ? (
              <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                Chưa có mock test nào.
              </div>
            ) : (
              summary?.recentMockTests.map((attempt) => (
                <div key={attempt.id} className="rounded-2xl border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{attempt.title}</p>
                      <p className="text-sm text-muted-foreground">
                        Total {attempt.totalScaledScore} · L {attempt.listeningScaledScore} · R {attempt.readingScaledScore}
                      </p>
                    </div>
                    <Badge>{attempt.accuracy}%</Badge>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {formatMinutes(Math.ceil(attempt.timeSpentSeconds / 60))} · {formatDateTime(attempt.submittedAtUtc)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
