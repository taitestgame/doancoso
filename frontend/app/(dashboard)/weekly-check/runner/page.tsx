"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Flag,
  Volume2,
} from "lucide-react";

import { AudioPlayerBar } from "@/components/audio-player-bar";
import { ProFeatureGuard } from "@/components/pro-feature-guard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { api, toAbsoluteAssetUrl, type ToeicRunnerQuestion, type WeeklyCheckCurrentResponse } from "@/lib/api";
import { saveAttemptResult } from "@/lib/attempt-result-session";
import {
  clearWeeklyCheckSession,
  loadWeeklyCheckSession,
  saveWeeklyCheckSession,
} from "@/lib/weekly-check-session";

type AnswerMap = Record<string, number>;

function getQuestionKey(question: ToeicRunnerQuestion) {
  return `${question.part}:${question.id}`;
}

export default function WeeklyCheckRunnerPage() {
  const router = useRouter();
  const [weeklyCheck, setWeeklyCheck] = useState<WeeklyCheckCurrentResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      const cached = loadWeeklyCheckSession();
      if (cached) {
        setWeeklyCheck(cached);
        setTimeLeft((cached.estimatedMinutes || 45) * 60);
        setIsLoading(false);
        return;
      }

      try {
        const response = await api.getWeeklyCheckCurrent();
        if (cancelled) return;
        saveWeeklyCheckSession(response);
        setWeeklyCheck(response);
        setTimeLeft((response.estimatedMinutes || 45) * 60);
      } catch (error) {
        if (cancelled) return;
        setLoadError(
          error instanceof Error ? error.message : "Khong tai duoc Weekly Check.",
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!weeklyCheck || isLoading) {
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [isLoading, weeklyCheck]);

  useEffect(() => {
    if (!weeklyCheck || isLoading || timeLeft !== 0) {
      return;
    }

    void submitAttempt();
  }, [isLoading, timeLeft, weeklyCheck]);

  const questions = weeklyCheck?.questions ?? [];
  const currentQuestion = questions[currentIndex] ?? null;
  const currentQuestionKey = currentQuestion ? getQuestionKey(currentQuestion) : null;
  const answeredCount = Object.keys(answers).length;
  const progress = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

  const navigatorSections = useMemo(() => {
    const sections: Array<{ label: string; start: number; end: number }> = [];
    const seen = new Map<number, { start: number; end: number }>();

    questions.forEach((question, index) => {
      const displayIndex = index + 1;
      const current = seen.get(question.part);
      if (current) {
        current.end = displayIndex;
      } else {
        seen.set(question.part, { start: displayIndex, end: displayIndex });
      }
    });

    return Array.from(seen.entries()).map(([part, range]) => ({
      label: `Part ${part}`,
      start: range.start,
      end: range.end,
    }));
  }, [questions]);

  const absoluteAudioUrl = toAbsoluteAssetUrl(
    currentQuestion?.audio?.path || currentQuestion?.audioUrl || null,
  );
  const absoluteImageUrl = toAbsoluteAssetUrl(
    currentQuestion?.graphic?.path || currentQuestion?.image?.path || null,
  );

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    return `${hrs.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleAnswer = (question: ToeicRunnerQuestion, answerIndex: number) => {
    setAnswers((prev) => ({ ...prev, [getQuestionKey(question)]: answerIndex }));
  };

  const toggleFlag = (question: ToeicRunnerQuestion) => {
    const key = getQuestionKey(question);
    setFlagged((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]));
  };

  const buildSubmitPayload = () => {
    if (!weeklyCheck) {
      throw new Error("Weekly Check is not loaded.");
    }

    const totalAllocatedSeconds = Math.max((weeklyCheck.estimatedMinutes || 45) * 60, 0);
    const timeSpentSeconds = Math.max(totalAllocatedSeconds - timeLeft, 0);

    return {
      weeklyCheckId: weeklyCheck.weeklyCheckId,
      title: weeklyCheck.title,
      description: weeklyCheck.description,
      totalQuestions: weeklyCheck.totalQuestions,
      estimatedMinutes: weeklyCheck.estimatedMinutes,
      focusSkill: weeklyCheck.focusSkill,
      focusPart: weeklyCheck.focusPart,
      sourceAnalytics: weeklyCheck.sourceAnalytics,
      startedAtUtc: new Date(Date.now() - timeSpentSeconds * 1000).toISOString(),
      timeSpentSeconds,
      answers: weeklyCheck.questions.map((question) => ({
        questionId: question.id,
        part: question.part,
        selectedAnswerIndex: answers[getQuestionKey(question)] ?? null,
        isFlagged: flagged.includes(getQuestionKey(question)),
      })),
    };
  };

  const submitAttempt = async () => {
    if (!weeklyCheck || isSubmitting) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await api.submitWeeklyCheck(buildSubmitPayload());
      if (response.result) {
        saveAttemptResult(response.result);
      }

      clearWeeklyCheckSession();
      setShowSubmitDialog(false);
      router.push(
        `/weekly-check/result?attemptType=weekly_check&attemptId=${response.result?.attemptId || response.attemptId}`,
      );
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Khong the nop bai Weekly Check.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <ProFeatureGuard
        feature="mockTestUnlimited"
        title="Weekly Check dang tai"
        description="Dang chuan bi bai kiem tra phu hop voi tien do cua ban."
      >
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle>Dang tao Weekly Check</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Bai kiem tra dang duoc sap xep de ban co the bat dau ngay.
            </CardContent>
          </Card>
        </div>
      </ProFeatureGuard>
    );
  }

  if (loadError || !weeklyCheck || !currentQuestion || questions.length === 0) {
    return (
      <ProFeatureGuard
        feature="mockTestUnlimited"
        title="Weekly Check chua san sang"
        description="Chua the mo bai kiem tra nay luc nay."
      >
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle>Khong tai duoc Weekly Check</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {loadError || "Chua co du lieu phu hop de mo bai kiem tra."}
              </p>
              <Button asChild>
                <Link href="/mock-test">Quay lai Mock Test</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </ProFeatureGuard>
    );
  }

  return (
    <ProFeatureGuard
      feature="mockTestUnlimited"
      title="Weekly Check"
      description="Bai kiem tra duoc ca nhan hoa theo tien do hoc tap hien tai cua ban."
    >
      <div className="flex h-[calc(100vh-4rem)]">
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b bg-card px-6 py-4">
            <div className="flex items-center gap-4">
              <Link href="/mock-test">
                <Button variant="ghost" size="sm" className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  Thoat
                </Button>
              </Link>

              <div className="h-6 w-px bg-border" />

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">Weekly Check</Badge>
                {weeklyCheck.focusSkillLabel ? (
                  <Badge variant="secondary">{weeklyCheck.focusSkillLabel}</Badge>
                ) : null}
                {weeklyCheck.focusPart ? (
                  <Badge variant="secondary">Part {weeklyCheck.focusPart}</Badge>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Progress value={progress} className="h-2 w-32" />
                <span className="text-sm text-muted-foreground">
                  {answeredCount}/{questions.length}
                </span>
              </div>

              <div
                className={`flex items-center gap-2 rounded-lg px-4 py-2 ${
                  timeLeft < 300 ? "bg-red-100 text-red-700" : "bg-muted"
                }`}
              >
                <Clock className="h-4 w-4" />
                <span className="font-mono font-bold">{formatTime(timeLeft)}</span>
              </div>

              <AlertDialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
                <AlertDialogTrigger asChild>
                  <Button>Nop bai</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Xac nhan nop Weekly Check?</AlertDialogTitle>
                    <AlertDialogDescription>
                      <div className="mt-4 space-y-3">
                        <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                          <span>Da tra loi</span>
                          <span className="font-bold text-primary">
                            {answeredCount}/{questions.length}
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                          <span>Chua tra loi</span>
                          <span className="font-bold text-orange-600">
                            {Math.max(questions.length - answeredCount, 0)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                          <span>Danh dau xem lai</span>
                          <span className="font-bold text-yellow-600">{flagged.length}</span>
                        </div>
                        {Math.max(questions.length - answeredCount, 0) > 0 ? (
                          <div className="flex items-center gap-2 rounded-lg bg-orange-50 p-3 text-sm text-orange-700">
                            <AlertCircle className="h-4 w-4" />
                            <span>
                              Ban con {Math.max(questions.length - answeredCount, 0)} cau chua tra loi.
                            </span>
                          </div>
                        ) : null}
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Quay lai lam bai</AlertDialogCancel>
                    <AlertDialogAction asChild>
                      <button type="button" onClick={() => void submitAttempt()} disabled={isSubmitting}>
                        {isSubmitting ? "Dang nop..." : "Xac nhan nop bai"}
                      </button>
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-6">
            <div className="mx-auto max-w-4xl space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <Badge variant={currentQuestion.part <= 4 ? "default" : "secondary"} className="gap-1">
                  {currentQuestion.part <= 4 ? (
                    <>
                      <Volume2 className="h-3 w-3" />
                      LISTENING
                    </>
                  ) : (
                    <>
                      <FileText className="h-3 w-3" />
                      READING
                    </>
                  )}
                </Badge>

                <span className="text-sm text-muted-foreground">Part {currentQuestion.part}</span>
                <Badge variant="outline" className="ml-auto">
                  Cau {currentIndex + 1}/{questions.length}
                </Badge>
              </div>

              {absoluteAudioUrl ? (
                <AudioPlayerBar src={absoluteAudioUrl} className="border-[#ececec] bg-[#f4f4f4]" />
              ) : null}

              {absoluteImageUrl ? (
                <Card className="overflow-hidden border border-border bg-card shadow-sm">
                  <CardContent className="p-3">
                    <img
                      src={absoluteImageUrl}
                      alt={`Question ${currentIndex + 1} graphic`}
                      className="mx-auto max-h-[320px] w-full rounded-xl object-contain"
                    />
                  </CardContent>
                </Card>
              ) : null}

              {currentQuestion.passage?.text ? (
                <Card className="border border-border bg-muted/20 shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">
                      {currentQuestion.passage.title || `Part ${currentQuestion.part} Passage`}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="whitespace-pre-wrap text-sm leading-7 text-foreground">
                      {currentQuestion.passage.text}
                    </div>
                  </CardContent>
                </Card>
              ) : null}

              <Card className="shadow-lg">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="text-lg leading-relaxed">
                      {currentQuestion.question}
                    </CardTitle>
                    <Button
                      type="button"
                      variant={currentQuestionKey && flagged.includes(currentQuestionKey) ? "default" : "outline"}
                      size="sm"
                      className="gap-2"
                      onClick={() => toggleFlag(currentQuestion)}
                    >
                      <Flag className="h-4 w-4" />
                      Flag
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {currentQuestion.options.map((option, optionIndex) => {
                    const isSelected = answers[getQuestionKey(currentQuestion)] === optionIndex;

                    return (
                      <button
                        key={`${currentQuestion.id}-${optionIndex}`}
                        type="button"
                        className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                          isSelected
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50"
                        }`}
                        onClick={() => handleAnswer(currentQuestion, optionIndex)}
                      >
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {String.fromCharCode(65 + optionIndex)}
                        </div>
                        <span className="text-sm text-foreground">{option}</span>
                        {isSelected ? <Check className="ml-auto h-4 w-4 text-primary" /> : null}
                      </button>
                    );
                  })}
                </CardContent>
              </Card>

              <div className="flex items-center justify-between">
                <Button
                  type="button"
                  variant="outline"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((prev) => Math.max(prev - 1, 0))}
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Cau truoc
                </Button>
                <Button
                  type="button"
                  disabled={currentIndex >= questions.length - 1}
                  onClick={() => setCurrentIndex((prev) => Math.min(prev + 1, questions.length - 1))}
                >
                  Cau tiep theo
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        <aside className="hidden w-[320px] shrink-0 border-l bg-card xl:block">
          <div className="border-b px-5 py-4">
            <p className="text-sm font-semibold text-foreground">Weekly Check Navigator</p>
            <p className="text-xs text-muted-foreground">{weeklyCheck.description}</p>
          </div>
          <div className="space-y-5 overflow-auto px-5 py-5">
            {navigatorSections.map((section) => (
              <div key={section.label} className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-foreground">{section.label}</p>
                  <span className="text-xs text-muted-foreground">
                    {section.start}-{section.end}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {questions.slice(section.start - 1, section.end).map((question, index) => {
                    const absoluteIndex = section.start - 1 + index;
                    const questionKey = getQuestionKey(question);
                    const isCurrent = absoluteIndex === currentIndex;
                    const isAnswered = answers[questionKey] !== undefined;
                    const isFlagged = flagged.includes(questionKey);

                    return (
                      <button
                        key={questionKey}
                        type="button"
                        onClick={() => setCurrentIndex(absoluteIndex)}
                        className={`flex h-10 items-center justify-center rounded-lg border text-sm font-medium transition-all ${
                          isCurrent
                            ? "border-primary bg-primary text-primary-foreground"
                            : isFlagged
                              ? "border-yellow-300 bg-yellow-50 text-yellow-700"
                              : isAnswered
                                ? "border-green-200 bg-green-50 text-green-700"
                                : "border-border text-muted-foreground hover:border-primary/50"
                        }`}
                      >
                        {absoluteIndex + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </ProFeatureGuard>
  );
}
