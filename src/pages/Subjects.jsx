import { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobileSubjects from "./mobile/MobileSubjects";
import { isProductActivated, FREE_SUBJECTS } from "../components/ActivationLock";
import DesktopShell from "../components/desktop/DesktopShell";
import { DesktopLockModal } from "../components/desktop/DesktopDialogs";
import {
  DesktopLoadingCard,
  DesktopErrorCard,
  DesktopEmptyCard,
} from "../components/desktop/DesktopStatusStates";
import { FaLock } from "react-icons/fa";

function Subjects() {
  const { isMobile } = useMobile();
  const { exam = "waec" } = useParams();
  const activeExam = exam.toLowerCase();
  const examName = activeExam.toUpperCase();

  const [subjects, setSubjects] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lockedSubject, setLockedSubject] = useState(null);

  const fetchSubjects = useCallback(async () => {
    if (!activeExam) return;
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
      console.error("Subjects loading error:", err);
      setError(
        "We could not load your subjects right now. Your internet connection or server may be unavailable."
      );
    } finally {
      setLoading(false);
    }
  }, [activeExam]);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  if (isMobile) {
    return <MobileSubjects />;
  }

  const groupOrder = [
    "Core Subjects",
    "Science",
    "Humanities",
    "Business",
    "Trade / Vocational",
    "Other Subjects",
  ];

  const categories = [
    "All",
    ...Array.from(
      new Set(subjects.map((s) => s.subject_group || "Other Subjects"))
    ).sort((a, b) => {
      const aIndex = groupOrder.indexOf(a);
      const bIndex = groupOrder.indexOf(b);
      return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
    }),
  ];

  const filteredSubjects = subjects.filter((sub) => {
    const matchesSearch =
      !searchTerm.trim() ||
      sub.name.toLowerCase().includes(searchTerm.trim().toLowerCase());
    const subGroup = sub.subject_group || "Other Subjects";
    const matchesCat =
      selectedCategory === "All" || subGroup === selectedCategory;
    return matchesSearch && matchesCat;
  });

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
    <DesktopShell
      exam={activeExam}
      title={`${examName} Subject Library`}
      activeSection="subjects"
      breadcrumbs={[
        { label: "Dashboard", to: `/dashboard/${activeExam}` },
        { label: `${examName} Subjects` },
      ]}
      headerActions={
        <Link to={`/dashboard/${activeExam}/learn`} className="d-btn d-btn-primary d-btn-sm">
          Continue Learning →
        </Link>
      }
    >
      <div style={{ display: "grid", gap: "20px" }}>
        {/* Compact Informative Header */}
        <section
          className="d-card"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "20px",
            flexWrap: "wrap",
            background: "#FFFFFF",
          }}
        >
          <div style={{ maxWidth: "660px" }}>
            <span className="d-badge d-badge-blue" style={{ marginBottom: "8px" }}>
              {examName} SUBJECTS ({subjects.length})
            </span>
            <h2 className="d-h1" style={{ marginBottom: "6px" }}>
              Choose a subject to study
            </h2>
            <p className="d-body">
              Select any available subject to read AI lessons, practise questions, save bookmarks, or check your scores.
              {!isProductActivated() &&
                " English Language, General Mathematics, and Civic Education are free to preview."}
            </p>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link to={`/dashboard/${activeExam}/learn/insights`} className="d-btn d-btn-secondary">
              View Learning Progress
            </Link>
            <Link to={`/dashboard/${activeExam}/practice`} className="d-btn d-btn-primary">
              Configure Multi-Subject Practice
            </Link>
          </div>
        </section>

        {/* Search & Category Filter Bar */}
        <section className="d-card" style={{ display: "grid", gap: "14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "16px", flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 320px", maxWidth: "440px" }}>
              <label htmlFor="d-subjects-search" className="d-label">
                Search for a subject
              </label>
              <input
                id="d-subjects-search"
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Type subject name (e.g. Biology, Government, Physics)..."
                className="d-input"
              />
            </div>

            <div className="d-support" style={{ fontWeight: 600 }}>
              Showing {filteredSubjects.length} of {subjects.length} subjects
            </div>
          </div>

          {categories.length > 2 && (
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }} role="tablist" aria-label="Subject categories">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`d-btn d-btn-sm ${active ? "d-btn-primary" : "d-btn-secondary"}`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {loading && (
          <DesktopLoadingCard
            title="Loading your subjects..."
            message={`EduDrill is loading the ${examName} subject library.`}
          />
        )}

        {!loading && error && (
          <DesktopErrorCard message={error} onRetry={fetchSubjects} />
        )}

        {!loading && !error && filteredSubjects.length === 0 && (
          <DesktopEmptyCard
            title="No subjects match your filter"
            message="Try clearing your search or choosing 'All' categories to see every subject."
            action={
              (searchTerm || selectedCategory !== "All") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedCategory("All");
                  }}
                  className="d-btn d-btn-secondary"
                >
                  Show All Subjects
                </button>
              )
            }
          />
        )}

        {!loading && !error && sortedGroups.length > 0 && (
          <div style={{ display: "grid", gap: "24px" }}>
            {sortedGroups.map((group) => (
              <section key={group} style={{ display: "grid", gap: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h2 className="d-h2">{group}</h2>
                  <span className="d-badge d-badge-slate">
                    {groupedSubjects[group].length} subjects
                  </span>
                </div>

                <div className="d-grid-3">
                  {groupedSubjects[group].map((subject) => {
                    const isAllowed =
                      isProductActivated() ||
                      FREE_SUBJECTS.includes(subject.slug || subject.id);

                    return (
                      <Link
                        key={subject.id}
                        to={`/dashboard/${activeExam}/subjects/${subject.slug}`}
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
                          gap: "14px",
                          minHeight: "152px",
                          background: isAllowed ? "#FFFFFF" : "#F8FAFC",
                          borderColor: isAllowed ? "#E2E8F0" : "#CBD5E1",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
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
                            {subject.icon || "📚"}
                          </div>
                          {isAllowed ? (
                            <span className="d-badge d-badge-green">Available</span>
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
                          <p className="d-support">
                            {isAllowed
                              ? "Lessons, Practice, Past Questions & AI Tutor"
                              : "Click to see how to unlock this subject"}
                          </p>
                        </div>

                        <div style={{ fontSize: "13.5px", fontWeight: 700, color: isAllowed ? "#2563EB" : "#DC2626" }}>
                          {isAllowed ? "Open Subject Workspace →" : "Unlock Subject →"}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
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

export default Subjects;
