import { BankQuestion } from "@/types";
import { EXTRA_QUESTIONS } from "./questions-extra";
import { MCQ_EXPANSION } from "./questions-mcq";
import githubSnapshot from "./questions-github.json";
import aiSeed from "./questions-ai-seed.json";

export const GITHUB_SNAPSHOT_META = {
  syncedAt: githubSnapshot.syncedAt,
  repos: githubSnapshot.repos,
  count: githubSnapshot.count,
};

const GITHUB_QUESTIONS = githubSnapshot.questions as BankQuestion[];

const BASE_QUESTIONS: BankQuestion[] = [
  // --- SOFTWARE / BACKEND ---
  {
    id: "q-sw-1",
    track: "software",
    level: "Intern",
    kind: "mcq",
    tags: ["HTTP", "REST API", "Security"],
    question: "Sự khác biệt chính xác nhất giữa HTTP Status Code 401 và 403 là gì?",
    options: [
      "401 là lỗi server, 403 là lỗi không tìm thấy tài nguyên",
      "401 là chưa xác thực danh tính (Unauthenticated), 403 là đã xác thực nhưng không đủ quyền truy cập (Forbidden)",
      "401 là quá hạn thời gian, 403 là gửi quá nhiều request",
      "401 chỉ dùng cho GET, 403 chỉ dùng cho POST",
    ],
    correctOptionIndex: 1,
    sampleAnswer: "401 Unauthorized nghĩa là client chưa cung cấp thông tin xác thực hợp lệ; 403 Forbidden nghĩa là server biết bạn là ai nhưng bạn không có quyền thực hiện hành động đó.",
    explanation: "Dù tên chuẩn HTTP của 401 là 'Unauthorized', về bản chất nó kiểm tra Authentication (xác thực), còn 403 kiểm tra Authorization (phân quyền).",
    keyPoints: ["Authentication vs Authorization", "401 yêu cầu đăng nhập lại", "403 không giải quyết bằng cách đăng nhập lại"],
    topic: "HTTP & REST API",
    followups: ["Khi nào nên trả 404 thay vì 403 để tránh lộ thông tin tài nguyên?", "API Gateway xử lý 401 như thế nào khi Access Token hết hạn?"],
    commonMistakes: ["Nhầm 401 là không đủ quyền do tên gọi 'Unauthorized'", "Không phân biệt lỗi token hết hạn với lỗi thiếu quyền RBAC"],
    sources: ["MDN Web Docs — HTTP Response Status Codes", "RFC 9110"],
  },
  {
    id: "q-sw-2",
    track: "software",
    level: "Junior",
    kind: "scenario",
    tags: ["Database", "Performance", "Indexing"],
    question: "Một bảng `orders` có 20 triệu bản ghi và query lọc theo `(user_id, created_at DESC)` đang mất 3 giây. Bạn sẽ tối ưu như thế nào?",
    sampleAnswer: "Đầu tiên chạy EXPLAIN ANALYZE để xác định có bị Sequential Scan hay không. Tạo Composite Index `(user_id, created_at DESC)` theo đúng thứ tự lọc và sắp xếp. Chuyển phân trang từ OFFSET sang Cursor/Keyset pagination và cân nhắc cache Redis cho các truy vấn nóng.",
    explanation: "Composite index tuân theo quy tắc Leftmost Prefix giúp DB vừa lọc theo user_id vừa tận dụng thứ tự sắp xếp của B-Tree mà không cần bước Sort tốn kém.",
    keyPoints: ["EXPLAIN ANALYZE", "Composite Index (user_id, created_at DESC)", "Keyset Pagination", "Tránh SELECT *"],
    topic: "Database Performance",
    followups: ["Nếu truy vấn chỉ lọc theo `created_at` mà không có `user_id`, composite index này có dùng được không?", "Trade-off khi thêm quá nhiều index lên bảng ghi nhiều là gì?"],
    commonMistakes: ["Đề xuất tạo index mà không kiểm tra EXPLAIN ANALYZE trước", "Quên ảnh hưởng của index lên tốc độ INSERT/UPDATE"],
    sources: ["PostgreSQL Official Docs — Multicolumn Indexes"],
  },
  {
    id: "q-sw-3",
    track: "software",
    level: "Middle",
    kind: "technical",
    tags: ["Concurrency", "Database", "Transaction"],
    question: "Deadlock trong Database xảy ra khi nào và bạn làm gì để phòng tránh trong ứng dụng Backend?",
    sampleAnswer: "Deadlock xảy ra khi 2 transaction giữ lock tài nguyên của nhau và cùng chờ nhau giải phóng (ví dụ T1 khóa row A chờ row B, T2 khóa row B chờ row A). Cách phòng tránh: luôn truy cập/khóa bảng và bản ghi theo cùng một thứ tự cố định, giữ transaction ngắn nhất có thể, chọn mức Isolation phù hợp và cài đặt cơ chế retry có backoff.",
    explanation: "Database thường tự phát hiện deadlock và rollback 1 transaction, nhưng ứng dụng cần thiết kế thứ tự khóa nhất quán để giảm thiểu tỷ lệ xảy ra.",
    keyPoints: ["Circular wait", "Thứ tự khóa nhất quán", "Giữ transaction ngắn", "Retry với exponential backoff"],
  },

  // --- FRONTEND ---
  {
    id: "q-fe-1",
    track: "frontend",
    level: "Fresher",
    kind: "mcq",
    tags: ["JavaScript", "Event Loop"],
    question: "Trong JavaScript, thứ tự thực thi ưu tiên giữa Synchronous code, Promise.then (Microtask) và setTimeout (Macrotask) là gì?",
    options: [
      "Synchronous → setTimeout → Promise.then",
      "Promise.then → Synchronous → setTimeout",
      "Synchronous → Promise.then (Microtask) → setTimeout (Macrotask)",
      "Thực thi ngẫu nhiên tùy vào trình duyệt",
    ],
    correctOptionIndex: 2,
    sampleAnswer: "Call Stack chạy hết code đồng bộ trước, sau đó xả toàn bộ Microtask Queue (Promise.then, queueMicrotask), rồi mới lấy 1 tác vụ từ Macrotask Queue (setTimeout, setInterval).",
    explanation: "Hiểu rõ Event Loop giúp giải thích được các bug bất đồng bộ và tối ưu phản hồi UI.",
    keyPoints: ["Call Stack", "Microtask Queue ưu tiên hơn Macrotask Queue", "Browser render giữa các macrotask"],
  },
  {
    id: "q-fe-2",
    track: "frontend",
    level: "Junior",
    kind: "technical",
    tags: ["Next.js", "Performance", "React"],
    question: "So sánh CSR, SSR và React Server Components (RSC). Khi nào bạn chọn từng loại?",
    sampleAnswer: "CSR render tại trình duyệt, hợp cho dashboard tương tác cao sau đăng nhập. SSR render HTML trên server mỗi request, tốt cho SEO và nội dung thay đổi liên tục. RSC chạy hoàn toàn trên server, không gửi JS bundle của component đó xuống client, giúp giảm bundle size và truy cập DB/API trực tiếp an toàn.",
    explanation: "Kết hợp RSC cho khung dữ liệu tĩnh/fetch backend và Client Component cho các phần tương tác (form, chart, voice) là best practice của Next.js App Router.",
    keyPoints: ["SEO & TTFB", "Bundle size reduction với RSC", "Hydration cost"],
  },

  // --- CYBERSECURITY ---
  {
    id: "q-cy-1",
    track: "cyber",
    level: "Intern",
    kind: "mcq",
    tags: ["OWASP", "SQLi", "Web Security"],
    question: "Biện pháp hiệu quả nhất để phòng chống lỗ hổng SQL Injection là gì?",
    options: [
      "Ẩn thông báo lỗi SQL trên giao diện người dùng",
      "Dùng Regex để xóa từ khóa SELECT, DROP, UNION",
      "Sử dụng Parameterized Queries (Prepared Statements)",
      "Mã hóa mật khẩu bằng Base64 trước khi lưu",
    ],
    correctOptionIndex: 2,
    sampleAnswer: "Parameterized Queries tách biệt hoàn toàn cấu trúc câu lệnh SQL với dữ liệu đầu vào của người dùng, khiến dữ liệu không bao giờ bị hiểu nhầm thành lệnh SQL.",
    explanation: "Lọc từ khóa (blacklist) rất dễ bị bypass bằng comment, encoding hoặc thay đổi chữ hoa/thường.",
    keyPoints: ["Tách biệt Code và Data", "Prepared Statements / ORM an toàn", "Principle of Least Privilege cho DB user"],
    topic: "OWASP Top 10",
    followups: ["ORM có đảm bảo 100% không bị SQL Injection không? Cho ví dụ ngoại lệ.", "Làm sao xử lý trường hợp cần truyền động tên cột vào mệnh đề ORDER BY?"],
    commonMistakes: ["Chỉ dựa vào WAF hoặc regex blacklist để chặn SQLi", "Quên phân quyền tối thiểu cho tài khoản kết nối DB"],
    sources: ["OWASP Cheat Sheet Series — SQL Injection Prevention"],
  },
  {
    id: "q-cy-2",
    track: "cyber",
    level: "Junior",
    kind: "scenario",
    tags: ["SOC", "Incident Response", "Network"],
    question: "Hệ thống WAF ghi nhận hàng nghìn request nghi ngờ SSRF nhắm vào URL `http://169.254.169.254/latest/meta-data/`. Kẻ tấn công đang cố làm gì và bạn khắc phục thế nào?",
    sampleAnswer: "Kẻ tấn công đang khai thác SSRF để đánh cắp IAM Role credentials tạm thời từ dịch vụ AWS EC2 Instance Metadata (IMDSv1). Khắc phục ngay: nâng cấp lên IMDSv2 (yêu cầu PUT token header), chặn IP private/link-local ở tầng ứng dụng sau khi resolve DNS, và thu hồi/xoay vòng IAM credentials nghi bị lộ.",
    explanation: "169.254.169.254 là địa chỉ metadata kinh điển trên AWS/GCP/Azure — mục tiêu hàng đầu khi khai thác SSRF trên Cloud.",
    keyPoints: ["AWS IMDSv1 vs IMDSv2", "Credential Rotation", "DNS Rebinding & Allowlist"],
  },

  // --- DATA ---
  {
    id: "q-da-1",
    track: "data",
    level: "Fresher",
    kind: "mcq",
    tags: ["SQL", "Window Functions"],
    question: "Nếu 2 bản ghi có cùng điểm số cao nhất (100, 100, 90), hàm `DENSE_RANK()` sẽ trả về thứ hạng nào?",
    options: [
      "1, 2, 3",
      "1, 1, 3",
      "1, 1, 2",
      "2, 2, 3",
    ],
    correctOptionIndex: 2,
    sampleAnswer: "`ROW_NUMBER()` trả 1, 2, 3; `RANK()` trả 1, 1, 3 (nhảy cóc); còn `DENSE_RANK()` trả 1, 1, 2 (không nhảy cóc thứ hạng).",
    explanation: "Phân biệt 3 hàm xếp hạng này là câu hỏi kinh điển cho vị trí Data Analyst và Data Engineer.",
    keyPoints: ["ROW_NUMBER không trùng", "RANK nhảy bậc", "DENSE_RANK liên tục"],
  },
  {
    id: "q-da-2",
    track: "data",
    level: "Junior",
    kind: "technical",
    tags: ["ETL", "Data Warehouse", "Data Quality"],
    question: "Sự khác nhau giữa ETL và ELT là gì? Tại sao các hệ thống Modern Data Stack hiện nay chuộng ELT hơn?",
    sampleAnswer: "ETL biến đổi dữ liệu ở máy chủ trung gian trước khi nạp vào kho dữ liệu. ELT nạp thẳng dữ liệu thô (raw) vào Cloud Data Warehouse (BigQuery, Snowflake) rồi mới transform bằng SQL/dbt. ELT phổ biến hơn nhờ năng lực tính toán mở rộng mạnh mẽ của Cloud DWH, giữ được raw data để tái xử lý khi nghiệp vụ thay đổi và rút ngắn thời gian đưa dữ liệu vào phân tích.",
    explanation: "Tuy nhiên với dữ liệu nhạy cảm (PII), vẫn cần bước masking/lọc trước khi đẩy lên kho chung.",
    keyPoints: ["Compute scalability của Cloud DWH", "Lưu trữ Raw Layer", "dbt & SQL transformation", "Lưu ý bảo mật PII"],
  },

  // --- CLOUD / DEVOPS ---
  {
    id: "q-cl-1",
    track: "cloud",
    level: "Fresher",
    kind: "mcq",
    tags: ["Kubernetes", "DevOps"],
    question: "Trong Kubernetes, probe nào quyết định việc tạm ngưng gửi traffic từ Service vào một Pod đang bận khởi tạo?",
    options: [
      "Liveness Probe",
      "Readiness Probe",
      "Network Probe",
      "Autoscaling Probe",
    ],
    correctOptionIndex: 1,
    sampleAnswer: "Readiness Probe kiểm tra xem container đã sẵn sàng nhận traffic chưa. Nếu thất bại, Kubernetes gỡ IP của Pod khỏi Endpoints của Service mà không restart container.",
    explanation: "Ngược lại, nếu Liveness Probe thất bại, Kubelet sẽ kill và restart container đó.",
    keyPoints: ["Readiness = Traffic routing", "Liveness = Container restart", "Startup = Khởi động chậm"],
  },
  {
    id: "q-cl-2",
    track: "cloud",
    level: "Middle",
    kind: "scenario",
    tags: ["Cloud", "Architecture", "Availability"],
    question: "Một dịch vụ web đang chạy trên 1 máy chủ đơn lẻ bị sập vào giờ cao điểm flash sale. Bạn đề xuất kiến trúc Cloud tối thiểu nào để đạt High Availability?",
    sampleAnswer: "Đặt ứng dụng stateless trong Auto Scaling Group chạy trên ít nhất 2 Availability Zones phía sau Application Load Balancer. Tách dữ liệu tĩnh lên CDN/Object Storage, dùng Managed Database có Multi-AZ standby và Redis Cluster để giảm tải DB. Bổ sung health check và giám sát Prometheus/CloudWatch.",
    explanation: "Nguyên tắc cốt lõi là loại bỏ Single Point of Failure (SPOF) ở mọi tầng: Compute, Network, Cache và Database.",
    keyPoints: ["Stateless App", "Multi-AZ & Load Balancer", "Auto Scaling", "Managed DB + Cache + CDN"],
  },

  // --- AI / ML ---
  {
    id: "q-ai-1",
    track: "ai",
    level: "Intern",
    kind: "mcq",
    tags: ["Machine Learning", "Metrics"],
    question: "Trong bài toán phát hiện ung thư (bỏ sót ca bệnh rất nguy hiểm), chỉ số nào cần được ưu tiên tối ưu hàng đầu?",
    options: [
      "Accuracy",
      "Recall (Sensitivity)",
      "R-Squared",
      "Mean Absolute Error",
    ],
    correctOptionIndex: 1,
    sampleAnswer: "Recall = TP / (TP + FN). Tối ưu Recall giúp giảm thiểu False Negative (bỏ sót người thực sự mắc bệnh).",
    explanation: "Tùy bài toán nghiệp vụ: lọc spam ưu tiên Precision (tránh chặn nhầm mail quan trọng), còn y tế/gian lận ưu tiên Recall.",
    keyPoints: ["False Negative cost cao", "Recall vs Precision tradeoff", "PR-AUC & Threshold tuning"],
  },
  {
    id: "q-ai-2",
    track: "ai",
    level: "Junior",
    kind: "technical",
    tags: ["LLM", "RAG", "AI Engineering"],
    question: "So sánh RAG (Retrieval-Augmented Generation) và Fine-tuning. Khi nào nên dùng RAG, khi nào nên Fine-tune?",
    sampleAnswer: "RAG phù hợp khi cần cập nhật kiến thức mới liên tục, dữ liệu nội bộ thay đổi thường xuyên, cần trích dẫn nguồn và chi phí thấp. Fine-tuning phù hợp khi muốn thay đổi phong cách trả lời, tuân thủ cấu trúc định dạng đặc thù hoặc tối ưu một tác vụ chuyên biệt trên mô hình nhỏ để giảm độ trễ.",
    explanation: "Trong thực tế sản xuất, hai phương pháp không loại trừ nhau — nhiều hệ thống kết hợp RAG cho kiến thức động và Fine-tuning cho hành vi/định dạng.",
    keyPoints: ["Kiến thức động -> RAG", "Hành vi/Style/Domain format -> Fine-tune", "Chi phí & Hallucination control"],
    topic: "LLM Architecture",
    followups: ["Bạn đánh giá chất lượng hệ thống RAG bằng những chỉ số nào?", "Khi nào Hybrid Search (BM25 + Vector) tốt hơn thuần Vector Search?"],
    commonMistakes: ["Nói Fine-tuning để nạp dữ liệu thay đổi hàng ngày", "Không đề cập đến chi phí bảo trì và rủi ro hallucination"],
    sources: ["roadmap.sh — AI Engineer", "RAGAS Evaluation Framework"],
  },

  // --- BEHAVIORAL ---
  {
    id: "q-bh-1",
    track: "software",
    level: "Fresher",
    kind: "behavioral",
    tags: ["STAR", "Teamwork", "Problem Solving"],
    question: "Hãy kể về một lần bạn gặp một bug rất khó hoặc bất đồng quan điểm kỹ thuật trong nhóm. Bạn đã xử lý ra sao?",
    sampleAnswer: "Áp dụng mô hình STAR: Situation (bối cảnh dự án & mức độ ảnh hưởng), Task (trách nhiệm cụ thể của bạn), Action (bạn đã tái hiện lỗi, đo đạc số liệu hay thảo luận dựa trên trade-off như thế nào), Result (kết quả đo lường được: giảm 40% lỗi, giao đúng deadline và bài học rút ra).",
    explanation: "Nhà tuyển dụng đánh giá sự bình tĩnh, khả năng lắng nghe, quyết định dựa trên dữ liệu thay vì cảm tính và bài học trưởng thành.",
    keyPoints: ["Cấu trúc STAR rõ ràng", "Dùng 'Tôi' cho phần hành động cá nhân", "Có số liệu kết quả cụ thể"],
  },
];

export const QUESTION_BANK: BankQuestion[] = [
  ...BASE_QUESTIONS,
  ...EXTRA_QUESTIONS,
  ...MCQ_EXPANSION,
  ...GITHUB_QUESTIONS,
  ...(aiSeed.questions as BankQuestion[]),
];
