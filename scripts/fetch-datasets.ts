/**
 * Downloads the open interview-question datasets used as seed ideas into data/external/
 * and writes data/external/MANIFEST.json (source, revision, license, size, sha256, date).
 *
 *   npx tsx scripts/fetch-datasets.ts
 *
 * Only data files (Markdown / JSON / CSV / licence text) are kept; nothing downloaded is executed.
 * See docs/datasets.md for what each source is used for and its licence status.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";

type Source = {
  id: string;
  homepage: string;
  license: string;
  /** Licence lets us redistribute in this public repo (see .gitignore for the others). */
  committed: boolean;
  role: string;
} & ({ kind: "hf"; dataset: string; files: string[] } | { kind: "github"; repo: string; include: RegExp });

const gh = (repo: string, s: Omit<Source, "kind" | "homepage" | "repo" | "include"> & { include: RegExp }): Source =>
  ({ ...s, kind: "github", repo, homepage: `https://github.com/${repo}` });

const SOURCES: Source[] = [
  {
    id: "hf-ali-alkhars-interviews", kind: "hf", dataset: "ali-alkhars/interviews", files: ["README.md", "interviews_dataset.json"],
    homepage: "https://huggingface.co/datasets/ali-alkhars/interviews", committed: false,
    license: "Không khai báo trên Hugging Face; README liệt kê nguồn gốc từ các repo GitHub và một dataset Kaggle",
    role: "Software, Frontend",
  },
  {
    id: "hf-aiman1234-interview-questions", kind: "hf", dataset: "Aiman1234/Interview-questions", files: ["README.md", "information.csv"],
    homepage: "https://huggingface.co/datasets/Aiman1234/Interview-questions", committed: false,
    license: "Thẻ license: other (không ghi rõ điều khoản)", role: "Software (Java)",
  },
  gh("pallavi-shekhar/ai-engineering-interview-questions-company-wise", {
    id: "gh-ai-engineering-interview-questions", license: "Apache-2.0", committed: true, role: "AI",
    include: /^(README\.md|LICENSE)$/,
  }),
  {
    id: "hf-mariiazhiv-cybersecurity-qa", kind: "hf", dataset: "mariiazhiv/cybersecurity_qa", files: ["README.md", "cybersecurity_qa.jsonl"],
    homepage: "https://huggingface.co/datasets/mariiazhiv/cybersecurity_qa", committed: true,
    license: "Apache-2.0", role: "Bảo mật",
  },
  gh("WebBreacher/offensiveinterview", {
    id: "gh-webbreacher-offensive", license: "CC-BY-SA-4.0", committed: true, role: "Bảo mật (pentest, red team)",
    include: /^(LICENSE\.md|knowledge\.md|open\.md|scenario\.md|other\.md)$/,
  }),
  gh("pbnj/infosec-interview-questions", {
    id: "gh-pbnj-infosec", license: "MIT", committed: true, role: "Bảo mật",
    include: /^(README\.md|LICENSE)$/,
  }),
  gh("0xlucipher/Infosec-Interview", {
    id: "gh-0xlucipher-infosec", license: "Unlicense (public domain)", committed: true, role: "Bảo mật",
    include: /^(README\.md|LICENSE)$/,
  }),
  gh("tadwhitaker/Security_Engineer_Interview_Questions", {
    id: "gh-tadwhitaker-security-engineer", license: "Không có license", committed: false, role: "Bảo mật (Security Engineer)",
    include: /^(README\.md|security-interview-questions\.md)$/,
  }),
  gh("tadwhitaker/Security_Architect_and_Principal_Security_Engineer_Interview_Questions", {
    id: "gh-tadwhitaker-security-architect", license: "Không có license", committed: false, role: "Bảo mật (Architect, Principal)",
    include: /^(README\.md|Security_Architect_and_Principal_Security_Engineer_Interview_Questions\.md)$/,
  }),
  gh("jassics/security-interview-questions", {
    id: "gh-jassics-security", license: "Không có license", committed: false, role: "Bảo mật (AppSec, SOC, Cloud, AI security, GRC…)",
    include: /^[\w -]+\.md$/,
  }),
  gh("HadessCS/Red-team-Interview-Questions", {
    id: "gh-hadess-redteam", license: "Không có license", committed: false, role: "Bảo mật (red team)",
    include: /^README\.md$/,
  }),
  gh("security-prince/Application-Security-Engineer-Interview-Questions", {
    id: "gh-securityprince-appsec", license: "Không có license", committed: false, role: "Bảo mật (AppSec)",
    include: /^README\.md$/,
  }),
  gh("h5bp/Front-end-Developer-Interview-Questions", {
    id: "gh-h5bp-frontend", license: "MIT", committed: true, role: "Frontend",
    include: /^(LICENSE\.md|src\/questions\/[\w-]+\.md)$/,
  }),
  gh("trimstray/test-your-sysadmin-skills", {
    id: "gh-trimstray-sysadmin", license: "MIT", committed: true, role: "Cloud/DevOps, Bảo mật",
    include: /^(README\.md|LICENSE\.md)$/,
  }),
  gh("chassing/linux-sysadmin-interview-questions", {
    id: "gh-chassing-linux-sysadmin", license: "Unlicense (public domain)", committed: true, role: "Cloud/DevOps",
    include: /^(README\.md|LICENSE)$/,
  }),
  gh("michaelkkehoe/sre-interview", {
    id: "gh-kehoe-sre", license: "MIT", committed: true, role: "Cloud/DevOps (SRE)",
    include: /^(LICENSE|[\w-]+\.md|linux-by-subsystem\/[\w-]+\.md)$/,
  }),
  gh("rishiloyola/SRE-Interviews", {
    id: "gh-rishiloyola-sre", license: "MIT", committed: true, role: "Cloud/DevOps (SRE)",
    include: /^(README\.md|LICENSE)$/,
  }),
  gh("redteamcaptain/Pentesting-Interview-Questions", {
    id: "gh-redteamcaptain-pentest", license: "CC0-1.0", committed: true, role: "Bảo mật",
    include: /^(README\.md|LICENSE)$/,
  }),
  gh("kh4sh3i/Penetration-Testing-Interview-Questions", {
    id: "gh-kh4sh3i-pentest", license: "CC0-1.0", committed: true, role: "Bảo mật",
    include: /^(README\.md|LICENSE)$/,
  }),
  gh("Infosecdecompress/Security_Interview_Questions", {
    id: "gh-infosec-behavioral", license: "CC-BY-SA-4.0", committed: true, role: "Hành vi",
    include: /^(docs\/behavioral\.md|LICENSE(?:\.\w+)?)$/,
  }),
  gh("alexeygrigorev/data-science-interviews", {
    id: "gh-grigorev-data-science", license: "CC-BY-4.0", committed: true, role: "Data, AI",
    include: /^(theory\.md|technical\.md|LICENSE)$/,
  }),
  gh("datadriven-io/data-engineering-interview-questions", {
    id: "gh-datadriven-data-engineering", license: "CC-BY-SA-4.0", committed: true, role: "Data",
    include: /^(README\.md|LICENSE)$/,
  }),
  gh("iamtodor/data-science-interview-questions-and-answers", {
    id: "gh-iamtodor-data-science", license: "MIT", committed: true, role: "AI",
    include: /^(README\.md|LICENSE)$/,
  }),
  gh("OBenner/data-engineering-interview-questions", {
    id: "gh-obenner-data-engineering", license: "CC-BY-NC-SA-4.0 (chỉ phi thương mại)", committed: false, role: "Data, Cloud",
    include: /^(LICENSE|content\/(?!full\.md)[\w-]+\.md)$/,
  }),
];

