# Dữ liệu câu hỏi từ nguồn mở

Tài liệu này ghi lại các bộ dữ liệu bên ngoài mà dự án đã tải về, lý do chọn, cách xử lý và cách dùng trong sản phẩm. Dùng làm tư liệu cho báo cáo.

Ngày tải: 20/12/2026. Thông tin chính xác của từng file (revision, dung lượng, sha256) nằm trong [`data/external/MANIFEST.json`](../data/external/MANIFEST.json).

## 1. Hướng tiếp cận

Không có bộ dữ liệu "all-in-one" cho phỏng vấn IT đa vị trí, đa cấp độ, song ngữ. Vì vậy dự án dùng cách **dữ liệu hạt giống + sinh động**:

- **Hạt giống (seed):** câu hỏi từ các bộ dữ liệu mở, được chuẩn hóa về một schema chung, gắn vị trí, cấp độ và loại câu hỏi.
- **Sinh động:** AI viết câu hỏi mới cho từng buổi. Ngữ cảnh gồm vị trí, cấp độ, CV, JD, điểm yếu từ bài test và thang độ khó riêng của từng vị trí ([`level-ladder.ts`](../src/core/interview/level-ladder.ts)). Câu hạt giống chỉ là một ý tham khảo trong ngữ cảnh đó.

Ứng dụng **không bao giờ đọc nguyên văn câu hạt giống** cho ứng viên. Có 3 lý do:
1. Sản phẩm cấm câu hỏi hardcode.
2. Các bộ dữ liệu đều bằng tiếng Anh.
3. Hai bộ dữ liệu Hugging Face không có license rõ ràng (xem mục 2).

## 2. Các nguồn đã tải

