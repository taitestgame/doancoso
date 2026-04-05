"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Target,
  LayoutDashboard,
  BookOpen,
  FileText,
  BarChart3,
  Settings,
  Search,
  Bell,
  Menu,
  ChevronRight,
  LogOut,
  User,
  Crown,
  Headphones,
  Zap,
  Loader2,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  clearCurrentUser,
  getAuthSession,
  getCurrentUser,
  getUserInitials,
  setAuthSession,
  syncOnboardingFromUser,
  type LocalSessionUser,
} from "@/lib/session";

const navigation = [
  { name: "Tổng quan", href: "/dashboard", icon: LayoutDashboard },
  { name: "Placement Test", href: "/placement-test", icon: Target },
  { name: "Luyện tập", href: "/practice", icon: BookOpen },
  { name: "Mock Test", href: "/mock-test", icon: FileText },
  { name: "Tiến độ", href: "/progress", icon: BarChart3 },
  { name: "Cài đặt", href: "/settings", icon: Settings },
];

function SidebarContent({ pathname }: { pathname: string }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-sidebar-border px-5 py-5">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary">
            <Target className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-semibold tracking-tight text-sidebar-foreground">
            GetGoals
          </span>
        </Link>
      </div>

      <ScrollArea className="flex-1 py-5">
        <nav className="space-y-2 px-4">
          {navigation.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-medium transition-colors ${
                  isActive
                    ? "bg-sidebar-accent text-sidebar-primary"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                }`}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-7 px-4">
          <p className="mb-3 px-4 text-xs font-medium uppercase tracking-wide text-sidebar-foreground/50">
            Học nhanh
          </p>

          <div className="space-y-2">
            <Link
              href="/practice?type=listening"
              className="flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
            >
              <Headphones className="h-5 w-5 shrink-0" />
              <span>Listening</span>
            </Link>

            <Link
              href="/practice?type=reading"
              className="flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
            >
              <BookOpen className="h-5 w-5 shrink-0" />
              <span>Reading</span>
            </Link>

            <Link
              href="/mock-test"
              className="flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
            >
              <Zap className="h-5 w-5 shrink-0" />
              <span>Mini Test</span>
            </Link>
          </div>
        </div>
      </ScrollArea>

      <div className="border-t border-sidebar-border p-4">
        <Link
          href="/pricing"
          className="block rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 to-primary/5 p-4"
        >
          <div className="mb-1 flex items-center gap-2 text-sm font-medium text-primary">
            <Crown className="h-4 w-4" />
            Nâng cấp Pro
          </div>
          <p className="text-xs leading-relaxed text-sidebar-foreground/60">
            Mo them tinh nang hoc tap nang cao va trai nghiem khong gioi han.
          </p>
        </Link>
      </div>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<LocalSessionUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      const localUser = getCurrentUser();
      if (!localUser) {
        setCheckingAuth(false);
        router.replace("/login");
        return;
      }

      setUser(localUser);

      try {
        const freshUser = await api.me();
        if (cancelled) return;

        const currentSession = getAuthSession();
        if (currentSession?.token) {
          setAuthSession({ token: currentSession.token, user: freshUser });
        }

        syncOnboardingFromUser(freshUser);
        setUser(freshUser);

        if (!freshUser.onboardingCompleted) {
          setCheckingAuth(false);
          router.replace("/onboarding");
          return;
        }
      } catch {
        clearCurrentUser();
        router.replace("/login");
        return;
      } finally {
        if (!cancelled) setCheckingAuth(false);
      }
    };

    void hydrate();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const greetingName = useMemo(() => user?.name || "GetGoals", [user]);
  const greetingPlan = useMemo(
    () => (user?.plan || "free").toUpperCase(),
    [user],
  );
  const avatarUrl = useMemo(() => user?.avatarUrl || "", [user]);

  const handleLogout = () => {
    clearCurrentUser();
    router.replace("/");
  };

  if (checkingAuth) {
    return (
      <div className="grid min-h-screen place-items-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <SidebarContent pathname={pathname} />
      </aside>

      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar p-0">
          <SidebarContent pathname={pathname} />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
          <div className="flex h-[72px] items-center justify-between px-5 lg:px-7">
            <div className="flex items-center gap-4">
              <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 rounded-2xl lg:hidden"
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
              </Sheet>

              <div className="relative hidden md:block">
                <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Tìm kiếm bài học, câu hỏi..."
                  className="h-11 w-72 rounded-2xl border-border bg-muted/50 pl-11 text-[15px]"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                className="relative h-11 w-11 rounded-2xl"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-primary" />
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="flex h-11 items-center gap-3 rounded-2xl px-3"
                  >
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={avatarUrl} alt={greetingName} />
                      <AvatarFallback className="bg-primary text-sm text-primary-foreground">
                        {getUserInitials(greetingName)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="hidden text-left md:block">
                      <p className="text-sm font-medium leading-none text-foreground">
                        {greetingName}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {greetingPlan} PLAN
                      </p>
                    </div>

                    <ChevronRight className="hidden h-4 w-4 text-muted-foreground md:block" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" className="w-56 rounded-2xl">
                  <DropdownMenuLabel>Tài khoản của tôi</DropdownMenuLabel>
                  <DropdownMenuSeparator />

                  <DropdownMenuItem asChild>
                    <Link
                      href="/settings"
                      className="flex cursor-pointer items-center"
                    >
                      <User className="mr-2 h-4 w-4" />
                      Hồ sơ
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem asChild>
                    <Link
                      href="/pricing"
                      className="flex cursor-pointer items-center"
                    >
                      <Crown className="mr-2 h-4 w-4" />
                      Nâng cấp Pro
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    className="cursor-pointer text-destructive"
                    onClick={handleLogout}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Đăng xuất
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
