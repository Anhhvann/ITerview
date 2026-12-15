# Báo cáo nâng cấp AI Interview

## Nguyên nhân và kiến trúc

| Luồng | Trước nâng cấp | Sau nâng cấp |
|---|---|---|
| CV | PDF được nối theo dòng. Bộ trích xuất dự án nhận mọi dòng có từ như “project”, “system” hoặc “API”. Trình chấm AI chấp nhận tên xuất hiện nguyên văn, kể cả tiêu đề mục. | Dùng tọa độ chữ để khôi phục thứ tự đọc PDF, phân đoạn mục, trích xuất ngữ nghĩa và kiểm tra từng claim với dòng nguồn. Hồ sơ phiên lưu dữ kiện đã xác minh theo cấu trúc và độ tin cậy. |
| Phỏng vấn | Phòng gửi lại toàn bộ lịch sử từ trình duyệt. Bộ chấm dùng câu chính trong kế hoạch ngay cả khi ứng viên đang trả lời câu đào sâu. | Bộ điều phối lưu câu thực tế, rubric tương ứng, đánh giá từng lượt và quyết định hội thoại. LLM nhận ngữ cảnh có giới hạn. Mã ứng dụng kiểm soát thời lượng, thứ tự chủ đề, mức khó và số lượt đào sâu. |
| Phạm vi kiến thức | Ngân hàng câu hỏi Việt là nguồn chính. Các câu tiếng Anh chủ yếu là câu mẫu chung. | Thêm 36 nhóm chủ đề thuộc sáu hướng Software/Backend, Frontend/Fullstack, Cybersecurity, Data, Cloud/DevOps và AI/ML. Mỗi nhóm có kiến thức cốt lõi và nâng cao, tình huống, xử lý sự cố, câu gợi mở, rubric và ngộ nhận. Có lộ trình độ khó Intern đến Senior cho cả hai ngôn ngữ. |
| Chế độ và bộ nhớ | Loại buổi, độ áp lực và giọng nói đã có. Trạng thái đang dở nằm trong một khóa trình duyệt. | Chọn phản hồi Luyện tập hoặc Mô phỏng độc lập với phạm vi. Phạm vi mới CV và chuyên môn xen kẽ hai loại câu. Phiên giữ hồ sơ, câu đã hỏi, bằng chứng, đính chính và thời lượng trong SQLite. |
| Báo cáo và tiến bộ | Báo cáo chấm lại transcript bằng một lần gọi riêng, nối câu với ngân hàng theo độ trùng từ. | Báo cáo tạo từ đánh giá đã lưu, có điểm theo tiêu chí và nhóm, dẫn chứng, lý do chấm, câu tham khảo, lộ trình và đề xuất cho buổi sau. Các câu đã gợi ý và câu tự trả lời có trạng thái riêng. Lịch sử so sánh được nhóm đã có điểm giữa hai phiên cùng hướng và cấp độ. |
| Giọng nói | Web Speech chuyển lời nói thành văn bản. Trình duyệt đọc câu hỏi, máy chủ có thể hỗ trợ Azure hoặc ElevenLabs. | Giữ giọng đọc hiện có, chặn kết quả STT cuối bị gửi lặp, tách callback nhận dạng cũ khỏi lượt hiện tại, tăng khoảng chờ mặc định và hủy yêu cầu TTS máy chủ khi ngắt lời. |

Một phiên mới bắt đầu tại `/interview`. Trình duyệt dùng API `/api/v1/interview/session` để bắt đầu, gửi câu trả lời, đọc trạng thái, kết thúc hoặc bỏ phiên. API xác thực bằng mã ngẫu nhiên riêng từng phiên. SQLite giữ khóa có thời hạn trong khi xử lý và kiểm tra mã câu trả lời để phát lại kết quả hiện tại khi trình duyệt gửi lại. Sau khi lưu báo cáo ở trình duyệt, trình duyệt yêu cầu xóa bản phiên trên máy chủ. Các API cũ vẫn phục vụ phiên đã lưu trước bản nâng cấp.

Mỗi lượt kỹ thuật dùng tối đa một yêu cầu đánh giá thông thường. Cùng kết quả JSON đó chứa phản hồi, hướng đào sâu, dẫn chứng và nội dung tham khảo. Khi model trả JSON lỗi, lời gọi có thể được thử lại trong ngân sách thời gian chung. Khi nhà cung cấp hết thời gian chờ, phiên vẫn đi tiếp với câu có sẵn. Báo cáo đánh dấu lượt chưa chấm và chỉ tính điểm trên dữ liệu được đánh giá.

