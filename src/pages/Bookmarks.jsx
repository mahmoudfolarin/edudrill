import { useState, useEffect, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import useMobile from "../hooks/useMobile";
import MobileBookmarks from "./mobile/MobileBookmarks";
import DesktopShell from "../components/desktop/DesktopShell";
import { DesktopConfirmModal } from "../components/desktop/DesktopDialogs";
import {
  DesktopLoadingCard,
  DesktopErrorCard,
  DesktopEmptyCard,
} from "../components/desktop/DesktopStatusStates";
import { getUserIdentifier } from "../utils/userScope";

export default function Bookmarks() {
  const { isMobile } = useMobile();
  const { exam = "waec", subject } = useParams();
  const activeExam = exam.toLowerCase();

  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bookmarkToDelete, setBookmarkToDelete] = useState(null);

  const loadBookmarks = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const userId = getUserIdentifier();
      const res = await fetch(`/api/user/bookmarks?userId=${encodeURIComponent(userId)}`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data)) {
        throw new Error("Could not load bookmarks");
      }
      const filtered = data.filter(
        (b) => b.exam === activeExam && (!subject || b.subject === subject)
      );
      setBookmarks(filtered);
    } catch (err) {
      console.error("Error fetching bookmarks:", err);
      setError("We could not load your saved bookmarks right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [activeExam, subject]);

  useEffect(() => {
    if (!isMobile) {
      loadBookmarks();
    }
  }, [isMobile, loadBookmarks]);

  const removeBookmark = async (lessonId) => {
    try {
      const userId = getUserIdentifier();
      await fetch(
        `/api/user/bookmarks/${lessonId}?userId=${encodeURIComponent(userId)}`,
        { method: "DELETE" }
      );
      setBookmarks((prev) => prev.filter((b) => b.lesson_id !== lessonId));
    } catch (err) {
      console.error("Error deleting bookmark:", err);
    }
  };

  if (isMobile) {
    return <MobileBookmarks />;
  }

  const subjectLabel = subject
    ? subject
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
    : "All Subjects";

  const breadcrumbs = subject
    ? [
      { label: "Dashboard", to: `/dashboard/${activeExam}` },
      { label: "Subjects", to: `/dashboard/${activeExam}/subjects` },
      { label: subjectLabel, to: `/dashboard/${activeExam}/subjects/${subject}` },
      { label: "Bookmarks" },
    ]
    : [
      { label: "Dashboard", to: `/dashboard/${activeExam}` },
      { label: "Bookmarks" },
    ];

  return (
    <DesktopShell
      exam={activeExam}
      title={subject ? `${subjectLabel} Bookmarks` : "Saved Bookmarks"}
      activeSection="bookmarks"
      breadcrumbs={breadcrumbs}
      headerActions={
        <Link
          to={
            subject
              ? `/dashboard/${activeExam}/subjects/${subject}/learn`
              : `/dashboard/${activeExam}/subjects`
          }
          className="d-btn d-btn-primary d-btn-sm"
        >
          Browse Lessons →
        </Link>
      }
    >
      <div style={{ display: "grid", gap: "20px" }}>
        <div>
          <h2 className="d-h1" style={{ marginBottom: "6px" }}>
            Saved Bookmarks
          </h2>
          <p className="d-body">
            Review lessons and study topics you saved for {subjectLabel}.
          </p>
        </div>

        {loading && (
          <DesktopLoadingCard
            title="Loading saved bookmarks..."
            message="Fetching the lessons and materials you bookmarked."
          />
        )}

        {!loading && error && (
          <DesktopErrorCard message={error} onRetry={loadBookmarks} />
        )}

        {!loading && !error && bookmarks.length === 0 && (
          <DesktopEmptyCard
            title="You haven't saved any lessons or questions yet."
            message="Use the bookmark option while studying lessons to save important materials and return here quickly later."
            action={
              <Link
                to={
                  subject
                    ? `/dashboard/${activeExam}/subjects/${subject}/learn`
                    : `/dashboard/${activeExam}/subjects`
                }
                className="d-btn d-btn-primary"
              >
                Start Learning a Subject →
              </Link>
            }
          />
        )}

        {!loading && !error && bookmarks.length > 0 && (
          <div className="d-grid-3">
            {bookmarks.map((bookmark, idx) => {
              const targetSubject = bookmark.subject || subject || "general";
              return (
                <article
                  key={bookmark.lesson_id || idx}
                  className="d-card"
                  style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "14px" }}
                >
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px", flexWrap: "wrap" }}>
                      <span className="d-badge d-badge-blue">
                        {bookmark.subject_name || targetSubject.replace(/-/g, " ")}
                      </span>
                      <span className="d-support" style={{ fontSize: "12px" }}>
                        Saved {new Date(bookmark.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    {bookmark.topic_title && (
                      <div className="d-support" style={{ fontWeight: 700, color: "#475569", marginBottom: "4px" }}>
                        Topic: {bookmark.topic_title}
                      </div>
                    )}

                    <h3 className="d-h3">{bookmark.title}</h3>
                  </div>

                  <div style={{ display: "flex", gap: "10px" }}>
                    <Link
                      to={`/dashboard/${activeExam}/subjects/${targetSubject}/learn/${bookmark.topic_id}/lesson/${bookmark.lesson_id}`}
                      className="d-btn d-btn-primary d-btn-sm"
                      style={{ flex: 1 }}
                    >
                      Open Lesson →
                    </Link>
                    <button
                      type="button"
                      onClick={() => setBookmarkToDelete(bookmark)}
                      className="d-btn d-btn-danger-outline d-btn-sm"
                      aria-label={`Remove ${bookmark.title} from bookmarks`}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <DesktopConfirmModal
        open={Boolean(bookmarkToDelete)}
        onClose={() => setBookmarkToDelete(null)}
        onConfirm={() => {
          if (bookmarkToDelete) removeBookmark(bookmarkToDelete.lesson_id);
        }}
        title="Remove Saved Bookmark?"
        message={`Are you sure you want to remove "${bookmarkToDelete?.title || "this lesson"}" from your bookmarks?`}
        confirmLabel="Yes, Remove"
        cancelLabel="Keep Bookmark"
        danger
      />
    </DesktopShell>
  );
}
