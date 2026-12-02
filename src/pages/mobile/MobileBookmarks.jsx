import { useState, useEffect, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { getUserIdentifier } from "../../utils/userScope";
import MobileHeader from "../../components/mobile/MobileHeader";
import { MobileConfirmSheet } from "../../components/mobile/MobileSheet";
import {
  MobileLoadingState,
  MobileErrorState,
  MobileEmptyState,
} from "../../components/mobile/MobileStatusCard";

export default function MobileBookmarks() {
  const { exam = "waec", subject = "" } = useParams();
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
        throw new Error("Could not load saved items");
      }
      setBookmarks(data.filter((b) => b.exam === exam && b.subject === subject));
    } catch (err) {
      console.error("Error fetching bookmarks:", err);
      setError(
        "We could not load your saved bookmarks right now. Please check your internet connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, [exam, subject]);

  useEffect(() => {
    loadBookmarks();
  }, [loadBookmarks]);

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

  return (
    <main className="m-shell m-shell-with-nav">
      <MobileHeader
        title="Saved Bookmarks"
        subtitle={`${bookmarks.length} saved lesson${bookmarks.length === 1 ? "" : "s"}`}
        backTo={`/dashboard/${exam}/subjects/${subject}`}
        backLabel="Back to Subject"
      />

      <div className="m-container" style={{ display: "grid", gap: "16px" }}>
        {loading ? (
          <MobileLoadingState message="Loading saved lessons..." />
        ) : error ? (
          <MobileErrorState message={error} onRetry={loadBookmarks} />
        ) : bookmarks.length === 0 ? (
          <MobileEmptyState
            title="No saved bookmarks yet"
            message="You haven't saved anything yet. Bookmark a lesson while studying to find it quickly here later."
            action={
              <Link
                to={`/dashboard/${exam}/subjects/${subject}/learn`}
                className="m-btn m-btn-primary m-btn-full"
              >
                Explore Subject Topics
              </Link>
            }
          />
        ) : (
          <div style={{ display: "grid", gap: "12px" }}>
            {bookmarks.map((bookmark, idx) => (
              <article key={bookmark.lesson_id || idx} className="m-card" style={{ display: "grid", gap: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
                  <span className="m-badge m-badge-blue">{bookmark.topic_title}</span>
                  <button
                    type="button"
                    onClick={() => setBookmarkToDelete(bookmark)}
                    className="m-icon-btn"
                    style={{ color: "#DC2626", borderColor: "#FECACA" }}
                    aria-label={`Remove ${bookmark.title} from bookmarks`}
                  >
                    ✕
                  </button>
                </div>

                <div>
                  <h2 className="m-h3" style={{ color: "#0B2144", marginBottom: "4px" }}>
                    {bookmark.title}
                  </h2>
                  <p className="m-support">
                    Saved on {new Date(bookmark.created_at).toLocaleDateString()}
                  </p>
                </div>

                <Link
                  to={`/dashboard/${exam}/subjects/${subject}/learn/${bookmark.topic_id}/lesson/${bookmark.lesson_id}`}
                  className="m-btn m-btn-primary m-btn-sm m-btn-full"
                >
                  Open Lesson →
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>

      <MobileConfirmSheet
        open={Boolean(bookmarkToDelete)}
        onClose={() => setBookmarkToDelete(null)}
        onConfirm={() => {
          if (bookmarkToDelete) removeBookmark(bookmarkToDelete.lesson_id);
        }}
        title="Remove Bookmark?"
        message={`Remove "${bookmarkToDelete?.title || "this lesson"}" from your saved list?`}
        confirmLabel="Yes, Remove"
        cancelLabel="Keep It"
        danger
      />
    </main>
  );
}
