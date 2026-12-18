import { LearningRoadmap, RoadmapModule } from "@/types";
import roadmapSeed from "./roadmaps-ai-seed.json";

const BASE_ROADMAPS: LearningRoadmap[] = [
  {
    id: "software",
    title: "Software & Backend Engineering",
    subtitle: "Làm chủ API, Database, Caching, Concurrency và System Design từ Intern đến Senior.",
    estimatedWeeks: 10,
    color: "indigo",
    modules: [
      {
        id: "sw-m1",
        title: "Nền tảng Web, REST API & Xác thực",
        description: "HTTP lifecycle, thiết kế RESTful chuẩn, JWT, OAuth2 và bảo mật API.",
        lessons: [
          {
            id: "sw-l1",
            title: "RESTful API Design, Idempotency & Status Codes",
            durationMin: 25,
            level: "Intern",
            summary:
              "Hiểu rõ HTTP methods (GET/POST/PUT/PATCH/DELETE), tính idempotent trong thanh toán, phân trang (offset vs cursor) và thiết kế error response chuẩn.",
            keyConcepts: ["Idempotency Key", "Cursor Pagination", "HTTP 401 vs 403", "Rate Limiting"],
            interviewTip:
              "Khi nhà tuyển dụng hỏi về POST vs PUT, hãy chủ động nhắc đến Idempotency Key để chống tạo đơn hàng trùng khi mạng chập chờn.",
            scenarioQuestion:
              "Người dùng bấm nút thanh toán 2 lần liên tiếp do mạng chậm. Bạn thiết kế API thế nào để không bị trừ tiền 2 lần?",
            scenarioAnswer:
              "Sử dụng Idempotency-Key do client sinh ra (UUID) gửi trong header. Server lưu key vào Redis/DB với unique constraint trong TTL nhất định; request trùng key sẽ trả lại kết quả cũ thay vì thực thi lại giao dịch.",
          },
          {
            id: "sw-l2",
            title: "Authentication: JWT, Refresh Token Rotation & Session",
            durationMin: 30,
            level: "Fresher",
            summary:
              "So sánh Stateful Session và Stateless JWT, cách thu hồi token khi bị lộ, và luồng Refresh Token Rotation chống replay attack.",
            keyConcepts: ["Access vs Refresh Token", "HttpOnly Cookie", "Token Blacklist", "OAuth2 PKCE"],
            interviewTip:
              "Đừng chỉ nói JWT không cần DB — hãy phân tích rõ nhược điểm khó revoke ngay lập tức và cách giải quyết bằng short-lived access token + Redis blacklist.",
            scenarioQuestion:
              "Nếu một Access Token JWT bị đánh cắp, bạn xử lý thế nào trong kiến trúc Microservices?",
            scenarioAnswer:
              "Giữ Access Token sống ngắn (5–15 phút), lưu Refresh Token trong HttpOnly Secure Cookie có rotation. Khi phát hiện bất thường, thu hồi chuỗi Refresh Token và đưa jti (JWT ID) vào Redis blacklist tại API Gateway.",
          },
        ],
      },
      {
        id: "sw-m2",
        title: "Database Internals, Indexing & Caching",
        description: "Tối ưu truy vấn SQL, B-Tree Index, Transaction ACID, Deadlock và Redis Caching.",
        lessons: [
          {
            id: "sw-l3",
            title: "B-Tree Index, Composite Index & EXPLAIN ANALYZE",
            durationMin: 35,
            level: "Junior",
            summary:
              "Cách hoạt động của B-Tree, quy tắc Leftmost Prefix của Composite Index, Covering Index và đọc execution plan để xử lý slow query.",
            keyConcepts: ["B-Tree vs Hash Index", "Leftmost Prefix", "Seq Scan vs Index Scan", "N+1 Query"],
            interviewTip:
              "Luôn nói rõ trade-off: Index giúp đọc nhanh hơn nhưng làm chậm INSERT/UPDATE/DELETE và tốn thêm dung lượng lưu trữ.",
            scenarioQuestion:
              "API lấy danh sách đơn hàng bị chậm từ 50ms lên 4 giây khi bảng đạt 10 triệu dòng. Quy trình bạn debug là gì?",
            scenarioAnswer:
              "1) Chạy EXPLAIN ANALYZE kiểm tra Seq Scan hay Index Scan. 2) Kiểm tra N+1 query hoặc OFFSET quá lớn -> chuyển sang Keyset/Cursor Pagination. 3) Tạo Composite Index đúng thứ tự filter + sort. 4) Áp dụng Redis cache cho dữ liệu đọc nhiều.",
          },
          {
            id: "sw-l4",
            title: "Redis Caching Patterns & Cache Stampede",
            durationMin: 30,
            level: "Middle",
            summary:
              "Cache-Aside, Write-Through, Write-Behind và cách xử lý 3 bài toán kinh điển: Cache Penetration, Cache Breakdown và Cache Avalanche.",
            keyConcepts: ["Cache-Aside", "Distributed Lock", "Bloom Filter", "TTL Jitter"],
            interviewTip:
              "Nhắc tới TTL Jitter (cộng thêm thời gian random vào TTL) để tránh hàng loạt key hết hạn cùng lúc gây sập DB.",
            scenarioQuestion:
              "Một hot key trên Redis vừa hết hạn thì có 50.000 request đổ vào cùng lúc. Bạn ngăn DB bị quá tải thế nào?",
            scenarioAnswer:
              "Dùng Mutex / Distributed Lock (chỉ cho 1 request xuống DB rebuild cache, các request khác chờ hoặc đọc stale data), kết hợp làm mới cache ngầm (refresh-ahead) trước khi hết hạn.",
          },
        ],
      },
    ],
  },
  {
    id: "cyber",
    title: "Cybersecurity & InfoSec",
    subtitle: "Bảo mật ứng dụng Web (OWASP), phòng thủ mạng, SOC/SIEM và tư duy Pentest thực chiến.",
    estimatedWeeks: 10,
    color: "rose",
    modules: [
      {
        id: "cy-m1",
        title: "Web Application Security & OWASP Top 10",
        description: "Phân tích lỗ hổng phổ biến nhất: SQLi, XSS, SSRF, IDOR/Broken Access Control.",
        lessons: [
          {
            id: "cy-l1",
            title: "SQL Injection, XSS & Broken Access Control (IDOR)",
            durationMin: 30,
            level: "Intern",
            summary:
              "Cơ chế khai thác và cách phòng chống triệt để bằng Parameterized Queries, Context-aware Output Encoding, CSP và kiểm tra quyền phía server.",
            keyConcepts: ["Prepared Statements", "Stored vs Reflected XSS", "CSP Header", "IDOR / BOLA"],
            interviewTip:
              "Khi nói về phòng chống SQLi, luôn nhấn mạnh Parameterized Queries / ORM thay vì chỉ lọc chuỗi (blacklist) vốn rất dễ bị bypass.",
            scenarioQuestion:
              "Bạn phát hiện endpoint GET /api/invoices/1042 cho phép user A xem hóa đơn của user B khi đổi ID. Đây là lỗ hổng gì và fix ra sao?",
            scenarioAnswer:
              "Đây là IDOR / Broken Object Level Authorization (OWASP API1). Cách fix: luôn kiểm tra ownership trên server (`invoice.userId === currentUser.id`) kết hợp RBAC/ABAC và dùng UUID thay cho ID tuần tự.",
          },
          {
            id: "cy-l2",
            title: "SSRF, CSRF & Secure Authentication Hardening",
            durationMin: 30,
            level: "Junior",
            summary:
              "Cách kẻ tấn công lợi dụng SSRF truy cập AWS Metadata (169.254.169.254), cách chặn bằng allowlist và bảo vệ phiên đăng nhập.",
            keyConcepts: ["SSRF Metadata Attack", "SameSite Cookie", "CSRF Token", "Brute-force Protection"],
            interviewTip:
              "Nêu cụ thể biện pháp chặn dải IP nội bộ (127.0.0.0/8, 169.254.169.254, 10.0.0.0/8) ở tầng DNS resolution sau khi resolve để tránh DNS Rebinding.",
            scenarioQuestion:
              "Ứng dụng có tính năng tải ảnh đại diện từ URL người dùng nhập. Nguy cơ bảo mật lớn nhất là gì?",
            scenarioAnswer:
              "Nguy cơ lớn nhất là SSRF (Server-Side Request Forgery) cho phép quét mạng nội bộ hoặc đọc AWS IMDSv1 credentials. Cần validate scheme (chỉ https), chặn IP private sau khi resolve DNS, vô hiệu hóa HTTP redirect và dùng IMDSv2.",
          },
        ],
      },
      {
        id: "cy-m2",
        title: "Network Defense, SOC & Incident Response",
        description: "Giám sát SIEM, phân tích gói tin, xử lý sự cố theo quy trình PICERL.",
        lessons: [
          {
            id: "cy-l3",
            title: "Incident Response Lifecycle & SIEM Alert Triage",
            durationMin: 35,
            level: "Junior",
            summary:
              "Quy trình 6 bước ứng cứu sự cố (Preparation, Identification, Containment, Eradication, Recovery, Lessons Learned) và phân biệt False Positive.",
            keyConcepts: ["PICERL", "IOC vs IOA", "Lateral Movement", "Log Correlation"],
            interviewTip:
              "Trong câu hỏi xử lý sự cố Ransomware, bước quan trọng nhất đầu tiên là Containment (cô lập máy nhiễm khỏi mạng) nhưng KHÔNG tắt nguồn đột ngột để giữ bằng chứng RAM.",
            scenarioQuestion:
              "SIEM cảnh báo một tài khoản nhân viên đăng nhập thành công từ 2 quốc gia cách nhau 5 phút (Impossible Travel). Bạn điều tra thế nào?",
            scenarioAnswer:
              "1) Xác minh có dùng VPN công ty hay không. 2) Kiểm tra IP reputation, User-Agent, lịch sử MFA và các hành động sau đăng nhập (tải file, tạo rule forward email). 3) Nếu xác nhận bị chiếm quyền: revoke session, reset password, bật MFA và kiểm tra persistence.",
          },
        ],
      },
    ],
  },
  {
    id: "data",
    title: "Data Analytics & Data Engineering",
    subtitle: "SQL nâng cao, Data Modeling, Pipeline ETL/ELT, Airflow, dbt và BigQuery/Spark.",
    estimatedWeeks: 9,
    color: "emerald",
    modules: [
      {
        id: "da-m1",
        title: "SQL Nâng Cao & Data Modeling",
        description: "Window Functions, CTE, tối ưu truy vấn phân tích và Star Schema.",
        lessons: [
          {
            id: "da-l1",
            title: "Window Functions (ROW_NUMBER, RANK, LAG/LEAD) & CTE",
            durationMin: 30,
            level: "Intern",
            summary:
              "Giải quyết các bài toán phỏng vấn kinh điển: Top-N mỗi nhóm, tính retention cohort, running total và phát hiện dữ liệu trùng lặp.",
            keyConcepts: ["PARTITION BY", "RANK vs DENSE_RANK", "Running Total", "Deduplication"],
            interviewTip:
              "Phân biệt rõ WHERE (lọc trước GROUP BY), HAVING (lọc sau GROUP BY) và QUALIFY (lọc sau Window Function).",
            scenarioQuestion:
              "Làm sao tìm sản phẩm có doanh thu cao thứ 2 trong từng danh mục (category) mà xử lý đúng trường hợp đồng hạng?",
            scenarioAnswer:
              "Dùng CTE kết hợp `DENSE_RANK() OVER (PARTITION BY category_id ORDER BY total_revenue DESC) AS rnk`, sau đó lọc `WHERE rnk = 2`.",
          },
          {
            id: "da-l2",
            title: "Star Schema, Slowly Changing Dimensions (SCD) & ETL vs ELT",
            durationMin: 35,
            level: "Junior",
            summary:
              "Thiết kế Fact & Dimension table cho Data Warehouse, SCD Type 1/2/3 để lưu lịch sử thay đổi và kiến trúc Medallion (Bronze/Silver/Gold).",
            keyConcepts: ["Fact vs Dimension", "SCD Type 2", "Idempotent Pipeline", "Medallion Architecture"],
            interviewTip:
              "Nhấn mạnh tính Idempotency trong Data Pipeline: chạy lại job cho cùng một ngày phải cho ra đúng 1 kết quả, không bị nhân đôi dữ liệu.",
            scenarioQuestion:
              "Một job Airflow nạp dữ liệu doanh thu ngày hôm qua bị lỗi giữa chừng và cần chạy lại (backfill). Bạn thiết kế thế nào để không bị duplicate?",
            scenarioAnswer:
              "Sử dụng cơ chế Partition Overwrite (xóa và ghi đè đúng partition ngày đó) hoặc câu lệnh `MERGE` (Upsert) theo business key + ngày chạy.",
          },
        ],
      },
    ],
  },
  {
    id: "cloud",
    title: "Cloud Computing & DevOps",
    subtitle: "Docker, Kubernetes, AWS/GCP, Terraform, CI/CD và Observability ở quy mô production.",
    estimatedWeeks: 10,
    color: "amber",
    modules: [
      {
        id: "cl-m1",
        title: "Containerization, Kubernetes & CI/CD",
        description: "Multi-stage Docker build, kiến trúc K8s, Deployment strategies và Zero-Downtime.",
        lessons: [
          {
            id: "cl-l1",
            title: "Docker Multi-Stage Build & Kubernetes Pod Lifecycle",
            durationMin: 30,
            level: "Fresher",
            summary:
              "Tối ưu dung lượng image Docker, không chạy container bằng user root, hiểu Liveness/Readiness/Startup Probes trong Kubernetes.",
            keyConcepts: ["Multi-stage Build", "Liveness vs Readiness Probe", "HPA", "CrashLoopBackOff"],
            interviewTip:
              "Phân biệt rõ: Readiness Probe quyết định Pod có nhận traffic từ Service hay không; Liveness Probe quyết định Kubelet có restart container hay không.",
            scenarioQuestion:
              "Một Pod trên Kubernetes liên tục rơi vào trạng thái CrashLoopBackOff sau khi deploy bản mới. Bạn kiểm tra những gì?",
            scenarioAnswer:
              "1) Chạy `kubectl describe pod` xem Events và Exit Code (vd: 137 là OOMKilled). 2) Xem log bản crash trước bằng `kubectl logs <pod> --previous`. 3) Kiểm tra env vars/secrets, Liveness Probe timeout hoặc thiếu memory limit.",
          },
          {
            id: "cl-l2",
            title: "Zero-Downtime Deployment: Blue-Green, Canary & Rolling",
            durationMin: 25,
            level: "Junior",
            summary:
              "Lựa chọn chiến lược triển khai phù hợp, rollback an toàn và xử lý database migration tương thích ngược.",
            keyConcepts: ["Blue-Green", "Canary Release", "Expand & Contract Migration", "Rollback"],
            interviewTip:
              "Đừng quên nhắc đến Database Migration (pattern Expand-and-Contract) vì code rollback dễ nhưng xóa cột DB thì không!",
            scenarioQuestion:
              "Khi cần đổi tên một cột quan trọng trong bảng production đang có traffic lớn mà không downtime, bạn làm thế nào?",
            scenarioAnswer:
              "Áp dụng Expand & Contract: 1) Thêm cột mới. 2) Deploy code ghi đồng thời cả 2 cột (dual-write) và backfill dữ liệu cũ. 3) Chuyển đọc sang cột mới. 4) Xóa cột cũ ở bản release sau.",
          },
        ],
      },
    ],
  },
  {
    id: "ai",
    title: "AI & Machine Learning Engineering",
    subtitle: "ML nền tảng, LLM, kiến trúc RAG, Vector Database, Evaluation và triển khai MLOps.",
    estimatedWeeks: 10,
    color: "violet",
    modules: [
      {
        id: "ai-m1",
        title: "LLM, RAG Architecture & AI Evaluation",
        description: "Xây dựng hệ thống RAG chống ảo giác, Hybrid Search, Reranking và đánh giá chất lượng AI.",
        lessons: [
          {
            id: "ai-l1",
            title: "RAG Pipeline: Chunking, Embeddings, Hybrid Search & Reranker",
            durationMin: 35,
            level: "Fresher",
            summary:
              "Cách chia đoạn văn bản (chunking + overlap), tìm kiếm kết hợp BM25 + Vector (Hybrid Search), Cross-Encoder Reranking và giảm Hallucination.",
            keyConcepts: ["Semantic Chunking", "Cosine Similarity", "Hybrid Search (RRF)", "Faithfulness"],
            interviewTip:
              "Nhà tuyển dụng AI rất thích nghe bạn nói cách đo lường RAG (Retrieval Recall@K, Context Precision, Faithfulness) thay vì chỉ nói 'dùng LangChain'.",
            scenarioQuestion:
              "Hệ thống chatbot RAG của công ty hay bịa thông tin hoặc không tìm đúng mã sản phẩm cụ thể. Bạn cải thiện thế nào?",
            scenarioAnswer:
              "1) Vector search yếu với mã chính xác -> dùng Hybrid Search (BM25 + Dense Vector + Reciprocal Rank Fusion). 2) Thêm Cross-Encoder Reranker cho top-20 xuống top-5. 3) Ép prompt trả lời kèm trích dẫn nguồn và từ chối khi context không đủ.",
          },
          {
            id: "ai-l2",
            title: "Overfitting, Bias-Variance Tradeoff & Classification Metrics",
            durationMin: 30,
            level: "Intern",
            summary:
              "Hiểu sâu Precision, Recall, F1-Score, ROC-AUC trong bài toán dữ liệu mất cân bằng (imbalanced data) và kỹ thuật Regularization.",
            keyConcepts: ["Precision vs Recall", "PR-AUC", "L1/L2 Regularization", "Cross-Validation"],
            interviewTip:
              "Với bài toán phát hiện gian lận (1% positive), Accuracy 99% là vô nghĩa — hãy chọn Precision-Recall AUC và F1/Recall theo chi phí nghiệp vụ.",
            scenarioQuestion:
              "Mô hình phát hiện giao dịch lừa đảo đạt Accuracy 99.2% nhưng team vận hành báo vẫn lọt rất nhiều ca gian lận. Nguyên nhân là gì?",
            scenarioAnswer:
              "Do dữ liệu mất cân bằng nặng (Class Imbalance). Cần đánh giá bằng Recall & PR-AUC, điều chỉnh ngưỡng phân loại (threshold tuning), dùng class weights hoặc SMOTE/focal loss.",
          },
        ],
      },
    ],
  },
  {
    id: "frontend",
    title: "Frontend & Fullstack Web",
    subtitle: "React/Next.js internals, TypeScript, tối ưu Core Web Vitals và kiến trúc Frontend hiện đại.",
    estimatedWeeks: 8,
    color: "cyan",
    modules: [
      {
        id: "fe-m1",
        title: "JavaScript Runtime, React & Next.js Performance",
        description: "Event Loop, React Reconciliation, Server Components và tối ưu tải trang.",
        lessons: [
          {
            id: "fe-l1",
            title: "Event Loop, Microtasks & React Rendering Optimization",
            durationMin: 30,
            level: "Intern",
            summary:
              "Call Stack, Microtask Queue (Promise) vs Macrotask (setTimeout), khi nào nên và không nên dùng useMemo/useCallback.",
            keyConcepts: ["Microtask vs Macrotask", "Virtual DOM & Fiber", "SSR vs CSR vs ISR", "LCP / CLS / INP"],
            interviewTip:
              "Đừng lạm dụng useMemo cho mọi biến — hãy giải thích chi phí so sánh dependency và ưu tiên tách state xuống component con trước.",
            scenarioQuestion:
              "Trang dashboard React bị giật lag mỗi khi người dùng gõ vào ô tìm kiếm lọc danh sách 10.000 dòng. Bạn tối ưu ra sao?",
            scenarioAnswer:
              "1) Debounce input hoặc dùng `useDeferredValue` / `useTransition`. 2) Áp dụng List Virtualization (`@tanstack/react-virtual`) chỉ render các dòng đang hiển thị trên viewport. 3) Chuyển lọc/phân trang sang phía server nếu dữ liệu lớn.",
          },
        ],
      },
    ],
  },
];

/** Hand-written modules first, then the extra modules from the offline content builder. */
const EXTRA_MODULES = roadmapSeed as Record<string, RoadmapModule[]>;

export const LEARNING_ROADMAPS: LearningRoadmap[] = BASE_ROADMAPS.map((roadmap) => {
  const extra = EXTRA_MODULES[roadmap.id] ?? [];
  if (!extra.length) return roadmap;
  const modules = [...roadmap.modules, ...extra];
  const minutes = modules.flatMap((m) => m.lessons).reduce((sum, l) => sum + l.durationMin, 0);
  // Assume about three hours of focused study a week.
  return { ...roadmap, modules, estimatedWeeks: Math.max(roadmap.estimatedWeeks, Math.ceil(minutes / 180)) };
});
