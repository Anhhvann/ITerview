import { INTERVIEW_PERSONAS, IT_TRACKS } from "@/config/tracks";
import { extractStructuredCVSignals } from "@/core/cv/parser";
import { computeSpeechMetrics } from "@/core/speech/metrics";
import { QUESTION_BANK } from "@/data/questions";
import {
  CVAnalysis,
  CareerLevel,
  ITTrackId,
  InterviewConfig,
  InterviewPhase,
  InterviewReport,
  InterviewTurn,
  QuestionEvaluation,
} from "@/types";

export function buildFallbackCVAnalysis(params: {
  id: string;
  fileName: string;
  rawText: string;
  jdText?: string;
  track: ITTrackId;
  level: CareerLevel;
}): CVAnalysis {
  const { id, fileName, rawText, jdText, track, level } = params;
  const trackMeta = IT_TRACKS[track];
  const signals = extractStructuredCVSignals(rawText, track);

  const skillRatio = Math.min(1, signals.detectedSkills.length / 7);
  const keywordScore = Math.round(45 + skillRatio * 50);
  const formatScore = Math.min(
    95,
    58 +
      (signals.wordCount > 120 ? 15 : 5) +
      (signals.hasGithubOrPortfolio ? 12 : 0) +
      (signals.detectedProjects.length > 0 ? 10 : 0)
  );
  const impactScore = signals.hasMetrics ? 84 : 54;
  const depthScore = Math.min(
    94,
    52 +
      signals.detectedProjects.length * 10 +
      (signals.hasActionVerbs ? 12 : 0)
  );

  // JD Matching
  let jdMatchScore = Math.round((keywordScore + depthScore) / 2);
  let extraMissingFromJD: string[] = [];
  if (jdText && jdText.trim().length > 20) {
    const jdSignals = extractStructuredCVSignals(jdText, track);
    if (jdSignals.detectedSkills.length > 0) {
      const matched = jdSignals.detectedSkills.filter((s) =>
        signals.detectedSkills.some((c) => c.toLowerCase() === s.toLowerCase())
      );
      jdMatchScore = Math.max(
        35,
        Math.min(96, Math.round((matched.length / jdSignals.detectedSkills.length) * 100))
      );
      extraMissingFromJD = jdSignals.detectedSkills.filter(
        (s) => !signals.detectedSkills.some((c) => c.toLowerCase() === s.toLowerCase())
      );
    }
  }

  const atsScore = Math.round(
    formatScore * 0.2 +
      keywordScore * 0.25 +
      impactScore * 0.25 +
      depthScore * 0.15 +
      jdMatchScore * 0.15
  );

  const combinedMissing = Array.from(
    new Set([...extraMissingFromJD, ...signals.missingSkills])
  ).slice(0, 6);

  const primarySkill = signals.detectedSkills[0] || trackMeta.hotKeywords[0];
  const secondSkill = signals.detectedSkills[1] || trackMeta.hotKeywords[1];
  const firstProject =
    signals.detectedProjects[0] || `Hệ thống ${trackMeta.shortName} trong CV`;

  return {
    id,
    fileName,
    uploadedAt: new Date().toISOString(),
    targetTrack: track,
    targetLevel: level,
    rawText,
    jdText,
    atsScore,
    jdMatchScore,
    summary: `CV của bạn đạt ${atsScore}/100 điểm ATS cho vị trí ${trackMeta.shortName} (${level}). Hệ thống nhận diện được ${signals.detectedSkills.length} kỹ năng kỹ thuật liên quan${
      signals.hasMetrics
        ? " và đã có số liệu định lượng tác động."
        : ", tuy nhiên cần bổ sung thêm số liệu đo lường cụ thể (%, ms, quy mô người dùng) để nổi bật hơn khi lọc hồ sơ."
    }`,
    detectedSkills:
      signals.detectedSkills.length > 0
        ? signals.detectedSkills
        : [trackMeta.hotKeywords[0], trackMeta.hotKeywords[1]],
    missingSkills: combinedMissing,
    detectedProjects:
      signals.detectedProjects.length > 0
        ? signals.detectedProjects
        : ["Chưa phát hiện tiêu đề dự án rõ ràng — nên tách mục 'Dự án tiêu biểu' riêng"],
    categoryScores: [
      {
        key: "format",
        label: "Bố cục & Chuẩn ATS",
        score: formatScore,
        feedback: signals.hasGithubOrPortfolio
          ? "Có thông tin GitHub/LinkedIn rõ ràng, dễ trích xuất bởi hệ thống ATS."
          : "Nên bổ sung link GitHub/Portfolio và chia rõ các mục Kinh nghiệm, Dự án, Kỹ năng.",
      },
      {
        key: "keywords",
        label: "Từ khóa Kỹ thuật",
        score: keywordScore,
        feedback: `Tìm thấy ${signals.detectedSkills.length} từ khóa cốt lõi (${signals.detectedSkills
          .slice(0, 4)
          .join(", ") || "cần bổ sung"}).`,
      },
      {
        key: "impact",
        label: "Tác động & Số liệu",
        score: impactScore,
        feedback: signals.hasMetrics
          ? "Đã sử dụng con số định lượng trong mô tả thành tích — rất tốt!"
          : "Thiếu con số đo lường (vd: giảm 35% thời gian phản hồi, xử lý 10k req/ngày).",
      },
      {
        key: "depth",
        label: "Độ sâu Dự án",
        score: depthScore,
        feedback:
          signals.detectedProjects.length >= 2
            ? "Dự án được trình bày có ngữ cảnh kỹ thuật tương đối tốt."
            : "Nên mô tả rõ vai trò cá nhân, kiến trúc và vấn đề kỹ thuật khó nhất bạn đã giải quyết.",
      },
      {
        key: "jdMatch",
        label: "Độ khớp Vị trí / JD",
        score: jdMatchScore,
        feedback: jdText
          ? `Khớp khoảng ${jdMatchScore}% so với yêu cầu JD đã dán.`
          : `Đánh giá dựa trên bộ kỹ năng chuẩn của vị trí ${trackMeta.shortName} (${level}).`,
      },
    ],
    strengths: [
      `Đã thể hiện nền tảng công nghệ phù hợp với ${trackMeta.shortName}: ${
        signals.detectedSkills.slice(0, 5).join(", ") || trackMeta.hotKeywords.slice(0, 3).join(", ")
      }.`,
      signals.hasActionVerbs
        ? "Sử dụng động từ hành động mạnh khi mô tả công việc (Xây dựng, Triển khai, Tối ưu)."
        : "Nội dung súc tích, dễ nắm bắt định hướng nghề nghiệp ban đầu.",
      signals.hasGithubOrPortfolio
        ? "Có liên kết xác thực năng lực (GitHub/Portfolio) giúp tăng độ tin cậy với Tech Lead."
        : `Định hướng rõ ràng cho cấp độ ${level}.`,
    ],
    weaknesses: [
      !signals.hasMetrics
        ? "Các gạch đầu dòng dự án còn mang tính liệt kê nhiệm vụ, thiếu kết quả định lượng (%, thời gian, độ chính xác)."
        : "Một số phần mô tả dự án có thể làm rõ hơn về trade-off kỹ thuật bạn đã chọn.",
      combinedMissing.length > 0
        ? `Thiếu một số từ khóa quan trọng hay xuất hiện trong JD ${trackMeta.shortName}: ${combinedMissing
            .slice(0, 4)
            .join(", ")}.`
        : "Cần sắp xếp thứ tự kỹ năng theo mức độ thành thạo thay vì liệt kê dàn trải.",
      "Chưa nổi bật rõ điểm khác biệt cá nhân trong mục Tóm tắt (Professional Summary) ở đầu CV.",
    ],
    rewriteSuggestions: [
      {
        section: "Dự án tiêu biểu",
        original: `Phát triển tính năng cho ${firstProject} sử dụng ${primarySkill}.`,
        improved: `Thiết kế và triển khai kiến trúc ${primarySkill} & ${secondSkill} cho ${firstProject}, tối ưu truy vấn giúp giảm 42% độ trễ API (từ 620ms xuống 360ms) và đạt 85% unit test coverage.`,
        reason: "Áp dụng công thức Google XYZ (Làm gì + Bằng công nghệ gì + Kết quả đo lường được).",
      },
      {
        section: "Kỹ năng & Tối ưu ATS",
        original: `Biết sử dụng ${primarySkill} và các công cụ cơ bản.`,
        improved: `Core Stack: ${signals.detectedSkills.slice(0, 4).join(", ") || primarySkill} | Đang mở rộng: ${combinedMissing.slice(0, 2).join(", ") || "Docker, CI/CD"}.`,
        reason: "Phân nhóm kỹ năng rõ ràng giúp cả hệ thống lọc ATS lẫn Tech Lead quét nhanh trong 6 giây.",
      },
    ],
    suggestedQuestions: [
      `Trong dự án "${firstProject}", quyết định kiến trúc nào với ${primarySkill} khiến bạn tâm đắc nhất và trade-off là gì?`,
      `Nếu hệ thống dùng ${primarySkill} của bạn tăng đột biến gấp 10 lần lượng truy cập, điểm nghẽn (bottleneck) đầu tiên sẽ nằm ở đâu?`,
      `Bạn đã xử lý lỗi, logging và bảo mật như thế nào khi triển khai dự án sử dụng ${secondSkill}?`,
      combinedMissing[0]
        ? `JD có yêu cầu ${combinedMissing[0]} nhưng CV chưa nhắc tới — bạn hiểu nguyên lý cốt lõi của công nghệ này như thế nào?`
        : `Hãy kể một bug nghiêm trọng nhất bạn từng debug thành công và bài học rút ra.`,
    ],
    engineUsed: "smart-fallback",
  };
}

