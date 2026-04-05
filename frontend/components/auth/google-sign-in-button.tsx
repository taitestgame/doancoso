"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { clearRegisterDraft, setAuthSession, syncOnboardingFromUser } from "@/lib/session";

const GOOGLE_SCRIPT_ID = "google-identity-services";
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";

interface GoogleSignInButtonProps {
  label?: string;
  afterLoginPath?: string;
}

function loadGoogleScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(GOOGLE_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      if (window.google?.accounts?.id) resolve();
      else existing.addEventListener("load", () => resolve(), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.id = GOOGLE_SCRIPT_ID;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Không tải được Google Identity Services."));
    document.head.appendChild(script);
  });
}

export function GoogleSignInButton({
  label,
  afterLoginPath = "/dashboard",
}: GoogleSignInButtonProps) {
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !buttonRef.current || !wrapperRef.current) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;

    const init = async () => {
      try {
        await loadGoogleScript();
        if (cancelled || !window.google?.accounts?.id || !buttonRef.current || !wrapperRef.current) return;

        const render = () => {
          if (!buttonRef.current || !wrapperRef.current || !window.google?.accounts?.id) return;

          const width = Math.floor(wrapperRef.current.getBoundingClientRect().width);

          buttonRef.current.innerHTML = "";
          window.google.accounts.id.renderButton(buttonRef.current, {
            theme: "outline",
            size: "large",
            text: label === "Đăng ký với Google" ? "signup_with" : "signin_with",
            shape: "pill",
            width,
            locale: "vi",
          });
        };

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async ({ credential }) => {
            try {
              setSubmitting(true);
              setError("");
              const auth = await api.verifyGoogleIdToken({ idToken: credential });
              setAuthSession(auth);
              syncOnboardingFromUser(auth.user);
              clearRegisterDraft();
              router.push(auth.user.onboardingCompleted ? afterLoginPath : "/onboarding");
            } catch (err) {
              setError(err instanceof Error ? err.message : "Đăng nhập Google thất bại.");
            } finally {
              setSubmitting(false);
            }
          },
          ux_mode: "popup",
          cancel_on_tap_outside: true,
        });

        render();

        resizeObserver = new ResizeObserver(() => {
          render();
        });

        resizeObserver.observe(wrapperRef.current);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Không thể khởi tạo đăng nhập Google.");
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
    };
  }, [afterLoginPath, label, router]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="space-y-2">
        <button
          type="button"
          className="h-11 w-full rounded-md border bg-muted text-sm text-muted-foreground"
          disabled
        >
          Thiếu NEXT_PUBLIC_GOOGLE_CLIENT_ID
        </button>
        <p className="text-xs text-muted-foreground">
          Thêm Google Client ID vào <code>.env.local</code> để bật đăng nhập Google.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div ref={wrapperRef} className="w-full">
        <div ref={buttonRef} className="w-full overflow-hidden rounded-full" />
      </div>

      {submitting ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Dang xac thuc dang nhap...
        </div>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
