// Run: npx tsx --tsconfig tsconfig.json scripts/room-machine-selftest.ts
import assert from "node:assert/strict";
import { initialRoomState, roomReducer, type RoomAction, type RoomState } from "../src/core/interview/room-machine";

let n = 0;
const test = (name: string, fn: () => void) => {
  fn();
  n++;
  console.log("ok  -", name);
};
const run = (s: RoomState, ...as: RoomAction[]) => as.reduce(roomReducer, s);

const reply = (requestId: number, text = "Hello, tell me about yourself please.", phase: "INTRO" | "MAIN_QUESTION" | "FOLLOW_UP" | "COMPLETED" = "INTRO", isFollowUp = false, t = 1000): RoomAction => ({
  type: "AI_REPLY", requestId, reply: text, nextPhase: phase, nextIdx: 0, nextFollowUps: 0, isFollowUp, t,
});

/** A room that already has the greeting spoken and is waiting for the candidate. */
const waiting = (): RoomState => run(initialRoomState("vi"), { type: "START", t: 0 }, reply(1), { type: "AI_SPOKEN" });

test("skip only submits once during a question and preserves an unfinished answer", () => {
  const intro = waiting();
  const skip = { type: "SKIP_QUESTION", t: 2500 } as const;
  assert.equal(roomReducer(intro, skip), intro);
  const question: RoomState = { ...intro, phase: "MAIN_QUESTION", mainIdx: 1 };
  const drafting = roomReducer(question, { type: "EDIT_DRAFT", text: "Em đang trả lời" });
  assert.equal(roomReducer(drafting, skip), drafting);
  const submitted = roomReducer(question, skip);
  assert.equal(submitted.turns.at(-1)?.text, "Cho em bỏ qua câu này.");
  assert.equal(submitted.request?.kind, "turn");
  assert.equal(roomReducer(submitted, skip), submitted);
});

test("START issues exactly one greeting request, even if dispatched twice", () => {
  const s = run(initialRoomState("vi"), { type: "START", t: 0 }, { type: "START", t: 1 });
  assert.equal(s.status, "thinking");
  assert.deepEqual(s.request, { id: 1, kind: "turn" });
  assert.equal(s.nextRequestId, 2);
});

test("AI reply moves to asking, then waiting after the voice ends", () => {
  let s = run(initialRoomState("vi"), { type: "START", t: 0 }, reply(1));
  assert.equal(s.status, "asking");
  assert.equal(s.turns.length, 1);
  s = run(s, { type: "AI_SPOKEN" });
  assert.equal(s.status, "waiting");
});

test("stale AI replies are ignored (late response after a retry or finish)", () => {
  const s = run(initialRoomState("vi"), { type: "START", t: 0 }, reply(99));
  assert.equal(s.status, "thinking");
  assert.equal(s.turns.length, 0);
});

test("mashing Space never leaves an invalid state and never loses the draft", () => {
  let s = waiting();
  for (let i = 0; i < 101; i++) s = roomReducer(s, { type: "TOGGLE_MIC", t: 2000 + i * 10 });
  // odd number of toggles from waiting -> listening
  assert.equal(s.status, "listening");
  s = run(s, { type: "SPEECH", t: 4000, interim: "", final: "xin chao" });
  for (let i = 0; i < 50; i++) s = roomReducer(s, { type: "TOGGLE_MIC", t: 5000 + i });
  assert.ok(s.status === "waiting" || s.status === "listening");
  assert.equal(s.draft, "xin chao");
  assert.equal(s.listenStartedAt === null, s.status === "waiting");
});

test("Space is ignored while thinking, finishing, in error and when done", () => {
  const thinking = run(waiting(), { type: "EDIT_DRAFT", text: "my answer here" }, { type: "SEND", t: 3000 });
  assert.equal(thinking.status, "thinking");
  assert.equal(roomReducer(thinking, { type: "TOGGLE_MIC", t: 3100 }), thinking);
  const err = run(thinking, { type: "REQUEST_FAILED", requestId: thinking.request!.id, message: "boom" });
  assert.equal(roomReducer(err, { type: "TOGGLE_MIC", t: 3200 }).status, "error");
});

test("barge-in: Space while the interviewer is talking cuts to listening", () => {
  const asking = run(initialRoomState("vi"), { type: "START", t: 0 }, reply(1));
  const s = roomReducer(asking, { type: "TOGGLE_MIC", t: 1500 });
  assert.equal(s.status, "listening");
});

test("Esc (STOP_AI) only stops the interviewer; typing also cuts the voice", () => {
  const asking = run(initialRoomState("vi"), { type: "START", t: 0 }, reply(1));
  assert.equal(roomReducer(asking, { type: "STOP_AI" }).status, "waiting");
  const typed = roomReducer(asking, { type: "EDIT_DRAFT", text: "a" });
  assert.equal(typed.status, "waiting");
  assert.equal(typed.draft, "a");
  assert.equal(roomReducer(waiting(), { type: "STOP_AI" }).status, "waiting");
});

test("empty answers cannot be sent", () => {
  const s = waiting();
  assert.equal(roomReducer(s, { type: "SEND", t: 3000 }), s);
  assert.equal(roomReducer(run(s, { type: "EDIT_DRAFT", text: "   " }), { type: "SEND", t: 3000 }).status, "waiting");
});

