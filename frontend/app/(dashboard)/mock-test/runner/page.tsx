"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ProFeatureGuard } from "@/components/pro-feature-guard";
import { AudioPlayerBar } from "@/components/audio-player-bar";
import { api, toAbsoluteAssetUrl, type ToeicRunnerQuestion } from "@/lib/api";
import { saveAttemptResult } from "@/lib/attempt-result-session";
import {
  clearMockTestSubmitDraft,
  saveMockTestSubmitDraft,
} from "@/lib/mock-test-submit-session";
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Flag,
  Check,
  Volume2,
  FileText,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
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

type MockOption = {
  id: string;
  text: string;
};

type MockPassage = {
  title?: string;
  text: string;
};

type MockQuestion = {
  id: number;
  part: number;
  test: number;
  groupId?: string | null;
  section: string;
  partLabel: string;
  type: string;
  question: string;
  options: MockOption[];
  correctAnswer: string;
  difficulty: "easy" | "medium" | "hard";
  skill: string;
  subskill: string;
  explanation?: string | null;
  passage?: MockPassage | null;
  audioDurationSeconds?: number;
  audioSrc?: string | null;
  imageSrc?: string | null;
  graphicSrc?: string | null;
  questionNumber?: number;
};

const toOptionId = (index: number) => String.fromCharCode(65 + index);

const toRunnerDifficulty = (difficulty?: string | null): "easy" | "medium" | "hard" => {
  if (difficulty === "easy" || difficulty === "hard") {
    return difficulty;
  }

  return "medium";
};

const mapToeicQuestionToMockQuestion = (question: ToeicRunnerQuestion): MockQuestion => ({
  id: question.id,
  part: question.part,
  test: question.test,
  groupId: question.groupId ?? null,
  section: question.section,
  partLabel: question.partLabel,
  type: question.type,
  question: question.question,
  options: (question.options || []).map((option, index) => ({
    id: toOptionId(index),
    text: option || toOptionId(index),
  })),
  correctAnswer:
    question.correctAnswer ||
    (typeof question.correctAnswerIndex === "number"
      ? toOptionId(question.correctAnswerIndex)
      : ""),
  difficulty: toRunnerDifficulty(question.difficulty),
  skill: question.skill,
  subskill: question.subskill || "",
  explanation: question.explanation ?? null,
  passage: question.passage
    ? {
        title: question.passage.title,
        text: question.passage.text,
      }
    : null,
  audioSrc: question.audio?.path || question.audioUrl || null,
  imageSrc: question.image?.path || null,
  graphicSrc: question.graphic?.path || question.image?.path || null,
  questionNumber: question.questionNumber,
});

const listeningQuestionTemplate: MockQuestion = {
  id: 1,
  part: 1,
  test: 1,
  section: "Listening",
  partLabel: "Part 1",
  type: "listening",
  question: "What does the speaker imply about the new schedule?",
  options: [
    { id: "A", text: "It has already been approved." },
    { id: "B", text: "It will begin next Monday." },
    { id: "C", text: "It needs one more review." },
    { id: "D", text: "It was sent to all employees." },
  ],
  correctAnswer: "C",
  difficulty: "medium",
  skill: "Listening",
  subskill: "Inference",
  passage: null,
  audioDurationSeconds: 18,
  audioSrc: null,
};

const readingPart5Template: MockQuestion = {
  id: 101,
  part: 5,
  test: 1,
  section: "Reading",
  partLabel: "Part 5",
  type: "sentence_completion",
  question:
    "The company's new marketing strategy has been _______ successful in attracting younger customers.",
  options: [
    { id: "A", text: "remarkable" },
    { id: "B", text: "remarkably" },
    { id: "C", text: "remark" },
    { id: "D", text: "remarking" },
  ],
  correctAnswer: "B",
  difficulty: "medium",
  skill: "Grammar",
  subskill: "Adverbs",
  passage: null,
};

const readingPart6Template: MockQuestion = {
  id: 131,
  part: 6,
  test: 1,
  section: "Reading",
  partLabel: "Part 6",
  type: "text_completion",
  question: "Which word best completes blank (1)?",
  options: [
    { id: "A", text: "announce" },
    { id: "B", text: "announced" },
    { id: "C", text: "announcement" },
    { id: "D", text: "announcing" },
  ],
  correctAnswer: "C",
  difficulty: "medium",
  skill: "Reading",
  subskill: "Text Completion",
  passage: {
    title: "Office Notice",
    text:
      "All employees are invited to attend the quarterly town hall meeting this Friday at 3:00 P.M. in Conference Room B.\n\nThe meeting agenda includes project updates, staffing plans, and an (1) _____ about the upcoming office renovation schedule.\n\nPlease arrive ten minutes early so the event can start on time.",
  },
};

