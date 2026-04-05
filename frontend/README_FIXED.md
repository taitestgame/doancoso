# GetGoals Frontend (đã rà soát)

## Các luồng đã nối backend thật
- Bài chẩn đoán: `/api/diagnostic/questions`, `/api/diagnostic/submit`
- Tiến độ: `/api/dashboard/*`, `/api/progress/log`
- AI tutor: `/api/chat`
- Thanh toán Pro: `/api/Payments/create-pro-order`, `/api/Payments/status/{orderCode}`

## Các luồng vẫn đang ở dạng mock/demo có ghi chú rõ
- Đăng ký tài khoản thật
- Quên mật khẩu thật
- Practice full backend
- Mock test full backend

## Env cần cấu hình
- `NEXT_PUBLIC_API_BASE_URL`

## Demo login
Backend hiện chưa có auth thật. FE dùng danh sách user demo từ `/api/users`.
