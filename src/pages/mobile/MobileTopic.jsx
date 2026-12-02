import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

function MobileTopic() {
  const { exam, subject, topicId } = useParams();

  const [topic, setTopic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedSubtopic, setExpandedSubtopic] = useState(null);

  useEffect(() => {
    async function fetchTopic() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`/api/topics/${topicId}`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load topic");
        }

        setTopic(data.topic);
        // Auto-expand the first subtopic
        if (data.topic.subtopics && data.topic.subtopics.length > 0) {
          setExpandedSubtopic(data.topic.subtopics[0].id);
        }
      } catch (error) {
        console.error("Topic loading error:", error);
        setError("Unable to load this topic. Please make sure the EduDrill server is running.");
      } finally {
        setLoading(false);
      }
    }

    fetchTopic();
  }, [topicId]);

  if (loading) {
    return (
      <main className="m-shell" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div className="m-card" style={{ textAlign: 'center', maxWidth: '340px' }}>
          <h2 className="m-h2" style={{ marginBottom: '6px' }}>Loading topic...</h2>
          <p className="m-support">Please wait while we open this topic.</p>
        </div>
      </main>
    );
  }

  if (error || !topic) {
    return (
      <main className="m-shell" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div className="m-card" style={{ textAlign: 'center', maxWidth: '360px', display: 'grid', gap: '12px' }}>
          <h2 className="m-h2" style={{ color: '#991b1b' }}>Topic unavailable</h2>
          <p className="m-body">We could not load this topic right now. Please check your internet connection and try again.</p>
          <Link to={`/dashboard/${exam}/subjects/${subject}/learn`} className="m-btn m-btn-primary m-btn-full">
            Back to Topics
          </Link>
        </div>
      </main>
    );
  }

  const totalLessons = topic.lessons?.length || 0;
  const totalSubtopics = topic.subtopics?.length || 0;

  return (
    <main className="m-shell m-shell-with-nav">
      <header className="m-header">
        <div className="m-header-left">
          <Link to={`/dashboard/${exam}/subjects/${subject}/learn`} className="m-icon-btn" aria-label="Back to topics">
            ←
          </Link>
          <div className="m-header-title-wrap">
            <h1 className="m-header-title">{topic.title}</h1>
            <p className="m-header-subtitle">{totalSubtopics} subtopics &middot; {totalLessons} lessons</p>
          </div>
        </div>
      </header>

      <div className="m-container" style={{ display: 'grid', gap: '16px' }}>
        <div style={{ background: '#0B2144', color: 'white', padding: '18px', borderRadius: '18px' }}>
          <span className="m-badge" style={{ background: 'rgba(96, 165, 250, 0.22)', color: '#DBEAFE', border: 'none', marginBottom: '8px' }}>
            TOPIC OVERVIEW
          </span>
          <h2 style={{ fontSize: '21px', margin: '0 0 6px 0', fontWeight: '800', color: '#FFFFFF' }}>{topic.title}</h2>
          <p style={{ fontSize: '14px', margin: '0 0 14px 0', color: '#CBD5E1', lineHeight: 1.5 }}>
            {topic.description || "Study this topic carefully, work through the lessons, and test your understanding."}
          </p>
        </div>

        <h2 className="m-h2">Subtopics &amp; Lessons</h2>

        <div style={{ display: 'grid', gap: '12px' }}>
          {topic.subtopics?.map((subtopic, index) => {
            const lessons = topic.lessons?.filter(l => l.subtopic_id === subtopic.id) || [];
            const isExpanded = expandedSubtopic === subtopic.id;

            return (
              <div key={subtopic.id} className="m-card" style={{ padding: 0, overflow: 'hidden' }}>
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedSubtopic(isExpanded ? null : subtopic.id)}
                  style={{
                    width: '100%',
                    border: 'none',
                    padding: '16px',
                    display: 'flex',
                    gap: '12px',
                    alignItems: 'center',
                    textAlign: 'left',
                    background: isExpanded ? '#EFF6FF' : '#FFFFFF',
                    cursor: 'pointer',
                    minHeight: '56px',
                  }}
                >
                  <div style={{ width: '36px', height: '36px', background: isExpanded ? '#2563EB' : '#F1F5F9', color: isExpanded ? 'white' : '#475569', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: '800', flexShrink: 0 }}>
                    {String(index + 1).padStart(2, "0")}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 className="m-h3" style={{ fontSize: '15px', color: '#0B2144' }}>{subtopic.title}</h3>
                    <div className="m-support">{lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}</div>
                  </div>
                  <span aria-hidden="true" style={{ color: '#2563EB', fontSize: '18px', fontWeight: '800', transform: isExpanded ? 'rotate(90deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>
                    ›
                  </span>
                </button>

                {/* Lessons List (Accordion Content) */}
                {isExpanded && (
                  <div style={{ padding: '16px', borderTop: '1px solid #f1f5f9' }}>
                    {lessons.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {lessons.map((lesson) => (
                          <Link
                            key={lesson.id}
                            to={`/dashboard/${exam}/subjects/${subject}/learn/${topicId}/lesson/${lesson.id}`}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#f8fafc', borderRadius: '12px', textDecoration: 'none' }}
                          >
                            <div style={{ width: '32px', height: '32px', background: '#e0f2fe', color: '#0284c7', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', flexShrink: 0 }}>
                              ▶
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: '14px', color: '#334155', fontWeight: '600', marginBottom: '2px', lineHeight: 1.3 }}>{lesson.title}</div>
                              <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: '500' }}>Lesson {lesson.lesson_order}</div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <div style={{ padding: '24px 0', textAlign: 'center', color: '#64748b' }}>
                        <div style={{ fontSize: '24px', marginBottom: '8px' }}>📖</div>
                        <div style={{ fontSize: '14px', fontWeight: '600', color: '#475569' }}>Lessons coming soon</div>
                        <div style={{ fontSize: '12px' }}>Lessons for this subtopic will be added soon.</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      
    </main>
  );
}

export default MobileTopic;
