import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function PaymentCancelPage() {
  return (
    <div className="min-h-screen grid place-items-center bg-background px-4">
      <Card className="max-w-lg rounded-3xl">
        <CardHeader>
          <CardTitle>Thanh toán đã bị huỷ</CardTitle>
          <CardDescription>Ban da dung giao dich nay.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">Bạn có thể quay lại modal thanh toán để tạo mã mới.</p>
          <Button asChild className="w-full" variant="outline">
            <Link href="/pricing">Quay lại bảng giá</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
