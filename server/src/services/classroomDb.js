const pool = require("../config/database");

let tablesReadyPromise = null;

/**
 * Ensures all EduDrill AI Classroom tables and indexes exist in PostgreSQL.
 * Safe to call repeatedly across requests or server restarts.
 */
async function ensureClassroomTables() {
  if (tablesReadyPromise) {
    return tablesReadyPromise;
  }

  tablesReadyPromise = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS classroom_sessions (
        id SERIAL PRIMARY KEY,
        student_key VARCHAR(255) NOT NULL,
        exam VARCHAR(30) NOT NULL,
        subject_slug VARCHAR(150) NOT NULL,
        subject_name VARCHAR(255) NOT NULL,
        topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
        topic_title VARCHAR(255) NOT NULL,
        current_subtopic_id INTEGER NULL,
        current_part_index INTEGER NOT NULL DEFAULT 1,
        total_parts_estimated INTEGER NOT NULL DEFAULT 3,
        learning_state VARCHAR(40) NOT NULL DEFAULT 'learning',
        awaiting_action VARCHAR(40) NOT NULL DEFAULT 'student_choice',
        consecutive_misses INTEGER NOT NULL DEFAULT 0,
        sections_completed INTEGER NOT NULL DEFAULT 0,
        last_section_title VARCHAR(255),
        last_concept_name VARCHAR(255),
        last_question TEXT,
        last_activity_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (student_key, exam, topic_id)
      );

      CREATE INDEX IF NOT EXISTS idx_classroom_sessions_student
        ON classroom_sessions(student_key, last_activity_at DESC);

      CREATE INDEX IF NOT EXISTS idx_classroom_sessions_exam_sub
        ON classroom_sessions(student_key, exam, subject_slug);

      CREATE TABLE IF NOT EXISTS classroom_messages (
        id SERIAL PRIMARY KEY,
        session_id INTEGER NOT NULL REFERENCES classroom_sessions(id) ON DELETE CASCADE,
        role VARCHAR(20) NOT NULL,
        message_type VARCHAR(40) NOT NULL DEFAULT 'teaching_section',
        part_index INTEGER NOT NULL DEFAULT 1,
        structured_payload JSONB NULL,
        plain_text TEXT NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_classroom_messages_session
        ON classroom_messages(session_id, id ASC);

      CREATE TABLE IF NOT EXISTS classroom_concept_memory (
        id SERIAL PRIMARY KEY,
        student_key VARCHAR(255) NOT NULL,
        exam VARCHAR(30) NOT NULL,
        subject_slug VARCHAR(150) NOT NULL,
        topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
        concept_name VARCHAR(255) NOT NULL,
        learning_state VARCHAR(40) NOT NULL DEFAULT 'learning',
        correct_count INTEGER NOT NULL DEFAULT 0,
        partial_count INTEGER NOT NULL DEFAULT 0,
        incorrect_count INTEGER NOT NULL DEFAULT 0,
        last_misconception TEXT,
        last_assessment_feedback TEXT,
        needs_revision BOOLEAN NOT NULL DEFAULT FALSE,
        last_studied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (student_key, exam, topic_id, concept_name)
      );

      CREATE INDEX IF NOT EXISTS idx_classroom_concept_student
        ON classroom_concept_memory(student_key, exam, subject_slug);

      CREATE TABLE IF NOT EXISTS classroom_assessments (
        id SERIAL PRIMARY KEY,
        session_id INTEGER NOT NULL REFERENCES classroom_sessions(id) ON DELETE CASCADE,
        student_key VARCHAR(255) NOT NULL,
        topic_id INTEGER NOT NULL,
        concept_name VARCHAR(255),
        question_text TEXT NOT NULL,
        student_answer TEXT NOT NULL,
        verdict VARCHAR(30) NOT NULL,
        understood_points JSONB NOT NULL DEFAULT '[]'::jsonb,
        missing_points JSONB NOT NULL DEFAULT '[]'::jsonb,
        misconceptions JSONB NOT NULL DEFAULT '[]'::jsonb,
        feedback TEXT NOT NULL,
        adaptive_explanation TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_classroom_assessments_session
        ON classroom_assessments(session_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS classroom_mistake_reports (
        id SERIAL PRIMARY KEY,
        session_id INTEGER NULL,
        message_id INTEGER NULL,
        student_key VARCHAR(255),
        exam VARCHAR(30),
        subject_slug VARCHAR(150),
        topic_id INTEGER NULL,
        section_title VARCHAR(255),
        reason TEXT NOT NULL,
        content_snapshot TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
  })().catch((err) => {
    tablesReadyPromise = null;
    throw err;
  });

  return tablesReadyPromise;
}

module.exports = {
  ensureClassroomTables,
};
