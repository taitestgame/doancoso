"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  ChevronRight,
  Clock,
  Headphones,
  Loader2,
  MinusCircle,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
  User,
} from "lucide-react";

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";

type PracticeSummaryItem = {
  id: number;
  part: number;
  section: string;
  skill: string;
  questionNumber: number;
  question: string;
  options: string[];
  selectedAnswerIndex: number | null;
  selectedAnswerText: string | null;
  correctAnswerIndex: number | null;
  correctAnswerText: string | null;
  explanation: string | null;
  isFlagged: boolean;
};

type PracticeSummaryPayload = {
  title: string;
  subtitle: string;
  runnerHref: string;
  totalQuestions: number;
  answeredCount: number;
  unansweredCount: number;
  flaggedCount: number;
  completionRate: number;
  timeSpentSeconds: number;
  submittedAt: string;
  items: PracticeSummaryItem[];
};

type ReviewQuestion = {
  id: number;
  question: string;
  userAnswer: string;
  correctAnswer: string | null;
  isCorrect: boolean | null;
  explanation: string;
  skill: string;
  difficulty: string;
  part: string;
};

type SkillBreakdownItem = {
  skill: string;
  correct: number;
  total: number;
  percentage: number;
};

type WeaknessItem = {
  skill: string;
  description: string;
};

type TutorMessage = {
  role: "user" | "assistant";
  content: string;
};

const PRACTICE_SUMMARY_KEY = "practice_summary_v2";

function formatTimeClock(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
}

function formatSubmittedLine(payload: PracticeSummaryPayload) {
  const date = new Date(payload.submittedAt);
  if (Number.isNaN(date.getTime())) {
    return payload.subtitle || "Hoàn thành bài luyện tập";
  }

  const hourMinute = new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

  const parts = Array.from(new Set(payload.items.map((item) => item.part))).sort(
    (a, b) => a - b,
  );
  const section = payload.items[0]?.section || "Reading";
  const partText =
    parts.length === 1
      ? `${section} Part ${parts[0]}`
      : `${section} Parts ${parts.join(", ")}`;

  return `${partText} - Hoàn thành lúc ${hourMinute} hôm nay`;
}

function getSelectedLabel(index: number | null) {
  if (index === null || index < 0) return "";
  return String.fromCharCode(65 + index);
}

function getDifficultyFromPart(part: number) {
  if (part <= 2) return "easy";
  if (part <= 5) return "medium";
  return "hard";
}

function getReviewExplanation(item: PracticeSummaryItem) {
  if (item.explanation?.trim()) {
    return item.explanation.trim();
  }

  if (item.correctAnswerText && item.selectedAnswerIndex === null) {
    return `Bạn đã bỏ qua câu này. Đáp án đúng là ${item.correctAnswerText}.`;
  }

  if (item.correctAnswerText && item.selectedAnswerText) {
    return `Bạn chọn "${item.selectedAnswerText}". Đáp án đúng là "${item.correctAnswerText}".`;
  }

  if (item.selectedAnswerIndex === null) {
    return "Bạn đã bỏ qua câu này.";
  }

  return "Chưa có giải thích chi tiết cho câu này.";
}

function getColorClass(percentage: number) {
  if (percentage >= 80) return "[&>div]:bg-green-500";
  if (percentage >= 60) return "[&>div]:bg-yellow-500";
  return "[&>div]:bg-red-500";
}

function buildSkillBreakdown(items: PracticeSummaryItem[]): SkillBreakdownItem[] {
  const map = new Map<string, { correct: number; total: number }>();

  items.forEach((item) => {
    const key = item.skill?.trim() || "General";
    const current = map.get(key) ?? { correct: 0, total: 0 };
    current.total += 1;

    if (
      item.selectedAnswerIndex !== null &&
      item.correctAnswerIndex !== null &&
      item.selectedAnswerIndex === item.correctAnswerIndex
    ) {
      current.correct += 1;
    }

    map.set(key, current);
  });

  return Array.from(map.entries())
    .map(([skill, value]) => {
      const percentage =
        value.total > 0 ? Math.round((value.correct / value.total) * 100) : 0;

      return {
        skill,
        correct: value.correct,
        total: value.total,
        percentage,
      };
    })
    .sort((a, b) => b.total - a.total);
}

