import vm from "node:vm";
import type { CodingChallenge } from "@/types";

/**
 * Runs the reference solution against the generated tests (server side, 2s cap).
 * Tests the solution disagrees with are dropped as untrustworthy; the challenge needs >=3 left.
 * Note: node:vm is not a hard security boundary. The code comes from our own prompt, which only
 * carries enumerated values (track, difficulty), never free user text.
 */
export function verifyChallenge(ch: CodingChallenge): CodingChallenge | null {
  const script = `
    (function () {
      ${ch.solutionCode}
      const fn = typeof ${ch.functionName} === "function" ? ${ch.functionName} : null;
      if (!fn) return null;
      return __tests.map(function (t) {
        try {
          const got = fn.apply(null, JSON.parse(JSON.stringify(t.input)));
          return JSON.stringify(got) === JSON.stringify(t.expected);
        } catch (e) { return false; }
      });
    })()`;
  let results: unknown;
  try {
    const ctx = vm.createContext({ __tests: JSON.parse(JSON.stringify(ch.testCases)) }, { codeGeneration: { strings: false, wasm: false } });
    results = new vm.Script(script).runInContext(ctx, { timeout: 2000 });
  } catch {
    return null;
  }
  if (!Array.isArray(results)) return null;
  const kept = ch.testCases.filter((_, i) => results[i] === true);
  if (kept.length < 3) return null;
  return { ...ch, testCases: kept };
}
