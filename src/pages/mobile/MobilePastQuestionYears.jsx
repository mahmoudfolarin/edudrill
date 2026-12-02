import { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { isProductActivated } from "../../components/ActivationLock";
import { FaLock } from "react-icons/fa";
import MobileHeader from "../../components/mobile/MobileHeader";
import { MobileLockSheet } from "../../components/mobile/MobileSheet";
import {
  MobileLoadingState,
  MobileErrorState,
  MobileEmptyState,
} from "../../components/mobile/MobileStatusCard";

export default function MobilePastQuestionYears() {
  const { exam = "waec", subject = "" } = useParams();

  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lockedYear, setLockedYear] = useState(null);

  const fetchPastPapers = useCallback(async () => {
    if (!exam || !subject) return;
    try {
      setLoading(true);
      setError("");
      const response = await fetch(
        `/api/past-papers?exam=${exam.toUpperCase()}&subject=${subject}`
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load past papers");
      }
      setPapers(data.papers || []);
    } catch (err) {
      console.error(err);
      setError("We could not load exam years right now. Please check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [exam, subject]);

  useEffect(() => {
    fetchPastPapers();
  }, [fetchPastPapers]);

  const subjectName =
    papers.length > 0
      ? papers[0].subject_name
      : subject
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");

  const groupedYears = papers.reduce((groups, paper) => {
    if (!groups[paper.year]) groups[paper.year] = [];
    groups[paper.year].push(paper);
    return groups;
  }, {});

  const years = Object.keys(groupedYears).sort((a, b) => Number(b) - Number(a));

  return (
    <main className="m-shell m-shell-with-nav">
      <MobileHeader
        title={subjectName}
        subtitle={`Step 2 of 3 • ${exam.toUpperCase()} Years`}
        backTo={`/dashboard/${exam}/past-questions`}
        backLabel="Back to Past Question Subjects"
      />

      <div className="m-container" style={{ display: "grid", gap: "16px" }}>
        <div>
          <span className="m-badge m-badge-blue" style={{ marginBottom: "6px" }}>
            Select Year
          </span>
          <h2 className="m-h2" style={{ marginBottom: "4px" }}>
            Which exam year do you want?
          </h2>
          <p className="m-support">
            {isProductActivated()
              ? "All available exam years are unlocked for you."
              : "Recent years are free to try. Activate EduDrill to unlock all older years."}
          </p>
        </div>

        {loading ? (
          <MobileLoadingState message="Loading available years..." />
        ) : error ? (
          <MobileErrorState message={error} onRetry={fetchPastPapers} />
        ) : years.length === 0 ? (
          <MobileEmptyState
            title="No years added yet"
            message={`Past papers for ${subjectName} have not been added yet. Try Topic Practice or ask the AI Tutor instead.`}
            action={
              <Link
                to={`/dashboard/${exam}/practice?subject=${subject}`}
                className="m-btn m-btn-primary m-btn-full"
              >
                Practice Topic Questions
              </Link>
            }
          />
        ) : (
          <div style={{ display: "grid", gap: "10px" }}>
            {years.map((year, index) => {
              const yearPapers = groupedYears[year] || [];
              const hasVerified = yearPapers.some(
                (p) => p.verification_status === "verified"
              );
              const isLocked = !isProductActivated() && index >= 4;

              if (isLocked) {
                return (
                  <button
                    key={year}
                    type="button"
                    onClick={() => setLockedYear(`${subjectName} (${year})`)}
                    className="m-card m-card-interactive"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                      background: "#F8FAFC",
                      borderColor: "#CBD5E1",
                    }}
                  >
                    <div
                      style={{
                        width: "44px",
                        height: "44px",
                        borderRadius: "10px",
                        background: "#F1F5F9",
                        color: "#64748B",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <FaLock aria-hidden="true" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 className="m-h3" style={{ color: "#475569" }}>{year}</h3>
                      <p className="m-support" style={{ color: "#DC2626", fontWeight: 600 }}>
                        Locked &middot; Tap to unlock
                      </p>
                    </div>
                  </button>
                );
              }

              return (
                <Link
                  key={year}
                  to={`/dashboard/${exam}/past-questions/${subject}/${year}`}
                  className="m-card m-card-interactive"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "14px",
                    textDecoration: "none",
                  }}
                >
                  <div
                    style={{
                      width: "48px",
                      height: "44px",
                      borderRadius: "10px",
                      background: "#EFF6FF",
                      color: "#1D4ED8",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 800,
                      fontSize: "15px",
                      flexShrink: 0,
                    }}
                  >
                    {year}
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3 className="m-h3" style={{ color: "#0B2144" }}>{year} Exam Year</h3>
                    <p className="m-support">
                      {yearPapers.length} {yearPapers.length === 1 ? "paper" : "papers"} &middot;{" "}
                      {hasVerified ? "Verified Answers" : "Available"}
                    </p>
                  </div>
                  <span aria-hidden="true" style={{ color: "#2563EB", fontWeight: 800, fontSize: "18px" }}>
                    →
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <MobileLockSheet
        open={Boolean(lockedYear)}
        onClose={() => setLockedYear(null)}
        subjectName={lockedYear}
      />
    </main>
  );
}
