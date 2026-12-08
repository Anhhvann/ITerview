import { IT_TRACKS } from "@/config/tracks";
import { ITTrackId } from "@/types";

export async function extractTextFromUploadedFile(
  buffer: Buffer,
  fileName: string
): Promise<string> {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".pdf")) {
    const pdfParse = (await import("pdf-parse")).default;
    const data = await pdfParse(buffer);
    return (data.text || "").trim();
  }

  if (lower.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return (result.value || "").trim();
  }

  // Plain text / markdown fallback
  return buffer.toString("utf-8").trim();
}

const UNIVERSAL_TECH_SKILLS = [
  "Java",
  "Spring Boot",
  "Python",
  "FastAPI",
  "Django",
  "Node.js",
  "Express",
  "NestJS",
  "TypeScript",
  "JavaScript",
  "React",
  "Next.js",
  "Vue",
  "Angular",
  "Tailwind CSS",
  "SQL",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "Kafka",
  "RabbitMQ",
  "Docker",
  "Kubernetes",
  "AWS",
  "GCP",
  "Azure",
  "Terraform",
  "Linux",
  "CI/CD",
  "GitHub Actions",
  "Git",
  "REST API",
  "GraphQL",
  "Microservices",
  "JWT",
  "OAuth2",
  "OWASP",
  "Burp Suite",
  "Wireshark",
  "Nmap",
  "SIEM",
  "SOC",
  "Pentest",
  "PySpark",
  "Spark",
  "Airflow",
  "dbt",
  "BigQuery",
  "Snowflake",
  "Power BI",
  "Tableau",
  "Pandas",
  "PyTorch",
  "TensorFlow",
  "Scikit-learn",
  "LLM",
  "RAG",
  "LangChain",
  "Vector DB",
  "C++",
  "C#",
  ".NET",
  "Go",
  "Golang",
];

export function extractStructuredCVSignals(rawText: string, track: ITTrackId) {
  const lower = rawText.toLowerCase();
  const trackMeta = IT_TRACKS[track];

  const candidateSkillPool = Array.from(
    new Set([...trackMeta.hotKeywords, ...UNIVERSAL_TECH_SKILLS])
  );

  const detectedSkills = candidateSkillPool.filter((skill) => {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, "i").test(lower);
  });

  const missingSkills = trackMeta.hotKeywords
    .filter((kw) => !detectedSkills.some((s) => s.toLowerCase() === kw.toLowerCase()))
    .slice(0, 6);

  // Extract project-like lines
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 8 && l.length < 160);

  const detectedProjects: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (
      /(project|dự án|system|platform|application|website|app|pipeline|dashboard|api)/i.test(
        line
      ) &&
      !/(objective|summary|education|skills|contact|email)/i.test(line)
    ) {
      detectedProjects.push(line.replace(/^[-•*]\s*/, ""));
      if (detectedProjects.length >= 4) break;
    }
  }

  const hasMetrics = /(\d+%|\d+\+|\d+ms|\d+s|\$\d+|\d+k|\d+ người|\d+ user)/i.test(
    rawText
  );
  const hasGithubOrPortfolio = /(github\.com|gitlab\.com|linkedin\.com|portfolio)/i.test(
    rawText
  );
  const hasActionVerbs =
    /(built|developed|designed|implemented|optimized|reduced|increased|deployed|architected|xây dựng|phát triển|tối ưu|triển khai|thiết kế)/i.test(
      rawText
    );
  const wordCount = rawText.split(/\s+/).filter(Boolean).length;

  return {
    detectedSkills,
    missingSkills,
    detectedProjects,
    hasMetrics,
    hasGithubOrPortfolio,
    hasActionVerbs,
    wordCount,
  };
}
