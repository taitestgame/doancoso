"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  ChevronDown,
  Clock,
  Headphones,
  MinusCircle,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  User,
  XCircle,
} from "lucide-react";

import { AudioPlayerBar } from "@/components/audio-player-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AttemptResultPayload,
  AttemptResultQuestion,
  api,
  toAbsoluteAssetUrl,
} from "@/lib/api";

type FilterMode = "all" | "wrong" | "correct";
type TutorMessage = { role: "user" | "assistant"; content: string };

function formatDuration(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }

  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}

function formatSubmittedLine(result: AttemptResultPayload) {
  const date = result.submittedAt ? new Date(result.submittedAt) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return "Ket qua duoc cap nhat ngay sau khi nop bai.";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function getProgressColor(accuracyPct: number) {
  if (accuracyPct >= 80) return "[&>div]:bg-green-500";
  if (accuracyPct >= 60) return "[&>div]:bg-yellow-500";
  return "[&>div]:bg-red-500";
}

function buildTutorPrompt(
  question: AttemptResultQuestion | null,
  message: string,
) {
  if (!question) {
    return `
Ban la AI tutor TOEIC. Hay tra loi bang tieng Viet, ngan gon, ro rang.
Hoc vien dang hoi ve tong ket bai test. Hay dua ra giai thich va goi y on tap ngan.

Cau hoi cua hoc vien:
${message}
    `.trim();
  }

  return `
Ban la AI tutor TOEIC. Hay giai thich bang tieng Viet, ngan gon, de hieu.
Tap trung vao cau hoi duoc review.

Thong tin cau hoi:
- Part: ${question.part}
- Test: ${question.test}
- Skill: ${question.skill}
- Subskill: ${question.subskill || "N/A"}
- Question number: ${question.questionNumber}
- Question: ${question.question}

Options:
${question.options.map((option, index) => `${String.fromCharCode(65 + index)}. ${option}`).join("\n")}

Hoc vien da chon:
${question.userAnswer || "Bo qua"}

Dap an dung:
${question.correctAnswer || "Chua co"}

Giai thich hien tai:
${question.explanation || "Chua co"}

Cau hoi cua hoc vien:
${message}
  `.trim();
}

type Props = {
  result: AttemptResultPayload;
  retryHref: string;
  continueHref: string;
  showScaledScore?: boolean;
  continueCardTitle?: string;
  continueCardDescription?: string;
  practiceHref?: string;
  practiceTitle?: string;
  practiceDescription?: string;
};

function formatAttemptTypeLabel(attemptType: string) {
  const normalized = attemptType.trim().toLowerCase();

  switch (normalized) {
    case "mini-test":
      return "Mini Test";
    case "full-test":
      return "Full Test";
    case "weekly_check":
      return "Weekly Check";
    case "practice":
      return "Practice";
    default:
      return attemptType;
  }
}

export function UnifiedAttemptResultView({
  result,
  retryHref,
  continueHref,
  showScaledScore = true,
  continueCardTitle = "Quay ve khu Mini Test / Full Test",
  continueCardDescription = "Tiep tuc voi mot bai test khac ngay sau khi xem ket qua",
  practiceHref = "/practice",
  practiceTitle = "Luyen them ky nang yeu",
  practiceDescription = "Chuyen sang practice de on dung skill dang can cai thien",
}: Props) {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [expandedQuestionId, setExpandedQuestionId] = useState<number | null>(
    null,
  );
  const [tutorInput, setTutorInput] = useState("");
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>([
    {
      role: "assistant",
      content:
        "Toi la AI Tutor. Ban co the hoi ve cau sai, phan skill yeu hoac cach tranh lap lai loi nay.",
    },
  ]);

  const tutorScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (tutorScrollRef.current) {
      tutorScrollRef.current.scrollTop = tutorScrollRef.current.scrollHeight;
    }
  }, [tutorMessages, tutorLoading]);

  const selectedQuestion = useMemo(
    () =>
      result.questions.find((question) => question.questionId === expandedQuestionId) ??
      null,
    [expandedQuestionId, result.questions],
  );

  const filteredQuestions = useMemo(() => {
    if (filter === "wrong") {
      return result.questions.filter((question) => !question.isCorrect);
    }

    if (filter === "correct") {
      return result.questions.filter((question) => question.isCorrect);
    }

    return result.questions;
  }, [filter, result.questions]);

  const correctQuestions = useMemo(
    () => result.questions.filter((question) => question.isCorrect).length,
    [result.questions],
  );

  const wrongQuestions = useMemo(
    () => result.questions.filter((question) => !question.isCorrect).length,
    [result.questions],
  );

  const handleAskTutor = async () => {
    const message = tutorInput.trim();
    if (!message || tutorLoading) return;

    setTutorMessages((prev) => [...prev, { role: "user", content: message }]);
    setTutorInput("");
    setTutorLoading(true);

    try {
      const reply = await api.chat(buildTutorPrompt(selectedQuestion, message));
      setTutorMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            reply.reply ||
            "Toi chua tao duoc phan hoi phu hop. Ban thu hoi ky hon o mot cau cu the nhe.",
        },
      ]);
    } catch (error) {
      setTutorMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? `Khong the goi AI Tutor: ${error.message}`
              : "Khong the goi AI Tutor.",
        },
      ]);
    } finally {
      setTutorLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground lg:text-3xl">
            {result.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatSubmittedLine(result)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" asChild>
            <Link href={retryHref}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Lam lai
            </Link>
          </Button>

          <Button asChild>
            <Link href={continueHref}>
              Tiep tuc
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      <Card className="rounded-xl border-border bg-gradient-to-r from-primary/5 to-primary/10">
        <CardContent className="p-6 lg:p-8">
          <div className="grid gap-6 md:grid-cols-5">
            <div className="text-center">
              <div className="mb-1 text-5xl font-bold text-primary">
                {Math.round(result.accuracyPct)}%
              </div>
              <p className="text-sm text-muted-foreground">Accuracy</p>
              <Badge className="mt-2 bg-primary/10 text-primary hover:bg-primary/10">
                <TrendingUp className="mr-1 h-3 w-3" />
                {formatAttemptTypeLabel(result.attemptType)}
              </Badge>
            </div>

            <div className="text-center">
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10 mx-auto">
                <CheckCircle2 className="h-6 w-6 text-green-500" />
              </div>
              <div className="text-xl font-bold text-foreground">
                {result.correctCount}
              </div>
              <p className="text-xs text-muted-foreground">Dung</p>
            </div>

            <div className="text-center">
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 mx-auto">
                <XCircle className="h-6 w-6 text-red-500" />
              </div>
              <div className="text-xl font-bold text-foreground">
                {result.wrongCount}
              </div>
              <p className="text-xs text-muted-foreground">Sai</p>
            </div>

            <div className="text-center">
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-500/10 mx-auto">
                <MinusCircle className="h-6 w-6 text-gray-500" />
              </div>
              <div className="text-xl font-bold text-foreground">
                {result.unansweredCount}
              </div>
              <p className="text-xs text-muted-foreground">Bo qua</p>
            </div>

            <div className="text-center">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10">
                <Clock className="h-6 w-6 text-blue-500" />
              </div>
              <div className="text-xl font-bold text-foreground">
                {formatDuration(result.durationSeconds)}
              </div>
              <p className="text-xs text-muted-foreground">Thoi gian</p>
              {showScaledScore && typeof result.scaledScore === "number" ? (
                <Badge variant="outline" className="mt-2">
                  Score {result.scaledScore}
                </Badge>
              ) : null}
            </div>
          </div>

          {showScaledScore &&
          (typeof result.listeningScore === "number" ||
            typeof result.readingScore === "number") && (
            <div className="mt-6 flex flex-wrap gap-3">
              {typeof result.listeningScore === "number" ? (
                <Badge variant="secondary">
                  Listening {result.listeningScore}
                </Badge>
              ) : null}
              {typeof result.readingScore === "number" ? (
                <Badge variant="secondary">Reading {result.readingScore}</Badge>
              ) : null}
              <Badge variant="secondary">{result.totalQuestions} cau</Badge>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="rounded-xl border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-foreground">
                <Target className="h-5 w-5 text-primary" />
                Phan tich theo ky nang
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {result.skillBreakdown.map((item) => (
                <div key={item.skill} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">
                      {item.skill}
                    </span>
                    <span className="text-muted-foreground">
                      {item.correct}/{item.total} ({Math.round(item.accuracyPct)}%)
                    </span>
                  </div>
                  <Progress
                    value={Number(item.accuracyPct)}
                    className={`h-2 ${getProgressColor(Number(item.accuracyPct))}`}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          {result.partBreakdown.length > 0 ? (
            <Card className="rounded-xl border-border">
              <CardHeader>
                <CardTitle className="text-lg text-foreground">
                  Breakdown theo part
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-3">
                {result.partBreakdown.map((part) => (
                  <div
                    key={part.part}
                    className="rounded-xl border border-border p-4"
                  >
                    <div className="text-sm text-muted-foreground">
                      Part {part.part}
                    </div>
                    <div className="mt-1 text-2xl font-semibold text-foreground">
                      {Math.round(part.accuracyPct)}%
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {part.correct}/{part.total} cau dung
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <Card className="rounded-xl border-border">
            <CardHeader>
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <CardTitle className="text-lg text-foreground">
                    Xem lai cau hoi
                  </CardTitle>
                  <CardDescription className="text-muted-foreground">
                    Score, analytics va review nam tren cung mot man hinh.
                  </CardDescription>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={filter === "all" ? "default" : "outline"}
                    onClick={() => setFilter("all")}
                  >
                    Tat ca ({result.questions.length})
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={filter === "wrong" ? "default" : "outline"}
                    onClick={() => setFilter("wrong")}
                  >
                    Sai ({wrongQuestions})
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={filter === "correct" ? "default" : "outline"}
                    onClick={() => setFilter("correct")}
                  >
                    Dung ({correctQuestions})
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-3">
              {filteredQuestions.map((question) => {
                const isExpanded = expandedQuestionId === question.questionId;
                const audioSrc = toAbsoluteAssetUrl(
                  question.audio?.path || null,
                );
                const graphicSrc = toAbsoluteAssetUrl(
                  question.graphic?.path || question.image?.path || null,
                );

                return (
                  <div
                    key={`${question.questionId}-${question.questionNumber}`}
                    className={`rounded-xl border transition-all ${
                      isExpanded
                        ? "border-primary bg-accent"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <button
                      type="button"
                      className="flex w-full items-start gap-3 p-4 text-left"
                      onClick={() =>
                        setExpandedQuestionId(isExpanded ? null : question.questionId)
                      }
                    >
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          question.isCorrect
                            ? "bg-green-500/10"
                            : "bg-red-500/10"
                        }`}
                      >
                        {question.isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <Badge variant="outline">
                            Test {question.test} - Part {question.part}
                          </Badge>
                          <Badge variant="secondary">{question.skill}</Badge>
                          {question.subskill ? (
                            <Badge variant="secondary">{question.subskill}</Badge>
                          ) : null}
                        </div>

                        <p className="text-sm font-medium text-foreground">
                          Cau {question.questionNumber}. {question.question}
                        </p>

                        <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
                          <span>
                            Ban chon:{" "}
                            <span
                              className={
                                question.isCorrect ? "text-green-600" : "text-red-500"
                              }
                            >
                              {question.userAnswer || "Bo qua"}
                            </span>
                          </span>
                          <span>
                            Dap an dung:{" "}
                            <span className="text-green-600">
                              {question.correctAnswer || "Dang cap nhat"}
                            </span>
                          </span>
                        </div>
                      </div>

                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isExpanded ? (
                      <div className="space-y-4 border-t border-border px-4 pb-4 pt-4">
                        {audioSrc ? (
                          <AudioPlayerBar
                            src={audioSrc}
                            className="border-[#ececec] bg-[#f4f4f4]"
                          />
                        ) : null}

                        {graphicSrc ? (
                          <div className="overflow-hidden rounded-xl border border-border bg-background p-3">
                            <img
                              src={graphicSrc}
                              alt={`Question ${question.questionNumber}`}
                              className="mx-auto max-h-[320px] w-full object-contain"
                            />
                          </div>
                        ) : null}

                        <div className="space-y-2">
                          {question.options.map((option, index) => {
                            const isUser = question.userAnswerIndex === index;
                            const isCorrectOption =
                              question.correctAnswerIndex === index;

                            return (
                              <div
                                key={`${question.questionId}-${index}`}
                                className={`rounded-lg border p-3 text-sm ${
                                  isCorrectOption
                                    ? "border-green-300 bg-green-50"
                                    : isUser
                                      ? "border-red-300 bg-red-50"
                                      : "border-border"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-3">
                                  <span>
                                    <strong>{String.fromCharCode(65 + index)}.</strong>{" "}
                                    {option}
                                  </span>
                                  <div className="flex gap-2">
                                    {isUser ? (
                                      <Badge variant="destructive">Ban chon</Badge>
                                    ) : null}
                                    {isCorrectOption ? (
                                      <Badge className="bg-green-600">Dung</Badge>
                                    ) : null}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="rounded-lg bg-primary/5 p-3 text-sm text-foreground">
                          <div className="mb-1 flex items-center gap-2 font-medium">
                            <Sparkles className="h-4 w-4 text-primary" />
                            Giai thich
                          </div>
                          <p>{question.explanation || "Chua co giai thich cho cau nay."}</p>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="rounded-xl border-border">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg text-foreground">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                Diem can cai thien
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {result.weakAreas.map((item) => (
                <div
                  key={`${item.type}-${item.label}`}
                  className="rounded-lg border border-orange-500/20 bg-orange-500/5 p-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-foreground">
                      {item.type}: {item.label}
                    </p>
                    <Badge variant="outline">
                      {Math.round(item.accuracyPct)}%
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {item.suggestion}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-primary bg-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg text-foreground">
                <Brain className="h-5 w-5 text-primary" />
                AI Tutor
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                {selectedQuestion
                  ? `Dang hoi theo ngu canh cau ${selectedQuestion.questionNumber}`
                  : "Chon mot cau hoi de AI giai thich dung ngu canh."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="mb-3 h-40 rounded-lg bg-background p-3">
                <div ref={tutorScrollRef} className="space-y-3">
                  {tutorMessages.map((message, index) => (
                    <div
                      key={`${message.role}-${index}`}
                      className={`flex items-start gap-2 ${
                        message.role === "user" ? "justify-end" : "justify-start"
                      }`}
                    >
                      {message.role === "assistant" ? (
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary">
                          <Sparkles className="h-3 w-3 text-primary-foreground" />
                        </div>
                      ) : null}

                      <div
                        className={`max-w-[85%] rounded-lg p-2 text-sm ${
                          message.role === "assistant"
                            ? "bg-muted text-foreground"
                            : "bg-primary text-primary-foreground"
                        }`}
                      >
                        {message.content}
                      </div>

                      {message.role === "user" ? (
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200">
                          <User className="h-3 w-3 text-slate-700" />
                        </div>
                      ) : null}
                    </div>
                  ))}

                  {tutorLoading ? (
                    <div className="flex items-start gap-2">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary">
                        <Sparkles className="h-3 w-3 text-primary-foreground" />
                      </div>
                      <div className="rounded-lg bg-muted p-2 text-sm text-foreground">
                        Dang suy nghi...
                      </div>
                    </div>
                  ) : null}
                </div>
              </ScrollArea>

              <div className="flex gap-2">
                <Input
                  placeholder="Hoi AI ve cau dang review..."
                  value={tutorInput}
                  onChange={(event) => setTutorInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void handleAskTutor();
                    }
                  }}
                  className="flex-1"
                />
                <Button
                  size="icon"
                  type="button"
                  disabled={tutorLoading || !tutorInput.trim()}
                  onClick={() => void handleAskTutor()}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-xl border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg text-foreground">
                Goi y tiep theo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link
                href={retryHref}
                className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/50 hover:bg-accent/50"
              >
                <RotateCcw className="h-5 w-5 text-primary" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    Lam lai bai nay
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Chay lai cung flow nhung tren mot man summary duy nhat
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>

              <Link
                href={practiceHref}
                className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/50 hover:bg-accent/50"
              >
                <Target className="h-5 w-5 text-primary" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    {practiceTitle}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {practiceDescription}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>

              <Link
                href={continueHref}
                className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/50 hover:bg-accent/50"
              >
                <Headphones className="h-5 w-5 text-primary" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    {continueCardTitle}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {continueCardDescription}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
