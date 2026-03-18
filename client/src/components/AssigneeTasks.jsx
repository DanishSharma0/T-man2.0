import React, { useEffect, useState, useContext } from 'react';
import api, { setToken } from '../services/api';
import { AuthContext } from '../context/AuthContext';

// New AssigneeDetailView section for dashboard
function AssigneeDetailSection({ user, completionPercentage = 0 }) {
  const [assignee, setAssignee] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api.get(`/users/${user.id}`)
      .then(res => setAssignee(res.data))
      .finally(() => setLoading(false));
  }, [user]);
  if (loading) return <div className="card" style={{marginBottom:16}}>Loading profile...</div>;
  if (!assignee) return null;
  return (
    <div className="card" style={{marginBottom:16,display:'flex',alignItems:'center',gap:24,padding:24,animation:`slideInUp 0.6s ease-out,pulse 2s ease-in-out 1s infinite`,position:'relative',overflow:'hidden'}}>
      <div style={{position:'absolute',top:0,left:0,right:0,bottom:0,background:'linear-gradient(90deg,transparent,rgba(59,130,246,0.1),transparent)',animation:`shimmer 2s infinite`,pointerEvents:'none'}}></div>
      <img src={assignee.avatar || 'https://via.placeholder.com/80'} alt="avatar" style={{width:64,height:64,borderRadius:'50%',objectFit:'cover',border:'3px solid #3b82f6',animation:`float 3s ease-in-out infinite`,boxShadow:'0 0 20px rgba(59,130,246,0.4)',position:'relative',zIndex:1}} />
      <div style={{position:'relative',zIndex:1,flex:1}}>
        <div style={{fontSize:22,fontWeight:700,color:'#fff',marginBottom:4,animation:`slideInLeft 0.6s ease-out`}}>{assignee.name}</div>
        <div style={{fontSize:14,color:'#888',marginBottom:4,animation:`slideInLeft 0.6s ease-out 0.1s forwards`,opacity:0}}>{assignee.email}</div>
        <div style={{fontSize:13,color:'#3b82f6',animation:`slideInLeft 0.6s ease-out 0.2s forwards`,opacity:0}}>Role: {assignee.role}</div>
      </div>
      <div style={{display:'flex',flexDirection:'column',alignItems:'flex-end',gap:8,position:'relative',zIndex:1}}>
        <div style={{fontSize:24,fontWeight:700,color:'#10b981',animation:`popIn 0.6s cubic-bezier(0.68,-0.55,0.265,1.55) 0.3s forwards`,opacity:0}}>{completionPercentage}%</div>
        <div style={{fontSize:11,color:'var(--muted)',fontWeight:500}}>Complete</div>
      </div>
    </div>
  );
}

