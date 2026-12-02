import { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { isProductActivated, FREE_SUBJECTS } from "../../components/ActivationLock";
import { FaLock } from "react-icons/fa";
import MobileHeader from "../../components/mobile/MobileHeader";
import { MobileLockSheet } from "../../components/mobile/MobileSheet";
import {
  MobileLoadingState,
  MobileErrorState,
  MobileEmptyState,
} from "../../components/mobile/MobileStatusCard";

export default function MobilePastQuestions() {
  const { exam = "waec" } = useParams();
  const [subjects, setSubjects] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lockedSubject, setLockedSubject] = useState(null);

  const fetchSubjects = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch(`/api/exams/${exam}/subjects`);
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load subjects");
      }
      setSubjects(data.subjects || []);
    } catch (err) {
      console.error(err);
      setError("We could not load past question subjects right now. Please check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [exam]);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  const filtered = subjects.filter((s) =>
    s.name.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  return (
    <main className="m-shell m-shell-with-nav">
      <MobileHeader
        title={`${exam.toUpperCase()} Past Questions`}
        subtitle="Step 1 of 3 • Pick a subject"
        backTo={`/dashboard/${exam}`}
        backLabel="Back to Home"
      />

      <div className="m-container" style={{ display: "grid", gap: "16px" }}>
        <div>
          <span className="m-badge m-badge-blue" style={{ marginBottom: "6px" }}>
            Real Past Papers
          </span>
          <h2 className="m-h2" style={{ marginBottom: "4px" }}>
            Choose a subject to practice
          </h2>
          <p className="m-support">
            Pick a subject, then choose the exam year and paper.
          </p>
        </div>

        <div>
          <label htmlFor="m-pq-search" className="m-label">
            Search subjects
          </label>
          <input
            id="m-pq-search"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Type subject name..."
            className="m-input"
          />
        </div>

        {loading ? (
          <MobileLoadingState message="Loading subjects..." />
        ) : error ? (
          <MobileErrorState message={error} onRetry={fetchSubjects} />
        ) : filtered.length === 0 ? (
          <MobileEmptyState
            title="No subjects found"
            message={
              searchTerm
                ? "Try clearing your search to see all available subjects."
                : "Subjects for this examination have not been added yet."
            }
            action={
              searchTerm ? (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="m-btn m-btn-secondary m-btn-sm"
                >
                  Clear Search
                </button>
              ) : null
            }
          />
        ) : (
          <div className="m-pq-grid">
            {filtered.map((subject) => {
              const isAllowed =
                isProductActivated() ||
                FREE_SUBJECTS.includes(subject.slug || subject.id);

              return (
                <Link
                  key={subject.id}
                  onClick={(e) => {
                    if (!isAllowed) {
                      e.preventDefault();
                      setLockedSubject(subject.name);
                    }
                  }}
                  to={`/dashboard/${exam}/past-questions/${subject.slug}`}
                  className="m-card m-card-interactive"
                  style={{
                    padding: "14px",
                    textDecoration: "none",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                    background: isAllowed ? "#FFFFFF" : "#F8FAFC",
                    borderColor: isAllowed ? "#E2E8F0" : "#CBD5E1",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                    <div
                      style={{
                        width: "42px",
                        height: "42px",
                        background: "#EFF6FF",
                        borderRadius: "10px",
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
                    {!isAllowed ? (
                      <span className="m-badge m-badge-red">
                        <FaLock size={10} aria-hidden="true" /> Locked
                      </span>
                    ) : null}
                  </div>

                  <h3 className="m-h3" style={{ fontSize: "15px", color: isAllowed ? "#0B2144" : "#475569" }}>
                    {subject.name}
                  </h3>

                  <div style={{ marginTop: "auto", fontSize: "13px", fontWeight: 700, color: isAllowed ? "#2563EB" : "#DC2626" }}>
                    {isAllowed ? "View Years →" : "Tap to unlock"}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        .m-pq-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }
        @media (max-width: 359px) {
          .m-pq-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <MobileLockSheet
        open={Boolean(lockedSubject)}
        onClose={() => setLockedSubject(null)}
        subjectName={lockedSubject}
      />
    </main>
  );
}
