const pool = require("../config/database");
const { ensureClassroomTables } = require("../services/classroomDb");
const {
  generateTeachingSection,
  generateUnderstandingCheck,
  evaluateStudentAnswer,
  generateFollowUpResponse,
} = require("../services/classroomAiService");

const inFlightOpenLocks = new Map();
const inFlightSessionLocks = new Map();

function withLock(map, key, fn) {
  if (map.has(key)) {
    return map.get(key);
  }
  const promise = Promise.resolve()
    .then(fn)
    .finally(() => {
      map.delete(key);
    });
  map.set(key, promise);
  return promise;
}

async function fetchTopicBundle(topicId) {
  const topicRes = await pool.query(
    `
    SELECT
      t.id,
      t.title,
      t.slug,
      t.description,
      t.topic_order,
      s.id AS syllabus_id,
      s.exam,
      s.syllabus_year,
      s.title AS syllabus_title,
      sub.id AS subject_id,
      sub.name AS subject_name,
      sub.slug AS subject_slug
    FROM topics t
    JOIN syllabuses s ON t.syllabus_id = s.id
    JOIN subjects sub ON s.subject_id = sub.id
    WHERE t.id = $1 AND t.is_active = TRUE AND s.is_active = TRUE
    LIMIT 1
    `,
    [topicId],
  );

  if (topicRes.rows.length === 0) {
    return null;
  }

  const topic = topicRes.rows[0];

  const [subtopicsRes, lessonsRes] = await Promise.all([
    pool.query(
      `
      SELECT id, title, slug, description, subtopic_order
      FROM subtopics
      WHERE topic_id = $1 AND is_active = TRUE
      ORDER BY subtopic_order ASC, id ASC
      `,
      [topicId],
    ),
    pool.query(
      `
      SELECT id, title, slug, content, lesson_order, subtopic_id
      FROM lessons
      WHERE topic_id = $1 AND is_active = TRUE
      ORDER BY lesson_order ASC, id ASC
      `,
      [topicId],
    ),
  ]);

  return {
    topic,
    subtopics: subtopicsRes.rows,
    lessons: lessonsRes.rows,
  };
}

async function getSessionDetails(sessionId) {
  const [sessionRes, messagesRes, conceptsRes, assessmentsRes] = await Promise.all([
    pool.query(`SELECT * FROM classroom_sessions WHERE id = $1 LIMIT 1`, [sessionId]),
    pool.query(`SELECT * FROM classroom_messages WHERE session_id = $1 ORDER BY id ASC`, [sessionId]),
    pool.query(
      `
      SELECT cm.*
      FROM classroom_concept_memory cm
      JOIN classroom_sessions cs
        ON cs.student_key = cm.student_key
       AND cs.exam = cm.exam
       AND cs.topic_id = cm.topic_id
      WHERE cs.id = $1
      ORDER BY cm.last_studied_at DESC
      `,
      [sessionId],
    ),
    pool.query(
      `
      SELECT id, concept_name, question_text, student_answer, verdict, feedback, created_at
      FROM classroom_assessments
      WHERE session_id = $1
      ORDER BY created_at DESC
      LIMIT 10
      `,
      [sessionId],
    ),
  ]);

  if (sessionRes.rows.length === 0) {
    return null;
  }

  return {
    session: sessionRes.rows[0],
    messages: messagesRes.rows,
    concepts: conceptsRes.rows,
    assessments: assessmentsRes.rows,
  };
}

function getLatestTeachingSection(messages) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].message_type === "teaching_section" && messages[i].structured_payload) {
      return messages[i].structured_payload;
    }
  }
  return null;
}

async function upsertConceptMemory({
  studentKey,
  exam,
  subjectSlug,
  topicId,
  conceptName,
  learningState,
  verdict = null,
  misconception = null,
  feedback = null,
}) {
  if (!conceptName) return;

  const isCorrect = verdict === "correct" ? 1 : 0;
  const isPartial = verdict === "partial" ? 1 : 0;
  const isIncorrect = verdict === "incorrect" ? 1 : 0;
  const needsRevision =
    learningState === "requires_revision" || learningState === "needs_clarification";

  await pool.query(
    `
    INSERT INTO classroom_concept_memory (
      student_key, exam, subject_slug, topic_id, concept_name,
      learning_state, correct_count, partial_count, incorrect_count,
      last_misconception, last_assessment_feedback, needs_revision, last_studied_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP)
    ON CONFLICT (student_key, exam, topic_id, concept_name)
    DO UPDATE SET
      learning_state = EXCLUDED.learning_state,
      correct_count = classroom_concept_memory.correct_count + EXCLUDED.correct_count,
      partial_count = classroom_concept_memory.partial_count + EXCLUDED.partial_count,
      incorrect_count = classroom_concept_memory.incorrect_count + EXCLUDED.incorrect_count,
      last_misconception = COALESCE(EXCLUDED.last_misconception, classroom_concept_memory.last_misconception),
      last_assessment_feedback = COALESCE(EXCLUDED.last_assessment_feedback, classroom_concept_memory.last_assessment_feedback),
      needs_revision = EXCLUDED.needs_revision,
      last_studied_at = CURRENT_TIMESTAMP
    `,
    [
      studentKey,
      exam,
      subjectSlug,
      topicId,
      conceptName.slice(0, 250),
      learningState,
      isCorrect,
      isPartial,
      isIncorrect,
      misconception,
      feedback,
      needsRevision,
    ],
  );
}

