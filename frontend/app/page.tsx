"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Target,
  Brain,
  BarChart3,
  Headphones,
  BookOpen,
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Users,
  Award,
  MessageSquare,
} from "lucide-react";

const features = [
  {
    icon: Target,
    title: "Bài kiểm tra chẩn đoán",
    description:
      "Đánh giá trình độ hiện tại và xác định điểm yếu cần cải thiện chỉ trong 15 phút.",
  },
  {
    icon: Brain,
    title: "Lộ trình cá nhân hóa",
    description:
      "AI tạo kế hoạch học tập riêng dựa trên mục tiêu điểm số và thời gian bạn có.",
  },
  {
    icon: BookOpen,
    title: "Luyện tập theo kỹ năng",
    description:
      "Hàng nghìn câu hỏi được phân loại theo kỹ năng và Part TOEIC chi tiết.",
  },
  {
    icon: Headphones,
    title: "Mock Test chuẩn format",
    description:
      "Đề thi thử Full Test và Mini Test mô phỏng 100% kỳ thi thực tế.",
  },
  {
    icon: Sparkles,
    title: "AI Coach giải thích",
    description:
      "Trợ lý AI phân tích lỗi sai, giải thích chi tiết và gợi ý cách cải thiện.",
  },
  {
    icon: BarChart3,
    title: "Theo dõi tiến độ",
    description:
      "Biểu đồ trực quan, báo cáo tuần và phân tích xu hướng điểm số.",
  },
];

const testimonials = [
  {
    name: "Nguyễn Minh Anh",
    role: "Sinh viên Đại học Ngoại thương",
    content:
      "Từ 550 lên 850 TOEIC chỉ trong 3 tháng! Lộ trình của GetGoals giúp mình tập trung đúng điểm yếu.",
    score: "850",
    avatar: "/students/minh-anh.jpg",
  },
  {
    name: "Trần Văn Hùng",
    role: "Nhân viên IT",
    content:
      "AI Coach giải thích rất chi tiết, giống như có gia sư riêng 24/7. Tiết kiệm rất nhiều thời gian.",
    score: "920",
    avatar: "/students/hoai-nam.jpg",
  },
  {
    name: "Lê Thị Hương",
    role: "Kế toán tại Big4",
    content:
      "Mock test chuẩn format thật, làm quen áp lực thi thật. Điểm thi thực tế đúng như dự đoán.",
    score: "780",
    avatar: "/students/thu-trang.jpg",
  },
];

const stats = [
  { value: "50,000+", label: "Học viên đang học" },
  { value: "150+", label: "Điểm tăng trung bình" },
  { value: "98%", label: "Hài lòng với kết quả" },
  { value: "4.9/5", label: "Đánh giá từ học viên" },
];

const faqs = [
  {
    question: "GetGoals có phù hợp với người mới bắt đầu không?",
    answer:
      "Hoàn toàn phù hợp! Bài kiểm tra chẩn đoán sẽ xác định trình độ của bạn và tạo lộ trình học phù hợp từ cơ bản đến nâng cao.",
  },
  {
    question: "Tôi cần học bao lâu để tăng 100 điểm?",
    answer:
      "Tùy thuộc vào thời gian học hàng ngày, trung bình học viên tăng 100 điểm sau 6-8 tuần học đều đặn 1-2 giờ/ngày.",
  },
  {
    question: "AI Coach hoạt động như thế nào?",
    answer:
      "AI Coach phân tích câu trả lời của bạn, giải thích lỗi sai chi tiết, và gợi ý phương pháp cải thiện dựa trên mẫu lỗi của bạn.",
  },
  {
    question: "Gói Pro có những gì khác gói Free?",
    answer:
      "Gói Pro bao gồm: lộ trình cá nhân hóa theo deadline, practice không giới hạn, AI Chat hỗ trợ tức thì, mock test đầy đủ với phân tích chi tiết.",
  },
  {
    question: "Tôi có thể hủy gói Pro bất cứ lúc nào không?",
    answer:
      "Có, bạn có thể hủy bất cứ lúc nào. Gói sẽ còn hiệu lực đến hết chu kỳ thanh toán hiện tại.",
  },
];

