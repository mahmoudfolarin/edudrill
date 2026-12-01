import { getUserIdentifier } from "./userScope";

/**
 * Resolves the API base URL safely across web (Vite proxy / Vercel rewrite)
 * and Electron desktop builds.
 */
export function getClassroomApiBase() {
  const configured = (import.meta.env.VITE_API_URL || "https://edudrill-1.onrender.com").replace(/\/+$/, "");
  if (typeof window !== "undefined" && window.desktopApi) {
    return configured;
  }
  if (import.meta.env.PROD && import.meta.env.VITE_API_URL) {
    return configured;
  }
  return "";
}

export function getStudentKey() {
  return getUserIdentifier();
}

export function getStudentDisplayName() {
  try {
    const raw = localStorage.getItem("student_data");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.name) return parsed.name;
    }
  } catch {
    // ignore storage errors
  }
  return "Student";
}

export const LEARNING_STATE_META = {
  not_started: {
    label: "Not started",
    tone: "neutral",
    description: "You have not opened this topic yet.",
  },
  learning: {
    label: "Learning",
    tone: "blue",
    description: "Currently working through the teaching sections.",
  },
  needs_clarification: {
    label: "Needs clarification",
    tone: "red",
    description: "Some ideas need another explanation or example.",
  },
  developing_understanding: {
    label: "Developing understanding",
    tone: "amber",
    description: "You have grasped part of the concept; a key piece remains.",
  },
  demonstrated_understanding: {
    label: "Demonstrated understanding",
    tone: "green",
    description: "You explained this concept accurately in your own words.",
  },
  requires_revision: {
    label: "Requires revision",
    tone: "red",
    description: "Flagged for targeted revision before exams.",
  },
};

export function getLearningStateMeta(state) {
  return LEARNING_STATE_META[state] || LEARNING_STATE_META.not_started;
}

export function formatSubjectLabel(slug) {
  if (!slug) return "";
  const map = {
    "english-language": "English Language",
    "general-mathematics": "General Mathematics",
    "literature-in-english": "Literature-in-English",
    "christian-religious-studies": "Christian Religious Studies",
    "islamic-studies": "Islamic Studies",
    "civic-education": "Civic Education",
    "agricultural-science": "Agricultural Science",
    "further-mathematics": "Further Mathematics",
    "foods-and-nutrition": "Foods & Nutrition",
    "technical-drawing": "Technical Drawing",
    "nigerian-history": "Nigerian History",
  };
  if (map[slug]) return map[slug];
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

async function requestJson(path, options = {}, timeoutMs = 45000) {
  const base = getClassroomApiBase();
  const url = `${base}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });

    let data;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok || !data?.success) {
      const err = new Error(
        data?.message || `Request failed (${response.status}). Please check your connection and try again.`,
      );
      err.status = response.status;
      throw err;
    }

    return data;
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error("The request timed out. Please click Retry.", { cause: err });
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function fetchLearnDashboard({ studentKey, exam }) {
  const params = new URLSearchParams({ studentKey });
  if (exam) params.set("exam", exam);
  return requestJson(`/api/classroom/dashboard?${params.toString()}`);
}

export function fetchClassroomTopics({ studentKey, exam, subject }) {
  const params = new URLSearchParams({ studentKey, exam, subject });
  return requestJson(`/api/classroom/topics?${params.toString()}`);
}

export function fetchLearningInsights({ studentKey, exam, subject }) {
  const params = new URLSearchParams({ studentKey });
  if (exam) params.set("exam", exam);
  if (subject) params.set("subject", subject);
  return requestJson(`/api/classroom/insights?${params.toString()}`);
}

export function openClassroomSession({ studentKey, exam, subject, topicId }) {
  return requestJson(
    "/api/classroom/session/open",
    {
      method: "POST",
      body: JSON.stringify({ studentKey, exam, subject, topicId }),
    },
    65000,
  );
}

export function interactClassroomSession(sessionId, payload) {
  return requestJson(
    `/api/classroom/session/${sessionId}/interact`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    65000,
  );
}

export function reportClassroomMistake(payload) {
  return requestJson("/api/classroom/report-mistake", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function askClassroomDirect({ exam, subject, topic, message, history = [] }) {
  const res = await requestJson(
    "/api/ai-tutor/chat",
    {
      method: "POST",
      body: JSON.stringify({
        message,
        exam,
        subject,
        topic,
        generalTutor: false,
        messages: history.slice(-10),
      }),
    },
    60000,
  );
  return res.answer;
}
