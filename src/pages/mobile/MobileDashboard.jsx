import { Link, useParams } from "react-router-dom"
import { useState, useEffect } from "react"
import { getUserIdentifier } from "../../utils/userScope"

function MobileDashboard() {
  const { exam } = useParams()
  const examName = exam.toUpperCase()

  const [performances, setPerformances] = useState([]);
  const [bookmarksCount, setBookmarksCount] = useState(0);

  useEffect(() => {
    const userId = getUserIdentifier();
    fetch(`/api/user/performance?userId=${encodeURIComponent(userId)}`)
      .then(res => res.json())
      .then(data => {
        const filtered = data.filter(p => p.exam === exam);
        setPerformances(filtered);
      })
      .catch(err => console.error(err));
      
    fetch(`/api/user/bookmarks?userId=${encodeURIComponent(userId)}`)
      .then(res => res.json())
      .then(data => {
        const filtered = data.filter(b => b.exam === exam);
        setBookmarksCount(filtered.length);
      })
      .catch(err => console.error(err));
  }, [exam]);

  const testsCompleted = performances.length;
  const questionsPracticed = performances.reduce((acc, p) => acc + (p.total || 0), 0);
  const topicsLearned = [...new Set(performances.map(p => p.topic_id).filter(Boolean))].length;
  
  const overallPercentage = testsCompleted > 0 
    ? Math.round(performances.reduce((acc, p) => acc + p.percentage, 0) / testsCompleted) 
    : 0;


  const actions = [
    { title: "Classroom", desc: "Open your subjects, lessons and study tools", icon: "book.svg", link: "subjects", color: "#EFF6FF", textColor: "#1E3A8A" },
    { title: "Practice", desc: "Topic-by-topic timed practice", icon: "practice.svg", link: "practice", color: "#EFF6FF", textColor: "#2563EB" },
    { title: "Past Questions", desc: "Verified 20+ years examination papers", icon: "document.svg", link: "past-questions", color: "#F0FDF4", textColor: "#166534" },
    { title: "CBT Tests", desc: "Full timed mock examination simulation", icon: "target.svg", link: "cbt", color: "#FEF2F2", textColor: "#DC2626" },
    { title: "AI Tutor", desc: "Personalized 24/7 intelligent study guide", icon: "robot.svg", link: "ai-tutor", color: "#EFF6FF", textColor: "#1D4ED8" },
    { title: "Performance", desc: "Detailed score analytics & history", icon: "document.svg", link: "performance", color: "#F8FAFC", textColor: "#334155" }
  ];

  const subjects = [
    { title: "General Mathematics", icon: "math.svg", link: "general-mathematics" },
    { title: "English Language", icon: "book.svg", link: "english-language" },
    { title: "Biology", icon: "biology.svg", link: "biology" },
    { title: "Chemistry", icon: "chemistry.svg", link: "chemistry" },
  ];

  return (
    <main style={{ minHeight: '100vh', backgroundColor: '#f8fafc', paddingBottom: '40px' }}>
      
      {/* HEADER */}
      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', borderBottom: '1px solid #f1f5f9' }}>
        <Link to="/exams" style={{ textDecoration: 'none', color: '#64748b', fontSize: '24px', fontWeight: 'bold' }}>
          ←
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <img src="/assets/edudrill_logo.jpg" alt="EduDrill" style={{ width: '28px', height: '28px', borderRadius: '50%' }} />
          <strong style={{ color: '#1e293b', fontSize: '16px' }}>{examName}</strong>
        </div>
        <div style={{ width: '24px' }} /> {/* Spacer for centering */}
      </header>

      {/* WELCOME BANNER */}
      <div style={{ margin: '16px', background: 'linear-gradient(135deg, #123b72 0%, #1e40af 100%)', borderRadius: '24px', padding: '24px', color: 'white', position: 'relative', overflow: 'hidden', boxShadow: '0 10px 20px rgba(30, 64, 175, 0.2)' }}>
        <span style={{ background: 'rgba(255,255,255,0.2)', padding: '4px 8px', borderRadius: '8px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>OVERALL PROGRESS</span>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '16px' }}>
          <div>
            <h1 style={{ fontSize: '36px', margin: 0, fontWeight: '800' }}>{overallPercentage}%</h1>
            <p style={{ margin: '4px 0 0 0', fontSize: '14px', color: '#bfdbfe' }}>Complete</p>
          </div>
          <Link to={`/dashboard/${exam}/subjects`} style={{ background: 'white', color: '#1e40af', padding: '10px 16px', borderRadius: '12px', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}>
            Enter Classroom
          </Link>
        </div>
      </div>

      {/* STATS ROW */}
      <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', padding: '0 16px', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        {[
          { label: "Questions", val: questionsPracticed },
          { label: "Tests", val: testsCompleted },
          { label: "Topics", val: topicsLearned },
          { label: "Bookmarks", val: bookmarksCount }
        ].map(stat => (
          <div key={stat.label} style={{ minWidth: '100px', background: 'white', padding: '16px', borderRadius: '16px', border: '1px solid #e2e8f0', flexShrink: 0 }}>
            <strong style={{ display: 'block', fontSize: '20px', color: '#1e293b' }}>{stat.val}</strong>
            <span style={{ fontSize: '12px', color: '#64748b' }}>{stat.label}</span>
          </div>
        ))}
      </div>

      {/* ACTIONS GRID */}
      <div style={{ padding: '24px 16px' }}>
        <h2 style={{ fontSize: '18px', color: '#1e293b', marginBottom: '16px' }}>Quick Actions</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {actions.map(action => (
            <Link key={action.title} to={`/dashboard/${exam}/${action.link}`} style={{ display: 'flex', alignItems: 'center', background: 'white', padding: '16px', borderRadius: '20px', textDecoration: 'none', border: '1px solid #f1f5f9', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '16px', background: action.color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: '16px', flexShrink: 0 }}>
                <img src={`/assets/icons/${action.icon}`} alt={action.title} style={{ width: '24px', height: '24px' }} />
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: '0 0 4px 0', fontSize: '16px', color: '#1e293b' }}>{action.title}</h3>
                <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>{action.desc}</p>
              </div>
              <div style={{ color: '#cbd5e1', fontSize: '24px' }}>›</div>
            </Link>
          ))}
        </div>
      </div>

      {/* SUBJECTS */}
      <div style={{ padding: '0 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '18px', color: '#1e293b', margin: 0 }}>Your Subjects</h2>
          <Link to={`/dashboard/${exam}/subjects`} style={{ fontSize: '13px', color: '#2563eb', textDecoration: 'none', fontWeight: 'bold' }}>View All</Link>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {subjects.map(sub => (
            <Link key={sub.title} to={`/dashboard/${exam}/subjects/${sub.link}`} style={{ display: 'flex', alignItems: 'center', background: 'white', padding: '16px', borderRadius: '20px', textDecoration: 'none', border: '1px solid #f1f5f9' }}>
              <img src={`/assets/icons/${sub.icon}`} alt={sub.title} style={{ width: '24px', height: '24px', marginRight: '16px' }} />
              <div style={{ flex: 1 }}>
                <strong style={{ display: 'block', fontSize: '15px', color: '#1e293b', marginBottom: '2px' }}>{sub.title}</strong>
                <span style={{ fontSize: '12px', color: '#64748b' }}>Practice & Learn</span>
              </div>
              <div style={{ color: '#cbd5e1', fontSize: '24px' }}>›</div>
            </Link>
          ))}
        </div>
      </div>

    </main>
  )
}

export default MobileDashboard