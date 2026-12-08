# IntervAI

Luyện phỏng vấn IT với người phỏng vấn AI: phỏng vấn bằng giọng nói hoặc gõ chữ, chấm CV chuẩn ATS, ngân hàng câu hỏi, lộ trình học và luyện code. Next.js 15, React 19, Tailwind 4, TypeScript.

## Chạy thử

```bash
npm install
npm run dev
```

Tạo `.env.local` ở thư mục gốc với khóa của nhà cung cấp LLM tương thích OpenAI (không commit file này). Không có khóa, ứng dụng vẫn mở được nhưng các tính năng gọi AI sẽ báo lỗi và gợi ý thử lại.

## Các trang

| Đường dẫn | Nội dung |
|---|---|
| `/` | Trang giới thiệu |
| `/dashboard` | Tổng quan điểm, tiến bộ, việc nên làm |
| `/interview` | Thiết lập phỏng vấn (kiểm tra micro, tiếp tục buổi đang dở) |
| `/interview/[id]` | Phòng phỏng vấn |
| `/interview/[id]/report` | Báo cáo sau buổi |
| `/history` | Lịch sử, lọc, xóa, so sánh 2 buổi |
| `/cv-analyzer`, `/cv-analyzer/[id]` | Chấm CV và báo cáo |
| `/questions` | Ngân hàng câu hỏi (lọc, đánh dấu, ghi chú) |
| `/roadmaps`, `/roadmaps/[track]` | Lộ trình học |
| `/practice` | Quiz và coding (chạy trong Web Worker, tự dừng sau 3 giây) |
| `/settings` | Hồ sơ, cấu hình AI, giọng nói, xuất và xóa dữ liệu |

## Kiểm thử

```bash
npx tsc --noEmit
npx tsx --tsconfig tsconfig.json scripts/ai-core-selftest.ts
npx tsx --tsconfig tsconfig.json scripts/ui-insights-selftest.ts
npx tsx --tsconfig tsconfig.json scripts/cv-ui-selftest.ts
npx tsx --tsconfig tsconfig.json scripts/room-machine-selftest.ts
```

## Dữ liệu và riêng tư

Báo cáo, CV, tiến độ, ghi chú và buổi phỏng vấn đang dở chỉ lưu trong `localStorage` của trình duyệt. Nội dung câu trả lời và CV được gửi tới nhà cung cấp LLM đã cấu hình để tạo câu hỏi và chấm điểm. Có thể xuất hoặc xóa toàn bộ dữ liệu ở `/settings`.

Giọng đọc của người phỏng vấn mặc định dùng giọng có sẵn của trình duyệt. Nếu máy thiếu giọng tiếng Việt, đặt `AZURE_SPEECH_KEY` và `AZURE_SPEECH_REGION` (ví dụ `southeastasia`) trong `.env.local` để dùng giọng `vi-VN-HoaiMyNeural` của Azure Speech qua `/api/v1/tts`. Hoặc đặt `ELEVENLABS_API_KEY` (tùy chọn `ELEVENLABS_VOICE_ID`) để dùng ElevenLabs; gói miễn phí khoảng 10.000 ký tự mỗi tháng.

Nhận dạng giọng nói dùng Web Speech API nên cần Chrome hoặc Edge; trình duyệt khác dùng chế độ gõ chữ.
