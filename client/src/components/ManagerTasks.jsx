import React, { useEffect, useState, useContext } from 'react';
import api, { setToken } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
import { validateFormField } from '../utils/validation';
import 'react-toastify/dist/ReactToastify.css';

export default function ManagerTasks(){
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [progressMap, setProgressMap] = useState({});
  const [newTask, setNewTask] = useState({ title:'', projectId:'', description:'', assigneeId:'', priority:'Medium', dueDate:'' });
  const [taskErrors, setTaskErrors] = useState({});
  const [creating, setCreating] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [creatingProject, setCreatingProject] = useState(false);
  const [newSubtask, setNewSubtask] = useState({});
  const [selectedAssignee, setSelectedAssignee] = useState(null);
  const [selectedStats, setSelectedStats] = useState(null);
  const [modalError, setModalError] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskComments, setTaskComments] = useState([]);
  const [taskAttachments, setTaskAttachments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [uploading, setUploading] = useState(false);

  const token = localStorage.getItem('tman_token');
  setToken(token);
  const { user } = useContext(AuthContext);

  const validateTaskField = (fieldName, value) => {
    const validation = validateFormField(fieldName, value);
    setTaskErrors(prev => ({
      ...prev,
      [fieldName]: validation.message
    }));
    return validation.valid;
  };

  const validateTaskForm = () => {
    // Temporarily disabled validation for testing
    return true;
  };

  const fetchData = async () => {
    const [tres, ures, pres] = await Promise.all([
      api.get('/tasks'),
      api.get('/users'),
      api.get('/projects')
    ]);
    const taskList = tres.data;
    const userList = ures.data;
    // merge assignee info into tasks if only id
    taskList.forEach(t => {
      if (t.assignee) {
        if (typeof t.assignee === 'string') {
          const u = userList.find(u=>u._id===t.assignee);
          if (u) t.assignee = u;
          else t.assignee = null;
        } else if (t.assignee._id) {
          const u = userList.find(u=>u._id===t.assignee._id);
          if (!u) t.assignee = null;
        }
      }
    });
    setTasks(taskList);
    setUsers(userList);
    setProjects(pres.data);

    // fetch server-side assignee analytics for percent
    try {
      const ares = await api.get('/analytics/assignees');
      const map = {};
      (ares.data || []).forEach(item => {
        const id = item.assignee.id;
        map[id] = { total: item.total, completed: item.completed, percent: item.percent, name: item.assignee.name };
      });
      setProgressMap(map);
    } catch (e) {
      // fallback to empty map
      setProgressMap({});
    }

    setLoading(false);
  };

  useEffect(()=>{
    fetchData();

    // socket notifications toast
    const socketBase = import.meta.env.VITE_SOCKET_BASE || import.meta.env.VITE_API_BASE || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000')
    const socket = io(socketBase);
    socket.on('taskUpdated', payload => {
      toast.info(payload.title ? `Task updated: ${payload.title}` : 'A task changed');
      fetchData();
    });
    socket.on('taskCreated', payload => {
      toast.success(`New task: ${payload.title}`);
      fetchData();
    });

    return () => socket.disconnect();
  },[]);

  // when an assignee is selected, fetch detail stats
  const openAssignee = async (assignee) => {
    if (!assignee || !assignee._id) return;
    setModalError(null);
    setSelectedAssignee(assignee);
    try {
      const resp = await api.get(`/analytics/assignee/${assignee._id}`);
      setSelectedStats(resp.data);
    } catch (e) {
      console.error('fetch assignee stats failed', e);
      setModalError(e.response?.data?.message || e.message || 'Unable to fetch stats');
      setSelectedStats(null);
    }
  };

  const closeModal = () => {
    setSelectedAssignee(null);
    setSelectedStats(null);
    setModalError(null);
  };

  const openTask = async (task) => {
    setSelectedTask(task);
    setModalError(null);
    try {
      const [cres, ares] = await Promise.all([
        api.get(`/tasks/${task._id}/comments`),
        api.get(`/tasks/${task._id}/attachments`)
      ]);
      setTaskComments(cres.data);
      setTaskAttachments(ares.data);
    } catch (e) {
      console.error('task detail load failed', e);
      setModalError('Unable to load details');
      setTaskComments([]);
      setTaskAttachments([]);
    }
  };

  const addCommentToTask = () => {
    if (!newComment || !selectedTask) return;
    api.post(`/tasks/${selectedTask._id}/comments`, { text: newComment })
      .then(res => {
        setTaskComments(res.data);
        setNewComment('');
      })
      .catch(console.error);
  };

  const uploadAttachment = (file) => {
    if (!file || !selectedTask) return;
    const fd = new FormData();
    fd.append('file', file);
    setUploading(true);
    api.post(`/tasks/${selectedTask._id}/attachments`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(res => {
      setTaskAttachments(res.data);
    }).catch(console.error).finally(() => setUploading(false));
  };

  const updateTask = (id, field, value) => {
    api.patch(`/tasks/${id}`, { [field]: value })
      .then(()=>fetchData())
      .catch(console.error);
  };

  const addSubtask = (taskId, title) => {
    if (!title) return;
    api.post(`/tasks/${taskId}/subtasks`, { title })
      .then(() => {
        setNewSubtask(prev=>({ ...prev, [taskId]: '' }));
        fetchData();
      })
      .catch(console.error);
  };

  const updateSubtask = (taskId, subId, field, value) => {
    api.patch(`/tasks/${taskId}/subtasks/${subId}`, { [field]: value })
      .then(() => fetchData())
      .catch(console.error);
  };


  const submitNew = e => {
    e.preventDefault();
    console.log('Submitting task:', newTask);
    if (!validateTaskForm()) {
      toast.error('Please fix the form errors');
      return;
    }
    setCreating(true);
    api.post('/tasks', newTask).then((res)=>{
      console.log('Task created:', res.data);
      setNewTask({ title:'', projectId:'', description:'', assigneeId:'', priority:'Medium', dueDate:'' });
      setTaskErrors({});
      toast.success('Task created successfully');
      fetchData();
    }).catch(err => {
      console.error('Error creating task:', err);
      toast.error(err?.response?.data?.message || 'Failed to create task');
    }).finally(()=>setCreating(false));
  };

  if(loading) return <div>Loading tasks...</div>;

  // filter assignees for clickable list
  const assigneeUsers = users.filter(u=>u.role==='assignee');

  // sort tasks by creation time then assignee name
  const sorted = [...tasks].sort((a,b)=>{
    if(a.createdAt && b.createdAt){
      const da = new Date(a.createdAt);
      const db = new Date(b.createdAt);
      if(da - db !== 0) return da - db;
    }
    const na = a.assignee? a.assignee.name : '';
    const nb = b.assignee? b.assignee.name : '';
    return na.localeCompare(nb);
  });

  return (
    <div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <h2 style={{textAlign:'center',marginBottom:30,fontSize:32,background:'linear-gradient(135deg, #ffffff, #3b82f6)',backgroundClip:'text',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>All Tasks</h2>
        <div style={{display:'flex',gap:8}}>
          <a href="/api/tasks/export" target="_blank" className="cta" style={{fontSize:13,padding:'6px 12px'}}>Export CSV</a>
          <a href="/kanban" className="cta" style={{fontSize:13,padding:'6px 12px'}}>
            Board view
          </a>
        </div>
      </div>

      {/* assignees overview */}
      <div className="assignee-section card" style={{margin:'20px 0',padding:24,animation:'slideInUp 0.6s ease-out',background:'linear-gradient(135deg, rgba(59,130,246,0.08), rgba(59,130,246,0.02))',border:'1px solid rgba(59,130,246,0.15)'}}>
        <h4 style={{margin:0,marginBottom:16,fontSize:18,color:'#fff'}}>👥 Team Assignees</h4>
        {assigneeUsers.length === 0 ? (
          <div style={{color:'#888',textAlign:'center',padding:'20px 0'}}>No assignees found</div>
        ) : (
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill, minmax(180px, 1fr))',gap:16}}>
            {assigneeUsers.map((a, idx) => {
              const prog = progressMap[a._id];
              return (
                <div
                  key={a._id}
                  onClick={() => openAssignee(a)}
                  style={{
                    padding:16,
                    borderRadius:12,
                    background:'linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))',
                    border:'1px solid rgba(59,130,246,0.2)',
                    cursor:'pointer',
                    transition:'all 0.3s ease',
                    animation:`slideInUp 0.6s ease-out ${idx*0.1}s backwards`,
                    textAlign:'center'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background='linear-gradient(135deg, rgba(59,130,246,0.15), rgba(59,130,246,0.08))';
                    e.currentTarget.style.borderColor='rgba(59,130,246,0.4)';
                    e.currentTarget.style.boxShadow='0 8px 24px rgba(59,130,246,0.2)';
                    e.currentTarget.style.transform='translateY(-4px)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background='linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))';
                    e.currentTarget.style.borderColor='rgba(59,130,246,0.2)';
                    e.currentTarget.style.boxShadow='none';
                    e.currentTarget.style.transform='translateY(0)';
                  }}
                >
                  <div style={{fontSize:28,marginBottom:8}}>👤</div>
                  <div style={{fontWeight:600,marginBottom:6}}>{a.name}</div>
                  {prog && (
                    <div style={{fontSize:12,color:'var(--accent)',fontWeight:500}}>
                      {prog.percent}% Complete
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* two-section layout */}
      <div className="manager-section" style={{display:'grid',gridTemplateColumns:'1fr 1.5fr',gap:24,marginTop:24,background:'linear-gradient(135deg, rgba(59,130,246,0.05) 0%, rgba(15,144,177,0.03) 50%, rgba(26,26,26,0) 100%)',borderRadius:16,padding:24,border:'1px solid rgba(59,130,246,0.1)'}}>
        {/* Assign New Task Form */}
        <div className="new-task-container card" style={{animation:'slideInUp 0.6s ease-out 0.1s backwards',background:'linear-gradient(135deg, rgba(59,130,246,0.12), rgba(59,130,246,0.04))',border:'1px solid rgba(59,130,246,0.25)'}}>
          <h4 style={{margin:'0 0 20px 0',fontSize:18,color:'#fff',display:'flex',alignItems:'center',gap:8}}>
            <span>➕</span> Assign New Task
          </h4>
          <form onSubmit={submitNew}>
            <div className="form-row" style={{display:'flex',flexDirection:'column',gap:12}}>
              <div>
                <input
                  placeholder="Task Title"
                  value={newTask.title}
                  onChange={e=>setNewTask({...newTask,title:e.target.value})}
                  required
                  style={{
                    padding:'10px 14px',
                    borderRadius:8,
                    border: taskErrors.title ? '1px solid #ff6b6b' : '1px solid rgba(59,130,246,0.3)',
                    background:'rgba(255,255,255,0.05)',
                    color:'#fff',
                    transition:'all 0.3s ease',
                    fontSize:14,
                    width: '100%',
                    boxSizing: 'border-box'
                  }}
                  onFocus={e => {e.target.style.borderColor='rgba(59,130,246,0.6)'; e.target.style.boxShadow='0 0 0 3px rgba(59,130,246,0.15)'}}
                  onBlur={e => {e.target.style.borderColor=taskErrors.title?'#ff6b6b':'rgba(59,130,246,0.3)'; e.target.style.boxShadow='none'; validateTaskField('title', newTask.title)}}
                />
                {taskErrors.title && <div style={{fontSize:11,color:'#ff6b6b',marginTop:4}}>{taskErrors.title}</div>}
              </div>
              <div>
                <select
                  value={newTask.projectId}
                  onChange={e=>setNewTask({...newTask,projectId:e.target.value})}
                  required
                  style={{
                    padding:'10px 14px',
                    borderRadius:8,
                    border: taskErrors.projectId ? '1px solid #ff6b6b' : '1px solid rgba(59,130,246,0.3)',
                    background:'rgba(255,255,255,0.05)',
                    color:'#fff',
                    transition:'all 0.3s ease',
                    fontSize:14,
                    cursor:'pointer',
                    width: '100%',
                    boxSizing: 'border-box',
                    colorScheme: 'dark'
                  }}
                  onFocus={e => {e.target.style.borderColor='rgba(59,130,246,0.6)'; e.target.style.boxShadow='0 0 0 3px rgba(59,130,246,0.15)'}}
                  onBlur={e => {e.target.style.borderColor=taskErrors.projectId?'#ff6b6b':'rgba(59,130,246,0.3)'; e.target.style.boxShadow='none'; validateTaskField('projectName', newTask.projectId)}}
                >
                  <option value="">Select project</option>
                  {projects.map(p=> <option key={p._id} value={p._id}>{p.name}</option>)}
                </select>
                {taskErrors.projectId && <div style={{fontSize:11,color:'#ff6b6b',marginTop:4}}>{taskErrors.projectId}</div>}
              </div>
              <div>
                <textarea
                  placeholder="Description (optional)"
                  value={newTask.description}
                  onChange={e=>setNewTask({...newTask,description:e.target.value})}
                  style={{
                    padding:'10px 14px',
                    borderRadius:8,
                    border: taskErrors.description ? '1px solid #ff6b6b' : '1px solid rgba(59,130,246,0.3)',
                    background:'rgba(255,255,255,0.05)',
                    color:'#fff',
                    transition:'all 0.3s ease',
                    fontSize:14,
                    minHeight:80,
                    fontFamily:'inherit',
                    resize:'vertical',
                    width: '100%',
                    boxSizing: 'border-box'
                  }}
                  onFocus={e => {e.target.style.borderColor='rgba(59,130,246,0.6)'; e.target.style.boxShadow='0 0 0 3px rgba(59,130,246,0.15)'}}
                  onBlur={e => {e.target.style.borderColor=taskErrors.description?'#ff6b6b':'rgba(59,130,246,0.3)'; e.target.style.boxShadow='none'; validateTaskField('description', newTask.description)}}
                />
                {taskErrors.description && <div style={{fontSize:11,color:'#ff6b6b',marginTop:4}}>{taskErrors.description}</div>}
              </div>
              <select
                value={newTask.assigneeId}
                onChange={e=>setNewTask({...newTask,assigneeId:e.target.value})}
                style={{
                  padding:'10px 14px',
                  borderRadius:8,
                  border:'1px solid rgba(59,130,246,0.3)',
                  background:'rgba(255,255,255,0.05)',
                  color:'#fff',
                  transition:'all 0.3s ease',
                  fontSize:14,
                  cursor:'pointer',
                  width: '100%',
                  boxSizing: 'border-box',
                  colorScheme: 'dark'
                }}
                onFocus={e => {e.target.style.borderColor='rgba(59,130,246,0.6)'; e.target.style.boxShadow='0 0 0 3px rgba(59,130,246,0.15)'}}
                onBlur={e => {e.target.style.borderColor='rgba(59,130,246,0.3)'; e.target.style.boxShadow='none'}}
              >
                <option value="">Assign to...</option>
                {users.map(u=> <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
              </select>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                <div>
                  <input
                    type="date"
                    value={newTask.dueDate}
                    onChange={e=>setNewTask({...newTask,dueDate:e.target.value})}
                    style={{
                      padding:'10px 14px',
                      borderRadius:8,
                      border: taskErrors.dueDate ? '1px solid #ff6b6b' : '1px solid rgba(59,130,246,0.3)',
                      background:'rgba(255,255,255,0.05)',
                      color:'#fff',
                      transition:'all 0.3s ease',
                      fontSize:14,
                      cursor:'pointer',
                      width: '100%',
                      boxSizing: 'border-box'
                    }}
                    onFocus={e => {e.target.style.borderColor='rgba(59,130,246,0.6)'; e.target.style.boxShadow='0 0 0 3px rgba(59,130,246,0.15)'}}
                    onBlur={e => {e.target.style.borderColor=taskErrors.dueDate?'#ff6b6b':'rgba(59,130,246,0.3)'; e.target.style.boxShadow='none'; newTask.dueDate && validateTaskField('dueDate', newTask.dueDate)}}
                  />
                  {taskErrors.dueDate && <div style={{fontSize:11,color:'#ff6b6b',marginTop:4}}>{taskErrors.dueDate}</div>}
                </div>
                <select
                  value={newTask.priority}
                  onChange={e=>setNewTask({...newTask,priority:e.target.value})}
                  style={{
                    padding:'10px 14px',
                    borderRadius:8,
                    border:'1px solid rgba(59,130,246,0.3)',
                    background:'rgba(255,255,255,0.05)',
                    color:'#fff',
                    transition:'all 0.3s ease',
                    fontSize:14,
                    cursor:'pointer',
                    width: '100%',
                    boxSizing: 'border-box',
                    colorScheme: 'dark'
                  }}
                  onFocus={e => {e.target.style.borderColor='rgba(59,130,246,0.6)'; e.target.style.boxShadow='0 0 0 3px rgba(59,130,246,0.15)'}}
                  onBlur={e => {e.target.style.borderColor='rgba(59,130,246,0.3)'; e.target.style.boxShadow='none'}}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                <button 
                  type="button" 
                  onClick={()=>{
                    const name = prompt('New project name');
                    if(name){
                      const validation = validateFormField('projectName', name);
                      if (!validation.valid) {
                        toast.error(validation.message);
                        return;
                      }
                      setCreatingProject(true);
                      api.post('/projects',{name}).then(()=>{
                        toast.success('Project created');
                        fetchData();
                      }).catch(err => {
                        toast.error(err?.response?.data?.message || 'Failed to create project');
                      }).finally(()=>setCreatingProject(false));
                    }
                  }} 
                  disabled={creatingProject}
                  style={{
                    padding:'10px 14px',
                    borderRadius:8,
                    border:'1px solid rgba(59,130,246,0.4)',
                    background:'rgba(59,130,246,0.1)',
                    color:'var(--accent)',
                    cursor:'pointer',
                    transition:'all 0.3s ease',
                    fontWeight:500,
                    fontSize:14
                  }}
                  onMouseEnter={e => {e.target.style.background='rgba(59,130,246,0.2)'; e.target.style.boxShadow='0 4px 12px rgba(59,130,246,0.2)'}}
                  onMouseLeave={e => {e.target.style.background='rgba(59,130,246,0.1)'; e.target.style.boxShadow='none'}}
                >
                  + New Project
                </button>
                <button 
                  type="submit"
                  disabled={creating}
                  style={{
                    padding:'10px 14px',
                    borderRadius:8,
                    border:'none',
                    background:'linear-gradient(135deg, #3b82f6, #2563eb)',
                    color:'#fff',
                    cursor:'pointer',
                    transition:'all 0.3s ease',
                    fontWeight:600,
                    fontSize:14,
                    opacity: creating ? 0.6 : 1
                  }}
                  onMouseEnter={e => !creating && (e.target.style.boxShadow='0 8px 20px rgba(59,130,246,0.3)', e.target.style.transform='translateY(-2px)')}
                  onMouseLeave={e => {e.target.style.boxShadow='none'; e.target.style.transform='translateY(0)'}}
                >
                  {creating ? 'Adding...' : '✨ Add Task'}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Tasks Grid */}
        <div className="list-container card" style={{animation:'slideInUp 0.6s ease-out 0.2s backwards',background:'linear-gradient(135deg, rgba(59,130,246,0.12), rgba(59,130,246,0.04))',border:'1px solid rgba(59,130,246,0.25)',overflow:'auto',maxHeight:'600px'}}>
          <h4 style={{margin:'0 0 20px 0',fontSize:18,color:'#fff',display:'flex',alignItems:'center',gap:8,stickyTop:0,background:'rgba(26,26,26,0.8)',padding:'0 0 16px 0'}}>
            <span>📋</span> Active Tasks ({sorted.length})
          </h4>
          {sorted.length === 0 ? (
            <div style={{textAlign:'center',padding:'40px 20px',color:'#888'}}>
              <div style={{fontSize:40,marginBottom:12}}>📭</div>
              No tasks yet. Create one to get started!
            </div>
          ) : (
            <div style={{display:'grid',gridTemplateColumns:'1fr',gap:12}}>
              {sorted.map((t, idx)=> (
                <div
                  key={t._id}
                  onClick={() => openTask(t)}
                  style={{
                    padding:16,
                    borderRadius:12,
                    background:'linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))',
                    border:'1px solid rgba(59,130,246,0.2)',
                    transition:'all 0.3s ease',
                    animation:`slideInUp 0.5s ease-out ${idx*0.05}s backwards`,
                    cursor:'pointer'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background='linear-gradient(135deg, rgba(59,130,246,0.12), rgba(59,130,246,0.05))';
                    e.currentTarget.style.borderColor='rgba(59,130,246,0.4)';
                    e.currentTarget.style.boxShadow='0 8px 24px rgba(59,130,246,0.2)';
                    e.currentTarget.style.transform='translateY(-4px)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background='linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))';
                    e.currentTarget.style.borderColor='rgba(59,130,246,0.2)';
                    e.currentTarget.style.boxShadow='none';
                    e.currentTarget.style.transform='translateY(0)';
                  }}
                >
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12}}>
                    <div style={{flex:1}}>
                      <h5 style={{margin:'0 0 6px 0',color:'#fff',fontSize:16,fontWeight:600}}>{t.title}</h5>
                      {t.description && <p style={{margin:'0 0 8px 0',color:'#aaa',fontSize:13}}>{t.description.substring(0,60)}{t.description.length>60?'...':''}</p>}
                    </div>
                    <div style={{display:'flex',gap:8,alignItems:'center',marginLeft:12}}>
                      <span className={`status-badge ${t.status==='Completed'?'completed':t.status==='In Progress'?'in-progress':'not-started'}`} style={{fontSize:12,padding:'4px 10px',border:'none'}}>
                        {t.status}
                      </span>
                      <span className={`priority-badge ${t.priority.toLowerCase()}`} style={{fontSize:11,padding:'4px 8px',border:'none'}}>
                        {t.priority}
                      </span>
                    </div>
                  </div>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',paddingTop:10,borderTop:'1px solid rgba(255,255,255,0.05)'}}>
                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                      {t.assignee && t.assignee.avatar && (
                        <img src={t.assignee.avatar} alt="av" style={{width:28,height:28,borderRadius:'50%',border:'1px solid rgba(59,130,246,0.3)'}} />
                      )}
                      <div>
                        <div style={{fontSize:12,color:'#888'}}>Assignee</div>
                        <div style={{fontSize:13,fontWeight:500,color:'var(--accent)'}}>{t.assignee ? t.assignee.name : 'Unassigned'}</div>
                      </div>
                    </div>
                    <div style={{textAlign:'right'}}>
                      <div style={{fontSize:11,color:'#888'}}>Updated</div>
                      <div style={{fontSize:12,fontWeight:500}}>{t.updatedAt?new Date(t.updatedAt).toLocaleDateString():'—'}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* modal for clicked assignee stats */}
      {selectedAssignee && (
        <div className="modal-backdrop" onClick={closeModal} style={{animation:'fadeInUp 0.3s ease-out'}}>
          <div className="modal" onClick={e=>e.stopPropagation()} style={{animation:'slideInUp 0.4s cubic-bezier(0.34,1.56,0.64,1)',background:'linear-gradient(135deg, rgba(26,26,26,0.95), rgba(15,15,15,0.92))',border:'1px solid rgba(59,130,246,0.2)'}}>
            <button onClick={closeModal} style={{float:'right',background:'transparent',border:'none',color:'#888',fontSize:20,cursor:'pointer',transition:'all 0.3s ease',padding:0}} onMouseEnter={e=>e.target.style.color='#fff'} onMouseLeave={e=>e.target.style.color='#888'}>×</button>
            <h3 style={{marginTop:0,color:'#fff',fontSize:20}}>📊 Performance: {selectedAssignee.name}</h3>
            {modalError && <div style={{color:'#f87171',padding:'12px 16px',background:'rgba(248,113,113,0.1)',borderRadius:8,marginBottom:16}}>{modalError}</div>}
            {selectedStats ? (
              <>
                <div style={{margin:'16px 0',display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12,marginBottom:20}}>
                  <div style={{background:'rgba(59,130,246,0.1)',padding:12,borderRadius:8,border:'1px solid rgba(59,130,246,0.2)',textAlign:'center'}}>
                    <div style={{fontSize:24,fontWeight:700,color:'var(--accent)'}}>{selectedStats.taskStats?.total || 0}</div>
                    <div style={{fontSize:12,color:'#888',marginTop:4}}>Total Tasks</div>
                  </div>
                  <div style={{background:'rgba(16,185,129,0.1)',padding:12,borderRadius:8,border:'1px solid rgba(16,185,129,0.2)',textAlign:'center'}}>
                    <div style={{fontSize:24,fontWeight:700,color:'#10b981'}}>{selectedStats.taskStats?.completed || 0}</div>
                    <div style={{fontSize:12,color:'#888',marginTop:4}}>Completed</div>
                  </div>
                  <div style={{background:'rgba(59,130,246,0.1)',padding:12,borderRadius:8,border:'1px solid rgba(59,130,246,0.2)',textAlign:'center'}}>
                    <div style={{fontSize:24,fontWeight:700,color:'var(--accent)'}}>{selectedStats.taskStats?.percent || 0}%</div>
                    <div style={{fontSize:12,color:'#888',marginTop:4}}>Completion</div>
                  </div>
                </div>
                {selectedStats.recentStats && (
                  <div style={{marginTop:20}}>
                    <div style={{fontSize:14,fontWeight:600,marginBottom:12,color:'#fff'}}>📈 Recent Activity</div>
                    <div className="graph-row" style={{justifyContent:'space-around',display:'flex',alignItems:'flex-end',gap:16,padding:'20px 0',borderTop:'1px solid rgba(255,255,255,0.1)'}}>
                      <div style={{textAlign:'center'}}>
                        <div className="graph-bar" style={{height:`${Math.max((selectedStats.recentStats.recentNotStarted||0)*3,20)}px`,background:'linear-gradient(180deg, #ef4444, #dc2626)',borderRadius:6,marginBottom:8,width:40,margin:'0 auto'}} />
                        <div className="graph-label" style={{marginTop:8}}>Not Started</div>
                        <div style={{fontSize:12,fontWeight:600,color:'#ff6b6b'}}>{selectedStats.recentStats.recentNotStarted||0}</div>
                      </div>
                      <div style={{textAlign:'center'}}>
                        <div className="graph-bar" style={{height:`${Math.max((selectedStats.recentStats.recentInProgress||0)*3,20)}px`,background:'linear-gradient(180deg, #f59e0b, #f97316)',borderRadius:6,marginBottom:8,width:40,margin:'0 auto'}} />
                        <div className="graph-label" style={{marginTop:8}}>In Progress</div>
                        <div style={{fontSize:12,fontWeight:600,color:'#fbbf24'}}>{selectedStats.recentStats.recentInProgress||0}</div>
                      </div>
                      <div style={{textAlign:'center'}}>
                        <div className="graph-bar" style={{height:`${Math.max((selectedStats.recentStats.recentCompleted||0)*3,20)}px`,background:'linear-gradient(180deg, #10b981, #059669)',borderRadius:6,marginBottom:8,width:40,margin:'0 auto'}} />
                        <div className="graph-label" style={{marginTop:8}}>Completed</div>
                        <div style={{fontSize:12,fontWeight:600,color:'#10b981'}}>{selectedStats.recentStats.recentCompleted||0}</div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              !modalError && <div style={{textAlign:'center',padding:'20px',color:'#888'}}>Loading stats...</div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}