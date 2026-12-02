import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import MobileHeader from "../../components/mobile/MobileHeader";
import { MobileConfirmSheet } from "../../components/mobile/MobileSheet";
import { isProductActivated } from "../../components/ActivationLock";

export default function MobileProfile() {
  const { exam = "waec" } = useParams();
  const navigate = useNavigate();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const student = (() => {
    try {
      const raw = localStorage.getItem("student_data");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  })();

  const activated = isProductActivated();
  const examLabel = exam.toUpperCase();

  const handleLogout = () => {
    try {
      localStorage.removeItem("student_registered");
      localStorage.removeItem("student_token");
      localStorage.removeItem("student_data");
    } catch {
      // ignore storage errors
    }
    navigate("/");
  };

  return (
    <main className="m-shell m-shell-with-nav">
      <MobileHeader
        title="My Profile & Settings"
        subtitle="Account, exam & support"
        backTo={`/dashboard/${exam}`}
        backLabel="Back to Home"
      />

      <div className="m-container" style={{ display: "grid", gap: "16px" }}>
        {/* Student Identity */}
        <section className="m-card" style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "50%",
              background: "#2563EB",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "20px",
              fontWeight: 800,
              flexShrink: 0,
            }}
            aria-hidden="true"
          >
            {(student?.name || "S").charAt(0).toUpperCase()}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 className="m-h3" style={{ color: "#0B2144" }}>
              {student?.name || "EduDrill Student"}
            </h2>
            {student?.email ? (
              <p className="m-support" style={{ overflowWrap: "anywhere" }}>{student.email}</p>
            ) : (
              <p className="m-support">Guest student profile</p>
            )}
            {student?.state || student?.school ? (
              <p className="m-support">
                {[student?.school, student?.state].filter(Boolean).join(" • ")}
              </p>
            ) : null}
          </div>
        </section>

        {/* Access / Activation Status */}
        <section className="m-card" style={{ display: "grid", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <h2 className="m-h3" style={{ color: "#0B2144" }}>EduDrill Access</h2>
            <span className={`m-badge ${activated ? "m-badge-green" : "m-badge-amber"}`}>
              {activated ? "Activated" : "Free Preview"}
            </span>
          </div>
          <p className="m-body">
            {activated
              ? "Your EduDrill account is active. All subjects, past papers, CBT tests, and AI lessons are unlocked."
              : "You can study English Language, Mathematics, and Civic Education for free. Activate EduDrill to unlock every subject."}
          </p>
          <Link to="/activate" className="m-btn m-btn-secondary m-btn-sm m-btn-full">
            {activated ? "View Activation Details" : "Activate My EduDrill"}
          </Link>
        </section>

        {/* Current Exam */}
        <section className="m-card" style={{ display: "grid", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h2 className="m-h3" style={{ color: "#0B2144" }}>Current Exam</h2>
              <p className="m-support">Currently studying for {examLabel}</p>
            </div>
            <span className="m-badge m-badge-blue">{examLabel}</span>
          </div>
          <Link to="/exams" className="m-btn m-btn-outline m-btn-sm m-btn-full">
            Switch Examination (WAEC / JAMB / NECO / GCE)
          </Link>
        </section>

        {/* Help & Support */}
        <section className="m-card" style={{ display: "grid", gap: "10px" }}>
          <h2 className="m-h3" style={{ color: "#0B2144" }}>Help & Support</h2>
          <p className="m-support">
            Need an activation code, found a question issue, or need help using EduDrill?
          </p>
          <a
            href="https://wa.me/2349135055095"
            target="_blank"
            rel="noopener noreferrer"
            className="m-btn m-btn-navy m-btn-sm m-btn-full"
          >
            Chat with Support on WhatsApp
          </a>
          <p className="m-support" style={{ textAlign: "center" }}>
            Phone: +2349135055095 &middot; Acadex Support
          </p>
        </section>

        {/* Account Reset / Switch Student */}
        <section className="m-card" style={{ display: "grid", gap: "10px" }}>
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="m-btn m-btn-outline m-btn-sm m-btn-full"
            style={{ color: "#DC2626", borderColor: "#FECACA" }}
          >
            Switch Student / Sign Out
          </button>
        </section>
      </div>

      <MobileConfirmSheet
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={handleLogout}
        title="Sign Out of EduDrill?"
        message="This will clear your student name on this browser so another student can sign in. Your activation stays safe on this device."
        confirmLabel="Yes, Sign Out"
        cancelLabel="Stay Signed In"
        danger
      />
    </main>
  );
}
