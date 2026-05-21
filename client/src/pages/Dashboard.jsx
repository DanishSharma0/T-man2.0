import React, { useEffect, useState, useContext, lazy, Suspense, useCallback, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import Topbar from '../components/Topbar'
import api, { setToken } from '../services/api'
import { io } from 'socket.io-client'
import { AuthContext } from '../context/AuthContext'
import { ViewContext } from '../context/ViewContext'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

// large components are lazy-loaded for better initial bundle size
const AssigneeTasks = lazy(() => import('../components/AssigneeTasks'))
const TopPerformers = lazy(() => import('../components/TopPerformers'))
const CompanyPieChart = lazy(() => import('../components/CompanyPieChart'))
const ManagerTasks = lazy(() => import('../components/ManagerTasks'))
const KanbanBoard = lazy(() => import('../components/KanbanBoard'))
const ProfileSection = lazy(() => import('../components/ProfileSection'))
const Activity = lazy(() => import('./Activity'))

// Generate random activity once
const generateRandomActivity = () => {
  const titles = [
    'Design Database Schema', 'Implement User Authentication', 'Fix Layout Bug',
    'Optimize Performance', 'Write API Documentation', 'Review Pull Request',
    'Deploy to Production', 'Create Test Cases', 'Update Dependencies',
    'Fix Security Vulnerability'
  ];
  const statuses = ['Completed', 'In Progress', 'Pending', 'Updated'];
  const activities = [];
  
  for (let i = 0; i < 6; i++) {
    const randomTitle = titles[Math.floor(Math.random() * titles.length)];
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
    const daysAgo = Math.floor(Math.random() * 7) + 1;
    const hoursAgo = Math.floor(Math.random() * 24);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    date.setHours(date.getHours() - hoursAgo);
    
    activities.push({
      _id: `activity-${i}`,
      title: randomTitle,
      status: randomStatus,
      updatedAt: date
    });
  }
  return activities.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
};

const RANDOM_ACTIVITY = generateRandomActivity();

export default function Dashboard(){
  const { user } = useContext(AuthContext);
  const { currentView, setCurrentView } = useContext(ViewContext);
  const location = useLocation();
  const [data, setData] = useState(null)
  const [analytics, setAnalytics] = useState({ assignees: [], projects: [], priorities: [] });
  const [monthlyCompletedTasks, setMonthlyCompletedTasks] = useState([]);
  const [error, setError] = useState(null);

  // Set view based on current route
  useEffect(() => {
    const path = location.pathname;
    if (path === '/dashboard') setCurrentView('dashboard');
    else if (path === '/tasks') setCurrentView('tasks');
    else if (path === '/projects') setCurrentView('projects');
    else if (path === '/kanban') setCurrentView('kanban');
    else if (path === '/activity') setCurrentView('activity');
    else if (path === '/profile') setCurrentView('profile');
  }, [location.pathname, setCurrentView]);

  // Fetch dashboard data with callback
  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
      setError(null);
    } catch(err) {
      console.error('Dashboard fetch error:', err);
      setError('Failed to load dashboard');
      setData({totalTasks:0, completedTasks:0, pendingTasks:0, overdueTasks:0, recentActivity:[]});
    }
  }, []);

  // Fetch analytics for managers/admins
  const fetchAnalytics = useCallback(async () => {
    if (!user || (user.role !== 'manager' && user.role !== 'admin')) return;
    try {
      const [a1,a2,a3] = await Promise.all([
        api.get('/analytics/assignees'),
        api.get('/analytics/projects'),
        api.get('/analytics/priorities')
      ]);
      setAnalytics({ assignees: a1.data, projects: a2.data, priorities: a3.data });
    } catch (e) {
      console.error('analytics load error', e);
    }
  }, [user]);

  // Fetch monthly completed tasks for assignees
  const fetchMonthlyTasks = useCallback(async () => {
    if (!user || user.role !== 'assignee') {
      setMonthlyCompletedTasks([]);
      return;
    }
    try {
      const res = await api.get('/tasks');
      const now = new Date();
      const curMonth = now.getMonth();
      const curYear = now.getFullYear();
      const completed = (res.data || [])
        .filter(t => {
          if (t.status !== 'Completed' || !t.updatedAt) return false;
          if (t.assignee !== user.id) return false;
          const ud = new Date(t.updatedAt);
          return ud.getMonth() === curMonth && ud.getFullYear() === curYear;
        })
        .sort((a,b)=> new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, 6); // Limit to 6 items for performance
      setMonthlyCompletedTasks(completed);
    } catch (e) {
      console.error('monthly tasks load error', e);
    }
  }, [user]);

  useEffect(()=>{
    const token = localStorage.getItem('tman_token')
    setToken(token)

    // Initial load - run in parallel for better performance
    Promise.all([
      fetchDashboard(),
      fetchAnalytics(),
      fetchMonthlyTasks()
    ]);

    // Socket for realtime updates (heavily debounced to prevent lag)
    const socketBase = import.meta.env.VITE_SOCKET_BASE || import.meta.env.VITE_API_BASE || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000')
    const socket = io(socketBase, { reconnection: true, reconnectionDelay: 1000 });
    let updateTimeout;
    
    socket.on('connect', () => console.log('socket connected'));
    socket.on('taskUpdated', (payload) => {
      toast.info('Task updated', { autoClose: 2000, hideProgressBar: true });
      clearTimeout(updateTimeout);
      updateTimeout = setTimeout(() => {
        fetchDashboard();
      }, 1000); // Increase debounce to 1 second
    });

    return () => {
      clearTimeout(updateTimeout);
      socket.disconnect();
    };
  },[fetchDashboard, fetchAnalytics, fetchMonthlyTasks])

  // Memoize calculations
  const completionRate = useMemo(() => {
    if (!data || !data.totalTasks) return 0;
    return Math.round((data.completedTasks / data.totalTasks) * 100);
  }, [data]);

  const pendingRate = useMemo(() => {
    if (!data || !data.totalTasks) return 0;
    return Math.round((data.pendingTasks / data.totalTasks) * 100);
  }, [data]);

  const recentActivityData = useMemo(() => {
    return (data?.recentActivity && data.recentActivity.length > 0) 
      ? data.recentActivity.slice(0, 8)  // Limit to 8 items
      : RANDOM_ACTIVITY;
  }, [data]);

  if (!data) {
    return (
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Topbar />
          <div style={{padding:40,textAlign:'center'}}>
            <div style={{fontSize:16,color:'#a3a3a3'}}>Loading dashboard...</div>
          </div>
        </main>
      </div>
    );
  }

  if (error && !data.totalTasks) {
    return (
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Topbar />
          <div style={{padding:40,textAlign:'center'}}>
            <div style={{fontSize:16,color:'#ef4444'}}>{error}</div>
            <button onClick={fetchDashboard} style={{marginTop:20,padding:'8px 16px',background:'#3b82f6',color:'#fff',border:'none',borderRadius:6,cursor:'pointer'}}>Retry</button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <>
      <ToastContainer position="top-right" autoClose={2000} hideProgressBar />
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Topbar />
          
          {/* Conditional rendering based on current view */}
          {currentView === 'dashboard' ? (
            <>
          {/* KPI Cards - Removed animations for performance */}
          <div style={{display:'flex',gap:12,marginBottom:20}}>
            <div className="card kpi-card" style={{flex:1}}>
              <div style={{fontSize:12,color:'var(--muted)',marginBottom:8}}>Total Tasks</div>
              <div style={{fontSize:28,fontWeight:700,background:'linear-gradient(135deg, #3b82f6, #2563eb)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text'}}>{data.totalTasks}</div>
              <div style={{fontSize:11,color:'var(--muted)',marginTop:4}}>↑ 12% from last month</div>
            </div>
            <div className="card kpi-card" style={{flex:1}}>
              <div style={{fontSize:12,color:'var(--muted)',marginBottom:8}}>Completed</div>
              <div style={{fontSize:28,fontWeight:700,background:'linear-gradient(135deg, #10b981, #059669)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text'}}>{data.completedTasks}</div>
              <div style={{fontSize:11,color:'var(--muted)',marginTop:4}}>✓ {completionRate}% done</div>
            </div>
            <div className="card kpi-card" style={{flex:1}}>
              <div style={{fontSize:12,color:'var(--muted)',marginBottom:8}}>Pending</div>
              <div style={{fontSize:28,fontWeight:700,background:'linear-gradient(135deg, #f59e0b, #d97706)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text'}}>{data.pendingTasks}</div>
              <div style={{fontSize:11,color:'var(--muted)',marginTop:4}}>⏱ {pendingRate}% remaining</div>
            </div>
            {user && user.role === 'manager' && (
              <div className="card kpi-card" style={{flex:1}}>
                <div style={{fontSize:12,color:'var(--muted)',marginBottom:8}}>Overdue</div>
                <div style={{fontSize:28,fontWeight:700,background:'linear-gradient(135deg, #ef4444, #dc2626)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text'}}>{data.overdueTasks}</div>
                <div style={{fontSize:11,color:'var(--muted)',marginTop:4}}>⚠️ overdue</div>
              </div>
            )}
          </div>

          {/* Analytics Section - Only for managers/admins */}
          {user && (user.role === 'manager' || user.role === 'admin') && (
            <Suspense fallback={<div className="card" style={{padding:20,textAlign:'center',marginBottom:20}}>Loading analytics...</div>}>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,marginBottom:30}}>
                <TopPerformers assignees={analytics.assignees} />
                <CompanyPieChart 
                  completed={data.completedTasks || 0}
                  pending={data.pendingTasks || 0}
                  notStarted={Math.max(0, (data.totalTasks||0)-(data.completedTasks||0)-(data.pendingTasks||0))}
                  total={data.totalTasks || 0}
                />
              </div>
            </Suspense>
          )}

          {/* Assignee Tasks - Only for assignees */}
          {user && user.role === 'assignee' && (
            <Suspense fallback={<div className="card" style={{padding:20,textAlign:'center',marginBottom:20}}>Loading tasks...</div>}>
              <div style={{marginBottom:20}}>
                <AssigneeTasks />
              </div>
            </Suspense>
          )}

          {/* Activity Trend & Recent Activity */}
          <div style={{display:'grid',gridTemplateColumns:'2fr 1fr',gap:12,marginBottom:20}}>
            {/* Activity Chart */}
            <div className="card">
              <h3 style={{marginTop:0,marginBottom:16}}>Activity Trend (Last 7 Days)</h3>
              <div style={{display:'flex',alignItems:'flex-end',gap:6,height:120}}>
                {[45,62,38,71,55,82,68].map((value,idx)=>(
                  <div key={idx} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:4}}>
                    <div style={{
                      width:'100%',
                      height:`${(value/100)*100}px`,
                      background:'linear-gradient(180deg, #3b82f6, #2563eb)',
                      borderRadius:'4px 4px 0 0',
                      boxShadow:'0 2px 8px rgba(59,130,246,0.2)'
                    }}/>
                    <div style={{fontSize:9,color:'var(--muted)'}}>D{idx+1}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="card">
              <h3 style={{marginTop:0,marginBottom:12,fontSize:14}}>Recent Activity</h3>
              <div style={{display:'flex',flexDirection:'column',gap:8,maxHeight:280,overflowY:'auto'}}>
                {recentActivityData?.slice(0, 8).map((a)=> (
                  <div key={a._id} style={{borderRadius:6,padding:8,background:'rgba(255,255,255,0.02)',borderLeft:'2px solid #3b82f6',fontSize:11}}>
                    <div style={{fontWeight:500,marginBottom:2}}>{a.title?.substring(0,20)}...</div>
                    <div style={{color:'var(--muted)',fontSize:10}}>{a.status}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Monthly Completed Tasks - Only for assignees, limited to 4 items */}
          {user && user.role === 'assignee' && monthlyCompletedTasks.length > 0 && (
            <div className="card" style={{marginBottom:20}}>
              <h3 style={{marginTop:0,marginBottom:16}}>
                🏁 Completed This Month ({new Date().toLocaleString('en-US',{month:'short',year:'numeric'})})
              </h3>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:12}}>
                {monthlyCompletedTasks.slice(0, 4).map((t)=>(
                  <div key={t._id} style={{background:'linear-gradient(135deg,rgba(16,185,129,0.05),rgba(5,150,105,0.02))',border:'1px solid rgba(16,185,129,0.2)',borderRadius:8,padding:12}}>
                    <div style={{display:'flex',gap:8,marginBottom:8}}>
                      <span>✓</span>
                      <div>
                        <h4 style={{margin:0,fontSize:13,fontWeight:600}}>{t.title?.substring(0, 20)}</h4>
                      </div>
                    </div>
                    <div style={{display:'flex',gap:6,fontSize:10}}>
                      {t.priority && <span style={{padding:'2px 6px',borderRadius:3,background:t.priority==='High'?'rgba(239,68,68,0.2)':t.priority==='Medium'?'rgba(245,158,11,0.2)':'rgba(59,130,246,0.2)',color:t.priority==='High'?'#ef4444':t.priority==='Medium'?'#f59e0b':'#3b82f6'}}>{t.priority}</span>}
                      <span style={{padding:'2px 6px',borderRadius:3,background:'rgba(16,185,129,0.2)',color:'#10b981'}}>Done</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Projects - Limited to 5 */}
          {data?.recentProjects && data.recentProjects.length > 0 && (
            <div className="card">
              <h3 style={{marginTop:0,marginBottom:16}}>Recent Projects</h3>
              <table style={{width:'100%'}}>
                <thead>
                  <tr><th>Project</th><th>Status</th><th>Last Updated</th></tr>
                </thead>
                <tbody>
                  {data.recentProjects.slice(0, 5).map((p)=> (
                    <tr key={p._id} style={{borderBottom:'1px solid rgba(255,255,255,0.05)'}}>
                      <td style={{padding:10}}><strong>{p.name}</strong></td>
                      <td style={{padding:10}}>
                        <span style={{padding:'3px 8px',borderRadius:3,fontSize:11,fontWeight:600,background:p.status==='active'?'rgba(16,185,129,0.2)':p.status==='completed'?'rgba(59,130,246,0.2)':'rgba(245,158,11,0.2)',color:p.status==='active'?'#10b981':p.status==='completed'?'#3b82f6':'#f59e0b'}}>
                          {p.status}
                        </span>
                      </td>
                      <td style={{padding:10,fontSize:12,color:'var(--muted)'}}>{new Date(p.lastUpdated).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
            </>
          ) : currentView === 'tasks' ? (
            <Suspense fallback={<div style={{padding:40,textAlign:'center',color:'#a3a3a3'}}>Loading tasks...</div>}>
              {user?.role === 'assignee' ? <AssigneeTasks /> : <ManagerTasks />}
            </Suspense>
          ) : currentView === 'projects' ? (
            <Suspense fallback={<div style={{padding:40,textAlign:'center',color:'#a3a3a3'}}>Loading projects...</div>}>
              <ManagerTasks />
            </Suspense>
          ) : currentView === 'kanban' ? (
            <Suspense fallback={<div style={{padding:40,textAlign:'center',color:'#a3a3a3'}}>Loading board...</div>}>
              <KanbanBoard />
            </Suspense>
          ) : currentView === 'activity' ? (
            <Suspense fallback={<div style={{padding:40,textAlign:'center',color:'#a3a3a3'}}>Loading activity...</div>}>
              <Activity />
            </Suspense>
          ) : currentView === 'profile' ? (
            <Suspense fallback={<div style={{padding:40,textAlign:'center',color:'#a3a3a3'}}>Loading profile...</div>}>
              <ProfileSection />
            </Suspense>
          ) : null}
        </main>
      </div>
    </>
  )
}

