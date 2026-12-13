import type { CareerLevel, InterviewLanguage, ITTrackId } from "@/types";

type Topic = [id: string, vi: string, en: string, core: string, advanced: string, symptom: readonly [vi: string, en: string], misconception: string];

const TOPICS: Record<ITTrackId, Topic[]> = {
  software: [
    ["http", "Thiết kế API và xác thực", "API design and authentication", "HTTP methods, status codes, authentication and authorization", "idempotency keys, token revocation, object-level authorization", ["client gửi lại yêu cầu ghi sau khi hết thời gian chờ", "clients retry a write after a timeout"], "Authentication alone authorizes access to every object."],
    ["sql", "Cơ sở dữ liệu và giao dịch", "Databases and transactions", "indexes, EXPLAIN, ACID and transaction isolation", "composite index ordering, write amplification, locks and deadlock retries", ["truy vấn chậm đi khi bảng có thêm dữ liệu", "a query slows down after the table grows"], "More indexes always improve overall performance."],
    ["design", "Thiết kế mã và kiểm thử", "Code design and testing", "data structures, complexity, interfaces, SOLID and unit tests", "contract tests, dependency boundaries and migration safety", ["một chỉnh sửa nhỏ làm hỏng hành vi ở chức năng khác", "a small code change breaks unrelated behavior"], "High test coverage alone proves correct behavior."],
    ["cache", "Cache và xử lý bất đồng bộ", "Caching and asynchronous processing", "Redis, TTL, queues and worker acknowledgements", "cache stampede, deduplication, backpressure and outbox pattern", ["worker xử lý cùng một thông điệp hai lần", "workers process the same message twice"], "Message delivery guarantees make side effects exactly-once."],
    ["scale", "Concurrency và kiến trúc hệ thống", "Concurrency and system design", "race conditions, timeouts, service boundaries and load balancing", "consistency trade-offs, bulkheads, circuit breakers and capacity", ["độ trễ ở nhóm yêu cầu chậm nhất tăng khi dịch vụ phụ thuộc bị chậm", "tail latency rises when one dependency slows down"], "Microservices automatically make scaling simpler."],
    ["delivery", "Vận hành và chất lượng dịch vụ", "Service operations and quality", "CI/CD, containers, logging and regression tests", "progressive rollout, error budgets, tracing and rollback", ["số lỗi tăng ngay sau khi phát hành", "errors rise immediately after a release"], "A successful deployment proves users can complete their workflows."],
  ],
  frontend: [
    ["browser", "JavaScript, TypeScript và trình duyệt", "JavaScript, TypeScript and browsers", "closures, promises, event loop, DOM and type narrowing", "microtask starvation, cancellation and runtime validation", ["giao diện bị treo dù yêu cầu mạng chạy bất đồng bộ", "the UI freezes despite using asynchronous requests"], "A TypeScript type validates data received at runtime."],
    ["ui", "HTML, CSS và accessibility", "HTML, CSS and accessibility", "semantic HTML, box model, layout, focus and keyboard interaction", "responsive layout, accessible dynamic content and focus restoration", ["hộp thoại chỉ dùng được bằng chuột", "a dialog is usable by mouse only"], "ARIA attributes replace native interactive behavior."],
    ["react", "React và quản lý trạng thái", "React and state management", "state, props, component identity and effects", "server state, stale closures, cache invalidation and render profiling", ["phản hồi API cũ ghi đè kết quả mới", "an older API response replaces newer results"], "Every derived value needs its own state and effect."],
    ["render", "Rendering và hiệu năng web", "Rendering and web performance", "CSR, SSR, hydration and Core Web Vitals", "streaming, bundle splitting, long tasks and real-user measurement", ["trang hiển thị nhanh nhưng phản hồi chậm khi bấm", "a page appears quickly but responds slowly to clicks"], "SSR automatically eliminates all client-side performance problems."],
    ["web", "Tích hợp API và bảo mật web", "API integration and web security", "REST, loading states, output encoding and cookie attributes", "cache freshness, CSP, CSRF defenses and safe retries", ["yêu cầu đã xác thực chỉ bị lỗi khi gửi từ trình duyệt", "an authenticated request fails only in the browser"], "CORS is a complete authorization mechanism."],
    ["testing", "Kiến trúc UI và kiểm thử", "UI architecture and testing", "component boundaries, user-centric tests and error handling", "contract tests, E2E reliability and design-system evolution", ["kiểm thử component đạt nhưng luồng thanh toán gặp lỗi", "a component test passes while checkout is broken"], "Testing internal implementation alone establishes usability."],
  ],
  cyber: [
    ["network", "Mạng và phòng thủ", "Network defense", "TCP/IP, DNS, TLS, firewall rules and segmentation", "east-west visibility, fail-closed rules and layered ingress policy", ["lưu lượng dịch vụ nội bộ đột ngột không đến đích", "internal service traffic suddenly stops reaching its destination"], "Network access is proof of user identity."],
    ["appsec", "Bảo mật ứng dụng và vòng đời phát triển", "Application security and secure development", "input validation, authorization, parameterized queries and code review", "threat modeling, secure defaults and prioritizing remediation", ["công cụ rà soát báo một dịch vụ kiểm soát truy cập chưa đầy đủ", "a scanner reports inadequate access control in a service"], "A WAF removes the need to fix application authorization."],
    ["soc", "SOC và phản ứng sự cố", "SOC and incident response", "telemetry, triage, containment and evidence handling", "correlation, false positives, incident timelines and recovery validation", ["nhiều tài khoản cùng phát sinh cảnh báo đăng nhập bất thường", "multiple accounts trigger unusual authentication alerts"], "One anomaly determines the root cause."],
    ["identity", "IAM và mật mã ứng dụng", "IAM and applied cryptography", "least privilege, MFA, hashing and encryption", "short-lived credentials, key rotation and service identity", ["thông tin xác thực của một dịch vụ có khả năng đã lộ", "a service credential may have been disclosed"], "Hashing and encryption are interchangeable."],
    ["systems", "Hardening và quản trị hệ thống", "Hardening and systems administration", "Linux permissions, patching, backups and directory services", "baseline drift, privileged access review and recovery drills", ["máy chủ quan trọng lệch khỏi cấu hình chuẩn", "a critical host deviates from its approved baseline"], "A backup job completing proves the system can be restored."],
    ["cloud-sec", "Bảo mật cloud và quản trị rủi ro", "Cloud security and risk management", "shared responsibility, storage policy, logging and asset inventory", "policy as code, guardrails and supply-chain verification", ["kho lưu trữ nội bộ bất ngờ được mở công khai", "an internal storage resource unexpectedly becomes publicly visible"], "Cloud providers configure all customer resource permissions safely by default."],
  ],
  data: [
    ["sql", "SQL và phân tích dữ liệu", "SQL and analytics", "joins, grouping, window functions and NULL semantics", "query plans, partition pruning and correctness under duplicates", ["doanh thu trên dashboard tăng gấp đôi sau phép join", "a dashboard doubles the reported revenue after a join"], "DISTINCT fixes any modeling or join error."],
    ["pipeline", "Pipeline ETL/ELT và orchestration", "ETL/ELT pipelines and orchestration", "batch ingestion, scheduling, staging and idempotency", "CDC, backfills, schema evolution and late arrivals", ["lượt chạy lại nạp các bản ghi đã xử lý", "a retry loads records that were already processed"], "Rerunning a failed batch is inherently safe."],
    ["warehouse", "Kho dữ liệu và mô hình hóa", "Data warehousing and modeling", "grain, dimensions, facts and star schemas", "slowly changing dimensions, partitioning and cost optimization", ["số liệu tổng hợp theo ngày không khớp giao dịch gốc", "daily aggregations no longer match source transactions"], "The same grain works for every business question."],
    ["processing", "Python, Spark và xử lý phân tán", "Python, Spark and distributed processing", "data frames, transformations, partitions and memory", "shuffle, data skew, checkpoints and streaming watermarks", ["một phân vùng xử lý lâu hơn hẳn các phân vùng còn lại", "one partition takes much longer than all others"], "More workers always solve the performance bottleneck."],
    ["quality", "Chất lượng và quản trị dữ liệu", "Data quality and governance", "freshness, uniqueness, lineage and data access control", "data contracts, quarantining, auditability and retention", ["thay đổi schema ở nguồn lan tới các báo cáo sử dụng dữ liệu đó", "an upstream schema change reaches downstream reports"], "A successful pipeline run proves the data is correct."],
    ["bi", "BI và đo lường sản phẩm", "BI and product measurement", "metric definitions, segmentation, denominators and visualization", "selection bias, metric governance and experiment interpretation", ["hai nhóm báo giá trị khác nhau cho cùng một KPI", "teams report different values for the same KPI"], "A change in a dashboard metric is sufficient proof of causation."],
  ],
  cloud: [
    ["linux", "Linux, mạng và hệ thống", "Linux, networking and systems", "processes, shell, TCP/IP, subnetting, DNS and permissions", "VLANs, routing, VPN, resource pressure and virtualization", ["tiến trình truy cập được trên máy nhưng không truy cập được từ subnet khác", "a process is reachable locally but unavailable from another subnet"], "A successful DNS lookup proves end-to-end connectivity."],
    ["containers", "Docker và Kubernetes", "Docker and Kubernetes", "images, containers, workloads, services and probes", "resource limits, autoscaling, rollout and disruption budgets", ["workload mới khởi động lại liên tục sau khi triển khai", "a new workload repeatedly restarts after deployment"], "Liveness and readiness probes serve the same purpose."],
    ["iac", "Cloud và Infrastructure as Code", "Cloud and infrastructure as code", "VPC, IAM, load balancers, IaC state and reproducibility", "drift, immutable changes, failure domains and infrastructure review", ["kế hoạch triển khai yêu cầu thay thế một tài nguyên đang giữ trạng thái", "an infrastructure plan wants to replace a stateful resource"], "Editing cloud resources by hand is always reconciled safely."],
    ["cicd", "CI/CD và quản lý phát hành", "CI/CD and release management", "pipeline stages, artifacts, secrets and approvals", "canary releases, rollback, provenance and migration compatibility", ["triển khai thành công nhưng người dùng gặp nhiều lỗi hơn", "a deployment succeeds but user traffic sees elevated errors"], "Passing CI establishes production readiness."],
    ["observability", "Quan sát và xử lý sự cố", "Observability and incident response", "metrics, logs, traces and service health", "SLOs, alert fatigue, trace sampling and correlated signals", ["độ trễ p99 tăng trong khi mức trung bình ổn định", "p99 latency rises while average latency stays stable"], "A stable average rules out a latency incident."],
    ["resilience", "Tính sẵn sàng và khôi phục", "Availability and recovery", "redundancy, backups, restore procedures, RPO and RTO", "failover tests, multi-region trade-offs and dependency recovery", ["vùng triển khai chính ngừng hoạt động", "the primary region becomes unavailable"], "High availability removes the need to test restores."],
  ],
  ai: [
    ["ml", "Nền tảng machine learning", "Machine learning fundamentals", "data splits, overfitting, feature engineering and model baselines", "temporal validation, leakage checks, calibration and drift", ["accuracy khi kiểm thử cao nhưng chất lượng trên production thấp", "offline accuracy is high while production quality is poor"], "A random split is always valid for time-dependent data."],
    ["evaluation", "Đánh giá và chất lượng dữ liệu", "Evaluation and data quality", "precision, recall, error analysis and reproducible preprocessing", "cost-sensitive thresholds, subgroup metrics and data shift", ["mô hình phân loại có accuracy cao nhưng recall thấp trên lớp thiểu số", "a classifier reports high accuracy with poor minority-class recall"], "Accuracy alone is sufficient for an imbalanced task."],
    ["deep", "Deep learning, NLP và Transformer", "Deep learning, NLP and Transformers", "embeddings, tokenization, attention and gradient-based training", "attention cost, parameter-efficient tuning and inference memory", ["độ trễ suy luận tăng mạnh khi đầu vào dài hơn", "inference latency rises sharply with longer inputs"], "A larger context window guarantees correct use of distant context."],
    ["rag", "LLM và RAG", "LLMs and RAG", "chunking, embeddings, retrieval, grounding and citations", "retrieval/ranking evaluation, instruction isolation and abstention", ["câu trả lời mâu thuẫn với tài liệu truy xuất", "an answer contradicts the retrieved material"], "Adding RAG automatically prevents unsupported claims."],
    ["ops", "Triển khai mô hình và MLOps", "Model deployment and MLOps", "model versioning, serving, monitoring and rollbacks", "canary evaluation, data drift, batching and latency budgets", ["phiên bản mô hình mới cải thiện điểm trung bình nhưng làm giảm chất lượng ở một nhóm", "a model upgrade improves averages while hurting one segment"], "Model release quality is fully captured by aggregate accuracy."],
    ["llm-quality", "Đánh giá hệ thống LLM", "LLM system evaluation", "structured outputs, test sets, latency and cost measurement", "evidence validation, regressions, judge bias and human calibration", ["mô hình trả JSON đúng schema nhưng sai dữ kiện", "the model starts returning valid JSON with incorrect facts"], "Schema validation proves the content is factually correct."],
  ],
};

