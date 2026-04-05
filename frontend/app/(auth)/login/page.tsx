"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Target, Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { api } from "@/lib/api";
import { getCurrentUser, setAuthSession, syncOnboardingFromUser } from "@/lib/session";

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [formError, setFormError] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  useEffect(() => {
    const current = getCurrentUser();
    if (current) {
      router.replace(current.onboardingCompleted ? "/dashboard" : "/onboarding");
    }
  }, [router]);

  const validateForm = () => {
    const nextErrors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      nextErrors.email = "Vui lòng nhập email";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Email không hợp lệ";
    }

    if (!password) {
      nextErrors.password = "Vui lòng nhập mật khẩu";
    } else if (password.length < 8) {
      nextErrors.password = "Mật khẩu phải có ít nhất 8 ký tự";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      const auth = await api.login({
        email: email.trim().toLowerCase(),
        password,
        remember,
      });
      setAuthSession(auth);
      syncOnboardingFromUser(auth.user);
      router.push(auth.user.onboardingCompleted ? "/dashboard" : "/onboarding");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Đăng nhập thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-accent via-background to-background flex items-center justify-center px-4 py-10 md:px-6">
      <div className="w-full max-w-xl">
        <Link href="/" className="flex items-center justify-center gap-3 mb-8 md:mb-10">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shadow-sm">
            <Target className="w-7 h-7 text-primary-foreground" />
          </div>
          <span className="font-semibold text-3xl text-foreground">GetGoals</span>
        </Link>

        <Card className="border-border shadow-xl rounded-[28px]">
          <CardHeader className="text-center pt-8 pb-5 md:pt-10 md:pb-6 px-6 md:px-8">
            <CardTitle className="text-3xl md:text-4xl font-bold text-foreground">
              Đăng nhập
            </CardTitle>
          </CardHeader>

          <CardContent className="px-6 md:px-8 pb-6">
            <div className="mx-auto w-full max-w-[400px] space-y-6">
              <GoogleSignInButton />

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-wide">
                  <span className="bg-card px-3 text-muted-foreground">Hoặc</span>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2.5">
                  <Label htmlFor="email" className="text-base font-medium text-foreground">
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="lemy@getgoals.local"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={`h-13 md:h-14 text-base rounded-xl px-4 ${
                      errors.email ? "border-destructive focus-visible:ring-destructive" : ""
                    }`}
                  />
                  {errors.email ? <p className="text-sm text-destructive">{errors.email}</p> : null}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="password" className="text-base font-medium text-foreground">
                      Mật khẩu
                    </Label>
                    <Link href="/forgot-password" className="text-sm text-primary hover:underline">
                      Quên mật khẩu?
                    </Link>
                  </div>

                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Nhập mật khẩu"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className={`h-13 md:h-14 text-base rounded-xl pr-12 px-4 ${
                        errors.password ? "border-destructive focus-visible:ring-destructive" : ""
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {errors.password ? <p className="text-sm text-destructive">{errors.password}</p> : null}
                </div>

                <div className="flex items-center space-x-2 pt-1">
                  <Checkbox
                    id="remember"
                    checked={remember}
                    onCheckedChange={(value) => setRemember(Boolean(value))}
                  />
                  <Label
                    htmlFor="remember"
                    className="text-sm md:text-base font-normal text-muted-foreground cursor-pointer"
                  >
                    Ghi nhớ phiên đăng nhập
                  </Label>
                </div>

                {formError ? (
                  <div className="flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50 p-3 text-sm text-orange-700">
                    <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                ) : null}

                <Button type="submit" className="w-full h-13 md:h-14 text-base rounded-xl" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Đang đăng nhập...
                    </>
                  ) : (
                    "Đăng nhập"
                  )}
                </Button>
              </form>
            </div>
          </CardContent>

          <CardFooter className="justify-center px-6 md:px-8 pb-8 md:pb-9">
            <p className="text-sm md:text-base text-muted-foreground text-center">
              Chưa có tài khoản?{" "}
              <Link href="/register" className="text-primary font-medium hover:underline">
                Tạo tài khoản
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

function LoginPageFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-accent via-background to-background flex items-center justify-center px-4 py-10 md:px-6">
      <div className="flex items-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Đang tải trang đăng nhập...
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageFallback />}>
      <LoginPageInner />
    </Suspense>
  );
}