// =====================================================
// GET LEARN DASHBOARD (SCREEN A)
// =====================================================
async function getDashboard(req, res) {
  try {
    await ensureClassroomTables();
    const studentKey = String(req.query.studentKey || "").trim();
    const exam = req.query.exam ? String(req.query.exam).toLowerCase() : null;

    if (!studentKey) {
      return res.status(400).json({ success: false, message: "studentKey is required" });
    }

    const examsRes = await pool.query(
      `SELECT id, name, slug, description FROM exams WHERE is_active = TRUE ORDER BY id ASC`,
    );

    const activeExam = exam || "waec";

    const [subjectsRes, recentRes, conceptStatsRes, revisionRes] = await Promise.all([
      pool.query(
        `
        SELECT s.id, s.name, s.slug, s.subject_group, s.icon, s.is_new
        FROM exam_subjects es
        JOIN exams e ON es.exam_id = e.id
        JOIN subjects s ON es.subject_id = s.id
        WHERE LOWER(e.slug) = LOWER($1)
          AND e.is_active = TRUE
          AND es.is_active = TRUE
          AND s.is_active = TRUE
        ORDER BY
          CASE s.subject_group
            WHEN 'Core Subjects' THEN 1
            WHEN 'Science' THEN 2
            WHEN 'Humanities' THEN 3
            WHEN 'Business' THEN 4
            WHEN 'Trade / Vocational' THEN 5
            ELSE 6
          END,
          s.name ASC
        `,
        [activeExam],
      ),
      pool.query(
        `
        SELECT cs.*,
          (SELECT COUNT(*)::int FROM classroom_concept_memory cm
           WHERE cm.student_key = cs.student_key AND cm.exam = cs.exam
             AND cm.topic_id = cs.topic_id AND cm.learning_state = 'demonstrated_understanding') AS demonstrated_concepts,
          (SELECT COUNT(*)::int FROM classroom_concept_memory cm
           WHERE cm.student_key = cs.student_key AND cm.exam = cs.exam
             AND cm.topic_id = cs.topic_id) AS total_concepts
        FROM classroom_sessions cs
        WHERE cs.student_key = $1
        ORDER BY (CASE WHEN LOWER(cs.exam) = LOWER($2) THEN 0 ELSE 1 END), cs.last_activity_at DESC
        LIMIT 8
        `,
        [studentKey, activeExam],
      ),
      pool.query(
        `
        SELECT learning_state, COUNT(*)::int AS count
        FROM classroom_concept_memory
        WHERE student_key = $1
        GROUP BY learning_state
        `,
        [studentKey],
      ),
      pool.query(
        `
        SELECT cm.*, t.title AS topic_title, sub.name AS subject_name
        FROM classroom_concept_memory cm
        JOIN topics t ON t.id = cm.topic_id
        LEFT JOIN subjects sub ON sub.slug = cm.subject_slug
        WHERE cm.student_key = $1
          AND (cm.needs_revision = TRUE OR cm.learning_state IN ('requires_revision', 'needs_clarification'))
        ORDER BY cm.last_studied_at DESC
        LIMIT 6
        `,
        [studentKey],
      ),
    ]);

    const recentSessions = recentRes.rows;
    const continueSession = recentSessions[0] || null;

    const stateCounts = {
      learning: 0,
      needs_clarification: 0,
      developing_understanding: 0,
      demonstrated_understanding: 0,
      requires_revision: 0,
    };
    for (const row of conceptStatsRes.rows) {
      if (Object.prototype.hasOwnProperty.call(stateCounts, row.learning_state)) {
        stateCounts[row.learning_state] = row.count;
      }
    }

    const totalTopicsStudied = recentSessions.length;
    const subjectProgressMap = {};
    for (const s of recentSessions) {
      if (s.exam.toLowerCase() === activeExam) {
        subjectProgressMap[s.subject_slug] = subjectProgressMap[s.subject_slug] || {
          topicsStarted: 0,
          demonstratedTopics: 0,
        };
        subjectProgressMap[s.subject_slug].topicsStarted += 1;
        if (s.learning_state === "demonstrated_understanding") {
          subjectProgressMap[s.subject_slug].demonstratedTopics += 1;
        }
      }
    }

    const subjects = subjectsRes.rows.map((sub) => ({
      ...sub,
      topicsStarted: subjectProgressMap[sub.slug]?.topicsStarted || 0,
      demonstratedTopics: subjectProgressMap[sub.slug]?.demonstratedTopics || 0,
    }));

    return res.json({
      success: true,
      activeExam,
      exams: examsRes.rows,
      continueSession,
      recentSessions,
      subjects,
      progressSummary: {
        topicsStudied: totalTopicsStudied,
        ...stateCounts,
      },
      recommendedRevision: revisionRes.rows,
    });
  } catch (error) {
    console.error("Classroom dashboard error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load Learn dashboard.",
    });
  }
}