| Mã nguồn | Nguồn | Revision | License | Nội dung | Số câu sau lọc |
|---|---|---|---|---|---|
| `hf-ali-alkhars-interviews` | [huggingface.co/datasets/ali-alkhars/interviews](https://huggingface.co/datasets/ali-alkhars/interviews) | `e888efb5bc91` | Không khai báo | 2.292 dòng `{input: yêu cầu của người dùng, response: câu hỏi}`. Chỉ có câu hỏi, không có đáp án, không có cấp độ. README ghi nguồn gốc từ các repo GitHub (sudheerj, h5bp, in28minutes, arialdomartini…) và một dataset Kaggle. | 2.040 |
| `hf-aiman1234-interview-questions` | [huggingface.co/datasets/Aiman1234/Interview-questions](https://huggingface.co/datasets/Aiman1234/Interview-questions) | `e91e970c0ea5` | Thẻ `other`, không ghi điều khoản | 496 dòng CSV, chỉ về Java, có đáp án, cấp độ Easy/Medium. Rất nhiều câu trùng nhau. | 326 |
| `gh-ai-engineering-interview-questions` | [github.com/pallavi-shekhar/ai-engineering-interview-questions-company-wise](https://github.com/pallavi-shekhar/ai-engineering-interview-questions-company-wise) | `cfff35af7047` | **Apache-2.0** | Câu hỏi AI Engineering theo chủ đề (LLM, inference, RAG, agent, fine-tuning, evaluation, safety, system design, coding, behavioral) và theo công ty. Một số câu có link đáp án. | 598 |

Tổng: **2.964 câu hạt giống**.

### Phân bố theo vị trí sau khi chuẩn hóa

| Vị trí | Số câu | Nguồn chính |
|---|---|---|
| Software / Backend | ~1.360 | ali-alkhars (Java, Back-end, chung), Aiman1234 (Java), GitHub (coding) |
| Frontend | ~1.025 | ali-alkhars (JavaScript, React, Vue, Angular, CSS) |
| AI / ML | 467 | GitHub AI Engineering |
| Data | ~28 | ali-alkhars (SQL, database) |
| Cloud / DevOps | ~21 | ali-alkhars (DevOps) |
| An toàn thông tin | ~17 | ali-alkhars (Security) |
| Hành vi (dùng chung) | ~46 | cả 3 nguồn |

**Hạn chế:** dữ liệu mở thiên về Software, Frontend và AI. Với Data, Cloud và An toàn thông tin, hạt giống rất ít, nên sản phẩm dựa chủ yếu vào phần sinh động theo thang độ khó.

## 3. Xử lý dữ liệu

Có 2 script, chạy được lại bất cứ lúc nào:

```powershell
npx tsx scripts/fetch-datasets.ts
```

[`scripts/fetch-datasets.ts`](../scripts/fetch-datasets.ts) tải file theo revision cố định vào `data/external/<mã nguồn>/` và ghi `MANIFEST.json`. Các file chỉ là dữ liệu (JSON, CSV, Markdown); không có file nào được chạy.

```powershell
npx tsx scripts/build-seed-questions.ts
```

[`scripts/build-seed-questions.ts`](../scripts/build-seed-questions.ts) chuẩn hóa dữ liệu thành `data/seeds/<mã nguồn>.json` theo schema [`SeedQuestion`](../src/core/seeds/types.ts):

```json
{
  "id": "aie-12",
  "source": "gh-ai-engineering-interview-questions",
  "track": "ai",
  "levels": ["Middle", "Senior"],
  "kind": "technical",
  "topic": "RAG and Retrieval",
  "question": "…",
  "answerUrl": "https://…",
  "company": "OpenAI"
}
```

Các bước xử lý:

1. **Làm sạch:** bỏ markdown (`**`, backtick, link), gộp khoảng trắng.
2. **Khử trùng lặp:** so khớp sau khi bỏ dấu câu và chữ hoa. Aiman1234 giảm từ 496 còn 326 câu.
3. **Bỏ dòng không phải câu hỏi:** một số dòng của ali-alkhars chứa câu trả lời ("A database index speeds up…"). Chỉ giữ dòng kết thúc bằng `?` hoặc mở đầu bằng từ để hỏi hay động từ yêu cầu (what, how, explain, design…).
4. **Gán vị trí (track):**
   - ali-alkhars: theo nhóm trong cột `input` (JavaScript, React… → Frontend; DevOps → Cloud; Security → An toàn thông tin). Nhóm chung như "Prepare me for an interview" được phân loại theo từ khóa trong câu hỏi.
   - Aiman1234: Software.
   - GitHub: AI, riêng phần Coding thì vào Software.
5. **Gán cấp độ:** các nguồn không có cấp độ theo chuẩn Intern–Senior, nên được suy ra theo quy tắc:

   | Nguồn và loại câu | Cấp độ gán |
   |---|---|
   | ali-alkhars: kiến thức | Intern–Junior |
   | ali-alkhars: Back-end | Junior–Senior |
   | ali-alkhars: System Design | Middle–Senior |
   | Aiman1234: Easy | Intern–Fresher |
   | Aiman1234: Medium | Junior–Middle |
   | Aiman1234: tình huống "You are…" | Middle–Senior |
   | GitHub: phần lớn | Middle–Senior |
   | GitHub: ML fundamentals | Junior–Senior |
   | Câu hành vi | mọi cấp |

6. **Gán loại (kind):** technical, scenario, behavioral, system_design, coding.

## 4. Cách dùng trong sản phẩm

Bộ nạp [`src/core/seeds/seed-bank.ts`](../src/core/seeds/seed-bank.ts) chạy phía server. Nó đọc `data/seeds/*.json`, lọc theo vị trí và cấp độ, xáo trộn, rồi ưu tiên mỗi chủ đề một câu để tránh lặp. Nếu thiếu file seed, ứng dụng vẫn chạy bình thường bằng phần sinh động.

| Chỗ dùng | Cách dùng |
|---|---|
| Bài test đầu vào và ngân hàng câu hỏi (`/api/v1/questions/generate`) | Lấy 4 câu hạt giống cùng vị trí và cấp độ, đưa vào prompt như "ý tham khảo, phải viết lại, chỉnh đúng chuẩn cấp độ". |
| Phòng phỏng vấn (`/api/v1/interview/session`) | Khi tạo phiên, server chọn (số câu + 4) hạt giống và lưu vào `config.seedIdeas`. Client không gửi được trường này vì `sanitizeInterviewConfig` loại bỏ nó. Mỗi câu chính, người phỏng vấn AI nhận một hạt giống làm `inspiration`. Nếu có điểm yếu từ bài test thì điểm yếu được ưu tiên hơn. |

Ví dụ chạy thật qua Netmind (Qwen3.8-27B):
- **Hạt giống hợp role:** "What is an ontology in the Palantir sense, and why put LLM agents on top of one…" (AI, Middle). AI viết lại thành câu tiếng Việt về thiết kế ontology layer cho hệ RAG nội bộ.
- **Hạt giống lệch role:** "What are the advantages of auto boxing?" (Java) trong buổi Backend Junior. AI bỏ qua và hỏi theo thang độ khó của vị trí.

## 5. Cái gì được đưa lên Git

| Đường dẫn | Lên Git? | Lý do |
|---|---|---|
| `data/external/MANIFEST.json` | Có | Ghi nhận nguồn, revision và hash |
| `data/external/gh-ai-engineering-interview-questions/` (gồm `LICENSE`) | Có | Apache-2.0 cho phép phân phối lại khi giữ license |
| `data/seeds/gh-ai-engineering-interview-questions.json` | Có | Dữ liệu dẫn xuất từ nguồn Apache-2.0 |
| `data/external/hf-*/` và `data/seeds/hf-*.json` | **Không** (`.gitignore`) | Không có license rõ ràng, nên không phân phối lại trong repo công khai. Mỗi máy tự tải bằng 2 script ở mục 3. |

## 6. Những gợi ý chưa làm

Tài liệu tham khảo ban đầu còn gợi ý một số hướng mà dự án chưa triển khai:

- **Mô hình speech-to-speech** (Gemini Live, OpenAI Realtime): cần API trả phí hoặc giới hạn miễn phí. Hiện sản phẩm dùng nhận dạng giọng của trình duyệt; đọc giọng dùng ElevenLabs hoặc Azure nếu có key, không có key thì dùng giọng của trình duyệt.
- **STT/TTS tự host** (Whisper, VieNeu-TTS): cần máy có GPU hoặc CPU mạnh để chạy.
- **Dữ liệu cặp (JD, CV, câu hỏi đào sâu, câu trả lời đạt/chưa đạt)** để fine-tune: chưa có nguồn mở phù hợp cho tiếng Việt. Hiện câu hỏi đào sâu được sinh trực tiếp từ JD, CV và câu trả lời trong buổi.
- **Bộ khoảng 100 câu hành vi theo STAR:** hạt giống hành vi hiện chỉ có khoảng 46 câu.
