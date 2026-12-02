import { Link } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobileExamSelection from "./mobile/MobileExamSelection";
import edudrillLogo from "../assets/edudrill_logo.jpg";
import waecLogo from "../assets/waec_logo.png";
import necoLogo from "../assets/neco_logo.png";
import gceLogo from "../assets/gce_logo.png";
import jambLogo from "../assets/jamb_logo.png";

const exams = [
  {
    name: "WAEC",
    title: "WAEC (SSCE)",
    fullName: "West African Senior School Certificate Examination",
    description:
      "Study topics, read past papers, and practise for school certificate examinations.",
    cta: "Choose WAEC",
    icon: waecLogo,
  },
  {
    name: "JAMB",
    title: "JAMB (UTME)",
    fullName: "Unified Tertiary Matriculation Examination",
    description:
      "Prepare for UTME with relevant subjects, past questions, and timed 4-subject CBT practice.",
    cta: "Choose JAMB",
    icon: jambLogo,
  },
  {
    name: "NECO",
    title: "NECO (SSCE)",
    fullName: "National Examinations Council",
    description:
      "Build your confidence with structured lessons and NECO past examination papers.",
    cta: "Choose NECO",
    icon: necoLogo,
  },
  {
    name: "GCE",
    title: "GCE",
    fullName: "General Certificate of Education",
    description:
      "Strengthen your knowledge with focused topic revision, practice questions, and CBT drills.",
    cta: "Choose GCE",
    icon: gceLogo,
  },
];

function ExamSelection() {
  const { isMobile } = useMobile();

  if (isMobile) {
    return <MobileExamSelection />;
  }

  const handleSelectExam = (examName) => {
    try {
      localStorage.setItem("edudrill_last_exam", examName.toLowerCase());
    } catch {
      // ignore storage errors
    }
  };

  return (
    <main style={{ minHeight: "100vh", background: "#F8FAFC", display: "flex", flexDirection: "column" }}>
      {/* Clean Top Bar */}
      <header
        style={{
          height: "64px",
          background: "#FFFFFF",
          borderBottom: "1px solid #E2E8F0",
          padding: "0 32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Link to="/" style={{ display: "flex", alignItems: "center", gap: "12px", textDecoration: "none" }}>
          <img
            src={edudrillLogo}
            alt="EduDrill"
            style={{ width: "38px", height: "38px", borderRadius: "10px", objectFit: "cover", border: "1px solid #E2E8F0" }}
          />
          <div>
            <strong style={{ display: "block", fontSize: "17px", color: "#0B2144", lineHeight: 1.1 }}>
              EduDrill
            </strong>
            <span style={{ fontSize: "12px", color: "#2563EB", fontWeight: 700 }}>
              Exam Preparation
            </span>
          </div>
        </Link>

        <Link to="/" className="d-btn d-btn-secondary d-btn-sm">
          ← Back to Welcome Page
        </Link>
      </header>

      {/* Main Centered Selection Workspace */}
      <section
        style={{
          flex: 1,
          width: "100%",
          maxWidth: "1060px",
          margin: "0 auto",
          padding: "36px 28px 48px 28px",
          display: "grid",
          gap: "24px",
          alignContent: "start",
        }}
      >
        <div>
          <span className="d-badge d-badge-blue" style={{ marginBottom: "10px" }}>
            Step 1 &middot; Choose Examination
          </span>
          <h1 className="d-h1" style={{ marginBottom: "8px" }}>
            Which examination are you preparing for?
          </h1>
          <p className="d-body" style={{ maxWidth: "660px" }}>
            Select one examination below to open your dashboard with subjects, past questions, AI lessons, and CBT practice. You can switch exams anytime.
          </p>
        </div>

        <div className="d-grid-2">
          {exams.map((exam) => (
            <Link
              key={exam.name}
              to={`/dashboard/${exam.name.toLowerCase()}`}
              onClick={() => handleSelectExam(exam.name)}
              className="d-card d-card-link"
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "16px",
                minHeight: "200px",
                padding: "22px",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: "16px" }}>
                <div
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "12px",
                    background: "#F8FAFC",
                    border: "1px solid #E2E8F0",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={exam.icon}
                    alt={`${exam.name} Logo`}
                    style={{ width: "38px", height: "38px", objectFit: "contain" }}
                  />
                </div>
                <div>
                  <span className="d-badge d-badge-slate" style={{ marginBottom: "6px" }}>
                    {exam.title}
                  </span>
                  <h2 className="d-h3" style={{ marginBottom: "6px" }}>
                    {exam.fullName}
                  </h2>
                  <p className="d-body" style={{ fontSize: "14px" }}>
                    {exam.description}
                  </p>
                </div>
              </div>

              <div
                style={{
                  borderTop: "1px solid #E2E8F0",
                  paddingTop: "12px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span className="d-support">Opens {exam.name} workspace</span>
                <span style={{ color: "#2563EB", fontWeight: 800, fontSize: "14.5px" }}>
                  {exam.cta} →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}

export default ExamSelection;
