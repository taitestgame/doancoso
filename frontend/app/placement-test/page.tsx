"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import {
  api,
  type DiagnosticQuestionRaw,
  type DiagnosticSubmitResponse,
} from "@/lib/api";
import {
  getCurrentUser,
  getOnboardingPreferences,
  setDiagnosticResult,
} from "@/lib/session";
import { Loader2, Volume2, ImageIcon, ListChecks } from "lucide-react";

interface QuestionViewModel {
  id: number;
  question: string;
  options: string[];
  skill: string;
  subskill: string;
  correctAnswerIndex: number | null;
  audioUrl: string | null;
  imageUrl: string | null;
}

function resolveAssetUrl(path?: string | null): string | null {
  if (!path) return null;

  const cleaned = String(path).trim().replace(/\\/g, "/");
  if (!cleaned) return null;

  if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
    return cleaned;
  }

  const backendBase =
    process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ||
    "http://localhost:5188";

  if (cleaned.startsWith("/")) {
    return `${backendBase}${cleaned}`;
  }

  return `${backendBase}/${cleaned}`;
}

function mapQuestion(raw: DiagnosticQuestionRaw): QuestionViewModel {
  const audioPath =
    (raw as any)?.audio?.path ||
    (raw as any)?.audioPath ||
    (raw as any)?.audio_url ||
    (raw as any)?.audioUrl ||
    null;

  const imagePath =
    (raw as any)?.image?.path ||
    (raw as any)?.imagePath ||
    (raw as any)?.image_url ||
    (raw as any)?.imageUrl ||
    null;

  return {
    id: raw.id,
    question: raw.question,
    options: Array.isArray(raw.options) ? raw.options : [],
    skill: raw.skill || "unknown",
    subskill: raw.subskill || "unknown",
    correctAnswerIndex:
      typeof raw.correct === "number" ? Number(raw.correct) : null,
    audioUrl: resolveAssetUrl(audioPath),
    imageUrl: resolveAssetUrl(imagePath),
  };
}

function inferDiagnosticPart(skill?: string | null, subskill?: string | null) {
  const rawSkill = String(skill || "").toLowerCase();
  const rawSubskill = String(subskill || "").toLowerCase();

  if (rawSkill.includes("grammar")) return 5;
  if (rawSkill.includes("vocab")) return 5;
  if (rawSubskill.includes("picture")) return 1;
  if (rawSubskill.includes("response") || rawSubskill.includes("wh_")) return 2;
  if (rawSubskill.includes("infer") || rawSubskill.includes("intent")) return 3;
  if (rawSubskill.includes("main")) return 3;
  if (rawSkill.includes("listen")) return 1;
  return 5;
}