export const LEVEL_RANK: Record<CareerLevel, number> = { Intern: 0, Fresher: 1, Junior: 2, Middle: 3, Senior: 4 };
const APPROACH = [
  ["Giải thích một cơ chế nền tảng bằng ví dụ nhỏ.", "Explain one fundamental mechanism with a small example."],
  ["Áp dụng kiến thức vào một trường hợp điển hình.", "Apply the concept to one typical case."],
  ["Chọn cách xử lý và nêu cách kiểm chứng.", "Choose an approach and explain how to verify it."],
  ["Phân tích trade-off dưới ràng buộc vận hành.", "Analyze trade-offs under operational constraints."],
  ["Nêu quyết định, rủi ro, số liệu và điều kiện đổi hướng.", "Explain the decision, risk, measurement, and when to reconsider."],
];

export function competencyFramework(track: ITTrackId, language: InterviewLanguage, difficulty: number) {
  const vi = language === "vi";
  const rank = Math.max(0, Math.min(4, difficulty));
  return TOPICS[track].map(([id, viName, enName, core, advanced, symptom, misconception]) => {
    const topic = vi ? viName : enName;
    const focus = (rank < 3 ? core : advanced).split(",")[0];
    return {
      id, topic, core, advanced, difficulty: rank,
      competency: APPROACH[rank][vi ? 0 : 1],
      theory: vi ? `Trong nhóm ${topic}, ${focus} giải quyết vấn đề gì?` : `In ${topic}, what problem does the following concept or practice address: ${focus}?`,
      scenario: vi ? `Giả sử bạn phụ trách ${topic} cho một tính năng sắp ra mắt. Bạn sẽ kiểm chứng ${focus} đáp ứng yêu cầu bằng cách nào?` : `You are responsible for ${topic} on an upcoming release. How would you verify that ${focus} meets the requirements?`,
      troubleshooting: vi
        ? `Giả sử ${symptom[0]}. ${rank >= 3 ? "Bạn sẽ dùng bằng chứng nào để phân biệt hai nguyên nhân có khả năng nhất?" : "Bạn sẽ kiểm tra điều gì trước tiên?"}`
        : `Suppose ${symptom[1]}. ${rank >= 3 ? "What evidence would distinguish the two most likely causes?" : "What would you check first?"}`,
      probe: vi ? `Bạn sẽ kiểm chứng giả định quan trọng nhất của cách xử lý đó bằng cách nào?` : `How would you verify the most important assumption in that approach?`,
      rubric: [APPROACH[rank][vi ? 0 : 1], rank < 3 ? core : advanced],
      misconceptions: [misconception],
    };
  });
}

export const LEVEL_EXPECTATIONS = APPROACH;
