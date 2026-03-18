import React from 'react';

export default function CompanyPieChart({ completed, pending, notStarted, total }) {
  const [animate, setAnimate] = React.useState(false);
  
  React.useEffect(() => {
    setAnimate(false);
    const timer = setTimeout(() => setAnimate(true), 100);
    return () => clearTimeout(timer);
  }, [completed, pending, notStarted, total]);

  const circle = 2 * Math.PI * 70;
  const completedPerc = total ? completed / total : 0;
  const pendingPerc = total ? pending / total : 0;
  const notStartedPerc = total ? notStarted / total : 0;

  return (
    <div className="card" style={{padding:32,background:'linear-gradient(135deg,#181c2f 60%,#232946 100%)',boxShadow:'0 4px 24px #0002',display:'flex',flexDirection:'column',alignItems:'center'}}>
      <h3 style={{margin:0,marginBottom:24,fontWeight:700,letterSpacing:0.5,color:'#fff'}}>Task Distribution</h3>
      
      <svg width="200" height="200" viewBox="0 0 160 160" style={{marginBottom:24,filter:'drop-shadow(0 2px 12px rgba(59,130,246,0.2))'}}>
        {/* Background circle */}
        <circle cx="80" cy="80" r="70" fill="none" stroke="#232946" strokeWidth="20" />
        
        {/* Completed - Green */}
        <circle
          cx="80" cy="80" r="70" fill="none" stroke="#10b981" strokeWidth="20"
          strokeDasharray={`${completedPerc * circle} ${circle}`}
          strokeDashoffset={0}
          strokeLinecap="round"
          style={{
            transition: animate ? 'stroke-dasharray 1.2s cubic-bezier(0.34,1.56,0.64,1)' : 'none',
            filter: 'drop-shadow(0 0 6px #10b98188)',
            transformOrigin: '80px 80px',
            animation: animate ? 'rotateChart 1.2s ease-out' : 'none',
          }}
        />
        
        {/* Pending - Orange */}
        <circle
          cx="80" cy="80" r="70" fill="none" stroke="#f59e0b" strokeWidth="20"
          strokeDasharray={`${pendingPerc * circle} ${circle}`}
          strokeDashoffset={-(completedPerc * circle)}
          strokeLinecap="round"
          style={{
            transition: animate ? 'stroke-dasharray 1.3s cubic-bezier(0.34,1.56,0.64,1) 0.1s' : 'none',
            filter: 'drop-shadow(0 0 6px #f59e0b88)',
            transformOrigin: '80px 80px',
            animation: animate ? 'rotateChart 1.3s ease-out 0.1s' : 'none',
          }}
        />
        
        {/* Not Started - Red */}
        <circle
          cx="80" cy="80" r="70" fill="none" stroke="#ef4444" strokeWidth="20"
          strokeDasharray={`${notStartedPerc * circle} ${circle}`}
          strokeDashoffset={-((completedPerc + pendingPerc) * circle)}
          strokeLinecap="round"
          style={{
            transition: animate ? 'stroke-dasharray 1.4s cubic-bezier(0.34,1.56,0.64,1) 0.2s' : 'none',
            filter: 'drop-shadow(0 0 6px #ef444488)',
            transformOrigin: '80px 80px',
            animation: animate ? 'rotateChart 1.4s ease-out 0.2s' : 'none',
          }}
        />
        
        {/* Center text */}
        <text x="80" y="85" textAnchor="middle" fontSize="28" fill="#fff" fontWeight="bold">
          {total}
        </text>
        <text x="80" y="105" textAnchor="middle" fontSize="12" fill="#888">
          Total
        </text>
      </svg>

      {/* Legend */}
      <div style={{width:'100%',display:'flex',flexDirection:'column',gap:10}}>
        <div style={{display:'flex',alignItems:'center',gap:10,padding:'8px',borderRadius:6,background:'rgba(16,185,129,0.1)'}}>
          <span style={{display:'inline-block',width:12,height:12,background:'#10b981',borderRadius:2}}></span>
          <span style={{color:'#fff',fontSize:13,flex:1}}>Completed</span>
          <span style={{color:'#10b981',fontWeight:600}}>{completed}</span>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:10,padding:'8px',borderRadius:6,background:'rgba(245,158,11,0.1)'}}>
          <span style={{display:'inline-block',width:12,height:12,background:'#f59e0b',borderRadius:2}}></span>
          <span style={{color:'#fff',fontSize:13,flex:1}}>In Progress</span>
          <span style={{color:'#f59e0b',fontWeight:600}}>{pending}</span>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:10,padding:'8px',borderRadius:6,background:'rgba(239,68,68,0.1)'}}>
          <span style={{display:'inline-block',width:12,height:12,background:'#ef4444',borderRadius:2}}></span>
          <span style={{color:'#fff',fontSize:13,flex:1}}>Not Started</span>
          <span style={{color:'#ef4444',fontWeight:600}}>{notStarted}</span>
        </div>
      </div>
    </div>
  );
}