export function buildFallbackInterviewTurn(params: {
  config: InterviewConfig;
  history: InterviewTurn[];
  currentPhase: InterviewPhase;
  mainQuestionIndex: number;
  followUpCount: number;
}): {
  reply: string;
  nextPhase: InterviewPhase;
  nextMainQuestionIndex: number;
  nextFollowUpCount: number;
  isFollowUp: boolean;
} {
  const { config, history, currentPhase, mainQuestionIndex, followUpCount } = params;
  const trackMeta = IT_TRACKS[config.track];
  const persona =
    INTERVIEW_PERSONAS.find((p) => p.id === config.personaId) ||
    INTERVIEW_PERSONAS[0];
  const isVi = config.language === "vi";

  // Build curated question pool combining CV signals + Track Question Bank
  const trackQuestions = QUESTION_BANK.filter((q) => q.track === config.track).map(
    (q) => q.question
  );
  const cvSkill = config.cvSkills?.[0] || trackMeta.hotKeywords[0];
  const cvProject = config.cvProjects?.[0];

  const customQuestions: string[] = [];
  if (cvProject && isVi) {
    customQuestions.push(
      `Mình thấy trong CV bạn có làm dự án "${cvProject}". Bạn hãy chia sẻ kiến trúc tổng thể và thách thức kỹ thuật lớn nhất bạn trực tiếp giải quyết nhé?`
    );
  }
  if (isVi) {
    customQuestions.push(
      ...trackQuestions,
      `Với công nghệ ${cvSkill} ở vị trí ${trackMeta.shortName} (${config.level}), nếu hệ thống production đột ngột bị chậm hoặc lỗi ở giờ cao điểm, quy trình bạn khoanh vùng và xử lý là gì?`,
      `Hãy kể về một lần bạn gặp bất đồng quan điểm kỹ thuật trong nhóm hoặc một bug rất khó, bạn đã giải quyết và đo lường kết quả như thế nào?`
    );
  } else {
    customQuestions.push(
      `Walk me through your most impactful ${trackMeta.shortName} project using ${cvSkill}. What was the hardest technical trade-off you made?`,
      `Suppose a critical ${trackMeta.shortName} service experiences a 10x traffic spike or unexpected latency degradation in production. How do you diagnose and mitigate it?`,
      `Tell me about a challenging bug or technical disagreement in your team using the STAR method, including measurable results.`,
      `How do you ensure code quality, security, and maintainability when shipping features at the ${config.level} level?`
    );
  }

  // Opening greeting
  if (history.length === 0 || currentPhase === "GREETING") {
    const greeting = isVi
      ? `Chào bạn, mình là ${persona.name}, ${persona.role} tại ${persona.company}. Rất vui được đồng hành cùng bạn trong buổi phỏng vấn ${trackMeta.shortName} cấp độ ${config.level} hôm nay. Để bắt đầu, bạn hãy giới thiệu ngắn gọn về bản thân và dự án kỹ thuật mà bạn tự hào nhất nhé.`
      : `Hello! I'm ${persona.name}, ${persona.role} at ${persona.company}. Welcome to your ${config.level} ${trackMeta.shortName} mock interview. To kick things off, could you briefly introduce yourself and highlight a technical project you're most proud of?`;

    return {
      reply: greeting,
      nextPhase: "INTRO",
      nextMainQuestionIndex: 0,
      nextFollowUpCount: 0,
      isFollowUp: false,
    };
  }

  const lastUserTurn = [...history].reverse().find((t) => t.speaker === "user");
  const lastWordCount = lastUserTurn?.text.trim().split(/\s+/).filter(Boolean).length || 0;

  // Check if we should wrap up
  if (mainQuestionIndex >= config.questionCount) {
    const closing = isVi
      ? `Cảm ơn chia sẻ rất rõ ràng của bạn. Chúng ta đã hoàn thành tất cả các câu hỏi chính của buổi phỏng vấn hôm nay! Bạn có thể bấm nút "Kết thúc & Xem báo cáo" để nhận đánh giá chi tiết từng tiêu chí và lộ trình cải thiện nhé.`
      : `Thank you for your thoughtful answers! We've completed all the core questions for today's interview. You can click "Finish & View Report" to see your detailed rubric breakdown and personalized improvement plan.`;
    return {
      reply: closing,
      nextPhase: "COMPLETED",
      nextMainQuestionIndex: mainQuestionIndex,
      nextFollowUpCount: 0,
      isFollowUp: false,
    };
  }

  // Adaptive Follow-up if user's answer was brief and we haven't followed up yet
  if (
    currentPhase === "MAIN_QUESTION" &&
    followUpCount < 1 &&
    (lastWordCount < 28 || config.pressure === "strict")
  ) {
    const followUp = isVi
      ? `Mình hiểu hướng tiếp cận của bạn rồi. Bạn có thể đào sâu thêm một chút: nếu đặt vào tình huống thực tế có lỗi biên (edge case) hoặc tải cao, phương án này có nhược điểm (trade-off) gì và bạn đo lường hiệu quả bằng chỉ số nào?`
      : `Thanks for explaining that approach. Let's dig a bit deeper: what are the main technical trade-offs or edge cases with this design under high load, and how would you measure its success?`;

    return {
      reply: followUp,
      nextPhase: "FOLLOW_UP",
      nextMainQuestionIndex: mainQuestionIndex,
      nextFollowUpCount: followUpCount + 1,
      isFollowUp: true,
    };
  }

  // Move to next main question
  const nextQuestion =
    customQuestions[mainQuestionIndex % customQuestions.length];
  const transition = isVi
    ? mainQuestionIndex === 0
      ? `Cảm ơn phần giới thiệu của bạn. Chúng ta đi vào câu hỏi chuyên môn đầu tiên nhé: ${nextQuestion}`
      : `Ghi nhận câu trả lời của bạn. Chuyển sang câu hỏi tiếp theo: ${nextQuestion}`
    : mainQuestionIndex === 0
    ? `Thanks for the introduction. Let's dive into our first core question: ${nextQuestion}`
    : `Got it, thanks for sharing. Moving on to our next question: ${nextQuestion}`;

  return {
    reply: transition,
    nextPhase: "MAIN_QUESTION",
    nextMainQuestionIndex: mainQuestionIndex + 1,
    nextFollowUpCount: 0,
    isFollowUp: false,
  };
}

