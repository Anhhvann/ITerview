import { normalizeForMatch } from "@/core/ai/json-tools";
import type { InterviewConfig, InterviewReport } from "@/types";
import { competencyFramework } from "./competencies";
import type { InterviewState } from "./orchestrator";
import { competencyQuestion, type PlannedQuestion } from "./planner";

type Objective = [key: string, vi: string, en: string, rubric: string];
const DATA_OBJECTIVES: Record<string, Objective[]> = {
  sql: [
    ["join-cardinality", "Một JOIN làm doanh thu tăng gấp đôi. Bạn kiểm tra quan hệ giữa hai bảng như thế nào?", "A join doubles revenue. How would you check the relationship between the two tables?", "Check key uniqueness and join cardinality before aggregating."],
    ["outer-join", "Bạn cần giữ cả khách hàng chưa mua hàng. Bạn sẽ dùng kiểu JOIN nào để lập báo cáo?", "Which join would keep customers who have never placed an order?", "Use a left join from customers and preserve unmatched rows."],
    ["window-ranking", "Bạn sẽ lấy hai sản phẩm bán chạy nhất trong từng danh mục bằng SQL như thế nào?", "How would you get the top two products within each category in SQL?", "Aggregate first, then rank within category with a window function and filter ranks."],
    ["group-filter", "Trong báo cáo doanh thu, bạn đặt điều kiện lọc từng đơn và lọc tổng theo nhóm ở đâu?", "Where would you filter individual orders and filter grouped revenue totals?", "WHERE filters rows before aggregation; HAVING filters aggregate groups."],
    ["null-aggregate", "Một số đơn có số tiền NULL. COUNT(*) và COUNT(amount) trả về gì khác nhau?", "How do COUNT(*) and COUNT(amount) differ when some amounts are NULL?", "COUNT(*) counts rows; COUNT(amount) excludes NULL amounts."],
  ],
  pipeline: [
    ["safe-retry", "Một batch chạy lại sau lỗi và nạp dữ liệu hai lần. Bạn làm thế nào để lần chạy lại an toàn?", "A retried batch loads records twice. How would you make reruns safe?", "Use stable keys and idempotent writes or replace an atomic partition."],
    ["late-load", "Một nguồn đến muộn sau lịch tổng hợp. Bạn bổ sung dữ liệu vào báo cáo theo ngày nào?", "A source arrives after the aggregation schedule. Which date should the report backfill?", "Use business/event date and backfill the affected partition."],
    ["staging", "Bạn sẽ đặt bước kiểm tra dữ liệu ở đâu trước khi công bố một bảng mới?", "Where would you validate the data before publishing a new table?", "Validate in staging and only promote after checks pass."],
    ["dependency", "Tác vụ tính doanh thu bắt đầu trước khi đủ các tệp nguồn. Bạn mô hình hóa phụ thuộc ra sao?", "A revenue job starts before all source files arrive. How would you model the dependency?", "Declare data readiness dependencies and handle timeout/retry explicitly."],
    ["incremental", "Bạn sẽ chọn mốc nào để ETL chỉ lấy dữ liệu thay đổi kể từ lần nạp trước?", "Which checkpoint would you use to load only changes since the previous ETL run?", "Use a reliable change cursor or watermark with safe ordering and late-update handling."],
  ],
  warehouse: [
    ["grain", "Một đơn có nhiều dòng hàng. Bạn chọn grain nào cho bảng phân tích số lượng theo sản phẩm?", "An order has multiple lines. What grain would you use to analyze units by product?", "The grain is one order-line item; aggregate appropriately for order-level metrics."],
    ["dimensions", "Bảng báo cáo dùng thông tin sản phẩm lặp ở mọi giao dịch. Bạn sẽ tách bảng fact và dimension như thế nào?", "Product attributes repeat in every transaction. How would you split facts and dimensions?", "Put measures and foreign keys in fact; product attributes in a dimension."],
    ["history", "Khách hàng đổi khu vực. Bạn cần giữ khu vực tại thời điểm mua hàng như thế nào?", "A customer changes region. How would you retain the region at purchase time?", "Use a historical dimension key, effective periods, or a transaction-time snapshot."],
    ["partition", "Báo cáo thường chỉ đọc bảy ngày gần nhất. Bạn chọn partition theo thuộc tính nào?", "Reports usually read the most recent seven days. Which attribute would you partition by?", "Partition by the routinely filtered reporting date and verify pruning."],
    ["additivity", "Vì sao cộng số dư tài khoản từng ngày không cho ra số dư cuối tháng?", "Why does summing daily account balances not produce a month-end balance?", "Balances are semi-additive; use the final snapshot for month-end."],
  ],
  processing: [
    ["skew", "Một partition Spark xử lý lâu hơn hẳn các partition còn lại. Dấu hiệu nào giúp xác nhận dữ liệu bị lệch?", "One Spark partition takes much longer than others. What signals would confirm data skew?", "Compare per-task input, shuffle size and durations; inspect hot keys."],
    ["lazy", "Bạn gọi nhiều phép biến đổi trên DataFrame Spark nhưng chưa thấy tác vụ chạy. Điều gì khởi động việc tính toán?", "Spark DataFrame transformations create no tasks yet. What triggers execution?", "Transformations are lazy; an action triggers execution."],
    ["memory", "Một file CSV lớn hơn bộ nhớ. Bạn xử lý file đó bằng Python theo cách nào?", "A CSV is larger than memory. How would you process it in Python?", "Read chunks or stream; retain only bounded aggregation state."],
    ["shuffle", "Vì sao phép nhóm theo khóa trong Spark thường tốn hơn phép lọc từng dòng?", "Why is a Spark group-by often more expensive than a row filter?", "Grouping can redistribute items across partitions and requires shuffle."],
    ["schema", "Spark suy luận cột mã có số 0 ở đầu thành số nguyên. Bạn sẽ giữ đúng mã bằng cách nào?", "Spark infers identifiers with leading zeros as integers. How would you preserve the values?", "Supply an explicit string schema and validate parsing."],
  ],
  quality: [
    ["missing-data", "Bạn sẽ xử lý dữ liệu bị thiếu như thế nào?", "How would you handle missing data?", "Measure missingness, inspect patterns and impact; justify deletion or imputation and validate bias."],
    ["deduplication", "Tệp khách hàng có nhiều dòng trùng email nhưng thông tin khác nhau. Bạn chọn bản ghi nào để giữ?", "Customer rows share an email but have conflicting attributes. How would you choose a record?", "Define a business key and deterministic survivorship using source/time/completeness."],
    ["freshness", "Bảng vẫn chạy thành công nhưng dữ liệu thực tế đã cũ hai ngày. Bạn đặt kiểm tra chất lượng nào?", "The job succeeds but its data is two days stale. What quality check would you add?", "Check freshness using maximum business or ingestion timestamp against an SLA."],
    ["contract", "Nguồn đột ngột đổi kiểu của cột ngày. Bạn làm sao để bảng báo cáo không nhận dữ liệu sai?", "A source changes the date column type. How would you protect the reporting table?", "Validate schema/contract, quarantine or stop publication and alert the owner."],
    ["lineage", "Một KPI báo sai giá trị. Bạn lần theo các bảng phụ thuộc để tìm nơi biến đổi sai bằng cách nào?", "A KPI value is wrong. How would you trace its upstream transformation?", "Use lineage and reconcile row counts/key metrics across source and transformation stages."],
  ],
  bi: [
    ["denominator", "Tỷ lệ chuyển đổi giảm sau khi thay định nghĩa lượt truy cập. Bạn kiểm tra mẫu số như thế nào?", "Conversion falls after redefining visits. How would you check the denominator?", "Reconcile eligibility and counts across definitions for the same period."],
    ["cohort", "Bạn đo tỷ lệ giữ chân sau bảy ngày cho người dùng mới như thế nào?", "How would you measure seven-day retention for new users?", "Define signup cohort, eligible denominator and activity on day seven."],
    ["segment", "Doanh thu tổng giảm nhưng từng kênh đại diện lại tăng. Bạn kiểm tra cách phân nhóm ra sao?", "Total revenue falls while representative channels rise. How would you investigate the segmentation?", "Check segment coverage and shifts in population mix; compare complete breakdowns."],
    ["chart", "Bộ phận kinh doanh muốn phát hiện xu hướng doanh thu theo tuần. Bạn chọn biểu đồ nào?", "Sales wants to detect weekly revenue trends. What chart would you choose?", "Use a time-series line chart with consistent intervals and clearly defined units."],
    ["causality", "Doanh thu tăng sau một chiến dịch. Bạn cần thêm dữ liệu gì để đánh giá tác động của chiến dịch?", "Revenue rises after a campaign. What would you need to estimate its impact?", "Use a valid comparison/control and account for confounders or seasonality."],
  ],
};

