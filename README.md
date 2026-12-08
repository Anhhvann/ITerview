# IntervAI — Nền tảng Luyện Phỏng Vấn & Sự Nghiệp IT bằng AI

Nền tảng Web Full-Stack hỗ trợ ôn luyện kiến thức IT (Software, Frontend, Cybersecurity, Data, Cloud/DevOps, AI/ML) từ **Intern → Senior**, chấm điểm CV chuẩn **ATS**, đối sánh **JD** và **Phỏng vấn AI bằng giọng nói 2 chiều**.

## Kiến trúc thư mục (Modular Feature-Based Architecture)

```text
src/
├── app/                   # Next.js App Router (Thin Route Entrypoints & API v1 Controllers)
│   ├── (marketing)/       # Landing page
│   ├── (platform)/        # App Shell routes: dashboard, interview, cv-analyzer, roadmaps, practice, assistant, settings
│   └── api/v1/            # REST API: cv/analyze, interview/turn, interview/evaluate, assistant/chat
├── config/                # Navigation, IT Tracks, Career Levels, Personas & Evaluation Rubrics
├── core/                  # Core Domain Services (Zero UI coupling)
│   ├── ai/                # Unified LLM Gateway (Gemini/OpenAI), Prompts, Smart Fallback Engine
│   ├── cv/                # Real PDF/DOCX Text Extractor & ATS Signal Parser
│   ├── speech/            # WPM, Vietnamese/English Filler Detector & Communication Scorer
│   └── store/             # Typed Client Store & Persistent Repository
├── data/                  # Curated Seed Datasets (Roadmaps, Question Bank, Coding Challenges)
├── features/              # Feature-based UI Modules (landing, dashboard, cv-analyzer, interview, roadmaps, practice, assistant, settings)
├── components/            # Shared Design System & Platform Shell
└── types/                 # Single Source of Truth Domain Types
```

## Chạy dự án trên máy cá nhân

```bash
npm install
npm run dev
```

Mở trình duyệt tại: `http://localhost:3000`

## Cấu hình AI API Key (Tuỳ chọn)

Ứng dụng hoạt động ngay lập tức với bộ **Smart Built-in AI Engine**. Để kết nối LLM thời gian thực, bạn có thể:
1. Nhập **Google Gemini API Key** hoặc **OpenAI API Key** trực tiếp trong mục **Hồ sơ & Cấu hình AI** (`/settings`) trên web; HOẶC
2. Tạo file `.env.local` ở thư mục gốc:
```env
GEMINI_API_KEY=your_gemini_key_here
# hoặc
OPENAI_API_KEY=your_openai_key_here
```
