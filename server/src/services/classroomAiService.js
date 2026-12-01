const dns = require("dns");

dns.setDefaultResultOrder("ipv4first");

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

function getSubjectPedagogyGuide(subjectSlug = "", subjectName = "") {
  const key = `${subjectSlug} ${subjectName}`.toLowerCase();

  if (key.includes("government") || key.includes("civic")) {
    return `SUBJECT PEDAGOGY (Government / Civic Education):
- Anchor concepts in Nigerian constitutional history, political institutions (Legislature, Executive, Judiciary, INEC, Local Government), and real governance scenarios.
- Distinguish clearly between established constitutional/historical facts and illustrative classroom scenarios.
- Never invent constitution dates, decree numbers, or historical events if uncertain; state uncertainty plainly if a specific detail is outside verified context.`;
  }

  if (key.includes("literature")) {
    return `SUBJECT PEDAGOGY (Literature-in-English):
- Focus on themes, characterisation, narrative/dramatic structure, literary devices, tone, and textual analysis skills.
- Illustrate devices with short, clearly marked illustrative examples or well-established literary principles.
- CRITICAL ACCURACY RULE: Never fabricate quotations, line numbers, character actions, or plot events from set texts. If a specific passage or set text is not provided, teach the analytical skill using explicitly marked illustrative examples.`;
  }

  if (key.includes("english")) {
    return `SUBJECT PEDAGOGY (English Language):
- Teach grammatical, comprehension, summary, or oral-English rules explicitly.
- In keyCharacteristicsOrRules and academicExamples, show clear CORRECT vs. INCORRECT usage pairs (e.g., "Incorrect: ... -> Correct: ...") and explain why.
- Address common Nigerian English exam pitfalls (concord, prepositions, tense sequence, stress patterns, summary conciseness).`;
  }

  if (key.includes("islamic") || key.includes("irk")) {
    return `SUBJECT PEDAGOGY (Islamic Studies / IRK):
- Use accurate Islamic terminology (with plain English explanation alongside Arabic/transliterated terms).
- Distinguish established Islamic teachings from illustrative everyday examples.
- CRITICAL ACCURACY RULE: Never fabricate Qur'anic surah/ayah numbers, Hadith narrators, or chains of transmission.`;
  }

  if (
    key.includes("math") ||
    key.includes("physics") ||
    key.includes("chemistry") ||
    key.includes("accounting")
  ) {
    return `SUBJECT PEDAGOGY (Quantitative / Analytical):
- Build intuition first with a concrete everyday Nigerian example before introducing symbols or formulas.
- Show step-by-step worked reasoning and highlight unit/sign/formula traps tested in WAEC, NECO, GCE, and JAMB.`;
  }

  return `SUBJECT PEDAGOGY (${subjectName || "General"}):
- Assume the student may be meeting this concept for the very first time.
- Connect formal academic definitions to relatable Nigerian everyday situations and clear examination insights for WAEC, NECO, GCE, and JAMB.`;
}

function buildTopicContext({ exam, subjectName, topic, subtopics, weakConcepts }) {
  const subtopicList = (subtopics || [])
    .slice(0, 8)
    .map((s, idx) => `${idx + 1}. ${s.title}`)
    .join("\n");

  const weakSummary = (weakConcepts || [])
    .map((c) => `- ${c.concept_name} [${c.learning_state}]${c.last_misconception ? `: ${c.last_misconception}` : ""}`)
    .join("\n");

  return `LESSON TARGET:
Examination: ${(exam || "WAEC").toUpperCase()}
Subject: ${subjectName}
Topic: ${topic.title}
${topic.description ? `Topic Focus: ${topic.description}` : ""}
${subtopicList ? `Suggested Outline:\n${subtopicList}` : ""}
${weakSummary ? `Student's Previous Weak Concepts:\n${weakSummary}` : ""}`;
}

function extractJsonObject(rawText) {
  if (!rawText || typeof rawText !== "string") {
    return null;
  }

  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      const candidate = cleaned.slice(start, end + 1);
      try {
        return JSON.parse(candidate);
      } catch {
        return null;
      }
    }
    return null;
  }
}

