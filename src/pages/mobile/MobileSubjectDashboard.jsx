import { Link, useParams } from "react-router-dom";
import MobileHeader from "../../components/mobile/MobileHeader";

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

function MobileSubjectDashboard() {
  const { exam = "waec", subject = "" } = useParams();

  const subjectName =
    subjectNames[subject] ||
    subject
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  const features = [
    {
      badge: "Recommended",
      title: "Learn Topics (AI Classroom)",
      description: "Your AI teacher explains each topic bit by bit and checks if you understand.",
      path: `/dashboard/${exam}/subjects/${subject}/learn`,
      accent: "#2563EB",
      bg: "#EFF6FF",
    },
    {
      badge: "Questions",
      title: "Practice This Subject",
      description: "Answer practice questions at your own pace with helpful answers.",
      path: `/dashboard/${exam}/practice?subject=${subject}`,
      accent: "#0B2144",
      bg: "#EFF6FF",
    },
    {
      badge: "Tutor",
      title: "Ask AI Tutor",
      description: "Ask any question about this subject and get simple explanations.",
      path: `/dashboard/${exam}/subjects/${subject}/ai-tutor`,
      accent: "#2563EB",
      bg: "#EFF6FF",
    },
    {
      badge: "Saved",
      title: "Saved Bookmarks",
      description: "Open lessons you saved earlier for quick revision.",
      path: `/dashboard/${exam}/subjects/${subject}/bookmarks`,
      accent: "#0B2144",
      bg: "#F8FAFC",
    },
    {
      badge: "Scores",
      title: "My Subject Scores",
      description: "Check your past practice results and progress.",
      path: `/dashboard/${exam}/subjects/${subject}/performance`,
      accent: "#15803D",
      bg: "#F0FDF4",
    },
  ];

  return (
    <main className="m-shell m-shell-with-nav">
      <MobileHeader
        title={subjectName}
        subtitle={`${exam.toUpperCase()} Subject`}
        backTo={`/dashboard/${exam}/subjects`}
        backLabel="Back to Subjects"
      />

      <div className="m-container" style={{ display: "grid", gap: "16px" }}>
        {/* Clean Subject Banner */}
        <section
          style={{
            background: "#0B2144",
            color: "#FFFFFF",
            borderRadius: "18px",
            padding: "18px",
            display: "grid",
            gap: "12px",
          }}
        >
          <div>
            <span
              style={{
                display: "inline-block",
                background: "rgba(96, 165, 250, 0.2)",
                color: "#DBEAFE",
                padding: "4px 10px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 800,
                marginBottom: "8px",
              }}
            >
              {exam.toUpperCase()} PREPARATION
            </span>
            <h2 style={{ margin: "0 0 4px 0", fontSize: "22px", fontWeight: 800, color: "#FFFFFF" }}>
              {subjectName}
            </h2>
            <p style={{ margin: 0, fontSize: "14px", color: "#CBD5E1" }}>
              Choose how you want to study today.
            </p>
          </div>

          <Link
            to={`/dashboard/${exam}/subjects/${subject}/learn`}
            className="m-btn m-btn-primary m-btn-full"
          >
            Start Learning Topics →
          </Link>
        </section>

        {/* Study Options */}
        <section style={{ display: "grid", gap: "10px" }}>
          <h2 className="m-h2">Study Options</h2>
          {features.map((feature) => (
            <Link
              key={feature.title}
              to={feature.path}
              className="m-card m-card-interactive"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                textDecoration: "none",
                padding: "14px",
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    color: feature.accent,
                    display: "block",
                    marginBottom: "3px",
                  }}
                >
                  {feature.badge}
                </span>
                <h3 className="m-h3" style={{ color: "#0B2144", marginBottom: "2px" }}>
                  {feature.title}
                </h3>
                <p className="m-support">{feature.description}</p>
              </div>
              <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800, fontSize: "18px", flexShrink: 0 }}>
                →
              </span>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}

export default MobileSubjectDashboard;
