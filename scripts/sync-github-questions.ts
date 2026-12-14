import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fetchGitHubQuestions } from "../src/core/questions/github-sync";

async function main() {
  console.log("Fetching real interview questions from GitHub repositories...");
  const { questions, syncedRepos, failedRepos } = await fetchGitHubQuestions();
  const outPath = resolve(process.cwd(), "src/data/questions-github.json");
  const payload = {
    syncedAt: new Date().toISOString(),
    repos: syncedRepos,
    count: questions.length,
    questions,
  };
  writeFileSync(outPath, JSON.stringify(payload, null, 2), "utf8");
  console.log(`Synced ${questions.length} questions from ${syncedRepos.length} repos -> src/data/questions-github.json`);
  console.log("Synced repos:", syncedRepos.join(", "));
  if (failedRepos.length > 0) {
    console.log("Skipped/failed repos:", failedRepos.join(", "));
  }
}

void main();