const readingPart7Template: MockQuestion = {
  id: 147,
  part: 7,
  test: 1,
  section: "Reading",
  partLabel: "Part 7",
  type: "reading_comprehension",
  question: "What is the purpose of the first e-mail?",
  options: [
    { id: "A", text: "To request cost information" },
    { id: "B", text: "To inquire about a policy change" },
    { id: "C", text: "To postpone an order" },
    { id: "D", text: "To report an incorrect invoice" },
  ],
  correctAnswer: "A",
  difficulty: "medium",
  skill: "Reading",
  subskill: "Reading Comprehension",
  passage: {
    title: "E-mail Exchange",
    text:
      "To: sales@argusoffice.com\nFrom: l.harris@norwalkdesign.com\nSubject: Bulk desk order\n\nHello,\n\nOur company is planning to furnish a new office floor next month, and we are interested in ordering twenty adjustable desks. Could you please send us pricing details for bulk purchases and let us know whether assembly service is available?\n\nThank you,\nLaura Harris\n\n---\n\nTo: l.harris@norwalkdesign.com\nFrom: sales@argusoffice.com\nSubject: Re: Bulk desk order\n\nDear Ms. Harris,\n\nThank you for your inquiry. We offer a 12 percent discount on orders of fifteen units or more. Assembly service can also be included for an additional fee. I have attached a brochure with product specifications and current delivery timelines.\n\nBest regards,\nKevin Cho",
  },
};

const mockQuestions: MockQuestion[] = Array.from({ length: 200 }, (_, i) => {
  const id = i + 1;

  if (id <= 25) {
    return {
      ...listeningQuestionTemplate,
      id,
      part: 1,
      question: `Look at the picture and listen to the statements. Choose the statement that best describes what you see. (${id})`,
      subskill: "Photographs",
      audioDurationSeconds: 12,
      audioSrc: null,
    };
  }

  if (id <= 50) {
    return {
      ...listeningQuestionTemplate,
      id,
      part: 2,
      question: `Listen to the question and choose the best response. (${id})`,
      subskill: "Question-Response",
      audioDurationSeconds: 8,
      audioSrc: null,
    };
  }

  if (id <= 75) {
    return {
      ...listeningQuestionTemplate,
      id,
      part: 3,
      question: `Listen to the conversation and answer the question. (${id})`,
      subskill: "Conversations",
      audioDurationSeconds: 22,
      audioSrc: null,
    };
  }

  if (id <= 100) {
    return {
      ...listeningQuestionTemplate,
      id,
      part: 4,
      question: `Listen to the talk and answer the question. (${id})`,
      subskill: "Talks",
      audioDurationSeconds: 20,
      audioSrc: null,
    };
  }

  if (id <= 130) {
    return {
      ...readingPart5Template,
      id,
      part: 5,
      question:
        id % 2 === 0
          ? "The conference room must be reserved at least two days in _______."
          : "Applicants are advised to submit all required documents _______ the deadline.",
      subskill: id % 2 === 0 ? "Prepositions" : "Grammar",
    };
  }

  if (id <= 146) {
    return {
      ...readingPart6Template,
      id,
      part: 6,
      question: `Which word best completes blank (${((id - 131) % 4) + 1})?`,
      passage: {
        ...readingPart6Template.passage!,
        text:
          "All employees are invited to attend the quarterly town hall meeting this Friday at 3:00 P.M. in Conference Room B.\n\nThe meeting agenda includes project updates, staffing plans, and an (1) _____ about the upcoming office renovation schedule.\n\nRefreshments will be served after the presentation, and department managers will remain available to answer questions.\n\nPlease arrive ten minutes early so the event can start on time.",
      },
    };
  }

  return {
    ...readingPart7Template,
    id,
    part: 7,
    question:
      id % 3 === 0
        ? "What is suggested about Norwalk Design?"
        : id % 3 === 1
          ? "What is the purpose of the first e-mail?"
          : "What is indicated about the attached brochure?",
  };
});