export function questionSimilarity(a: string, b: string): boolean {
  if (normalizeForMatch(a) === normalizeForMatch(b)) return true;
  const words = (s: string) => new Set(normalizeForMatch(s).match(/[\p{L}\p{N}]{3,}/gu) ?? []);
  const left = words(a), right = words(b);
  const overlap = [...left].filter((word) => right.has(word)).length;
  return overlap >= 4 && overlap / (left.size + right.size - overlap) >= 0.68;
}

export function recentQuestionHistory(reports: InterviewReport[], track: InterviewConfig["track"], level: InterviewConfig["level"]) {
  return reports.filter((report) => report.config.track === track && report.config.level === level).slice(0, 5)
    .flatMap((report) => report.transcript.flatMap((turn, index) => {
      if (turn.speaker !== "ai" || turn.phase !== "MAIN_QUESTION") return [];
      const question = turn.asked;
      return [{ prompt: question?.prompt ?? turn.text, objective: question?.objective,
        competencyId: question?.competencyId, score: report.transcript[index + 1]?.assessment?.score }];
    }));
}

export function chooseMainQuestion(config: InterviewConfig, state: InterviewState, plan: PlannedQuestion[], difficulty: number, target?: string) {
  const vi = config.language === "vi";
  const active = state.turns.filter((turn) => turn.speaker === "ai" && turn.phase === "MAIN_QUESTION" && turn.asked).map((turn) => turn.asked!);
  const history = config.recentQuestions ?? [];
  const fresh = (q: PlannedQuestion) => !active.some((asked) => q.id === asked.id ||
    (q.objective && asked.objective === q.objective) || questionSimilarity(asked.prompt, q.text));
  const due = (id: string | undefined) => id ? history.filter((q) => q.competencyId === id) : [];
  const previous = (q: PlannedQuestion) => history.some((asked) =>
    (q.objective && asked.objective === q.objective) || questionSimilarity(asked.prompt, q.text));
  const isTechnical = ["technical", "hybrid", "resume", "system_design"].includes(config.type);
  const reserved = plan[state.mainIdx];
  if ((!isTechnical || reserved?.source === "cv" || reserved?.id.startsWith("ai-")) && reserved && fresh(reserved) && !previous(reserved)) return reserved;
  const topics = isTechnical ? competencyFramework(config.track, config.language, difficulty) : [];
  const slots = topics.flatMap((topic) => {
    const prefix = `${config.track}:${topic.id}:`;
    const specified = config.track === "data" && difficulty >= 1 && difficulty <= 3 ? DATA_OBJECTIVES[topic.id] : undefined;
    if (specified) return specified.map(([key, vietnamese, english, rubric]): PlannedQuestion => ({
      id: prefix + key, objective: prefix + key, text: vi ? vietnamese : english, source: "bank",
      topic: topic.topic, competencyId: topic.id, difficulty, kind: key === "group-filter" ? "theory" : "scenario",
      keyPoints: [rubric], reference: rubric, followups: [topic.probe], commonMistakes: topic.misconceptions,
    }));
    const concepts = (difficulty >= 3 ? topic.advanced : topic.core).split(/,\s*|\s+and\s+/).filter(Boolean);
    return [competencyQuestion(config, topic.id, "troubleshooting", difficulty)!, ...concepts.map((concept, i): PlannedQuestion => ({
      id: prefix + concept, objective: prefix + concept, source: "bank", topic: topic.topic, competencyId: topic.id, difficulty,
      kind: i % 2 === 0 ? "theory" : "scenario", keyPoints: [concept, topic.competency], followups: [topic.probe], commonMistakes: topic.misconceptions,
      text: i % 2 === 0 ? (vi ? `Bạn sẽ dùng ${concept} khi nào?` : `When would you use ${concept}?`)
        : (vi ? `Bạn kiểm chứng quyết định sử dụng ${concept} bằng cách nào?` : `How would you validate a decision to use ${concept}?`),
    }))];
  });
  const candidates = [...slots, ...plan].filter(fresh);
  const priority = (q: PlannedQuestion) => {
    const past = due(q.competencyId);
    const weak = past.some((item) => item.score != null && item.score < 6);
    const covered = active.filter((asked) => asked.competencyId === q.competencyId).length;
    const skill = config.cvSkills?.some((item) => item.length > 2 && q.keyPoints.join(" ").toLowerCase().includes(item.toLowerCase()));
    return (previous(q) ? 120 : 0) + covered * (state.mainIdx < 5 ? 30 : 16) +
      (q.competencyId ? Math.min(past.length, 5) : 12) - (weak ? 4 : 0) - (skill ? 1 : 0) - (q.competencyId === target ? 3 : 0);
  };
  return candidates.sort((a, b) => priority(a) - priority(b))[0];
}
