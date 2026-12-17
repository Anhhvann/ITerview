# IntervAI

Luyện phỏng vấn IT với người phỏng vấn AI: phỏng vấn bằng giọng nói hoặc gõ chữ, chấm CV chuẩn ATS, ngân hàng câu hỏi, lộ trình học và luyện code. Next.js 15, React 19, Tailwind 4, TypeScript.

## Chạy thử

Yêu cầu Node.js 22.13+ hoặc Node.js 24 và npm. Ứng dụng dùng SQLite tích hợp trong Node.js cho phiên phỏng vấn.

```bash
npm ci
npm run dev
```

Mở `http://localhost:3000/interview`. Tạo `.env.local` ở thư mục gốc để cấu hình một nhà cung cấp AI.

| Cấu hình | Mục đích |
|---|---|
| `OPENAI_API_KEY`, `GEMINI_API_KEY` hoặc `GROQ_API_KEY` | Chọn một nhà cung cấp có khóa |
| `AI_GATEWAY_BASE_URL`, `AI_GATEWAY_API_KEY`, `AI_GATEWAY_MODEL` | Gateway tương thích OpenAI, model có thể cấu hình |
| `LOCAL_LLM_BASE_URL`, `LOCAL_LLM_MODEL` | Máy chủ tương thích OpenAI, ví dụ Ollama với đường dẫn `/v1` |
| `INTERVIEW_DB_PATH` | Tùy chọn, mặc định `.data/interviews.sqlite`. Khi triển khai, trỏ đến ổ bền vững có quyền ghi. |

Có thể chạy `npm run build` rồi `npm start` để kiểm tra bản production. Khi chưa cấu hình LLM, phòng phỏng vấn mới dùng câu hỏi từ khung năng lực và báo thiếu dữ liệu chấm điểm ở những lượt tương ứng.

Dùng máy chủ Ollama dùng chung (không cần key): đặt `LOCAL_LLM_BASE_URL=http://154.66.198.247:11434/v1` và `LOCAL_LLM_MODEL=qwen3-coder:30b` trong `.env.local`, hoặc nhập cùng hai giá trị trong Cài đặt → AI (nhà cung cấp "local", để trống key).

Trên máy Windows đã có bản AI cục bộ của ITerview, chạy `npm run ai:local` để khởi động lại mô hình sau khi khởi động Windows. Trong `.env.local`, cấu hình `LOCAL_LLM_BASE_URL=http://127.0.0.1:18080/v1` và `LOCAL_LLM_MODEL=iterview-qwen3-4b`. Mô hình và bộ chạy nằm trong `%LOCALAPPDATA%\ITerview\local-ai`.

Nếu một phiên đã kết thúc trong lúc AI chưa hoạt động, mở báo cáo và bấm **Chấm lại lượt còn thiếu**. Ứng dụng sẽ cập nhật các lượt đủ dữ liệu ngay trong báo cáo đã lưu.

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
npm run lint
npm run typecheck
npm test
npm run build
```

## Dữ liệu và riêng tư

Báo cáo, CV gốc, tiến độ và ghi chú lưu tại trình duyệt. Phiên phỏng vấn mới lưu câu hỏi, câu trả lời đã lọc liên hệ phổ biến, hồ sơ CV đã chuẩn hóa và đánh giá từng lượt trong SQLite. Trình duyệt giữ mã truy cập phiên để khôi phục sau khi tải lại. Máy chủ tự tạo schema khi nhận yêu cầu đầu tiên. Phiên đang dở hết hạn sau 7 ngày kể từ lượt cuối. Báo cáo chờ trình duyệt lưu có thời hạn một giờ và sẽ được yêu cầu xóa sớm khi trình duyệt lưu thành công. Việc dọn phiên hết hạn diễn ra khi API được sử dụng.

Pipeline CV gửi văn bản đã lọc mẫu liên hệ phổ biến tới nhà cung cấp đã cấu hình để phân tích. Mỗi lượt phỏng vấn chỉ gửi câu hiện tại, phần ngữ cảnh gần đây, các dẫn chứng đã chọn và CV/JD rút gọn khi phù hợp. Dùng HTTPS và giới hạn quyền truy cập thư mục dữ liệu khi triển khai. Có thể xuất hoặc xóa dữ liệu ở `/settings`.

Xem [báo cáo nâng cấp AI Interview](docs/interview-upgrade.md) để biết luồng xử lý, migration, phạm vi kiểm thử và ví dụ hội thoại.

Giọng đọc của người phỏng vấn mặc định dùng giọng có sẵn của trình duyệt. Nếu máy thiếu giọng tiếng Việt, đặt `AZURE_SPEECH_KEY` và `AZURE_SPEECH_REGION` (ví dụ `southeastasia`) trong `.env.local` để dùng giọng `vi-VN-HoaiMyNeural` của Azure Speech qua `/api/v1/tts`. Hoặc đặt `ELEVENLABS_API_KEY` (tùy chọn `ELEVENLABS_VOICE_ID`) để dùng ElevenLabs; gói miễn phí khoảng 10.000 ký tự mỗi tháng.

Nhận dạng giọng nói dùng Web Speech API nên cần Chrome hoặc Edge; trình duyệt khác dùng chế độ gõ chữ.
