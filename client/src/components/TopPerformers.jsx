import React from 'react';

export default function TopPerformers({ assignees }) {
  // Handle empty or undefined data
  if (!assignees || assignees.length === 0) {
    return (
      <div className="card" style={{padding:24,minWidth:260,background:'linear-gradient(135deg,#181c2f 60%,#232946 100%)',boxShadow:'0 4px 24px #0002'}}>
        <h3 style={{margin:0,marginBottom:16,fontWeight:700,letterSpacing:0.5,color:'#fff'}}>Top Performers</h3>
        <div style={{color:'var(--muted)',fontSize:14,textAlign:'center',padding:'20px 0'}}>No data available</div>
      </div>
    );
  }

  // Sort by completed tasks (or tasks if structure is different), then by name
  const sorted = [...assignees].sort((a, b) => {
    const aCompleted = a.completed || a.tasks || 0;
    const bCompleted = b.completed || b.tasks || 0;
    return bCompleted - aCompleted;
  });

  return (
    <div className="card" style={{padding:24,minWidth:260,background:'linear-gradient(135deg,#181c2f 60%,#232946 100%)',boxShadow:'0 4px 24px #0002'}}>
      <h3 style={{margin:0,marginBottom:16,fontWeight:700,letterSpacing:0.5,color:'#fff'}}>Top Performers</h3>
      <ol style={{listStyle:'none',padding:0,margin:0}}>
        {sorted.slice(0,5).map((a,idx) => {
          const name = a.assignee?.name || a.name || 'Unknown';
          const completed = a.completed || a.tasks || 0;
          return (
            <li key={a._id || a.assignee?.id || idx} style={{display:'flex',alignItems:'center',gap:10,marginBottom:10,padding:'8px',borderRadius:6,background:'rgba(255,255,255,0.02)'}}>
              <span style={{fontWeight:700,fontSize:18,color:'#3b82f6',width:24,display:'inline-block',textAlign:'center'}}>{idx+1}</span>
              <span style={{fontWeight:600,color:'#fff',flex:1}}>{name}</span>
              <span style={{color:'#10b981',fontWeight:600,fontSize:15}}>{completed} ✓</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