// simple table allowing assignee to update status/progress/remark
export default function AssigneeTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [progressMap, setProgressMap] = useState({});

  const token = localStorage.getItem('tman_token');
  setToken(token);
  const { user } = useContext(AuthContext);

  const fetchTasks = () => {
    api.get('/tasks')
      .then(r => setTasks(r.data))
      .catch(console.error);
  };
  const fetchProjects = () => {
    api.get('/projects')
      .then(r => setProjects(r.data))
      .catch(console.error);
  };

  useEffect(() => {
    fetchTasks();
    // load server-side per-assignee analytics (percent)
    const loadAnalytics = async () => {
      try {
        const res = await api.get('/analytics/assignees');
        const map = {};
        (res.data || []).forEach(item => {
          map[item.assignee.id] = { percent: item.percent, total: item.total, completed: item.completed, name: item.assignee.name };
        });
        setProgressMap(map);
      } catch (e) {
        console.error('analytics load error', e);
      }
    };
    loadAnalytics();
    setLoading(false);
  }, []);

  const updateTask = (id, field, value) => {
    api.patch(`/tasks/${id}`, { [field]: value })
      .then(() => fetchTasks())
      .catch(err => console.error(err));
  };

  if (loading) return <div>Loading your tasks...</div>;

  // Calculate completion percentage dynamically
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'Completed').length;
  const completionPercentage = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return (
    <div>
      {/* New Assignee Detail Section below Topbar */}
      {user && <AssigneeDetailSection user={user} completionPercentage={completionPercentage} />}
      {user && (
        <div style={{marginBottom:12,display:'flex',alignItems:'center',gap:12,animation:`fadeInUp 0.6s ease-out 0.3s forwards`,opacity:0}}>
          <strong>Your completion:</strong>
          <div className="status-badge" style={{padding:'6px 10px',background:'linear-gradient(135deg,#10b981,#059669)',color:'#fff',fontWeight:600,animation:`scaleIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.5s forwards`,opacity:0,transformOrigin:'left',boxShadow:'0 0 12px rgba(16,185,129,0.4)'}}>
            {completionPercentage}% ({completedTasks}/{totalTasks})
          </div>
          <div style={{display:'inline-block',width:10,height:10,background:'#10b981',borderRadius:'50%',animation:`pulse 1.5s ease-in-out infinite`,boxShadow:'0 0 8px #10b981'}}></div>
        </div>
      )}
      
      {/* Active Tasks Section */}
      <h3 style={{fontSize:20,fontWeight:700,color:'#fff',marginBottom:16,marginTop:20,display:'flex',alignItems:'center',gap:8,animation:`slideInDown 0.6s ease-out 0.2s forwards`,opacity:0}}>
        <span style={{color:'#f59e0b',animation:`spin 2s linear infinite`,display:'inline-block'}}>⚡</span> Active Tasks
        {tasks.filter(t => t.status !== 'Completed').length > 0 && (
          <span style={{fontSize:12,background:'rgba(245,158,11,0.2)',color:'#f59e0b',padding:'2px 8px',borderRadius:4,fontWeight:600,marginLeft:'auto',animation:`pulse 1.5s ease-in-out infinite`}}>
            {tasks.filter(t => t.status !== 'Completed').length} tasks
          </span>
        )}\n      </h3>
      
      <table style={{width:'100%',borderCollapse:'collapse'}}>
        <thead>
          <tr>
            <th>Title</th>
            <th>Status</th>
            <th>Progress</th>
            <th>Remark</th>
            <th>Updated</th>
         
          </tr>
        </thead>
        <tbody>
          {tasks.filter(t => t.status !== 'Completed').map((t, idx) => (
            <tr key={t._id} style={{animation:`slideInUp 0.5s ease-out ${0.3+idx*0.08}s forwards`,opacity:0,borderBottom:'1px solid rgba(255,255,255,0.1)',transition:'all 0.3s',cursor:'pointer',background:'transparent'}} 
            onMouseEnter={(e)=>{e.currentTarget.style.background='rgba(59,130,246,0.08)';e.currentTarget.style.boxShadow='inset 0 0 0 1px rgba(59,130,246,0.2)'}}
            onMouseLeave={(e)=>{e.currentTarget.style.background='transparent';e.currentTarget.style.boxShadow='none'}}>
              <td style={{padding:'12px',color:'#fff',fontWeight:500}}>{t.title}</td>
              <td style={{background: t.status==='Completed'?'#d1fae5':t.status==='In Progress'?'#fef9c3':'#fee2e2',borderRadius:4,padding:'8px'}}>
                <select
                  value={t.status}
                  onChange={e => updateTask(t._id, 'status', e.target.value)}
                  style={{background:'transparent',border:'none',width:'100%',fontWeight:600,cursor:'pointer',transition:'all 0.3s'}}
                  onMouseEnter={(e)=>{e.currentTarget.style.opacity='0.8'}}
                  onMouseLeave={(e)=>{e.currentTarget.style.opacity='1'}}
                >
                  <option>Not Started</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>
              </td>
              <td>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={t.progress || 0}
                  onChange={e => updateTask(t._id, 'progress', parseInt(e.target.value, 10))}
                  style={{width:60,padding:'4px 8px',borderRadius:4,border:'1px solid rgba(255,255,255,0.2)',background:'rgba(255,255,255,0.05)',color:'#fff',transition:'all 0.3s',cursor:'pointer'}}
                  onFocus={(e)=>{e.target.style.background='rgba(59,130,246,0.15)';e.target.style.borderColor='rgba(59,130,246,0.6)'}}
                  onBlur={(e)=>{e.target.style.background='rgba(255,255,255,0.05)';e.target.style.borderColor='rgba(255,255,255,0.2)'}}
                />
              </td>
              <td>
                <input
                  type="text"
                  value={t.remark || ''}
                  onBlur={e => updateTask(t._id, 'remark', e.target.value)}
                  style={{padding:'4px 8px',borderRadius:4,border:'1px solid rgba(255,255,255,0.2)',background:'rgba(255,255,255,0.05)',color:'#fff',width:'100%',transition:'all 0.3s'}}
                  placeholder="Add remark..."
                  onFocus={(e)=>{e.target.style.background='rgba(59,130,246,0.15)';e.target.style.borderColor='rgba(59,130,246,0.6)'}}
                  onBlur={(e)=>{e.target.style.background='rgba(255,255,255,0.05)';e.target.style.borderColor='rgba(255,255,255,0.2)'}}
                />
              </td>
              <td style={{fontSize:10,color:'#666',padding:'12px'}}>{t.updatedAt ? new Date(t.updatedAt).toLocaleDateString() : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {tasks.filter(t => t.status !== 'Completed').length === 0 && (
        <div style={{textAlign:'center',padding:'40px 20px',color:'var(--muted)',background:'linear-gradient(135deg,rgba(16,185,129,0.1),rgba(5,150,105,0.05))',borderRadius:8,border:'1px dashed rgba(16,185,129,0.3)',marginBottom:20,animation:`fadeInUp 0.6s ease-out forwards`}}>
          <div style={{fontSize:32,marginBottom:12}}>🎉</div>
          <div style={{fontSize:16,fontWeight:500}}>No active tasks</div>
          <div style={{fontSize:13,marginTop:4}}>All your tasks are completed!</div>
        </div>
      )}

      {/* Completed Tasks Section */}
      <div style={{marginTop:40,animation:`fadeInUp 0.8s ease-out 0.2s forwards`,opacity:0}}>
        <h3 style={{fontSize:20,fontWeight:700,color:'#fff',marginBottom:24,display:'flex',alignItems:'center',gap:8}}>
          <span style={{color:'#10b981',fontSize:24}}>✓</span> Completed Tasks ({tasks.filter(t => t.status === 'Completed').length})
          {tasks.filter(t => t.status === 'Completed').length > 0 && (
            <span style={{fontSize:12,background:'rgba(16,185,129,0.2)',color:'#10b981',padding:'2px 8px',borderRadius:4,fontWeight:600,marginLeft:'auto',animation:`pulse 1.5s ease-in-out infinite`}}>
              Great job!
            </span>
          )}
        </h3>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:16}}>
          {tasks.filter(t => t.status === 'Completed').length === 0 ? (
            <div style={{gridColumn:'1 / -1',textAlign:'center',padding:'40px 20px',color:'var(--muted)'}}>
              No completed tasks yet. Keep working! 🚀
            </div>
          ) : (
            tasks.filter(t => t.status === 'Completed').map((t, idx) => (
              <div key={t._id} style={{
                background:'linear-gradient(135deg,rgba(16,185,129,0.1) 0%,rgba(5,150,105,0.05) 100%)',
                border:'1px solid rgba(16,185,129,0.3)',
                borderRadius:12,
                padding:20,
                display:'flex',
                flexDirection:'column',
                gap:12,
                animation:`slideInUp 0.5s ease-out ${idx*0.1}s forwards`,
                opacity:0,
                transition:'all 0.4s cubic-bezier(0.34,1.56,0.64,1)',
                position:'relative',
                overflow:'hidden',
                cursor:'pointer'
              }} 
              onMouseEnter={(e)=>{e.currentTarget.style.transform='translateY(-8px) scale(1.02)';e.currentTarget.style.boxShadow='0 20px 40px rgba(16,185,129,0.2)';e.currentTarget.style.borderColor='rgba(16,185,129,0.6)'}}
              onMouseLeave={(e)=>{e.currentTarget.style.transform='translateY(0) scale(1)';e.currentTarget.style.boxShadow='none';e.currentTarget.style.borderColor='rgba(16,185,129,0.3)'}}>
                <div style={{position:'absolute',top:0,right:0,width:40,height:40,background:'radial-gradient(circle,rgba(16,185,129,0.3),transparent)',borderRadius:'50%',animation:`pulse 2s ease-in-out infinite`}}></div>
                <div style={{display:'flex',alignItems:'start',justify:'space-between',gap:12,position:'relative',zIndex:1}}>
                  <div style={{flex:1}}>
                    <h4 style={{margin:0,fontSize:16,fontWeight:700,color:'#fff',marginBottom:4}}>{t.title}</h4>
                    <p style={{margin:0,fontSize:13,color:'var(--muted)',lineHeight:1.4}}>{t.description || 'No description'}</p>
                  </div>
                  <span style={{flexShrink:0,fontSize:24,color:'#10b981',animation:`popIn 0.6s cubic-bezier(0.68,-0.55,0.265,1.55) ${idx*0.1}s forwards`,opacity:0,transform:'scale(0)',display:'inline-flex',alignItems:'center',justifyContent:'center',width:32,height:32}}>✓</span>
                </div>
                
                <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',animation:`fadeInUp 0.6s ease-out ${idx*0.1+0.15}s forwards`,opacity:0}}>
                  <span style={{
                    padding:'4px 10px',
                    borderRadius:4,
                    fontSize:11,
                    fontWeight:600,
                    background:'rgba(16,185,129,0.2)',
                    color:'#10b981',
                    transition:'all 0.3s ease',
                    cursor:'pointer'
                  }}
                  onMouseEnter={(e)=>{e.currentTarget.style.background='rgba(16,185,129,0.4)';e.currentTarget.style.transform='scale(1.08)'}}
                  onMouseLeave={(e)=>{e.currentTarget.style.background='rgba(16,185,129,0.2)';e.currentTarget.style.transform='scale(1)'}}>
                    {t.status}
                  </span>
                  {t.priority && (
                    <span style={{
                      padding:'4px 10px',
                      borderRadius:4,
                      fontSize:11,
                      fontWeight:600,
                      background:t.priority==='High'?'rgba(239,68,68,0.2)':t.priority==='Medium'?'rgba(245,158,11,0.2)':'rgba(59,130,246,0.2)',
                      color:t.priority==='High'?'#ef4444':t.priority==='Medium'?'#f59e0b':'#3b82f6',
                      transition:'all 0.3s ease',
                      cursor:'pointer'
                    }}
                    onMouseEnter={(e)=>{e.currentTarget.style.background=t.priority==='High'?'rgba(239,68,68,0.4)':t.priority==='Medium'?'rgba(245,158,11,0.4)':'rgba(59,130,246,0.4)';e.currentTarget.style.transform='scale(1.08)'}}
                    onMouseLeave={(e)=>{e.currentTarget.style.background=t.priority==='High'?'rgba(239,68,68,0.2)':t.priority==='Medium'?'rgba(245,158,11,0.2)':'rgba(59,130,246,0.2)';e.currentTarget.style.transform='scale(1)'}}>
                      {t.priority} Priority
                    </span>
                  )}
                </div>

                <div style={{borderTop:'1px solid rgba(255,255,255,0.1)',paddingTop:12,animation:`fadeInUp 0.6s ease-out ${idx*0.1+0.2}s forwards`,opacity:0}}>
                  <div style={{fontSize:12,color:'var(--muted)',marginBottom:4,display:'flex',alignItems:'center',gap:6}}>
                    <span style={{fontSize:14}}>📅</span>
                    Completed: {t.updatedAt ? new Date(t.updatedAt).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'}) : 'N/A'}
                  </div>
                  {t.remark && (
                    <div style={{fontSize:12,color:'#10b981',marginTop:8,padding:8,borderLeft:'2px solid #10b981',background:'rgba(16,185,129,0.1)',borderRadius:4}}>
                      <strong style={{display:'block',marginBottom:4}}>💬 Remark:</strong> {t.remark}
                    </div>
                  )}
                </div>

                <div style={{background:'linear-gradient(135deg,rgba(16,185,129,0.2),rgba(5,150,105,0.1))',borderRadius:8,padding:12,textAlign:'center',position:'relative',overflow:'hidden',animation:`slideInUp 0.6s ease-out ${idx*0.1+0.3}s forwards`,opacity:0}}>
                  <div style={{position:'absolute',inset:0,background:'linear-gradient(90deg,transparent,rgba(16,185,129,0.3),transparent)',animation:`shimmer 2s infinite`,backgroundSize:'200% 100%'}}></div>
                  <div style={{position:'relative',zIndex:1}}>
                    <div style={{fontSize:24,fontWeight:700,color:'#10b981',animation:`pulse 1.5s ease-in-out infinite`,marginBottom:4}}>100%</div>
                    <div style={{fontSize:11,color:'var(--muted)'}}>Task Complete</div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}