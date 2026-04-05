import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "vietnamese"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: "GetGoals - Nền tảng luyện thi TOEIC thông minh",
  description:
    "Chinh phục TOEIC với lộ trình cá nhân hóa, AI Coach, và hàng nghìn bài luyện tập chất lượng cao.",
  keywords: [
    "TOEIC",
    "luyện thi TOEIC",
    "học tiếng Anh",
    "TOEIC online",
    "AI tutor",
  ],
};

export const viewport: Viewport = {
  themeColor: "#10b981",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="font-sans antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
