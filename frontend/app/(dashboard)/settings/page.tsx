"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bell, BookOpen, CheckCircle2, CreditCard, Loader2, Lock, Shield, Target, User } from "lucide-react";
import { api, type ProfileSummaryResponse } from "@/lib/api";
import {
  getCurrentUser,
  getDiagnosticResult,
  getOnboardingPreferences,
  getUserInitials,
  setAuthSession,
  syncOnboardingFromUser,
  updateSessionUser,
} from "@/lib/session";

function formatDateTime(value: string | null | undefined) {
  if (!value) return "Chưa có";
  return new Date(value).toLocaleString("vi-VN");
}

export default function SettingsPage() {
  const [currentUser, setCurrentUser] = useState(() =>
    typeof window !== "undefined" ? getCurrentUser() : null
  );
  const diagnosticFallback = useMemo(
    () => (typeof window !== "undefined" ? getDiagnosticResult() : null),
    []
  );
  const onboarding = useMemo(
    () => (typeof window !== "undefined" ? getOnboardingPreferences() : {}),
    []
  );

  const [profileSummary, setProfileSummary] = useState<ProfileSummaryResponse | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [targetScore, setTargetScore] = useState(String(currentUser?.targetScore ?? onboarding.targetScore ?? 750));
  const [examDate, setExamDate] = useState(
    currentUser?.examDate ? String(currentUser.examDate).slice(0, 10) : onboarding.examDate || ""
  );
  const [studyMinutesPerDay, setStudyMinutesPerDay] = useState(
    String(currentUser?.studyMinutesPerDay ?? onboarding.studyMinutesPerDay ?? 45)
  );
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [dailyReminder, setDailyReminder] = useState(true);
  const [emailNotification, setEmailNotification] = useState(false);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [passwordState, setPasswordState] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [isPro, setIsPro] = useState(false);
  const [proExpiresAt, setProExpiresAt] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const [me, profile, entitlements] = await Promise.all([
          api.me().catch(() => null),
          api.getProfileSummary().catch(() => null),
          api.getEntitlements(),
        ]);

        if (!mounted) return;

        if (me) {
          setCurrentUser(me);
          updateSessionUser(me);
          setExamDate(me.examDate ? String(me.examDate).slice(0, 10) : onboarding.examDate || "");
          setStudyMinutesPerDay(String(me.studyMinutesPerDay ?? onboarding.studyMinutesPerDay ?? 45));
        }

        if (profile) {
          setProfileSummary(profile);
          setTargetScore(String(profile.targetScore ?? me?.targetScore ?? currentUser?.targetScore ?? onboarding.targetScore ?? 750));
        }

        setIsPro(Boolean(entitlements.isPro));
        setProExpiresAt(entitlements.expiresAt || null);
      } catch {
        if (!mounted) return;

        const fallbackIsPro =
          currentUser?.plan === "pro" ||
          currentUser?.plan?.toLowerCase?.() === "pro";

        setIsPro(Boolean(fallbackIsPro));
        setProExpiresAt((currentUser as any)?.planExpiredAt ?? null);
      } finally {
        if (mounted) {
          setSubscriptionLoading(false);
          setProfileLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [onboarding.examDate, onboarding.studyMinutesPerDay, onboarding.targetScore]);

  const handleSaveLearning = async () => {
    setSaved("");
    setError("");

    try {
      const auth = await api.completeOnboarding({
        currentScore: profileSummary?.currentScore ?? currentUser?.currentScore ?? 420,
        targetScore: Number(targetScore),
        examDate: examDate || null,
        studyMinutesPerDay: Number(studyMinutesPerDay),
        weakSkills: profileSummary?.weakSkills || currentUser?.weakSkills || [],
      });

      setAuthSession(auth);
      syncOnboardingFromUser(auth.user);
      updateSessionUser(auth.user);
      setCurrentUser(auth.user);

      const refreshedProfile = await api.getProfileSummary().catch(() => null);
      if (refreshedProfile) {
        setProfileSummary(refreshedProfile);
      }

      setSaved("Da luu muc tieu hoc tap thanh cong.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Khong luu duoc cai dat hoc tap.");
    }
  };

  const handleChangePassword = async () => {
    setPasswordMessage("");
    setPasswordError("");

    if (passwordState.newPassword !== passwordState.confirmPassword) {
      setPasswordError("Mat khau xac nhan khong khop.");
      return;
    }

    try {
      const result = await api.changePassword(
        passwordState.currentPassword,
        passwordState.newPassword
      );
      setPasswordMessage(result.message);
      setPasswordState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Khong doi duoc mat khau.");
    }
  };

  const displayedWeakSkills = profileSummary?.weakSkills?.length
    ? profileSummary.weakSkills
    : currentUser?.weakSkills || [];

  const latestDiagnostic = profileSummary?.latestDiagnostic
    ? {
        score: profileSummary.latestDiagnostic.estimatedScore,
        level: profileSummary.latestDiagnostic.estimatedLevel,
        submittedAtUtc: profileSummary.latestDiagnostic.submittedAtUtc,
        weakSubskills: profileSummary.latestDiagnostic.weakSubskills,
      }
    : diagnosticFallback?.analysis
      ? {
          score: diagnosticFallback.analysis.score,
          level: diagnosticFallback.analysis.level.name,
          submittedAtUtc: null,
          weakSubskills: diagnosticFallback.analysis.weakSubskills,
        }
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Cai dat</h1>
        <p className="mt-1 text-muted-foreground">
          Quan ly thong tin tai khoan, muc tieu hoc tap va trang thai goi dich vu cua ban.
        </p>
      </div>

      {saved ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {saved}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <Tabs defaultValue="account" className="space-y-6">
        <TabsList className="grid w-full max-w-4xl grid-cols-5">
          <TabsTrigger value="account" className="gap-2">
            <User className="h-4 w-4" />
            Tai khoan
          </TabsTrigger>
          <TabsTrigger value="learning" className="gap-2">
            <BookOpen className="h-4 w-4" />
            Hoc tap
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <Lock className="h-4 w-4" />
            Bao mat
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="h-4 w-4" />
            Thong bao
          </TabsTrigger>
          <TabsTrigger value="subscription" className="gap-2">
            <CreditCard className="h-4 w-4" />
            Goi dich vu
          </TabsTrigger>
        </TabsList>

        <TabsContent value="account">
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle>Thong tin ca nhan</CardTitle>
              <CardDescription>Thong tin tai khoan hien tai cua ban.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-6">
                <Avatar className="h-20 w-20">
                  <AvatarImage
                    src={currentUser?.avatarUrl || "/placeholder-avatar.svg"}
                    alt="avatar"
                  />
                  <AvatarFallback className="bg-primary/10 text-2xl text-primary">
                    {getUserInitials(currentUser?.name)}
                  </AvatarFallback>
                </Avatar>

                <div>
                  <p className="font-medium">{currentUser?.name || "Nguoi hoc"}</p>
                  <p className="text-sm text-muted-foreground">{currentUser?.email || ""}</p>
                  <div className="mt-2 flex gap-2">
                    <Badge>{(currentUser?.plan || "free").toUpperCase()}</Badge>
                    <Badge variant="outline">{(currentUser?.provider || "local").toUpperCase()}</Badge>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Ho va ten</Label>
                  <Input id="name" value={currentUser?.name || ""} disabled />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" value={currentUser?.email || ""} disabled />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="learning">
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle>Muc tieu hoc tap</CardTitle>
              <CardDescription>Theo doi muc tieu va cap nhat tien do hoc tap cua ban.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="targetScore">Diem muc tieu</Label>
                  <Input
                    id="targetScore"
                    value={targetScore}
                    onChange={(event) => setTargetScore(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="examDate">Ngay thi du kien</Label>
                  <Input
                    id="examDate"
                    type="date"
                    value={examDate}
                    onChange={(event) => setExamDate(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="studyMinutes">Phut hoc moi ngay</Label>
                  <Input
                    id="studyMinutes"
                    type="number"
                    value={studyMinutesPerDay}
                    onChange={(event) => setStudyMinutesPerDay(event.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border p-4">
                  {profileLoading ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Dang tai thong tin hoc tap...
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground">Diem diagnostic gan nhat</p>
                      <p className="text-2xl font-bold">{latestDiagnostic?.score ?? "--"}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Level: {latestDiagnostic?.level ?? "Chua co"}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        Cap nhat: {formatDateTime(latestDiagnostic?.submittedAtUtc)}
                      </p>
                    </>
                  )}
                </div>

                <div className="rounded-2xl border p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-muted-foreground">Weak skills hien tai</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Cac ky nang can uu tien o thoi diem hien tai.
                      </p>
                    </div>
                    <Badge variant="secondary">
                      {profileSummary?.pendingReviewCount ?? 0} pending
                    </Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {displayedWeakSkills.length ? (
                      displayedWeakSkills.map((skill) => (
                        <Badge key={skill} variant="outline">
                          {skill}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-sm text-muted-foreground">Chua co ky nang can uu tien trong luc nay.</span>
                    )}
                  </div>
                </div>
              </div>

              {latestDiagnostic?.weakSubskills?.length ? (
                <div className="rounded-2xl border p-4">
                  <p className="text-sm font-medium">Top weak subskills tu diagnostic moi nhat</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {latestDiagnostic.weakSubskills.slice(0, 6).map((item) => (
                      <Badge key={item} variant="secondary">
                        {item}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              <Button onClick={() => void handleSaveLearning()} className="gap-2">
                <Target className="h-4 w-4" />
                Luu thay doi
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle>Doi mat khau</CardTitle>
              <CardDescription>Cap nhat mat khau de bao ve tai khoan cua ban.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Mat khau hien tai</Label>
                  <Input
                    type="password"
                    value={passwordState.currentPassword}
                    onChange={(event) =>
                      setPasswordState((prev) => ({
                        ...prev,
                        currentPassword: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mat khau moi</Label>
                  <Input
                    type="password"
                    value={passwordState.newPassword}
                    onChange={(event) =>
                      setPasswordState((prev) => ({
                        ...prev,
                        newPassword: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Xac nhan mat khau</Label>
                  <Input
                    type="password"
                    value={passwordState.confirmPassword}
                    onChange={(event) =>
                      setPasswordState((prev) => ({
                        ...prev,
                        confirmPassword: event.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              {passwordMessage ? <p className="text-sm text-emerald-700">{passwordMessage}</p> : null}
              {passwordError ? <p className="text-sm text-destructive">{passwordError}</p> : null}

              <Button onClick={() => void handleChangePassword()}>
                Cap nhat mat khau
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications">
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle>Thong bao</CardTitle>
              <CardDescription>Tuy chinh cach ban nhan nhac va thong bao trong qua trinh hoc.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border p-4">
                <span>Nhac hoc hang ngay</span>
                <Switch checked={dailyReminder} onCheckedChange={setDailyReminder} />
              </div>
              <div className="flex items-center justify-between rounded-2xl border p-4">
                <span>Email notification</span>
                <Switch checked={emailNotification} onCheckedChange={setEmailNotification} />
              </div>
              <div className="flex items-center justify-between rounded-2xl border p-4">
                <span>Bat am thanh</span>
                <Switch checked={soundEnabled} onCheckedChange={setSoundEnabled} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subscription">
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle>Goi dich vu</CardTitle>
              <CardDescription>Theo doi goi hien tai va quan ly quyen loi hoc tap cua ban.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start justify-between gap-4 rounded-2xl border p-4">
                <div>
                  <p className="font-medium">Goi hien tai</p>

                  {subscriptionLoading ? (
                    <p className="mt-1 text-sm text-muted-foreground">Dang tai trang thai goi...</p>
                  ) : isPro ? (
                    <div className="mt-1 space-y-1">
                      <p className="text-sm font-semibold text-primary">PRO</p>
                      <p className="text-sm text-muted-foreground">
                        Co hieu luc den: <strong>{formatDateTime(proExpiresAt)}</strong>
                      </p>
                    </div>
                  ) : (
                    <div className="mt-1 space-y-1">
                      <p className="text-sm font-semibold">FREE</p>
                      <p className="text-sm text-muted-foreground">Ban chua kich hoat goi Pro.</p>
                    </div>
                  )}
                </div>

                <Badge>{isPro ? "PRO" : "FREE"}</Badge>
              </div>

              {isPro && proExpiresAt ? (
                <div className="flex gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  Goi Pro cua ban se het han vao <strong>{formatDateTime(proExpiresAt)}</strong>.
                </div>
              ) : null}

              <div className="flex gap-2 rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                <Shield className="mt-0.5 h-4 w-4 shrink-0" />
                Sau khi thanh toan duoc xac nhan, trang thai goi se duoc cap nhat tu dong.
              </div>

              {isPro ? (
                <Button asChild>
                  <Link href="/dashboard">Ve dashboard</Link>
                </Button>
              ) : (
                <Button asChild>
                  <Link href="/pricing">Mo trang thanh toan</Link>
                </Button>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