function buildWeaknesses(
  skillBreakdown: SkillBreakdownItem[],
  unansweredCount: number,
): WeaknessItem[] {
  const lowSkills = skillBreakdown.filter((item) => item.percentage < 70).slice(0, 3);

  const result: WeaknessItem[] = lowSkills.map((item) => ({
    skill: item.skill,
    description:
      item.percentage === 0
        ? "Bạn đang sai toàn bộ hoặc chưa có câu đúng ở nhóm kỹ năng này. Nên luyện lại để củng cố nền tảng."
        : `Độ chính xác hiện tại là ${item.percentage}%. Nên ôn lại nhóm câu thuộc kỹ năng này.`,
  }));

  if (!result.length && unansweredCount > 0) {
    result.push({
      skill: "Câu chưa trả lời",
      description: `Bạn còn bỏ qua ${unansweredCount} câu. Nên ưu tiên hoàn thành hết trước khi tăng tốc độ.`,
    });
  }

  if (!result.length) {
    result.push({
      skill: "Tiếp tục duy trì",
      description:
        "Bạn đã làm khá ổn. Hãy luyện thêm các part khó hơn để tăng độ chắc chắn.",
    });
  }

  return result;
}

function buildReviewQuestions(items: PracticeSummaryItem[]): ReviewQuestion[] {
  return items.map((item) => {
    const selectedLabel = getSelectedLabel(item.selectedAnswerIndex);
    const selectedText = item.selectedAnswerText || "Bỏ qua";
    const correctLabel = getSelectedLabel(item.correctAnswerIndex);
    const correctText = item.correctAnswerText || "";

    let isCorrect: boolean | null = null;
    if (item.selectedAnswerIndex === null) {
      isCorrect = false;
    } else if (item.correctAnswerIndex !== null) {
      isCorrect = item.selectedAnswerIndex === item.correctAnswerIndex;
    }

    return {
      id: item.id,
      question: item.question,
      userAnswer: selectedLabel ? `${selectedLabel}. ${selectedText}` : "Bỏ qua",
      correctAnswer: correctLabel ? `${correctLabel}. ${correctText}` : null,
      isCorrect,
      explanation: getReviewExplanation(item),
      skill: item.skill || "General",
      difficulty: getDifficultyFromPart(item.part),
      part: `Part ${item.part}`,
    };
  });
}

function buildTutorPrompt(
  userMessage: string,
  selectedItem?: PracticeSummaryItem | null,
) {
  const questionContext = selectedItem
    ? `
Câu hỏi đang được chọn để review:
- Part: ${selectedItem.part}
- Section: ${selectedItem.section}
- Skill: ${selectedItem.skill}
- Question number: ${selectedItem.questionNumber}
- Question: ${selectedItem.question}

Options:
${selectedItem.options.map((opt, i) => `${String.fromCharCode(65 + i)}. ${opt}`).join("\n")}

Người học đã chọn:
${selectedItem.selectedAnswerText ?? "Bỏ qua"}

Đáp án đúng:
${selectedItem.correctAnswerText ?? "Chưa có"}

Giải thích hiện có:
${selectedItem.explanation ?? "Chưa có"}
`
    : `
Hiện người học chưa chọn riêng một câu trong phần review.
Hãy trả lời ở mức tổng quát theo bài luyện tập TOEIC.
`;

  return `
Bạn là AI Tutor hỗ trợ giải thích bài TOEIC bằng tiếng Việt, ngắn gọn, rõ ràng, dễ hiểu.
Hãy bám sát câu hỏi người học đang thắc mắc.
Nếu có ngữ cảnh câu hỏi cụ thể thì giải thích đúng câu đó.
Nếu người học hỏi "tại sao sai", hãy chỉ ra:
1. vì sao đáp án người học chưa đúng
2. dấu hiệu để chọn đáp án đúng
3. mẹo tránh lỗi tương tự

${questionContext}

Câu hỏi của người học:
${userMessage}
  `.trim();
}

