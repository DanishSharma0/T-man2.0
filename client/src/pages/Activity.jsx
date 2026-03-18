import React, { useEffect, useState } from 'react';
import api from '../services/api';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

export default function Activity() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadActivity = async () => {
      try {
        const r = await api.get('/activity');
        setLogs(r.data);
        setError(null);
      } catch (err) {
        console.error(err);
        setError('Failed to load activity');
      } finally {
        setLoading(false);
      }
    };
    loadActivity();
  }, []);

  if (loading) {
    return (
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Topbar />
          <div style={{padding:40,textAlign:'center',color:'#a3a3a3'}}>Loading activity...</div>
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
          <h2>Activity Log</h2>
          {logs.length === 0 ? (
            <div style={{color:'#a3a3a3',padding:20}}>No recent activity.</div>
          ) : (
            <table style={{width:'100%',borderCollapse:'collapse'}}>
          <thead>
            <tr>
              <th>User</th>
              <th>Action</th>
              <th>Details</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            {logs.map(log => (
              <tr key={log._id} style={{borderBottom:'1px solid rgba(255,255,255,0.1)'}}>
                <td>{log.user?.name || log.user?.email || 'Unknown'}</td>
                <td>{log.action}</td>
                <td style={{fontSize:12}}>{JSON.stringify(log.details)}</td>
                <td>{new Date(log.timestamp).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}