import { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import MobileHeader from "../../components/mobile/MobileHeader";
import {
  MobileLoadingState,
  MobileErrorState,
  MobileEmptyState,
} from "../../components/mobile/MobileStatusCard";

export default function MobilePastQuestionPapers() {
  const { exam = "waec", subject = "", year = "" } = useParams();

  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPapers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch(
        `/api/past-papers?exam=${exam.toUpperCase()}&subject=${subject}&year=${year}`
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load papers");
      }
      setPapers(data.papers || []);
    } catch (err) {
      console.error(err);
      setError("We could not load papers for this year right now. Please check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [exam, subject, year]);

  useEffect(() => {
    fetchPapers();
  }, [fetchPapers]);

  const subjectName =
    papers.length > 0
      ? papers[0].subject_name
      : subject
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");

  return (
    <main className="m-shell m-shell-with-nav">
      <MobileHeader
        title={`${subjectName} (${year})`}
        subtitle="Step 3 of 3 • Pick a paper"
        backTo={`/dashboard/${exam}/past-questions/${subject}`}
        backLabel="Back to Years"
      />

      <div className="m-container" style={{ display: "grid", gap: "16px" }}>
        <div>
          <span className="m-badge m-badge-blue" style={{ marginBottom: "6px" }}>
            {exam.toUpperCase()} {year}
          </span>
          <h2 className="m-h2" style={{ marginBottom: "4px" }}>
            Select a paper to practice
          </h2>
          <p className="m-support">
            Work through questions in order and check your score at the end.
          </p>
        </div>

        {loading ? (
          <MobileLoadingState message="Loading exam papers..." />
        ) : error ? (
          <MobileErrorState message={error} onRetry={fetchPapers} />
        ) : papers.length === 0 ? (
          <MobileEmptyState
            title="No papers found for this year"
            message={`No papers have been added for ${subjectName} in ${year} yet.`}
          />
        ) : (
          <div style={{ display: "grid", gap: "12px" }}>
            {papers.map((paper) => {
              const isAvailable = ["authorized", "licensed", "public_domain"].includes(
                paper.license_status
              );

              return (
                <article key={paper.id} className="m-card" style={{ display: "grid", gap: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span className={`m-badge ${isAvailable ? "m-badge-green" : "m-badge-amber"}`}>
                      {isAvailable ? "Ready to Practice" : "Coming Soon"}
                    </span>
                    {paper.paper_type ? (
                      <span className="m-badge m-badge-slate">
                        {paper.paper_type.charAt(0).toUpperCase() + paper.paper_type.slice(1)}
                      </span>
                    ) : null}
                  </div>

                  <div>
                    <h3 className="m-h3" style={{ color: "#0B2144", marginBottom: "4px" }}>
                      {paper.paper_title}
                    </h3>
                    {(paper.session || paper.paper_code) && (
                      <p className="m-support">
                        {[paper.session, paper.paper_code].filter(Boolean).join(" • ")}
                      </p>
                    )}
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "8px",
                      background: "#F8FAFC",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: "1px solid #E2E8F0",
                    }}
                  >
                    <div>
                      <span className="m-support" style={{ display: "block", fontSize: "11px" }}>QUESTIONS</span>
                      <strong style={{ color: "#0B2144", fontSize: "15px" }}>
                        {paper.total_questions || "Standard"}
                      </strong>
                    </div>
                    <div>
                      <span className="m-support" style={{ display: "block", fontSize: "11px" }}>TIME GUIDE</span>
                      <strong style={{ color: "#0B2144", fontSize: "15px" }}>
                        {paper.duration_minutes ? `${paper.duration_minutes} mins` : "Self-paced"}
                      </strong>
                    </div>
                  </div>

                  {isAvailable ? (
                    <Link
                      to={`/dashboard/${exam}/past-questions/${subject}/${year}/${paper.id}`}
                      className="m-btn m-btn-primary m-btn-full"
                    >
                      Start This Paper →
                    </Link>
                  ) : (
                    <div className="m-alert m-alert-info" style={{ textAlign: "center" }}>
                      This paper is still being prepared and will open soon.
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
