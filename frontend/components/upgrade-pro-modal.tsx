"use client";

import { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Crown,
  Copy,
  ExternalLink,
  Check,
  Clock,
  AlertCircle,
  RefreshCcw,
  CheckCircle,
  Loader2,
} from "lucide-react";
import {
  api,
  type CreateProOrderResponse,
  type PaymentConfigStatus,
} from "@/lib/api";
import {
  getAuthSession,
  getCurrentUser,
  setAuthSession,
} from "@/lib/session";

interface UpgradeProModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  planCode?: "PRO_MONTHLY" | "PRO_QUARTERLY" | "PRO_YEARLY";
  planName?: string;
  amount?: number;
}

type PaymentState =
  | "idle"
  | "creating"
  | "pending"
  | "paid"
  | "expired"
  | "failed";

function normalizeProPlanCode(planCode: string) {
  switch (planCode.trim().toUpperCase()) {
    case "PRO_MONTHLY":
      return "PRO_MONTHLY" as const;
    case "PRO_QUARTERLY":
      return "PRO_QUARTERLY" as const;
    case "PRO_YEAR":
    case "PRO_ANNUAL":
    case "PRO_YEARLY":
      return "PRO_YEARLY" as const;
    default:
      return planCode as UpgradeProModalProps["planCode"];
  }
}

