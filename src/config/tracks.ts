import {
  CareerLevel,
  ITTrackId,
  InterviewPersona,
  InterviewType,
  PressureLevel,
} from "@/types";

export interface TrackMeta {
  id: ITTrackId;
  name: string;
  shortName: string;
  tagline: string;
  coreSkills: string[];
  hotKeywords: string[];
}

export const IT_TRACKS: Record<ITTrackId, TrackMeta> = {
  software: {
    id: "software",
    name: "Software & Backend Engineering",
    shortName: "Software / BE",
    tagline: "REST API, Database Indexing, Caching, Concurrency & System Design",
    coreSkills: [
      "REST API / GraphQL",
      "SQL & Database Indexing",
      "System Design",
      "Caching (Redis)",
      "Authentication (JWT/OAuth2)",
      "Docker & CI/CD",
      "Algorithms & Data Structures",
      "Unit & Integration Testing",
    ],
    hotKeywords: [
      "Java",
      "Spring Boot",
      "Node.js",
      "TypeScript",
      "Go",
      "PostgreSQL",
      "Redis",
      "Kafka",
      "Microservices",
      "Docker",
      "REST",
      "ACID",
      "JWT",
      "Git",
    ],
  },
  frontend: {
    id: "frontend",
    name: "Frontend & Fullstack Web",
    shortName: "Frontend / FS",
    tagline: "React, Next.js, TypeScript, Web Performance & State Management",
    coreSkills: [
      "React / Next.js",
      "TypeScript",
      "HTML5 / CSS3 / Tailwind",
      "Web Performance & Core Web Vitals",
      "State Management",
      "REST / GraphQL Integration",
      "Browser Rendering & Event Loop",
      "Accessibility & Security (XSS/CSRF)",
    ],
    hotKeywords: [
      "React",
      "Next.js",
      "TypeScript",
      "JavaScript",
      "Tailwind",
      "Redux",
      "SSR",
      "CSR",
      "Webpack",
      "Vite",
      "CSS",
      "API",
      "GraphQL",
      "Jest",
    ],
  },
  cyber: {
    id: "cyber",
    name: "Cybersecurity & InfoSec",
    shortName: "Cybersecurity",
    tagline: "OWASP Top 10, Network Defense, SOC, Pentest & Zero Trust",
    coreSkills: [
      "OWASP Top 10 (SQLi, XSS, SSRF, IDOR)",
      "TCP/IP, DNS, TLS/HTTPS & Firewalls",
      "Linux Hardening & Privilege Escalation",
      "SIEM & Incident Response (SOC)",
      "IAM & Cryptography",
      "Burp Suite / Wireshark / Nmap",
      "Cloud Security Posture",
    ],
    hotKeywords: [
      "OWASP",
      "SQL Injection",
      "XSS",
      "SSRF",
      "SIEM",
      "SOC",
      "Linux",
      "Burp Suite",
      "Nmap",
      "Wireshark",
      "TLS",
      "IAM",
      "Zero Trust",
      "Pentest",
      "Firewall",
    ],
  },
  data: {
    id: "data",
    name: "Data Analytics & Data Engineering",
    shortName: "Data Eng / DA",
    tagline: "SQL, ETL/ELT Pipelines, Data Warehouse, Spark & BI Analytics",
    coreSkills: [
      "Advanced SQL (Window Functions, CTE)",
      "Python (Pandas, PySpark)",
      "ETL / ELT & Airflow / dbt",
      "Data Modeling (Star / Snowflake Schema)",
      "Data Warehousing (BigQuery, Snowflake)",
      "Data Quality & Governance",
      "Power BI / Tableau / Looker",
    ],
    hotKeywords: [
      "SQL",
      "Python",
      "Spark",
      "Airflow",
      "dbt",
      "BigQuery",
      "Snowflake",
      "ETL",
      "Data Warehouse",
      "Power BI",
      "Pandas",
      "Kafka",
      "PostgreSQL",
    ],
  },
  cloud: {
    id: "cloud",
    name: "Cloud Computing & DevOps",
    shortName: "Cloud / DevOps",
    tagline: "AWS/GCP, Kubernetes, Terraform, CI/CD & Observability",
    coreSkills: [
      "Linux & Shell Scripting",
      "Docker & Kubernetes (K8s)",
      "AWS / GCP / Azure Core Services",
      "Infrastructure as Code (Terraform)",
      "CI/CD (GitHub Actions, GitLab CI)",
      "Networking (VPC, Load Balancer, DNS)",
      "Monitoring (Prometheus, Grafana, ELK)",
    ],
    hotKeywords: [
      "AWS",
      "GCP",
      "Docker",
      "Kubernetes",
      "Terraform",
      "CI/CD",
      "Linux",
      "Nginx",
      "Prometheus",
      "Grafana",
      "VPC",
      "IAM",
      "Helm",
      "GitHub Actions",
    ],
  },
  ai: {
    id: "ai",
    name: "AI & Machine Learning Engineering",
    shortName: "AI / ML",
    tagline: "LLMs, RAG, Deep Learning, MLOps, Evaluation & Vector DB",
    coreSkills: [
      "Python, PyTorch & Scikit-learn",
      "Machine Learning Fundamentals & Metrics",
      "Transformers, LLMs & Fine-tuning",
      "RAG, Embeddings & Vector Databases",
      "Prompt Engineering & AI Evaluation",
      "MLOps & Model Serving (vLLM, FastAPI)",
      "Feature Engineering & Data Pipelines",
    ],
    hotKeywords: [
      "Python",
      "PyTorch",
      "LLM",
      "RAG",
      "Transformer",
      "LangChain",
      "Vector DB",
      "Fine-tuning",
      "Scikit-learn",
      "FastAPI",
      "MLOps",
      "NLP",
      "Computer Vision",
    ],
  },
};

