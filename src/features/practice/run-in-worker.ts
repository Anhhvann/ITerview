export interface TestResult {
  label: string;
  passed: boolean;
  got: string;
  expected: string;
  error?: string;
}

export interface RunInput {
  code: string;
  functionName: string;
  tests: { label: string; input: unknown[]; expected: unknown }[];
  timeoutMs?: number;
}

/** Runs inside the worker. Kept as a string so it can be turned into a Blob URL. */
const WORKER_SOURCE = `
self.onmessage = (e) => {
  const { code, functionName, tests } = e.data;
  // The sandbox has no DOM or storage; also cut network and nested workers.
  for (const k of ["fetch", "XMLHttpRequest", "WebSocket", "importScripts", "Worker", "SharedWorker", "EventSource"]) {
    try { self[k] = undefined; } catch (_) {}
  }
  let fn = null;
  try {
    fn = new Function(code + "\\nreturn typeof " + functionName + " === 'function' ? " + functionName + " : null;")();
  } catch (err) {
    self.postMessage([{ label: "Syntax Error", passed: false, got: "Error", expected: "Valid JS", error: String(err && err.message || err) }]);
    return;
  }
  if (!fn) {
    self.postMessage([{ label: "Compile Check", passed: false, got: "undefined", expected: "function " + functionName, error: 'Function "' + functionName + '" not found.' }]);
    return;
  }
  const out = [];
  for (const tc of tests) {
    try {
      const got = fn(...JSON.parse(JSON.stringify(tc.input)));
      out.push({ label: tc.label, passed: JSON.stringify(got) === JSON.stringify(tc.expected), got: String(JSON.stringify(got)), expected: JSON.stringify(tc.expected) });
    } catch (err) {
      out.push({ label: tc.label, passed: false, got: "Runtime Error", expected: JSON.stringify(tc.expected), error: String(err && err.message || err) });
    }
  }
  self.postMessage(out);
};
`;

/** Executes user code off the main thread; an infinite loop is killed after the timeout. */
export function runInWorker({ code, functionName, tests, timeoutMs = 3000 }: RunInput): Promise<TestResult[]> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    const worker = new Worker(url);
    const done = (r: TestResult[]) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(r);
    };
    const timer = setTimeout(
      () => done([{ label: "Timeout", passed: false, got: "—", expected: "< " + timeoutMs / 1000 + "s", error: `Code ran longer than ${timeoutMs / 1000}s (possible infinite loop).` }]),
      timeoutMs
    );
    worker.onmessage = (e) => done(e.data as TestResult[]);
    worker.onerror = (e) => done([{ label: "Runtime Error", passed: false, got: "Error", expected: "—", error: e.message }]);
    worker.postMessage({ code, functionName, tests });
  });
}
