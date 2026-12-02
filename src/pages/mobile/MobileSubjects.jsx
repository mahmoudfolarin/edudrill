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

function MobileSubjects() {
  const { exam = "waec" } = useParams();

  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [lockedSubject, setLockedSubject] = useState(null);

  const fetchSubjects = useCallback(async () => {
    if (!exam) return;
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`/api/exams/${exam}/subjects`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load subjects.");
      }

      setSubjects(data.subjects || []);
    } catch (err) {
      console.error("Subjects loading error:", err);
      setError("We could not load subjects right now. Please check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [exam]);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  const examName = exam ? exam.toUpperCase() : "EXAM";

  const groupOrder = [
    "Core Subjects",
    "Science",
    "Humanities",
    "Business",
    "Trade / Vocational",
    "Other Subjects",
  ];

  const filteredSubjects = subjects.filter((subject) =>
    subject.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const groupedSubjects = filteredSubjects.reduce((groups, subject) => {
    const group = subject.subject_group || "Other Subjects";
    if (!groups[group]) groups[group] = [];
    groups[group].push(subject);
    return groups;
  }, {});

  const sortedGroups = Object.keys(groupedSubjects).sort((a, b) => {
    const aIndex = groupOrder.indexOf(a);
    const bIndex = groupOrder.indexOf(b);
    return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
  });

  return (
    <main className="m-shell m-shell-with-nav">
      <MobileHeader
        title={`${examName} Subjects`}
        subtitle="Pick a subject to start learning"
        backTo={`/dashboard/${exam}`}
        backLabel={`Back to ${examName} Home`}
      />

      <div className="m-container" style={{ display: "grid", gap: "16px" }}>
        {/* Quick shortcuts */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "8px" }}>
          <Link
            to={`/dashboard/${exam}/learn`}
            className="m-btn m-btn-primary m-btn-sm"
            style={{ width: "100%" }}
          >
            Continue Learning →
          </Link>
          <Link
            to={`/dashboard/${exam}/learn/insights`}
            className="m-btn m-btn-outline m-btn-sm"
          >
            My Progress
          </Link>
        </div>

        {/* Accessible Search */}
        <div>
          <label htmlFor="m-subject-search" className="m-label">
            Find a subject
          </label>
          <input
            id="m-subject-search"
            type="search"
            placeholder="Type subject name (e.g. Biology, Maths)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="m-input"
          />
        </div>

        {loading ? <MobileLoadingState message={`Loading ${examName} subjects...`} /> : null}

        {!loading && error ? (
          <MobileErrorState message={error} onRetry={fetchSubjects} />
        ) : null}

        {!loading && !error && filteredSubjects.length === 0 ? (
          <MobileEmptyState
            title="No subject matches your search"
            message="Check the spelling or clear the search box to see all subjects."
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
        ) : null}

        {!loading && !error && subjects.length > 0 ? (
          <div style={{ display: "grid", gap: "22px" }}>
            {sortedGroups.map((group) => (
              <section key={group} aria-label={group}>
                <h2
                  style={{
                    fontSize: "13px",
                    textTransform: "uppercase",
                    color: "#64748B",
                    fontWeight: "800",
                    margin: "0 0 10px 0",
                    letterSpacing: "0.06em",
                  }}
                >
                  {group}
                </h2>
                <div className="m-subjects-grid">
                  {groupedSubjects[group].map((subject) => {
                    const isAllowed =
                      isProductActivated() || FREE_SUBJECTS.includes(subject.slug || subject.id);

                    return (
                      <Link
                        key={subject.id}
                        to={`/dashboard/${exam}/subjects/${subject.slug}`}
                        onClick={(e) => {
                          if (!isAllowed) {
                            e.preventDefault();
                            setLockedSubject(subject.name);
                          }
                        }}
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
                              fontSize: "24px",
                              background: "#EFF6FF",
                              width: "44px",
                              height: "44px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: "10px",
                              opacity: isAllowed ? 1 : 0.6,
                              flexShrink: 0,
                            }}
                            aria-hidden="true"
                          >
                            {subject.icon || "📚"}
                          </div>
                          {!isAllowed ? (
                            <span className="m-badge m-badge-red">
                              <FaLock size={10} aria-hidden="true" /> Locked
                            </span>
                          ) : subject.is_new ? (
                            <span className="m-badge m-badge-blue">New</span>
                          ) : (
                            <span className="m-badge m-badge-green">Open</span>
                          )}
                        </div>

                        <h3 className="m-h3" style={{ color: isAllowed ? "#0B2144" : "#475569", fontSize: "15px" }}>
                          {subject.name}
                        </h3>

                        <div style={{ marginTop: "auto", fontSize: "13px", fontWeight: 700, color: isAllowed ? "#2563EB" : "#DC2626" }}>
                          {isAllowed ? "Open Subject →" : "Tap to unlock"}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : null}
      </div>

      <style>{`
        .m-subjects-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }
        @media (max-width: 359px) {
          .m-subjects-grid {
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

export default MobileSubjects;
