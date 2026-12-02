import { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobilePastQuestions from "./mobile/MobilePastQuestions";
import DesktopShell from "../components/desktop/DesktopShell";
import { DesktopLockModal } from "../components/desktop/DesktopDialogs";
import {
  DesktopLoadingCard,
  DesktopErrorCard,
  DesktopEmptyCard,
} from "../components/desktop/DesktopStatusStates";
import { isProductActivated, FREE_SUBJECTS } from "../components/ActivationLock";
import { FaLock } from "react-icons/fa";

function PastQuestions() {
  const { exam = "waec" } = useParams();
  const { isMobile } = useMobile();
  const activeExam = exam.toLowerCase();
  const examName = activeExam.toUpperCase();

  const [subjects, setSubjects] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lockedSubject, setLockedSubject] = useState(null);

  const fetchSubjects = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch(`/api/exams/${activeExam}/subjects`);
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load subjects");
      }
      setSubjects(data.subjects || []);
    } catch (err) {
      console.error("Past questions subject error:", err);
      setError("We could not load subjects right now. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [activeExam]);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  if (isMobile) return <MobilePastQuestions />;

  const filtered = subjects.filter((s) =>
    s.name.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  return (
    <DesktopShell
      exam={activeExam}
      title={`${examName} Past Questions`}
      activeSection="past-questions"
      breadcrumbs={[
        { label: "Dashboard", to: `/dashboard/${activeExam}` },
        { label: "Past Questions" },
      ]}
    >
      <div style={{ display: "grid", gap: "20px" }}>
        {/* Compact Intro + Clear Steps */}
        <section className="d-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "20px", flexWrap: "wrap" }}>
          <div style={{ maxWidth: "680px" }}>
            <span className="d-badge d-badge-blue" style={{ marginBottom: "8px" }}>
              Step 1 of 3 &middot; Choose Subject
            </span>
            <h2 className="d-h1" style={{ marginBottom: "6px" }}>
              Practise real {examName} past papers
            </h2>
            <p className="d-body">
              Pick your subject, choose an exam year, and work through original examination questions in order.
            </p>
          </div>

          <Link to={`/dashboard/${activeExam}/practice`} className="d-btn d-btn-secondary">
            Prefer Custom Topic Questions? →
          </Link>
        </section>

        {/* Info Banner */}
        <div className="d-alert d-alert-info">
          <strong>Original paper order:</strong> Past papers follow the exact order from the examination year so you practise under real paper structure.
        </div>

        {/* Search Field */}
        <div style={{ maxWidth: "420px" }}>
          <label htmlFor="d-pq-subject-search" className="d-label">
            Find a subject
          </label>
          <input
            id="d-pq-subject-search"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search subjects (e.g. English, Physics, Economics)..."
            className="d-input"
          />
        </div>

        {loading && (
          <DesktopLoadingCard
            title="Loading your subjects..."
            message={`EduDrill is loading ${examName} past question subjects.`}
          />
        )}

        {!loading && error && (
          <DesktopErrorCard message={error} onRetry={fetchSubjects} />
        )}

        {!loading && !error && filtered.length === 0 && (
          <DesktopEmptyCard
            title="No subjects found"
            message={
              searchTerm
                ? "Try clearing your search to see every subject."
                : "Past question subjects have not been added for this examination yet."
            }
            action={
              searchTerm ? (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="d-btn d-btn-secondary"
                >
                  Clear Search
                </button>
              ) : null
            }
          />
        )}

        {!loading && !error && filtered.length > 0 && (
          <div className="d-grid-3">
            {filtered.map((subject) => {
              const isAllowed =
                isProductActivated() ||
                FREE_SUBJECTS.includes(subject.slug || subject.id);

              return (
                <Link
                  key={subject.id}
                  to={`/dashboard/${activeExam}/past-questions/${subject.slug}`}
                  onClick={(e) => {
                    if (!isAllowed) {
                      e.preventDefault();
                      setLockedSubject(subject.name);
                    }
                  }}
                  className="d-card d-card-link"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "12px",
                    minHeight: "148px",
                    background: isAllowed ? "#FFFFFF" : "#F8FAFC",
                    borderColor: isAllowed ? "#E2E8F0" : "#CBD5E1",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div
                      style={{
                        width: "42px",
                        height: "42px",
                        borderRadius: "10px",
                        background: "#EFF6FF",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "20px",
                        opacity: isAllowed ? 1 : 0.6,
                      }}
                      aria-hidden="true"
                    >
                      {subject.icon || "📘"}
                    </div>
                    {isAllowed ? (
                      <span className="d-badge d-badge-slate">
                        {subject.subject_group || "Subject"}
                      </span>
                    ) : (
                      <span className="d-badge d-badge-red">
                        <FaLock size={10} aria-hidden="true" /> Activation Required
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="d-h3" style={{ color: isAllowed ? "#0B2144" : "#475569", marginBottom: "4px" }}>
                      {subject.name}
                    </h3>
                    <span className="d-support" style={{ color: isAllowed ? "#2563EB" : "#DC2626", fontWeight: 700 }}>
                      {isAllowed ? "Choose Examination Year →" : "Click to see how to unlock →"}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <DesktopLockModal
        open={Boolean(lockedSubject)}
        onClose={() => setLockedSubject(null)}
        itemName={lockedSubject}
      />
    </DesktopShell>
  );
}

export default PastQuestions;
