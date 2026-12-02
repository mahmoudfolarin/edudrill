import { Link, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { getUserIdentifier } from "../../utils/userScope";
import { fetchLearnDashboard, getStudentKey } from "../../utils/classroomApi";
import MobileHeader from "../../components/mobile/MobileHeader";

function MobileDashboard() {
  const { exam = "waec" } = useParams();
  const activeExam = exam.toLowerCase();
  const examName = activeExam.toUpperCase();

  const [performances, setPerformances] = useState([]);
  const [bookmarksCount, setBookmarksCount] = useState(0);
  const [continueSession, setContinueSession] = useState(null);

  const studentName = (() => {
    try {
      const raw = localStorage.getItem("student_data");
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed?.name ? parsed.name.split(" ")[0] : "Student";
    } catch {
      return "Student";
    }
  })();

  useEffect(() => {
    try {
      localStorage.setItem("edudrill_last_exam", activeExam);
    } catch {
      // ignore storage errors
    }

    const userId = getUserIdentifier();
    fetch(`/api/user/performance?userId=${encodeURIComponent(userId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setPerformances(data.filter((p) => p.exam === activeExam));
        }
      })
      .catch((err) => console.error(err));

    fetch(`/api/user/bookmarks?userId=${encodeURIComponent(userId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setBookmarksCount(data.filter((b) => b.exam === activeExam).length);
        }
      })
      .catch((err) => console.error(err));

    fetchLearnDashboard({ studentKey: getStudentKey(), exam: activeExam })
      .then((res) => {
        if (res?.continueSession) {
          setContinueSession(res.continueSession);
        }
      })
      .catch(() => {});
  }, [activeExam]);

  const testsCompleted = performances.length;
  const questionsPracticed = performances.reduce((acc, p) => acc + (p.total || 0), 0);
  const overallPercentage =
    testsCompleted > 0
      ? Math.round(performances.reduce((acc, p) => acc + p.percentage, 0) / testsCompleted)
      : 0;

  return (
    <main className="m-shell m-shell-with-nav">
      <MobileHeader
        title={`Hello, ${studentName}`}
        subtitle={`Studying for ${examName}`}
        rightAction={
          <Link to="/exams" className="m-icon-btn" style={{ fontSize: "13px", padding: "0 12px" }}>
            Switch Exam
          </Link>
        }
      />

      <div className="m-container" style={{ display: "grid", gap: "18px" }}>
        {/* Continue Learning Hero Card */}
        <section
          aria-label="Continue learning"
          style={{
            background: "#0B2144",
            color: "#FFFFFF",
            borderRadius: "18px",
            padding: "18px",
            display: "grid",
            gap: "12px",
          }}
        >
          <span
            style={{
              display: "inline-block",
              width: "fit-content",
              background: "rgba(96, 165, 250, 0.22)",
              color: "#DBEAFE",
              padding: "4px 10px",
              borderRadius: "999px",
              fontSize: "11px",
              fontWeight: 800,
              letterSpacing: "0.06em",
            }}
          >
            {continueSession ? "CONTINUE LEARNING" : "START LEARNING"}
          </span>

          {continueSession ? (
            <>
              <div>
                <h2 style={{ margin: "0 0 4px 0", fontSize: "19px", fontWeight: 800, color: "#FFFFFF" }}>
                  {continueSession.topic_title}
                </h2>
                <p style={{ margin: 0, fontSize: "13.5px", color: "#CBD5E1" }}>
                  {continueSession.subject_name} &middot; Part {continueSession.current_part_index || 1}
                </p>
              </div>
              <Link
                to={`/dashboard/${activeExam}/subjects/${continueSession.subject_slug}/learn/${continueSession.topic_id}`}
                className="m-btn m-btn-primary m-btn-full"
              >
                Resume Lesson →
              </Link>
            </>
          ) : (
            <>
              <div>
                <h2 style={{ margin: "0 0 4px 0", fontSize: "19px", fontWeight: 800, color: "#FFFFFF" }}>
                  Learn any {examName} topic step by step
                </h2>
                <p style={{ margin: 0, fontSize: "13.5px", color: "#CBD5E1" }}>
                  Pick a subject and let your AI Teacher guide you clearly at your own pace.
                </p>
              </div>
              <Link
                to={`/dashboard/${activeExam}/learn`}
                className="m-btn m-btn-primary m-btn-full"
              >
                Choose a Topic to Learn →
              </Link>
            </>
          )}
        </section>

        {/* Clear Mode Selection: Learn vs Practice vs CBT */}
        <section aria-label="Main study modes" style={{ display: "grid", gap: "10px" }}>
          <h2 className="m-h2">What would you like to do?</h2>

          <Link
            to={`/dashboard/${activeExam}/subjects`}
            className="m-card m-card-interactive"
            style={{ display: "flex", alignItems: "center", gap: "14px", textDecoration: "none", padding: "14px" }}
          >
            <div style={{ width: "46px", height: "46px", borderRadius: "12px", background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <img src="/assets/icons/book.svg" alt="" style={{ width: "22px", height: "22px" }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3 className="m-h3" style={{ color: "#0B2144" }}>Subjects &amp; Classroom</h3>
              <p className="m-support">Pick a subject to read lessons or study topics</p>
            </div>
            <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800, fontSize: "18px" }}>→</span>
          </Link>

          <Link
            to={`/dashboard/${activeExam}/past-questions`}
            className="m-card m-card-interactive"
            style={{ display: "flex", alignItems: "center", gap: "14px", textDecoration: "none", padding: "14px" }}
          >
            <div style={{ width: "46px", height: "46px", borderRadius: "12px", background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <img src="/assets/icons/document.svg" alt="" style={{ width: "22px", height: "22px" }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3 className="m-h3" style={{ color: "#0B2144" }}>Past Questions</h3>
              <p className="m-support">Practice real {examName} questions with answers</p>
            </div>
            <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800, fontSize: "18px" }}>→</span>
          </Link>

          <Link
            to={`/dashboard/${activeExam}/cbt`}
            className="m-card m-card-interactive"
            style={{ display: "flex", alignItems: "center", gap: "14px", textDecoration: "none", padding: "14px", borderColor: "#FECACA" }}
          >
            <div style={{ width: "46px", height: "46px", borderRadius: "12px", background: "#FEF2F2", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <img src="/assets/icons/target.svg" alt="" style={{ width: "22px", height: "22px" }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3 className="m-h3" style={{ color: "#0B2144" }}>Timed Exam (CBT)</h3>
              <p className="m-support">Test yourself with real {examName} exam timer</p>
            </div>
            <span aria-hidden="true" style={{ color: "#DC2626", fontWeight: 800, fontSize: "18px" }}>→</span>
          </Link>

          <Link
            to={`/dashboard/${activeExam}/practice`}
            className="m-card m-card-interactive"
            style={{ display: "flex", alignItems: "center", gap: "14px", textDecoration: "none", padding: "14px" }}
          >
            <div style={{ width: "46px", height: "46px", borderRadius: "12px", background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <img src="/assets/icons/practice.svg" alt="" style={{ width: "22px", height: "22px" }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3 className="m-h3" style={{ color: "#0B2144" }}>Topic Practice</h3>
              <p className="m-support">Practice questions at your own pace with hints</p>
            </div>
            <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800, fontSize: "18px" }}>→</span>
          </Link>

          <Link
            to={`/dashboard/${activeExam}/ai-tutor`}
            className="m-card m-card-interactive"
            style={{ display: "flex", alignItems: "center", gap: "14px", textDecoration: "none", padding: "14px" }}
          >
            <div style={{ width: "46px", height: "46px", borderRadius: "12px", background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <img src="/assets/icons/robot.svg" alt="" style={{ width: "22px", height: "22px" }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3 className="m-h3" style={{ color: "#0B2144" }}>Ask AI Tutor</h3>
              <p className="m-support">Ask any question and get clear explanations</p>
            </div>
            <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800, fontSize: "18px" }}>→</span>
          </Link>
        </section>

        {/* Simple 2x2 Progress Summary */}
        <section aria-label="Your study progress" style={{ display: "grid", gap: "10px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 className="m-h2">Your {examName} Progress</h2>
            <Link to={`/dashboard/${activeExam}/performance`} style={{ fontSize: "14px", fontWeight: 700, color: "#2563EB", textDecoration: "none" }}>
              See Scores →
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px" }}>
            <div className="m-card" style={{ padding: "14px" }}>
              <strong style={{ display: "block", fontSize: "20px", color: "#0B2144" }}>{overallPercentage}%</strong>
              <span className="m-support">Average Score</span>
            </div>
            <div className="m-card" style={{ padding: "14px" }}>
              <strong style={{ display: "block", fontSize: "20px", color: "#0B2144" }}>{questionsPracticed}</strong>
              <span className="m-support">Questions Answered</span>
            </div>
            <div className="m-card" style={{ padding: "14px" }}>
              <strong style={{ display: "block", fontSize: "20px", color: "#0B2144" }}>{testsCompleted}</strong>
              <span className="m-support">Tests Finished</span>
            </div>
            <div className="m-card" style={{ padding: "14px" }}>
              <strong style={{ display: "block", fontSize: "20px", color: "#0B2144" }}>{bookmarksCount}</strong>
              <span className="m-support">Saved Lessons</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export default MobileDashboard;