## Tệp triển khai

| Nhóm | Tệp chính |
|---|---|
| CV | [Hồ sơ và kiểm định](../src/core/cv/profile.ts), [bố cục PDF](../src/core/cv/pdf-layout.ts), [đọc tệp](../src/core/cv/parser.ts), [pipeline ATS](../src/core/cv/pipeline.ts), [prompt ATS](../src/core/ai/prompts-v2.ts), [tab dẫn chứng](../src/features/cv-analyzer/report-tabs.tsx) |
| Điều phối | [Khung năng lực](../src/core/interview/competencies.ts), [kế hoạch câu hỏi](../src/core/interview/planner.ts), [điều phối hội thoại](../src/core/interview/orchestrator.ts), [API lượt tương thích](../src/app/api/v1/interview/turn/route.ts), [prompt tương thích](../src/core/ai/panel-prompt.ts), [LLM client](../src/core/ai/llm-client.ts), [kiểu dữ liệu](../src/types/index.ts), [cấu hình vị trí](../src/config/tracks.ts) |
| Phiên và dữ liệu | [API phiên](../src/app/api/v1/interview/session/route.ts), [SQLite](../src/core/interview/session-db.ts), [migration](../src/core/interview/session-migrations.ts), [lưu phiên ở trình duyệt](../src/core/interview/session-storage.ts), [App Store](../src/core/store/app-store.tsx), [.gitignore](../.gitignore) |
| Phòng phỏng vấn | [Thiết lập](../src/features/interview/InterviewSetupView.tsx), [phòng](../src/features/interview/InterviewRoomView.tsx), [hook điều phối](../src/features/interview/hooks/use-interview-room.ts), [state machine](../src/core/interview/room-machine.ts), [bản dịch](../src/core/i18n/messages-interview.ts), [STT](../src/core/voice/stt.ts), [TTS](../src/core/voice/server-tts.ts), [tùy chọn giọng nói](../src/core/voice/prefs.ts) |
| Báo cáo | [Tổng hợp](../src/core/interview/session-report.ts), [hiển thị](../src/features/interview/InterviewReportLoader.tsx), [lịch sử](../src/features/history/HistoryView.tsx), [dashboard](../src/features/dashboard/DashboardView.tsx), [số liệu dashboard](../src/features/dashboard/insights.ts) |
| Chạy và kiểm thử | [README](../README.md), [package.json](../package.json), [package-lock](../package-lock.json), [ESLint](../eslint.config.mjs), [kiểm thử AI Interview](../scripts/adaptive-interview-selftest.ts) |

## Database và cấu hình

Migration thêm bảng `interview_sessions` và chỉ mục thời hạn. Schema dùng `PRAGMA user_version` và được khởi tạo khi có yêu cầu đầu tiên. Token được lưu dưới dạng hash. Dữ liệu trước bản nâng cấp vẫn đọc từ trình duyệt theo định dạng cũ.

Biến mới tùy chọn duy nhất là `INTERVIEW_DB_PATH`. Mặc định database được tạo tại `.data/interviews.sqlite`. Chọn một nhà cung cấp bằng biến đã có, như `OPENAI_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, bộ `AI_GATEWAY_*` hoặc `LOCAL_LLM_*`. Đặt biến trong `.env.local`. Xem danh sách đầy đủ trong [README](../README.md).

Chạy `npm ci`, sau đó `npm run dev` và mở `http://localhost:3000/interview`. Dùng Node.js 22.13+ hoặc 24. Lệnh dev dùng Webpack để giữ font hiện tại sau khi gặp lỗi phân giải font ở Turbopack trên máy thử nghiệm.

## Kiểm thử và giới hạn

Phòng phỏng vấn có phần xem trước camera tùy chọn. Luồng hình chỉ gắn vào phần tử video trên trình duyệt và được dừng khi tắt camera hoặc rời phòng. Nút bỏ qua dùng API phiên hiện tại để lưu câu hỏi ở trạng thái chưa trả lời. Gợi ý trong chế độ luyện tập chỉ hướng dẫn cấu trúc trình bày.

Để đo độ trễ, thêm `?debug=1` vào URL phòng. `api` là thời gian chờ máy chủ trả lời và `to-voice` ước tính thời gian từ mốc kết thúc câu trả lời đến sự kiện bắt đầu phát giọng. Lượt tắt tiếng hoặc không phát được trả về `n/a`. Mốc phát là sự kiện trình duyệt, không phải phép đo âm thanh vật lý. Khi thử ở nhiều môi trường, cần báo riêng trung vị và phân vị 95 cho mỗi ngôn ngữ, chế độ giọng và cấu hình nhà cung cấp.

