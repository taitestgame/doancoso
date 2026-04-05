"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Check,
  X,
  Target,
  Brain,
  BarChart3,
  Star,
  Crown,
  Zap,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import { UpgradeProModal } from "@/components/upgrade-pro-modal";
import { getCurrentUser } from "@/lib/session";
import { api } from "@/lib/api";

const freeFeatures = [
  { text: "Bài chẩn đoán cơ bản", included: true },
  { text: "Practice giới hạn (20 câu/ngày)", included: true },
  { text: "Overview tiến độ cơ bản", included: true },
  { text: "Roadmap theo mục tiêu + deadline", included: false },
  { text: "Practice không giới hạn", included: false },
  { text: "Mock test + phân tích lỗi", included: false },
  { text: "AI chat box hỗ trợ", included: false },
  { text: "Báo cáo tiến độ theo tuần", included: false },
  { text: "Review nâng cao + notebook", included: false },
];

const proFeatures = [
  { text: "Bài chẩn đoán nâng cao", included: true },
  { text: "Practice không giới hạn", included: true },
  { text: "Roadmap cá nhân hóa theo mục tiêu", included: true },
  { text: "Mock test như thi thật", included: true },
  { text: "AI Coach hỗ trợ 24/7", included: true },
  { text: "Phân tích lỗi sai chi tiết", included: true },
  { text: "Báo cáo tiến độ theo tuần", included: true },
  { text: "Notebook lưu từ vựng", included: true },
  { text: "Review nâng cao với AI", included: true },
];

const faqs = [
  {
    q: "Tôi có thể dùng thử Pro miễn phí không?",
    a: "Hien tai GetGoals chua co goi dung thu rieng. Ban van co the trai nghiem goi Free truoc khi nang cap.",
  },
  {
    q: "Tôi có thể hủy đăng ký bất cứ lúc nào không?",
    a: "Có. Tài khoản sẽ quay về Free khi hết hạn gói hiện tại.",
  },
  {
    q: "Thanh toán như thế nào?",
    a: "GetGoals tao ma QR va link thanh toan de ban thanh toan nhanh. Sau khi giao dich duoc xac nhan, tai khoan se duoc kich hoat Pro.",
  },
  {
    q: "Có khuyến mãi cho sinh viên không?",
    a: "Thinh thoang se co uu dai theo chuong trinh. Ban hay theo doi thong bao moi nhat tren ung dung.",
  },
  {
    q: "Dữ liệu học tập có được bảo mật không?",
    a: "Có. Dữ liệu học tập được lưu trong hệ thống và không tự động chia sẻ cho bên thứ ba.",
  },
];

type BillingCycle = "monthly" | "quarterly" | "yearly";

const planMap: Record<
  BillingCycle,
  {
    planCode: "PRO_MONTHLY" | "PRO_QUARTERLY" | "PRO_YEARLY";
    planName: string;
    amount: number;
    subtitle: string;
  }