test("sending a typed answer: text mode, no voice metrics, one request", () => {
  const s = run(waiting(), { type: "EDIT_DRAFT", text: "ờ tôi dùng B-tree index" }, { type: "SEND", t: 5000 });
  const u = s.turns[s.turns.length - 1];
  assert.equal(s.status, "thinking");
  assert.equal(u.speaker, "user");
  assert.equal(u.inputMode, "text");
  assert.equal(u.durationSec, undefined);
  assert.ok((u.fillerCount ?? 0) >= 1);
  assert.equal(s.draft, "");
  assert.equal(roomReducer(s, { type: "SEND", t: 5001 }), s); // double submit ignored
});

test("voice metrics: speaking time excludes silence and the trailing auto-send wait", () => {
  let s = waiting();
  s = roomReducer(s, { type: "TOGGLE_MIC", t: 10_000 });
  s = roomReducer(s, { type: "SPEECH", t: 12_000, interim: "", final: "first part" }); // 2s thinking before speaking -> silence
  s = roomReducer(s, { type: "SPEECH", t: 13_000, interim: "", final: "second part" }); // 1s gap: not silence
  s = roomReducer(s, { type: "SPEECH", t: 17_000, interim: "", final: "third part" }); // 4s pause -> silence
  s = roomReducer(s, { type: "SEND", t: 18_500 }); // 1.5s trailing wait
  const u = s.turns[s.turns.length - 1];
  assert.equal(u.inputMode, "voice");
  assert.equal(u.text, "first part second part third part");
  assert.equal(u.silenceSec, 6); // 2s + 4s
  assert.equal(u.durationSec, 1); // 8.5s listened - 1.5s trailing - 6s silence
});

test("failed request keeps the answer and RETRY resends without duplicating it", () => {
  const sent = run(waiting(), { type: "EDIT_DRAFT", text: "my careful answer" }, { type: "SEND", t: 5000 });
  const failed = run(sent, { type: "REQUEST_FAILED", requestId: sent.request!.id, message: "network" });
  assert.equal(failed.status, "error");
  assert.equal(failed.turns.filter((t) => t.speaker === "user").length, 1);
  const retried = roomReducer(failed, { type: "RETRY" });
  assert.equal(retried.status, "thinking");
  assert.equal(retried.turns.filter((t) => t.speaker === "user").length, 1);
  assert.notEqual(retried.request!.id, sent.request!.id);
  const ok = roomReducer(retried, reply(retried.request!.id, "Next question please?", "MAIN_QUESTION", false, 7000));
  assert.equal(ok.status, "asking");
  assert.equal(ok.turns.length, 3);
});

test("a late response from the failed attempt is ignored after retry", () => {
  const sent = run(waiting(), { type: "EDIT_DRAFT", text: "answer text" }, { type: "SEND", t: 5000 });
  const oldId = sent.request!.id;
  const retried = run(sent, { type: "REQUEST_FAILED", requestId: oldId, message: "x" }, { type: "RETRY" });
  const late = roomReducer(retried, reply(oldId, "stale", "MAIN_QUESTION"));
  assert.equal(late, retried);
});

test("COMPLETED phase blocks composing; FINISH -> FINISHED", () => {
  let s = run(waiting(), { type: "EDIT_DRAFT", text: "last answer" }, { type: "SEND", t: 5000 });
  s = roomReducer(s, reply(s.request!.id, "Thank you, we are done.", "COMPLETED", false, 6000));
  s = roomReducer(s, { type: "AI_SPOKEN" });
  assert.equal(roomReducer(s, { type: "TOGGLE_MIC", t: 7000 }), s);
  assert.equal(roomReducer(s, { type: "EDIT_DRAFT", text: "x" }), s);
  s = roomReducer(s, { type: "FINISH" });
  assert.equal(s.status, "finishing");
  s = roomReducer(s, { type: "FINISHED", requestId: s.request!.id });
  assert.equal(s.status, "done");
});

test("failed evaluation can be retried as an evaluation, not a turn", () => {
  let s = run(waiting(), { type: "FINISH" });
  s = roomReducer(s, { type: "REQUEST_FAILED", requestId: s.request!.id, message: "x" });
  assert.equal(s.error?.kind, "evaluate");
  s = roomReducer(s, { type: "RETRY" });
  assert.equal(s.status, "finishing");
  assert.equal(s.request?.kind, "evaluate");
});

test("RESTORE: after an AI line -> waiting; after an unanswered user line -> error to resend", () => {
  const base = waiting();
  const saved = { language: "vi" as const, turns: base.turns, phase: base.phase, mainIdx: 0, followUps: 0, draft: "half typed" };
  const r = roomReducer(initialRoomState("vi"), { type: "RESTORE", saved });
  assert.equal(r.status, "waiting");
  assert.equal(r.draft, "half typed");
  const withUser = run(base, { type: "EDIT_DRAFT", text: "answer" }, { type: "SEND", t: 5000 });
  const r2 = roomReducer(initialRoomState("vi"), { type: "RESTORE", saved: { ...saved, turns: withUser.turns } });
  assert.equal(r2.status, "error");
  assert.equal(roomReducer(r2, { type: "RETRY" }).status, "thinking");
});

console.log(`\n${n} tests passed`);
