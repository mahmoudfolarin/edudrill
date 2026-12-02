import { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobilePastQuestionPapers from "./mobile/MobilePastQuestionPapers";
import DesktopShell from "../components/desktop/DesktopShell";
import {
  DesktopLoadingCard,
  DesktopErrorCard,
  DesktopEmptyCard,
} from "../components/desktop/DesktopStatusStates";

function PastQuestionPapers() {
  const { isMobile } = useMobile();
  const { exam = "waec", subject = "", year = "" } = useParams();
  const activeExam = exam.toLowerCase();

  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPapers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch(
        `/api/past-papers?exam=${activeExam.toUpperCase()}&subject=${subject}&year=${year}`
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load examination papers");
      }
      setPapers(data.papers || []);
    } catch (err) {
      console.error("Past papers loading error:", err);
      setError("We could not load the papers for this year right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [activeExam, subject, year]);

  useEffect(() => {
    fetchPapers();
  }, [fetchPapers]);

  if (isMobile) {
    return <MobilePastQuestionPapers />;
  }

  const subjectName =
    papers.length > 0
      ? papers[0].subject_name
      : subject
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");

  return (
    <DesktopShell
      exam={activeExam}
      title={`${subjectName} (${year}) Papers`}
      activeSection="past-questions"
      breadcrumbs={[
        { label: "Dashboard", to: `/dashboard/${activeExam}` },
        { label: "Past Questions", to: `/dashboard/${activeExam}/past-questions` },
        { label: subjectName, to: `/dashboard/${activeExam}/past-questions/${subject}` },
        { label: year },
      ]}
      headerActions={
        <Link
          to={`/dashboard/${activeExam}/past-questions/${subject}`}
          className="d-btn d-btn-secondary d-btn-sm"
        >
          ← Back to Years
        </Link>
      }
    >
      <div style={{ display: "grid", gap: "20px" }}>
        <div>
          <span className="d-badge d-badge-blue" style={{ marginBottom: "8px" }}>
            Step 3 of 3 &middot; Select Paper
          </span>
          <h2 className="d-h1" style={{ marginBottom: "6px" }}>
            {subjectName} &mdash; {year} Papers
          </h2>
          <p className="d-body">
            Choose an original paper below to begin solving questions in exam order.
          </p>
        </div>

        {loading && (
          <DesktopLoadingCard
            title="Loading examination papers..."
            message={`Checking available ${year} papers for ${subjectName}.`}
          />
        )}

        {!loading && error && (
          <DesktopErrorCard message={error} onRetry={fetchPapers} />
        )}

        {!loading && !error && papers.length === 0 && (
          <DesktopEmptyCard
            title="No papers found for this year"
            message={`No papers were found for ${subjectName} in ${year}. Choose another year to continue.`}
            action={
              <Link
                to={`/dashboard/${activeExam}/past-questions/${subject}`}
                className="d-btn d-btn-secondary"
              >
                ← Choose Another Year
              </Link>
            }
          />
        )}

        {!loading && !error && papers.length > 0 && (
          <div className="d-grid-2">
            {papers.map((paper) => {
              const isAvailable = [
                "authorized",
                "licensed",
                "public_domain",
              ].includes(paper.license_status);

              return (
                <article
                  key={paper.id}
                  className="d-card"
                  style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "16px" }}
                >
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px", flexWrap: "wrap" }}>
                      <span className={`d-badge ${isAvailable ? "d-badge-green" : "d-badge-amber"}`}>
                        {isAvailable ? "Ready to Practice" : "Coming Soon"}
                      </span>
                      {paper.paper_type && (
                        <span className="d-badge d-badge-slate">
                          {paper.paper_type.charAt(0).toUpperCase() + paper.paper_type.slice(1)} Paper
                        </span>
                      )}
                    </div>

                    <h3 className="d-h2" style={{ marginBottom: "6px" }}>
                      {paper.paper_title}
                    </h3>

                    {(paper.session || paper.paper_code) && (
                      <p className="d-support" style={{ marginBottom: "12px" }}>
                        {[paper.session, paper.paper_code].filter(Boolean).join(" • ")}
                      </p>
                    )}

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: "12px",
                        background: "#F8FAFC",
                        padding: "12px 14px",
                        borderRadius: "10px",
                        border: "1px solid #E2E8F0",
                      }}
                    >
                      <div>
                        <span className="d-support" style={{ display: "block", fontSize: "12px" }}>Questions</span>
                        <strong style={{ color: "#0B2144", fontSize: "16px" }}>
                          {paper.total_questions || "Standard"}
                        </strong>
                      </div>
                      <div>
                        <span className="d-support" style={{ display: "block", fontSize: "12px" }}>Time Guide</span>
                        <strong style={{ color: "#0B2144", fontSize: "16px" }}>
                          {paper.duration_minutes ? `${paper.duration_minutes} mins` : "Self-paced"}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {isAvailable ? (
                    <Link
                      to={`/dashboard/${activeExam}/past-questions/${subject}/${year}/${paper.id}`}
                      className="d-btn d-btn-primary"
                    >
                      Start Practising This Paper →
                    </Link>
                  ) : (
                    <div className="d-alert d-alert-info">
                      This paper is still being prepared and will open soon.
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </DesktopShell>
  );
}

export default PastQuestionPapers;