function prettifyRoadmapText(value?: string | null) {
  if (!value) return "";
  return String(value)
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export default function PlacementTestPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [questions, setQuestions] = useState<QuestionViewModel[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<DiagnosticSubmitResponse | null>(null);
  const [targetScore, setTargetScore] = useState(750);
  const [weeks, setWeeks] = useState(8);
  const [minutesPerDay, setMinutesPerDay] = useState(30);
  const [brokenAudioMap, setBrokenAudioMap] = useState<Record<number, boolean>>(
    {},
  );
  const [brokenImageMap, setBrokenImageMap] = useState<Record<number, boolean>>(
    {},
  );
  const [persistStatus, setPersistStatus] = useState("");

  useEffect(() => {
    const onboarding = getOnboardingPreferences?.() || {};
    setTargetScore(Number(onboarding.targetScore || 750));
  }, []);

  useEffect(() => {
    const currentUser = getCurrentUser();

    if (!currentUser) {
      router.replace("/login");
      return;
    }

    let active = true;

    (async () => {
      try {
        setLoading(true);
        setError("");
        const payload = await api.getDiagnosticQuestions();
        if (!active) return;
        setQuestions((payload.questions || []).map(mapQuestion));
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Không tải được bộ câu hỏi diagnostic.",
        );
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [router]);

  const currentQuestion = questions[currentIndex];
  const progress =
    questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;
  const answeredCount = Object.keys(answers).length;
  const allAnswered =
    questions.length > 0 && answeredCount === questions.length;

  const answerEntries = useMemo(() => {
    const mapped: Record<string, number> = {};
    Object.entries(answers as Record<string, number>).forEach(
      ([index, value]) => {
        mapped[index] = Number(value);
      },
    );
    return mapped;
  }, [answers]);

  const handleAnswerSelect = (optionIndex: number) => {
    setAnswers((prev) => ({
      ...prev,
      [currentIndex]: optionIndex,
    }));

    if (currentIndex < questions.length - 1) {
      setTimeout(() => {
        setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1));
      }, 120);
    }
  };

  const handleSubmit = async () => {
    if (!allAnswered) {
      setError(`Bạn cần làm hết ${questions.length} câu trước khi nộp bài.`);
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setPersistStatus("");
      const diagnosticResponse = await api.submitDiagnostic({
        answers: answerEntries,
        target_score: targetScore,
        weeks,
        minutes_per_day: minutesPerDay,
      });

      const currentUser = getCurrentUser();
      if (currentUser?.id) {
        const savePayload = {
          userId: currentUser.id,
          targetScore,
          weeks,
          minutesPerDay,
          score: diagnosticResponse.analysis.score,
          accuracyPct: diagnosticResponse.analysis.accuracyPct,
          correctCount: diagnosticResponse.analysis.correctCount,
          totalQuestions: diagnosticResponse.analysis.total,
          levelName: diagnosticResponse.analysis.level?.name ?? null,
          levelRange: diagnosticResponse.analysis.level?.range ?? null,
          weakSubskillsJson: JSON.stringify(
            diagnosticResponse.analysis.weakSubskills || [],
          ),
          topErrorsJson: JSON.stringify(
            diagnosticResponse.analysis.topErrors || [],
          ),
          answers: questions.map((question, index) => {
            const selectedAnswerIndex =
              typeof answerEntries[String(index)] === "number"
                ? answerEntries[String(index)]
                : null;

            return {
              questionId: question.id,
              questionNumber: index + 1,
              part: inferDiagnosticPart(question.skill, question.subskill),
              skill: question.skill,
              subskill: question.subskill,
              selectedAnswerIndex,
              correctAnswerIndex: question.correctAnswerIndex,
              isCorrect:
                selectedAnswerIndex !== null &&
                question.correctAnswerIndex !== null &&
                selectedAnswerIndex === question.correctAnswerIndex,
            };
          }),
        };

        try {
          await api.saveDiagnosticAttempt(savePayload);
          await api.generateRoadmap(currentUser.id);
          setPersistStatus("Ket qua da duoc luu va lo trinh hoc tap da san sang.");
        } catch (persistError) {
          setPersistStatus("Ket qua da duoc luu. Lo trinh se cap nhat trong it phut nua.");
        }
      }

      setResult(diagnosticResponse);
      setDiagnosticResult(diagnosticResponse);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không nộp được bài diagnostic.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Dang tai placement test...
      </div>
    );
  }

  if (result) {
    return (
      <div className="min-h-screen bg-background px-4 py-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <Badge className="mb-3">Ket qua placement test</Badge>
              <h1 className="text-3xl font-bold">Placement test hoàn tất</h1>
              <p className="mt-2 text-muted-foreground">
                Day la tom tat ket qua moi nhat de ban bat dau lo trinh hoc phu hop.
              </p>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setResult(null)}>
                Làm lại bài test
              </Button>
              <Button onClick={() => router.push("/dashboard")}>
                Về dashboard
              </Button>
            </div>
          </div>

          {error ? (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {error}
            </div>
          ) : null}

          {persistStatus ? (
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm text-primary">
              {persistStatus}
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card className="rounded-3xl">
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Điểm ước lượng</p>
                <p className="text-3xl font-bold">{result.analysis.score}</p>
              </CardContent>
            </Card>

            <Card className="rounded-3xl">
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Level</p>
                <p className="text-xl font-bold">
                  {result.analysis.level.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {result.analysis.level.range}
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-3xl">
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Accuracy</p>
                <p className="text-3xl font-bold">
                  {result.analysis.accuracyPct}%
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-3xl">
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Câu đúng</p>
                <p className="text-3xl font-bold">
                  {result.analysis.correctCount}/{result.analysis.total}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle>Kỹ năng yếu</CardTitle>
                <CardDescription>
                  Nhung noi dung ban can uu tien on tap.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {result.analysis.weakSubskills.length > 0 ? (
                  result.analysis.weakSubskills.map((item) => (
                    <div key={item} className="rounded-2xl border p-3 text-sm">
                      {prettifyRoadmapText(item)}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Chưa xác định kỹ năng yếu nổi bật.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-3xl">
              <CardHeader>
                <CardTitle>Lỗi sai thường gặp</CardTitle>
                <CardDescription>
                  Các nhóm lỗi được phát hiện nhiều nhất.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {result.analysis.topErrors.length > 0 ? (
                  result.analysis.topErrors.map((item) => (
                    <div
                      key={item.type}
                      className="flex items-center justify-between rounded-2xl border p-3 text-sm"
                    >
                      <span>{prettifyRoadmapText(item.type)}</span>
                      <Badge variant="outline">{item.count}</Badge>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Không có đủ dữ liệu lỗi sai.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle>Roadmap gợi ý</CardTitle>
              <CardDescription>
                Lo trinh hoc tap duoc goi y dua tren ket qua vua hoan thanh.
              </CardDescription>
            </CardHeader>

            <CardContent className="grid gap-5 lg:grid-cols-2">
              {result.roadmap.map((week) => {
                const focusItems = String(week.focus || "")
                  .split(",")
                  .map((item) => prettifyRoadmapText(item))
                  .filter(Boolean);

                return (
                  <div
                    key={week.week}
                    className="rounded-3xl border border-border bg-background p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-2">
                        <div className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
                          Tuần {week.week}
                        </div>
                        <h3 className="text-base font-semibold leading-6 text-foreground">
                          {prettifyRoadmapText(week.title) || "Kế hoạch học tập"}
                        </h3>
                      </div>

                      <div className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
                        {focusItems.length} trọng tâm
                      </div>
                    </div>

                    {focusItems.length > 0 ? (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {focusItems.map((item, index) => (
                          <span
                            key={`${week.week}-${item}-${index}`}
                            className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <div className="mt-5 rounded-2xl bg-muted/30 p-4">
                      <p className="mb-3 text-sm font-semibold text-foreground">
                        Nhiệm vụ tuần này
                      </p>

                      <div className="max-h-72 overflow-y-auto pr-1">
                        <ul className="space-y-3 text-sm text-muted-foreground">
                          {week.tasks.map((task, index) => (
                            <li
                              key={`${week.week}-task-${index}`}
                              className="flex items-start gap-3 rounded-xl bg-background px-3 py-3"
                            >
                              <span className="mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
                              <span className="leading-6">
                                {prettifyRoadmapText(task)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Badge className="mb-3">Placement Test</Badge>
            <h1 className="text-3xl font-bold">TOEIC Placement Test</h1>
            <p className="mt-2 text-muted-foreground">
              Hoan thanh bai danh gia de cap nhat muc diem, ky nang can uu tien va lo trinh hoc tap.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <p className="mb-2 text-sm text-muted-foreground">
                Điểm mục tiêu
              </p>
              <Input
                type="number"
                value={targetScore}
                onChange={(event) =>
                  setTargetScore(Number(event.target.value || 0))
                }
              />
            </div>
            <div>
              <p className="mb-2 text-sm text-muted-foreground">Số tuần</p>
              <Input
                type="number"
                value={weeks}
                onChange={(event) => setWeeks(Number(event.target.value || 0))}
              />
            </div>
            <div>
              <p className="mb-2 text-sm text-muted-foreground">Phút/ngày</p>
              <Input
                type="number"
                value={minutesPerDay}
                onChange={(event) =>
                  setMinutesPerDay(Number(event.target.value || 0))
                }
              />
            </div>
          </div>
        </div>

        {error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        {currentQuestion ? (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-4">
              <Card className="rounded-3xl">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle>
                        Câu {currentIndex + 1} / {questions.length}
                      </CardTitle>
                      <CardDescription>
                        {currentQuestion.skill} · {currentQuestion.subskill}
                      </CardDescription>
                    </div>
                    <Badge variant="outline">
                      Đã trả lời {answeredCount}/{questions.length}
                    </Badge>
                  </div>
                  <Progress value={progress} className="h-2" />
                </CardHeader>

                <CardContent className="space-y-6">
                  {currentQuestion.audioUrl &&
                  !brokenAudioMap[currentQuestion.id] ? (
                    <div className="rounded-2xl border p-4">
                      <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                        <Volume2 className="h-4 w-4" />
                        Audio
                      </div>
                      <audio
                        key={currentQuestion.audioUrl}
                        controls
                        preload="metadata"
                        className="w-full"
                        src={currentQuestion.audioUrl}
                        onError={() =>
                          setBrokenAudioMap((prev) => ({
                            ...prev,
                            [currentQuestion.id]: true,
                          }))
                        }
                      />
                    </div>
                  ) : null}

                  {currentQuestion.imageUrl &&
                  !brokenImageMap[currentQuestion.id] ? (
                    <div className="rounded-2xl border p-4">
                      <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                        <ImageIcon className="h-4 w-4" />
                        Hình minh hoạ
                      </div>
                      <img
                        key={currentQuestion.imageUrl}
                        src={currentQuestion.imageUrl}
                        alt="diagnostic"
                        className="max-h-72 w-full rounded-xl object-contain"
                        onError={() =>
                          setBrokenImageMap((prev) => ({
                            ...prev,
                            [currentQuestion.id]: true,
                          }))
                        }
                      />
                    </div>
                  ) : null}

                  <div>
                    <p className="text-lg font-semibold leading-8">
                      {currentQuestion.question}
                    </p>
                  </div>

                  <div className="grid gap-3">
                    {currentQuestion.options.map((option, optionIndex) => {
                      const isSelected = answers[currentIndex] === optionIndex;

                      return (
                        <button
                          key={`${currentQuestion.id}-${optionIndex}`}
                          type="button"
                          className={`rounded-2xl border px-4 py-4 text-left transition ${
                            isSelected
                              ? "border-primary bg-primary/10"
                              : "hover:border-primary/40"
                          }`}
                          onClick={() => handleAnswerSelect(optionIndex)}
                        >
                          <span className="font-medium">
                            {String.fromCharCode(65 + optionIndex)}.
                          </span>{" "}
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    disabled={currentIndex === 0}
                    onClick={() =>
                      setCurrentIndex((prev) => Math.max(0, prev - 1))
                    }
                  >
                    Câu trước
                  </Button>

                  <Button
                    variant="outline"
                    disabled={currentIndex === questions.length - 1}
                    onClick={() =>
                      setCurrentIndex((prev) =>
                        Math.min(questions.length - 1, prev + 1),
                      )
                    }
                  >
                    Câu sau
                  </Button>
                </div>

                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => setCurrentIndex(0)}>
                    Về đầu bài
                  </Button>

                  <Button
                    onClick={handleSubmit}
                    disabled={submitting || !allAnswered}
                    title={
                      !allAnswered
                        ? `Cần trả lời đủ ${questions.length}/${questions.length} câu mới được nộp`
                        : ""
                    }
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Đang chấm bài...
                      </>
                    ) : allAnswered ? (
                      "Nộp bài"
                    ) : (
                      `Làm đủ ${questions.length} câu để nộp`
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <Card className="h-fit rounded-3xl xl:sticky xl:top-6">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ListChecks className="h-5 w-5" />
                  <CardTitle>Danh sách câu hỏi</CardTitle>
                </div>
                <CardDescription>
                  Chọn nhanh để chuyển tới câu muốn làm
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="grid grid-cols-5 gap-3">
                  {questions.map((question, index) => {
                    const isCurrent = index === currentIndex;
                    const isAnswered = answers[index] !== undefined;

                    return (
                      <button
                        key={question.id}
                        type="button"
                        onClick={() => setCurrentIndex(index)}
                        className={`flex h-11 w-11 items-center justify-center rounded-full border text-sm font-semibold transition ${
                          isCurrent
                            ? "border-primary bg-primary text-primary-foreground"
                            : isAnswered
                              ? "border-primary/40 bg-primary/10 text-primary"
                              : "border-border bg-background hover:border-primary/40"
                        }`}
                      >
                        {index + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2 rounded-2xl border p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span>Đã trả lời</span>
                    <span className="font-semibold">
                      {answeredCount}/{questions.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Còn lại</span>
                    <span className="font-semibold">
                      {questions.length - answeredCount}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-3 w-3 rounded-full bg-primary" />
                    Câu hiện tại
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-3 w-3 rounded-full bg-primary/30" />
                    Đã trả lời
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-3 w-3 rounded-full border border-border bg-background" />
                    Chưa trả lời
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <Card className="rounded-3xl">
            <CardContent className="pt-6 text-sm text-muted-foreground">
              Chua co cau hoi phu hop de hien thi.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
