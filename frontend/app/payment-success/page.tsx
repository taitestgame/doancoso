import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen grid place-items-center bg-background px-4">
      <Card className="max-w-lg rounded-3xl">
        <CardHeader>
          <CardTitle>Thanh toán thành công</CardTitle>
          <CardDescription>Giao dich cua ban da duoc ghi nhan.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">Neu tai khoan chua cap nhat ngay, vui long dang nhap lai sau it phut de dong bo trang thai goi.</p>
          <Button asChild className="w-full">
            <Link href="/pricing">Quay lại bảng giá</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
