import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { NextRequest } from "next/server";
import { POST } from "../src/app/api/v1/interview/session/route";
import { createInterview, getInterview } from "@/core/interview/session-db";
import { questionSimilarity, recentQuestionHistory } from "@/core/interview/dynamic-plan";
import { initialInterview, type AskedQuestion, type InterviewState } from "@/core/interview/orchestrator";
import { initialRoomState, roomReducer } from "@/core/interview/room-machine";
import type { AIConfig, InterviewConfig, InterviewReport, InterviewTurn } from "@/types";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const expectedEngine = process.env.INTERVIEW_DEBUG_ENGINE || "local";
process.env.INTERVIEW_DB_PATH = join(mkdtempSync(join(tmpdir(), "iterview-debug-")), "interviews.sqlite");
if (!process.env.NODE_ENV) Object.assign(process.env, { NODE_ENV: "development" });

const config: InterviewConfig = {
  track: "data", level: "Junior", type: "technical", language: "vi", pressure: "friendly",
  feedbackMode: "mock", personaId: "linh-techlead", questionCount: 5, durationMinutes: 25,
  recentQuestions: [],
};
const failing: Partial<AIConfig> = { provider: "local", baseUrl: "http://127.0.0.1:1/v1" };
const sameCV = { ...config, type: "hybrid" as const, cvSkills: ["PostgreSQL", "Python"],
  cvText: "PROJECTS\nRetail Insights\n- Built a sales reporting pipeline with PostgreSQL and Python." };
const emit = (name: string, result: unknown) => console.log("RESULT", name, JSON.stringify(result));

function session(profile: InterviewConfig, aiConfig?: Partial<AIConfig>, seeded?: InterviewState) {
  const id = `sess_${randomUUID().replace(/-/g, "")}`;
  const token = randomBytes(32).toString("hex");
  const read = () => getInterview(id, token);
  if (seeded) createInterview(id, token, profile, seeded);
  const post = async (body: object) => {
    const response = await POST(new NextRequest(`http://localhost/api/v1/interview/session?id=${id}`, {
      method: "POST", headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify({ aiConfig, ...body }),
    }));
    const data = await response.json();
    assert.ok(response.ok, JSON.stringify(data));
    return data;
  };
  return {
    post, read,
    async begin() {
      await post({ action: "turn", config: profile });
      await this.answer("Em từng sử dụng PostgreSQL để tổng hợp đơn hàng và Python để kiểm tra dữ liệu.");
    },
    async answer(text: string, extra?: Partial<InterviewTurn>) {
      const expectedTurn = read()!.state.turns.at(-1)!.id;
      const answer = { id: `answer-${randomUUID()}`, text, ...extra };
      const request = { action: "turn", answer, expectedTurn };
      await post(request);
      return { request, state: read()!.state };
    },
    current: () => read()!.state.turns.at(-1)!,
    finish: async () => (await post({ action: "finish" })).report as InterviewReport,
  };
}

async function diversity() {
  const reports: InterviewReport[] = [];
  const series: AskedQuestion[][] = [];
  for (let n = 0; n < 5; n++) {
    const current = session({ ...sameCV, recentQuestions: recentQuestionHistory(reports, "data", "Junior") }, failing);
    await current.begin();
    while (current.read()!.state.phase !== "COMPLETED") await current.answer("Cho em bỏ qua câu này.");
    const report = await current.finish();
    const questions = report.transcript.flatMap((turn) => turn.phase === "MAIN_QUESTION" && turn.asked ? [turn.asked] : []);
    assert.equal(questions.length, 5);
    series.push(questions);
    reports.unshift(report);
    emit(`diversity-${n + 1}`, questions.map(({ prompt, competencyId, objective }) => ({ prompt, competencyId, objective })));
  }
  for (let n = 1; n < series.length; n++) {
    const previous = series[n - 1];
    const exact = series[n].filter((q) => previous.some((p) => q.prompt === p.prompt)).length;
    const semantic = series[n].filter((q) => previous.some((p) => (q.objective && p.objective === q.objective) || questionSimilarity(q.prompt, p.prompt))).length;
    assert.ok(semantic <= 1, `Runs ${n}/${n + 1}: ${semantic}/5 duplicate objectives`);
    emit(`overlap-${n}-${n + 1}`, { exact, semantic, denominator: 5 });
  }
}

