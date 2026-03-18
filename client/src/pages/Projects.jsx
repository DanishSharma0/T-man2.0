import React, { useEffect, useState } from 'react';
import api, { setToken } from '../services/api';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('tman_token');
    setToken(token);
    const loadProjects = async () => {
      try {
        const r = await api.get('/projects');
        setProjects(r.data);
        setError(null);
      } catch (err) {
        console.error(err);
        setError('Failed to load projects');
      } finally {
        setLoading(false);
      }
    };
    loadProjects();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    if (!name) return;
    try {
      const r = await api.post('/projects', { name });
      setProjects(prev=>[...prev,r.data]);
      setName('');
    } catch (err) {
      console.error(err);
      alert('Failed to create project');
    }
  };

  if (loading) {
    return (
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Topbar />
          <div style={{padding:40,textAlign:'center',color:'#a3a3a3'}}>Loading projects...</div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Topbar />
          <div style={{padding:40,textAlign:'center'}}>
            <div style={{color:'#ef4444',marginBottom:20}}>{error}</div>
            <button onClick={() => window.location.reload()} style={{padding:'8px 16px',background:'#3b82f6',color:'#fff',border:'none',borderRadius:6,cursor:'pointer'}}>Retry</button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="layout">
      <Sidebar />
      <main className="main">
        <Topbar />
        <div style={{marginTop:20}}>
          <h2>Projects</h2>
          <form onSubmit={create} style={{marginBottom:16,display:'flex',gap:8}}>
            <input placeholder="New project" value={name} onChange={e=>setName(e.target.value)} style={{flex:1,padding:'8px 12px',borderRadius:6,border:'1px solid #333',background:'#1a1a1a',color:'#fff'}} />
            <button style={{padding:'8px 16px',background:'#3b82f6',color:'#fff',border:'none',borderRadius:6,cursor:'pointer'}}>Create</button>
          </form>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill, minmax(250px, 1fr))',gap:16}}>
            {projects.map(p=> (
              <div key={p._id} className="card" style={{padding:16}}>
                <h3 style={{margin:'0 0 8px 0'}}>{p.name}</h3>
                {p.status && <span style={{display:'inline-block',padding:'4px 8px',background:p.status===('Active')?'rgba(16,185,129,0.2)':'rgba(107,114,128,0.2)',color:p.status===('Active')?'#10b981':'#9ca3af',borderRadius:4,fontSize:12}}>{p.status}</span>}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}