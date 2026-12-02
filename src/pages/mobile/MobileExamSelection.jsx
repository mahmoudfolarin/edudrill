import { Link } from "react-router-dom";
import MobileHeader from "../../components/mobile/MobileHeader";

const exams = [
  {
    name: "WAEC",
    title: "WAEC (SSCE)",
    shortTag: "Senior School Certificate",
    description: "Read lessons, practice past papers, and prepare for WAEC exams.",
    icon: "/assets/waec_logo.png",
  },
  {
    name: "JAMB",
    title: "JAMB (UTME)",
    shortTag: "University Entrance CBT",
    description: "Practice your 4-subject UTME combination with real CBT timing.",
    icon: "/assets/jamb_logo.png",
  },
  {
    name: "NECO",
    title: "NECO (SSCE)",
    shortTag: "National Examinations",
    description: "Build confidence with NECO past questions and topic lessons.",
    icon: "/assets/neco_logo.png",
  },
  {
    name: "GCE",
    title: "GCE",
    shortTag: "Private Candidates",
    description: "Structured revision and timed practice for GCE candidates.",
    icon: "/assets/gce_logo.png",
  },
];

function MobileExamSelection() {
  const selectExam = (examName) => {
    try {
      localStorage.setItem("edudrill_last_exam", examName.toLowerCase());
    } catch {
      // ignore storage failure
    }
  };

  return (
    <main className="m-shell">
      <MobileHeader
        title="Choose Your Exam"
        subtitle="Select the exam you are writing"
        backTo="/"
        backLabel="Back to Welcome"
      />

      <div className="m-container" style={{ display: "grid", gap: "18px" }}>
        <div>
          <span className="m-badge m-badge-blue" style={{ marginBottom: "8px" }}>
            Examination Selection
          </span>
          <h2 className="m-h1" style={{ marginBottom: "6px" }}>
            Which exam are you preparing for?
          </h2>
          <p className="m-body">
            Tap any exam below. You can switch to another exam anytime later.
          </p>
        </div>

        <div style={{ display: "grid", gap: "12px" }}>
          {exams.map((exam) => (
            <Link
              key={exam.name}
              to={`/dashboard/${exam.name.toLowerCase()}`}
              onClick={() => selectExam(exam.name)}
              className="m-card m-card-interactive"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                textDecoration: "none",
                minHeight: "84px",
              }}
            >
              <div
                style={{
                  width: "52px",
                  height: "52px",
                  background: "#F8FAFC",
                  borderRadius: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  border: "1px solid #E2E8F0",
                }}
              >
                <img
                  src={exam.icon}
                  alt={exam.title}
                  style={{ width: "36px", height: "36px", objectFit: "contain" }}
                />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "3px" }}>
                  <h3 className="m-h3" style={{ color: "#0B2144" }}>
                    {exam.title}
                  </h3>
                  <span className="m-badge m-badge-slate">{exam.shortTag}</span>
                </div>
                <p className="m-support">{exam.description}</p>
              </div>

              <span
                aria-hidden="true"
                style={{ color: "#2563EB", fontWeight: 800, fontSize: "18px", flexShrink: 0 }}
              >
                →
              </span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}

export default MobileExamSelection;
