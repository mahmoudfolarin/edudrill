import { useState } from "react";
import { useNavigate } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobileStudentOnboarding from "./mobile/MobileStudentOnboarding";
import edudrillLogo from "../assets/edudrill_logo.jpg";

function StudentOnboarding() {
  const { isMobile } = useMobile();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    school: "",
    state: "",
    phone_number: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // 1. Prepare local student profile
      const localUser = {
        id: "student_" + Date.now(),
        name: formData.name,
        email: formData.email,
        school: formData.school,
        state: formData.state,
        phone_number: formData.phone_number,
        created_at: new Date().toISOString()
      };

      // 2. Persist locally immediately (zero internet required)
      localStorage.setItem("student_registered", "true");
      localStorage.setItem("student_token", "token_" + Date.now());
      localStorage.setItem("student_data", JSON.stringify(localUser));

      if (window.desktopApi?.saveProfile) {
        try {
          await window.desktopApi.saveProfile(localUser);
        } catch (dbErr) {
          console.warn("Could not save profile to SQLite:", dbErr);
        }
      }

      // 3. If online, attempt background sync with backend without blocking or failing
      if (typeof navigator !== "undefined" && navigator.onLine) {
        try {
          const rawUrl = import.meta.env.VITE_API_URL || 'https://edudrill-1.onrender.com';
          const API_URL = rawUrl.replace(/\/+$/, '');
          fetch(`${API_URL}/api/auth/onboard`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(formData)
          }).then(res => res.json()).then(data => {
            if (data?.success && data?.user) {
              localStorage.setItem("student_data", JSON.stringify(data.user));
              if (data.token) localStorage.setItem("student_token", data.token);
            }
          }).catch((err) => {
            console.debug("Background onboarding sync failed:", err);
          });
        } catch (err) {
          console.debug("Background onboarding error:", err);
        }
      }

      // 4. Navigate directly to exam selection
      navigate("/exams");
    } catch (err) {
      console.error("Onboarding error:", err);
      localStorage.setItem("student_registered", "true");
      navigate("/exams");
    } finally {
      setLoading(false);
    }
  };

  if (isMobile) {
    return <MobileStudentOnboarding />;
  }

  return (
    <main style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#F8FAFC",
      fontFamily: "'Inter', sans-serif",
      padding: "24px"
    }}>
      <div style={{
        backgroundColor: "#FFFFFF",
        padding: "48px 40px",
        borderRadius: "20px",
        boxShadow: "0 10px 30px -4px rgba(11, 33, 68, 0.08)",
        width: "100%",
        maxWidth: "500px",
        border: "1px solid #E2E8F0"
      }}>

        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <img src={edudrillLogo} alt="EduDrill" style={{ height: "60px", width: "60px", borderRadius: "14px", objectFit: "cover", marginBottom: "12px", border: "1px solid #E2E8F0" }} />
          <h1 className="d-h1" style={{ marginBottom: "6px" }}>Create Your Student Profile</h1>
          <p className="d-body">Enter your details so EduDrill can save your lessons and test scores.</p>
        </div>

        {error && <div className="d-alert d-alert-error" role="alert" style={{ marginBottom: "18px" }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

          <div>
            <label htmlFor="desktop-onboard-name" className="d-label">
              Full Name <span style={{ color: "#DC2626" }}>*</span>
            </label>
            <input
              id="desktop-onboard-name"
              type="text"
              name="name"
              required
              value={formData.name}
              onChange={handleChange}
              className="d-input"
              placeholder="e.g. Chinedu Okafor"
              autoComplete="name"
            />
          </div>

          <div>
            <label htmlFor="desktop-onboard-email" className="d-label">
              Email Address <span style={{ color: "#DC2626" }}>*</span>
            </label>
            <input
              id="desktop-onboard-email"
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              className="d-input"
              placeholder="e.g. student@gmail.com"
              autoComplete="email"
            />
          </div>

          <div style={{ display: "flex", gap: "14px" }}>
            <div style={{ flex: 1 }}>
              <label htmlFor="desktop-onboard-state" className="d-label">
                State <span style={{ color: "#DC2626" }}>*</span>
              </label>
              <input
                id="desktop-onboard-state"
                type="text"
                name="state"
                required
                value={formData.state}
                onChange={handleChange}
                className="d-input"
                placeholder="e.g. Lagos"
              />
            </div>

            <div style={{ flex: 1 }}>
              <label htmlFor="desktop-onboard-phone" className="d-label">
                Phone <span style={{ color: "#64748B", fontWeight: 500 }}>(Optional)</span>
              </label>
              <input
                id="desktop-onboard-phone"
                type="tel"
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                className="d-input"
                placeholder="Optional"
                autoComplete="tel"
              />
            </div>
          </div>

          <div>
            <label htmlFor="desktop-onboard-school" className="d-label">
              School Name <span style={{ color: "#64748B", fontWeight: 500 }}>(Optional)</span>
            </label>
            <input
              id="desktop-onboard-school"
              type="text"
              name="school"
              value={formData.school}
              onChange={handleChange}
              className="d-input"
              placeholder="e.g. Abeokuta Grammar School"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="d-btn d-btn-primary"
            style={{ marginTop: "8px", width: "100%", minHeight: "48px", fontSize: "15.5px" }}
          >
            {loading ? "Saving Profile..." : "Continue to Choose Exam →"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default StudentOnboarding;
