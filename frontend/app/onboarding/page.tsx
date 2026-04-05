"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import {
  clearRegisterDraft,
  getCurrentUser,
  getOnboardingPreferences,
  getRegisterDraft,
  setAuthSession,
  setOnboardingPreferences,
  syncOnboardingFromUser,
} from "@/lib/session";

const steps = ["Điểm đã thi", "Mục tiêu", "Thời gian", "Điểm yếu"];
const weakSkillOptions = ["Listening", "Reading", "Grammar", "Vocabulary", "Part 5", "Part 7"];

export default function OnboardingPage() {
  const router = useRouter();
  const currentUser = useMemo(() => (typeof window !== "undefined" ? getCurrentUser() : null), []);
  const draft = useMemo(() => getRegisterDraft(), []);
  const stored = useMemo(() => getOnboardingPreferences(), []);

  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [currentScore, setCurrentScore] = useState(
    String(stored.currentScore ?? currentUser?.currentScore ?? 420)
  );
  const [targetScore, setTargetScore] = useState(
    String(stored.targetScore ?? currentUser?.targetScore ?? 750)
  );
  const [studyMinutesPerDay, setStudyMinutesPerDay] = useState(
    String(stored.studyMinutesPerDay ?? currentUser?.studyMinutesPerDay ?? 45)
  );
  const [examDate, setExamDate] = useState(
    stored.examDate || (currentUser?.examDate ? String(currentUser.examDate).slice(0, 10) : "")
  );
  const [weakSkills, setWeakSkills] = useState<string[]>(
    stored.weakSkills || currentUser?.weakSkills || ["Reading", "Grammar"]
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!currentUser) {
      router.replace("/login");
      return;
    }
    setReady(true);
  }, [currentUser, router]);

  const progress = ((step + 1) / steps.length) * 100;
  const displayName = currentUser?.name || draft?.name || "Người học mới";
  const displayEmail = currentUser?.email || draft?.email || "chưa có email";

  const toggleWeakSkill = (skill: string) => {
    setWeakSkills((prev) =>
      prev.includes(skill) ? prev.filter((item) => item !== skill) : [...prev, skill]
    );
  };

  const persistLocalPreferences = () => {
    setOnboardingPreferences({
      currentScore: Number(currentScore),
      targetScore: Number(targetScore),
      examDate,
      studyMinutesPerDay: Number(studyMinutesPerDay),
      weakSkills,
    });
  };

  const handleContinue = async () => {
    setError("");

    if (step < steps.length - 1) {
      persistLocalPreferences();
      setStep((prev) => prev + 1);
      return;
    }

    if (!currentUser) {
      setError("Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.");
      return;
    }

    try {
      setSubmitting(true);

      const auth = await api.completeOnboarding({
        currentScore: Number(currentScore),
        targetScore: Number(targetScore),
        examDate: examDate || null,
        studyMinutesPerDay: Number(studyMinutesPerDay),
        weakSkills,
      });

      setAuthSession(auth);
      syncOnboardingFromUser(auth.user);
      clearRegisterDraft();
      router.push("/placement-test");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không lưu được onboarding.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!ready) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-accent via-background to-background py-10 px-4">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="text-center">
          <Badge className="mb-3">Onboarding</Badge>
          <h1 className="text-3xl font-bold">Thiết lập mục tiêu học TOEIC</h1>
          <p className="mt-2 text-muted-foreground">
            Hồ sơ hiện tại: <strong>{displayName}</strong> · {displayEmail}
          </p>
        </div>

        <Card className="rounded-3xl shadow-sm border-border">
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle>{steps[step]}</CardTitle>
              </div>
              <Badge variant="outline">
                Bước {step + 1}/{steps.length}
              </Badge>
            </div>
            <Progress value={progress} className="mt-4 h-2" />
          </CardHeader>

          <CardContent className="space-y-6">
            {step === 0 ? (
              <div className="space-y-4">
                <Label htmlFor="currentScore">Điểm đã thi (10 - 990)</Label>
                <Input
                  id="currentScore"
                  type="number"
                  value={currentScore}
                  onChange={(event) => setCurrentScore(event.target.value)}
                  placeholder="Ví dụ: 650"
                />
              </div>
            ) : null}

            {step === 1 ? (
              <div className="space-y-4">
                <Label htmlFor="targetScore">Điểm mục tiêu (10 - 990)</Label>
                <Input
                  id="targetScore"
                  type="number"
                  value={targetScore}
                  onChange={(event) => setTargetScore(event.target.value)}
                  placeholder="Ví dụ: 750"
                />
              </div>
            ) : null}

            {step === 2 ? (
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <Label htmlFor="studyMinutes">Số phút học mỗi ngày</Label>
                  <Input
                    id="studyMinutes"
                    type="number"
                    value={studyMinutesPerDay}
                    onChange={(event) => setStudyMinutesPerDay(event.target.value)}
                  />
                </div>

                <div className="space-y-3">
                  <Label htmlFor="examDate">Ngày thi dự kiến</Label>
                  <Input
                    id="examDate"
                    type="date"
                    value={examDate}
                    onChange={(event) => setExamDate(event.target.value)}
                  />
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-4">
                <Label>Những kỹ năng bạn muốn ưu tiên</Label>
                <div className="grid gap-3 sm:grid-cols-2">
                  {weakSkillOptions.map((skill) => (
                    <label
                      key={skill}
                      className="flex cursor-pointer items-center gap-3 rounded-2xl border p-4 hover:border-primary/40"
                    >
                      <Checkbox
                        checked={weakSkills.includes(skill)}
                        onCheckedChange={() => toggleWeakSkill(skill)}
                      />
                      <span>{skill}</span>
                    </label>
                  ))}
                </div>
              </div>
            ) : null}

            {error ? <p className="text-sm text-destructive">{error}</p> : null}

            <div className="flex items-center justify-between gap-3 pt-2">
              <Button
                variant="outline"
                disabled={step === 0 || submitting}
                onClick={() => setStep((prev) => Math.max(0, prev - 1))}
              >
                Quay lại
              </Button>

              <Button onClick={() => void handleContinue()} disabled={submitting}>
                {submitting
                  ? "Đang lưu..."
                  : step === steps.length - 1
                    ? "Lưu và làm placement test"
                    : "Tiếp tục"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}