// =====================================================
// GET TOPIC SELECTION FOR EXAM + SUBJECT (SCREEN B)
// =====================================================
async function getTopics(req, res) {
  try {
    await ensureClassroomTables();
    const exam = String(req.query.exam || "waec").toLowerCase();
    const subject = String(req.query.subject || "").toLowerCase();
    const studentKey = String(req.query.studentKey || "").trim();

    if (!subject) {
      return res.status(400).json({ success: false, message: "subject is required" });
    }

    const syllabusRes = await pool.query(
      `
      SELECT
        s.id, s.exam, s.syllabus_year, s.title, s.description,
        s.verification_status, s.source_name,
        sub.id AS subject_id, sub.name AS subject_name, sub.slug AS subject_slug
      FROM syllabuses s
      JOIN subjects sub ON s.subject_id = sub.id
      JOIN syllabus_exams se ON se.syllabus_id = s.id
      JOIN exams e ON se.exam_id = e.id
      WHERE LOWER(e.slug) = LOWER($1)
        AND LOWER(sub.slug) = LOWER($2)
        AND s.is_active = TRUE
        AND se.is_active = TRUE
        AND e.is_active = TRUE
      ORDER BY s.created_at DESC
      LIMIT 1
      `,
      [exam, subject],
    );

    if (syllabusRes.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No syllabus has been published for this subject yet.",
      });
    }

    const syllabus = syllabusRes.rows[0];

    const topicsRes = await pool.query(
      `
      SELECT
        t.id,
        t.title,
        t.slug,
        t.description,
        t.topic_order,
        COUNT(DISTINCT st.id)::int AS subtopic_count,
        COUNT(DISTINCT l.id)::int AS lesson_count
      FROM topics t
      LEFT JOIN subtopics st ON st.topic_id = t.id AND st.is_active = TRUE
      LEFT JOIN lessons l ON l.topic_id = t.id AND l.is_active = TRUE
      WHERE t.syllabus_id = $1 AND t.is_active = TRUE
      GROUP BY t.id
      ORDER BY t.topic_order ASC, t.id ASC
      `,
      [syllabus.id],
    );

    let sessionByTopic = new Map();
    let weakCountByTopic = new Map();
    let recentTopicSessions = [];

    if (studentKey) {
      const [sessionsRes, weakRes] = await Promise.all([
        pool.query(
          `
          SELECT * FROM classroom_sessions
          WHERE student_key = $1 AND LOWER(exam) = LOWER($2) AND LOWER(subject_slug) = LOWER($3)
          ORDER BY last_activity_at DESC
          `,
          [studentKey, exam, subject],
        ),
        pool.query(
          `
          SELECT topic_id, COUNT(*)::int AS weak_count
          FROM classroom_concept_memory
          WHERE student_key = $1
            AND LOWER(exam) = LOWER($2)
            AND LOWER(subject_slug) = LOWER($3)
            AND (needs_revision = TRUE OR learning_state IN ('requires_revision', 'needs_clarification'))
          GROUP BY topic_id
          `,
          [studentKey, exam, subject],
        ),
      ]);

      recentTopicSessions = sessionsRes.rows;
      sessionByTopic = new Map(sessionsRes.rows.map((r) => [r.topic_id, r]));
      weakCountByTopic = new Map(weakRes.rows.map((r) => [r.topic_id, r.weak_count]));
    }

    const topics = topicsRes.rows.map((t) => {
      const sess = sessionByTopic.get(t.id);
      return {
        ...t,
        learning_state: sess ? sess.learning_state : "not_started",
        sections_completed: sess ? sess.sections_completed : 0,
        current_part_index: sess ? sess.current_part_index : 0,
        total_parts_estimated: sess ? sess.total_parts_estimated : Math.max(3, Math.min(t.subtopic_count || 3, 8)),
        last_activity_at: sess ? sess.last_activity_at : null,
        last_section_title: sess ? sess.last_section_title : null,
        weak_concept_count: weakCountByTopic.get(t.id) || 0,
      };
    });

    return res.json({
      success: true,
      exam,
      syllabus: {
        id: syllabus.id,
        exam: syllabus.exam,
        syllabus_year: syllabus.syllabus_year,
        title: syllabus.title,
        description: syllabus.description,
        verification_status: syllabus.verification_status,
        source_name: syllabus.source_name,
        subject_name: syllabus.subject_name,
        subject_slug: syllabus.subject_slug,
      },
      topics,
      recentTopicSessions: recentTopicSessions.slice(0, 4),
    });
  } catch (error) {
    console.error("Classroom getTopics error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load topics for this subject.",
    });
  }
}

