import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import useMobile from "../hooks/useMobile"
import MobileLesson from "./mobile/MobileLesson"
import DesktopShell from "../components/desktop/DesktopShell"
import { getUserIdentifier } from "../utils/userScope"

function Lesson() {
  const { isMobile } = useMobile()
  const { exam, subject, topicId, lessonId } = useParams()

  const [lesson, setLesson] = useState(null)
  const [topicLessons, setTopicLessons] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [completed, setCompleted] = useState(false)
  const [checkingProgress, setCheckingProgress] = useState(true)
  const [completing, setCompleting] = useState(false)
  const [progressError, setProgressError] = useState("")
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const [noteDraft, setNoteDraft] = useState(() => {
    try {
      return localStorage.getItem(`edudrill_lesson_note_${lessonId}`) || "";
    } catch {
      return "";
    }
  })

  // Load bookmark state on mount
  useEffect(() => {
    if (lessonId) {
      const userId = getUserIdentifier();
      if (window.desktopApi) {
        window.desktopApi.getBookmarks(userId)
          .then(data => setIsBookmarked(data.some(b => String(b.lesson_id) === String(lessonId))))
          .catch(err => console.error("Error fetching desktop bookmarks:", err));
        return;
      }
      fetch(`/api/user/bookmarks?userId=${encodeURIComponent(userId)}`)
        .then(res => res.json())
        .then(data => {
          setIsBookmarked(data.some(b => b.lesson_id === lessonId));
        })
        .catch(err => console.error("Error fetching bookmarks:", err));
    }
  }, [lessonId]);

  const toggleBookmark = async () => {
    try {
      const userId = getUserIdentifier();
      if (window.desktopApi) {
        if (isBookmarked) {
          await window.desktopApi.deleteBookmark(lessonId, userId);
          setIsBookmarked(false);
        } else {
          await window.desktopApi.saveBookmark({
            lesson_id: lessonId,
            topic_id: topicId,
            subject,
            exam,
            title: lesson?.title,
            topic_title: lesson?.topic_title,
            subject_name: lesson?.subject_name,
            user_id: userId
          });
          setIsBookmarked(true);
        }
        return;
      }
      if (isBookmarked) {
        await fetch(`/api/user/bookmarks/${lessonId}?userId=${encodeURIComponent(userId)}`, {
          method: 'DELETE'
        });
        setIsBookmarked(false);
      } else {
        await fetch('/api/user/bookmarks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lesson_id: lessonId,
            topic_id: topicId,
            subject,
            exam,
            title: lesson?.title,
            topic_title: lesson?.topic_title,
            subject_name: lesson?.subject_name,
            user_id: getUserIdentifier()
          })
        });
        setIsBookmarked(true);
      }
    } catch (err) {
      console.error("Error toggling bookmark:", err);
    }
  };

  useEffect(() => {
    async function fetchLesson() {
      try {
        setLoading(true)
        setError("")

        if (window.desktopApi) {
          try {
            const deskSyl = await window.desktopApi.getSyllabus(exam, subject);
            const foundTopic = deskSyl?.topics?.find(t => String(t.id) === String(topicId));
            const foundLesson = foundTopic?.lessons?.find(l => String(l.id) === String(lessonId));
            if (foundLesson) {
              setLesson(foundLesson);
              setTopicLessons(foundTopic.lessons || []);
              setLoading(false);
              return;
            }
          } catch (e) {
            console.error("Desktop lesson error:", e);
          }
        }

        const lessonResponse = await fetch(
          `/api/topics/lessons/${lessonId}`,
        )

        const lessonData = await lessonResponse.json()

        if (!lessonResponse.ok || !lessonData.success) {
          throw new Error(
            lessonData.message || "Failed to load lesson",
          )
        }

        setLesson(lessonData.lesson)

        const topicResponse = await fetch(
          `/api/topics/${topicId}`,
        )

        const topicData = await topicResponse.json()

        if (topicResponse.ok && topicData.success) {
          setTopicLessons(topicData.topic.lessons || [])
        }

      } catch (error) {
        console.error("Lesson loading error:", error)

        setError(
          "Unable to load this lesson. Please make sure the EduDrill server is running.",
        )
      } finally {
        setLoading(false)
      }
    }

    fetchLesson()
  }, [exam, subject, lessonId, topicId])

  // =====================================================
  // CHECK SAVED LESSON PROGRESS
  // =====================================================

  useEffect(() => {
    async function fetchProgress() {
      try {
        setCheckingProgress(true)
        setProgressError("")

        const deviceIdentifier = localStorage.getItem(
          "edudrill_device_id",
        )

        if (!deviceIdentifier) {
          setCheckingProgress(false)
          return
        }

        const response = await fetch(
          `/api/progress/lesson?deviceIdentifier=${encodeURIComponent(
            deviceIdentifier,
          )}&lessonId=${lessonId}`,
        )

        const data = await response.json()

        if (!response.ok || !data.success) {
          throw new Error(
            data.message ||
              "Failed to retrieve lesson progress",
          )
        }

        setCompleted(data.completed === true)

      } catch (error) {
        console.error(
          "Lesson progress loading error:",
          error,
        )

        setProgressError(
          "Unable to retrieve saved progress.",
        )
      } finally {
        setCheckingProgress(false)
      }
    }

    fetchProgress()
  }, [lessonId])

  // =====================================================
  // MARK LESSON AS COMPLETE
  // =====================================================

  async function handleComplete() {
    try {
      setCompleting(true)
      setProgressError("")

      const deviceIdentifier = localStorage.getItem(
        "edudrill_device_id",
      )

      if (!deviceIdentifier) {
        setProgressError(
          "EduDrill could not identify this device. Please activate or restart the app.",
        )

        return
      }

      const response = await fetch(
        "/api/progress/lesson/complete",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            deviceIdentifier,
            lessonId: Number(lessonId),
          }),
        },
      )

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Failed to save lesson progress",
        )
      }

      // Only mark it complete after the database confirms it.
      setCompleted(true)

    } catch (error) {
      console.error(
        "Lesson completion error:",
        error,
      )

      setProgressError(
        error.message ||
          "Unable to save your lesson progress.",
      )
    } finally {
      setCompleting(false)
    }
  }

  if (loading) {
    return (
      <main className="study-lesson-page">
        <div className="study-lesson-loading">
          <div className="study-loading-book">📖</div>

          <h2>Preparing your lesson...</h2>

          <p>
            EduDrill is getting your study material ready.
          </p>
        </div>
      </main>
    )
  }

  if (error || !lesson) {
    return (
      <main className="study-lesson-page">
        <div className="study-lesson-error">
          <div>!</div>

          <h2>
            {error
              ? "Unable to load lesson"
              : "Lesson not found"}
          </h2>

          <p>
            {error ||
              "This lesson could not be found."}
          </p>

          <Link
            to={`/dashboard/${exam}/subjects/${subject}/learn/${topicId}`}
            className="study-error-button"
          >
            ← Back to Topic
          </Link>
        </div>
      </main>
    )
  }

  const currentIndex = topicLessons.findIndex(
    (item) => item.id === lesson.id,
  )

  const previousLesson =
    currentIndex > 0
      ? topicLessons[currentIndex - 1]
      : null

  const nextLesson =
    currentIndex >= 0 &&
    currentIndex < topicLessons.length - 1
      ? topicLessons[currentIndex + 1]
      : null

  if (isMobile) {
    return <MobileLesson />
  }

  return (
    <DesktopShell
      exam={exam}
      title={lesson.title}
      activeSection="classroom"
      breadcrumbs={[
        { label: "Dashboard", to: `/dashboard/${exam}` },
        { label: "Subjects", to: `/dashboard/${exam}/subjects` },
        { label: lesson.subject_name || subject, to: `/dashboard/${exam}/subjects/${subject}/learn` },
        { label: lesson.topic_title || "Topic", to: `/dashboard/${exam}/subjects/${subject}/learn/${topicId}` },
        { label: lesson.title },
      ]}
      headerActions={
        <Link
          to={`/dashboard/${exam}/subjects/${subject}/learn/${topicId}`}
          className="d-btn d-btn-secondary d-btn-sm"
        >
          ← Back to Topic
        </Link>
      }
    >
      <div className="reading-progress" style={{ borderRadius: "999px", overflow: "hidden", marginBottom: "18px" }}>
        <div
          className="reading-progress-bar"
          style={{
            width: completed ? "100%" : "35%",
          }}
        />
      </div>

      <section className="study-lesson-container" style={{ padding: 0, maxWidth: "none" }}>
        <div className="study-lesson-layout">

          {/* =====================================================
              MAIN ARTICLE
          ===================================================== */}

          <article className="study-article">

            <div className="study-article-top">

              <div className="study-lesson-label">
                <span>📖</span>
                LESSON {lesson.lesson_order}
              </div>

              <div className="study-lesson-actions">

                <button 
                  type="button"
                  title={isBookmarked ? "Remove Bookmark" : "Bookmark this lesson"}
                  onClick={toggleBookmark}
                  className={`d-btn d-btn-sm ${isBookmarked ? "d-btn-primary" : "d-btn-secondary"}`}
                >
                  <span aria-hidden="true">🔖</span>
                  <span>{isBookmarked ? "Saved to Bookmarks" : "Bookmark Lesson"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setNotesOpen((prev) => !prev)}
                  className="d-btn d-btn-secondary d-btn-sm"
                >
                  📝 <span>{notesOpen ? "Hide Notes" : "Take Notes"}</span>
                </button>

              </div>

            </div>

            {notesOpen && (
              <div className="d-card" style={{ marginBottom: "20px", background: "#F8FAFC" }}>
                <label htmlFor="lesson-scratch-notes" className="d-label">
                  Your Study Notes (saved automatically on this computer)
                </label>
                <textarea
                  id="lesson-scratch-notes"
                  value={noteDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNoteDraft(val);
                    try {
                      localStorage.setItem(`edudrill_lesson_note_${lessonId}`, val);
                    } catch {
                      // ignore storage error
                    }
                  }}
                  rows={4}
                  className="d-input"
                  placeholder="Write down key formulas, definitions, or points to remember..."
                  style={{ resize: "vertical" }}
                />
              </div>
            )}


            <h1>{lesson.title}</h1>


            <div className="study-lesson-meta">

              <span>
                📚 {lesson.topic_title}
              </span>

              <span>
                •
              </span>

              <span>
                {lesson.subject_name}
              </span>

            </div>


            <div className="study-divider" />


            {/* =====================================================
                INTRODUCTION
            ===================================================== */}

            <div className="study-introduction">

              <div className="intro-icon">
                💡
              </div>

              <div>

                <strong>
                  What you'll learn
                </strong>

                <p>
                  Work through this lesson carefully.
                  Pay attention to the examples and
                  key ideas before moving on to practice.
                </p>

              </div>

            </div>


            {/* =====================================================
                LESSON CONTENT
            ===================================================== */}

            <div
              className="study-article-content d-prose"
              dangerouslySetInnerHTML={{
                __html:
                  lesson.content ||
                  "<p>Lesson content is not available yet.</p>",
              }}
            />


            {/* =====================================================
                KEY TAKEAWAY
            ===================================================== */}

            <div className="study-takeaway">

              <div className="takeaway-icon">
                ✓
              </div>

              <div>

                <span>KEY TAKEAWAY</span>

                <h3>
                  Understanding the method is more
                  important than memorising the answer.
                </h3>

                <p>
                  Make sure you can explain the steps
                  yourself before moving to practice.
                </p>

              </div>

            </div>


            {/* =====================================================
                COMPLETION
            ===================================================== */}

            <div
              className={`study-completion ${
                completed
                  ? "study-completed"
                  : ""
              }`}
            >

              <div className="completion-icon">
                {completed ? "✓" : "🎯"}
              </div>


              <div className="completion-text">

                <span>
                  {completed
                    ? "LESSON COMPLETED"
                    : "FINISHED READING?"}
                </span>

                <h3>
                  {completed
                    ? "Great work. Keep going!"
                    : "Mark this lesson as complete."}
                </h3>

                <p>
                  {completed
                    ? "You can now move on to the next lesson or test your knowledge."
                    : "Your progress will help you keep track of what you've studied."}
                </p>

              </div>


              {!completed && (
                <button
                  onClick={handleComplete}
                  className="complete-lesson-button"
                  disabled={
                    completing ||
                    checkingProgress
                  }
                >
                  {completing
                    ? "Saving..."
                    : checkingProgress
                      ? "Checking..."
                      : "Mark as Complete"}
                </button>
              )}

            </div>


            {/* =====================================================
                PROGRESS ERROR
            ===================================================== */}

            {progressError && (
              <p
                style={{
                  marginTop: "12px",
                  color: "#93c5fd",
                }}
              >
                {progressError}
              </p>
            )}


            {/* =====================================================
                LESSON NAVIGATION
            ===================================================== */}

            <div className="lesson-navigation">

              {previousLesson ? (
                <Link
                  to={`/dashboard/${exam}/subjects/${subject}/learn/${topicId}/lesson/${previousLesson.id}`}
                  className="lesson-nav-card"
                >
                  <span>← Previous</span>

                  <strong>
                    {previousLesson.title}
                  </strong>
                </Link>
              ) : (
                <div />
              )}


              {nextLesson ? (
                <Link
                  to={`/dashboard/${exam}/subjects/${subject}/learn/${topicId}/lesson/${nextLesson.id}`}
                  className="lesson-nav-card lesson-next"
                >
                  <span>Next Lesson →</span>

                  <strong>
                    {nextLesson.title}
                  </strong>
                </Link>
              ) : (
                <Link
                  to={`/dashboard/${exam}/subjects/${subject}/learn/${topicId}`}
                  className="lesson-nav-card lesson-next"
                >
                  <span>Topic Complete →</span>

                  <strong>
                    Back to Topic
                  </strong>
                </Link>
              )}

            </div>

          </article>


          {/* =====================================================
              SIDEBAR
          ===================================================== */}

          <aside className="study-sidebar">

            <div className="study-sidebar-card">

              <div className="sidebar-card-heading">
                <span>🎯</span>
                <h3>Study Tools</h3>
              </div>

              <button
                type="button"
                onClick={() => setNotesOpen((prev) => !prev)}
                className="study-tool-button"
              >
                📝 <span>{notesOpen ? "Hide Notes" : "Take Notes"}</span>
              </button>

              <button
                type="button"
                onClick={toggleBookmark}
                className="study-tool-button"
              >
                🔖 <span>{isBookmarked ? "Saved to Bookmarks" : "Bookmark Lesson"}</span>
              </button>

              <Link
                to={`/dashboard/${exam}/subjects/${subject}/ai-tutor`}
                className="study-tool-button"
                style={{ textDecoration: "none" }}
              >
                🤖 <span>Ask AI Tutor</span>
              </Link>

            </div>


            {/* =====================================================
                YOUR PROGRESS
            ===================================================== */}

            <div className="study-sidebar-card">

              <div className="sidebar-card-heading">
                <span>📊</span>
                <h3>Your Progress</h3>
              </div>

              <div className="study-progress-ring">

                <strong>
                  {completed ? "100%" : "35%"}
                </strong>

              </div>

              <p className="sidebar-progress-text">
                {completed
                  ? "Lesson completed"
                  : "Lesson in progress"}
              </p>

            </div>


          </aside>

        </div>

      </section>
    </DesktopShell>
  )
}

export default Lesson