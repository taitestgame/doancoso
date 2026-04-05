"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flag,
  Loader2,
  Send,
  Sparkles,
  Brain,
  Languages,
  X,
  LayoutGrid,
  BarChart3,
  Copy,
  CheckCheck,
} from "lucide-react";

import { AudioPlayerBar } from "@/components/audio-player-bar";
import { ProFeatureGuard } from "@/components/pro-feature-guard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { api, type ToeicRunnerQuestion, toAbsoluteAssetUrl } from "@/lib/api";

type RunnerQuestion = ToeicRunnerQuestion & {
  clientKey: string;
  globalOrder: number;
  originalNumber: number;
};

type PracticeRunnerProgress = {
  fingerprint: string;
  answers: Record<string, number>;
  flagged: string[];
  currentIndex: number;
  timeLeft: number;
  savedAt: number;
};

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

type Difficulty = "easy" | "medium" | "hard" | "mixed";

type TutorMessage = {
  role: "user" | "assistant";
  content: string;
};

type SelectionTranslateState = {
  text: string;
  x: number;
  y: number;
  visible: boolean;
};

type ParsedTranslation = {
  main: string;
  notes: string[];
};

const RUNNER_PROGRESS_KEY = "practice_runner_progress_v3";
const PRACTICE_SUMMARY_KEY = "practice_summary_v2";

function parsePartsParam(value: string | null) {
  if (!value?.trim()) return [1];

  const parts = value
    .split(",")
    .map((item) => Number(item.trim()))
    .filter((item) => Number.isInteger(item) && item >= 1 && item <= 7);

  return Array.from(new Set(parts)).sort((a, b) => a - b);
}

function parseCountParam(value: string | null) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return 30;
  return Math.min(parsed, 200);
}

function parseDifficultyParam(value: string | null): Difficulty {
  if (!value?.trim()) return "mixed";

  const normalized = value.trim().toLowerCase();
  if (
    normalized === "easy" ||
    normalized === "medium" ||
    normalized === "hard" ||
    normalized === "mixed"
  ) {
    return normalized;
  }

  return "mixed";
}

function parseScoreParam(value: string | null) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return undefined;
  return parsed;
}

function parsePositiveInt(value: string | null) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return undefined;
  return Math.floor(parsed);
}