const getCorrectAnswerIndex = (question: MockQuestion) =>
  question.options.findIndex((option) => option.id === question.correctAnswer);

const scaleToeicSectionScore = (correct: number, total: number) => {
  if (total <= 0) return 5;
  const scaled = 5 + Math.round((Math.max(correct, 0) / total) * 490);
  return Math.max(5, Math.min(495, scaled));
};

export default function MockTestRunnerPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const runnerType = searchParams.get("type") || "full";
  const isWeeklyCheck = runnerType === "weekly";
  const isMiniTest = runnerType === "mini";
  const isFullTest = runnerType === "full";
  const usesBackendQuestionBank = isMiniTest || isFullTest;
  const miniTestNumber = Number(searchParams.get("test") || "1");
  const fullTestNumber = Number(searchParams.get("test") || "1");
  const selectedParts = useMemo(
    () =>
      (searchParams.get("parts") || "")
        .split(",")
        .map((value) => Number(value.trim()))
        .filter((value) => Number.isFinite(value) && value >= 1 && value <= 7),
    [searchParams],
  );
  const requestedCount = useMemo(() => {
    const value = Number(searchParams.get("count") || "");
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }, [searchParams]);

  const [questions, setQuestions] = useState<MockQuestion[]>(() =>
    usesBackendQuestionBank ? [] : mockQuestions,
  );
  const [currentQuestion, setCurrentQuestion] = useState(1);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [flagged, setFlagged] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState(120 * 60);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(usesBackendQuestionBank);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (isWeeklyCheck) {
      router.replace("/weekly-check/runner");
    }
  }, [isWeeklyCheck, router]);

  useEffect(() => {
    if (isWeeklyCheck) {
      return;
    }

    if (!usesBackendQuestionBank) {
      setQuestions(mockQuestions);
      setLoadError(null);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    const request = isMiniTest
      ? api.getToeicMiniTestRunner(
          Number.isFinite(miniTestNumber) && miniTestNumber > 0 ? miniTestNumber : 1,
          selectedParts.length ? selectedParts : undefined,
          requestedCount,
        )
      : api.getToeicFullTestRunner(
          Number.isFinite(fullTestNumber) && fullTestNumber > 0 ? fullTestNumber : 1,
        );

    request
      .then((response) => {
        if (cancelled) return;
        setQuestions(response.map(mapToeicQuestionToMockQuestion));
        setCurrentQuestion(1);
        setAnswers({});
        setFlagged([]);
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setQuestions([]);
        if (!error.message) {
          setLoadError(isMiniTest ? "Khong tai duoc Mini Test." : "Khong tai duoc Full Test.");
          return;
        }
        setLoadError(error.message || "Không tải được Mini Test.");
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fullTestNumber, isMiniTest, isWeeklyCheck, miniTestNumber, requestedCount, selectedParts, usesBackendQuestionBank]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!questions.length) {
      return;
    }

    const minutes = isMiniTest
      ? Math.max(15, Math.ceil(questions.length * 1.5))
      : 120;
    setTimeLeft(minutes * 60);
  }, [isMiniTest, questions.length]);

  useEffect(() => {
    if (!isLoading && questions.length > 0 && timeLeft === 0) {
      void submitAttempt();
    }
  }, [isLoading, questions.length, timeLeft]);

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    return `${hrs.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleAnswer = (questionId: number, answer: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  const toggleFlag = (questionId: number) => {
    setFlagged((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId],
    );
  };

  const goToQuestion = (questionId: number) => {
    setCurrentQuestion(questionId);
  };

  const getQuestionStatus = (questionId: number) => {
    if (questionId === currentQuestion) return "current";
    if (flagged.includes(questionId)) return "flagged";
    if (answers[questionId]) return "answered";
    return "unanswered";
  };

  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;
  const progress = totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;
  const currentQ = questions[currentQuestion - 1];
  const isListeningSection = currentQ ? currentQ.part <= 4 : false;
  const absoluteAudioUrl = toAbsoluteAssetUrl(currentQ?.audioSrc ?? null);
  const absoluteImageUrl = toAbsoluteAssetUrl(
    currentQ?.graphicSrc ?? currentQ?.imageSrc ?? null,
  );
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

  const currentSectionLabel = useMemo(() => {
    if (!currentQ) return "TEST";
    if (currentQ.part <= 4) return "LISTENING";
    return "READING";
  }, [currentQ]);

  const buildSubmitPayload = () => {
    const allocatedSeconds = isMiniTest
      ? Math.max(15, Math.ceil(questions.length * 1.5)) * 60
      : 120 * 60;
    const timeSpentSeconds = Math.max(0, allocatedSeconds - timeLeft);
    const submittedAt = new Date().toISOString();

    const questionRows = questions.map((question, index) => {
      const selectedOptionId = answers[index + 1];
      const selectedAnswerIndex = question.options.findIndex(
        (option) => option.id === selectedOptionId,
      );
      const normalizedSelectedIndex =
        selectedAnswerIndex >= 0 ? selectedAnswerIndex : null;
      const correctAnswerIndex = getCorrectAnswerIndex(question);
      const normalizedCorrectIndex =
        correctAnswerIndex >= 0 ? correctAnswerIndex : null;
      const isCorrect =
        normalizedSelectedIndex !== null &&
        normalizedCorrectIndex !== null &&
        normalizedSelectedIndex === normalizedCorrectIndex;

      return {
        questionId: question.id,
        questionNumber: question.questionNumber ?? index + 1,
        test: question.test,
        part: question.part,
        section: question.section,
        partLabel: question.partLabel,
        skill: question.skill,
        subskill: question.subskill || null,
        type: question.type,
        groupId: question.groupId ?? null,
        question: question.question,
        options: question.options.map((option) => option.text),
        selectedAnswerIndex: normalizedSelectedIndex,
        selectedAnswerText:
          normalizedSelectedIndex !== null
            ? question.options[normalizedSelectedIndex]?.text ?? null
            : null,
        correctAnswer: question.correctAnswer || null,
        correctAnswerIndex: normalizedCorrectIndex,
        correctAnswerText:
          normalizedCorrectIndex !== null
            ? question.options[normalizedCorrectIndex]?.text ?? null
            : null,
        isCorrect,
        isFlagged: flagged.includes(index + 1),
        explanation: question.explanation || null,
        audio: question.audioSrc ? { path: question.audioSrc } : null,
        graphic: question.graphicSrc ? { path: question.graphicSrc } : null,
        image: question.imageSrc ? { path: question.imageSrc } : null,
      };
    });

    const totalQuestionsCount = questionRows.length;
    const answeredQuestions = questionRows.filter(
      (question) => question.selectedAnswerIndex !== null,
    );
    const correctCount = questionRows.filter((question) => question.isCorrect).length;
    const listeningQuestions = questionRows.filter((question) => question.part <= 4);
    const readingQuestions = questionRows.filter((question) => question.part >= 5);
    const listeningCorrect = listeningQuestions.filter((question) => question.isCorrect).length;
    const readingCorrect = readingQuestions.filter((question) => question.isCorrect).length;
    const listeningScore = scaleToeicSectionScore(
      listeningCorrect,
      listeningQuestions.length,
    );
    const readingScore = scaleToeicSectionScore(
      readingCorrect,
      readingQuestions.length,
    );

    return {
      attemptType: isMiniTest ? "mini-test" : "full-test",
      title: isMiniTest ? "Mini Test" : "Full Test",
      totalQuestions: totalQuestionsCount,
      answeredCount: answeredQuestions.length,
      correctCount,
      listeningScore,
      readingScore,
      totalScore: listeningScore + readingScore,
      accuracyPct:
        totalQuestionsCount > 0 ? (correctCount / totalQuestionsCount) * 100 : 0,
      timeSpentSeconds,
      status: "submitted",
      startedAtUtc: new Date(Date.now() - timeSpentSeconds * 1000).toISOString(),
      submittedAtUtc: submittedAt,
      answers: questionRows,
    };
  };

  useEffect(() => {
    if (!questions.length || isLoading) {
      return;
    }

    saveMockTestSubmitDraft(buildSubmitPayload());
  }, [answers, flagged, isLoading, isMiniTest, questions, timeLeft]);

  const submitAttempt = async () => {
    if (!questions.length || isSubmitting) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await api.saveMockTestAttempt(buildSubmitPayload());

      if (response.result) {
        saveAttemptResult(response.result);
        clearMockTestSubmitDraft();
      }

      const targetAttemptId = response.result?.attemptId || response.attemptId;
      const targetAttemptType = response.result?.attemptType || (isMiniTest ? "mini-test" : "full-test");

      setShowSubmitDialog(false);
      router.push(
        `${isMiniTest ? "/mini-test/result" : "/full-test/result"}?attemptType=${encodeURIComponent(targetAttemptType)}&attemptId=${targetAttemptId}`,
      );
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Khong the nop bai va tai ket qua.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (usesBackendQuestionBank && isLoading) {
    return (
      <ProFeatureGuard
        feature="mockTestUnlimited"
        title="Runner mock test chỉ dành cho Pro"
        description="Nâng cấp Pro để làm full mock test và Mini Test với dữ liệu thật."
      >
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle>Đang tải Mini Test</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Đang ghép câu hỏi, audio và graphic từ question bank hiện tại.
            </CardContent>
          </Card>
        </div>
      </ProFeatureGuard>
    );
  }

  if (usesBackendQuestionBank && loadError) {
    return (
      <ProFeatureGuard
        feature="mockTestUnlimited"
        title="Runner mock test chỉ dành cho Pro"
        description="Nâng cấp Pro để làm full mock test và Mini Test với dữ liệu thật."
      >
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle>Không tải được Mini Test</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">{loadError}</p>
              <Button asChild>
                <Link href="/mock-test">Quay lại Mock Test</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </ProFeatureGuard>
    );
  }

  if (!currentQ) {
    return (
      <ProFeatureGuard
        feature="mockTestUnlimited"
        title="Runner mock test chỉ dành cho Pro"
        description="Nâng cấp Pro để làm full mock test và Mini Test với dữ liệu thật."
      >
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle>Chưa có dữ liệu đề</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Runner chưa nhận được câu hỏi nào để hiển thị.
              </p>
              <Button asChild>
                <Link href="/mock-test">Quay lại Mock Test</Link>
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
      title="Runner mock test chỉ dành cho Pro"
      description="Nâng cấp Pro để làm full mock test 200 câu và giữ nguyên trải nghiệm thi thật."
    >
    <div className="flex h-[calc(100vh-4rem)]">
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b bg-card px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/mock-test">
              <Button variant="ghost" size="sm" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Thoát
              </Button>
            </Link>

            <div className="h-6 w-px bg-border" />

            <div className="flex items-center gap-2">
              <Badge variant="outline">{isMiniTest ? "Mini Test" : "Full Test"}</Badge>
              <Badge variant="secondary">Exam Mode</Badge>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Progress value={progress} className="h-2 w-32" />
              <span className="text-sm text-muted-foreground">
                {answeredCount}/{totalQuestions}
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

            <AlertDialog
              open={showSubmitDialog}
              onOpenChange={setShowSubmitDialog}
            >
              <AlertDialogTrigger asChild>
                <Button>Nộp bài</Button>
              </AlertDialogTrigger>

              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Xác nhận nộp bài?</AlertDialogTitle>
                  <AlertDialogDescription>
                    <div className="mt-4 space-y-3">
                      <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                        <span>Đã trả lời</span>
                        <span className="font-bold text-primary">
                          {answeredCount}/{totalQuestions}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                        <span>Chưa trả lời</span>
                        <span className="font-bold text-orange-600">
                          {Math.max(totalQuestions - answeredCount, 0)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between rounded-lg bg-muted p-3">
                        <span>Đánh dấu xem lại</span>
                        <span className="font-bold text-yellow-600">
                          {flagged.length}
                        </span>
                      </div>

                      {Math.max(totalQuestions - answeredCount, 0) > 0 && (
                        <div className="flex items-center gap-2 rounded-lg bg-orange-50 p-3 text-sm text-orange-700">
                          <AlertCircle className="h-4 w-4" />
                          <span>
                            Bạn còn {Math.max(totalQuestions - answeredCount, 0)} câu chưa trả lời!
                          </span>
                        </div>
                      )}
                    </div>
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                  <AlertDialogCancel>Quay lại làm bài</AlertDialogCancel>
                  <AlertDialogAction asChild>
                    <Link href="/mock-test/result">Xác nhận nộp bài</Link>
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6">
          <div className="mx-auto max-w-4xl space-y-6">
            <div className="flex items-center gap-3">
              <Badge
                variant={isListeningSection ? "default" : "secondary"}
                className="gap-1"
              >
                {isListeningSection ? (
                  <>
                    <Volume2 className="h-3 w-3" />
                    {currentSectionLabel}
                  </>
                ) : (
                  <>
                    <FileText className="h-3 w-3" />
                    {currentSectionLabel}
                  </>
                )}
              </Badge>

              <span className="text-sm text-muted-foreground">
                Part {currentQ.part}
              </span>

              <Badge variant="outline" className="ml-auto">
                Câu {currentQuestion}/{totalQuestions}
              </Badge>
            </div>

            {isListeningSection && (
              <AudioPlayerBar
                src={absoluteAudioUrl ?? null}
                className="border-[#ececec] bg-[#f4f4f4]"
              />
            )}

            {absoluteImageUrl ? (
              <Card className="overflow-hidden border border-border bg-card shadow-sm">
                <CardContent className="p-3">
                  <img
                    src={absoluteImageUrl}
                    alt={`Question ${currentQ.questionNumber ?? currentQuestion} graphic`}
                    className="mx-auto max-h-[320px] w-full rounded-xl object-contain"
                  />
                </CardContent>
              </Card>
            ) : null}

            {currentQ.passage?.text ? (
              <Card className="border border-border bg-muted/20 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    {currentQ.passage.title || `Part ${currentQ.part} Passage`}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="whitespace-pre-wrap text-sm leading-7 text-foreground">
                    {currentQ.passage.text}
                  </div>
                </CardContent>
              </Card>
            ) : null}

            <Card className="shadow-lg">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg leading-relaxed">
                    {currentQ.question}
                  </CardTitle>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleFlag(currentQuestion)}
                    className={
                      flagged.includes(currentQuestion)
                        ? "text-yellow-600"
                        : "text-muted-foreground"
                    }
                  >
                    <Flag className="h-5 w-5" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                {currentQ.options.map((option) => {
                  const isSelected = answers[currentQuestion] === option.id;

                  return (
                    <button
                      key={option.id}
                      onClick={() => handleAnswer(currentQuestion, option.id)}
                      className={`w-full rounded-xl border p-4 text-left transition-all ${
                        isSelected
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border hover:border-primary/50 hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-full border-2 font-semibold ${
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/30 text-muted-foreground"
                          }`}
                        >
                          {isSelected ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            option.id
                          )}
                        </div>
                        <span className="flex-1">{option.text}</span>
                      </div>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                onClick={() => setCurrentQuestion((prev) => Math.max(1, prev - 1))}
                disabled={currentQuestion === 1}
                className="gap-2"
              >
                <ChevronLeft className="h-4 w-4" />
                Câu trước
              </Button>

              <div className="text-sm text-muted-foreground">
                Kỹ năng: {currentQ.skill} • {currentQ.subskill}
              </div>

              <Button
                onClick={() =>
                  setCurrentQuestion((prev) => Math.min(totalQuestions, prev + 1))
                }
                disabled={currentQuestion === totalQuestions}
                className="gap-2"
              >
                Câu tiếp
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <aside className="hidden w-80 border-l bg-muted/10 xl:block">
        <div className="border-b p-4">
          <h3 className="font-semibold">Question Navigator</h3>
          <p className="text-sm text-muted-foreground">
            Chọn nhanh câu muốn xem lại
          </p>
        </div>

        <div className="space-y-6 overflow-auto p-4">
          {navigatorSections.map((section) => (
            <div key={section.label} className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">{section.label}</h4>
                <span className="text-xs text-muted-foreground">
                  {section.start}-{section.end}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {Array.from(
                  { length: section.end - section.start + 1 },
                  (_, idx) => {
                    const qNum = section.start + idx;
                    const status = getQuestionStatus(qNum);

                    return (
                      <button
                        key={qNum}
                        onClick={() => goToQuestion(qNum)}
                        className={`flex h-10 w-10 items-center justify-center rounded-lg text-sm font-medium transition-all ${
                          status === "current"
                            ? "bg-primary text-primary-foreground shadow-md"
                            : status === "flagged"
                              ? "bg-yellow-100 text-yellow-700 ring-1 ring-yellow-300"
                              : status === "answered"
                                ? "bg-green-100 text-green-700"
                                : "bg-background text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        {qNum}
                      </button>
                    );
                  },
                )}
              </div>
            </div>
          ))}
        </div>
      </aside>
    </div>
    </ProFeatureGuard>
  );
}
