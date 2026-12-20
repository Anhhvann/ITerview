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
3. Một số nguồn không có license rõ ràng hoặc chỉ cho phép dùng phi thương mại (xem mục 2).

## 2. Các nguồn đã tải

Có 24 nguồn, chia làm 3 đợt. Đợt 1 gồm 3 nguồn trong tài liệu tham khảo ban đầu. Đợt 2 bổ sung cho các vị trí còn thiếu (Data, Cloud/DevOps, An toàn thông tin, Frontend) và câu hành vi; nguồn được tìm trên GitHub theo số sao và chỉ chọn repo có license rõ ràng. Đợt 3 tập trung riêng cho An toàn thông tin vì sau đợt 2 vị trí này vẫn chỉ có khoảng 190 câu; đợt này có thêm các repo phổ biến không có license, chỉ giữ trên máy.

### Đợt 1: nguồn trong tài liệu tham khảo

| Mã nguồn | Nguồn | Revision | License | Nội dung | Số câu |
|---|---|---|---|---|---|
| `hf-ali-alkhars-interviews` | [ali-alkhars/interviews](https://huggingface.co/datasets/ali-alkhars/interviews) (Hugging Face) | `e888efb5bc91` | Không khai báo | 2.292 dòng `{input, response}`, chỉ có câu hỏi, không có đáp án hay cấp độ. README ghi nguồn gốc từ các repo GitHub (sudheerj, h5bp, in28minutes, arialdomartini…) và một dataset Kaggle. | 2.040 |
| `hf-aiman1234-interview-questions` | [Aiman1234/Interview-questions](https://huggingface.co/datasets/Aiman1234/Interview-questions) (Hugging Face) | `e91e970c0ea5` | Thẻ `other`, không ghi điều khoản | 496 dòng CSV về Java, có đáp án, cấp độ Easy/Medium, nhiều câu trùng. | 326 |
| `gh-ai-engineering-interview-questions` | [pallavi-shekhar/ai-engineering-interview-questions-company-wise](https://github.com/pallavi-shekhar/ai-engineering-interview-questions-company-wise) | `cfff35af7047` | Apache-2.0 | AI Engineering theo chủ đề (LLM, inference, RAG, agent, fine-tuning, evaluation, safety, system design, coding, behavioral) và theo công ty. | 598 |

### Đợt 2: bổ sung cho các vị trí còn thiếu

| Mã nguồn | Nguồn | Revision | License | Vị trí | Nội dung | Số câu |
|---|---|---|---|---|---|---|
| `gh-h5bp-frontend` | [h5bp/Front-end-Developer-Interview-Questions](https://github.com/h5bp/Front-end-Developer-Interview-Questions) | `df6ff7e66a42` | MIT | Frontend | HTML, CSS, JavaScript, network, performance, testing. Đây là một nguồn gốc của bộ ali-alkhars, nhưng có license rõ ràng. | 138 |
| `gh-trimstray-sysadmin` | [trimstray/test-your-sysadmin-skills](https://github.com/trimstray/test-your-sysadmin-skills) | `d566322e4f6a` | MIT | Cloud/DevOps, Bảo mật | Câu hỏi Linux, mạng, DevOps, bảo mật, **chia sẵn cấp Junior / Regular / Senior / Guru**. | 249 |
| `gh-chassing-linux-sysadmin` | [chassing/linux-sysadmin-interview-questions](https://github.com/chassing/linux-sysadmin-interview-questions) | `ebf25aaef387` | Unlicense (public domain) | Cloud/DevOps | Linux theo mức Simple / Medium / Hard / Expert, mạng, MySQL, DevOps. | 167 |
| `gh-kehoe-sre` | [michaelkkehoe/sre-interview](https://github.com/michaelkkehoe/sre-interview) | `fd7d256839dc` | MIT | Cloud/DevOps (SRE), Bảo mật | SRE: mạng, Linux theo subsystem, observability, incident response, system design. | 130 |
| `gh-rishiloyola-sre` | [rishiloyola/SRE-Interviews](https://github.com/rishiloyola/SRE-Interviews) | `f3902a01e557` | MIT | Cloud/DevOps (SRE) | Troubleshooting Linux, mạng, system design. Bỏ các mục chỉ là link LeetCode. | 23 |
| `gh-redteamcaptain-pentest` | [redteamcaptain/Pentesting-Interview-Questions](https://github.com/redteamcaptain/Pentesting-Interview-Questions) | `12fb04d403a9` | CC0-1.0 | An toàn thông tin | Mạng, DNS, network security, mật mã, web, red team. | 93 |
| `gh-kh4sh3i-pentest` | [kh4sh3i/Penetration-Testing-Interview-Questions](https://github.com/kh4sh3i/Penetration-Testing-Interview-Questions) | `c66576ebf16a` | CC0-1.0 | An toàn thông tin | Quy trình pentest, hạ tầng, kỹ thuật tấn công, lỗ hổng web, công cụ, tình huống. | 62 |
| `gh-infosec-behavioral` | [Infosecdecompress/Security_Interview_Questions](https://github.com/Infosecdecompress/Security_Interview_Questions) (chỉ `docs/behavioral.md`) | `19265933b0a6` | CC-BY-SA-4.0 | Hành vi | Câu hành vi theo nhóm năng lực (ownership, customer, bias for action…). Bỏ dòng ghi chú và câu nhắc riêng một công ty. | 80 |
| `gh-grigorev-data-science` | [alexeygrigorev/data-science-interviews](https://github.com/alexeygrigorev/data-science-interviews) | `919f44547ef5` | CC-BY-4.0 | AI, Data | Lý thuyết ML **có sẵn độ khó** (👶 dễ, ⭐ trung bình, 🚀 chuyên gia) và bài SQL. | 165 |
| `gh-datadriven-data-engineering` | [datadriven-io/data-engineering-interview-questions](https://github.com/datadriven-io/data-engineering-interview-questions) | `6df6e5778911` | CC-BY-SA-4.0 | Data | Bài SQL, Python, schema design, pipeline kèm độ khó, kỹ năng kiểm tra và "bẫy" hay gặp. | 32 |
| `gh-iamtodor-data-science` | [iamtodor/data-science-interview-questions-and-answers](https://github.com/iamtodor/data-science-interview-questions-and-answers) | `c754cac7c48e` | MIT | AI | Câu hỏi data science cơ bản. | 24 |
| `gh-obenner-data-engineering` | [OBenner/data-engineering-interview-questions](https://github.com/OBenner/data-engineering-interview-questions) | `8dd4159b8105` | **CC-BY-NC-SA-4.0 (chỉ phi thương mại)** | Data, Cloud | Hơn 2.000 câu Data Engineer theo công nghệ: SQL, Spark, Kafka, Airflow, dbt, warehouse, data modeling, data quality, AWS/GCP/Azure… | 2.769 |

### Đợt 3: bổ sung riêng cho An toàn thông tin

| Mã nguồn | Nguồn | Revision | License | Nội dung | Số câu |
|---|---|---|---|---|---|
| `hf-mariiazhiv-cybersecurity-qa` | [mariiazhiv/cybersecurity_qa](https://huggingface.co/datasets/mariiazhiv/cybersecurity_qa) (Hugging Face) | `be707cdf36fa` | Apache-2.0 | 502 cặp hỏi–đáp bảo mật (mạng, mật mã, web, AI security…), có đáp án tham khảo. | 470 |
| `gh-webbreacher-offensive` | [WebBreacher/offensiveinterview](https://github.com/WebBreacher/offensiveinterview) | `ebabee192d…` | CC-BY-SA-4.0 | Câu hỏi sàng lọc ứng viên pentest/red team: kiến thức, câu mở, tình huống. | 67 |
| `gh-pbnj-infosec` | [pbnj/infosec-interview-questions](https://github.com/pbnj/infosec-interview-questions) | `e71386e613…` | MIT | AppSec, kiến trúc, blue team, mật mã, forensics, incident response, mạng, red team, quản lý lỗ hổng. | 51 |
| `gh-0xlucipher-infosec` | [0xlucipher/Infosec-Interview](https://github.com/0xlucipher/Infosec-Interview) | `8a58390863…` | Unlicense | Câu hỏi bảo mật thông tin chung. | 26 |
| `gh-tadwhitaker-security` | [tadwhitaker/Security_Engineer_Interview_Questions](https://github.com/tadwhitaker/Security_Engineer_Interview_Questions) và [bản Architect/Principal](https://github.com/tadwhitaker/Security_Architect_and_Principal_Security_Engineer_Interview_Questions) | `ee4aa9b528…`, `4d644e4674…` | **Không có license** | Câu hỏi thật lấy từ Glassdoor cho Security Engineer và Security Architect / Principal. | 193 |
| `gh-jassics-security` | [jassics/security-interview-questions](https://github.com/jassics/security-interview-questions) | `a392cc9800…` | **Không có license** | Chia theo vai trò: AppSec, API, web, AWS/GCP, container, DevSecOps, SOC, GRC, AI security, tình huống Security Architect. | 259 |
| `gh-hadess-redteam` | [HadessCS/Red-team-Interview-Questions](https://github.com/HadessCS/Red-team-Interview-Questions) | `30c1c1aa55…` | **Không có license** | Red team: initial access, Windows, Active Directory, NTLM, malware… | 292 |
| `gh-securityprince-appsec` | [security-prince/Application-Security-Engineer-Interview-Questions](https://github.com/security-prince/Application-Security-Engineer-Interview-Questions) | `d9e195fbb5…` | **Không có license** | Câu hỏi phỏng vấn AppSec Engineer thực tế. | 36 |

Đợt 3 dùng một bộ tách câu hỏi Markdown dùng chung, vì mỗi repo trình bày một kiểu (danh sách đánh số, gạch đầu dòng, tiêu đề, chữ đậm, "Q."). Bộ tách chỉ giữ dòng kết thúc bằng `?` hoặc mở đầu bằng từ để hỏi; các dòng mệnh lệnh như "Implement…", "Compare…" thường là câu trả lời nên bị loại.

Đã xem nhưng **không dùng**:

| Repo | Lý do |
|---|---|
| bregman-arie/devops-exercises | License không chuẩn (NOASSERTION), không rõ quyền dùng lại |
| arialdomartini/Back-End-Developer-Interview-Questions | GPL-2.0; nội dung đã có trong bộ ali-alkhars |
| jassics/security-interview-questions, NotHarshhaa/DevOps-Interview-Questions | Không có license |
| jugaldb/faang-interview-prep | Chủ yếu là danh sách bài LeetCode theo công ty; Software đã đủ dữ liệu |
| Các tài liệu khác trong Infosecdecompress | Là ghi chú kiến thức, không phải câu hỏi |
| Rowden/CybersecurityQAA (Hugging Face) | Hỏi–đáp về chuẩn PCI DSS, không phải câu phỏng vấn |
| rezaduty/cybersecurity-qa-v2 và các bộ tương tự | Hàng triệu dòng sinh tự động, chất lượng không kiểm soát được |
| itrimble/Mock-Interview | Chủ yếu là mẹo phỏng vấn và câu hỏi dành cho nhà tuyển dụng |

### Tổng hợp theo vị trí

| Vị trí | Sau đợt 1 | Sau đợt 2 | Sau đợt 3 | Trong đó đưa lên Git |
|---|---|---|---|---|
| Software / Backend | ~1.360 | ~1.360 | 1.360 | 97 |
| Frontend | ~1.025 | ~1.160 | 1.161 | 136 |
| AI / ML | 467 | ~620 | 622 | 622 |
| Data | ~28 | ~2.670 | 2.670 | 74 |
| Cloud / DevOps | ~21 | ~755 | 755 | 534 |
| An toàn thông tin | ~17 | ~190 | **1.573** | 787 |
| Hành vi (dùng chung) | ~46 | ~135 | 149 | 125 |
| **Tổng** | 2.964 | ~6.900 | **8.290** | 2.375 |

**Hạn chế còn lại:**
- Phần lớn câu Data đến từ OBenner (license phi thương mại). Nếu sản phẩm thương mại hóa phải bỏ nguồn này; khi đó Data còn khoảng 100 câu.
- Khoảng một nửa câu An toàn thông tin (786 câu) đến từ repo không có license, chỉ dùng trên máy. Phần có license đưa lên Git vẫn có 787 câu.
- Toàn bộ dữ liệu là tiếng Anh; AI dịch và viết lại khi hỏi.
- Phần lớn câu không có cấp độ gốc nên cấp độ được suy luận (mục 3). Chỉ trimstray, chassing, Grigorev, datadriven và Aiman1234 có độ khó sẵn.

## 3. Xử lý dữ liệu

Có 2 script (cộng file [`scripts/seed-parsers.ts`](../scripts/seed-parsers.ts) chứa parser cho từng nguồn đợt 2), chạy được lại bất cứ lúc nào:

```powershell
npx tsx scripts/fetch-datasets.ts
```

[`scripts/fetch-datasets.ts`](../scripts/fetch-datasets.ts) tải file theo revision cố định vào `data/external/<mã nguồn>/` và ghi `MANIFEST.json`. Với repo GitHub, script lấy revision bằng `git ls-remote` (không bị giới hạn lượt gọi API), tải tarball của đúng commit đó và chỉ giữ file dữ liệu (Markdown, JSON, CSV, license). Không có file nào được chạy.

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
   - GitHub AI Engineering: AI, riêng phần Coding thì vào Software.
   - Đợt 2: theo repo và mục (bảng ở mục 2). Ví dụ trimstray: mục "Cyber Security" vào An toàn thông tin, còn lại vào Cloud/DevOps; Grigorev: time series, clustering, recommender vào Data, còn lại vào AI; OBenner: kubernetes, AWS, GCP, Azure, observability vào Cloud, còn lại vào Data.
   - Câu nào khớp mẫu câu hành vi ("Tell me about a time…", "How did you handle…") thì vào nhóm hành vi dùng chung, bất kể nguồn.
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
   | trimstray: Junior / Regular / Senior / Guru Sysadmin | Intern–Junior / Junior–Middle / Middle–Senior / Senior |
   | chassing: Simple / Medium / Hard / Expert | Intern–Fresher / Fresher–Junior / Junior–Middle / Middle–Senior |
   | Grigorev: 👶 / ⭐ / 🚀 | Intern–Junior / Junior–Middle / Middle–Senior |
   | datadriven: Easy / Medium / Hard; schema và pipeline | Fresher–Junior / Junior–Middle / Middle–Senior |
   | Nguồn không có cấp độ: câu hỏi nhớ kiến thức ("What is…", "Name…") | Intern–Junior |
   | Nguồn không có cấp độ: câu thiết kế, trade-off, scale, chiến lược | Junior–Senior |
   | Nguồn không có cấp độ: còn lại | Fresher–Middle |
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
- **An toàn thông tin, Middle:** hạt giống "What tools would you use to inspect network packets?" (kh4sh3i). AI nâng lên mức Middle: phân tích lưu lượng bất thường trên server production mà không được dừng dịch vụ, phân biệt lưu lượng hợp lệ với dấu hiệu tấn công.

## 5. Cái gì được đưa lên Git

| Đường dẫn | Lên Git? | Lý do |
|---|---|---|
| `data/external/MANIFEST.json` | Có | Ghi nhận nguồn, revision, license và hash của cả 24 nguồn |
| `data/external/gh-*/` và `data/seeds/gh-*.json`, trừ OBenner | Có | License (Apache-2.0, MIT, Unlicense, CC0, CC-BY, CC-BY-SA) cho phép phân phối lại khi giữ ghi công. File license gốc nằm cùng thư mục. Dữ liệu dẫn xuất từ nguồn CC-BY-SA giữ cùng license. |
| `data/external/hf-*/`, `data/seeds/hf-*.json` | **Không** (`.gitignore`) | Không có license rõ ràng |
| `data/external/gh-obenner-*/`, `data/seeds/gh-obenner-*.json` | **Không** (`.gitignore`) | CC-BY-NC-SA: chỉ dùng phi thương mại; không phân phối lại trong repo công khai cho chắc |
| tadwhitaker, jassics, HadessCS, security-prince (`data/external/gh-…/`, `data/seeds/gh-….json`) | **Không** (`.gitignore`) | Không có license |
| `hf-mariiazhiv-cybersecurity-qa` | Có (mở lại bằng `!` trong `.gitignore`) | Apache-2.0, dù tên bắt đầu bằng `hf-` |

Máy mới clone repo chỉ có phần đưa lên Git. Để có đủ dữ liệu, chạy 2 lệnh ở mục 3.

## 6. Những gợi ý chưa làm

Tài liệu tham khảo ban đầu còn gợi ý một số hướng mà dự án chưa triển khai:

- **Mô hình speech-to-speech** (Gemini Live, OpenAI Realtime): cần API trả phí hoặc giới hạn miễn phí. Hiện sản phẩm dùng nhận dạng giọng của trình duyệt; đọc giọng dùng ElevenLabs hoặc Azure nếu có key, không có key thì dùng giọng của trình duyệt.
- **STT/TTS tự host** (Whisper, VieNeu-TTS): cần máy có GPU hoặc CPU mạnh để chạy.
- **Dữ liệu cặp (JD, CV, câu hỏi đào sâu, câu trả lời đạt/chưa đạt)** để fine-tune: chưa có nguồn mở phù hợp cho tiếng Việt. Hiện câu hỏi đào sâu được sinh trực tiếp từ JD, CV và câu trả lời trong buổi.
- **Rubric STAR riêng cho câu hành vi:** đã có khoảng 135 câu hành vi làm hạt giống, nhưng việc chấm vẫn dùng rubric chung của buổi phỏng vấn.
