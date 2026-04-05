"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Check,
  CircleDot,
  Headphones,
  Layers3,
  Play,
  Sparkles,
  Volume2,
} from "lucide-react";

import { api, type RoadmapWeekSetsResponse, ToeicRecommendation } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser as getSessionUser } from "@/lib/session";

type ViewMode = "skill" | "part";
type PracticeMode = "exam" | "smart";
type Difficulty = "easy" | "medium" | "hard" | "mixed";
type SkillFilter = "all" | "listening" | "reading";

type PartItem = {
  id: string;
  name: string;
  tag: "listening" | "reading";
  description: string;
  count: number;
};

type SkillPack = {
  id: string;
  name: string;
  tag: "listening" | "reading";
  description: string;
  parts: string[];
  estimatedCount: number;
  focus: string[];
};

type CurrentUser = {
  id: number;
  name?: string;
  email?: string;
};

const TOEIC_PARTS: PartItem[] = [
  {
    id: "part1",
    name: "Part 1",
    tag: "listening",
    description: "Photographs",
    count: 6,
  },
  {
    id: "part2",
    name: "Part 2",
    tag: "listening",
    description: "Question-Response",
    count: 25,
  },
  {
    id: "part3",
    name: "Part 3",
    tag: "listening",
    description: "Conversations",
    count: 39,
  },
  {
    id: "part4",
    name: "Part 4",
    tag: "listening",
    description: "Talks",
    count: 30,
  },
  {
    id: "part5",
    name: "Part 5",
    tag: "reading",
    description: "Incomplete Sentences",
    count: 30,
  },
  {
    id: "part6",
    name: "Part 6",
    tag: "reading",
    description: "Text Completion",
    count: 16,
  },
  {
    id: "part7",
    name: "Part 7",
    tag: "reading",
    description: "Reading Comprehension",
    count: 54,
  },
];

const SKILL_PACKS: SkillPack[] = [
  {
    id: "listening-basic",
    name: "Listening cơ bản",
    tag: "listening",
    description: "Làm quen nghe ngắn, phản xạ nhanh, bắt ý chính",
    parts: ["part1", "part2"],
    estimatedCount: 31,
    focus: ["Ảnh", "Question-Response", "Phản xạ nghe"],
  },
  {
    id: "listening-conversations",
    name: "Listening hội thoại",
    tag: "listening",
    description: "Nghe hội thoại nhiều người nói và nhận diện thông tin",
    parts: ["part3"],
    estimatedCount: 39,
    focus: ["Conversations", "Chi tiết", "Suy luận"],
  },
  {
    id: "listening-talks",
    name: "Listening bài nói",
    tag: "listening",
    description: "Nghe thông báo, bài nói ngắn, định vị thông tin quan trọng",
    parts: ["part4"],
    estimatedCount: 30,
    focus: ["Talks", "Main idea", "Chi tiết"],
  },
  {
    id: "reading-grammar",
    name: "Reading grammar",
    tag: "reading",
    description: "Ngữ pháp nền tảng, từ loại, cấu trúc câu và hoàn chỉnh câu",
    parts: ["part5"],
    estimatedCount: 30,
    focus: ["Grammar", "Sentence structure", "Word form"],
  },
  {
    id: "reading-vocabulary",
    name: "Reading vocabulary + text",
    tag: "reading",
    description: "Từ vựng theo ngữ cảnh và hoàn chỉnh đoạn văn",
    parts: ["part5", "part6"],
    estimatedCount: 46,
    focus: ["Vocabulary", "Context", "Text completion"],
  },
  {
    id: "reading-comprehension",
    name: "Reading comprehension",
    tag: "reading",
    description: "Đọc hiểu email, thông báo, biểu mẫu, câu hỏi suy luận",
    parts: ["part7"],
    estimatedCount: 54,
    focus: ["Reading", "Inference", "Detail"],
  },
];