const missing: AskedQuestion = {
  id: "quality-missing-data", objective: "data:quality:missing-data", prompt: "Bạn sẽ xử lý dữ liệu bị thiếu như thế nào?",
  text: "Bạn sẽ xử lý dữ liệu bị thiếu như thế nào?", source: "bank", topic: "Chất lượng và quản trị dữ liệu",
  competencyId: "quality", kind: "scenario", difficulty: 2, assisted: false, strategy: "TOPIC_TRANSITION",
  keyPoints: ["Đo tỷ lệ và xem cơ chế thiếu dữ liệu.", "Cân nhắc xóa hoặc điền giá trị và kiểm tra sai lệch."],
  followups: ["Bạn kiểm tra thiên lệch sau xử lý bằng cách nào?"], commonMistakes: ["Thay mọi giá trị thiếu bằng 0."],
};

function seeded(question = missing, prior: InterviewTurn[] = [], profile = config): InterviewState {
  return { ...initialInterview(profile, Date.now()), phase: "MAIN_QUESTION", mainIdx: 1, turns: [...prior, {
    id: "ai-sample", speaker: "ai", timestamp: new Date().toISOString(), phase: "MAIN_QUESTION", text: question.prompt, asked: question,
  }] };
}

async function failure() {
  const current = session(config, failing, seeded());
  const { request } = await current.answer("Em sẽ đo tỷ lệ dữ liệu thiếu rồi kiểm tra nguyên nhân.");
  await current.post(request);
  const saved = current.read()!.state.turns.filter((turn) => turn.speaker === "user");
  assert.equal(saved.length, 1);
  assert.equal(saved[0].assessment?.status, "EVALUATION_FAILED");
  assert.equal(saved[0].assessment.score, null);
  const report = await current.finish();
  assert.equal(report.competencyResults?.status, "EVALUATION_FAILED");
  emit("failure", { answerCount: saved.length, status: saved[0].assessment.status,
    reason: saved[0].assessment.failureReason, reportStatus: report.competencyResults?.status });
}

const answers: Record<string, string> = {
  sql: "Em kiểm tra khóa ở hai phía có duy nhất không, so COUNT(*) trước và sau JOIN, rồi nhóm theo khóa để tìm bản ghi bị nhân. Nếu một phía có nhiều dòng, em tổng hợp dữ liệu ở đúng grain trước khi JOIN.",
  pipeline: "Em cứ INSERT lại toàn bộ file sau mỗi lần lỗi. Mỗi lần nạp chạy độc lập nên không thể tạo dữ liệu trùng.",
  warehouse: "Em lưu một dòng cho mỗi dòng hàng để tính số lượng theo sản phẩm. Sau đó em nhóm theo mã sản phẩm.",
  processing: "Em so sánh thời gian và lượng dữ liệu của từng task, đặc biệt là shuffle read và kích thước partition. Sau đó em đếm các khóa có tần suất lớn để xác minh dữ liệu lệch.",
  quality: "Em đo tỷ lệ dữ liệu thiếu theo cột và theo nhóm khách hàng, kiểm tra thiếu có liên quan kết quả không. Em chỉ xóa khi tỷ lệ nhỏ và ít rủi ro thiên lệch, hoặc thử median, rồi so phân phối trước và sau.",
  bi: "Em kiểm tra hai mẫu số được tính trên cùng khoảng thời gian và cùng tập đối tượng. Em tính lại cả hai công thức trên cùng dữ liệu trước khi kết luận xu hướng thay đổi.",
};

async function scoring() {
  const current = session(config);
  await current.begin();
  while (current.read()!.state.phase !== "COMPLETED") {
    const question = current.current();
    if (question.phase === "FOLLOW_UP") { await current.answer("Cho em bỏ qua câu này."); continue; }
    const competency = question.asked?.competencyId ?? "sql";
    let text = answers[competency];
    const voice = question.asked?.objective === "data:sql:join-cardinality";
    if (voice) {
      let room = roomReducer(initialRoomState("vi"), { type: "SERVER_ROOM", saved: {
        language: "vi", turns: [question], phase: "MAIN_QUESTION", mainIdx: 1, followUps: 0, draft: "",
      } });
      room = roomReducer(room, { type: "TOGGLE_MIC", t: 1000 });
      room = roomReducer(room, { type: "SPEECH", t: 2000, interim: "transcript chưa hoàn chỉnh" });
      room = roomReducer(room, { type: "SPEECH", t: 5000, interim: "", final: text });
      room = roomReducer(room, { type: "SEND", t: 5300 });
      text = room.turns.at(-1)!.text;
      assert.equal(text, answers[competency]);
    }
    await current.answer(text, voice ? { inputMode: "voice", durationSec: 4, silenceSec: 1 } : undefined);
  }
  const report = await current.finish();
  const database = current.read()!;
  const scored = report.questionEvaluations.filter((q) => q.score !== null);
  assert.equal(scored.length, 5);
  assert.equal(database.report?.engineUsed, expectedEngine);
  assert.ok(database.state.turns.some((turn) => turn.inputMode === "voice" && turn.text === answers.sql && turn.assessment?.engine === expectedEngine));
  emit("scoring", { score: report.totalScore, coverage: report.competencyResults?.coverage, rubric: report.competencyResults?.criterionScores,
    scores: scored.map(({ question, userAnswer, score, feedback, evidence, status }) => ({ question, userAnswer, score, feedback, evidence, status })) });
  emit("voice", { simulatedFinalTranscript: true, storedAndGraded: true });
}

