import { Link, useNavigate } from "react-router-dom";

function MobileHome() {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    const isRegistered = localStorage.getItem("student_registered");
    let target = isRegistered ? "/exams" : "/onboarding";
    if (isRegistered) {
      try {
        const lastExam = localStorage.getItem("edudrill_last_exam");
        if (lastExam) {
          target = `/dashboard/${lastExam.toLowerCase()}`;
        }
      } catch {
        // fallback to /exams
      }
    }
    navigate(target);
  };

  return (
    <main className="m-shell" style={{ background: "#FFFFFF", display: "flex", flexDirection: "column" }}>
      {/* Top Navy Brand Header */}
      <div
        style={{
          background: "#0B2144",
          color: "#FFFFFF",
          padding: "28px 20px 32px 20px",
          borderBottomLeftRadius: "24px",
          borderBottomRightRadius: "24px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "72px",
            height: "72px",
            borderRadius: "20px",
            background: "#FFFFFF",
            padding: "4px",
            marginBottom: "14px",
          }}
        >
          <img
            src="/assets/edudrill_logo.jpg"
            alt="EduDrill Logo"
            style={{ width: "100%", height: "100%", borderRadius: "16px", objectFit: "cover" }}
          />
        </div>

        <h1
          style={{
            fontSize: "26px",
            fontWeight: "800",
            margin: "0 0 8px 0",
            letterSpacing: "-0.02em",
            color: "#FFFFFF",
          }}
        >
          Edu<span style={{ color: "#60A5FA" }}>Drill</span>
        </h1>
        <p
          style={{
            fontSize: "15px",
            color: "#DBEAFE",
            margin: "0 auto",
            maxWidth: "340px",
            lineHeight: 1.5,
          }}
        >
          Your study companion for WAEC, JAMB, NECO and GCE examinations.
        </p>
      </div>

      {/* Main Content */}
      <div className="m-container" style={{ flex: 1, display: "flex", flexDirection: "column", gap: "18px", paddingTop: "20px" }}>
        {/* Primary Actions */}
        <section aria-label="Start using EduDrill" style={{ display: "grid", gap: "12px" }}>
          <button
            type="button"
            onClick={handleGetStarted}
            className="m-btn m-btn-primary m-btn-full"
          >
            <span>Get Started</span>
            <span aria-hidden="true">→</span>
          </button>

          <Link
            to="/activate"
            className="m-btn m-btn-secondary m-btn-full"
          >
            Activate My EduDrill
          </Link>

          <p className="m-support" style={{ textAlign: "center" }}>
            <strong>New here?</strong> Tap <em>Get Started</em> to pick your exam. Already received an activation code from your school or bought access? Tap <em>Activate My EduDrill</em>.
          </p>
        </section>

        {/* Simple What You Can Do Card */}
        <section className="m-card" style={{ background: "#F8FAFC", display: "grid", gap: "12px" }}>
          <h2 className="m-h3" style={{ color: "#0B2144" }}>
            What you can do on EduDrill
          </h2>
          <div style={{ display: "grid", gap: "10px", fontSize: "14px", color: "#334155" }}>
            <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
              <span className="m-badge m-badge-blue" style={{ flexShrink: 0 }}>1</span>
              <span><strong>Learn step by step:</strong> Study any topic with your AI Teacher in simple language.</span>
            </div>
            <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
              <span className="m-badge m-badge-blue" style={{ flexShrink: 0 }}>2</span>
              <span><strong>Practice past questions:</strong> Read real WAEC, JAMB, NECO and GCE questions with clear answers.</span>
            </div>
            <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
              <span className="m-badge m-badge-blue" style={{ flexShrink: 0 }}>3</span>
              <span><strong>Take timed CBT tests:</strong> Prepare under real exam timing and check your score right away.</span>
            </div>
          </div>
        </section>

        {/* Quick Testimonial */}
        <section className="m-card" style={{ background: "#FFFFFF" }}>
          <div style={{ color: "#2563EB", fontSize: "13px", fontWeight: 700, marginBottom: "6px" }}>
            STUDENT FEEDBACK
          </div>
          <p className="m-body" style={{ fontStyle: "italic", color: "#1E293B", marginBottom: "8px" }}>
            &ldquo;EduDrill makes past questions and revision so clear and easy to follow on my phone.&rdquo;
          </p>
          <p className="m-support">
            <strong>Tijani Hameedah</strong> &middot; University Undergraduate
          </p>
        </section>

        {/* Footer Support */}
        <footer style={{ textAlign: "center", padding: "12px 4px 20px 4px", borderTop: "1px solid #E2E8F0", marginTop: "auto" }}>
          <p className="m-support" style={{ marginBottom: "4px" }}>
            Need help? Call or WhatsApp <strong>+2349135055095</strong>
          </p>
          <p className="m-support">
            Acadex &middot; EduDrill
          </p>
        </footer>
      </div>
    </main>
  );
}

export default MobileHome;
