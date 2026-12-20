import type { CareerLevel, ITTrackId } from "@/types";

/**
 * What each level is expected to handle, written per role. The same level means different
 * things in different roles (a Middle security engineer is not judged like a Middle frontend
 * developer), so question writers and graders get this text instead of a bare "difficulty 3/4".
 */
type Bar = {
  /** What a candidate at this level should be able to explain or do. */
  expect: string;
  /** The shape and depth of question that fits this level. */
  ask: string;
  /** What is out of scope for this level. */
  avoid: string;
};

export const LEVELS: CareerLevel[] = ["Intern", "Fresher", "Junior", "Middle", "Senior"];

const LADDER: Record<ITTrackId, Record<CareerLevel, Bar>> = {
  software: {
    Intern: {
      expect: "HTTP request/response, GET/POST và status code, CRUD, SQL SELECT/JOIN cơ bản, OOP, Git; viết được hàm nhỏ đúng.",
      ask: "khái niệm kèm ví dụ nhỏ (GET và POST khác gì, primary key dùng để làm gì) hoặc một tình huống trong đồ án.",
      avoid: "system design, scaling, hệ phân tán, isolation level chi tiết.",
    },
    Fresher: {
      expect: "viết REST API có validate input, đăng nhập bằng session hoặc JWT, index và transaction cơ bản, unit test.",
      ask: "áp dụng vào một tính năng cụ thể (API đăng ký, phân trang danh sách) và giải thích vì sao chọn cách đó.",
      avoid: "kiến trúc microservices, capacity planning, multi-region.",
    },
    Junior: {
      expect: "làm trọn một feature chạy production: N+1 query, index, transaction, cache Redis có TTL, xử lý lỗi, logging, đọc log để debug.",
      ask: "debug hoặc tình huống thật trong một service (API chậm khi bảng lớn thì kiểm tra gì trước), có một trade-off nhỏ.",
      avoid: "thiết kế cả hệ thống nhiều team, chiến lược multi-region.",
    },
    Middle: {
      expect: "chịu trách nhiệm một service: isolation level và lock, idempotency, retry, message queue, cache invalidation, observability, migration không downtime.",
      ask: "sự cố hoặc yêu cầu production có ràng buộc (tải, dữ liệu sai, dependency chậm); phải nêu trade-off và cách đo kiểm chứng.",
      avoid: "câu chỉ hỏi định nghĩa sách giáo khoa.",
    },
    Senior: {
      expect: "thiết kế hệ thống nhiều service: consistency, capacity, failure mode, chi phí; review và dẫn dắt quyết định kỹ thuật.",
      ask: "system design mở, sự cố lớn hoặc quyết định kiến trúc có rủi ro; hỏi số liệu nào dùng để đo và khi nào đổi quyết định.",
      avoid: "câu định nghĩa cơ bản, trừ khi dùng để đào sâu.",
    },
  },
  frontend: {
    Intern: {
      expect: "HTML semantic, CSS box model và flexbox, JavaScript cơ bản (let/const, array method, event), React component, props, state.",
      ask: "khái niệm kèm ví dụ nhỏ (căn giữa một khối, xử lý onClick, khi nào dùng state).",
      avoid: "SSR/hydration, profiling hiệu năng, kiến trúc ứng dụng.",
    },
    Fresher: {
      expect: "gọi API có trạng thái loading/error, useEffect, form và validate, responsive, async/await, TypeScript type cơ bản.",
      ask: "dựng một màn hình cụ thể (trang danh sách có tìm kiếm, form đăng ký) và giải thích cách làm.",
      avoid: "micro-frontend, design system lớn, chiến lược rendering toàn sản phẩm.",
    },
    Junior: {
      expect: "quản lý state, re-render và key, memo, race condition khi fetch, accessibility (focus, bàn phím), test component, CORS và cookie cơ bản.",
      ask: "debug một lỗi UI thật (kết quả tìm kiếm cũ ghi đè kết quả mới, dialog không dùng được bằng bàn phím).",
      avoid: "kiến trúc frontend cho nhiều team.",
    },
    Middle: {
      expect: "Core Web Vitals, code splitting, long task, SSR/CSR/hydration, cache server state, bảo mật web (XSS, CSP, CSRF), kiến trúc component, E2E test.",
      ask: "tình huống production (trang hiện nhanh nhưng bấm chậm, lỗi chỉ xảy ra trên trình duyệt) kèm cách đo và trade-off.",
      avoid: "câu chỉ hỏi định nghĩa hook hay thẻ HTML.",
    },
    Senior: {
      expect: "kiến trúc frontend cả sản phẩm: chiến lược rendering, design system, monorepo, đo RUM, chọn framework, migration, dẫn dắt team.",
      ask: "thiết kế hoặc migration lớn có rủi ro, hỏi cách đo hiệu quả và khi nào quay lại.",
      avoid: "câu cú pháp hay API của thư viện.",
    },
  },
  cyber: {
    Intern: {
      expect: "CIA, TCP/IP, port phổ biến, DNS, HTTP, hash khác encrypt, nhận biết OWASP Top 10, lệnh Linux và quyền file.",
      ask: "khái niệm kèm ví dụ (SQL Injection là gì và chặn thế nào, vì sao lưu mật khẩu bằng hash có salt).",
      avoid: "threat hunting, forensics sâu, kiến trúc zero trust, chiến lược tổ chức.",
    },
    Fresher: {
      expect: "giải thích cơ chế khai thác và cách phòng các lỗi OWASP phổ biến, dùng Burp Suite/Nmap/Wireshark cơ bản, đọc log, tổng quan TLS handshake, phân quyền.",
      ask: "tình huống lab hoặc CTF (thấy tham số id trên URL thì kiểm tra IDOR thế nào, đọc một đoạn log đăng nhập lạ).",
      avoid: "thiết kế SOC, quản trị rủi ro doanh nghiệp.",
    },
    Junior: {
      expect: "pentest web/API có phương pháp, triage alert và loại false positive, hardening Linux, IAM least privilege, viết báo cáo lỗ hổng có mức độ ảnh hưởng.",
      ask: "phân tích một alert hoặc finding cụ thể: bước kiểm chứng, mức độ, cách khắc phục.",
      avoid: "chiến lược bảo mật cả tổ chức, chương trình tuân thủ.",
    },
    Middle: {
      expect: "threat modeling, nối chuỗi lỗ hổng, đánh giá tác động thực tế, incident response từ phát hiện tới khôi phục, secure SDLC, bảo mật cloud/Kubernetes, ưu tiên remediation.",
      ask: "sự cố hoặc finding có ràng buộc (không được dừng dịch vụ, nhiều tài khoản cùng cảnh báo); yêu cầu bằng chứng và trade-off giữa chặn và vận hành.",
      avoid: "câu chỉ hỏi định nghĩa như 'XSS là gì'.",
    },
    Senior: {
      expect: "kiến trúc bảo mật, zero trust, detection engineering, quản trị rủi ro, chỉ huy ứng phó sự cố lớn, cân bằng chi phí và rủi ro, dẫn dắt red/blue team.",
      ask: "quyết định chiến lược hoặc sự cố quy mô tổ chức; hỏi cách đo hiệu quả kiểm soát và khi nào chấp nhận rủi ro.",
      avoid: "câu dùng công cụ ở mức thao tác.",
    },
  },
  data: {
    Intern: {
      expect: "SELECT, WHERE, GROUP BY, JOIN, kiểu dữ liệu, pandas hoặc Excel cơ bản, trung bình và trung vị.",
      ask: "viết hoặc giải thích một câu SQL nhỏ, đọc một bảng số liệu đơn giản.",
      avoid: "tuning Spark, kiến trúc warehouse, streaming.",
    },
    Fresher: {
      expect: "window function, xử lý NULL, làm sạch dữ liệu, ETL đơn giản, star schema cơ bản, chọn biểu đồ đúng.",
      ask: "một bài toán báo cáo cụ thể (doanh thu theo tháng, top khách hàng mỗi vùng).",
      avoid: "CDC, kiến trúc nền tảng dữ liệu.",
    },
    Junior: {
      expect: "pipeline chạy lại an toàn (idempotent), lập lịch bằng Airflow hoặc tương tự, kiểm tra chất lượng dữ liệu, mô hình fact/dimension, tối ưu query, partition.",
      ask: "debug số liệu sai (doanh thu gấp đôi sau join, job chạy lại nạp trùng).",
      avoid: "chiến lược governance toàn công ty.",
    },
    Middle: {
      expect: "CDC, backfill, schema evolution, dữ liệu đến muộn, shuffle và skew trên Spark, SCD, chi phí warehouse, data contract, định nghĩa metric.",
      ask: "sự cố pipeline hoặc metric production có ràng buộc, yêu cầu trade-off và cách kiểm chứng.",
      avoid: "câu chỉ hỏi cú pháp SQL.",
    },
    Senior: {
      expect: "kiến trúc nền tảng dữ liệu (lakehouse, batch và streaming), governance, ownership, chi phí, metric layer dùng chung.",
      ask: "thiết kế nền tảng hoặc quyết định kiến trúc có rủi ro, hỏi cách đo và khi nào đổi hướng.",
      avoid: "câu cú pháp hay hàm của thư viện.",
    },
  },
  cloud: {
    Intern: {
      expect: "lệnh Linux, process, quyền file, mạng cơ bản (IP, port, DNS), Git, Docker dùng để làm gì.",
      ask: "khái niệm kèm ví dụ (kiểm tra một port có đang mở không, container khác máy ảo ở đâu).",
      avoid: "Kubernetes nâng cao, multi-region, chiến lược DR.",
    },
    Fresher: {
      expect: "viết Dockerfile, docker-compose, CI cơ bản, SSH, nginx reverse proxy, biến môi trường và secret cơ bản.",
      ask: "đóng gói và chạy một ứng dụng cụ thể, giải thích từng bước.",
      avoid: "thiết kế platform, chi phí cloud quy mô lớn.",
    },
    Junior: {
      expect: "Kubernetes Deployment/Service/probe, Terraform cơ bản, pipeline CI/CD, đọc metric và log, debug container crash.",
      ask: "debug một sự cố thật (pod restart liên tục, service không truy cập được từ subnet khác).",
      avoid: "kiến trúc hạ tầng nhiều region, FinOps.",
    },
    Middle: {
      expect: "autoscaling, resource limit, rollout và canary, IaC state và drift, VPC/IAM, SLO và alert, xử lý sự cố, backup và restore.",
      ask: "sự cố hoặc thay đổi production có ràng buộc (p99 tăng, plan thay thế tài nguyên có dữ liệu), yêu cầu trade-off và cách kiểm chứng.",
      avoid: "câu chỉ hỏi định nghĩa lệnh hay resource.",
    },
    Senior: {
      expect: "kiến trúc hạ tầng nhiều môi trường và region, DR, chi phí, platform engineering, chính sách bảo mật, build hay mua.",
      ask: "thiết kế hoặc quyết định chiến lược có rủi ro, hỏi RPO/RTO, chi phí và cách đo.",
      avoid: "câu thao tác công cụ.",
    },
  },
  ai: {
    Intern: {
      expect: "supervised và unsupervised, chia train/test, overfitting, linear và logistic regression, numpy/pandas.",
      ask: "khái niệm kèm ví dụ nhỏ (vì sao cần tập test riêng, nhận biết overfitting).",
      avoid: "MLOps, đánh giá LLM, tối ưu inference.",
    },
    Fresher: {
      expect: "feature engineering, precision/recall/F1, cross-validation, cây quyết định và ensemble, neural network cơ bản, prompt cơ bản.",
      ask: "một bài toán cụ thể (chọn metric cho phát hiện gian lận, xử lý cột thiếu dữ liệu).",
      avoid: "kiến trúc hệ thống ML production.",
    },
    Junior: {
      expect: "dữ liệu mất cân bằng, phân tích lỗi, fine-tune và transfer learning, embedding, RAG cơ bản (chunk, retrieve), serving đơn giản.",
      ask: "debug mô hình (accuracy cao nhưng recall lớp hiếm thấp, RAG trả lời sai tài liệu).",
      avoid: "chiến lược nền tảng ML toàn công ty.",
    },
    Middle: {
      expect: "data leakage, validation theo thời gian, calibration, đánh giá RAG tách retrieval và generation, drift, versioning, độ trễ và chi phí, đánh giá LLM.",
      ask: "sự cố hoặc quyết định production (offline tốt nhưng production kém, bản mới tốt trung bình nhưng tệ một nhóm), yêu cầu cách đo.",
      avoid: "câu chỉ hỏi định nghĩa thuật toán.",
    },
    Senior: {
      expect: "kiến trúc hệ thống ML/LLM end-to-end, chiến lược đánh giá, guardrail và an toàn, tự xây hay dùng API, chi phí, dẫn dắt team.",
      ask: "thiết kế hoặc quyết định có rủi ro, hỏi số liệu và điều kiện đổi hướng.",
      avoid: "câu công thức hay API thư viện.",
    },
  },
};

export function levelBar(track: ITTrackId, level: CareerLevel): Bar {
  return LADDER[track][level];
}

/** The bar for an adaptive difficulty rank (0 = Intern … 4 = Senior). */
export function levelAtRank(rank: number): CareerLevel {
  return LEVELS[Math.max(0, Math.min(4, Math.round(rank)))];
}

/** One prompt line describing the role-specific bar. */
export function levelBarText(track: ITTrackId, level: CareerLevel): string {
  const bar = LADDER[track][level];
  return `Chuẩn ${level} cho vị trí này — kỳ vọng: ${bar.expect} Dạng câu hỏi: ${bar.ask} Không hỏi: ${bar.avoid}`;
}