async function adaptation() {
  const examples = [
    ["correct", answers.quality, ["DEEP_DIVE", "SCENARIO"]],
    ["wrong", "Em thay mọi giá trị thiếu bằng 0 vì số 0 làm cho dữ liệu chính xác hơn.", ["CHALLENGE"]],
    ["partial", "Em sẽ xóa các dòng bị thiếu.", ["FOLLOW_UP"]],
    ["unknown", "Em chưa biết phần này.", ["HINT"]],
    ["rephrase", "Anh có thể giải thích rõ hơn câu hỏi được không?", ["REPHRASE"]],
  ];
  for (const [label, text, expected] of examples as [string, string, string[]][]) {
    const current = session(config, undefined, seeded());
    const { state } = await current.answer(text);
    const assessed = state.turns.at(-2)?.assessment;
    emit(`adaptation-${label}`, { intent: assessed?.intent, action: assessed?.nextAction,
      score: assessed?.score, engine: assessed?.engine, response: state.turns.at(-1)?.text });
    assert.equal(assessed?.engine, expectedEngine);
    assert.ok(expected.includes(assessed.nextAction), label);
  }
  const prior: InterviewTurn[] = [
    { id: "intro-user", speaker: "user", phase: "INTRO", timestamp: "", text: "Em từng dùng PostgreSQL trong pipeline dữ liệu bán hàng." },
    ...Array.from({ length: 6 }, (_, i): InterviewTurn => ({
      id: `prior-${i}`, speaker: i % 2 === 0 ? "ai" : "user", phase: "MAIN_QUESTION", timestamp: "",
      text: i % 2 === 0 ? "Bạn kiểm tra tính nhất quán thế nào?" : "Em đối chiếu kết quả với dữ liệu gốc.",
    })),
  ];
  const memoryQuestion = { ...missing, prompt: "Với hệ quản trị cơ sở dữ liệu bạn đã nhắc tới lúc giới thiệu, bạn kiểm tra giá trị thiếu bằng điều kiện SQL nào?",
    keyPoints: ["Use IS NULL for unknown values."] };
  const current = session(config, undefined, seeded(memoryQuestion, prior));
  const { state } = await current.answer("Em dùng IS NULL, sau đó đếm số bản ghi thiếu theo nhóm. Anh có thể đào sâu điểm liên quan đến hệ quản trị em đã nêu.");
  const reply = state.turns.at(-1)!.text;
  emit("memory", { engine: state.turns.at(-2)?.assessment?.engine, reply,
    correctMention: /PostgreSQL/i.test(reply), falseAttribution: /\b(?:MySQL|MongoDB)\b/i.test(reply) });
  assert.doesNotMatch(reply, /\b(?:MySQL|MongoDB)\b/i);
  assert.match(reply, /PostgreSQL/i);
}

