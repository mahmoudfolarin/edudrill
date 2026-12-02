import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getUserIdentifier } from "../../utils/userScope";

function MobileLesson() {
  const { exam, subject, topicId, lessonId } = useParams();

  const [lesson, setLesson] = useState(null);
  const [topicLessons, setTopicLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const [checkingProgress, setCheckingProgress] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);

  useEffect(() => {
    if (lessonId) {
      const userId = getUserIdentifier();
      fetch(`/api/user/bookmarks?userId=${encodeURIComponent(userId)}`)
        .then(res => res.json())
        .then(data => setIsBookmarked(data.some(b => b.lesson_id === lessonId)))
        .catch(err => console.error("Error fetching bookmarks:", err));
    }
  }, [lessonId]);

  const toggleBookmark = async () => {
    try {
      if (isBookmarked) {
        const userId = getUserIdentifier();
        await fetch(`/api/user/bookmarks/${lessonId}?userId=${encodeURIComponent(userId)}`, { method: 'DELETE' });
        setIsBookmarked(false);
      } else {
        await fetch('/api/user/bookmarks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lesson_id: lessonId,
            topic_id: topicId,
            subject,
            exam,
            title: lesson?.title,
            topic_title: lesson?.topic_title,
            subject_name: lesson?.subject_name,
            user_id: getUserIdentifier()
          })
        });
        setIsBookmarked(true);
      }
    } catch (err) {
      console.error("Error toggling bookmark:", err);
    }
  };

  useEffect(() => {
    async function fetchLesson() {
      try {
        setLoading(true);
        setError("");

        const lessonRes = await fetch(`/api/topics/lessons/${lessonId}`);
        const lessonData = await lessonRes.json();
        if (!lessonRes.ok || !lessonData.success) throw new Error(lessonData.message || "Failed to load lesson");
        
        setLesson(lessonData.lesson);

        const topicRes = await fetch(`/api/topics/${topicId}`);
        const topicData = await topicRes.json();
        if (topicRes.ok && topicData.success) setTopicLessons(topicData.topic.lessons || []);

      } catch (err) {
        console.error(err);
        setError("Unable to load this lesson.");
      } finally {
        setLoading(false);
      }
    }
    fetchLesson();
  }, [lessonId, topicId]);

  useEffect(() => {
    async function fetchProgress() {
      try {
        setCheckingProgress(true);
        const deviceIdentifier = localStorage.getItem("edudrill_device_id");
        if (!deviceIdentifier) return;

        const res = await fetch(`/api/progress/lesson?deviceIdentifier=${encodeURIComponent(deviceIdentifier)}&lessonId=${lessonId}`);
        const data = await res.json();
        if (res.ok && data.success) setCompleted(data.completed === true);
      } catch (err) {
        console.error("Progress error:", err);
      } finally {
        setCheckingProgress(false);
      }
    }
    fetchProgress();
  }, [lessonId]);

  const handleComplete = async () => {
    try {
      setCompleting(true);
      const deviceIdentifier = localStorage.getItem("edudrill_device_id");
      if (!deviceIdentifier) return;

      const res = await fetch("/api/progress/lesson/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceIdentifier, lessonId: Number(lessonId) }),
      });
      const data = await res.json();
      if (res.ok && data.success) setCompleted(true);
    } catch (err) {
      console.error("Completion error:", err);
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <main className="m-shell" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div className="m-card" style={{ textAlign: 'center', maxWidth: '340px' }}>
          <h2 className="m-h2" style={{ marginBottom: '6px' }}>Loading lesson...</h2>
          <p className="m-support">Please wait while we open this lesson for you.</p>
        </div>
      </main>
    );
  }

  if (error || !lesson) {
    return (
      <main className="m-shell" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div className="m-card" style={{ textAlign: 'center', maxWidth: '360px', display: 'grid', gap: '12px' }}>
          <h2 className="m-h2" style={{ color: '#991b1b' }}>Lesson unavailable</h2>
          <p className="m-body">We could not load this lesson right now. Please check your internet connection and try again.</p>
          <Link to={`/dashboard/${exam}/subjects/${subject}/learn/${topicId}`} className="m-btn m-btn-primary m-btn-full">
            Back to Topic
          </Link>
        </div>
      </main>
    );
  }

  const currentIndex = topicLessons.findIndex(item => item.id === lesson.id);
  const prevLesson = currentIndex > 0 ? topicLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex >= 0 && currentIndex < topicLessons.length - 1 ? topicLessons[currentIndex + 1] : null;

  return (
    <main className="m-shell" style={{ paddingBottom: '48px' }}>
      
      {/* HEADER */}
      <header className="m-header" style={{ flexDirection: 'column', alignItems: 'stretch', padding: 0, gap: 0 }}>
        <div style={{ height: '4px', background: '#e2e8f0', width: '100%' }}>
          <div style={{ height: '100%', width: completed ? '100%' : '50%', background: '#15803d', transition: 'width 0.3s ease' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', minHeight: '52px', gap: '10px' }}>
          <Link to={`/dashboard/${exam}/subjects/${subject}/learn/${topicId}`} className="m-icon-btn" aria-label="Back to topic">
            ←
          </Link>
          <div style={{ fontSize: '15px', fontWeight: '700', color: '#0B2144', textAlign: 'center', flex: 1 }}>
            Lesson {lesson.lesson_order}
          </div>
          <button
            type="button"
            onClick={toggleBookmark}
            className="m-icon-btn"
            aria-label={isBookmarked ? "Remove bookmark" : "Save bookmark"}
            style={{ color: isBookmarked ? '#2563eb' : '#475569', borderColor: isBookmarked ? '#bfdbfe' : '#e2e8f0' }}
          >
            {isBookmarked ? 'Saved' : 'Save'}
          </button>
        </div>
      </header>

      {/* CONTENT */}
      <div className="m-container" style={{ display: 'grid', gap: '18px' }}>
        <div>
          <span className="m-badge m-badge-slate" style={{ marginBottom: '8px' }}>
            {lesson.topic_title}
          </span>
          <h1 className="m-h1">
            {lesson.title}
          </h1>
        </div>

        <article
          className="m-card m-prose"
          dangerouslySetInnerHTML={{ __html: lesson.content || "Content not available." }}
        />

        {/* COMPLETION AREA */}
        <div style={{ background: completed ? '#d1fae5' : '#123b72', color: completed ? '#065f46' : 'white', borderRadius: '16px', padding: '24px', marginTop: '32px', textAlign: 'center', transition: 'all 0.3s ease' }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>{completed ? "🏆" : "🎯"}</div>
          <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '800' }}>
            {completed ? "Lesson Completed!" : "Finished Reading?"}
          </h3>
          <p style={{ margin: '0 0 16px 0', fontSize: '14px', opacity: 0.9 }}>
            {completed ? "Great work! You can move on to the next one." : "Mark this lesson as complete to track your progress."}
          </p>
          
          {!completed && (
            <button 
              onClick={handleComplete}
              disabled={completing || checkingProgress}
              style={{ background: 'white', color: '#123b72', border: 'none', padding: '12px 24px', borderRadius: '24px', fontWeight: '800', fontSize: '14px', width: '100%', opacity: (completing || checkingProgress) ? 0.7 : 1 }}
            >
              {completing ? "Saving..." : checkingProgress ? "Checking..." : "Mark as Complete"}
            </button>
          )}
        </div>

        {/* NAVIGATION */}
        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          {prevLesson && (
            <Link to={`/dashboard/${exam}/subjects/${subject}/learn/${topicId}/lesson/${prevLesson.id}`} style={{ flex: 1, background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', textDecoration: 'none', textAlign: 'center', display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>← Previous</span>
              <strong style={{ fontSize: '14px', color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{prevLesson.title}</strong>
            </Link>
          )}
          {nextLesson ? (
            <Link to={`/dashboard/${exam}/subjects/${subject}/learn/${topicId}/lesson/${nextLesson.id}`} style={{ flex: 1, background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '12px', padding: '16px', textDecoration: 'none', textAlign: 'center', display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '12px', color: '#0ea5e9', marginBottom: '4px' }}>Next →</span>
              <strong style={{ fontSize: '14px', color: '#0369a1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nextLesson.title}</strong>
            </Link>
          ) : (
            <Link to={`/dashboard/${exam}/subjects/${subject}/learn/${topicId}`} style={{ flex: 1, background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '12px', padding: '16px', textDecoration: 'none', textAlign: 'center', display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '12px', color: '#0ea5e9', marginBottom: '4px' }}>Topic Complete</span>
              <strong style={{ fontSize: '14px', color: '#0369a1' }}>Back to Topic</strong>
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}

export default MobileLesson;
