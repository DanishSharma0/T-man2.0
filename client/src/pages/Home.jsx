import React from 'react'
import { Link } from 'react-router-dom'

export default function Home(){
  const [visibleQuotes, setVisibleQuotes] = React.useState({})
  const [visibleSections, setVisibleSections] = React.useState({})
  const [user, setUser] = React.useState(null)
  const [showUserDropdown, setShowUserDropdown] = React.useState(false)

  React.useEffect(()=>{
    const userData = localStorage.getItem('tman_user')
    if(userData) {
      setUser(JSON.parse(userData))
    }
  }, [])

  React.useEffect(() => {
    const observerOptions = {
      threshold: 0.2,
      rootMargin: '0px'
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          if (entry.target.classList.contains('quote-card')) {
            setVisibleQuotes(prev => ({...prev, [entry.target.id]: true}))
          } else {
            setVisibleSections(prev => ({...prev, [entry.target.id]: true}))
          }
        }
      })
    }, observerOptions)

    const quoteElements = document.querySelectorAll('.quote-card')
    const sectionElements = document.querySelectorAll('.scroll-animate')
    
    quoteElements.forEach(el => observer.observe(el))
    sectionElements.forEach(el => observer.observe(el))

    return () => {
      quoteElements.forEach(el => observer.unobserve(el))
      sectionElements.forEach(el => observer.unobserve(el))
    }
  }, [])

  return (
    <div>
      <nav className="navbar">
        <div className="navbar-container">
          <div className="navbar-brand">T-MAN</div>
          <div className="navbar-center">
            <a href="#features" className="navbar-link">Features</a>
            <a href="#tasks" className="navbar-link">Tasks</a>
            <a href="#collaboration" className="navbar-link">Collaboration</a>
            <a href="#analytics" className="navbar-link">Analytics</a>
          </div>
          <div className="navbar-right">
            {user ? (
              <div style={{display:'flex',alignItems:'center',gap:12,position:'relative'}}>
                <div 
                  onClick={()=>setShowUserDropdown(!showUserDropdown)}
                  style={{
                    cursor:'pointer',
                    display:'flex',
                    alignItems:'center',
                    gap:8,
                    padding:'6px 12px',
                    borderRadius:8,
                    background:'rgba(59,130,246,0.1)',
                    border:'1px solid rgba(59,130,246,0.3)',
                    transition:'all 0.3s ease'
                  }}
                  onMouseEnter={e=>e.target.style.background='rgba(59,130,246,0.15)'}
                  onMouseLeave={e=>e.target.style.background='rgba(59,130,246,0.1)'}
                >
                  <div style={{width:28,height:28,borderRadius:14,background:'linear-gradient(135deg, #3b82f6, #2563eb)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700}}>
                    {(user.name || user.email||'U')[0].toUpperCase()}
                  </div>
                  <div style={{display:'flex',flexDirection:'column',fontSize:13}}>
                    <span style={{fontWeight:600}}>{user.name || user.email?.split('@')[0]}</span>
                  </div>
                </div>
                {showUserDropdown && (
                  <div style={{
                    position:'absolute',
                    right:0,
                    top:'100%',
                    marginTop:4,
                    background:'linear-gradient(135deg, rgba(26,26,26,0.95), rgba(15,15,15,0.9))',
                    border:'1px solid rgba(59,130,246,0.2)',
                    borderRadius:10,
                    padding:8,
                    minWidth:160,
                    backdropFilter:'blur(10px)',
                    boxShadow:'0 10px 30px rgba(0,0,0,0.5)',
                    zIndex:1000
                  }}>
                    <Link to="/dashboard" style={{display:'block',padding:'8px 12px',borderRadius:6,marginBottom:4,color:'#f0f0f0',textDecoration:'none',fontSize:13,background:'rgba(59,130,246,0.1)',cursor:'pointer',transition:'all 0.2s'}}>
                      Dashboard
                    </Link>
                    <button 
                      onClick={()=>{
                        localStorage.removeItem('tman_token')
                        localStorage.removeItem('tman_user')
                        setUser(null)
                        setShowUserDropdown(false)
                      }}
                      style={{
                        width:'100%',
                        padding:'8px 12px',
                        borderRadius:6,
                        border:'1px solid rgba(239,68,68,0.3)',
                        background:'rgba(239,68,68,0.1)',
                        color:'#ef4444',
                        fontSize:13,
                        fontWeight:500,
                        cursor:'pointer',
                        transition:'all 0.2s',
                        hover:{background:'rgba(239,68,68,0.15)'}
                      }}
                      onMouseEnter={e=>e.target.style.background='rgba(239,68,68,0.15)'}
                      onMouseLeave={e=>e.target.style.background='rgba(239,68,68,0.1)'}
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" className="navbar-link">Login</Link>
                <Link to="/signup" className="navbar-btn">Sign Up</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Banner Navbar */}
      <div className="banner-navbar">
        <div className="banner-container">
          <div className="search-wrapper">
            <input 
              type="text" 
              placeholder="Search projects, tasks..." 
              className="banner-search"
            />
            <span className="search-icon">🔍</span>
          </div>
          <div className="banner-actions">
            <button className="banner-btn ask-ai">
              <span className="ai-icon">✨</span> Ask AI
            </button>
            <button className="banner-btn premium-btn">
              <span className="crown-icon">👑</span> Premium
            </button>
          </div>
        </div>
      </div>

      <div className="container">
        {/* Enhanced Hero Section */}
        <div className="hero-box">
          <div className="hero-content animate-slide-in-left">
            <div style={{maxWidth:560}}>
              <h1 style={{fontSize:48,margin:0,fontWeight:700,lineHeight:1.2,background:'linear-gradient(135deg, #ffffff, #3b82f6)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text'}}>Manage Projects Smarter</h1>
              <p style={{color:'var(--muted)',marginBottom:24,fontSize:16,lineHeight:1.6}}>Boost productivity, organize tasks, and collaborate seamlessly with your team. All in one powerful platform.</p>
              <div style={{display:'flex',gap:12}}>
                <Link to="/login" className="cta cta-primary">Get Started</Link>
                <a href="#learn" className="cta cta-secondary" style={{color:'#3b82f6',border:'1px solid #3b82f6',background:'transparent'}}>Learn More</a>
              </div>
            </div>
          </div>
          <div className="hero-image animate-slide-in-right">
            <img src="/hero-image.jpg.jpg" alt="Project Management" style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'16px'}} />
          </div>
        </div>

        {/* Core Features Section */}
        <section id="features-section" className={`features-grid scroll-animate ${visibleSections['features-section'] ? 'in-view' : ''}`}>
          <div className="feature-card animate-fade-in-up">
            <div className="feature-icon">📋</div>
            <h3>Task Management</h3>
            <p className="muted">Create, assign, prioritize, and track projects with intuitive task boards.</p>
          </div>
          <div className="feature-card animate-fade-in-up" style={{animationDelay:'0.1s'}}>
            <div className="feature-icon">👥</div>
            <h3>Team Collaboration</h3>
            <p className="muted">Share updates, comments, and real-time notifications with your team.</p>
          </div>
          <div className="feature-card animate-fade-in-up" style={{animationDelay:'0.2s'}}>
            <div className="feature-icon">📊</div>
            <h3>Dashboard Analytics</h3>
            <p className="muted">Track progress with powerful insights and real-time project metrics.</p>
          </div>
        </section>

        {/* New Benefits Section */}
        <section id="benefits-section" className={`benefits-section scroll-animate ${visibleSections['benefits-section'] ? 'in-view' : ''}`}>
          <div className="benefits-content animate-slide-in-left">
            <h2 style={{fontSize:36,marginBottom:20}}>Streamline Your Workflow</h2>
            <div className="benefit-list">
              <div className="benefit-item">
                <span className="benefit-check">✓</span>
                <div>
                  <h4>Drag & Drop Interface</h4>
                  <p className="muted">Organize tasks effortlessly with our intuitive drag-and-drop boards</p>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-check">✓</span>
                <div>
                  <h4>Real-time Updates</h4>
                  <p className="muted">See project changes instantly across your entire team</p>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-check">✓</span>
                <div>
                  <h4>Custom Workflows</h4>
                  <p className="muted">Create workflows that match your team's unique process</p>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-check">✓</span>
                <div>
                  <h4>Team Integration</h4>
                  <p className="muted">Connect with your favorite tools and services</p>
                </div>
              </div>
            </div>
          </div>
          <div className="benefits-image animate-slide-in-right" style={{animationDelay:'0.2s'}}></div>
        </section>

        {/* Call to Action Section */}
        <section id="cta-section" className={`cta-section scroll-animate ${visibleSections['cta-section'] ? 'in-view' : ''}`}>
          <div className="cta-content animate-zoom-in">
            <h2>Ready to Transform Your Project Management?</h2>
            <p>Join thousands of teams that trust T-MAN for smart project management.</p>
            <div style={{display:'flex',gap:12,justifyContent:'center',marginTop:28}}>
              <Link to="/signup" className="cta cta-large">Start Free Trial</Link>
              <a href="#contact" className="cta cta-outline">Schedule Demo</a>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section id="stats-section" className={`stats-section scroll-animate ${visibleSections['stats-section'] ? 'in-view' : ''}`}>
          <h2 style={{textAlign:'center',marginBottom:40}}>Trusted by Teams Worldwide</h2>
          <div className={`stats-grid ${visibleSections['stats-section'] ? 'in-view' : ''}`}>
            <div className="stat-card animate-count-up">
              <h3>5,000+</h3>
              <p>Active Teams</p>
            </div>
            <div className="stat-card animate-count-up" style={{animationDelay:'0.1s'}}>
              <h3>50K+</h3>
              <p>Projects Managed</p>
            </div>
            <div className="stat-card animate-count-up" style={{animationDelay:'0.2s'}}>
              <h3>98%</h3>
              <p>User Satisfaction</p>
            </div>
            <div className="stat-card animate-count-up" style={{animationDelay:'0.3s'}}>
              <h3>24/7</h3>
              <p>Support</p>
            </div>
          </div>
        </section>

        {/* Motivational Quotes Section */}
        <section id="quotes-section" className={`quotes-section scroll-animate ${visibleSections['quotes-section'] ? 'in-view' : ''}`}>
          <h2 style={{textAlign:'center',marginBottom:50,fontSize:36}}>Project Management Wisdom</h2>
          <div className="quotes-grid">
            <div id="quote1" className={`quote-card ${visibleQuotes.quote1 ? 'in-view' : ''}`}>
              <div className="quote-icon">💡</div>
              <p className="quote-text">"Success is not about bigger challenges, it's about smarter project execution"</p>
              <span className="quote-author">— T-MAN Philosophy</span>
            </div>

            <div id="quote2" className={`quote-card ${visibleQuotes.quote2 ? 'in-view' : ''}`}>
              <div className="quote-icon">🚀</div>
              <p className="quote-text">"Every project completed on time is a victory worth celebrating"</p>
              <span className="quote-author">— Project Leaders</span>
            </div>

            <div id="quote3" className={`quote-card ${visibleQuotes.quote3 ? 'in-view' : ''}`}>
              <div className="quote-icon">👥</div>
              <p className="quote-text">"Great teams don't manage projects, they create masterpieces together"</p>
              <span className="quote-author">— Team Collaboration</span>
            </div>

            <div id="quote4" className={`quote-card ${visibleQuotes.quote4 ? 'in-view' : ''}`}>
              <div className="quote-icon">⚡</div>
              <p className="quote-text">"Faster delivery, better quality, happier customers—that's our mission"</p>
              <span className="quote-author">— T-MAN Promise</span>
            </div>

            <div id="quote5" className={`quote-card ${visibleQuotes.quote5 ? 'in-view' : ''}`}>
              <div className="quote-icon">🎯</div>
              <p className="quote-text">"Without a clear plan, even the brightest ideas fade away into chaos"</p>
              <span className="quote-author">— Strategic Thinking</span>
            </div>

            <div id="quote6" className={`quote-card ${visibleQuotes.quote6 ? 'in-view' : ''}`}>
              <div className="quote-icon">💎</div>
              <p className="quote-text">"The best project managers don't just manage—they inspire and empower"</p>
              <span className="quote-author">— Leadership Values</span>
            </div>

            <div id="quote7" className={`quote-card ${visibleQuotes.quote7 ? 'in-view' : ''}`}>
              <div className="quote-icon">🌟</div>
              <p className="quote-text">"Innovation happens when teams communicate, trust, and collaborate seamlessly"</p>
              <span className="quote-author">— Modern Management</span>
            </div>

            <div id="quote8" className={`quote-card ${visibleQuotes.quote8 ? 'in-view' : ''}`}>
              <div className="quote-icon">🏆</div>
              <p className="quote-text">"Your project's success is a reflection of your team's commitment and vision"</p>
              <span className="quote-author">— Excellence Mindset</span>
            </div>
          </div>
        </section>

        <footer style={{marginTop:60,padding:40,textAlign:'center',borderTop:'1px solid rgba(255,255,255,0.1)',color:'var(--muted)'}}>
          <p style={{marginBottom:12}}>© 2026 T-MAN • Smart Project Management for Modern Teams</p>
          <p style={{fontSize:13}}>Built by HUNTER | Designed with 💙 for Productivity</p>
        </footer>
      </div>
    </div>
  )
}