const benchmarkCases = [
  {
    track: "data", topic: "SQL", competencyId: "sql",
    prompt: "Bạn cần giữ cả khách hàng chưa mua hàng khi kết hợp bảng khách hàng và đơn hàng. Bạn dùng kiểu JOIN nào và đặt bảng nào bên trái?",
    rubric: ["Dùng LEFT JOIN.", "Đặt khách hàng ở bên trái để giữ khách hàng không có đơn."],
    answers: [
      ["Đúng", 7, 10, "Dùng LEFT JOIN với khách hàng ở bên trái và đơn hàng ở bên phải. Nối theo mã khách hàng nên khách chưa mua vẫn có dòng, với cột của đơn hàng là NULL."],
      ["Thiếu ý", 4, 7, "Em dùng LEFT JOIN."],
      ["Sai", 0, 3, "Dùng INNER JOIN vì nó giữ cả khách hàng không có bản ghi tương ứng bên đơn hàng."],
      ["Lạc đề", 0, 2, "Em sẽ đổi màu nút gửi trên giao diện sang màu xanh."],
    ],
  },
  {
    track: "frontend", topic: "HTML", competencyId: "accessibility",
    prompt: "Bạn sẽ làm gì để ô nhập email có nhãn mà trình đọc màn hình nhận biết được? Hãy đưa ví dụ ngắn.",
    rubric: ["Dùng phần tử label liên kết với input.", "Ví dụ có thuộc tính for của label trùng id của input, hoặc đặt input trong label."],
    answers: [
      ["Đúng", 7, 10, 'Em dùng <label for="email">Email</label> và <input id="email" type="email">. Giá trị for trùng id giúp nhãn liên kết với ô nhập.'],
      ["Thiếu ý", 4, 7, "Em dùng thẻ label để đặt tên cho ô nhập nhưng chưa có ví dụ."],
      ["Sai", 0, 3, "Chỉ cần đặt văn bản Email trong một thẻ div cạnh ô nhập. Trình đọc màn hình luôn tự liên kết hai phần tử."],
      ["Lạc đề", 0, 2, "Em thường đặt tên nhánh Git theo ngày bắt đầu công việc."],
    ],
  },
  {
    track: "software", topic: "HTTP", competencyId: "web",
    prompt: "Theo ngữ nghĩa HTTP, vì sao gửi lại cùng một yêu cầu PUT có thể có tính lũy đẳng dù mã trạng thái ở hai lần khác nhau?",
    rubric: ["Hiệu lực dự kiến trên máy chủ của nhiều yêu cầu giống với một yêu cầu.", "Mã trạng thái có thể khác, ví dụ tạo mới trả 201 và cập nhật trả 200 hoặc 204."],
    answers: [
      ["Đúng", 7, 10, "PUT cùng nội dung vào cùng URI cho ra cùng trạng thái tài nguyên. Lần đầu có thể tạo mới và trả 201, lần sau thay bằng cùng nội dung và trả 200 hoặc 204."],
      ["Thiếu ý", 4, 7, "Lặp lại yêu cầu PUT đó thì tài nguyên vẫn có cùng trạng thái."],
      ["Sai", 0, 3, "Lũy đẳng có nghĩa là mọi lần bắt buộc trả cùng mã trạng thái, nên 201 rồi 200 chứng tỏ PUT không có tính lũy đẳng."],
      ["Lạc đề", 0, 2, "Em dùng dấu cách để căn lề trong hàm sắp xếp."],
    ],
  },
] as const;

async function benchmark() {
  for (const group of benchmarkCases) {
    const profile: InterviewConfig = { ...config, track: group.track };
    const question: AskedQuestion = {
      ...missing, id: `benchmark-${group.track}`, objective: `benchmark:${group.track}`,
      prompt: group.prompt, text: group.prompt, topic: group.topic, competencyId: group.competencyId,
      keyPoints: [...group.rubric], commonMistakes: [], followups: [],
    };
    const results = await Promise.all(group.answers.map(async ([label, min, max, answer]) => {
      const current = session(profile, undefined, seeded(question, [], profile));
      const { state } = await current.answer(answer);
      const assessment = state.turns.find((turn) => turn.speaker === "user")?.assessment;
      const score = assessment?.score ?? null;
      const fromProvider = assessment?.engine === expectedEngine;
      const matches = fromProvider && score !== null && score >= min && score <= max &&
        (label !== "Lạc đề" || assessment?.intent === "off_topic");
      return { label, min, max, answer, score, matches, engine: assessment?.engine,
        intent: assessment?.intent, status: assessment?.status, action: assessment?.nextAction,
        failureReason: assessment?.failureReason, feedback: assessment?.feedback, evidence: assessment?.evidence };
    }));
    emit("benchmark", { track: group.track, prompt: group.prompt, rubric: group.rubric, results });
  }
}

async function main() {
  const selection = new Set(process.argv.slice(2));
  const run = (label: string) => !selection.size || selection.has(label);
  if (run("diversity")) await diversity();
  if (run("failure")) await failure();
  if (run("scoring")) await scoring();
  if (run("adaptation")) await adaptation();
  if (selection.has("benchmark")) await benchmark();
}
void main().catch((error) => { console.error(error); process.exitCode = 1; });
