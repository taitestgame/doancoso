"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { ProFeatureGuard } from "@/components/pro-feature-guard"
import { api, type WeeklyCheckCurrentResponse } from "@/lib/api"
import { saveWeeklyCheckSession } from "@/lib/weekly-check-session"
import { 
  Clock, 
  FileText, 
  Headphones, 
  BookOpen, 
  Play, 
  History, 
  Zap,
  Star,
  ChevronRight,
  Calendar,
  Target,
  TrendingUp,
  Brain,
  Sparkles
} from "lucide-react"

const partOptions = [
  { id: 1, name: "Part 1", desc: "Mô tả hình ảnh", type: "listening" },
  { id: 2, name: "Part 2", desc: "Hỏi - Đáp", type: "listening" },
  { id: 3, name: "Part 3", desc: "Hội thoại ngắn", type: "listening" },
  { id: 4, name: "Part 4", desc: "Bài nói ngắn", type: "listening" },
  { id: 5, name: "Part 5", desc: "Điền câu", type: "reading" },
  { id: 6, name: "Part 6", desc: "Hoàn thành đoạn văn", type: "reading" },
  { id: 7, name: "Part 7", desc: "Đọc hiểu", type: "reading" },
]

const skillOptions = [
  { id: "listening", name: "Listening", icon: Headphones },
  { id: "reading", name: "Reading", icon: BookOpen },
  { id: "grammar", name: "Grammar", icon: FileText },
  { id: "vocabulary", name: "Vocabulary", icon: Brain },
]