> = {
  monthly: {
    planCode: "PRO_MONTHLY",
    planName: "Pro tháng",
    amount: 99000,
    subtitle: "99.000đ / tháng",
  },
  quarterly: {
    planCode: "PRO_QUARTERLY",
    planName: "Pro quý",
    amount: 249000,
    subtitle: "249.000đ / 3 tháng",
  },
  yearly: {
    planCode: "PRO_YEARLY",
    planName: "Pro năm",
    amount: 899000,
    subtitle: "399.000đ / năm",
  },
};

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [showUpgradeSuccess, setShowUpgradeSuccess] = useState(false);
  const [userName, setUserName] = useState("");
  const [isPro, setIsPro] = useState(false);
  const [proExpiresAt, setProExpiresAt] = useState<string | null>(null);
  const [checkingSubscription, setCheckingSubscription] = useState(true);

  const currentPlan = useMemo(() => planMap[billingCycle], [billingCycle]);

  useEffect(() => {
    const user = getCurrentUser();
    setUserName(user?.name || "");

    let mounted = true;

    (async () => {
      try {
        const entitlements = await api.getEntitlements();
        if (!mounted) return;
        setIsPro(Boolean(entitlements.isPro));
        setProExpiresAt(entitlements.expiresAt || null);
      } catch {
        if (!mounted) return;
        setIsPro(false);
        setProExpiresAt(null);
      } finally {
        if (mounted) setCheckingSubscription(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const showSuccess = async () => {
      setShowUpgradeSuccess(true);

      try {
        const entitlements = await api.getEntitlements();
        setIsPro(Boolean(entitlements.isPro));
        setProExpiresAt(entitlements.expiresAt || null);
      } catch {}

      try {
        window.localStorage.removeItem("getgoals_pro_upgrade_success");
      } catch {}
    };

    const stored =
      typeof window !== "undefined"
        ? window.localStorage.getItem("getgoals_pro_upgrade_success")
        : null;

    if (stored) {
      void showSuccess();
    }

    const onUpgraded = () => {
      void showSuccess();
    };

    window.addEventListener("getgoals:pro-upgraded", onUpgraded);
    return () => window.removeEventListener("getgoals:pro-upgraded", onUpgraded);
  }, []);

  const formatExpiry = (value: string | null) => {
    if (!value) return "";
    const d = new Date(value);
    return d.toLocaleString("vi-VN");
  };

  return (
    <div className="min-h-screen bg-background">
      {showUpgradeSuccess && (
        <div className="fixed inset-x-0 top-4 z-[100] flex justify-center px-4">
          <div className="rounded-2xl border border-green-500/30 bg-green-500/10 px-5 py-4 shadow-lg backdrop-blur max-w-xl w-full">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <div className="font-semibold">Đã nâng cấp lên GetGoals Pro</div>
                  <div className="text-sm text-muted-foreground">
                    Tài khoản của bạn đã được kích hoạt Pro thành công.
                  </div>
                </div>
              </div>

              <div className="flex gap-2 shrink-0">
                <Button asChild size="sm">
                  <Link href="/dashboard">Thoát</Link>
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowUpgradeSuccess(false)}>
                  Đóng
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <nav className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="relative h-16">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 pl-4">
            <Button asChild variant="outline" size="sm" className="gap-2 rounded-xl">
              <Link href="/dashboard">
                <ArrowLeft className="h-4 w-4" />
                Thoát
              </Link>
            </Button>
          </div>

          <div className="container mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2 ml-24">
              <Link href="/" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <Target className="h-5 w-5 text-primary-foreground" />
                </div>
                <span className="font-bold text-xl">GetGoals</span>
              </Link>
            </div>

            <div className="flex items-center gap-4">
              {userName ? (
                <div className="text-sm text-muted-foreground">
                  Xin chào, <span className="font-medium text-foreground">{userName}</span>
                </div>
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="ghost">Đăng nhập</Button>
                  </Link>
                  <Link href="/register">
                    <Button>Đăng ký miễn phí</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <section className="relative overflow-hidden border-b bg-gradient-to-b from-primary/5 via-background to-background">
        <div className="container mx-auto px-4 pt-8 pb-12 md:pt-10 md:pb-14">
          <div className="max-w-3xl mx-auto text-center">
            <Badge className="mb-4 bg-primary/10 text-primary border-0">Bảng giá</Badge>
            <h1 className="text-4xl md:text-5xl font-bold mb-4 text-balance">
              Chọn gói phù hợp với bạn
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto text-balance">
              Thanh toan duoc xac nhan nhanh de kich hoat Pro cho tai khoan cua ban
            </p>

            {isPro && (
              <div className="mt-6 max-w-2xl mx-auto rounded-2xl border border-green-500/30 bg-green-500/10 p-4 text-left">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                  <div>
                    <div className="font-semibold text-green-700">Bạn đang là thành viên Pro</div>
                    <div className="text-sm text-muted-foreground">
                      Bạn không thể đăng ký thêm gói mới cho tới khi gói hiện tại hết hạn.
                    </div>
                    {proExpiresAt && (
                      <div className="text-sm mt-1">
                        Hết hạn vào: <strong>{formatExpiry(proExpiresAt)}</strong>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
              <button
                onClick={() => setBillingCycle("monthly")}
                className={`px-4 py-2 rounded-lg transition-all ${
                  billingCycle === "monthly"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted hover:bg-muted-foreground/20"
                }`}
              >
                Hàng tháng
              </button>

              <button
                onClick={() => setBillingCycle("quarterly")}
                className={`px-4 py-2 rounded-lg transition-all ${
                  billingCycle === "quarterly"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted hover:bg-muted-foreground/20"
                }`}
              >
                Hàng quý
              </button>

              <button
                onClick={() => setBillingCycle("yearly")}
                className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${
                  billingCycle === "yearly"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted hover:bg-muted-foreground/20"
                }`}
              >
                Hàng năm
                <Badge className="bg-green-500 text-white">Tốt nhất</Badge>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="pt-12 pb-20">
        <div className="container mx-auto px-4">
          <div className="grid gap-8 md:grid-cols-2 max-w-4xl mx-auto">
            <Card className="relative">
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-2xl">Free</CardTitle>
                <CardDescription>Dành cho người mới bắt đầu</CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <div className="text-center">
                  <span className="text-4xl font-bold">0đ</span>
                  <span className="text-muted-foreground">/tháng</span>
                </div>

                <Button variant="outline" className="w-full" size="lg" asChild>
                  <Link href="/register">Bắt đầu miễn phí</Link>
                </Button>

                <div className="space-y-3">
                  {freeFeatures.map((feature, i) => (
                    <div key={i} className="flex items-center gap-3">
                      {feature.included ? (
                        <Check className="h-5 w-5 text-green-500 shrink-0" />
                      ) : (
                        <X className="h-5 w-5 text-muted-foreground shrink-0" />
                      )}
                      <span className={feature.included ? "" : "text-muted-foreground"}>
                        {feature.text}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="relative border-2 border-primary shadow-lg">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <Badge className="bg-primary px-4 py-1 gap-1">
                  <Star className="h-3 w-3 fill-current" />
                  Phổ biến nhất
                </Badge>
              </div>

              <CardHeader className="text-center pb-2">
                <CardTitle className="text-2xl flex items-center justify-center gap-2">
                  <Crown className="h-6 w-6 text-yellow-500" />
                  Pro
                </CardTitle>
                <CardDescription>Dành cho người nghiêm túc luyện thi</CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <div className="text-center">
                  <span className="text-4xl font-bold">{currentPlan.amount.toLocaleString("vi-VN")}đ</span>
                  <p className="text-sm text-muted-foreground mt-2">{currentPlan.subtitle}</p>
                </div>

                {checkingSubscription ? (
                  <Button className="w-full" size="lg" disabled>
                    Đang kiểm tra gói...
                  </Button>
                ) : isPro ? (
                  <div className="space-y-3">
                    <Button className="w-full gap-2" size="lg" disabled>
                      <CheckCircle2 className="h-4 w-4" />
                      Bạn đang dùng Pro
                    </Button>
                    <Button asChild variant="outline" className="w-full">
                      <Link href="/dashboard">Về dashboard</Link>
                    </Button>
                  </div>
                ) : (
                  <Button className="w-full gap-2" size="lg" onClick={() => setUpgradeModalOpen(true)}>
                    <Zap className="h-4 w-4" />
                    Thanh toán {currentPlan.planName}
                  </Button>
                )}

                <p className="text-sm text-center text-muted-foreground">
                  {isPro
                    ? "Bạn cần chờ đến khi gói hiện tại hết hạn để đăng ký lại."
                    : "Tạo QR đúng theo gói bạn đang chọn"}
                </p>

                <div className="space-y-3">
                  {proFeatures.map((feature, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Check className="h-5 w-5 text-green-500 shrink-0" />
                      <span>{feature.text}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <UpgradeProModal
        open={upgradeModalOpen}
        onOpenChange={setUpgradeModalOpen}
        planCode={currentPlan.planCode}
        planName={currentPlan.planName}
        amount={currentPlan.amount}
      />

      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Tại sao chọn Pro?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Học TOEIC hiệu quả hơn với AI Coach và lộ trình cá nhân hóa
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3 max-w-5xl mx-auto">
            <Card className="text-center">
              <CardContent className="pt-6">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Brain className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">AI Coach 24/7</h3>
                <p className="text-sm text-muted-foreground">
                  Hỏi đáp bất cứ lúc nào, được giải thích chi tiết bằng tiếng Việt
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardContent className="pt-6">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Target className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Roadmap cá nhân hóa</h3>
                <p className="text-sm text-muted-foreground">
                  Lộ trình học được tạo riêng theo mục tiêu và thời gian của bạn
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardContent className="pt-6">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <BarChart3 className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Phân tích chi tiết</h3>
                <p className="text-sm text-muted-foreground">
                  Báo cáo tiến độ hàng tuần, phân tích điểm yếu để cải thiện
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Câu hỏi thường gặp</h2>
          </div>

          <div className="max-w-2xl mx-auto">
            <Accordion type="single" collapsible className="space-y-4">
              {faqs.map((faq, i) => (
                <AccordionItem key={i} value={`item-${i}`} className="bg-card rounded-xl border px-6">
                  <AccordionTrigger className="text-left hover:no-underline">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>
    </div>
  );
}