function SummarySkeleton() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <div className="flex items-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Đang tải kết quả luyện tập...
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <Card className="rounded-xl border-border">
      <CardContent className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
        <div className="rounded-full bg-orange-50 p-4 text-orange-500">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            Không có dữ liệu summary
          </h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Không tìm thấy dữ liệu bài nộp trong sessionStorage. Hãy quay lại màn
            luyện tập và nộp bài lại để tạo summary.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/practice">Quay lại luyện tập</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export default function PracticeSummaryPage() {
  const [aiMessage, setAiMessage] = useState("");
  const [selectedQuestion, setSelectedQuestion] = useState<number | null>(null);
  const [payload, setPayload] = useState<PracticeSummaryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>([
    {
      role: "assistant",
      content:
        "Xin chào! Tôi là AI Tutor. Bạn có thắc mắc gì về bài luyện tập không?",
    },
  ]);

  const tutorScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const raw = window.sessionStorage.getItem(PRACTICE_SUMMARY_KEY);
      if (!raw) {
        setPayload(null);
        return;
      }

      const parsed = JSON.parse(raw) as PracticeSummaryPayload;
      if (!parsed || !Array.isArray(parsed.items)) {
        setPayload(null);
        return;
      }

      setPayload(parsed);
    } catch {
      setPayload(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tutorScrollRef.current) {
      tutorScrollRef.current.scrollTop = tutorScrollRef.current.scrollHeight;
    }
  }, [tutorMessages, tutorLoading]);

  const reviewQuestions = useMemo(
    () => buildReviewQuestions(payload?.items ?? []),
    [payload],
  );

  const skillBreakdown = useMemo(
    () => buildSkillBreakdown(payload?.items ?? []),
    [payload],
  );

  const weaknesses = useMemo(
    () => buildWeaknesses(skillBreakdown, payload?.unansweredCount ?? 0),
    [skillBreakdown, payload?.unansweredCount],
  );

  const selectedSummaryItem = useMemo(() => {
    if (!payload || selectedQuestion === null) return null;
    return payload.items.find((item) => item.id === selectedQuestion) ?? null;
  }, [payload, selectedQuestion]);

  const practiceResults = useMemo(() => {
    if (!payload) {
      return {
        totalQuestions: 0,
        correct: 0,
        incorrect: 0,
        skipped: 0,
        timeSpent: "00:00",
        accuracy: 0,
        improvement: 0,
      };
    }

    const total = payload.totalQuestions ?? 0;
    const skipped = payload.unansweredCount ?? 0;
    const correct = reviewQuestions.filter((q) => q.isCorrect === true).length;
    const incorrect = reviewQuestions.filter(
      (q) => q.isCorrect === false && q.userAnswer !== "Bỏ qua",
    ).length;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

    return {
      totalQuestions: total,
      correct,
      incorrect,
      skipped,
      timeSpent: formatTimeClock(payload.timeSpentSeconds ?? 0),
      accuracy,
      improvement: 0,
    };
  }, [payload, reviewQuestions]);

  const incorrectQuestions = reviewQuestions.filter((q) => q.isCorrect === false);
  const correctQuestions = reviewQuestions.filter((q) => q.isCorrect === true);

  const handleAskTutor = async () => {
    const finalMessage = aiMessage.trim();
    if (!finalMessage || tutorLoading) return;

    setTutorMessages((prev) => [
      ...prev,
      { role: "user", content: finalMessage },
    ]);
    setAiMessage("");
    setTutorLoading(true);

    try {
      const prompt = buildTutorPrompt(finalMessage, selectedSummaryItem);
      const response = await api.chat(prompt);

      setTutorMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            response.reply ||
            "Mình chưa tạo được phản hồi phù hợp cho câu hỏi này.",
        },
      ]);
    } catch (error) {
      setTutorMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? `Không gửi được cho AI Tutor: ${error.message}`
              : "Không gửi được cho AI Tutor.",
        },
      ]);
    } finally {
      setTutorLoading(false);
    }
  };

  if (loading) return <SummarySkeleton />;
  if (!payload) return <EmptyState />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground lg:text-3xl">
            Kết quả luyện tập
          </h1>
          <p className="mt-1 text-muted-foreground">{formatSubmittedLine(payload)}</p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" asChild>
            <Link href={payload.runnerHref || "/practice/runner"}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Làm lại
            </Link>
          </Button>

          <Button asChild>
            <Link href="/practice">
              Tiếp tục học
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      <Card className="rounded-xl border-border bg-gradient-to-r from-primary/5 to-primary/10">
        <CardContent className="p-6 lg:p-8">
          <div className="grid gap-6 md:grid-cols-4">
            <div className="text-center">
              <div className="mb-1 text-5xl font-bold text-primary">
                {practiceResults.accuracy}%
              </div>
              <p className="text-sm text-muted-foreground">Độ chính xác</p>
              <Badge className="mt-2 bg-primary/10 text-primary hover:bg-primary/10">
                <TrendingUp className="mr-1 h-3 w-3" />
                {practiceResults.improvement >= 0 ? "+" : ""}
                {practiceResults.improvement}% so với lần trước
              </Badge>
            </div>

            <div className="flex items-center justify-center gap-6">
              <div className="text-center">
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10">
                  <CheckCircle2 className="h-6 w-6 text-green-500" />
                </div>
                <div className="text-xl font-bold text-foreground">
                  {practiceResults.correct}
                </div>
                <p className="text-xs text-muted-foreground">Đúng</p>
              </div>

              <div className="text-center">
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10">
                  <XCircle className="h-6 w-6 text-red-500" />
                </div>
                <div className="text-xl font-bold text-foreground">
                  {practiceResults.incorrect}
                </div>
                <p className="text-xs text-muted-foreground">Sai</p>
              </div>

              <div className="text-center">
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-500/10">
                  <MinusCircle className="h-6 w-6 text-gray-500" />
                </div>
                <div className="text-xl font-bold text-foreground">
                  {practiceResults.skipped}
                </div>
                <p className="text-xs text-muted-foreground">Bỏ qua</p>
              </div>
            </div>

            <div className="text-center">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10">
                <Clock className="h-6 w-6 text-blue-500" />
              </div>
              <div className="text-xl font-bold text-foreground">
                {practiceResults.timeSpent}
              </div>
              <p className="text-xs text-muted-foreground">Thời gian</p>
            </div>

            <div className="text-center">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10">
                <Target className="h-6 w-6 text-purple-500" />
              </div>
              <div className="text-xl font-bold text-foreground">
                {practiceResults.totalQuestions}
              </div>
              <p className="text-xs text-muted-foreground">Tổng câu</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="rounded-xl border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-foreground">
                <Target className="h-5 w-5 text-primary" />
                Phân tích theo kỹ năng
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              {skillBreakdown.map((skill, index) => (
                <div key={`${skill.skill}-${index}`} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">{skill.skill}</span>
                    <span className="text-muted-foreground">
                      {skill.correct}/{skill.total} ({skill.percentage}%)
                    </span>
                  </div>

                  <Progress
                    value={skill.percentage}
                    className={`h-2 ${getColorClass(skill.percentage)}`}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-border">
            <CardHeader>
              <CardTitle className="text-lg text-foreground">
                Xem lại câu hỏi
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Click vào câu hỏi để xem giải thích chi tiết
              </CardDescription>
            </CardHeader>

            <CardContent>
              <Tabs defaultValue="all">
                <TabsList className="mb-4">
                  <TabsTrigger value="all">Tất cả</TabsTrigger>
                  <TabsTrigger value="incorrect">
                    Sai ({incorrectQuestions.length})
                  </TabsTrigger>
                  <TabsTrigger value="correct">
                    Đúng ({correctQuestions.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="space-y-3">
                  {reviewQuestions.map((q) => (
                    <div
                      key={q.id}
                      className={`cursor-pointer rounded-xl border p-4 transition-all ${
                        selectedQuestion === q.id
                          ? "border-primary bg-accent"
                          : "border-border hover:border-primary/50"
                      }`}
                      onClick={() =>
                        setSelectedQuestion(selectedQuestion === q.id ? null : q.id)
                      }
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            q.isCorrect === false
                              ? "bg-red-500/10"
                              : "bg-green-500/10"
                          }`}
                        >
                          {q.isCorrect === false ? (
                            <XCircle className="h-4 w-4 text-red-500" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {q.part}
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              {q.skill}
                            </Badge>
                          </div>

                          <p className="line-clamp-2 text-sm font-medium text-foreground">
                            {q.question}
                          </p>

                          <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                            <span>
                              Bạn chọn:{" "}
                              <span
                                className={
                                  q.isCorrect === false
                                    ? "text-red-500"
                                    : "text-green-500"
                                }
                              >
                                {q.userAnswer}
                              </span>
                            </span>

                            {q.correctAnswer ? (
                              <span>
                                Đáp án:{" "}
                                <span className="text-green-500">
                                  {q.correctAnswer}
                                </span>
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <ChevronRight
                          className={`h-5 w-5 text-muted-foreground transition-transform ${
                            selectedQuestion === q.id ? "rotate-90" : ""
                          }`}
                        />
                      </div>

                      {selectedQuestion === q.id ? (
                        <div className="mt-4 border-t border-border pt-4">
                          <div className="flex items-start gap-2 rounded-lg bg-primary/5 p-3">
                            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <p className="text-sm text-foreground">
                              {q.explanation}
                            </p>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="incorrect" className="space-y-3">
                  {incorrectQuestions.map((q) => (
                    <div
                      key={q.id}
                      className={`cursor-pointer rounded-xl border p-4 transition-all ${
                        selectedQuestion === q.id
                          ? "border-primary bg-accent"
                          : "border-border hover:border-primary/50"
                      }`}
                      onClick={() =>
                        setSelectedQuestion(selectedQuestion === q.id ? null : q.id)
                      }
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/10">
                          <XCircle className="h-4 w-4 text-red-500" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {q.part}
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              {q.skill}
                            </Badge>
                          </div>

                          <p className="line-clamp-2 text-sm font-medium text-foreground">
                            {q.question}
                          </p>

                          <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                            <span>
                              Bạn chọn: <span className="text-red-500">{q.userAnswer}</span>
                            </span>
                            {q.correctAnswer ? (
                              <span>
                                Đáp án:{" "}
                                <span className="text-green-500">
                                  {q.correctAnswer}
                                </span>
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <ChevronRight
                          className={`h-5 w-5 text-muted-foreground transition-transform ${
                            selectedQuestion === q.id ? "rotate-90" : ""
                          }`}
                        />
                      </div>

                      {selectedQuestion === q.id ? (
                        <div className="mt-4 border-t border-border pt-4">
                          <div className="flex items-start gap-2 rounded-lg bg-primary/5 p-3">
                            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <p className="text-sm text-foreground">
                              {q.explanation}
                            </p>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="correct" className="space-y-3">
                  {correctQuestions.map((q) => (
                    <div
                      key={q.id}
                      className={`cursor-pointer rounded-xl border p-4 transition-all ${
                        selectedQuestion === q.id
                          ? "border-primary bg-accent"
                          : "border-border hover:border-primary/50"
                      }`}
                      onClick={() =>
                        setSelectedQuestion(selectedQuestion === q.id ? null : q.id)
                      }
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-green-500/10">
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {q.part}
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              {q.skill}
                            </Badge>
                          </div>

                          <p className="line-clamp-2 text-sm font-medium text-foreground">
                            {q.question}
                          </p>

                          <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                            <span>
                              Bạn chọn: <span className="text-green-500">{q.userAnswer}</span>
                            </span>
                            {q.correctAnswer ? (
                              <span>
                                Đáp án:{" "}
                                <span className="text-green-500">
                                  {q.correctAnswer}
                                </span>
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <ChevronRight
                          className={`h-5 w-5 text-muted-foreground transition-transform ${
                            selectedQuestion === q.id ? "rotate-90" : ""
                          }`}
                        />
                      </div>

                      {selectedQuestion === q.id ? (
                        <div className="mt-4 border-t border-border pt-4">
                          <div className="flex items-start gap-2 rounded-lg bg-primary/5 p-3">
                            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <p className="text-sm text-foreground">
                              {q.explanation}
                            </p>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="rounded-xl border-border">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg text-foreground">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                Điểm cần cải thiện
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              {weaknesses.map((w, index) => (
                <div
                  key={`${w.skill}-${index}`}
                  className="rounded-lg border border-orange-500/20 bg-orange-500/5 p-3"
                >
                  <p className="text-sm font-medium text-foreground">{w.skill}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {w.description}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="rounded-xl border-primary bg-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg text-foreground">
                <Brain className="h-5 w-5 text-primary" />
                Hỏi AI Tutor
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Hỏi về bất kỳ câu hỏi nào bạn chưa hiểu
                {selectedSummaryItem
                  ? ` • Đang hỏi theo ngữ cảnh câu ${selectedSummaryItem.questionNumber}`
                  : ""}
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
                        Đang suy nghĩ...
                      </div>
                    </div>
                  ) : null}
                </div>
              </ScrollArea>

              <div className="flex gap-2">
                <Input
                  placeholder="Nhập câu hỏi..."
                  value={aiMessage}
                  onChange={(e) => setAiMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAskTutor();
                    }
                  }}
                  className="flex-1"
                />
                <Button
                  size="icon"
                  type="button"
                  onClick={handleAskTutor}
                  disabled={tutorLoading || !aiMessage.trim()}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-xl border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg text-foreground">
                Gợi ý tiếp theo
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              <Link
                href="/practice?skill=prepositions"
                className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/50 hover:bg-accent/50"
              >
                <Target className="h-5 w-5 text-primary" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    Luyện kỹ năng yếu hơn
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Tập trung vào phần còn yếu
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>

              <Link
                href={payload.runnerHref || "/practice"}
                className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/50 hover:bg-accent/50"
              >
                <Headphones className="h-5 w-5 text-primary" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    Làm lại bộ vừa rồi
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Ôn lại đúng part bạn vừa luyện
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
