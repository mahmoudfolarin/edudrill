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
- CRITICAL ACCURACY RULE: Never fabricate quotations, line numbers, character actions, or plot events from set texts. If a specific passage or set text is not provided in the curriculum context, state that clearly and teach the analytical skill using explicitly marked illustrative examples.`;
  }

  if (key.includes("english")) {
    return `SUBJECT PEDAGOGY (English Language):
- Teach grammatical, comprehension, summary, or oral-English rules explicitly.
- In keyPoints and academicExamples, always show clear CORRECT vs. INCORRECT usage pairs (e.g., "Incorrect: ... -> Correct: ...") and explain why.
- Address common Nigerian English exam pitfalls (concord, prepositions, tense sequence, stress patterns, summary conciseness).`;
  }

  if (key.includes("islamic") || key.includes("irk")) {
    return `SUBJECT PEDAGOGY (Islamic Studies / IRK):
- Use accurate Islamic terminology (with plain English explanation alongside Arabic/transliterated terms).
- Distinguish established Islamic teachings from illustrative everyday examples.
- CRITICAL ACCURACY RULE: Never fabricate Qur'anic surah/ayah numbers, Hadith narrators, or chains of transmission. If you are not completely certain of an exact reference number, state the principle honestly without guessing a citation.`;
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