// =====================================================
// GET LEARNING INSIGHTS (SCREEN E)
// =====================================================
async function getInsights(req, res) {
  try {
    await ensureClassroomTables();
    const studentKey = String(req.query.studentKey || "").trim();
    const exam = req.query.exam ? String(req.query.exam).toLowerCase() : null;
    const subject = req.query.subject ? String(req.query.subject).toLowerCase() : null;

    if (!studentKey) {
      return res.status(400).json({ success: false, message: "studentKey is required" });
    }

    const filters = ["student_key = $1"];
    const params = [studentKey];

    if (exam) {
      params.push(exam);
      filters.push(`LOWER(exam) = LOWER($${params.length})`);
    }
    if (subject) {
      params.push(subject);
      filters.push(`LOWER(subject_slug) = LOWER($${params.length})`);
    }

    const whereClause = filters.join(" AND ");

    const [sessionsRes, conceptsRes, assessmentsRes] = await Promise.all([
      pool.query(
        `
        SELECT * FROM classroom_sessions
        WHERE ${whereClause}
        ORDER BY last_activity_at DESC
        LIMIT 25
        `,
        params,
      ),
      pool.query(
        `
        SELECT cm.*, t.title AS topic_title, sub.name AS subject_name
        FROM classroom_concept_memory cm
        JOIN topics t ON t.id = cm.topic_id
        LEFT JOIN subjects sub ON sub.slug = cm.subject_slug
        WHERE ${whereClause.replace(/student_key/g, "cm.student_key").replace(/LOWER\(exam\)/g, "LOWER(cm.exam)").replace(/LOWER\(subject_slug\)/g, "LOWER(cm.subject_slug)")}
        ORDER BY cm.last_studied_at DESC
        `,
        params,
      ),
      pool.query(
        `
        SELECT ca.*, cs.exam, cs.subject_slug, cs.subject_name, cs.topic_title
        FROM classroom_assessments ca
        JOIN classroom_sessions cs ON cs.id = ca.session_id
        WHERE ca.student_key = $1
          ${exam ? "AND LOWER(cs.exam) = LOWER($2)" : ""}
          ${subject ? `AND LOWER(cs.subject_slug) = LOWER($${exam ? 3 : 2})` : ""}
        ORDER BY ca.created_at DESC
        LIMIT 20
        `,
        params,
      ),
    ]);

    const sessions = sessionsRes.rows;
    const concepts = conceptsRes.rows;
    const assessments = assessmentsRes.rows;

    const stateCounts = {
      learning: 0,
      needs_clarification: 0,
      developing_understanding: 0,
      demonstrated_understanding: 0,
      requires_revision: 0,
    };

    const subjectMap = new Map();
    for (const c of concepts) {
      if (Object.prototype.hasOwnProperty.call(stateCounts, c.learning_state)) {
        stateCounts[c.learning_state] += 1;
      }

      const subKey = `${c.exam}:${c.subject_slug}`;
      if (!subjectMap.has(subKey)) {
        subjectMap.set(subKey, {
          exam: c.exam,
          subject_slug: c.subject_slug,
          subject_name: c.subject_name || c.subject_slug,
          totalConcepts: 0,
          demonstrated: 0,
          developing: 0,
          needsAttention: 0,
        });
      }
      const entry = subjectMap.get(subKey);
      entry.totalConcepts += 1;
      if (c.learning_state === "demonstrated_understanding") entry.demonstrated += 1;
      else if (c.learning_state === "developing_understanding") entry.developing += 1;
      else if (c.learning_state === "needs_clarification" || c.learning_state === "requires_revision") {
        entry.needsAttention += 1;
      }
    }

    const weakConcepts = concepts.filter(
      (c) => c.needs_revision || c.learning_state === "requires_revision" || c.learning_state === "needs_clarification",
    );

    const sectionsCompleted = sessions.reduce((sum, s) => sum + (s.sections_completed || 0), 0);
    const uniqueSubjects = new Set(sessions.map((s) => s.subject_slug));

    return res.json({
      success: true,
      summary: {
        topicsStudied: sessions.length,
        sectionsCompleted,
        subjectsStudied: uniqueSubjects.size,
        conceptsTracked: concepts.length,
        assessmentsCompleted: assessments.length,
        ...stateCounts,
      },
      weakConcepts,
      subjectProgress: Array.from(subjectMap.values()),
      recentAssessments: assessments,
      recentSessions: sessions,
    });
  } catch (error) {
    console.error("Classroom insights error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load learning insights.",
    });
  }
}