export const IT_TRACK_LIST: TrackMeta[] = Object.values(IT_TRACKS);

export const CAREER_LEVELS: {
  id: CareerLevel;
  label: string;
  years: string;
  focus: string;
}[] = [
  { id: "Intern", label: "Intern", years: "0 năm", focus: "Nền tảng CS, tư duy logic, đồ án trường học" },
  { id: "Fresher", label: "Fresher", years: "0–1 năm", focus: "Thực hành framework, CRUD, Git, hiểu quy trình" },
  { id: "Junior", label: "Junior", years: "1–2 năm", focus: "Làm tính năng độc lập, debug, tối ưu cơ bản" },
  { id: "Middle", label: "Middle", years: "2–4 năm", focus: "Thiết kế module, hiệu năng, bảo mật, trade-off" },
  { id: "Senior", label: "Senior", years: "4+ năm", focus: "System Design, dẫn dắt kỹ thuật, scalability" },
];

export const INTERVIEW_TYPES: {
  id: InterviewType;
  label: string;
  desc: string;
}[] = [
  { id: "resume", label: "Phỏng vấn theo CV", desc: "Hỏi sâu vào dự án, công nghệ & kinh nghiệm từ CV của bạn" },
  { id: "hybrid", label: "Kết hợp CV và chuyên môn", desc: "Xen kẽ câu hỏi CV và khung năng lực chuyên ngành" },
  { id: "technical", label: "Technical Chuyên sâu", desc: "Kiến thức chuyên môn, tình huống thực tế & debug" },
  { id: "behavioral", label: "Behavioral (STAR)", desc: "Xử lý xung đột, teamwork, áp lực & tư duy sản phẩm" },
  { id: "system_design", label: "System Design", desc: "Thiết kế kiến trúc hệ thống, mở rộng tải & trade-off" },
  { id: "hr", label: "HR & Văn hóa", desc: "Giới thiệu bản thân, định hướng nghề nghiệp & deal lương" },
];

export const PRESSURE_LEVELS: {
  id: PressureLevel;
  label: string;
  desc: string;
}[] = [
  { id: "friendly", label: "Thân thiện", desc: "Gợi mở nhẹ nhàng, phù hợp làm quen" },
  { id: "standard", label: "Tiêu chuẩn", desc: "Giống phỏng vấn thực tế tại công ty công nghệ" },
  { id: "strict", label: "Áp lực cao", desc: "Hỏi vặn sắc bén, đào sâu edge-case & trade-off" },
];

export const INTERVIEW_PERSONAS: InterviewPersona[] = [
  {
    id: "linh-techlead",
    name: "Minh Anh",
    role: "Staff Software Engineer",
    company: "TechCorp Vietnam",
    style: "Sắc sảo, thực tế, đào sâu kiến trúc và số liệu đo lường",
    avatarGradient: "MA",
    voiceGender: "female",
  },
  {
    id: "khoa-architect",
    name: "Quốc Khoa",
    role: "Principal Cloud & Security Architect",
    company: "FinTech Global",
    style: "Chặt chẽ, tập trung vào bảo mật và xử lý sự cố production",
    avatarGradient: "QK",
    voiceGender: "male",
  },
  {
    id: "thao-hr",
    name: "Thanh Thảo",
    role: "Senior Technical Recruiter",
    company: "NextGen AI Labs",
    style: "Thân thiện, khai thác kinh nghiệm theo khung STAR",
    avatarGradient: "TT",
    voiceGender: "female",
  },
];
