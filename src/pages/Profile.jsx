import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobileProfile from "./mobile/MobileProfile";
import DesktopShell from "../components/desktop/DesktopShell";
import { DesktopConfirmModal } from "../components/desktop/DesktopDialogs";
import { isProductActivated } from "../components/ActivationLock";

export default function Profile() {
  const { isMobile } = useMobile(768);
  const { exam = "waec" } = useParams();
  const navigate = useNavigate();
  const [confirmLogout, setConfirmLogout] = useState(false);

  if (isMobile) {
    return <MobileProfile />;
  }

  const student = (() => {
    try {
      const raw = localStorage.getItem("student_data");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  })();

  const activated = isProductActivated();
  const activeExam = exam.toLowerCase();
  const examLabel = activeExam.toUpperCase();

  const handleLogout = () => {
    try {
      localStorage.removeItem("student_registered");
      localStorage.removeItem("student_token");
      localStorage.removeItem("student_data");
    } catch {
      // ignore storage failure
    }
    navigate("/");
  };

  return (
    <DesktopShell
      exam={activeExam}
      title="Profile & Settings"
      activeSection="profile"
      breadcrumbs={[
        { label: "Dashboard", to: `/dashboard/${activeExam}` },
        { label: "Profile & Settings" },
      ]}
    >
      <div style={{ display: "grid", gap: "20px", maxWidth: "880px" }}>
        <div>
          <h2 className="d-h1" style={{ marginBottom: "6px" }}>
            Your Profile &amp; Account Settings
          </h2>
          <p className="d-body">
            View your student details, check your activation status, switch exams, or contact EduDrill support.
          </p>
        </div>

        <div className="d-grid-2">
          {/* Student Details Card */}
          <section className="d-card" style={{ display: "grid", gap: "14px", alignContent: "start" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "50%",
                  background: "#2563EB",
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "22px",
                  fontWeight: 800,
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                {(student?.name || "S").charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="d-h3">{student?.name || "EduDrill Student"}</h3>
                <p className="d-support">{student?.email || "No email added"}</p>
              </div>
            </div>

            <div style={{ display: "grid", gap: "8px", borderTop: "1px solid #E2E8F0", paddingTop: "12px", fontSize: "14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                <span style={{ color: "#64748B", fontWeight: 600 }}>School:</span>
                <strong style={{ color: "#0B2144" }}>{student?.school || "Not specified"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                <span style={{ color: "#64748B", fontWeight: 600 }}>State:</span>
                <strong style={{ color: "#0B2144" }}>{student?.state || "Not specified"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                <span style={{ color: "#64748B", fontWeight: 600 }}>Active Exam:</span>
                <strong style={{ color: "#2563EB" }}>{examLabel}</strong>
              </div>
            </div>

            <Link to="/onboarding" className="d-btn d-btn-secondary">
              Update Student Details
            </Link>
          </section>

          {/* Activation Status Card */}
          <section className="d-card" style={{ display: "grid", gap: "14px", alignContent: "start" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 className="d-h3">EduDrill Activation Status</h3>
              <span className={`d-badge ${activated ? "d-badge-green" : "d-badge-amber"}`}>
                {activated ? "Activated" : "Free Preview"}
              </span>
            </div>

            <p className="d-body">
              {activated
                ? "Your EduDrill installation is activated. All subjects, past examination papers, timed CBT mocks, and AI Teacher features are unlocked."
                : "You currently have free preview access to English Language, General Mathematics, and Civic Education. Activate to unlock all subjects and full past paper archives."}
            </p>

            <Link to="/activate" className="d-btn d-btn-primary">
              {activated ? "View License Details" : "Activate EduDrill Now →"}
            </Link>
          </section>
        </div>

        {/* Examination & Support */}
        <div className="d-grid-2">
          <section className="d-card" style={{ display: "grid", gap: "12px" }}>
            <h3 className="d-h3">Change Examination</h3>
            <p className="d-body">
              Switch between WAEC, JAMB UTME, NECO, and GCE anytime without losing your saved progress.
            </p>
            <Link to="/exams" className="d-btn d-btn-secondary">
              Switch Examination ({examLabel}) →
            </Link>
          </section>

          <section className="d-card" style={{ display: "grid", gap: "12px" }}>
            <h3 className="d-h3">Help &amp; Support</h3>
            <p className="d-body">
              Need an activation key, found a question error, or need assistance? Contact Acadex Support directly.
            </p>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <a
                href="https://wa.me/2349135055095"
                target="_blank"
                rel="noopener noreferrer"
                className="d-btn d-btn-primary"
              >
                WhatsApp Support (+2349135055095)
              </a>
              <button
                type="button"
                onClick={() => setConfirmLogout(true)}
                className="d-btn d-btn-danger-outline"
              >
                Switch Student / Sign Out
              </button>
            </div>
          </section>
        </div>
      </div>

      <DesktopConfirmModal
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={handleLogout}
        title="Sign Out of Student Profile?"
        message="This will clear your student name on this browser so another student can sign in. Your product activation remains safe on this device."
        confirmLabel="Yes, Sign Out"
        cancelLabel="Stay Signed In"
        danger
      />
    </DesktopShell>
  );
}