const difficultyOptions = [
  { id: "easy", name: "Dễ", color: "bg-green-100 text-green-700 border-green-200" },
  { id: "medium", name: "Trung bình", color: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  { id: "hard", name: "Khó", color: "bg-red-100 text-red-700 border-red-200" },
  { id: "mixed", name: "Hỗn hợp", color: "bg-blue-100 text-blue-700 border-blue-200" },
]

const recentTests = [
  { id: 1, name: "Full Test #3", score: 685, date: "2 ngày trước", type: "full" },
  { id: 2, name: "Mini Test - Listening", score: 340, date: "4 ngày trước", type: "mini" },
  { id: 3, name: "Weekly Check #5", score: 720, date: "1 tuần trước", type: "weekly" },
]

export default function MockTestPage() {
  const router = useRouter()
  const [selectedParts, setSelectedParts] = useState<number[]>([])
  const [selectedSkill, setSelectedSkill] = useState<string>("listening")
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("mixed")
  const [questionCount, setQuestionCount] = useState<number>(20)
  const [testMode, setTestMode] = useState<"exam" | "smart">("exam")
  const [weeklyPreview, setWeeklyPreview] = useState<WeeklyCheckCurrentResponse | null>(null)
  const [weeklyLoading, setWeeklyLoading] = useState(true)
  const [weeklyStarting, setWeeklyStarting] = useState(false)
  const [weeklyError, setWeeklyError] = useState<string | null>(null)

  const togglePart = (partId: number) => {
    setSelectedParts(prev => 
      prev.includes(partId) 
        ? prev.filter(p => p !== partId)
        : [...prev, partId]
    )
  }

  const selectPreset = (preset: "listening" | "reading" | "full") => {
    if (preset === "listening") {
      setSelectedParts([1, 2, 3, 4])
    } else if (preset === "reading") {
      setSelectedParts([5, 6, 7])
    } else {
      setSelectedParts([1, 2, 3, 4, 5, 6, 7])
    }
  }

  const estimatedTime = Math.round(questionCount * 1.5)

  const buildMiniHref = (parts: number[], count: number) => {
    const query = new URLSearchParams()
    query.set("type", "mini")
    query.set("test", "1")

    if (parts.length > 0) {
      query.set("parts", parts.join(","))
    }

    query.set("count", String(count))
    return `/mock-test/runner?${query.toString()}`
  }

  const skillParts = useMemo(() => {
    if (selectedSkill === "listening") return [1, 2, 3, 4]
    if (selectedSkill === "reading") return [6, 7]
    if (selectedSkill === "grammar") return [5, 6]
    if (selectedSkill === "vocabulary") return [5, 7]
    return [1, 2, 3, 4]
  }, [selectedSkill])

  const miniSkillHref = useMemo(
    () => buildMiniHref(skillParts, questionCount),
    [skillParts, questionCount],
  )

  const miniPartHref = useMemo(
    () => buildMiniHref(selectedParts, questionCount),
    [selectedParts, questionCount],
  )

  useEffect(() => {
    let cancelled = false

    const loadWeeklyPreview = async () => {
      try {
        const response = await api.getWeeklyCheckCurrent()
        if (cancelled) return
        setWeeklyPreview(response)
      } catch (error) {
        if (cancelled) return
        setWeeklyError(error instanceof Error ? error.message : "Khong tai duoc Weekly Check.")
      } finally {
        if (!cancelled) {
          setWeeklyLoading(false)
        }
      }
    }

    void loadWeeklyPreview()

    return () => {
      cancelled = true
    }
  }, [])

  const handleStartWeeklyCheck = async () => {
    if (weeklyStarting) return

    setWeeklyStarting(true)
    setWeeklyError(null)

    try {
      const payload = weeklyPreview ?? (await api.getWeeklyCheckCurrent())
      saveWeeklyCheckSession(payload)
      router.push("/weekly-check/runner")
    } catch (error) {
      setWeeklyError(
        error instanceof Error ? error.message : "Khong the bat dau Weekly Check.",
      )
    } finally {
      setWeeklyStarting(false)
    }
  }

  return (
    <ProFeatureGuard
      feature="mockTestUnlimited"
      title="Mock Test đầy đủ đang khóa cho Free"
      description="Free vẫn có diagnostic cơ bản và practice giới hạn. Mock test mô phỏng đề thi thật là quyền lợi của Pro."
    >
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Mock Test TOEIC</h1>
          <p className="text-muted-foreground mt-1">Luyện thi với đề thi mô phỏng thực tế</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2">
            <History className="h-4 w-4" />
            Lịch sử bài test
          </Button>
          <Button variant="secondary" className="gap-2">
            <Play className="h-4 w-4" />
            Tiếp tục bài đang làm
          </Button>
        </div>
      </div>

      {/* Hero Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Full Test Card */}
        <Card className="relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <Badge className="bg-primary/10 text-primary border-0">Đề thi đầy đủ</Badge>
              <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
            </div>
            <CardTitle className="text-xl mt-3">Full TOEIC Test</CardTitle>
            <CardDescription>Làm bài thi hoàn chỉnh như thi thật</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <span>200 câu</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span>120 phút</span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Headphones className="h-4 w-4 text-blue-600" />
              <span>Listening</span>
              <span className="text-muted-foreground">+</span>
              <BookOpen className="h-4 w-4 text-green-600" />
              <span>Reading</span>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <Button 
                variant={testMode === "exam" ? "default" : "outline"} 
                size="sm"
                onClick={() => setTestMode("exam")}
                className="flex-1"
              >
                Exam Mode
              </Button>
              <Button 
                variant={testMode === "smart" ? "default" : "outline"} 
                size="sm"
                onClick={() => setTestMode("smart")}
                className="flex-1 gap-1"
              >
                <Sparkles className="h-3 w-3" />
                Smart Mode
              </Button>
            </div>
            <Link href="/mock-test/runner?type=full&test=1">
              <Button className="w-full gap-2">
                <Play className="h-4 w-4" />
                Bắt đầu Full Test
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Mini Test Card */}
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <Badge variant="secondary">Luyện tập nhanh</Badge>
              <Zap className="h-5 w-5 text-blue-500" />
            </div>
            <CardTitle className="text-xl mt-3">Mini Test</CardTitle>
            <CardDescription>Tùy chỉnh số câu và dạng bài</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <span>10-50 câu</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span>Linh hoạt</span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Luyện theo kỹ năng hoặc theo part TOEIC
            </p>
            <div className="space-y-2">
              <Button className="w-full gap-2" asChild>
                <Link href="/mock-test/runner?type=mini&test=1">
                  <Play className="h-4 w-4" />
                  Làm Mini Test thật
                </Link>
              </Button>
              <Button variant="outline" className="w-full gap-2" asChild>
                <a href="#mini-test-builder">
                  <Target className="h-4 w-4" />
                  Tạo Mini Test
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Weekly Check Card */}
        <Card className="relative overflow-hidden border-2 border-yellow-200 bg-gradient-to-br from-yellow-50 to-transparent">
          <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">Đề xuất</Badge>
              <Calendar className="h-5 w-5 text-yellow-600" />
            </div>
            <CardTitle className="text-xl mt-3">Weekly Check</CardTitle>
            <CardDescription>Bài kiểm tra hàng tuần được gợi ý</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <span>{weeklyPreview?.totalQuestions ?? 50} câu</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span>{weeklyPreview?.estimatedMinutes ?? 45} phút</span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Được tạo dựa trên điểm yếu của bạn
            </p>
            {weeklyPreview?.focusSkillLabel ? (
              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                <Badge variant="secondary">{weeklyPreview.focusSkillLabel}</Badge>
                {weeklyPreview.focusPart ? (
                  <Badge variant="secondary">Part {weeklyPreview.focusPart}</Badge>
                ) : null}
                <Badge variant="outline">{weeklyPreview.sourceAnalytics}</Badge>
              </div>
            ) : null}
            {weeklyError ? (
              <p className="text-xs text-red-600">{weeklyError}</p>
            ) : null}
            <Button
              className="w-full gap-2 bg-yellow-600 hover:bg-yellow-700 text-white"
              onClick={() => void handleStartWeeklyCheck()}
              disabled={weeklyLoading || weeklyStarting}
            >
              <Play className="h-4 w-4" />
              {weeklyStarting ? "Dang tao de..." : "Làm bài tuần này"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Mini Test Builder */}
      <Card id="mini-test-builder">
        <CardHeader>
          <CardTitle>Tạo Mini Test</CardTitle>
          <CardDescription>Tùy chỉnh bài test theo nhu cầu của bạn</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="skill" className="space-y-6">
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="skill">Theo kỹ năng</TabsTrigger>
              <TabsTrigger value="part">Theo part TOEIC</TabsTrigger>
            </TabsList>

            {/* By Skill Tab */}
            <TabsContent value="skill" className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                {/* Skill Selection */}
                <div className="space-y-3">
                  <label className="text-sm font-medium">Kỹ năng</label>
                  <div className="grid grid-cols-2 gap-3">
                    {skillOptions.map(skill => (
                      <button
                        key={skill.id}
                        onClick={() => setSelectedSkill(skill.id)}
                        className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${
                          selectedSkill === skill.id
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        <skill.icon className={`h-5 w-5 ${selectedSkill === skill.id ? "text-primary" : "text-muted-foreground"}`} />
                        <span className={selectedSkill === skill.id ? "font-medium" : ""}>{skill.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Difficulty Selection */}
                <div className="space-y-3">
                  <label className="text-sm font-medium">Độ khó</label>
                  <div className="grid grid-cols-2 gap-3">
                    {difficultyOptions.map(diff => (
                      <button
                        key={diff.id}
                        onClick={() => setSelectedDifficulty(diff.id)}
                        className={`p-3 rounded-xl border-2 transition-all ${
                          selectedDifficulty === diff.id
                            ? `${diff.color} border-current`
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        {diff.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Question Count */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Số câu hỏi</label>
                  <span className="text-sm text-muted-foreground">{questionCount} câu - ~{estimatedTime} phút</span>
                </div>
                <div className="flex items-center gap-4">
                  {[10, 20, 30, 40, 50].map(count => (
                    <button
                      key={count}
                      onClick={() => setQuestionCount(count)}
                      className={`flex-1 py-2 rounded-lg border-2 transition-all ${
                        questionCount === count
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mode Selection */}
              <div className="space-y-3">
                <label className="text-sm font-medium">Chế độ làm bài</label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setTestMode("exam")}
                    className={`flex-1 p-4 rounded-xl border-2 transition-all ${
                      testMode === "exam"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <FileText className={`h-5 w-5 ${testMode === "exam" ? "text-primary" : "text-muted-foreground"}`} />
                      <div className="text-left">
                        <p className={`font-medium ${testMode === "exam" ? "text-primary" : ""}`}>Exam Mode</p>
                        <p className="text-xs text-muted-foreground">Như thi thật, không hỗ trợ</p>
                      </div>
                    </div>
                  </button>
                  <button
                    onClick={() => setTestMode("smart")}
                    className={`flex-1 p-4 rounded-xl border-2 transition-all ${
                      testMode === "smart"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Sparkles className={`h-5 w-5 ${testMode === "smart" ? "text-primary" : "text-muted-foreground"}`} />
                      <div className="text-left">
                        <p className={`font-medium ${testMode === "smart" ? "text-primary" : ""}`}>Smart Mode</p>
                        <p className="text-xs text-muted-foreground">Có AI hỗ trợ giải thích</p>
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <Button size="lg" className="w-full gap-2" asChild>
                <Link href={miniSkillHref}>
                  <Play className="h-5 w-5" />
                  Bắt đầu Mini Test
                </Link>
              </Button>
            </TabsContent>

            {/* By Part Tab */}
            <TabsContent value="part" className="space-y-6">
              {/* Preset Buttons */}
              <div className="space-y-3">
                <label className="text-sm font-medium">Chọn nhanh</label>
                <div className="flex items-center gap-3">
                  <Button variant="outline" onClick={() => selectPreset("listening")} className="gap-2">
                    <Headphones className="h-4 w-4" />
                    Listening
                  </Button>
                  <Button variant="outline" onClick={() => selectPreset("reading")} className="gap-2">
                    <BookOpen className="h-4 w-4" />
                    Reading
                  </Button>
                  <Button variant="outline" onClick={() => selectPreset("full")} className="gap-2">
                    <FileText className="h-4 w-4" />
                    Full Mini
                  </Button>
                  <Button variant="ghost" onClick={() => setSelectedParts([])}>
                    Bỏ chọn
                  </Button>
                </div>
              </div>

              {/* Part Selection */}
              <div className="space-y-3">
                <label className="text-sm font-medium">Chọn part</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  {partOptions.map(part => (
                    <button
                      key={part.id}
                      onClick={() => togglePart(part.id)}
                      className={`p-4 rounded-xl border-2 transition-all text-center ${
                        selectedParts.includes(part.id)
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <div className={`text-lg font-bold ${selectedParts.includes(part.id) ? "text-primary" : ""}`}>
                        {part.name}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">{part.desc}</div>
                      <Badge 
                        variant="secondary" 
                        className={`mt-2 text-xs ${
                          part.type === "listening" 
                            ? "bg-blue-100 text-blue-700" 
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {part.type === "listening" ? "Listening" : "Reading"}
                      </Badge>
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty & Count */}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <label className="text-sm font-medium">Độ khó</label>
                  <div className="grid grid-cols-2 gap-3">
                    {difficultyOptions.map(diff => (
                      <button
                        key={diff.id}
                        onClick={() => setSelectedDifficulty(diff.id)}
                        className={`p-3 rounded-xl border-2 transition-all ${
                          selectedDifficulty === diff.id
                            ? `${diff.color} border-current`
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        {diff.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium">Số câu hỏi</label>
                    <span className="text-sm text-muted-foreground">~{estimatedTime} phút</span>
                  </div>
                  <div className="flex items-center gap-4">
                    {[10, 20, 30, 40, 50].map(count => (
                      <button
                        key={count}
                        onClick={() => setQuestionCount(count)}
                        className={`flex-1 py-2 rounded-lg border-2 transition-all ${
                          questionCount === count
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        {count}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {selectedParts.length === 0 ? (
                <Button size="lg" className="w-full gap-2" disabled>
                  <Play className="h-5 w-5" />
                  Bắt đầu Mini Test ({selectedParts.length} part)
                </Button>
              ) : (
                <Button size="lg" className="w-full gap-2" asChild>
                  <Link href={miniPartHref}>
                    <Play className="h-5 w-5" />
                    Bắt đầu Mini Test ({selectedParts.length} part)
                  </Link>
                </Button>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Bottom Section */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* AI Suggestions */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              <CardTitle>Gợi ý cho bạn</CardTitle>
            </div>
            <CardDescription>Dựa trên kết quả học tập của bạn</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-4 p-4 rounded-xl bg-primary/5 border border-primary/10">
              <div className="p-2 rounded-lg bg-primary/10">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <h4 className="font-medium">Luyện thêm Part 5 - Điền câu</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Bạn đang có độ chính xác 65% ở phần này. Luyện thêm 20 câu để cải thiện.
                </p>
                <Button size="sm" variant="link" className="px-0 mt-2">
                  Luyện ngay <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
            <div className="flex items-start gap-4 p-4 rounded-xl bg-yellow-50 border border-yellow-100">
              <div className="p-2 rounded-lg bg-yellow-100">
                <Calendar className="h-5 w-5 text-yellow-600" />
              </div>
              <div className="flex-1">
                <h4 className="font-medium">Lịch học tuần này</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Còn 3 bài luyện tập chưa hoàn thành. Hoàn thành trước Chủ nhật để duy trì streak.
                </p>
                <Button size="sm" variant="link" className="px-0 mt-2 text-yellow-700">
                  Xem lịch <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Tests */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Kết quả gần đây</CardTitle>
              <Button variant="ghost" size="sm">Xem tất cả</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentTests.map(test => (
              <div 
                key={test.id}
                className="flex items-center justify-between p-3 rounded-xl border hover:bg-muted/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${
                    test.type === "full" 
                      ? "bg-primary/10" 
                      : test.type === "weekly"
                        ? "bg-yellow-100"
                        : "bg-blue-100"
                  }`}>
                    {test.type === "full" ? (
                      <FileText className="h-4 w-4 text-primary" />
                    ) : test.type === "weekly" ? (
                      <Calendar className="h-4 w-4 text-yellow-600" />
                    ) : (
                      <Zap className="h-4 w-4 text-blue-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{test.name}</p>
                    <p className="text-xs text-muted-foreground">{test.date}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-primary">{test.score}</p>
                  <p className="text-xs text-muted-foreground">điểm</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Resume Unfinished Test */}
      <Card className="border-orange-200 bg-orange-50/50">
        <CardContent className="flex items-center justify-between py-4">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-orange-100">
              <Play className="h-6 w-6 text-orange-600" />
            </div>
            <div>
              <h3 className="font-semibold">Bạn có bài test chưa hoàn thành</h3>
              <p className="text-sm text-muted-foreground">Full Test #4 - Còn 45 phút - 120/200 câu đã làm</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Progress value={60} className="w-24 h-2" />
            <Button className="gap-2">
              <Play className="h-4 w-4" />
              Tiếp tục
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
    </ProFeatureGuard>
  )
}

