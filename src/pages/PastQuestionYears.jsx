import { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobilePastQuestionYears from "./mobile/MobilePastQuestionYears";
import DesktopShell from "../components/desktop/DesktopShell";
import { DesktopLockModal } from "../components/desktop/DesktopDialogs";
import {
  DesktopLoadingCard,
  DesktopErrorCard,
  DesktopEmptyCard,
} from "../components/desktop/DesktopStatusStates";
import { isProductActivated } from "../components/ActivationLock";
import { FaLock } from "react-icons/fa";

function PastQuestionYears() {
  const { isMobile } = useMobile();
  const { exam = "waec", subject = "" } = useParams();
  const activeExam = exam.toLowerCase();

  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lockedYear, setLockedYear] = useState(null);

  const fetchPastPapers = useCallback(async () => {
    if (!activeExam || !subject) return;
    try {
      setLoading(true);
      setError("");
      const response = await fetch(
        `/api/past-papers?exam=${activeExam.toUpperCase()}&subject=${subject}`
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load past papers");
      }
      setPapers(data.papers || []);
    } catch (err) {
      console.error("Past papers loading error:", err);
      setError("We could not load past question years right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [activeExam, subject]);

  useEffect(() => {
    fetchPastPapers();
  }, [fetchPastPapers]);

  if (isMobile) {
    return <MobilePastQuestionYears />;
  }

  const subjectName =
    papers.length > 0
      ? papers[0].subject_name
      : subject
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");

  const groupedYears = papers.reduce((groups, paper) => {
    if (!groups[paper.year]) groups[paper.year] = [];
    groups[paper.year].push(paper);
    return groups;
  }, {});

  const years = Object.keys(groupedYears).sort((a, b) => Number(b) - Number(a));

  return (
    <DesktopShell
      exam={activeExam}
      title={`${subjectName} Past Question Years`}
      activeSection="past-questions"
      breadcrumbs={[
        { label: "Dashboard", to: `/dashboard/${activeExam}` },
        { label: "Past Questions", to: `/dashboard/${activeExam}/past-questions` },
        { label: subjectName },
      ]}
      headerActions={
        <Link
          to={`/dashboard/${activeExam}/past-questions`}
          className="d-btn d-btn-secondary d-btn-sm"
        >
          ← Back to Subjects
        </Link>
      }
    >
      <div style={{ display: "grid", gap: "20px" }}>
        <div>
          <span className="d-badge d-badge-blue" style={{ marginBottom: "8px" }}>
            Step 2 of 3 &middot; Select Year
          </span>
          <h2 className="d-h1" style={{ marginBottom: "6px" }}>
            {subjectName} &mdash; Select an examination year
          </h2>
          <p className="d-body">
            {isProductActivated()
              ? "All available examination years are unlocked for your account."
              : "Recent examination years are free to preview. Activate EduDrill to unlock earlier years."}
          </p>
        </div>

        {loading && (
          <DesktopLoadingCard
            title="Loading examination years..."
            message={`Checking available ${subjectName} papers.`}
          />
        )}

        {!loading && error && (
          <DesktopErrorCard message={error} onRetry={fetchPastPapers} />
        )}

        {!loading && !error && years.length === 0 && (
          <DesktopEmptyCard
            title="No past papers added for this subject yet"
            message={`We don't have saved ${subjectName} year papers yet. You can practise ${subjectName} questions in Practice Mode right away.`}
            action={
              <Link
                to={`/dashboard/${activeExam}/practice?subject=${subject}`}
                className="d-btn d-btn-primary"
              >
                Practise {subjectName} Questions →
              </Link>
            }
          />
        )}

        {!loading && !error && years.length > 0 && (
          <div className="d-grid-4">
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
                    className="d-card d-card-link"
                    style={{
                      textAlign: "left",
                      background: "#F8FAFC",
                      borderColor: "#CBD5E1",
                      display: "grid",
                      gap: "10px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "22px", color: "#64748B" }}>{year}</strong>
                      <span className="d-badge d-badge-red">
                        <FaLock size={10} aria-hidden="true" /> Locked
                      </span>
                    </div>
                    <span className="d-support" style={{ color: "#DC2626", fontWeight: 700 }}>
                      Click to see how to unlock →
                    </span>
                  </button>
                );
              }

              return (
                <Link
                  key={year}
                  to={`/dashboard/${activeExam}/past-questions/${subject}/${year}`}
                  className="d-card d-card-link"
                  style={{ display: "grid", gap: "10px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: "24px", color: "#0B2144" }}>{year}</strong>
                    <span className={`d-badge ${hasVerified ? "d-badge-green" : "d-badge-blue"}`}>
                      {hasVerified ? "Verified" : "Available"}
                    </span>
                  </div>
                  <p className="d-support">
                    {yearPapers.length} {yearPapers.length === 1 ? "paper" : "papers"} available
                  </p>
                  <span style={{ color: "#2563EB", fontWeight: 700, fontSize: "13.5px" }}>
                    Select {year} Paper →
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <DesktopLockModal
        open={Boolean(lockedYear)}
        onClose={() => setLockedYear(null)}
        itemName={lockedYear}
      />
    </DesktopShell>
  );
}

export default PastQuestionYears;
