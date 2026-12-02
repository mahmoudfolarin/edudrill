import { Link, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobileSubjectDashboard from "./mobile/MobileSubjectDashboard";
import DesktopShell from "../components/desktop/DesktopShell";

const subjectNames = {
  "english-language": "English Language",
  "general-mathematics": "General Mathematics",
  biology: "Biology",
  chemistry: "Chemistry",
  physics: "Physics",
  government: "Government",
  "literature-in-english": "Literature-in-English",
  "civic-education": "Civic Education",
  economics: "Economics",
  "financial-accounting": "Financial Accounting",
  commerce: "Commerce",
  "islamic-studies": "Islamic Studies",
  "christian-religious-studies": "Christian Religious Studies",
  yoruba: "Yoruba",
  igbo: "Igbo",
  hausa: "Hausa",
};

function SubjectDashboard() {
  const { isMobile } = useMobile();
  const { exam = "waec", subject = "" } = useParams();
  const activeExam = exam.toLowerCase();
  const examName = activeExam.toUpperCase();

  if (isMobile) {
    return <MobileSubjectDashboard />;
  }

  const subjectName =
    subjectNames[subject] ||
    subject
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  return (
    <DesktopShell
      exam={activeExam}
      title={subjectName}
      activeSection="subjects"
      breadcrumbs={[
        { label: "Dashboard", to: `/dashboard/${activeExam}` },
        { label: "Subjects", to: `/dashboard/${activeExam}/subjects` },
        { label: subjectName },
      ]}
      headerActions={
        <Link
          to={`/dashboard/${activeExam}/subjects/${subject}/learn`}
          className="d-btn d-btn-primary d-btn-sm"
        >
          Open AI Classroom →
        </Link>
      }
    >
      <div style={{ display: "grid", gap: "24px" }}>
        {/* Compact Subject Overview Banner */}
        <section
          className="d-card"
          style={{
            background: "#0B2144",
            color: "#FFFFFF",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "20px",
            flexWrap: "wrap",
            padding: "24px 28px",
          }}
        >
          <div style={{ maxWidth: "660px" }}>
            <span
              style={{
                display: "inline-block",
                background: "rgba(96, 165, 250, 0.22)",
                color: "#DBEAFE",
                padding: "4px 10px",
                borderRadius: "999px",
                fontSize: "11.5px",
                fontWeight: 800,
                letterSpacing: "0.5px",
                marginBottom: "8px",
              }}
            >
              {examName} &middot; {subjectName.toUpperCase()}
            </span>
            <h2 style={{ margin: "0 0 6px 0", fontSize: "26px", fontWeight: 800, color: "#FFFFFF" }}>
              {subjectName}
            </h2>
            <p style={{ margin: 0, fontSize: "15px", color: "#CBD5E1" }}>
              Choose how you would like to study {subjectName} today. Start by learning a topic, or jump straight to practice questions.
            </p>
          </div>

          <Link
            to={`/dashboard/${activeExam}/subjects/${subject}/learn`}
            className="d-btn d-btn-primary"
            style={{ minHeight: "46px", padding: "10px 22px" }}
          >
            Choose a Topic &amp; Learn →
          </Link>
        </section>

        {/* Grouped Study Modes (Learn -> Practise -> Track Progress -> Get Help) */}
        <div className="d-grid-2">
          {/* LEARN */}
          <section className="d-card" style={{ display: "grid", gap: "12px", alignContent: "start" }}>
            <div>
              <span className="d-badge d-badge-blue" style={{ marginBottom: "6px" }}>LEARN</span>
              <h3 className="d-h2">Lessons &amp; Topics</h3>
              <p className="d-support">Understand concepts step by step before testing yourself.</p>
            </div>

            <Link
              to={`/dashboard/${activeExam}/subjects/${subject}/learn`}
              className="d-card d-card-link"
              style={{ background: "#EFF6FF", borderColor: "#BFDBFE", padding: "16px", display: "grid", gap: "4px" }}
            >
              <strong style={{ color: "#0B2144", fontSize: "15.5px" }}>
                Open AI Classroom &amp; Topic List →
              </strong>
              <span className="d-support">
                Pick any {subjectName} topic and learn one section at a time with examples and understanding checks.
              </span>
            </Link>

            <Link
              to={`/dashboard/${activeExam}/subjects/${subject}/learn/insights`}
              className="d-card d-card-link"
              style={{ padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}
            >
              <div>
                <strong style={{ color: "#0B2144", fontSize: "14.5px", display: "block" }}>
                  Learning Progress &amp; Revision Areas
                </strong>
                <span className="d-support">See which {subjectName} concepts need revision.</span>
              </div>
              <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800 }}>→</span>
            </Link>
          </section>

          {/* PRACTISE */}
          <section className="d-card" style={{ display: "grid", gap: "12px", alignContent: "start" }}>
            <div>
              <span className="d-badge d-badge-green" style={{ marginBottom: "6px" }}>PRACTISE</span>
              <h3 className="d-h2">Questions &amp; Exam Practice</h3>
              <p className="d-support">Apply what you learned with real exam questions.</p>
            </div>

            <Link
              to={`/dashboard/${activeExam}/practice?subject=${subject}`}
              className="d-card d-card-link"
              style={{ padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}
            >
              <div>
                <strong style={{ color: "#0B2144", fontSize: "15px", display: "block" }}>
                  Quick Subject Practice →
                </strong>
                <span className="d-support">Answer questions with answer hints whenever you want.</span>
              </div>
              <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800 }}>→</span>
            </Link>

            <Link
              to={`/dashboard/${activeExam}/past-questions/${subject}`}
              className="d-card d-card-link"
              style={{ padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}
            >
              <div>
                <strong style={{ color: "#0B2144", fontSize: "15px", display: "block" }}>
                  {examName} Past Questions ({subjectName}) →
                </strong>
                <span className="d-support">Work through past examination papers by year.</span>
              </div>
              <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800 }}>→</span>
            </Link>

            <Link
              to={`/dashboard/${activeExam}/cbt?subject=${subject}`}
              className="d-card d-card-link"
              style={{ padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}
            >
              <div>
                <strong style={{ color: "#0B2144", fontSize: "15px", display: "block" }}>
                  Timed CBT Test →
                </strong>
                <span className="d-support">Write a timed computer test to simulate exam conditions.</span>
              </div>
              <span aria-hidden="true" style={{ color: "#DC2626", fontWeight: 800 }}>→</span>
            </Link>
          </section>

          {/* TRACK YOUR PROGRESS */}
          <section className="d-card" style={{ display: "grid", gap: "12px", alignContent: "start" }}>
            <div>
              <span className="d-badge d-badge-slate" style={{ marginBottom: "6px" }}>TRACK YOUR PROGRESS</span>
              <h3 className="d-h2">Scores &amp; Saved Items</h3>
              <p className="d-support">Review your test history and saved lessons.</p>
            </div>

            <Link
              to={`/dashboard/${activeExam}/subjects/${subject}/performance`}
              className="d-card d-card-link"
              style={{ padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}
            >
              <div>
                <strong style={{ color: "#0B2144", fontSize: "15px", display: "block" }}>
                  {subjectName} Performance History
                </strong>
                <span className="d-support">See your past test scores and review missed questions.</span>
              </div>
              <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800 }}>→</span>
            </Link>

            <Link
              to={`/dashboard/${activeExam}/subjects/${subject}/bookmarks`}
              className="d-card d-card-link"
              style={{ padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}
            >
              <div>
                <strong style={{ color: "#0B2144", fontSize: "15px", display: "block" }}>
                  Saved Bookmarks
                </strong>
                <span className="d-support">Open lessons you saved earlier for revision.</span>
              </div>
              <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800 }}>→</span>
            </Link>
          </section>

          {/* GET HELP */}
          <section className="d-card" style={{ display: "grid", gap: "12px", alignContent: "start" }}>
            <div>
              <span className="d-badge d-badge-blue" style={{ marginBottom: "6px" }}>GET HELP</span>
              <h3 className="d-h2">Ask AI Tutor</h3>
              <p className="d-support">Confused by a concept or assignment question? Ask anytime.</p>
            </div>

            <Link
              to={`/dashboard/${activeExam}/subjects/${subject}/ai-tutor`}
              className="d-card d-card-link"
              style={{ background: "#F8FAFC", padding: "16px", display: "grid", gap: "6px" }}
            >
              <strong style={{ color: "#0B2144", fontSize: "15.5px" }}>
                Chat with {subjectName} AI Tutor →
              </strong>
              <span className="d-support">
                Ask any {subjectName} question in plain English and get a clear explanation.
              </span>
            </Link>
          </section>
        </div>
      </div>
    </DesktopShell>
  );
}

export default SubjectDashboard;