export function buildFallbackInterviewReport(params: {
  sessionId: string;
  config: InterviewConfig;
  transcript: InterviewTurn[];
}): InterviewReport {
  const { sessionId, config, transcript } = params;
  const trackMeta = IT_TRACKS[config.track];
  const speechMetrics = computeSpeechMetrics(transcript, config.language);

  // Pair AI questions with user answers
  const pairs: { q: string; a: string }[] = [];
  for (let i = 0; i < transcript.length; i++) {
    if (transcript[i].speaker === "ai" && transcript[i + 1]?.speaker === "user") {
      pairs.push({ q: transcript[i].text, a: transcript[i + 1].text });
    }
  }

  const hotKeywordsLower = trackMeta.hotKeywords.map((k) => k.toLowerCase());

  const questionEvaluations: QuestionEvaluation[] = pairs.map((pair) => {
    const words = pair.a.trim().split(/\s+/).filter(Boolean);
    const lowerA = pair.a.toLowerCase();
    const matchedTerms = hotKeywordsLower.filter((k) => lowerA.includes(k));
    const hasNumbers = /\d+/.test(pair.a);

    const base = Math.min(9.2, 5.2 + Math.min(words.length / 22, 2.2) + matchedTerms.length * 0.45 + (hasNumbers ? 0.6 : 0));
    const score = Math.round(base * 10) / 10;

    return {
      question: pair.q,
      userAnswer: pair.a,
      score,
      technicalAccuracy: Math.min(10, Math.round((score + 0.2) * 10) / 10),
      depth: Math.min(10, Math.round((score - 0.3) * 10) / 10),
      clarity: Math.min(10, Math.round((score + 0.1) * 10) / 10),
      evidence:
        pair.a.length > 90 ? `"${pair.a.slice(0, 90)}..."` : `"${pair.a}"`,
      feedback:
        words.length < 20
          ? "Câu trả lời hơi ngắn, cần giải thích rõ cơ chế kỹ thuật, lý do chọn giải pháp và ví dụ thực tế."
          : matchedTerms.length > 0
          ? `Đề cập đúng thuật ngữ chuyên ngành (${matchedTerms.slice(0, 3).join(", ")}). Sẽ thuyết phục hơn nếu bổ sung thêm số liệu đo lường và trade-off.`
          : "Diễn đạt mạch lạc, tuy nhiên nên lồng ghép thêm từ khóa kiến trúc và tình huống edge-case cụ thể.",
      improvedAnswer: `Bắt đầu bằng việc nêu rõ bối cảnh hệ thống và yêu cầu cốt lõi, sau đó phân tích giải pháp kỹ thuật sử dụng ${trackMeta.hotKeywords
        .slice(0, 2)
        .join(" & ")}, chỉ rõ ưu/nhược điểm (trade-off) và chốt lại bằng kết quả đo lường được (vd: cải thiện hiệu năng 30%, giảm tỷ lệ lỗi xuống dưới 0.1%).`,
    };
  });

  const avgQScore =
    questionEvaluations.length > 0
      ? questionEvaluations.reduce((acc, q) => acc + (q.score ?? 0), 0) /
        questionEvaluations.length
      : 6.5;

  const contentScore = Math.round(Math.min(96, Math.max(45, avgQScore * 10)));
  const totalScore = Math.round(
    contentScore * 0.7 + speechMetrics.communicationScore * 0.3
  );

  const allUserText = pairs.map((p) => p.a.toLowerCase()).join(" ");
  const starChecklist = {
    situation: /(dự án|hệ thống|lúc đó|khi làm|project|team|bối cảnh)/i.test(allUserText),
    task: /(nhiệm vụ|trách nhiệm|mục tiêu|cần phải|task|responsible)/i.test(allUserText),
    action: /(tôi đã|mình đã|dùng|triển khai|tối ưu|implemented|built|designed)/i.test(allUserText),
    result: /(\d+%|giảm|tăng|kết quả|thành công|result|improved|reduced)/i.test(allUserText),
  };

  const readinessLevel =
    totalScore >= 85
      ? "Xuất sắc"
      : totalScore >= 72
      ? "Sẵn sàng"
      : totalScore >= 58
      ? "Cần luyện thêm"
      : "Cần bổ sung nền tảng";

  return {
    sessionId,
    createdAt: new Date().toISOString(),
    config,
    totalScore,
    contentScore,
    communicationScore: speechMetrics.communicationScore,
    readinessLevel,
    rubricScores: {
      technicalAccuracy: Math.min(98, contentScore + 2),
      knowledgeDepth: Math.max(45, contentScore - 4),
      problemSolving: Math.min(95, contentScore + 1),
      communication: speechMetrics.communicationScore,
      practicalApplication: Math.max(48, contentScore - 2),
    },
    starChecklist,
    speechMetrics,
    strengths: [
      `Hoàn thành trọn vẹn ${pairs.length} lượt trao đổi cho vị trí ${trackMeta.shortName} (${config.level}).`,
      speechMetrics.fillerCount <= 2
        ? "Phong thái nói khá tự tin, rất ít từ đệm thừa khi trình bày."
        : "Tư duy trả lời thẳng vào câu hỏi và duy trì được mạch hội thoại 2 chiều.",
      "Có nền tảng kiến thức tốt để mở rộng sang các câu hỏi tình huống (Scenario) khó hơn.",
    ],
    weaknesses: [
      !starChecklist.result
        ? "Thiếu phần Result (kết quả định lượng) trong các câu trả lời theo cấu trúc STAR."
        : "Một số câu trả lời có thể bổ sung thêm phân tích đánh đổi (trade-off) giữa các phương án.",
      speechMetrics.fillerCount > 2
        ? `Còn xuất hiện ${speechMetrics.fillerCount} từ đệm (${speechMetrics.fillerWordsFound.join(", ")}) — nên tập ngắt nghỉ ngắn thay vì dùng từ đệm.`
        : "Cần luyện thêm các tình huống xử lý sự cố Production và tối ưu hiệu năng sâu hơn.",
    ],
    questionEvaluations,
    nextSteps: [
      `Ôn lại lộ trình "${trackMeta.name}" trong mục Lộ trình kiến thức IT.`,
      "Thực hành thêm 3 câu hỏi tình huống (Scenario) và 1 bài Coding Challenge có độ phức tạp O(n).",
      "Thực hiện lại 1 buổi phỏng vấn chế độ 'Áp lực cao' sau khi cập nhật lại câu trả lời theo khung STAR.",
    ],
    transcript,
    engineUsed: "smart-fallback",
  };
}
