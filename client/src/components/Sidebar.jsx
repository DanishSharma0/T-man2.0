
import React, { useRef, useState, useContext, useEffect } from 'react'
import { AuthContext } from '../context/AuthContext'
import { ViewContext } from '../context/ViewContext'

export default function Sidebar() {

  const { user } = useContext(AuthContext);
  const { currentView, setCurrentView } = useContext(ViewContext);
  // legacy local profile pic (fallback if user.avatar is missing)
  const [profilePic, setProfilePic] = useState(() => {
    return localStorage.getItem('tman_profile_pic') || '';
  });
  const [imgError, setImgError] = useState(false);
  const fileInputRef = useRef();

  // if auth user has avatar, clear local picture
  useEffect(() => {
    if (user && user.avatar) {
      setProfilePic('');
      setImgError(false);
      localStorage.removeItem('tman_profile_pic');
    }
  }, [user]);

  // Limit image size to 300KB
  const MAX_IMG_SIZE = 300 * 1024;

  const handlePicChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > MAX_IMG_SIZE) {
        alert('Image too large! Please select an image under 300KB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        setProfilePic(ev.target.result);
        setImgError(false);
        localStorage.setItem('tman_profile_pic', ev.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePicClick = () => {
    fileInputRef.current.click();
  };

  const handleImgError = () => {
    setImgError(true);
    setProfilePic('');
    localStorage.removeItem('tman_profile_pic');
  };

  return (
    <aside className="sidebar">
      <div>
        <div className="brand">T-MAN</div>
        <div style={{textAlign:'center',marginBottom:28}}>
          <div style={{position:'relative',display:'inline-block',cursor:'pointer'}} onClick={handlePicClick}>
            <img
              src={
                user?.avatar || (!imgError && profilePic)
                  ? user?.avatar || profilePic
                  : "https://api.dicebear.com/7.x/identicon/svg?seed=pep"
              }
              alt="avatar"
              style={{width:70,height:70,borderRadius:'50%',marginBottom:10,border:'2.5px solid #3b82f6',objectFit:'cover',transition:'box-shadow 0.3s',boxShadow:'0 0 0 0 #3b82f6'}}
              className="profile-pic"
              onMouseOver={e => e.currentTarget.style.boxShadow = '0 0 16px 2px #3b82f6'}
              onMouseOut={e => e.currentTarget.style.boxShadow = '0 0 0 0 #3b82f6'}
              onError={handleImgError}
            />
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              style={{display:'none'}}
              onChange={handlePicChange}
            />
            <span style={{position:'absolute',bottom:6,right:6,background:'#3b82f6',color:'#fff',borderRadius:'50%',padding:2,fontSize:14,border:'2px solid #1a1a2e'}}>✏️</span>
          </div>
          <div style={{color:'#fff',fontWeight:'600',fontSize:'14px',marginBottom:2}}>{user?.name || 'Demo User'}</div>
          <div style={{color:'#8b8db3',fontSize:12,fontWeight:500}}>{user?.role || ''}</div>
        </div>
        <nav style={{display:'flex',flexDirection:'column',gap:2}}>
          <button 
            className={"navitem" + (currentView === 'dashboard' ? " active" : "")}
            onClick={() => setCurrentView('dashboard')}
            style={{background:'none',border:'none',cursor:'pointer',textAlign:'left',width:'100%'}}
          >
            <span role="img" aria-label="dashboard">📊</span> Dashboard
          </button>
          <button 
            className={"navitem" + (currentView === 'tasks' ? " active" : "")}
            onClick={() => setCurrentView('tasks')}
            style={{background:'none',border:'none',cursor:'pointer',textAlign:'left',width:'100%'}}
          >
            <span role="img" aria-label="tasks">📝</span> Tasks
          </button>
          <button 
            className={"navitem" + (currentView === 'projects' ? " active" : "")}
            onClick={() => setCurrentView('projects')}
            style={{background:'none',border:'none',cursor:'pointer',textAlign:'left',width:'100%'}}
          >
            <span role="img" aria-label="projects">📁</span> Projects
          </button>
          <button 
            className={"navitem" + (currentView === 'kanban' ? " active" : "")}
            onClick={() => setCurrentView('kanban')}
            style={{background:'none',border:'none',cursor:'pointer',textAlign:'left',width:'100%'}}
          >
            <span role="img" aria-label="board">🗂️</span> Board
          </button>
          <button 
            className={"navitem" + (currentView === 'activity' ? " active" : "")}
            onClick={() => setCurrentView('activity')}
            style={{background:'none',border:'none',cursor:'pointer',textAlign:'left',width:'100%'}}
          >
            <span role="img" aria-label="activity">📜</span> Activity
          </button>
          <button 
            className={"navitem" + (currentView === 'profile' ? " active" : "")}
            onClick={() => setCurrentView('profile')}
            style={{background:'none',border:'none',cursor:'pointer',textAlign:'left',width:'100%'}}
          >
            <span role="img" aria-label="profile">👤</span> Profile
          </button>
          <div style={{margin:'20px 0 0 0',borderTop:'1px solid rgba(255,255,255,0.08)',paddingTop:16}}>
            <div style={{color:'#8b8db3',fontSize:12,marginBottom:10,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.5px'}}>Quick Links</div>
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              <a href="#" style={{color:'#a8aacf',fontSize:13,fontWeight:500,padding:'8px 12px',borderRadius:'6px',display:'flex',alignItems:'center',gap:'6px',transition:'all 0.2s'}}>
                <span>⭐</span> Starred
              </a>
              <a href="#" style={{color:'#a8aacf',fontSize:13,fontWeight:500,padding:'8px 12px',borderRadius:'6px',display:'flex',alignItems:'center',gap:'6px',transition:'all 0.2s'}}>
                <span>📅</span> Calendar
              </a>
              <a href="#" style={{color:'#a8aacf',fontSize:13,fontWeight:500,padding:'8px 12px',borderRadius:'6px',display:'flex',alignItems:'center',gap:'6px',transition:'all 0.2s'}}>
                <span>⚙️</span> Settings
              </a>
            </div>
          </div>
        </nav>
      </div>
      <div style={{padding:'16px 0',textAlign:'center',fontSize:12,color:'#52525b'}}>
        <div style={{marginBottom:4,fontSize:11,fontWeight:500}}>🌙 Dark Mode</div>
        <div style={{fontSize:10,color:'#585862'}}>v1.0.0 © 2026</div>
      </div>
    </aside>
  )
}