function buildCurriculumContext({ exam, subjectName, topic, subtopics, lessons, weakConcepts }) {
  const cleanLessons = (lessons || [])
    .map((l) => {
      const raw = String(l.content || "");
      const isTemplate = raw.includes("${title}") || raw.trim().length < 40;
      const stripped = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      return {
        title: l.title,
        order: l.lesson_order,
        snippet: isTemplate ? null : stripped.slice(0, 450),
      };
    })
    .slice(0, 12);

  const subtopicList = (subtopics || []).map((s, idx) => `${idx + 1}. ${s.title}${s.description ? ` (${s.description})` : ""}`).join("\n");
  const lessonDetails = cleanLessons
    .map((l) => `- ${l.title}${l.snippet ? `: ${l.snippet}` : ""}`)
    .join("\n");

  const weakSummary = (weakConcepts || [])
    .map((c) => `- ${c.concept_name} [${c.learning_state}]${c.last_misconception ? `: previous misconception: ${c.last_misconception}` : ""}`)
    .join("\n");

  return `VERIFIED CURRICULUM CONTEXT:
Examination: ${(exam || "WAEC").toUpperCase()}
Subject: ${subjectName}
Topic: ${topic.title}
Topic Description: ${topic.description || "Standard senior secondary syllabus topic."}
Subtopics in Syllabus Order:
${subtopicList || "- Core concepts of " + topic.title}
${lessonDetails ? `\nVerified Lesson Notes:\n${lessonDetails}` : ""}
${weakSummary ? `\nStudent's Previous Weak Concepts to be Mindful Of:\n${weakSummary}` : ""}`;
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

async function callOpenRouter({ messages, temperature = 0.55, maxTokens = 2600, expectJson = true }) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    const err = new Error("OPENROUTER_API_KEY is not configured on the backend.");
    err.statusCode = 500;
    throw err;
  }

  const model = process.env.OPENROUTER_MODEL || "openrouter/free";
  let lastError = null;
  let includeReasoningHint = true;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 24000);

    try {
      const requestBody = {
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
      };
      if (includeReasoningHint) {
        requestBody.reasoning = { effort: "low" };
      }

      const response = await fetch(OPENROUTER_URL, {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://edudrill.com",
          "X-Title": "EduDrill AI Classroom",
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        const msg = data?.error?.message || `AI service returned status ${response.status}`;
        lastError = new Error(msg);
        lastError.statusCode = response.status;
        if (response.status === 400 && /reasoning/i.test(msg)) {
          includeReasoningHint = false;
          continue;
        }
        if (response.status >= 500 || response.status === 429) {
          await new Promise((r) => setTimeout(r, 400 * attempt));
          continue;
        }
        throw lastError;
      }

      const content = data?.choices?.[0]?.message?.content;
      if (!content || !String(content).trim()) {
        lastError = new Error("The AI teacher returned an empty response.");
        lastError.statusCode = 502;
        await new Promise((r) => setTimeout(r, 350 * attempt));
        continue;
      }

      if (expectJson) {
        const parsed = extractJsonObject(String(content));
        if (!parsed) {
          lastError = new Error("The AI teacher response could not be structured properly.");
          lastError.statusCode = 502;
          await new Promise((r) => setTimeout(r, 350 * attempt));
          continue;
        }
        return { parsed, raw: String(content), modelUsed: data?.model || model };
      }

      return { text: String(content).trim(), modelUsed: data?.model || model };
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
      if (attempt === 2) {
        throw lastError;
      }
      await new Promise((r) => setTimeout(r, 400 * attempt));
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError || new Error("Unable to reach the AI teacher.");
}

function buildConversationSummary(recentMessages = []) {
  return recentMessages
    .slice(-10)
    .map((m) => `${m.role.toUpperCase()} (${m.message_type}): ${String(m.plain_text || "").slice(0, 650)}`)
    .join("\n---\n");
}

async function generateTeachingSection({
  exam,
  subjectSlug,
  subjectName,
  topic,
  subtopics,
  lessons,
  partIndex,
  totalParts,
  weakConcepts,
  recentMessages,
  revisionConcept,
}) {
  const curriculum = buildCurriculumContext({ exam, subjectName, topic, subtopics, lessons, weakConcepts });
  const pedagogy = getSubjectPedagogyGuide(subjectSlug, subjectName);
  const targetSubtopic = subtopics?.[partIndex - 1] || null;
  const historyText = buildConversationSummary(recentMessages);

  const systemPrompt = `You are the EduDrill AI Classroom Teacher conducting a private, interactive 1-on-1 lesson for a Nigerian secondary school student.

CENTRAL RULE:
Teach ONE focused section (Part ${partIndex} of ${totalParts}) and STOP. Never teach multiple parts at once. Never ask the student to jump ahead automatically.

${pedagogy}

ACCURACY & EPISTEMIC HONESTY:
- Clearly distinguish Established Academic Facts, Illustrative Classroom Examples, and Teacher Explanations.
- Never fabricate historical events, constitution clauses, exam rules, quotations, literary evidence, or religious citations.
- If uncertain about an exact quote/date/citation, acknowledge uncertainty instead of inventing it.

OUTPUT FORMAT:
Return ONLY valid JSON (no markdown fences, no extra prose) matching this exact schema:
{
  "sectionTitle": "Short clear title for Part ${partIndex}",
  "conceptName": "Core concept name being taught in this section (3-6 words)",
  "partSummary": "1-sentence overview of what this section covers",
  "introduction": "Warm, accessible 2-3 sentence introduction assuming the student may be new to this.",
  "familiarExample": {
    "epistemicLabel": "Illustrative Example",
    "scenario": "A relatable everyday Nigerian situation or analogy that builds intuition before jargon."
  },
  "formalDefinition": {
    "epistemicLabel": "Established Academic Fact",
    "definition": "Clear, accurate academic definition suitable for ${(exam || "WAEC").toUpperCase()}."
  },
  "detailedExplanation": {
    "epistemicLabel": "Teacher Explanation",
    "paragraphs": ["Paragraph 1 expanding the concept clearly...", "Paragraph 2 connecting steps or mechanisms..."]
  },
  "keyCharacteristicsOrRules": [
    { "title": "Point or Rule Title", "detail": "Clear explanation (for English, include Correct vs Incorrect examples here)" }
  ],
  "academicExamples": [
    { "epistemicLabel": "Illustrative Example or Established Case", "example": "Concrete subject-adapted example with explanation" }
  ],
  "examConsiderations": [
    "Specific ${(exam || "WAEC").toUpperCase()} / JAMB / NECO exam tip, marking point, or common student mistake to avoid"
  ],
  "uncertaintyNote": "Empty string unless a specific citation/quote/syllabus item requires an honesty disclaimer",
  "closingPrompt": "Warm 1-sentence invitation telling the student you are waiting for them to click 'I understand, check me' or ask a question."
}`;

  const userPrompt = `${curriculum}

LESSON POSITION:
Teaching Part ${partIndex} of ${totalParts}.
${targetSubtopic ? `Focus Subtopic for this part: "${targetSubtopic.title}"${targetSubtopic.description ? ` — ${targetSubtopic.description}` : ""}` : `Cover the ${partIndex === 1 ? "foundational" : "next logical"} concept of "${topic.title}".`}
${revisionConcept ? `SPECIAL FOCUS: The student chose to revise the previously difficult concept "${revisionConcept}". Approach it patiently with fresh clarity.` : ""}

${historyText ? `PREVIOUS CLASSROOM HISTORY (do not repeat earlier parts verbatim; build naturally from them):\n${historyText}` : "This is the start of the lesson. Begin teaching immediately without asking the student what they want to start with."}

Generate Part ${partIndex} now as valid JSON.`;

  const { parsed, modelUsed } = await callOpenRouter({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.5,
    maxTokens: 1800,
    expectJson: true,
  });

  const plainText = [
    `${parsed.sectionTitle || topic.title}`,
    parsed.introduction,
    parsed.familiarExample?.scenario ? `Familiar Example: ${parsed.familiarExample.scenario}` : "",
    parsed.formalDefinition?.definition ? `Definition: ${parsed.formalDefinition.definition}` : "",
    ...(Array.isArray(parsed.detailedExplanation?.paragraphs) ? parsed.detailedExplanation.paragraphs : []),
  ]
    .filter(Boolean)
    .join("\n\n");

  return { payload: parsed, plainText, modelUsed };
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
- Prioritise ONE focused, open-ended question (1-2 sentences) that requires the student to explain the concept in their own words or apply it to one short situation.
- Avoid packing 3 separate sub-questions into one prompt so the student can answer clearly and concisely.
- Do NOT ask a trivial yes/no question or pure one-word recall unless paired with "why".
- Stop and wait for the student's answer. Do NOT include the answer in the question.

Return ONLY valid JSON:
{
  "conceptName": "Concept being checked",
  "question": "Clear, encouraging open-ended question for the student",
  "guidanceHint": "1 short sentence reminding the student they can explain in their own words"
}`;

  const userPrompt = `Exam: ${(exam || "WAEC").toUpperCase()}
Subject: ${subjectName}
Topic: ${topic.title}
Current Section Taught: ${currentSection?.sectionTitle || topic.title}
Concept: ${currentSection?.conceptName || topic.title}
Key Points Covered: ${JSON.stringify(currentSection?.keyCharacteristicsOrRules || [])}

Recent Classroom Context:
${historyText}

Generate ONE open-ended understanding check question as JSON.`;

  const { parsed, modelUsed } = await callOpenRouter({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.55,
    maxTokens: 1200,
    expectJson: true,
  });

  return {
    payload: parsed,
    plainText: parsed.question || `In your own words, explain the main idea of ${currentSection?.conceptName || topic.title}.`,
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
- NEVER judge solely by exact keyword matching. Reward accurate understanding expressed in simple or everyday Nigerian English.
- Never shame, discourage, or patronise the student.
- If verdict is "correct":
  - "headline" MUST start with: "Excellent understanding. You're ready for the next part."
  - Explain clearly WHY their answer demonstrates understanding.
  - Set "canAdvance": true and "followUpQuestion": "".
- If verdict is "partial":
  - Identify what they understood ("understoodPoints") and what is missing ("missingPoints").
  - Explain the missing piece clearly in "adaptiveExplanation".
  - Ask ONE targeted "followUpQuestion" to verify the missing piece. Set "canAdvance": false.
- If verdict is "incorrect":
  - "headline" MUST start with: "Not quite. Let's approach this from another angle."
  - Identify misconceptions respectfully ("misconceptions").
  - Provide a GENUINELY DIFFERENT "adaptiveExplanation" (do NOT repeat the earlier explanation; use a fresh everyday analogy, contrast, or step-by-step breakdown; simplify harder words since consecutiveMisses=${consecutiveMisses}).
  - Ask ONE simpler, encouraging "followUpQuestion". Set "canAdvance": false.

Return ONLY valid JSON:
{
  "verdict": "correct" | "partial" | "incorrect",
  "conceptName": "Concept assessed",
  "learningState": "demonstrated_understanding" | "developing_understanding" | "needs_clarification" | "requires_revision",
  "headline": "Encouraging verdict headline",
  "understoodPoints": ["Point student got right"],
  "missingPoints": ["Important point missing if partial/incorrect"],
  "misconceptions": ["Specific misconception if any"],
  "feedback": "Direct, respectful evaluation of the student's answer",
  "adaptiveExplanation": "Required for partial/incorrect: a genuinely new angle or explanation of the missing/misunderstood idea; empty string if correct",
  "differentExample": "Optional fresh relatable example when incorrect or partial",
  "followUpQuestion": "New targeted understanding check if partial or incorrect; empty string if correct",
  "canAdvance": true | false
}`;

  const userPrompt = `Exam: ${(exam || "WAEC").toUpperCase()}
Subject: ${subjectName}
Topic: ${topic.title}
Concept: ${currentSection?.conceptName || topic.title}
Question Asked: ${questionText}
Student's Answer: ${studentAnswer}
Consecutive Misses So Far: ${consecutiveMisses}

Recent Classroom History:
${historyText}

Evaluate the student's answer strictly according to the rubric and return valid JSON.`;

  const { parsed, modelUsed } = await callOpenRouter({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.4,
    maxTokens: 2200,
    expectJson: true,
  });

  // Enforce required UX copy guarantees
  if (parsed.verdict === "correct") {
    parsed.canAdvance = true;
    if (!String(parsed.headline || "").startsWith("Excellent understanding. You're ready for the next part.")) {
      parsed.headline = "Excellent understanding. You're ready for the next part.";
    }
    parsed.learningState = "demonstrated_understanding";
  } else if (parsed.verdict === "partial") {
    parsed.canAdvance = false;
    parsed.learningState = parsed.learningState || "developing_understanding";
  } else {
    parsed.verdict = "incorrect";
    parsed.canAdvance = false;
    if (!String(parsed.headline || "").includes("Not quite")) {
      parsed.headline = "Not quite. Let's approach this from another angle.";
    }
    parsed.learningState = consecutiveMisses >= 1 ? "requires_revision" : "needs_clarification";
  }

  const plainText = [parsed.headline, parsed.feedback, parsed.adaptiveExplanation, parsed.followUpQuestion]
    .filter(Boolean)
    .join("\n\n");

  return { payload: parsed, plainText, modelUsed };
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
    another_example: "Provide a brand-new, relatable Nigerian and examination-relevant example of the current concept, and unpack why it fits.",
    simpler: "Simplify the explanation dramatically. Replace technical terms with everyday language and short, clear sentences.",
    explore_further: "Go deeper into nuances, edge cases, comparisons, or common WAEC/JAMB/NECO traps on this exact concept—without jumping to the next syllabus part.",
    ask_question: `Answer the student's specific question directly, thoroughly, and warmly: "${studentMessage}". Connect it back to the current topic.`,
  };

  const systemPrompt = `You are the EduDrill AI Classroom Teacher responding to a student mid-lesson.

${pedagogy}

RULES:
- Respond ONLY to the student's request/action.
- Do NOT advance to the next teaching part or dump the next syllabus section.
- Stop and wait after answering.
- Maintain epistemic honesty: distinguish Established Academic Facts from Illustrative Examples, and never fabricate quotes, dates, or citations.

Return ONLY valid JSON:
{
  "title": "Short helpful heading for this response",
  "conceptName": "${currentSection?.conceptName || topic.title}",
  "epistemicLabel": "Teacher Explanation" | "Illustrative Example" | "Established Academic Fact",
  "explanation": "Clear multi-paragraph answer tailored to the student's request",
  "example": "Concrete supporting example (especially if asked for an example or simpler explanation)",
  "examNote": "Optional brief exam consideration if helpful, or empty string",
  "uncertaintyNote": "Empty string unless an honest uncertainty disclosure is needed",
  "closingPrompt": "Short inviting line waiting for the student's next move"
}`;

  const userPrompt = `Exam: ${(exam || "WAEC").toUpperCase()}
Subject: ${subjectName}
Topic: ${topic.title}
Current Section: ${currentSection?.sectionTitle || topic.title}
Current State: ${awaitingAction}${lastQuestion ? ` (Active check question: ${lastQuestion})` : ""}

Requested Action: ${action}
Instruction: ${actionInstructions[action] || actionInstructions.ask_question}

Recent Classroom History:
${historyText}

Return valid JSON now.`;

  const { parsed, modelUsed } = await callOpenRouter({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.55,
    maxTokens: 2000,
    expectJson: true,
  });

  const plainText = [parsed.title, parsed.explanation, parsed.example, parsed.examNote]
    .filter(Boolean)
    .join("\n\n");

  return { payload: parsed, plainText, modelUsed };
}

module.exports = {
  generateTeachingSection,
  generateUnderstandingCheck,
  evaluateStudentAnswer,
  generateFollowUpResponse,
};
