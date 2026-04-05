import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Bảng giá - GetGoals",
  description: "Chọn gói học phù hợp với bạn. Bắt đầu miễn phí hoặc nâng cấp Pro để mở khóa toàn bộ tính năng học TOEIC thông minh.",
}

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