function getCurrentUser(): CurrentUser | null {
  const sessionUser = typeof window !== "undefined" ? getSessionUser() : null;

  if (sessionUser?.id) {
    return {
      id: sessionUser.id,
      name: sessionUser.name,
      email: sessionUser.email,
    };
  }

  return null;
}

function trackLabel(track?: string) {
  switch (track) {
    case "listening_recovery":
      return "Listening recovery";
    case "reading_recovery":
      return "Reading recovery";
    case "balanced":
      return "Balanced";
    case "unknown_user":
      return "Unknown user";
    default:
      return "Unknown";
  }
}

function getPartIdFromNumber(part: number) {
  return `part${part}`;
}

function getPartNumberFromId(partId: string) {
  const value = parseInt(partId.replace("part", ""), 10);
  return Number.isFinite(value) ? value : 1;
}

function formatRoadmapLabel(value?: string | null) {
  if (!value) return "N/A";
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function PracticePage() {
  const searchParams = useSearchParams();
  const roadmapWeekId = searchParams.get("roadmapWeekId");
  const [viewMode, setViewMode] = useState<ViewMode>("part");
  const [skillFilter, setSkillFilter] = useState<SkillFilter>("all");
  const [selectedParts, setSelectedParts] = useState<string[]>(["part1"]);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("exam");

  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [recommendation, setRecommendation] =
    useState<ToeicRecommendation | null>(null);
  const [loadingRecommendation, setLoadingRecommendation] = useState(true);
  const [recommendationError, setRecommendationError] = useState("");
  const [roadmapWeek, setRoadmapWeek] = useState<RoadmapWeekSetsResponse | null>(null);
  const [loadingRoadmapWeek, setLoadingRoadmapWeek] = useState(false);
  const [roadmapWeekError, setRoadmapWeekError] = useState("");

  useEffect(() => {
    const user = getCurrentUser();
    setCurrentUser(user);

    const run = async () => {
      if (!user?.id) {
        setRecommendationError("Không tìm thấy user để lấy recommendation.");
        setLoadingRecommendation(false);
        return;
      }

      try {
        const data = await api.getToeicRecommendations(user.id);
        setRecommendation(data);

        if (data?.recommendedPacks?.length) {
          const mapped = data.recommendedPacks
            .map((pack) => getPartIdFromNumber(pack.part))
            .filter((id, index, arr) => arr.indexOf(id) === index);

          if (mapped.length > 0) {
            setSelectedParts(mapped);
          }
        }
      } catch (err: any) {
        setRecommendationError(
          err?.message || "Chua the tai goi y hoc tap luc nay.",
        );
      } finally {
        setLoadingRecommendation(false);
      }
    };

    run();
  }, []);

  useEffect(() => {
    if (!roadmapWeekId) {
      setRoadmapWeek(null);
      setRoadmapWeekError("");
      setLoadingRoadmapWeek(false);
      return;
    }

    let active = true;

    const loadRoadmapWeek = async () => {
      try {
        setLoadingRoadmapWeek(true);
        setRoadmapWeekError("");

        const data = await api.getRoadmapWeekSets(roadmapWeekId);
        if (!active) return;

        setRoadmapWeek(data);
        await api.startRoadmapWeek(roadmapWeekId).catch(() => null);
      } catch (error: any) {
        if (!active) return;
        setRoadmapWeek(null);
        setRoadmapWeekError(
          error?.message || "Khong tai duoc roadmap week."
        );
      } finally {
        if (active) {
          setLoadingRoadmapWeek(false);
        }
      }
    };

    void loadRoadmapWeek();

    return () => {
      active = false;
    };
  }, [roadmapWeekId]);

  const filteredParts = useMemo(() => {
    if (skillFilter === "all") return TOEIC_PARTS;
    return TOEIC_PARTS.filter((part) => part.tag === skillFilter);
  }, [skillFilter]);

  const filteredSkillPacks = useMemo(() => {
    if (skillFilter === "all") return SKILL_PACKS;
    return SKILL_PACKS.filter((skill) => skill.tag === skillFilter);
  }, [skillFilter]);

  const totalSelectedQuestions = useMemo(() => {
    return TOEIC_PARTS.filter((part) => selectedParts.includes(part.id)).reduce(
      (sum, part) => sum + part.count,
      0,
    );
  }, [selectedParts]);

  const selectedPartNumbers = useMemo(() => {
    return selectedParts
      .map(getPartNumberFromId)
      .filter((value, index, array) => array.indexOf(value) === index)
      .sort((a, b) => a - b);
  }, [selectedParts]);

  const selectedSkillPacks = useMemo(() => {
    return SKILL_PACKS.filter((skill) =>
      skill.parts.every((partId) => selectedParts.includes(partId)),
    );
  }, [selectedParts]);

  const runnerHref = useMemo(() => {
    const query = new URLSearchParams();
    query.set("parts", selectedPartNumbers.join(","));
    query.set("count", "30");
    query.set("mode", practiceMode);
    query.set("difficulty", difficulty);
    return `/practice/runner?${query.toString()}`;
  }, [selectedPartNumbers, practiceMode, difficulty]);

  const selectedPartsCount = selectedParts.length;

  const togglePart = (partId: string) => {
    setSelectedParts((prev) =>
      prev.includes(partId)
        ? prev.filter((id) => id !== partId)
        : [...prev, partId],
    );
  };

  const isSkillSelected = (skill: SkillPack) => {
    return skill.parts.every((partId) => selectedParts.includes(partId));
  };

  const toggleSkill = (skill: SkillPack) => {
    const selected = isSkillSelected(skill);

    setSelectedParts((prev) => {
      if (selected) {
        return prev.filter((partId) => !skill.parts.includes(partId));
      }

      const merged = new Set([...prev, ...skill.parts]);
      return Array.from(merged);
    });
  };

  const clearSelection = () => {
    setSelectedParts([]);
  };

  const selectAllVisible = () => {
    setSelectedParts((prev) => {
      const ids =
        viewMode === "part"
          ? filteredParts.map((item) => item.id)
          : filteredSkillPacks.flatMap((item) => item.parts);

      const merged = new Set([...prev, ...ids]);
      return Array.from(merged);
    });
  };

  const applyRecommendationParts = () => {
    if (!recommendation?.recommendedPacks?.length) return;

    const mapped = recommendation.recommendedPacks
      .map((pack) => getPartIdFromNumber(pack.part))
      .filter((id, index, arr) => arr.indexOf(id) === index);

    setSelectedParts(mapped);
  };

  const skillButtonClass = (value: SkillFilter) =>
    skillFilter === value
      ? "border-[#7FB3FF] bg-[#A6C8FF] text-[#0F172A]"
      : "border-border bg-background text-foreground hover:border-[#7FB3FF]/60 hover:bg-[#F4F8FF]";

  const segmentedButtonClass = (active: boolean) =>
    active
      ? "bg-white text-[#0F172A] shadow-sm"
      : "text-slate-600 hover:text-slate-900";

  const difficultyButtonClass = (value: Difficulty) =>
    difficulty === value
      ? "bg-[#A6C8FF] text-[#0F172A]"
      : "text-foreground hover:bg-[#F4F8FF]";

  const modeButtonClass = (value: PracticeMode) =>
    practiceMode === value
      ? "bg-[#78AFFF] text-white"
      : "text-foreground hover:bg-[#F4F8FF]";

  if (roadmapWeekId) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Weekly suggested sets
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Practice page stays in selection mode first. User only enters runner after choosing one suggested set.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>

        {loadingRoadmapWeek ? (
          <Card className="rounded-[24px] border-border shadow-sm">
            <CardContent className="p-6 text-sm text-muted-foreground">
              Loading roadmap week...
            </CardContent>
          </Card>
        ) : roadmapWeekError ? (
          <Card className="rounded-[24px] border-border shadow-sm">
            <CardContent className="p-6 text-sm text-destructive">
              {roadmapWeekError}
            </CardContent>
          </Card>
        ) : roadmapWeek ? (
          <>
            <Card className="rounded-[24px] border-border shadow-sm">
              <CardHeader>
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <CardTitle>
                      Week {roadmapWeek.weekNumber}: {roadmapWeek.title}
                    </CardTitle>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {roadmapWeek.description}
                    </p>
                  </div>
                  <Badge variant="outline">{roadmapWeek.status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border p-4">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Focus skill
                  </p>
                  <p className="mt-2 font-semibold">
                    {formatRoadmapLabel(roadmapWeek.focusSkill)}
                  </p>
                </div>
                <div className="rounded-2xl border p-4">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Focus part
                  </p>
                  <p className="mt-2 font-semibold">
                    {roadmapWeek.focusPart ? `Part ${roadmapWeek.focusPart}` : "Mixed"}
                  </p>
                </div>
                <div className="rounded-2xl border p-4">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Weak subskills
                  </p>
                  <p className="mt-2 font-semibold">
                    {roadmapWeek.subskills?.length
                      ? roadmapWeek.subskills.map(formatRoadmapLabel).join(", ")
                      : "Adaptive mixed review"}
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {roadmapWeek.suggestedSets.map((setItem) => (
                <Card key={setItem.id} className="rounded-[24px] border-border shadow-sm">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <CardTitle className="text-lg">{setItem.title}</CardTitle>
                        <p className="mt-2 text-sm text-muted-foreground">
                          {setItem.description}
                        </p>
                      </div>
                      <Badge variant="secondary">{setItem.difficulty}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-3 text-sm text-muted-foreground">
                      <div>
                        Focus:{" "}
                        <span className="font-medium text-foreground">
                          {formatRoadmapLabel(setItem.focusSkill)}
                        </span>
                      </div>
                      <div>
                        Part:{" "}
                        <span className="font-medium text-foreground">
                          {setItem.focusPart ? `Part ${setItem.focusPart}` : "Mixed"}
                        </span>
                      </div>
                      <div>
                        Questions:{" "}
                        <span className="font-medium text-foreground">
                          {setItem.questionCount}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(setItem.tags || []).map((tag) => (
                        <Badge key={`${setItem.id}-${tag}`} variant="outline">
                          {formatRoadmapLabel(tag)}
                        </Badge>
                      ))}
                    </div>

                    <Button asChild className="w-full rounded-xl bg-[#5B9BFF] text-white hover:bg-[#4A8EF7]">
                      <Link href={`/practice/runner?roadmapWeekId=${roadmapWeek.weekId}&setId=${setItem.id}`}>
                        <Play className="mr-2 h-4 w-4" />
                        Start this set
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="rounded-[24px] border-border shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-primary">
              <CircleDot className="h-5 w-5" />
            </div>

            <div>
              <CardTitle className="text-3xl font-bold tracking-tight text-foreground">
                Tạo bài luyện tập
              </CardTitle>
              <p className="mt-2 text-base text-muted-foreground">
                Tùy chỉnh bài luyện theo nhu cầu của bạn
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <Card className="rounded-[22px] border-[#D9E7FF] bg-[#F7FAFF] shadow-none">
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <CardTitle className="text-xl text-[#0F172A]">
                    Goi y hoc tap
                  </CardTitle>
                  <p className="mt-1 text-sm text-slate-600">
                    Dua tren tien do hien tai de goi y noi dung nen uu tien luyen truoc.
                  </p>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {loadingRecommendation ? (
                <div className="rounded-2xl border border-[#E4ECFA] bg-white px-4 py-4 text-sm text-slate-600">
                  Đang tải recommendation...
                </div>
              ) : recommendationError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-700">
                  {recommendationError}
                </div>
              ) : recommendation ? (
                <>
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="rounded-2xl border border-[#E4ECFA] bg-white p-4">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Track
                      </div>
                      <div className="mt-2 text-lg font-bold text-slate-900">
                        {trackLabel(recommendation.track)}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#E4ECFA] bg-white p-4">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Current score
                      </div>
                      <div className="mt-2 text-lg font-bold text-slate-900">
                        {recommendation.currentScore ?? "-"}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#E4ECFA] bg-white p-4">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Target score
                      </div>
                      <div className="mt-2 text-lg font-bold text-slate-900">
                        {recommendation.targetScore ?? "-"}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E4ECFA] bg-white p-4">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Reason
                    </div>
                    <div className="mt-2 text-sm text-slate-700">
                      {recommendation.reason}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E4ECFA] bg-white p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Weak skills
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {recommendation.weakSkills?.length ? (
                            recommendation.weakSkills.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-sm text-slate-500">
                              Chua co ky nang can uu tien trong luc nay.
                            </span>
                          )}
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        onClick={applyRecommendationParts}
                        className="rounded-xl"
                      >
                        Áp dụng gợi ý
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {recommendation.recommendedPacks.map((pack) => (
                      <div
                        key={pack.id}
                        className="rounded-2xl border border-[#E4ECFA] bg-white p-4"
                      >
                        <div className="mb-3 flex items-start justify-between gap-3">
                          <div>
                            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Part {pack.part} • {pack.skill}
                            </div>
                            <h3 className="mt-1 text-base font-bold text-slate-900">
                              {pack.title}
                            </h3>
                          </div>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              pack.audioReady
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                                : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                            }`}
                          >
                            {pack.audioReady ? "Audio ready" : "Phase 2"}
                          </span>
                        </div>

                        <div className="space-y-3 text-sm text-slate-700">
                          <p>{pack.why}</p>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-xl bg-slate-50 p-3">
                              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Difficulty
                              </div>
                              <div className="mt-1 font-semibold text-slate-900">
                                {pack.difficulty}
                              </div>
                            </div>

                            <div className="rounded-xl bg-slate-50 p-3">
                              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Questions
                              </div>
                              <div className="mt-1 font-semibold text-slate-900">
                                {pack.suggestedQuestionCount}
                              </div>
                            </div>
                          </div>

                          <div>
                            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Suggested tests
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {pack.suggestedTests?.length ? (
                                pack.suggestedTests.map((t) => (
                                  <span
                                    key={`${pack.id}-${t}`}
                                    className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200"
                                  >
                                    Test {t}
                                  </span>
                                ))
                              ) : (
                                <span className="text-sm text-slate-500">
                                  Chua co goi y bo de cu the.
                                </span>
                              )}
                            </div>
                          </div>

                          <Button
                            type="button"
                            onClick={() =>
                              togglePart(getPartIdFromNumber(pack.part))
                            }
                            className="w-full rounded-xl bg-[#5B9BFF] text-white hover:bg-[#4A8EF7]"
                          >
                            {selectedParts.includes(
                              getPartIdFromNumber(pack.part),
                            )
                              ? "Đã chọn"
                              : "Chọn part này"}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-[#E4ECFA] bg-white px-4 py-4 text-sm text-slate-600">
                  Chua co goi y phu hop de hien thi.
                </div>
              )}
            </CardContent>
          </Card>

          <div className="rounded-full bg-[#EEF4FF] p-1">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setViewMode("skill")}
                className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${segmentedButtonClass(
                  viewMode === "skill",
                )}`}
              >
                Theo kỹ năng
              </button>

              <button
                type="button"
                onClick={() => setViewMode("part")}
                className={`rounded-full px-4 py-2.5 text-sm font-semibold transition ${segmentedButtonClass(
                  viewMode === "part",
                )}`}
              >
                Theo Part TOEIC
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSkillFilter("all");
                selectAllVisible();
              }}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${skillButtonClass("all")}`}
            >
              Full Test
            </button>

            <button
              type="button"
              onClick={() => setSkillFilter("listening")}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${skillButtonClass("listening")}`}
            >
              Listening
            </button>

            <button
              type="button"
              onClick={() => setSkillFilter("reading")}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${skillButtonClass("reading")}`}
            >
              Reading
            </button>

            <button
              type="button"
              onClick={clearSelection}
              className="px-2 text-sm font-semibold text-slate-700 transition hover:text-slate-900"
            >
              Bỏ chọn tất cả
            </button>
          </div>

          {viewMode === "part" ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredParts.map((part) => {
                const isSelected = selectedParts.includes(part.id);

                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => togglePart(part.id)}
                    className={`flex w-full items-center rounded-[22px] border px-4 py-4 text-left transition-all ${
                      isSelected
                        ? "border-[#7FB3FF] bg-[#A6C8FF] text-[#0F172A] shadow-[0_4px_14px_rgba(166,200,255,0.35)]"
                        : "border-border bg-background hover:border-[#7FB3FF]/60 hover:bg-[#F4F8FF]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                          isSelected
                            ? "border-[#5B9BFF] bg-[#5B9BFF] text-white"
                            : "border-border bg-white"
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[18px] font-semibold leading-none">
                            {part.name}
                          </span>

                          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {part.tag === "listening" ? (
                              <Headphones className="h-3 w-3" />
                            ) : (
                              <BookOpen className="h-3 w-3" />
                            )}
                            {part.tag}
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-slate-700">
                          {part.description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredSkillPacks.map((skill) => {
                const selected = isSkillSelected(skill);

                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={`w-full rounded-[22px] border px-4 py-4 text-left transition-all ${
                      selected
                        ? "border-[#7FB3FF] bg-[#A6C8FF] text-[#0F172A] shadow-[0_4px_14px_rgba(166,200,255,0.35)]"
                        : "border-border bg-background hover:border-[#7FB3FF]/60 hover:bg-[#F4F8FF]"
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-4">
                      <div
                        className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          selected
                            ? "border-[#5B9BFF] bg-[#5B9BFF] text-white"
                            : "border-border bg-white"
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[18px] font-semibold leading-none">
                            {skill.name}
                          </span>

                          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {skill.tag === "listening" ? (
                              <Headphones className="h-3 w-3" />
                            ) : (
                              <BookOpen className="h-3 w-3" />
                            )}
                            {skill.tag}
                          </span>

                          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-xs font-medium text-slate-700">
                            <Layers3 className="h-3 w-3" />
                            {skill.parts
                              .map((partId) => getPartNumberFromId(partId))
                              .join(", ")}
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-slate-700">
                          {skill.description}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {skill.focus.map((item) => (
                            <span
                              key={`${skill.id}-${item}`}
                              className="rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-slate-700"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid gap-8 border-t border-border pt-6 lg:grid-cols-2">
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-foreground">
                Độ khó
              </h3>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setDifficulty("easy")}
                  className={`rounded-xl px-4 py-2 text-sm font-medium transition ${difficultyButtonClass("easy")}`}
                >
                  Dễ
                </button>

                <button
                  type="button"
                  onClick={() => setDifficulty("medium")}
                  className={`rounded-xl px-4 py-2 text-sm font-medium transition ${difficultyButtonClass("medium")}`}
                >
                  Trung bình
                </button>

                <button
                  type="button"
                  onClick={() => setDifficulty("hard")}
                  className={`rounded-xl px-4 py-2 text-sm font-medium transition ${difficultyButtonClass("hard")}`}
                >
                  Khó
                </button>

                <button
                  type="button"
                  onClick={() => setDifficulty("mixed")}
                  className={`rounded-xl px-4 py-2 text-sm font-medium transition ${difficultyButtonClass("mixed")}`}
                >
                  Hỗn hợp
                </button>
              </div>

              <p className="text-xs text-muted-foreground">
                Diem hien tai: {recommendation?.currentScore ?? 420}. He thong se
                uu tien muc do ban chon de tao bai luyen tap phu hop.
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-semibold text-foreground">
                Chế độ luyện tập
              </h3>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPracticeMode("exam")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${modeButtonClass("exam")}`}
                >
                  <Volume2 className="h-4 w-4" />
                  Exam
                </button>

                <button
                  type="button"
                  onClick={() => setPracticeMode("smart")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${modeButtonClass("smart")}`}
                >
                  <Sparkles className="h-4 w-4" />
                  Smart
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-border pt-6 md:flex-row md:items-center md:justify-between">
            <div className="text-sm text-muted-foreground">
              {viewMode === "skill" ? (
                <>
                  Đã chọn{" "}
                  <span className="font-semibold text-foreground">
                    {selectedSkillPacks.length}
                  </span>{" "}
                  nhóm kỹ năng •{" "}
                  <span className="font-semibold text-foreground">
                    {selectedPartsCount}
                  </span>{" "}
                  part nguồn •{" "}
                  <span className="font-semibold text-foreground">
                    {totalSelectedQuestions}
                  </span>{" "}
                  câu nguồn •{" "}
                  <span className="font-semibold text-foreground">30</span> câu
                  trong bài ôn tập
                </>
              ) : (
                <>
                  Đã chọn{" "}
                  <span className="font-semibold text-foreground">
                    {selectedPartsCount}
                  </span>{" "}
                  Part •{" "}
                  <span className="font-semibold text-foreground">
                    {totalSelectedQuestions}
                  </span>{" "}
                  câu nguồn •{" "}
                  <span className="font-semibold text-foreground">30</span> câu
                  trong bài ôn tập
                </>
              )}
            </div>

            <Button
              asChild
              disabled={selectedParts.length === 0}
              className="h-12 rounded-xl bg-[#5B9BFF] px-6 text-white hover:bg-[#4A8EF7]"
            >
              <Link href={runnerHref}>
                <Play className="mr-2 h-4 w-4" />
                Bắt đầu luyện tập
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="rounded-[24px] border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Tom tat lua chon</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center justify-between">
              <span>Chế độ xem</span>
              <Badge variant="secondary">
                {viewMode === "skill" ? "Theo kỹ năng" : "Theo Part TOEIC"}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span>Lọc kỹ năng</span>
              <Badge variant="secondary">
                {skillFilter === "all"
                  ? "Tất cả"
                  : skillFilter === "listening"
                    ? "Listening"
                    : "Reading"}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span>Độ khó</span>
              <Badge variant="secondary">
                {difficulty === "easy"
                  ? "Dễ"
                  : difficulty === "medium"
                    ? "Trung bình"
                    : difficulty === "hard"
                      ? "Khó"
                      : "Hỗn hợp"}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span>Chế độ</span>
              <Badge variant="secondary">
                {practiceMode === "exam" ? "Exam" : "Smart"}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span>Track gợi ý</span>
              <Badge variant="secondary">
                {trackLabel(recommendation?.track)}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span>Runner parts</span>
              <Badge variant="secondary">
                {selectedPartNumbers.length > 0
                  ? selectedPartNumbers.join(", ")
                  : "-"}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[24px] border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">
              {viewMode === "skill" ? "Nhóm kỹ năng đã chọn" : "Part đã chọn"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {viewMode === "skill" ? (
              selectedSkillPacks.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Chưa chọn nhóm kỹ năng nào.
                </p>
              ) : (
                selectedSkillPacks.map((skill) => (
                  <div
                    key={skill.id}
                    className="rounded-xl border border-[#E7EEF9] bg-[#F8FBFF] px-4 py-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-foreground">
                          {skill.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {skill.description}
                        </p>
                      </div>

                      <Badge variant="secondary">
                        {skill.parts
                          .map((partId) => `P${getPartNumberFromId(partId)}`)
                          .join(", ")}
                      </Badge>
                    </div>
                  </div>
                ))
              )
            ) : selectedParts.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Chưa chọn part nào.
              </p>
            ) : (
              TOEIC_PARTS.filter((part) => selectedParts.includes(part.id)).map(
                (part) => (
                  <div
                    key={part.id}
                    className="flex items-center justify-between rounded-xl border border-[#E7EEF9] bg-[#F8FBFF] px-4 py-3"
                  >
                    <div>
                      <p className="font-medium text-foreground">{part.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {part.description}
                      </p>
                    </div>

                    <Badge variant="secondary">{part.count} câu</Badge>
                  </div>
                ),
              )
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