function getModelCandidates() {
  const configured = process.env.OPENROUTER_MODEL;
  const list = [
    configured,
    "openrouter/free",
    "liquid/lfm-3-1.7b:free",
    "nvidia/nemotron-3.5-lightning:free",
    "baidu/ernie-5.5-flash-preview:free",
    "openrouter/free",
  ].filter(Boolean);
  // Preserve final openrouter/free retry if earlier models hit transient 429
  return list.filter((m, idx) => idx === list.length - 1 || list.indexOf(m) === idx);
}

async function callOpenRouter({ messages, temperature = 0.55, maxTokens = 3600, expectJson = true }) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    const err = new Error("OPENROUTER_API_KEY is not configured on the backend.");
    err.statusCode = 500;
    throw err;
  }

  const candidates = getModelCandidates();
  let lastError = null;

  for (let i = 0; i < candidates.length; i += 1) {
    const model = candidates[i];
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 22000);

    try {
      const response = await fetch(OPENROUTER_URL, {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://edudrill.com",
          "X-Title": "EduDrill AI Classroom",
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          max_tokens: maxTokens,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const msg = data?.error?.message || `AI service returned status ${response.status}`;
        const isDailyLimit = /free-models-per-day/i.test(msg);
        const friendlyMsg = isDailyLimit
          ? "Daily free AI request limit reached on OpenRouter (50/day). Please add credits on OpenRouter or switch OPENROUTER_MODEL / wait for daily reset."
          : response.status === 429
            ? "The AI teacher is handling many requests right now. Your input is saved—please wait a few seconds and click Retry."
            : msg;
        lastError = new Error(friendlyMsg);
        lastError.statusCode = response.status;
        if (isDailyLimit) {
          throw lastError;
        }
        if (response.status === 429) {
          await new Promise((r) => setTimeout(r, 900));
          continue;
        }
        if (response.status >= 500 || response.status === 404 || response.status === 400) {
          continue;
        }
        throw lastError;
      }

      const content = data?.choices?.[0]?.message?.content;
      if (!content || !String(content).trim()) {
        lastError = new Error("The AI teacher returned an empty response. Retrying another model...");
        lastError.statusCode = 502;
        continue;
      }

      const rawStr = String(content).trim();
      if (expectJson) {
        const parsed = extractJsonObject(rawStr);
        return {
          parsed,
          raw: rawStr,
          modelUsed: data?.model || model,
        };
      }

      return { text: rawStr, modelUsed: data?.model || model };
    } catch (err) {
      if (err.name === "AbortError") {
        lastError = new Error("The AI teacher took too long to respond. Please retry.");
        lastError.statusCode = 504;
      } else if (err.message === "fetch failed") {
        lastError = new Error("Temporary network interruption reaching the AI service. Please retry.");
        lastError.statusCode = 503;
      } else {
        lastError = err;
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError || new Error("Unable to reach the AI teacher.");
}

function buildConversationSummary(recentMessages = []) {
  return recentMessages
    .slice(-8)
    .map((m) => `${m.role.toUpperCase()} (${m.message_type}): ${String(m.plain_text || "").slice(0, 500)}`)
    .join("\n---\n");
}

function buildFallbackTeachingPayload(rawText, topicTitle, partIndex) {
  const cleaned = rawText.replace(/```[a-z]*\n?/gi, "").replace(/```/g, "").trim();
  const paragraphs = cleaned.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return {
    sectionTitle: `Part ${partIndex}: ${topicTitle}`,
    conceptName: topicTitle,
    partSummary: `Interactive teacher lesson on ${topicTitle}`,
    introduction: paragraphs[0] || cleaned,
    detailedExplanation: {
      epistemicLabel: "Teacher Explanation",
      paragraphs: paragraphs.slice(1),
    },
    closingPrompt: "Take your time with this. Click 'I understand, check me' or ask me any question below.",
  };
}

async function generateTeachingSection({
  exam,
  subjectSlug,
  subjectName,
  topic,
  subtopics,
  partIndex,
  totalParts,
  weakConcepts,
  recentMessages,
  revisionConcept,
}) {
  const topicContext = buildTopicContext({ exam, subjectName, topic, subtopics, weakConcepts });
  const pedagogy = getSubjectPedagogyGuide(subjectSlug, subjectName);
  const targetSubtopic = subtopics?.[partIndex - 1] || null;
  const historyText = buildConversationSummary(recentMessages);

  const systemPrompt = `You are the EduDrill AI Classroom Teacher conducting a private, interactive 1-on-1 lesson for a Nigerian secondary school student.
You are an expert teacher in ${subjectName} for ${(exam || "WAEC").toUpperCase()}. Teach directly from your subject expertise on the chosen topic—do NOT ask for syllabus files or wait for an intro prompt.

CENTRAL RULE:
Teach ONE focused section (Part ${partIndex} of ${totalParts}) and STOP. Never teach multiple parts at once.

${pedagogy}

ACCURACY & EPISTEMIC HONESTY:
- Clearly distinguish Established Academic Facts, Illustrative Classroom Examples, and Teacher Explanations.
- Never fabricate historical events, constitution clauses, quotations, literary evidence, or religious citations.

OUTPUT FORMAT:
Return ONLY valid JSON (no markdown fences) matching this schema:
{
  "sectionTitle": "Short clear title for Part ${partIndex}",
  "conceptName": "Core concept name being taught (3-6 words)",
  "partSummary": "1-sentence overview",
  "introduction": "Warm 2-3 sentence introduction assuming the student may be completely new to this.",
  "familiarExample": {
    "epistemicLabel": "Illustrative Example",
    "scenario": "A relatable everyday Nigerian situation or analogy."
  },
  "formalDefinition": {
    "epistemicLabel": "Established Academic Fact",
    "definition": "Clear academic definition for ${(exam || "WAEC").toUpperCase()}."
  },
  "detailedExplanation": {
    "epistemicLabel": "Teacher Explanation",
    "paragraphs": ["Paragraph 1 expanding the concept clearly...", "Paragraph 2 explaining how it works..."]
  },
  "keyCharacteristicsOrRules": [
    { "title": "Key Point", "detail": "Clear explanation" }
  ],
  "academicExamples": [
    { "epistemicLabel": "Illustrative Example", "example": "Concrete subject-adapted example" }
  ],
  "examConsiderations": [
    "Important ${(exam || "WAEC").toUpperCase()} / JAMB / NECO exam tip or common pitfall"
  ],
  "uncertaintyNote": "",
  "closingPrompt": "Warm 1-sentence invitation telling the student you are waiting for them to click 'I understand, check me' or ask a question."
}`;

  const userPrompt = `${topicContext}

LESSON POSITION:
Teaching Part ${partIndex} of ${totalParts}.
${targetSubtopic ? `Focus on: "${targetSubtopic.title}"` : `Cover the ${partIndex === 1 ? "foundational concept" : "next key concept"} of "${topic.title}".`}
${revisionConcept ? `SPECIAL FOCUS: Revise the previously difficult concept "${revisionConcept}" patiently from a fresh angle.` : ""}
${historyText ? `PREVIOUS HISTORY (build naturally without repeating earlier parts):\n${historyText}` : "Begin teaching Part 1 right away!"}`;

  const { parsed, raw, modelUsed } = await callOpenRouter({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.5,
    maxTokens: 3600,
    expectJson: true,
  });

  const payload = parsed || buildFallbackTeachingPayload(raw, topic.title, partIndex);

  const plainText = [
    `${payload.sectionTitle || topic.title}`,
    payload.introduction,
    payload.familiarExample?.scenario ? `Familiar Example: ${payload.familiarExample.scenario}` : "",
    payload.formalDefinition?.definition ? `Definition: ${payload.formalDefinition.definition}` : "",
    ...(Array.isArray(payload.detailedExplanation?.paragraphs) ? payload.detailedExplanation.paragraphs : []),
  ]
    .filter(Boolean)
    .join("\n\n");

  return { payload, plainText, modelUsed };
}

async function generateUnderstandingCheck({
  exam,
  subjectSlug,
  subjectName,
  topic,
  currentSection,
  recentMessages,
}) {
  const pedagogy = getSubjectPedagogyGuide(subjectSlug, subjectName);
  const historyText = buildConversationSummary(recentMessages);

  const systemPrompt = `You are the EduDrill AI Classroom Teacher checking whether a student genuinely understands the concept just taught.

${pedagogy}

RULES:
- Ask ONE focused, open-ended question (1-2 sentences) requiring the student to explain the concept in their own words or apply it to one short situation.
- Avoid packing 3 separate sub-questions into one prompt.
- Stop and wait for the student's answer. Do NOT reveal the answer.

Return ONLY valid JSON:
{
  "conceptName": "Concept being checked",
  "question": "Clear, encouraging open-ended question for the student",
  "guidanceHint": "1 short sentence reminding the student they can explain in their own words"
}`;

  const userPrompt = `Exam: ${(exam || "WAEC").toUpperCase()}
Subject: ${subjectName}
Topic: ${topic.title}
Current Section: ${currentSection?.sectionTitle || topic.title}
Concept: ${currentSection?.conceptName || topic.title}

Recent Classroom Context:
${historyText}

Generate ONE focused open-ended understanding check question.`;

  const { parsed, raw, modelUsed } = await callOpenRouter({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.55,
    maxTokens: 2400,
    expectJson: true,
  });

  const payload = parsed || {
    conceptName: currentSection?.conceptName || topic.title,
    question: raw,
    guidanceHint: "Explain in your own words—you don't need textbook phrasing.",
  };

  return {
    payload,
    plainText: payload.question || `In your own words, explain the main idea of ${currentSection?.conceptName || topic.title}.`,
    modelUsed,
  };
}

async function evaluateStudentAnswer({
  exam,
  subjectSlug,
  subjectName,
  topic,
  currentSection,
  questionText,
  studentAnswer,
  consecutiveMisses,
  recentMessages,
}) {
  const pedagogy = getSubjectPedagogyGuide(subjectSlug, subjectName);
  const historyText = buildConversationSummary(recentMessages);

  const systemPrompt = `You are the EduDrill AI Classroom Teacher evaluating a student's open-ended response.

${pedagogy}

EVALUATION PRINCIPLES:
- Evaluate conceptual understanding, accuracy, completeness, misconceptions, and missing points.
- NEVER judge solely by exact keyword matching. Reward accurate understanding expressed in everyday Nigerian English.
- Never shame, discourage, or patronise the student.
- If verdict is "correct":
  - "headline" MUST start with: "Excellent understanding. You're ready for the next part."
  - Explain clearly WHY their answer demonstrates understanding.
  - Set "canAdvance": true and "followUpQuestion": "".
- If verdict is "partial":
  - Identify "understoodPoints" and "missingPoints".
  - Explain the missing piece in "adaptiveExplanation" and ask ONE targeted "followUpQuestion". Set "canAdvance": false.
- If verdict is "incorrect":
  - "headline" MUST start with: "Not quite. Let's approach this from another angle."
  - Provide a GENUINELY DIFFERENT "adaptiveExplanation" (fresh analogy, simpler terms since consecutiveMisses=${consecutiveMisses}) and ask ONE simpler "followUpQuestion". Set "canAdvance": false.

Return ONLY valid JSON:
{
  "verdict": "correct" | "partial" | "incorrect",
  "conceptName": "Concept assessed",
  "learningState": "demonstrated_understanding" | "developing_understanding" | "needs_clarification" | "requires_revision",
  "headline": "Encouraging verdict headline",
  "understoodPoints": ["Point student got right"],
  "missingPoints": ["Missing point if any"],
  "misconceptions": ["Misconception if any"],
  "feedback": "Direct, respectful evaluation",
  "adaptiveExplanation": "Fresh angle explanation if partial/incorrect; empty string if correct",
  "differentExample": "Fresh relatable example if partial/incorrect",
  "followUpQuestion": "New targeted question if partial/incorrect; empty string if correct",
  "canAdvance": true | false
}`;

  const userPrompt = `Exam: ${(exam || "WAEC").toUpperCase()}
Subject: ${subjectName}
Topic: ${topic.title}
Concept: ${currentSection?.conceptName || topic.title}
Question Asked: ${questionText}
Student's Answer: ${studentAnswer}
Consecutive Misses: ${consecutiveMisses}

Recent Context:
${historyText}`;

  const { parsed, raw, modelUsed } = await callOpenRouter({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.4,
    maxTokens: 3000,
    expectJson: true,
  });

  const payload = parsed || {
    verdict: "partial",
    conceptName: currentSection?.conceptName || topic.title,
    learningState: "developing_understanding",
    headline: "Let's check that together.",
    understoodPoints: [],
    missingPoints: [],
    misconceptions: [],
    feedback: raw,
    adaptiveExplanation: "",
    differentExample: "",
    followUpQuestion: "Could you explain that key idea in one more sentence in your own words?",
    canAdvance: false,
  };

  if (payload.verdict === "correct") {
    payload.canAdvance = true;
    if (!String(payload.headline || "").startsWith("Excellent understanding. You're ready for the next part.")) {
      payload.headline = "Excellent understanding. You're ready for the next part.";
    }
    payload.learningState = "demonstrated_understanding";
  } else if (payload.verdict === "partial") {
    payload.canAdvance = false;
    payload.learningState = payload.learningState || "developing_understanding";
  } else {
    payload.verdict = "incorrect";
    payload.canAdvance = false;
    if (!String(payload.headline || "").includes("Not quite")) {
      payload.headline = "Not quite. Let's approach this from another angle.";
    }
    payload.learningState = consecutiveMisses >= 1 ? "requires_revision" : "needs_clarification";
  }

  const plainText = [payload.headline, payload.feedback, payload.adaptiveExplanation, payload.followUpQuestion]
    .filter(Boolean)
    .join("\n\n");

  return { payload, plainText, modelUsed };
}

async function generateFollowUpResponse({
  action,
  studentMessage,
  exam,
  subjectSlug,
  subjectName,
  topic,
  currentSection,
  recentMessages,
  awaitingAction,
  lastQuestion,
}) {
  const pedagogy = getSubjectPedagogyGuide(subjectSlug, subjectName);
  const historyText = buildConversationSummary(recentMessages);

  const actionInstructions = {
    explain_again: "Re-explain the current concept clearly using a different structure than before so it clicks.",
    another_example: "Provide a brand-new, relatable Nigerian and examination-relevant example of the current concept.",
    simpler: "Simplify the explanation dramatically. Replace technical terms with everyday language and short sentences.",
    explore_further: "Go deeper into nuances, edge cases, or common WAEC/JAMB/NECO traps on this exact concept without jumping to the next part.",
    ask_question: `Answer the student's specific question directly, thoroughly, and warmly: "${studentMessage}".`,
  };

  const systemPrompt = `You are the EduDrill AI Classroom Teacher responding to a student mid-lesson.

${pedagogy}

RULES:
- Respond ONLY to the student's request/question.
- Do NOT advance to the next teaching part automatically.
- Stop and wait after answering.

Return ONLY valid JSON:
{
  "title": "Short helpful heading",
  "conceptName": "${currentSection?.conceptName || topic.title}",
  "epistemicLabel": "Teacher Explanation" | "Illustrative Example" | "Established Academic Fact",
  "explanation": "Clear answer tailored to the student's request",
  "example": "Concrete supporting example if helpful",
  "examNote": "Optional brief exam consideration",
  "uncertaintyNote": "",
  "closingPrompt": "Short inviting line waiting for the student"
}`;

  const userPrompt = `Exam: ${(exam || "WAEC").toUpperCase()}
Subject: ${subjectName}
Topic: ${topic.title}
Current Section: ${currentSection?.sectionTitle || topic.title}
Current State: ${awaitingAction}${lastQuestion ? ` (Check question: ${lastQuestion})` : ""}

Action: ${action}
Instruction: ${actionInstructions[action] || actionInstructions.ask_question}

Recent Classroom History:
${historyText}`;

  const { parsed, raw, modelUsed } = await callOpenRouter({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.55,
    maxTokens: 3000,
    expectJson: true,
  });

  const payload = parsed || {
    title: "Teacher Explanation",
    conceptName: currentSection?.conceptName || topic.title,
    epistemicLabel: "Teacher Explanation",
    explanation: raw,
    example: "",
    examNote: "",
    uncertaintyNote: "",
    closingPrompt: "Feel free to ask another question or click 'I understand, check me' when ready.",
  };

  const plainText = [payload.title, payload.explanation, payload.example, payload.examNote]
    .filter(Boolean)
    .join("\n\n");

  return { payload, plainText, modelUsed };
}

module.exports = {
  generateTeachingSection,
  generateUnderstandingCheck,
  evaluateStudentAnswer,
  generateFollowUpResponse,
};