// =====================================================
// OPEN OR RESUME TOPIC SESSION (SCREEN C)
// =====================================================
async function openSession(req, res) {
  try {
    await ensureClassroomTables();
    const { studentKey, exam = "waec", subject, topicId } = req.body;

    if (!studentKey || !topicId) {
      return res.status(400).json({
        success: false,
        message: "studentKey and topicId are required.",
      });
    }

    const normalizedExam = String(exam).toLowerCase();
    const lockKey = `${studentKey}:${normalizedExam}:${topicId}`;

    const result = await withLock(inFlightOpenLocks, lockKey, async () => {
      const bundle = await fetchTopicBundle(Number(topicId));
      if (!bundle) {
        return { notFound: true };
      }

      const { topic, subtopics, lessons } = bundle;
      const subjectSlug = subject || topic.subject_slug;
      const subjectName = topic.subject_name;
      const estimatedParts = Math.max(3, Math.min(subtopics.length || 3, 8));

      const upsertRes = await pool.query(
        `
        INSERT INTO classroom_sessions (
          student_key, exam, subject_slug, subject_name, topic_id, topic_title,
          current_part_index, total_parts_estimated, learning_state, awaiting_action, last_activity_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, 1, $7, 'learning', 'student_choice', CURRENT_TIMESTAMP)
        ON CONFLICT (student_key, exam, topic_id)
        DO UPDATE SET
          last_activity_at = CURRENT_TIMESTAMP
        RETURNING *
        `,
        [studentKey, normalizedExam, subjectSlug, subjectName, topic.id, topic.title, estimatedParts],
      );

      const session = upsertRes.rows[0];

      const existingMessages = await pool.query(
        `SELECT * FROM classroom_messages WHERE session_id = $1 ORDER BY id ASC`,
        [session.id],
      );

      // If this session already has messages, resume immediately without extra AI calls
      if (existingMessages.rows.length > 0) {
        const details = await getSessionDetails(session.id);
        return {
          ...details,
          topic,
          subtopics,
        };
      }

      // Check for previously difficult concepts in this subject/topic
      const weakRes = await pool.query(
        `
        SELECT cm.*, t.title AS topic_title
        FROM classroom_concept_memory cm
        JOIN topics t ON t.id = cm.topic_id
        WHERE cm.student_key = $1
          AND LOWER(cm.exam) = LOWER($2)
          AND LOWER(cm.subject_slug) = LOWER($3)
          AND (cm.needs_revision = TRUE OR cm.learning_state IN ('requires_revision', 'needs_clarification'))
        ORDER BY cm.last_studied_at DESC
        LIMIT 3
        `,
        [studentKey, normalizedExam, subjectSlug],
      );

      if (weakRes.rows.length > 0) {
        const topWeak = weakRes.rows[0];
        const revisionPayload = {
          title: "Welcome back! Quick revision check before we begin",
          recommendedConcept: topWeak.concept_name,
          fromTopic: topWeak.topic_title,
          learningState: topWeak.learning_state,
          reason: topWeak.last_misconception || topWeak.last_assessment_feedback || "You asked for extra clarification on this concept earlier.",
          options: weakRes.rows.map((w) => ({
            conceptName: w.concept_name,
            topicTitle: w.topic_title,
            learningState: w.learning_state,
          })),
        };

        const promptText = `Before we start "${topic.title}", would you like a quick revision of "${topWeak.concept_name}" (from ${topWeak.topic_title}), or should we jump straight into Part 1?`;

        await pool.query(
          `
          INSERT INTO classroom_messages (session_id, role, message_type, part_index, structured_payload, plain_text)
          VALUES ($1, 'teacher', 'revision_prompt', 1, $2, $3)
          `,
          [session.id, JSON.stringify(revisionPayload), promptText],
        );

        await pool.query(
          `UPDATE classroom_sessions SET awaiting_action = 'revision_choice' WHERE id = $1`,
          [session.id],
        );

        const details = await getSessionDetails(session.id);
        return {
          ...details,
          topic,
          subtopics,
        };
      }

      // Otherwise, auto-start teaching Part 1 right away!
      const { payload, plainText } = await generateTeachingSection({
        exam: normalizedExam,
        subjectSlug,
        subjectName,
        topic,
        subtopics,
        lessons,
        partIndex: 1,
        totalParts: estimatedParts,
        weakConcepts: [],
        recentMessages: [],
      });

      await pool.query(
        `
        INSERT INTO classroom_messages (session_id, role, message_type, part_index, structured_payload, plain_text)
        VALUES ($1, 'teacher', 'teaching_section', 1, $2, $3)
        `,
        [session.id, JSON.stringify(payload), plainText],
      );

      await pool.query(
        `
        UPDATE classroom_sessions
        SET sections_completed = 1,
            awaiting_action = 'student_choice',
            learning_state = 'learning',
            last_section_title = $2,
            last_concept_name = $3,
            last_activity_at = CURRENT_TIMESTAMP
        WHERE id = $1
        `,
        [session.id, payload.sectionTitle || topic.title, payload.conceptName || topic.title],
      );

      await upsertConceptMemory({
        studentKey,
        exam: normalizedExam,
        subjectSlug,
        topicId: topic.id,
        conceptName: payload.conceptName || topic.title,
        learningState: "learning",
      });

      const details = await getSessionDetails(session.id);
      return {
        ...details,
        topic,
        subtopics,
      };
    });

    if (result?.notFound) {
      return res.status(404).json({ success: false, message: "Topic not found." });
    }

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Classroom openSession error:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to start AI Classroom session. Please try again.",
    });
  }
}

