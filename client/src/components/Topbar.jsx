import React, { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { setToken } from '../services/api'
import { ThemeContext } from '../context/ThemeContext'
import { AuthContext } from '../context/AuthContext'

export default function Topbar(){
  const nav = useNavigate()
  const [open, setOpen] = React.useState(false)
  const themeCtx = useContext(ThemeContext);
  const { user, logout: authLogout } = useContext(AuthContext);

  const logout = () => {
    authLogout();
    setToken(null);
    nav('/');
  }

  return (
    <div className="topbar">
      <div style={{display:'flex',alignItems:'center',gap:12}}>
        <input placeholder="Search..." className="input" style={{width:260}} />
      </div>
      <div style={{display:'flex',alignItems:'center',gap:12,position:'relative'}}>
        {/* theme toggle */}
        <button
          onClick={() => themeCtx.toggle()}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--muted)',
            fontSize: 18,
            cursor: 'pointer',
            marginRight: 8
          }}
          title="Toggle dark/light theme"
        >
          {themeCtx?.dark ? '🌞' : '🌙'}
        </button>
        <div 
          onClick={()=>setOpen(!open)} 
          style={{
            cursor:'pointer',
            width:36,
            height:36,
            borderRadius:18,
            background:'linear-gradient(135deg, #3b82f6, #2563eb)',
            display:'flex',
            alignItems:'center',
            justifyContent:'center',
            fontWeight:700,
            fontSize:14,
            color:'#fff',
            transition:'all 0.3s ease',
            border:'2px solid rgba(59,130,246,0.3)'
          }}
          onMouseEnter={e=>{
            e.currentTarget.style.boxShadow='0 4px 12px rgba(59,130,246,0.3)'
            e.currentTarget.style.borderColor='rgba(59,130,246,0.6)'
          }}
          onMouseLeave={e=>{
            e.currentTarget.style.boxShadow='none'
            e.currentTarget.style.borderColor='rgba(59,130,246,0.3)'
          }}
        >
          {(user?.name || user?.email || 'U')[0]?.toUpperCase()}
        </div>
        {open && (
          <div style={{
            position:'absolute',
            right:0,
            top:48,
            background:'linear-gradient(135deg, rgba(26,26,26,0.95), rgba(15,15,15,0.9))',
            padding:12,
            borderRadius:10,
            width:200,
            border:'1px solid rgba(59,130,246,0.2)',
            backdropFilter:'blur(10px)',
            boxShadow:'0 10px 30px rgba(0,0,0,0.5)'
          }}>
            <div style={{color:'var(--muted)',fontSize:12,marginBottom:12,paddingBottom:8,borderBottom:'1px solid rgba(255,255,255,0.05)'}}>
              Signed in as
            </div>
            <div style={{fontWeight:600,fontSize:13,marginBottom:4,color:'#fff'}}>
              {user?.name || user?.email?.split('@')[0] || 'User'}
            </div>
            <div style={{fontSize:11,color:'var(--muted)',marginBottom:12}}>{user?.role}</div>
            <button 
              onClick={logout} 
              className="btn" 
              style={{
                width:'100%',
                padding:8,
                background:'linear-gradient(135deg, rgba(239,68,68,0.2), rgba(239,68,68,0.1))',
                border:'1px solid rgba(239,68,68,0.3)',
                color:'#ef4444'
              }}
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
