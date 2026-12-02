import { useState } from "react";
import { useNavigate } from "react-router-dom";
import MobileHeader from "../../components/mobile/MobileHeader";

export default function MobileStudentOnboarding() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    school: "",
    state: "",
    phone_number: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setError("");
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleNextStep = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError("Please enter your full name so we can save your progress.");
      return;
    }
    if (!formData.email.trim() || !formData.email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.state.trim()) {
      setError("Please enter your state (for example: Lagos, Oyo, or Abuja).");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const localUser = {
        id: "student_" + Date.now(),
        name: formData.name.trim(),
        email: formData.email.trim(),
        school: formData.school.trim(),
        state: formData.state.trim(),
        phone_number: formData.phone_number.trim(),
        created_at: new Date().toISOString(),
      };

      localStorage.setItem("student_registered", "true");
      localStorage.setItem("student_token", "token_" + Date.now());
      localStorage.setItem("student_data", JSON.stringify(localUser));

      if (window.desktopApi?.saveProfile) {
        try {
          await window.desktopApi.saveProfile(localUser);
        } catch (err) {
          console.debug("Failed saving desktop profile:", err);
        }
      }

      if (typeof navigator !== "undefined" && navigator.onLine) {
        try {
          const rawUrl = import.meta.env.VITE_API_URL || "https://edudrill-1.onrender.com";
          const API_URL = rawUrl.replace(/\/+$/, "");
          fetch(`${API_URL}/api/auth/onboard`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(formData),
          })
            .then((res) => res.json())
            .then((data) => {
              if (data?.success && data?.user) {
                localStorage.setItem("student_data", JSON.stringify(data.user));
                if (data.token) localStorage.setItem("student_token", data.token);
              }
            })
            .catch((err) => {
              console.debug("Background onboarding sync failed:", err);
            });
        } catch (err) {
          console.debug("Background onboarding error:", err);
        }
      }

      navigate("/exams");
    } catch (err) {
      console.error(err);
      localStorage.setItem("student_registered", "true");
      navigate("/exams");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="m-shell" style={{ display: "flex", flexDirection: "column" }}>
      <MobileHeader
        title="Set Up Your Profile"
        subtitle={`Step ${step} of 2`}
        onBack={step === 2 ? () => setStep(1) : undefined}
        backTo={step === 1 ? "/" : undefined}
        backLabel={step === 2 ? "Back to Step 1" : "Back to Welcome"}
      />

      <div className="m-container" style={{ flex: 1 }}>
        {/* Progress Indicator */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "8px",
            marginBottom: "18px",
          }}
          aria-hidden="true"
        >
          <div style={{ height: "6px", borderRadius: "999px", background: "#2563EB" }} />
          <div
            style={{
              height: "6px",
              borderRadius: "999px",
              background: step === 2 ? "#2563EB" : "#E2E8F0",
            }}
          />
        </div>

        <div className="m-card" style={{ display: "grid", gap: "18px" }}>
          <div>
            <span className="m-badge m-badge-blue" style={{ marginBottom: "8px" }}>
              Step {step} of 2
            </span>
            <h2 className="m-h2" style={{ marginBottom: "4px" }}>
              {step === 1 ? "Tell us your name" : "Almost done"}
            </h2>
            <p className="m-support">
              {step === 1
                ? "We use your details only to save your lessons and test scores."
                : "Next, you will pick the examination you are preparing for."}
            </p>
          </div>

          {error ? (
            <div className="m-alert m-alert-error" role="alert">
              {error}
            </div>
          ) : null}

          {step === 1 ? (
            <form onSubmit={handleNextStep} style={{ display: "grid", gap: "16px" }}>
              <div>
                <label htmlFor="onboard-name" className="m-label">
                  Your Full Name <span style={{ color: "#DC2626" }}>*</span>
                </label>
                <input
                  id="onboard-name"
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="m-input"
                  placeholder="e.g. Chinedu Okafor"
                  autoComplete="name"
                />
              </div>

              <div>
                <label htmlFor="onboard-email" className="m-label">
                  Email Address <span style={{ color: "#DC2626" }}>*</span>
                </label>
                <input
                  id="onboard-email"
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="m-input"
                  placeholder="e.g. student@gmail.com"
                  autoComplete="email"
                />
                <p className="m-support" style={{ marginTop: "6px" }}>
                  If you don&apos;t use email often, enter a parent or school email.
                </p>
              </div>

              <button type="submit" className="m-btn m-btn-primary m-btn-full">
                Continue →
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: "grid", gap: "16px" }}>
              <div>
                <label htmlFor="onboard-state" className="m-label">
                  State <span style={{ color: "#DC2626" }}>*</span>
                </label>
                <input
                  id="onboard-state"
                  type="text"
                  name="state"
                  required
                  value={formData.state}
                  onChange={handleChange}
                  className="m-input"
                  placeholder="e.g. Lagos, Kano, Rivers"
                />
              </div>

              <div>
                <label htmlFor="onboard-school" className="m-label">
                  School Name <span style={{ color: "#64748B", fontWeight: 500 }}>(Optional)</span>
                </label>
                <input
                  id="onboard-school"
                  type="text"
                  name="school"
                  value={formData.school}
                  onChange={handleChange}
                  className="m-input"
                  placeholder="Optional"
                />
              </div>

              <div>
                <label htmlFor="onboard-phone" className="m-label">
                  Phone Number <span style={{ color: "#64748B", fontWeight: 500 }}>(Optional)</span>
                </label>
                <input
                  id="onboard-phone"
                  type="tel"
                  name="phone_number"
                  value={formData.phone_number}
                  onChange={handleChange}
                  className="m-input"
                  placeholder="Optional"
                  autoComplete="tel"
                />
              </div>

              <div style={{ display: "grid", gap: "10px", marginTop: "4px" }}>
                <button
                  type="submit"
                  disabled={loading}
                  className="m-btn m-btn-primary m-btn-full"
                >
                  {loading ? "Saving..." : "Choose My Exam →"}
                </button>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="m-btn m-btn-outline m-btn-full"
                >
                  ← Back
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