Luồng hiện tại dùng nhận dạng giọng nói của trình duyệt, API theo lượt và phát giọng khi có phản hồi. Mục tiêu 1,2 giây cần đo sau khi thử pipeline truyền luồng. LiveKit có hướng dẫn [phát hiện lượt nói và xử lý ngắt lời](https://docs.livekit.io/agents/logic/turns/). Khi chọn dịch vụ nhận dạng, đối chiếu [bảng ngôn ngữ theo từng mô hình Deepgram](https://developers.deepgram.com/docs/models-languages-overview) và thử bản ghi tiếng Việt thực tế.

Bộ kiểm thử bao gồm CV tiếng Việt, tiếng Anh và song ngữ, thiếu kinh nghiệm, chỉ có kỹ năng, tiêu đề mơ hồ, PDF hai cột và claim thiếu bằng chứng. Kịch bản hội thoại kiểm tra đáp đúng, đúng một phần, sai, không biết, quá ngắn, lạc đề, mâu thuẫn, hỏi lại, thử lại, đào sâu và chuyển chủ đề. Kiểm thử API kiểm tra timeout, JSON lỗi, phát lại theo mã câu trả lời, hai phiên độc lập, khôi phục và báo cáo.

Trình duyệt đã chạy luồng gõ chữ từ tạo phiên đến báo cáo, gồm tải lại giữa buổi. Kiểm thử tự động gọi một endpoint LLM nội bộ dành riêng cho test. Chất lượng trả lời của nhà cung cấp thật và thu/phát trên micro thật chưa được xác minh vì môi trường kiểm tra chưa cấu hình các dịch vụ đó.

PDF dạng ảnh cần OCR hoặc văn bản được dán. DOCX dùng thứ tự nội dung do Mammoth trả về, nên cột hoặc bảng trình bày phức tạp có thể cần người dùng kiểm tra. Chức năng khôi phục hiện gắn với trình duyệt và hồ sơ đang mở trên máy đó. Khi triển khai nhiều máy chủ với ổ cục bộ riêng, cần cấu hình mô hình lưu trữ phiên phù hợp.

## Ví dụ minh họa 11 lượt

Buổi phỏng vấn mô phỏng Backend Junior. Đoạn này minh họa kiểu tương tác sau nâng cấp.

| Lượt | Người nói | Nội dung |
|---|---|---|
| 1 | AI | Chào bạn, mình là Minh Anh. Bạn có thể giới thiệu ngắn gọn về hướng chuyên môn của mình không? |
| 2 | Ứng viên | Em tập trung vào backend. Trong một bài tập dùng MySQL, em có thử giảm thời gian truy vấn danh sách đơn hàng. |
| 3 | AI | Mình lấy ví dụ danh sách đơn hàng bạn vừa nhắc tới nhé. Khi truy vấn bắt đầu chậm, bạn kiểm tra gì trước? |
| 4 | Ứng viên | Em xem câu SQL và thường thử thêm index ở cột lọc. |
| 5 | AI | Cột lọc là một điểm để xem xét. Nếu bảng nhận nhiều lượt ghi, việc thêm index ảnh hưởng thế nào đến mỗi lần ghi? |
| 6 | Ứng viên | Em nghĩ cứ thêm nhiều index thì nhanh hơn, vì tìm kiếm nhanh hơn. |
| 7 | AI | Bạn đang nhìn từ phía đọc. Khi thêm một đơn hàng, database có phải cập nhật cả các index liên quan không? |
| 8 | Ứng viên | Có. Vậy em sẽ xem execution plan và đo lại cả truy vấn đọc lẫn độ trễ ghi trước khi quyết định. |
| 9 | AI | Mình chuyển sang cách đảm bảo một đơn hàng chỉ được tạo một lần. Nếu client gửi lại yêu cầu sau timeout, bạn kiểm chứng thế nào rằng hệ thống chỉ ghi một đơn? |
| 10 | Ứng viên | Em chạy thử hai request có cùng idempotency key, rồi kiểm tra cả phản hồi API lẫn số bản ghi thực tế. |
| 11 | AI | Bạn đã nêu được cách kiểm chứng từ phía API và cơ sở dữ liệu. Cảm ơn bạn đã tham gia. Bạn có thể kết thúc buổi phỏng vấn để xem đánh giá. |