function formatTime(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  if (hrs > 0) {
    return `${hrs.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }

  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
}

function getQuestionMetaLabel(question: RunnerQuestion, currentIndex: number) {
  const skill = (question.skill || "").trim();

  if (question.part === 1) return "Identifying actions";
  if (question.part === 2) return "Question-Response";
  if (question.part === 3) return "Conversations";
  if (question.part === 4) return "Talks";
  if (question.part === 5) return "Grammar + Vocabulary";
  if (question.part === 6) return "Text Completion";
  if (question.part === 7) return "Reading Comprehension";

  return skill || `Câu ${currentIndex + 1}`;
}

function normalizeQuestions(
  questions: ToeicRunnerQuestion[],
): RunnerQuestion[] {
  return questions.map((question, index) => {
    const originalNumber =
      typeof question.questionNumber === "number" && question.questionNumber > 0
        ? question.questionNumber
        : index + 1;

    return {
      ...question,
      clientKey: `${question.part}-${question.id}-${originalNumber}-${index}`,
      globalOrder: index + 1,
      originalNumber,
    };
  });
}

function buildTutorPrompt(
  question: RunnerQuestion,
  userMessage: string,
  selectedAnswerIndex: number | undefined,
) {
  const selectedAnswerText =
    typeof selectedAnswerIndex === "number"
      ? question.options[selectedAnswerIndex] ?? null
      : null;

  const optionsText = question.options
    .map((opt, i) => `${String.fromCharCode(65 + i)}. ${opt}`)
    .join("\n");

  return `
Bạn là AI Tutor hỗ trợ giải TOEIC ngắn gọn, dễ hiểu, bằng tiếng Việt.
Không tiết lộ đáp án đúng ngay nếu người học chưa yêu cầu trực tiếp.
Ưu tiên:
1. giải thích ngữ pháp / từ vựng / dấu hiệu nhận biết
2. gợi ý cách loại đáp án sai
3. chỉ đưa đáp án nếu người học hỏi trực tiếp hoặc muốn xác nhận

Thông tin câu hỏi hiện tại:
- Part: ${question.part}
- Skill: ${question.skill}
- Question number: ${question.questionNumber}
- Question: ${question.question}

Options:
${optionsText}

Người học hiện đang chọn:
${selectedAnswerText ? selectedAnswerText : "Chưa chọn đáp án"}

Câu hỏi của người học:
${userMessage}
  `.trim();
}

function buildTranslatePrompt(selectedText: string) {
  return `
Bạn là công cụ dịch Anh-Việt.
Nhiệm vụ:
- Dịch chính xác đoạn tiếng Anh sang tiếng Việt.
- Nếu là câu TOEIC, ưu tiên dịch tự nhiên, dễ hiểu.
- Không giải thích dài dòng.
- Trả về đúng 2 phần:

Bản dịch:
...
Từ/ cụm đáng chú ý:
- ...
- ...

Đoạn cần dịch:
${selectedText}
  `.trim();
}

function parseTranslationResult(raw: string): ParsedTranslation {
  const text = raw.trim();
  if (!text) {
    return {
      main: "",
      notes: [],
    };
  }

  const translationMatch = text.match(
    /Bản dịch:\s*([\s\S]*?)(?:Từ\/\s*cụm\s*đáng\s*chú\s*ý:|$)/i,
  );
  const notesMatch = text.match(/Từ\/\s*cụm\s*đáng\s*chú\s*ý:\s*([\s\S]*)/i);

  const main = translationMatch?.[1]?.trim() || text;

  const notesRaw = notesMatch?.[1]?.trim() || "";
  const notes = notesRaw
    .split("\n")
    .map((line) => line.replace(/^[-•*\s]+/, "").trim())
    .filter(Boolean);

  return { main, notes };
}

function RunnerSkeleton() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex items-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Đang tải bài luyện tập...
      </div>
    </div>
  );
}

function PracticeRunnerInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const submittingRef = useRef(false);
  const tutorScrollRef = useRef<HTMLDivElement | null>(null);
  const translatePopupRef = useRef<HTMLDivElement | null>(null);

  const selectedParts = useMemo(
    () => parsePartsParam(searchParams.get("parts")),
    [searchParams],
  );

  const requestedCount = useMemo(
    () => parseCountParam(searchParams.get("count")),
    [searchParams],
  );

  const requestedDifficulty = useMemo(
    () => parseDifficultyParam(searchParams.get("difficulty")),
    [searchParams],
  );

  const currentScore = useMemo(
    () => parseScoreParam(searchParams.get("currentScore")),
    [searchParams],
  );
  const roadmapWeekId = useMemo(
    () => parsePositiveInt(searchParams.get("roadmapWeekId")),
    [searchParams],
  );
  const roadmapSetId = useMemo(
    () => parsePositiveInt(searchParams.get("setId")),
    [searchParams],
  );

  const practiceMode = useMemo(
    () => searchParams.get("mode")?.trim().toLowerCase() || "exam",
    [searchParams],
  );

  const [questions, setQuestions] = useState<RunnerQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [fingerprint, setFingerprint] = useState("");
  const [readyToPersist, setReadyToPersist] = useState(false);
  const [roadmapMeta, setRoadmapMeta] = useState<{
    title: string;
    description: string;
  } | null>(null);

  const [tutorInput, setTutorInput] = useState("");
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorMessages, setTutorMessages] = useState<TutorMessage[]>([
    {
      role: "assistant",
      content:
        "Xin chào! Tôi là AI Tutor. Bạn có thắc mắc gì về bài luyện tập không?",
    },
  ]);

  const [selectionState, setSelectionState] = useState<SelectionTranslateState>({
    text: "",
    x: 0,
    y: 0,
    visible: false,
  });
  const [translateLoading, setTranslateLoading] = useState(false);
  const [translateResult, setTranslateResult] = useState("");
  const [showTranslateCard, setShowTranslateCard] = useState(false);
  const [copiedTranslation, setCopiedTranslation] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError("");
      setReadyToPersist(false);

      try {
        let rawData: ToeicRunnerQuestion[] = [];

        if (roadmapWeekId && roadmapSetId) {
          const roadmapData = await api.getRoadmapSetQuestions(
            roadmapWeekId,
            roadmapSetId,
          );
          if (cancelled) return;
          rawData = roadmapData.questions || [];
          setRoadmapMeta({
            title: roadmapData.title,
            description: roadmapData.description,
          });
        } else {
          setRoadmapMeta(null);
          rawData =
            selectedParts.length === 1
              ? await api.getToeicRunnerByPart(
                  selectedParts[0],
                  requestedCount,
                  requestedDifficulty,
                  currentScore,
                )
              : await api.getToeicRunnerMixed(
                  selectedParts,
                  requestedCount,
                  requestedDifficulty,
                  currentScore,
                );
        }

        if (cancelled) return;

        if (!Array.isArray(rawData) || rawData.length === 0) {
          setQuestions([]);
          setLoadError("Không có dữ liệu câu hỏi cho bộ luyện tập này.");
          setFingerprint("");
          setTimeLeft(0);
          return;
        }

        const data = normalizeQuestions(rawData);

        const nextFingerprint = [
          roadmapWeekId ?? "na",
          roadmapSetId ?? "na",
          selectedParts.join("-"),
          requestedCount,
          requestedDifficulty,
          currentScore ?? "na",
          practiceMode,
          data.map((item) => item.clientKey).join("-"),
        ].join(":");

        const initialTimeLeft = Math.max(data.length * 45, 15 * 60);

        setQuestions(data);
        setFingerprint(nextFingerprint);

        let restored = false;

        if (typeof window !== "undefined") {
          try {
            const raw = window.sessionStorage.getItem(RUNNER_PROGRESS_KEY);
            if (raw) {
              const parsed = JSON.parse(raw) as PracticeRunnerProgress;

              if (parsed?.fingerprint === nextFingerprint) {
                const elapsed = Math.max(
                  0,
                  Math.floor(
                    (Date.now() - (parsed.savedAt || Date.now())) / 1000,
                  ),
                );

                setAnswers(parsed.answers || {});
                setFlagged(Array.isArray(parsed.flagged) ? parsed.flagged : []);
                setCurrentIndex(
                  Math.min(
                    Math.max(parsed.currentIndex || 0, 0),
                    Math.max(data.length - 1, 0),
                  ),
                );
                setTimeLeft(
                  Math.max(0, (parsed.timeLeft || initialTimeLeft) - elapsed),
                );
                restored = true;
              }
            }
          } catch {}
        }

        if (!restored) {
          setAnswers({});
          setFlagged([]);
          setCurrentIndex(0);
          setTimeLeft(initialTimeLeft);
        }
      } catch (error) {
        if (cancelled) return;

        setQuestions([]);
        setFingerprint("");
        setTimeLeft(0);
        setLoadError(
          error instanceof Error
            ? error.message
            : "Khong tai duoc du lieu luyen tap.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
          setReadyToPersist(true);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [
    requestedCount,
    requestedDifficulty,
    selectedParts,
    currentScore,
    practiceMode,
    roadmapWeekId,
    roadmapSetId,
  ]);

  useEffect(() => {
    if (loading || !questions.length || timeLeft <= 0) return;

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [loading, questions.length, timeLeft]);

  useEffect(() => {
    if (
      !readyToPersist ||
      !fingerprint ||
      !questions.length ||
      typeof window === "undefined"
    ) {
      return;
    }

    const payload: PracticeRunnerProgress = {
      fingerprint,
      answers,
      flagged,
      currentIndex,
      timeLeft,
      savedAt: Date.now(),
    };

    window.sessionStorage.setItem(RUNNER_PROGRESS_KEY, JSON.stringify(payload));
  }, [
    answers,
    currentIndex,
    fingerprint,
    flagged,
    questions.length,
    readyToPersist,
    timeLeft,
  ]);

  useEffect(() => {
    if (tutorScrollRef.current) {
      tutorScrollRef.current.scrollTop = tutorScrollRef.current.scrollHeight;
    }
  }, [tutorMessages, tutorLoading]);

  useEffect(() => {
    const handleSelection = () => {
      const selection = window.getSelection();
      const selectedText = selection?.toString().trim() || "";

      if (!selectedText || selectedText.length < 2) {
        setSelectionState((prev) => ({ ...prev, visible: false }));
        return;
      }

      const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
      const rect = range?.getBoundingClientRect();

      if (!rect) {
        setSelectionState((prev) => ({ ...prev, visible: false }));
        return;
      }

      setSelectionState({
        text: selectedText,
        x: rect.left + window.scrollX + rect.width / 2,
        y: rect.top + window.scrollY - 10,
        visible: true,
      });
    };

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        translatePopupRef.current &&
        target &&
        translatePopupRef.current.contains(target)
      ) {
        return;
      }

      setSelectionState((prev) => ({ ...prev, visible: false }));
    };

    document.addEventListener("mouseup", handleSelection);
    document.addEventListener("keyup", handleSelection);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mouseup", handleSelection);
      document.removeEventListener("keyup", handleSelection);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const currentQuestion = questions[currentIndex] ?? null;
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = Math.max(totalQuestions - answeredCount, 0);
  const progress = totalQuestions ? (answeredCount / totalQuestions) * 100 : 0;

  const selectedAnswer =
    currentQuestion && answers[currentQuestion.clientKey] !== undefined
      ? answers[currentQuestion.clientKey]
      : -1;

  const absoluteAudioUrl = toAbsoluteAssetUrl(
    currentQuestion?.audio?.path ?? currentQuestion?.audioUrl ?? null,
  );
  const absoluteImageUrl = toAbsoluteAssetUrl(
    currentQuestion?.graphic?.path ?? currentQuestion?.image?.path ?? null,
  );
  const currentSectionIsListening =
    currentQuestion?.section?.toLowerCase() === "listening";
  const hasAudio = Boolean(absoluteAudioUrl);
  const hasImage = Boolean(absoluteImageUrl);
  const hasPassage = Boolean(currentQuestion?.passage?.text?.trim());

  const summaryTitle = useMemo(() => {
    if (roadmapMeta?.title) {
      return roadmapMeta.title;
    }

    const difficultyLabel =
      requestedDifficulty === "easy"
        ? "Easy"
        : requestedDifficulty === "medium"
          ? "Medium"
          : requestedDifficulty === "hard"
            ? "Hard"
            : "Mixed";

    if (!selectedParts.length) return `Practice session - ${difficultyLabel}`;
    if (selectedParts.length === 1) {
      return `Practice Part ${selectedParts[0]} - ${difficultyLabel}`;
    }
    return `Practice Parts ${selectedParts.join(", ")} - ${difficultyLabel}`;
  }, [requestedDifficulty, selectedParts, roadmapMeta]);

  const runnerHref = useMemo(() => {
    const query = new URLSearchParams();
    if (roadmapWeekId && roadmapSetId) {
      query.set("roadmapWeekId", String(roadmapWeekId));
      query.set("setId", String(roadmapSetId));
    } else {
      query.set("parts", selectedParts.join(","));
      query.set("count", String(requestedCount));
    }

    if (requestedDifficulty && requestedDifficulty !== "mixed") {
      query.set("difficulty", requestedDifficulty);
    }

    if (typeof currentScore === "number") {
      query.set("currentScore", String(currentScore));
    }

    if (practiceMode) {
      query.set("mode", practiceMode);
    }

    return `/practice/runner?${query.toString()}`;
  }, [
    requestedCount,
    requestedDifficulty,
    selectedParts,
    currentScore,
    practiceMode,
    roadmapWeekId,
    roadmapSetId,
  ]);

  const partCounts = useMemo(() => {
    const counts = new Map<number, number>();

    questions.forEach((question) => {
      counts.set(question.part, (counts.get(question.part) || 0) + 1);
    });

    return Array.from(counts.entries()).sort((a, b) => a[0] - b[0]);
  }, [questions]);

  const effectiveDifficultyLabel =
    requestedDifficulty === "easy"
      ? "Dễ"
      : requestedDifficulty === "medium"
        ? "Trung bình"
        : requestedDifficulty === "hard"
          ? "Khó"
          : "Hỗn hợp";

  const submitAttempt = () => {
    if (
      !questions.length ||
      submittingRef.current ||
      typeof window === "undefined"
    )
      return;

    submittingRef.current = true;

    const initialDuration = Math.max(questions.length * 45, 15 * 60);
    const timeSpentSeconds = Math.max(0, initialDuration - timeLeft);

    const payload: PracticeSummaryPayload = {
      title: summaryTitle,
      subtitle:
        roadmapMeta?.description ||
        "Kết quả được chấm từ answer key đã ghép vào manifest TOEIC.",
      runnerHref,
      totalQuestions: questions.length,
      answeredCount,
      unansweredCount,
      flaggedCount: flagged.length,
      completionRate: questions.length
        ? Math.round((answeredCount / questions.length) * 100)
        : 0,
      timeSpentSeconds,
      submittedAt: new Date().toISOString(),
      items: questions.map((question, index) => {
        const selectedAnswerIndex = answers[question.clientKey];

        return {
          id: question.id,
          part: question.part,
          section: question.section,
          skill: question.skill,
          questionNumber:
            typeof question.questionNumber === "number" &&
            question.questionNumber > 0
              ? question.questionNumber
              : index + 1,
          question: question.question,
          options: question.options,
          selectedAnswerIndex:
            typeof selectedAnswerIndex === "number"
              ? selectedAnswerIndex
              : null,
          selectedAnswerText:
            typeof selectedAnswerIndex === "number"
              ? question.options[selectedAnswerIndex] || null
              : null,
          correctAnswerIndex:
            typeof question.correctAnswerIndex === "number"
              ? question.correctAnswerIndex
              : null,
          correctAnswerText:
            typeof question.correctAnswerIndex === "number"
              ? question.options[question.correctAnswerIndex] || null
              : null,
          explanation: question.explanation ?? null,
          isFlagged: flagged.includes(question.clientKey),
        };
      }),
    };

    window.sessionStorage.setItem(
      PRACTICE_SUMMARY_KEY,
      JSON.stringify(payload),
    );
    window.sessionStorage.removeItem(RUNNER_PROGRESS_KEY);
    router.push("/practice/summary");
  };

  useEffect(() => {
    if (!loading && questions.length > 0 && timeLeft === 0) {
      submitAttempt();
    }
  }, [loading, questions.length, timeLeft]);

  const toggleFlag = (questionKey: string) => {
    setFlagged((prev) =>
      prev.includes(questionKey)
        ? prev.filter((id) => id !== questionKey)
        : [...prev, questionKey],
    );
  };

  const handleAnswer = (questionKey: string, optionIndex: number) => {
    setAnswers((prev) => ({
      ...prev,
      [questionKey]: optionIndex,
    }));
  };

  const handleAskTutor = async () => {
    if (!currentQuestion || tutorLoading) return;

    const finalMessage = tutorInput.trim();
    if (!finalMessage) return;

    setTutorMessages((prev) => [
      ...prev,
      { role: "user", content: finalMessage },
    ]);
    setTutorInput("");
    setTutorLoading(true);

    try {
      const prompt = buildTutorPrompt(
        currentQuestion,
        finalMessage,
        answers[currentQuestion.clientKey],
      );
      const response = await api.chat(prompt);

      setTutorMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            response.reply ||
            "Mình chưa tạo được phản hồi phù hợp cho câu này.",
        },
      ]);
    } catch (error) {
      setTutorMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? `Không gọi được AI Tutor: ${error.message}`
              : "Không gọi được AI Tutor.",
        },
      ]);
    } finally {
      setTutorLoading(false);
    }
  };

  const handleTranslateSelection = async () => {
    const selectedText = selectionState.text.trim();
    if (!selectedText || translateLoading) return;

    setTranslateLoading(true);
    setShowTranslateCard(true);
    setCopiedTranslation(false);

    try {
      const prompt = buildTranslatePrompt(selectedText);
      const response = await api.chat(prompt);
      setTranslateResult(
        response.reply || "Chưa dịch được đoạn bạn đã bôi đen.",
      );
    } catch (error) {
      setTranslateResult(
        error instanceof Error
          ? `Không dịch được: ${error.message}`
          : "Không dịch được đoạn đã chọn.",
      );
    } finally {
      setTranslateLoading(false);
      setSelectionState((prev) => ({ ...prev, visible: false }));
    }
  };

  const handleCopyTranslation = async () => {
    try {
      const parsed = parseTranslationResult(translateResult);
      await navigator.clipboard.writeText(parsed.main || translateResult);
      setCopiedTranslation(true);
      window.setTimeout(() => setCopiedTranslation(false), 1600);
    } catch {}
  };

  if (loading) {
    return <RunnerSkeleton />;
  }

  if (loadError || !currentQuestion) {
    return (
      <Card className="rounded-[24px] border-border shadow-sm">
        <CardContent className="flex min-h-[260px] flex-col items-center justify-center gap-4 text-center">
          <div className="text-lg font-semibold">
            Không mở được bài luyện tập
          </div>
          <p className="max-w-xl text-sm text-muted-foreground">
            {loadError || "Không có dữ liệu để hiển thị."}
          </p>
          <div className="flex gap-3">
            <Button variant="outline" asChild>
              <Link href="/practice">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Quay lại luyện tập
              </Link>
            </Button>
            <Button onClick={() => router.refresh()}>Tải lại</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const currentMetaLabel = getQuestionMetaLabel(currentQuestion, currentIndex);
  const parsedTranslation = parseTranslationResult(translateResult);

  return (
    <div className="relative w-full px-4 pb-6 pt-2 xl:px-8 2xl:px-10">
      {selectionState.visible ? (
        <div
          ref={translatePopupRef}
          className="absolute z-50 -translate-x-1/2 -translate-y-full"
          style={{
            left: selectionState.x,
            top: selectionState.y,
          }}
        >
          <button
            type="button"
            onClick={handleTranslateSelection}
            className="inline-flex items-center gap-2 rounded-full bg-[#4F8CFF] px-4 py-2 text-sm font-medium text-white shadow-lg transition hover:bg-[#3F7EF7]"
          >
            <Languages className="h-4 w-4" />
            Dịch sang tiếng Việt
          </button>
        </div>
      ) : null}

      <div className="mb-5 flex flex-col gap-4 border-b border-border/70 pb-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/practice"
            className="inline-flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Thoát
          </Link>

          <Badge className="h-7 rounded-full bg-primary px-3 text-[11px] font-semibold text-primary-foreground hover:bg-primary">
            {currentSectionIsListening ? "Listening" : "Reading"}
          </Badge>

          <Badge
            variant="outline"
            className="h-7 rounded-full border-border bg-white px-3 text-[11px] font-semibold"
          >
            Part {currentQuestion.part}
          </Badge>

          <Badge
            variant="outline"
            className="h-7 rounded-full border-border bg-white px-3 text-[11px] font-semibold"
          >
            {effectiveDifficultyLabel}
          </Badge>

          <Badge
            variant="secondary"
            className="h-7 rounded-full bg-muted px-3 text-[11px] font-semibold text-muted-foreground"
          >
            {totalQuestions} câu
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-3 lg:gap-5">
          <div className="flex min-w-[220px] items-center gap-2">
            <Progress value={progress} className="h-2.5 w-full" />
            <span className="shrink-0 text-sm font-medium text-muted-foreground">
              {answeredCount}/{totalQuestions}
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm text-muted-foreground ring-1 ring-border">
            <Clock3 className="h-4 w-4" />
            <span className="font-semibold text-foreground">
              {formatTime(timeLeft)}
            </span>
          </div>

          <Button
            className="h-10 rounded-2xl px-5 text-sm font-semibold"
            onClick={submitAttempt}
          >
            <Send className="mr-2 h-4 w-4" />
            Nộp bài
          </Button>
        </div>
      </div>

      <div className="mb-5 rounded-[22px] border border-[#f0dfb4] bg-[#fff9eb] px-4 py-3 text-sm text-[#7a5b00]">
        <div className="flex items-start gap-2">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Bộ câu hiện tại đang chạy theo difficulty{" "}
            <strong>{effectiveDifficultyLabel}</strong>
            {typeof currentScore === "number"
              ? ` (currentScore=${currentScore})`
              : ""}{" "}
            và đã dời AI Tutor vào ngay màn làm bài.
          </p>
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(340px,0.9fr)]">
        <div className="space-y-5">
          {showTranslateCard ? (
            <Card className="overflow-hidden rounded-[24px] border border-[#CFE0FF] bg-white shadow-[0_10px_35px_rgba(79,140,255,0.10)]">
              <div className="border-b border-[#E6EEFF] bg-gradient-to-r from-[#F7FAFF] via-[#F3F8FF] to-[#EEF5FF] px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EAF2FF] text-[#4F8CFF] shadow-sm">
                      <Languages className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-base font-semibold text-[#0F172A]">
                        Dịch Anh → Việt
                      </div>
                      <div className="text-xs text-[#64748B]">
                        Chỉ hiển thị bản dịch tiếng Việt
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyTranslation}
                      className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#DCE8FF] bg-white px-3 text-sm font-medium text-[#2563EB] transition hover:bg-[#F8FBFF]"
                    >
                      {copiedTranslation ? (
                        <>
                          <CheckCheck className="h-4 w-4" />
                          Đã copy
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          Copy
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowTranslateCard(false)}
                      className="rounded-xl p-2 text-[#64748B] transition hover:bg-white hover:text-[#0F172A]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <CardContent className="p-5">
                <div className="rounded-[20px] border border-[#D8E6FF] bg-gradient-to-b from-[#F8FBFF] to-[#F4F8FF] p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DDEAFF] text-[#2563EB]">
                      <Languages className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A]">
                        Bản dịch tiếng Việt
                      </div>
                      <div className="text-xs text-[#64748B]">
                        Ưu tiên cách diễn đạt tự nhiên, dễ hiểu
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white p-4 text-sm leading-7 text-[#0F172A] ring-1 ring-[#DDE7F7]">
                    {translateLoading
                      ? "Đang dịch..."
                      : parsedTranslation.main || translateResult || "Chưa có bản dịch."}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}

          <Card className="rounded-[30px] border border-border bg-card shadow-sm">
            <CardContent className="p-6">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="secondary"
                    className="h-7 rounded-full bg-muted px-3 text-[11px] font-semibold"
                  >
                    Câu {currentIndex + 1}/{totalQuestions}
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="h-7 rounded-full bg-muted px-3 text-[11px] font-semibold"
                  >
                    Câu gốc {currentQuestion.originalNumber}
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="h-7 rounded-full bg-muted px-3 text-[11px] font-semibold"
                  >
                    {currentMetaLabel}
                  </Badge>
                  <Badge
                    variant="secondary"
                    className="h-7 rounded-full bg-muted px-3 text-[11px] font-semibold"
                  >
                    Test {currentQuestion.test}
                  </Badge>

                  {currentQuestion.difficulty ? (
                    <Badge
                      variant="secondary"
                      className="h-7 rounded-full bg-muted px-3 text-[11px] font-semibold"
                    >
                      {currentQuestion.difficulty}
                    </Badge>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => toggleFlag(currentQuestion.clientKey)}
                  className="inline-flex items-center gap-2 rounded-full px-2 text-sm font-medium text-foreground hover:text-primary"
                >
                  <Flag
                    className={`h-4 w-4 ${
                      flagged.includes(currentQuestion.clientKey)
                        ? "fill-yellow-400 text-yellow-500"
                        : ""
                    }`}
                  />
                  Đánh dấu
                </button>
              </div>

              {hasAudio ? (
                <div className="mb-5 rounded-[22px] border border-border bg-[#f8fbff] p-3">
                  <AudioPlayerBar
                    src={absoluteAudioUrl}
                    className="border-0 bg-transparent p-0 shadow-none"
                  />
                </div>
              ) : null}

              {hasImage ? (
                <div className="mb-5 overflow-hidden rounded-[24px] border border-border bg-[#fbfcfe]">
                  <img
                    src={absoluteImageUrl || undefined}
                    alt={`Question ${currentQuestion.originalNumber}`}
                    className="h-auto max-h-[470px] w-full object-contain"
                  />
                </div>
              ) : null}

              {hasPassage ? (
                <div className="mb-5 rounded-[22px] border border-border bg-[#fbfcfe] px-5 py-4">
                  {currentQuestion.passage?.title ? (
                    <div className="mb-2 text-sm font-semibold text-foreground">
                      {currentQuestion.passage.title}
                    </div>
                  ) : null}
                  <div className="whitespace-pre-wrap text-[14px] leading-7 text-foreground select-text">
                    {currentQuestion.passage?.text}
                  </div>
                </div>
              ) : null}

              <div className="mb-2 text-xs text-muted-foreground">
                Bôi đen câu tiếng Anh để dịch nhanh sang tiếng Việt.
              </div>

              <div className="mb-6 text-[21px] font-semibold leading-9 text-foreground select-text">
                {currentQuestion.question}
              </div>

              <div className="space-y-3">
                {currentQuestion.options.map((option, index) => {
                  const optionLabel = String.fromCharCode(65 + index);
                  const isSelected = selectedAnswer === index;

                  return (
                    <button
                      key={`${currentQuestion.clientKey}-${index}`}
                      type="button"
                      onClick={() =>
                        handleAnswer(currentQuestion.clientKey, index)
                      }
                      className={`flex w-full items-center gap-4 rounded-[18px] border px-4 py-4 text-left transition ${
                        isSelected
                          ? "border-primary bg-primary/5 shadow-[0_0_0_3px_rgba(59,130,246,0.08)]"
                          : "border-border bg-white hover:border-primary/40 hover:bg-muted/30"
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-[#f5f7fb] text-foreground"
                        }`}
                      >
                        {isSelected ? <Check className="h-4 w-4" /> : optionLabel}
                      </div>

                      <span className="text-[15px] leading-7 text-foreground select-text">
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-7 flex items-center justify-between">
                <Button
                  variant="outline"
                  className="h-11 rounded-2xl border-border px-5 text-sm text-muted-foreground"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                >
                  <ChevronLeft className="mr-1.5 h-4 w-4" />
                  Câu trước
                </Button>

                <Button
                  className="h-11 rounded-2xl px-5 text-sm font-semibold"
                  disabled={currentIndex === totalQuestions - 1}
                  onClick={() =>
                    setCurrentIndex((prev) =>
                      Math.min(totalQuestions - 1, prev + 1),
                    )
                  }
                >
                  Câu tiếp
                  <ChevronRight className="ml-1.5 h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5 xl:sticky xl:top-4">
          <Card className="rounded-[24px] border border-[#6EA2FF] bg-[#F7FAFF] shadow-sm">
            <ProFeatureGuard
              feature="aiChatUnlimited"
              compact
              title="AI Tutor trong practice runner là tính năng Pro"
              description="Free vẫn làm practice. Nâng cấp Pro để chat AI ngay trong lúc làm bài và dịch nhanh theo ngữ cảnh."
            >
            <CardContent className="p-5">
              <div className="mb-4 flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF2FF] text-[#4F8CFF]">
                  <Brain className="h-4 w-4" />
                </div>

                <div>
                  <div className="text-[24px] font-semibold leading-none text-[#0F172A]">
                    Hỏi AI Tutor
                  </div>
                  <div className="mt-2 text-sm text-[#64748B]">
                    Hỏi về bất kỳ câu hỏi nào bạn chưa hiểu
                  </div>
                </div>
              </div>

              <div className="mb-4 rounded-[18px] bg-[#EEF4FF] p-4">
                <div
                  ref={tutorScrollRef}
                  className="h-[120px] overflow-y-auto"
                >
                  <div className="space-y-3">
                    {tutorMessages.map((message, index) => (
                      <div
                        key={`${message.role}-${index}`}
                        className={`flex items-start gap-2 ${
                          message.role === "user"
                            ? "justify-end"
                            : "justify-start"
                        }`}
                      >
                        {message.role === "assistant" ? (
                          <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4F8CFF] text-white">
                            <Sparkles className="h-3.5 w-3.5" />
                          </div>
                        ) : null}

                        <div
                          className={`max-w-[92%] rounded-[16px] px-4 py-3 text-sm leading-6 shadow-sm ${
                            message.role === "assistant"
                              ? "bg-white text-[#0F172A]"
                              : "bg-[#4F8CFF] text-white"
                          }`}
                        >
                          {message.content}
                        </div>
                      </div>
                    ))}

                    {tutorLoading ? (
                      <div className="flex items-start gap-2">
                        <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4F8CFF] text-white">
                          <Sparkles className="h-3.5 w-3.5" />
                        </div>

                        <div className="rounded-[16px] bg-white px-4 py-3 text-sm text-[#64748B] shadow-sm">
                          Đang suy nghĩ...
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-[16px] border border-[#D7E3F8] bg-white px-3 py-2">
                <input
                  value={tutorInput}
                  onChange={(e) => setTutorInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAskTutor();
                    }
                  }}
                  placeholder="Nhập câu hỏi..."
                  className="flex-1 border-0 bg-transparent text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
                />

                <button
                  type="button"
                  onClick={handleAskTutor}
                  disabled={tutorLoading || !tutorInput.trim()}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4F8CFF] text-white transition hover:bg-[#3F7EF7] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </CardContent>
            </ProFeatureGuard>
          </Card>

          <Card className="rounded-[26px] border border-border bg-card shadow-sm">
            <CardContent className="p-5">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <BarChart3 className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[16px] font-semibold text-foreground">
                    Tiến độ hiện tại
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Tóm tắt nhanh trong lúc làm
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between rounded-2xl bg-[#f8fbff] px-4 py-3">
                  <span className="text-muted-foreground">Difficulty</span>
                  <span className="font-semibold text-foreground">
                    {effectiveDifficultyLabel}
                  </span>
                </div>

                {typeof currentScore === "number" ? (
                  <div className="flex items-center justify-between rounded-2xl bg-[#f8fbff] px-4 py-3">
                    <span className="text-muted-foreground">Current score</span>
                    <span className="font-semibold text-foreground">
                      {currentScore}
                    </span>
                  </div>
                ) : null}

                <div className="flex items-center justify-between rounded-2xl bg-[#f8fbff] px-4 py-3">
                  <span className="text-muted-foreground">Đã trả lời</span>
                  <span className="font-semibold text-foreground">
                    {answeredCount}/{totalQuestions}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-[#f8fbff] px-4 py-3">
                  <span className="text-muted-foreground">Chưa trả lời</span>
                  <span className="font-semibold text-foreground">
                    {unansweredCount}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-[#f8fbff] px-4 py-3">
                  <span className="text-muted-foreground">Đánh dấu</span>
                  <span className="font-semibold text-orange-500">
                    {flagged.length}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-[#f8fbff] px-4 py-3">
                  <span className="text-muted-foreground">Câu hiện tại</span>
                  <span className="font-semibold text-foreground">
                    {currentIndex + 1}
                  </span>
                </div>

                <div className="border-t border-border pt-3">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Phân bố theo part
                  </div>

                  <div className="space-y-2">
                    {partCounts.map(([part, count]) => (
                      <div
                        key={part}
                        className="flex items-center justify-between rounded-xl px-1 py-1 text-sm"
                      >
                        <span className="text-muted-foreground">Part {part}</span>
                        <span className="font-semibold text-foreground">
                          {count} câu
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-5 rounded-[28px] border border-border bg-card shadow-sm">
        <CardContent className="p-5">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                <LayoutGrid className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[16px] font-semibold text-foreground">
                  Danh sách câu hỏi
                </div>
                <div className="text-xs text-muted-foreground">
                  Điều hướng nhanh toàn bộ bài làm
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="secondary">{totalQuestions} câu</Badge>
              <Badge variant="secondary">{effectiveDifficultyLabel}</Badge>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-8 lg:grid-cols-10 xl:grid-cols-15 2xl:grid-cols-18">
            {questions.map((question, index) => {
              const isCurrent = index === currentIndex;
              const isAnswered = answers[question.clientKey] !== undefined;
              const isFlagged = flagged.includes(question.clientKey);

              return (
                <button
                  key={question.clientKey}
                  type="button"
                  onClick={() => setCurrentIndex(index)}
                  className={`flex h-14 flex-col items-center justify-center rounded-2xl border text-xs font-medium transition ${
                    isCurrent
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : isAnswered
                        ? "border-green-200 bg-green-50 text-green-700"
                        : isFlagged
                          ? "border-yellow-200 bg-yellow-50 text-yellow-700"
                          : "border-border bg-white text-foreground hover:border-primary/40 hover:bg-muted/50"
                  }`}
                  title={`Part ${question.part} - Câu gốc ${question.originalNumber}`}
                >
                  <span className="text-sm font-semibold">{index + 1}</span>
                  <span className="opacity-80">P{question.part}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PracticeRunnerPage() {
  return (
    <Suspense fallback={<RunnerSkeleton />}>
      <PracticeRunnerInner />
    </Suspense>
  );
}