export default function LandingPage() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const nextTestimonial = () => {
    setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
  };

  const prevTestimonial = () => {
    setCurrentTestimonial(
      (prev) => (prev - 1 + testimonials.length) % testimonials.length,
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? "bg-background/95 backdrop-blur-md shadow-sm border-b border-border"
            : "bg-transparent"
        }`}
      >
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16 lg:h-20">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Target className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-semibold text-xl text-foreground">
                GetGoals
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-8">
              <Link
                href="#features"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Tính năng
              </Link>
              <Link
                href="#testimonials"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Đánh giá
              </Link>
              <Link
                href="#pricing"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Bảng giá
              </Link>
              <Link
                href="#faq"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                FAQ
              </Link>
            </nav>

            <div className="hidden lg:flex items-center gap-3">
              <Button variant="ghost" asChild>
                <Link href="/login">Đăng nhập</Link>
              </Button>
              <Button asChild>
                <Link href="/register">Bắt đầu miễn phí</Link>
              </Button>
            </div>

            <button
              className="lg:hidden p-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-background border-t border-border">
            <nav className="container mx-auto px-4 py-4 flex flex-col gap-4">
              <Link
                href="#features"
                className="text-muted-foreground hover:text-foreground py-2"
                onClick={() => setMobileMenuOpen(false)}
              >
                Tính năng
              </Link>
              <Link
                href="#testimonials"
                className="text-muted-foreground hover:text-foreground py-2"
                onClick={() => setMobileMenuOpen(false)}
              >
                Đánh giá
              </Link>
              <Link
                href="#pricing"
                className="text-muted-foreground hover:text-foreground py-2"
                onClick={() => setMobileMenuOpen(false)}
              >
                Bảng giá
              </Link>
              <Link
                href="#faq"
                className="text-muted-foreground hover:text-foreground py-2"
                onClick={() => setMobileMenuOpen(false)}
              >
                FAQ
              </Link>

              <div className="flex flex-col gap-2 pt-4 border-t border-border">
                <Button variant="outline" asChild className="w-full">
                  <Link href="/login">Đăng nhập</Link>
                </Button>
                <Button asChild className="w-full">
                  <Link href="/register">Bắt đầu miễn phí</Link>
                </Button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-32 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-accent via-background to-background" />
        <div className="container mx-auto px-4 relative">
          <div className="max-w-4xl mx-auto text-center">
            <Badge variant="secondary" className="mb-6 px-4 py-1.5">
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Nền tảng luyện thi TOEIC #1 Việt Nam
            </Badge>

            <h1 className="text-4xl lg:text-6xl font-bold text-foreground leading-tight mb-6 text-balance">
              Chinh phục TOEIC với{" "}
              <span className="text-primary">lộ trình thông minh</span>
            </h1>

            <p className="text-lg lg:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed text-pretty">
              Bài kiểm tra chẩn đoán, lộ trình cá nhân hóa, AI Coach hỗ trợ 24/7
              và hàng nghìn bài luyện tập giúp bạn đạt mục tiêu điểm số nhanh
              nhất.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" className="w-full sm:w-auto px-8" asChild>
                <Link href="/register">
                  Bắt đầu miễn phí
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>

              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto px-8 bg-white border-border text-foreground transition-colors duration-200 hover:bg-[#A6C8FF] hover:border-[#A6C8FF] hover:text-foreground"
                asChild
              >
                <Link href="/dashboard">Làm bài chẩn đoán</Link>
              </Button>
            </div>

            <p className="mt-4 text-sm text-muted-foreground">
              Không cần thẻ tín dụng • Dùng thử miễn phí 7 ngày
            </p>
          </div>

          <div className="mt-16 lg:mt-24 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl lg:text-4xl font-bold text-primary mb-1">
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="py-20 lg:py-32 bg-card scroll-mt-24">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <Badge variant="secondary" className="mb-4">
              Tính năng nổi bật
            </Badge>
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4 text-balance">
              Mọi thứ bạn cần để đạt điểm TOEIC mục tiêu
            </h2>
            <p className="text-muted-foreground text-lg">
              Hệ thống học tập toàn diện được thiết kế bởi chuyên gia TOEIC và
              công nghệ AI tiên tiến.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {features.map((feature, index) => (
              <Card
                key={index}
                className="bg-background border-border hover:shadow-lg transition-shadow rounded-2xl"
              >
                <CardContent className="p-6 lg:p-8">
                  <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center mb-4 shadow-sm">
                    <feature.icon
                      className="w-6 h-6 text-white"
                      strokeWidth={2.6}
                      absoluteStrokeWidth
                    />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <Badge variant="secondary" className="mb-4">
              Quy trình học
            </Badge>
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4 text-balance">
              4 bước đơn giản để đạt mục tiêu
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                step: 1,
                icon: Target,
                title: "Kiểm tra trình độ",
                desc: "Làm bài chẩn đoán 15 phút",
              },
              {
                step: 2,
                icon: Brain,
                title: "Nhận lộ trình",
                desc: "AI tạo kế hoạch riêng cho bạn",
              },
              {
                step: 3,
                icon: BookOpen,
                title: "Luyện tập hàng ngày",
                desc: "Học theo lộ trình & AI Coach",
              },
              {
                step: 4,
                icon: Award,
                title: "Đạt mục tiêu",
                desc: "Thi thử & chinh phục TOEIC",
              },
            ].map((item, index) => (
              <div key={index} className="text-center">
                <div className="relative inline-flex mb-4">
                  <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center shadow-md">
                    <item.icon
                      className="w-8 h-8 text-white"
                      strokeWidth={2.75}
                      absoluteStrokeWidth
                    />
                  </div>

                  <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-semibold flex items-center justify-center">
                    {item.step}
                  </div>
                </div>

                <h3 className="font-semibold text-foreground mb-1">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="testimonials"
        className="py-20 lg:py-32 bg-card scroll-mt-24"
      >
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge variant="secondary" className="mb-4">
              Đánh giá từ học viên
            </Badge>
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4 text-balance">
              Hàng nghìn học viên đã thành công
            </h2>
          </div>

          <div className="max-w-3xl mx-auto">
            <Card className="bg-background border-border rounded-2xl overflow-hidden">
              <CardContent className="p-8 lg:p-12">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 rounded-full overflow-hidden bg-accent shrink-0 ring-2 ring-primary/10">
                    <img
                      src={testimonials[currentTestimonial].avatar}
                      alt={testimonials[currentTestimonial].name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div>
                    <div className="font-semibold text-foreground">
                      {testimonials[currentTestimonial].name}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {testimonials[currentTestimonial].role}
                    </div>
                  </div>

                  <Badge className="ml-auto bg-primary/10 text-primary hover:bg-primary/20">
                    {testimonials[currentTestimonial].score} điểm
                  </Badge>
                </div>

                <p className="text-lg text-foreground leading-relaxed mb-8">
                  &ldquo;{testimonials[currentTestimonial].content}&rdquo;
                </p>

                <div className="flex items-center justify-between">
                  <div className="flex gap-2">
                    {testimonials.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentTestimonial(index)}
                        className={`w-2 h-2 rounded-full transition-colors ${
                          index === currentTestimonial
                            ? "bg-primary"
                            : "bg-border"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={prevTestimonial}
                      className="rounded-full"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={nextTestimonial}
                      className="rounded-full"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section id="pricing" className="py-20 lg:py-32 scroll-mt-28">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <Card className="bg-primary text-primary-foreground rounded-2xl overflow-hidden">
              <CardContent className="p-8 lg:p-12">
                <div className="flex flex-col lg:flex-row items-center gap-8">
                  <div className="flex-1 text-center lg:text-left">
                    <h2 className="text-2xl lg:text-3xl font-bold mb-4 text-balance">
                      Sẵn sàng chinh phục TOEIC?
                    </h2>
                    <p className="text-primary-foreground/80 mb-6">
                      Bắt đầu với gói Free hoặc nâng cấp Pro để mở khóa toàn bộ
                      tính năng AI Coach và lộ trình cá nhân hóa.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                      <Button variant="secondary" size="lg" asChild>
                        <Link href="#pricing">
                          Xem bảng giá
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Link>
                      </Button>

                      <Button
                        variant="outline"
                        size="lg"
                        className="bg-transparent border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10"
                        asChild
                      >
                        <Link href="/register">Dùng thử miễn phí</Link>
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <div className="text-4xl lg:text-5xl font-bold">Free</div>
                      <div className="text-primary-foreground/70 text-sm">
                        Mãi mãi
                      </div>
                    </div>

                    <div className="text-primary-foreground/30 text-2xl">/</div>

                    <div className="text-center">
                      <div className="text-4xl lg:text-5xl font-bold">199K</div>
                      <div className="text-primary-foreground/70 text-sm">
                        VNĐ/tháng
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section id="faq" className="py-20 lg:py-32 bg-card scroll-mt-24">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge variant="secondary" className="mb-4">
              FAQ
            </Badge>
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4 text-balance">
              Câu hỏi thường gặp
            </h2>
          </div>

          <div className="max-w-2xl mx-auto">
            <Accordion type="single" collapsible className="space-y-4">
              {faqs.map((faq, index) => (
                <AccordionItem
                  key={index}
                  value={`item-${index}`}
                  className="bg-background border border-border rounded-xl px-6"
                >
                  <AccordionTrigger className="text-left text-foreground hover:no-underline py-4">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pb-4">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4 text-balance">
            Bắt đầu hành trình chinh phục TOEIC ngay hôm nay
          </h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
            Hàng nghìn học viên đã đạt mục tiêu. Bạn sẽ là người tiếp theo?
          </p>
          <Button size="lg" className="px-8" asChild>
            <Link href="/register">
              Bắt đầu miễn phí
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-border bg-card py-12 lg:py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
            <div className="col-span-2 lg:col-span-1">
              <Link href="/" className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <Target className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="font-semibold text-xl text-foreground">
                  GetGoals
                </span>
              </Link>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Nền tảng luyện thi TOEIC thông minh với AI Coach và lộ trình cá
                nhân hóa.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-foreground mb-4">Sản phẩm</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link
                    href="/placement-test"
                    className="hover:text-foreground transition-colors"
                  >
                    Bài chẩn đoán
                  </Link>
                </li>
                <li>
                  <Link
                    href="/practice"
                    className="hover:text-foreground transition-colors"
                  >
                    Luyện tập
                  </Link>
                </li>
                <li>
                  <Link
                    href="/mock-test"
                    className="hover:text-foreground transition-colors"
                  >
                    Mock Test
                  </Link>
                </li>
                <li>
                  <Link
                    href="#pricing"
                    className="hover:text-foreground transition-colors"
                  >
                    Bảng giá
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-foreground mb-4">Hỗ trợ</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link
                    href="#"
                    className="hover:text-foreground transition-colors"
                  >
                    Trung tâm trợ giúp
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="hover:text-foreground transition-colors"
                  >
                    Liên hệ
                  </Link>
                </li>
                <li>
                  <Link
                    href="#faq"
                    className="hover:text-foreground transition-colors"
                  >
                    FAQ
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-foreground mb-4">Pháp lý</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link
                    href="#"
                    className="hover:text-foreground transition-colors"
                  >
                    Điều khoản sử dụng
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="hover:text-foreground transition-colors"
                  >
                    Chính sách bảo mật
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-border pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              © 2024 GetGoals. Mọi quyền được bảo lưu.
            </p>

            <div className="flex items-center gap-4">
              <Link
                href="#"
                className="text-muted-foreground hover:text-foreground"
              >
                <MessageSquare className="w-5 h-5" />
              </Link>
              <Link
                href="#"
                className="text-muted-foreground hover:text-foreground"
              >
                <Users className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}