const ROOT = join(process.cwd(), "data", "external");
const UA = { "User-Agent": "dataset-fetch" };

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

async function revisionOf(source: Source): Promise<string> {
  if (source.kind === "github") {
    // git ls-remote is not subject to the GitHub REST API rate limit.
    const sha = execFileSync("git", ["ls-remote", `https://github.com/${source.repo}.git`, "HEAD"], { encoding: "utf8" }).split(/\s/)[0];
    if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error(`${source.id}: cannot read revision`);
    return sha;
  }
  const meta = await fetch(`https://huggingface.co/api/datasets/${source.dataset}`, { headers: UA }).then((r) => r.json()).catch(() => ({}));
  if (typeof meta?.sha !== "string") throw new Error(`${source.id}: cannot read revision (${meta?.message ?? "no sha"})`);
  return meta.sha;
}

async function download(source: Source, revision: string, dir: string): Promise<string[]> {
  if (source.kind === "hf") {
    for (const file of source.files) {
      const res = await fetch(`https://huggingface.co/datasets/${source.dataset}/resolve/${revision}/${file}`);
      if (!res.ok) throw new Error(`${source.id}/${file}: HTTP ${res.status}`);
      writeFileSync(join(dir, file), Buffer.from(await res.arrayBuffer()));
    }
    return source.files;
  }
  const res = await fetch(`https://codeload.github.com/${source.repo}/tar.gz/${revision}`, { headers: UA });
  if (!res.ok) throw new Error(`${source.id}: HTTP ${res.status}`);
  const scratch = mkdtempSync(join(tmpdir(), "dataset-"));
  try {
    const archive = join(scratch, "repo.tar.gz");
    writeFileSync(archive, Buffer.from(await res.arrayBuffer()));
    const unpacked = join(scratch, "x");
    mkdirSync(unpacked);
    // Relative paths: GNU tar reads "C:\\..." as a remote host.
    execFileSync("tar", ["-xzf", "repo.tar.gz", "-C", "x", "--strip-components=1"], { cwd: scratch });
    const kept = walk(unpacked).map((p) => relative(unpacked, p).replace(/\\/g, "/")).filter((p) => source.include.test(p));
    for (const path of kept) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      copyFileSync(join(unpacked, path), join(dir, path));
    }
    return kept;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

async function main() {
  const manifest = [];
  for (const source of SOURCES) {
    const revision = await revisionOf(source);
    const dir = join(ROOT, source.id);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const files = (await download(source, revision, dir)).sort().map((path) => {
      const body = readFileSync(join(dir, path));
      return { path, bytes: body.length, sha256: createHash("sha256").update(body).digest("hex") };
    });
    const { include: _include, files: _files, ...meta } = source as Source & { include?: RegExp; files?: string[] };
    manifest.push({ ...meta, revision, fetchedAt: new Date().toISOString(), files });
    console.log(`${source.id} @ ${revision.slice(0, 10)}: ${files.length} file(s), ${files.reduce((n, f) => n + f.bytes, 0)} B`);
  }
  writeFileSync(join(ROOT, "MANIFEST.json"), JSON.stringify(manifest, null, 2) + "\n");
}

void main().catch((err) => { console.error(err); process.exit(1); });