// =====================================================
// INTERACT WITH CLASSROOM SESSION
// =====================================================
async function interactWithSession(req, res) {
  const sessionId = Number(req.params.sessionId);
  const { studentKey, action, message = "", conceptName = "" } = req.body;

  if (!sessionId || !studentKey || !action) {
    return res.status(400).json({
      success: false,
      message: "sessionId, studentKey, and action are required.",
    });
  }

  try {
    await ensureClassroomTables();

    const result = await withLock(inFlightSessionLocks, String(sessionId), async () => {
      const details = await getSessionDetails(sessionId);
      if (!details) {
        return { notFound: true };
      }

      const { session, messages, concepts } = details;
      if (session.student_key !== studentKey) {
        return { forbidden: true };
      }

      const bundle = await fetchTopicBundle(session.topic_id);
      if (!bundle) {
        return { notFound: true };
      }
      const { topic, subtopics, lessons } = bundle;
      const currentSection = getLatestTeachingSection(messages);
      const weakConcepts = concepts.filter(
        (c) => c.needs_revision || c.learning_state === "requires_revision" || c.learning_state === "needs_clarification",
      );

      // 1. START TOPIC / SKIP REVISION / REVISE CONCEPT
      if (action === "skip_revision" || action === "start_topic" || action === "revise_concept") {
        const isRevision = action === "revise_concept";
        const label = isRevision
          ? `Let's revise "${conceptName || "that difficult concept"}" first.`
          : `Let's begin "${topic.title}" now.`;

        await pool.query(
          `
          INSERT INTO classroom_messages (session_id, role, message_type, part_index, plain_text)
          VALUES ($1, 'student', 'student_action', $2, $3)
          `,
          [sessionId, session.current_part_index, label],
        );

        const { payload, plainText } = await generateTeachingSection({
          exam: session.exam,
          subjectSlug: session.subject_slug,
          subjectName: session.subject_name,
          topic,
          subtopics,
          lessons,
          partIndex: session.current_part_index,
          totalParts: session.total_parts_estimated,
          weakConcepts,
          recentMessages: messages,
          revisionConcept: isRevision ? conceptName : null,
        });

        await pool.query(
          `
          INSERT INTO classroom_messages (session_id, role, message_type, part_index, structured_payload, plain_text)
          VALUES ($1, 'teacher', 'teaching_section', $2, $3, $4)
          `,
          [sessionId, session.current_part_index, JSON.stringify(payload), plainText],
        );

        await pool.query(
          `
          UPDATE classroom_sessions
          SET sections_completed = GREATEST(sections_completed, 1),
              awaiting_action = 'student_choice',
              learning_state = 'learning',
              last_section_title = $2,
              last_concept_name = $3,
              last_activity_at = CURRENT_TIMESTAMP
          WHERE id = $1
          `,
          [sessionId, payload.sectionTitle || topic.title, payload.conceptName || topic.title],
        );

        await upsertConceptMemory({
          studentKey,
          exam: session.exam,
          subjectSlug: session.subject_slug,
          topicId: topic.id,
          conceptName: payload.conceptName || topic.title,
          learningState: "learning",
        });

        return getSessionDetails(sessionId);
      }

      // 2. NEXT PART (only when student explicitly clicks Next Part)
      if (action === "next_part") {
        const nextIndex = Math.min(session.current_part_index + 1, Math.max(session.total_parts_estimated, session.current_part_index + 1));

        await pool.query(
          `
          INSERT INTO classroom_messages (session_id, role, message_type, part_index, plain_text)
          VALUES ($1, 'student', 'student_action', $2, $3)
          `,
          [sessionId, nextIndex, "Continue to the next part."],
        );

        const { payload, plainText } = await generateTeachingSection({
          exam: session.exam,
          subjectSlug: session.subject_slug,
          subjectName: session.subject_name,
          topic,
          subtopics,
          lessons,
          partIndex: nextIndex,
          totalParts: Math.max(session.total_parts_estimated, nextIndex),
          weakConcepts,
          recentMessages: messages,
        });

        await pool.query(
          `
          INSERT INTO classroom_messages (session_id, role, message_type, part_index, structured_payload, plain_text)
          VALUES ($1, 'teacher', 'teaching_section', $2, $3, $4)
          `,
          [sessionId, nextIndex, JSON.stringify(payload), plainText],
        );

        await pool.query(
          `
          UPDATE classroom_sessions
          SET current_part_index = $2,
              total_parts_estimated = GREATEST(total_parts_estimated, $2),
              sections_completed = sections_completed + 1,
              awaiting_action = 'student_choice',
              learning_state = 'learning',
              consecutive_misses = 0,
              last_section_title = $3,
              last_concept_name = $4,
              last_question = NULL,
              last_activity_at = CURRENT_TIMESTAMP
          WHERE id = $1
          `,
          [sessionId, nextIndex, payload.sectionTitle || topic.title, payload.conceptName || topic.title],
        );

        await upsertConceptMemory({
          studentKey,
          exam: session.exam,
          subjectSlug: session.subject_slug,
          topicId: topic.id,
          conceptName: payload.conceptName || topic.title,
          learningState: "learning",
        });

        return getSessionDetails(sessionId);
      }

      // 3. I UNDERSTAND, CHECK ME
      if (action === "check_understanding") {
        await pool.query(
          `
          INSERT INTO classroom_messages (session_id, role, message_type, part_index, plain_text)
          VALUES ($1, 'student', 'student_action', $2, $3)
          `,
          [sessionId, session.current_part_index, "I understand, check me."],
        );

        const { payload, plainText } = await generateUnderstandingCheck({
          exam: session.exam,
          subjectSlug: session.subject_slug,
          subjectName: session.subject_name,
          topic,
          currentSection,
          recentMessages: messages,
        });

        await pool.query(
          `
          INSERT INTO classroom_messages (session_id, role, message_type, part_index, structured_payload, plain_text)
          VALUES ($1, 'teacher', 'understanding_check', $2, $3, $4)
          `,
          [sessionId, session.current_part_index, JSON.stringify(payload), plainText],
        );

        await pool.query(
          `
          UPDATE classroom_sessions
          SET awaiting_action = 'understanding_answer',
              last_question = $2,
              last_concept_name = COALESCE($3, last_concept_name),
              last_activity_at = CURRENT_TIMESTAMP
          WHERE id = $1
          `,
          [sessionId, plainText, payload.conceptName || null],
        );

        return getSessionDetails(sessionId);
      }

      // 4. SUBMIT UNDERSTANDING ANSWER
      if (action === "submit_answer") {
        const trimmed = String(message || "").trim();
        if (!trimmed) {
          return { badRequest: "Please write your answer before submitting." };
        }

        const questionAsked =
          session.last_question ||
          `Explain ${currentSection?.conceptName || topic.title} in your own words.`;

        const { payload, plainText } = await evaluateStudentAnswer({
          exam: session.exam,
          subjectSlug: session.subject_slug,
          subjectName: session.subject_name,
          topic,
          currentSection,
          questionText: questionAsked,
          studentAnswer: trimmed,
          consecutiveMisses: session.consecutive_misses || 0,
          recentMessages: messages,
        });

        await pool.query(
          `
          INSERT INTO classroom_messages (session_id, role, message_type, part_index, plain_text)
          VALUES ($1, 'student', 'student_answer', $2, $3)
          `,
          [sessionId, session.current_part_index, trimmed],
        );

        await pool.query(
          `
          INSERT INTO classroom_messages (session_id, role, message_type, part_index, structured_payload, plain_text)
          VALUES ($1, 'teacher', 'evaluation', $2, $3, $4)
          `,
          [sessionId, session.current_part_index, JSON.stringify(payload), plainText],
        );

        const assessedConcept = payload.conceptName || session.last_concept_name || currentSection?.conceptName || topic.title;

        await pool.query(
          `
          INSERT INTO classroom_assessments (
            session_id, student_key, topic_id, concept_name, question_text,
            student_answer, verdict, understood_points, missing_points, misconceptions,
            feedback, adaptive_explanation
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          `,
          [
            sessionId,
            studentKey,
            topic.id,
            assessedConcept,
            questionAsked,
            trimmed,
            payload.verdict,
            JSON.stringify(payload.understoodPoints || []),
            JSON.stringify(payload.missingPoints || []),
            JSON.stringify(payload.misconceptions || []),
            payload.feedback || "",
            payload.adaptiveExplanation || "",
          ],
        );

        const nextMisses =
          payload.verdict === "correct"
            ? 0
            : payload.verdict === "incorrect"
              ? (session.consecutive_misses || 0) + 1
              : session.consecutive_misses || 0;

        const nextAwaiting = payload.canAdvance ? "next_part" : "understanding_answer";
        const nextQuestion = payload.canAdvance ? null : payload.followUpQuestion || questionAsked;
        const nextLearningState = payload.learningState || (payload.verdict === "correct" ? "demonstrated_understanding" : "needs_clarification");

        await pool.query(
          `
          UPDATE classroom_sessions
          SET awaiting_action = $2,
              learning_state = $3,
              consecutive_misses = $4,
              last_question = $5,
              last_concept_name = $6,
              last_activity_at = CURRENT_TIMESTAMP
          WHERE id = $1
          `,
          [sessionId, nextAwaiting, nextLearningState, nextMisses, nextQuestion, assessedConcept],
        );

        await upsertConceptMemory({
          studentKey,
          exam: session.exam,
          subjectSlug: session.subject_slug,
          topicId: topic.id,
          conceptName: assessedConcept,
          learningState: nextLearningState,
          verdict: payload.verdict,
          misconception:
            Array.isArray(payload.misconceptions) && payload.misconceptions.length > 0
              ? payload.misconceptions.join("; ")
              : null,
          feedback: payload.feedback || null,
        });

        return getSessionDetails(sessionId);
      }

      // 5. CLARIFICATION / EXAMPLES / CUSTOM QUESTION
      const allowedFollowUps = {
        explain_again: "Explain that again.",
        another_example: "Give me another example.",
        simpler: "Explain it more simply.",
        explore_further: "Explore this further.",
        ask_question: String(message || "").trim(),
      };

      if (!Object.prototype.hasOwnProperty.call(allowedFollowUps, action)) {
        return { badRequest: `Unsupported classroom action: ${action}` };
      }

      const studentPromptText = allowedFollowUps[action];
      if (!studentPromptText) {
        return { badRequest: "Please enter your question." };
      }

      const { payload, plainText } = await generateFollowUpResponse({
        action,
        studentMessage: studentPromptText,
        exam: session.exam,
        subjectSlug: session.subject_slug,
        subjectName: session.subject_name,
        topic,
        currentSection,
        recentMessages: messages,
        awaitingAction: session.awaiting_action,
        lastQuestion: session.last_question,
      });

      await pool.query(
        `
        INSERT INTO classroom_messages (session_id, role, message_type, part_index, plain_text)
        VALUES ($1, 'student', 'student_question', $2, $3)
        `,
        [sessionId, session.current_part_index, studentPromptText],
      );

      await pool.query(
        `
        INSERT INTO classroom_messages (session_id, role, message_type, part_index, structured_payload, plain_text)
        VALUES ($1, 'teacher', 'explanation', $2, $3, $4)
        `,
        [sessionId, session.current_part_index, JSON.stringify(payload), plainText],
      );

      if (action === "simpler" || action === "explain_again") {
        await upsertConceptMemory({
          studentKey,
          exam: session.exam,
          subjectSlug: session.subject_slug,
          topicId: topic.id,
          conceptName: session.last_concept_name || currentSection?.conceptName || topic.title,
          learningState: session.learning_state === "demonstrated_understanding" ? "demonstrated_understanding" : "needs_clarification",
        });
      }

      await pool.query(
        `UPDATE classroom_sessions SET last_activity_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [sessionId],
      );

      return getSessionDetails(sessionId);
    });

    if (result?.notFound) {
      return res.status(404).json({ success: false, message: "Classroom session not found." });
    }
    if (result?.forbidden) {
      return res.status(403).json({ success: false, message: "Session does not belong to this student." });
    }
    if (result?.badRequest) {
      return res.status(400).json({ success: false, message: result.badRequest });
    }

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Classroom interact error:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Teacher could not respond right now. Your input has been preserved—please retry.",
    });
  }
}

// =====================================================
// REPORT A MISTAKE
// =====================================================
async function reportMistake(req, res) {
  try {
    await ensureClassroomTables();
    const {
      studentKey,
      sessionId = null,
      messageId = null,
      exam = null,
      subject = null,
      topicId = null,
      sectionTitle = null,
      reason,
      contentSnapshot = null,
    } = req.body;

    if (!reason || !String(reason).trim()) {
      return res.status(400).json({
        success: false,
        message: "Please describe the issue or mistake you noticed.",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO classroom_mistake_reports (
        session_id, message_id, student_key, exam, subject_slug,
        topic_id, section_title, reason, content_snapshot
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
      `,
      [
        sessionId ? Number(sessionId) : null,
        messageId ? Number(messageId) : null,
        studentKey || null,
        exam,
        subject,
        topicId ? Number(topicId) : null,
        sectionTitle,
        String(reason).trim(),
        contentSnapshot ? String(contentSnapshot).slice(0, 2000) : null,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Thank you! Your accuracy report has been logged for review.",
      report: result.rows[0],
    });
  } catch (error) {
    console.error("Report mistake error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not submit your report right now.",
    });
  }
}

module.exports = {
  getDashboard,
  getTopics,
  getInsights,
  openSession,
  interactWithSession,
  reportMistake,
};
