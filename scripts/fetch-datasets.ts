/**
 * Downloads the open interview-question datasets used as seed ideas into data/external/
 * and writes data/external/MANIFEST.json (source, revision, license, size, sha256, date).
 *
 *   npx tsx scripts/fetch-datasets.ts
 *
 * Files are data only (JSON / CSV / Markdown); nothing downloaded is executed.
 * See docs/datasets.md for what each source is used for and its licence status.
 */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Source = {
  id: string;
  name: string;
  homepage: string;
  license: string;
  /** Where to ask for the current revision (commit sha). */
  revisionApi: string;
  revisionField: string;
  files: { url: (rev: string) => string; path: string }[];
};

const SOURCES: Source[] = [
  {
    id: "hf-ali-alkhars-interviews",
    name: "ali-alkhars/interviews (Hugging Face)",
    homepage: "https://huggingface.co/datasets/ali-alkhars/interviews",
    license: "Không khai báo trên Hugging Face; README liệt kê nguồn gốc từ các repo GitHub và một dataset Kaggle",
    revisionApi: "https://huggingface.co/api/datasets/ali-alkhars/interviews",
    revisionField: "sha",
    files: ["README.md", "interviews_dataset.json"].map((f) => ({
      path: f, url: (rev: string) => `https://huggingface.co/datasets/ali-alkhars/interviews/resolve/${rev}/${f}`,
    })),
  },
  {
    id: "hf-aiman1234-interview-questions",
    name: "Aiman1234/Interview-questions (Hugging Face)",
    homepage: "https://huggingface.co/datasets/Aiman1234/Interview-questions",
    license: "Thẻ license: other (không ghi rõ điều khoản)",
    revisionApi: "https://huggingface.co/api/datasets/Aiman1234/Interview-questions",
    revisionField: "sha",
    files: ["README.md", "information.csv"].map((f) => ({
      path: f, url: (rev: string) => `https://huggingface.co/datasets/Aiman1234/Interview-questions/resolve/${rev}/${f}`,
    })),
  },
  {
    id: "gh-ai-engineering-interview-questions",
    name: "pallavi-shekhar/ai-engineering-interview-questions-company-wise (GitHub)",
    homepage: "https://github.com/pallavi-shekhar/ai-engineering-interview-questions-company-wise",
    license: "Apache-2.0",
    revisionApi: "https://api.github.com/repos/pallavi-shekhar/ai-engineering-interview-questions-company-wise/commits/main",
    revisionField: "sha",
    files: ["README.md", "LICENSE"].map((f) => ({
      path: f, url: (rev: string) => `https://raw.githubusercontent.com/pallavi-shekhar/ai-engineering-interview-questions-company-wise/${rev}/${f}`,
    })),
  },
];

const ROOT = join(process.cwd(), "data", "external");

async function main() {
  const manifest = [];
  for (const source of SOURCES) {
    const meta = await fetch(source.revisionApi, { headers: { "User-Agent": "dataset-fetch" } }).then((r) => r.json());
    const revision = String(meta[source.revisionField] ?? "main");
    const dir = join(ROOT, source.id);
    mkdirSync(dir, { recursive: true });
    const files = [];
    for (const file of source.files) {
      const res = await fetch(file.url(revision));
      if (!res.ok) throw new Error(`${source.id}/${file.path}: HTTP ${res.status}`);
      const body = Buffer.from(await res.arrayBuffer());
      writeFileSync(join(dir, file.path), body);
      files.push({ path: file.path, bytes: body.length, sha256: createHash("sha256").update(body).digest("hex") });
    }
    manifest.push({ id: source.id, name: source.name, homepage: source.homepage, license: source.license, revision, fetchedAt: new Date().toISOString(), files });
    console.log(`${source.id} @ ${revision.slice(0, 10)}: ${files.map((f) => `${f.path} ${f.bytes}B`).join(", ")}`);
  }
  writeFileSync(join(ROOT, "MANIFEST.json"), JSON.stringify(manifest, null, 2) + "\n");
}

void main().catch((err) => { console.error(err); process.exit(1); });