export function UpgradeProModal({
  open,
  onOpenChange,
  planCode = "PRO_MONTHLY",
  planName = "Pro tháng",
  amount = 99000,
}: UpgradeProModalProps) {
  const currentUser =
    typeof window !== "undefined" ? getCurrentUser() : null;

  const [payment, setPayment] = useState<CreateProOrderResponse | null>(null);
  const [paymentState, setPaymentState] = useState<PaymentState>("idle");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [configStatus, setConfigStatus] =
    useState<PaymentConfigStatus | null>(null);

  const effectiveUserId = String(currentUser?.id || "");
  const amountLabel = useMemo(
    () =>
      payment?.amount?.toLocaleString("vi-VN") ||
      amount.toLocaleString("vi-VN"),
    [payment?.amount, amount]
  );

  const qrIsImage =
    !!payment?.qrCode &&
    (payment.qrCode.startsWith("http://") ||
      payment.qrCode.startsWith("https://") ||
      payment.qrCode.startsWith("data:image"));

  const qrValue =
    payment?.qrCode || payment?.checkoutUrl || payment?.description || "";

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    (async () => {
      try {
        const status = await api.getPaymentConfigStatus();
        if (!cancelled) setConfigStatus(status);
      } catch {
        if (!cancelled) setConfigStatus(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!payment?.expiredAt || paymentState !== "pending") return;

    const timer = window.setInterval(() => {
      const secondsLeft = Math.max(
        0,
        Math.floor(
          (new Date(payment.expiredAt).getTime() - Date.now()) / 1000
        )
      );

      setCountdown(secondsLeft);

      if (secondsLeft <= 0) {
        setPaymentState("expired");
        setMessage("Mã thanh toán đã hết hạn.");
        window.clearInterval(timer);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [payment?.expiredAt, paymentState]);

  useEffect(() => {
    if (!payment?.orderCode || paymentState !== "pending") return;

    const timer = window.setInterval(async () => {
      try {
        const status = await api.getPaymentStatus(payment.orderCode);

        if (status.status === "paid") {
          setPaymentState("paid");
          setMessage("Thanh toan da duoc xac nhan thanh cong.");
          window.clearInterval(timer);

          try {
            const me = await api.me();
            const session = getAuthSession();
            if (session?.token) {
              setAuthSession({ token: session.token, user: me });
            }
          } catch {
            // bỏ qua để không chặn UX
          }

          try {
            window.localStorage.setItem(
              "getgoals_pro_upgrade_success",
              Date.now().toString()
            );
            window.dispatchEvent(new CustomEvent("getgoals:pro-upgraded"));
          } catch {}

          window.setTimeout(() => {
            onOpenChange(false);
          }, 1200);
        } else if (status.status === "expired") {
          setPaymentState("expired");
          setMessage("Đơn thanh toán đã hết hạn.");
          window.clearInterval(timer);
        } else if (
          status.status === "cancelled" ||
          status.status === "failed"
        ) {
          setPaymentState("failed");
          setMessage("Thanh toán chưa hoàn tất.");
          window.clearInterval(timer);
        }
      } catch {
        // giữ polling nhẹ
      }
    }, 5000);

    return () => window.clearInterval(timer);
  }, [payment?.orderCode, paymentState, onOpenChange]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const handleCreatePayment = async () => {
    try {
      setMessage("");

      if (!effectiveUserId) {
        setPaymentState("failed");
        setMessage("Bạn cần đăng nhập trước khi thanh toán.");
        return;
      }

      setPaymentState("creating");

      const normalizedPlanCode = normalizeProPlanCode(planCode);
      const payload = {
        userId: effectiveUserId,
        planCode: normalizedPlanCode,
      };

      const order = await api.createProOrder(payload);

      setPayment(order);
      setPaymentState("pending");
      setCountdown(
        Math.max(
          0,
          Math.floor(
            (new Date(order.expiredAt).getTime() - Date.now()) / 1000
          )
        )
      );
    } catch (error) {
      setPaymentState("failed");
      setMessage(
        error instanceof Error
          ? error.message
          : "Không tạo được mã thanh toán."
      );
    }
  };

  const handleCopy = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(field);
    window.setTimeout(() => setCopied(null), 2000);
  };

  const handleReset = () => {
    setPayment(null);
    setPaymentState("idle");
    setMessage("");
    setCountdown(0);
  };

  const paymentReady = Boolean(
    configStatus?.payosConfigured && configStatus?.bankTransferConfigured
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
        if (!nextOpen) {
          handleReset();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-yellow-500" />
            Nâng cấp Pro
          </DialogTitle>
          <DialogDescription>
            Gói đang chọn: <strong>{planName}</strong>
          </DialogDescription>
        </DialogHeader>

        {configStatus ? (
          <div
            className={`rounded-xl border p-3 text-sm ${
              paymentReady
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-orange-200 bg-orange-50 text-orange-700"
            }`}
          >
            {paymentReady ? (
              <span>He thong thanh toan da san sang.</span>
            ) : (
              <span>Tam thoi chua the tao thanh toan. Vui long thu lai sau.</span>
            )}
          </div>
        ) : null}

        {paymentState === "idle" ? (
          <div className="space-y-6">
            <div className="p-4 rounded-xl border bg-primary/5">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">{planName}</span>
                <Badge className="bg-primary">{amountLabel}đ</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Tai khoan thanh toan: <strong>{effectiveUserId || "Chua dang nhap"}</strong>
              </p>
            </div>

            <Button
              onClick={() => void handleCreatePayment()}
              className="w-full gap-2"
              disabled={!paymentReady}
            >
              <Crown className="h-4 w-4" />
              Tạo thanh toán
            </Button>
          </div>
        ) : null}

        {paymentState === "creating" ? (
          <div className="py-8 text-center space-y-4">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Dang tao ma thanh toan...
            </p>
          </div>
        ) : null}

        {paymentState === "pending" && payment ? (
          <div className="space-y-6">
            <div className="flex flex-col items-center gap-4">
              <div className="rounded-2xl border bg-white p-4">
                {qrValue ? (
                  qrIsImage ? (
                    <img
                      src={payment.qrCode}
                      alt="QR thanh toán"
                      className="h-[200px] w-[200px] object-contain"
                    />
                  ) : (
                    <QRCodeSVG value={qrValue} size={200} />
                  )
                ) : (
                  <div className="h-[200px] w-[200px] grid place-items-center text-sm text-muted-foreground">
                    Ma QR dang duoc cap nhat
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-orange-500" />
                <span>Hết hạn trong:</span>
                <span className="font-mono font-bold text-orange-500">
                  {formatTime(countdown)}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {[
                ["Mã đơn", payment.orderCode, "orderCode"],
                ["Số tiền", `${amountLabel}đ`, "amount"],
                ["Ngân hàng", payment.bankCode || "Dang cap nhat", "bankCode"],
                [
                  "Số tài khoản",
                  payment.bankAccountNo || "Dang cap nhat",
                  "accountNumber",
                ],
                [
                  "Tên tài khoản",
                  payment.bankAccountName || "Dang cap nhat",
                  "accountName",
                ],
                [
                  "Nội dung CK",
                  payment.description || payment.orderCode,
                  "description",
                ],
              ].map(([label, value, key]) => (
                <div
                  key={String(key)}
                  className="flex items-center justify-between rounded-lg bg-muted p-3 gap-3"
                >
                  <div>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="font-medium break-all">{value}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleCopy(String(value), String(key))}
                  >
                    {copied === key ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Button asChild variant="outline" className="gap-2">
                <a href={payment.checkoutUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  Mở trang thanh toán
                </a>
              </Button>

              <Button
                variant="secondary"
                onClick={handleReset}
                className="gap-2"
              >
                <RefreshCcw className="h-4 w-4" />
                Tạo lại
              </Button>
            </div>
          </div>
        ) : null}

        {paymentState === "paid" ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Thanh toán thành công!</h3>
              <p className="text-muted-foreground">
                {message || "Hệ thống đã ghi nhận thanh toán."}
              </p>
            </div>
            <Button onClick={() => onOpenChange(false)} className="w-full">
              Đóng
            </Button>
          </div>
        ) : null}

        {paymentState === "expired" || paymentState === "failed" ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto">
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">
                Không hoàn tất thanh toán
              </h3>
              <p className="text-muted-foreground">
                {message || "Vui long thu lai sau it phut."}
              </p>
            </div>
            <Button
              onClick={handleReset}
              variant="outline"
              className="w-full gap-2"
            >
              <RefreshCcw className="h-4 w-4" />
              Thử lại
            </Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
