import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api, { setToken } from '../services/api';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

export default function AssigneeDashboardPro() {
  const { user } = useContext(AuthContext);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [progressMap, setProgressMap] = useState({});
  const [editingTask, setEditingTask] = useState(null);
  const [formData, setFormData] = useState({ status: '', progress: 0, remark: '' });

  const token = localStorage.getItem('tman_token');
  setToken(token);

  const fetchTasks = async () => {
    try {
      const res = await api.get('/tasks');
      setTasks(res.data || []);
    } catch (e) {
      console.error('Error fetching tasks:', e);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await api.get('/analytics/assignees');
      const map = {};
      (res.data || []).forEach(item => {
        map[item.assignee.id] = {
          percent: item.percent,
          total: item.total,
          completed: item.completed,
          name: item.assignee.name
        };
      });
      setProgressMap(map);
    } catch (e) {
      console.error('Analytics error:', e);
    }
  };

  useEffect(() => {
    Promise.all([fetchTasks(), fetchAnalytics()]).finally(() => setLoading(false));
  }, []);

  const activeTasks = tasks.filter(t => t.status !== 'Completed');
  const completedTasks = tasks.filter(t => t.status === 'Completed');

  const totalTasks = tasks.length;
  const completedCount = completedTasks.length;
  const completionPercent = totalTasks ? Math.round((completedCount / totalTasks) * 100) : 0;

  const handleEditTask = (task) => {
    setEditingTask(task._id);
    setFormData({
      status: task.status,
      progress: task.progress || 0,
      remark: task.remark || ''
    });
  };

  const handleSaveTask = async (taskId) => {
    try {
      await api.patch(`/tasks/${taskId}`, formData);
      setEditingTask(null);
      fetchTasks();
      fetchAnalytics();
    } catch (e) {
      console.error('Update error:', e);
      alert('Error updating task');
    }
  };

  const handleCancel = () => {
    setEditingTask(null);
  };

  if (loading) {
    return (
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Topbar />
          <div style={{ padding: 40 }}>Loading dashboard...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="layout">
      <Sidebar />
      <main className="main">
        <Topbar />

        {/* Personal Summary Section */}
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ marginTop: 0 }}>Your Performance</h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 12
            }}
          >
            <div className="card" style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(59,130,246,0.05))' }}>
              <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>Total Assigned</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#3b82f6' }}>{totalTasks}</div>
              <div style={{ fontSize: 11, color: '#666', marginTop: 4 }}>tasks assigned to you</div>
            </div>
            <div className="card" style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.1), rgba(16,185,129,0.05))' }}>
              <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>Completed</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#10b981' }}>{completedCount}</div>
              <div style={{ fontSize: 11, color: '#666', marginTop: 4 }}>tasks finished</div>
            </div>
            <div className="card" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.1), rgba(245,158,11,0.05))' }}>
              <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>Pending</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#f59e0b' }}>{activeTasks.length}</div>
              <div style={{ fontSize: 11, color: '#666', marginTop: 4 }}>tasks in progress</div>
            </div>
            <div className="card" style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(59,130,246,0.05))' }}>
              <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>Overall Progress</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#3b82f6' }}>{completionPercent}%</div>
              <div style={{ height: 4, background: '#333', borderRadius: 2, marginTop: 8, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${completionPercent}%`, background: '#3b82f6', transition: 'width 0.3s' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Active Tasks Section */}
        <div style={{ marginBottom: 32 }}>
          <h3 style={{ marginTop: 0, marginBottom: 12 }}>Active Tasks ({activeTasks.length})</h3>
          {activeTasks.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: '#888' }}>
              <div style={{ fontSize: 16, marginBottom: 8 }}>No active tasks</div>
              <div style={{ fontSize: 13 }}>All your tasks are completed!</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {activeTasks.map(task => (
                <div key={task._id} className="card" style={{ borderLeft: `4px solid ${task.priority === 'High' ? '#ef4444' : task.priority === 'Medium' ? '#f59e0b' : '#10b981'}` }}>
                  {editingTask === task._id ? (
                    // Edit Mode
                    <div>
                      <div style={{ marginBottom: 12 }}>
                        <label style={{ display: 'block', fontSize: 12, color: '#888', marginBottom: 4 }}>Status</label>
                        <select
                          value={formData.status}
                          onChange={e => setFormData({ ...formData, status: e.target.value })}
                          style={{
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1px solid rgba(255,255,255,0.1)',
                            background: 'rgba(255,255,255,0.02)',
                            color: '#fff',
                            fontSize: 14
                          }}
                        >
                          <option>Not Started</option>
                          <option>In Progress</option>
                          <option>Completed</option>
                        </select>
                      </div>

                      <div style={{ marginBottom: 12 }}>
                        <label style={{ display: 'block', fontSize: 12, color: '#888', marginBottom: 4 }}>Progress (%)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={formData.progress}
                          onChange={e => setFormData({ ...formData, progress: parseInt(e.target.value, 10) })}
                          style={{
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1px solid rgba(255,255,255,0.1)',
                            background: 'rgba(255,255,255,0.02)',
                            color: '#fff',
                            fontSize: 14
                          }}
                        />
                      </div>

                      <div style={{ marginBottom: 12 }}>
                        <label style={{ display: 'block', fontSize: 12, color: '#888', marginBottom: 4 }}>Work Report</label>
                        <textarea
                          value={formData.remark}
                          onChange={e => setFormData({ ...formData, remark: e.target.value })}
                          maxLength={500}
                          style={{
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1px solid rgba(255,255,255,0.1)',
                            background: 'rgba(255,255,255,0.02)',
                            color: '#fff',
                            fontSize: 13,
                            minHeight: 60,
                            fontFamily: 'inherit',
                            resize: 'vertical'
                          }}
                          placeholder="Add work notes..."
                        />
                        <div style={{ fontSize: 10, color: '#666', marginTop: 4 }}>
                          {formData.remark.length}/500
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={() => handleSaveTask(task._id)}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontWeight: 600,
                            fontSize: 12
                          }}
                        >
                          Save Update
                        </button>
                        <button
                          onClick={handleCancel}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            background: 'transparent',
                            color: '#cbd5e1',
                            border: '1px solid rgba(255,255,255,0.2)',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontWeight: 600,
                            fontSize: 12
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    // View Mode
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <h4 style={{ margin: 0, fontSize: 15, color: '#fff' }}>{task.title}</h4>
                        <div
                          className={`status-badge ${
                            task.status === 'Completed'
                              ? 'completed'
                              : task.status === 'In Progress'
                              ? 'in-progress'
                              : 'not-started'
                          }`}
                          style={{ padding: '4px 8px', fontSize: 11 }}
                        >
                          {task.status}
                        </div>
                      </div>

                      {task.project && (
                        <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>
                          Project: <strong>{task.project.name || 'N/A'}</strong>
                        </div>
                      )}

                      <div style={{ marginBottom: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                          <span style={{ color: '#888' }}>Progress</span>
                          <span style={{ fontWeight: 600, color: '#fff' }}>{task.progress || 0}%</span>
                        </div>
                        <div style={{ height: 6, background: '#333', borderRadius: 3, overflow: 'hidden' }}>
                          <div
                            style={{
                              height: '100%',
                              width: `${task.progress || 0}%`,
                              background:
                                task.progress >= 75
                                  ? '#10b981'
                                  : task.progress >= 50
                                  ? '#f59e0b'
                                  : '#ef4444',
                              transition: 'width 0.3s'
                            }}
                          />
                        </div>
                      </div>

                      {task.remark && (
                        <div style={{ marginBottom: 8, padding: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: 6 }}>
                          <div style={{ fontSize: 10, color: '#888', marginBottom: 4 }}>Work Notes</div>
                          <div style={{ fontSize: 13, lineHeight: 1.4, color: '#d0d0d0' }}>{task.remark}</div>
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#888', marginBottom: 8 }}>
                        <span>Priority: <strong style={{ color: task.priority === 'High' ? '#ef4444' : task.priority === 'Medium' ? '#f59e0b' : '#10b981' }}>{task.priority}</strong></span>
                        {task.dueDate && (
                          <span>Due: <strong>{new Date(task.dueDate).toLocaleDateString()}</strong></span>
                        )}
                      </div>

                      <button
                        onClick={() => handleEditTask(task)}
                        style={{
                          width: '100%',
                          padding: '10px',
                          background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                          border: 'none',
                          color: '#fff',
                          borderRadius: 8,
                          cursor: 'pointer',
                          fontWeight: 600,
                          fontSize: 13,
                          transition: 'all 0.3s ease'
                        }}
                      >
                        Update Progress
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Completed Tasks Section */}
        <div>
          <h3 style={{ marginTop: 0, marginBottom: 12 }}>Completed Tasks ({completedCount})</h3>
          {completedTasks.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 30, color: '#888' }}>
              <div style={{ fontSize: 14 }}>No completed tasks yet</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {completedTasks.map(task => (
                <div key={task._id} className="card" style={{ borderLeft: '4px solid #10b981', opacity: 0.8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <h4 style={{ margin: 0, fontSize: 14, color: '#cbd5e1' }}>
                      <span style={{ textDecoration: 'line-through', marginRight: 8 }}>✓</span>
                      {task.title}
                    </h4>
                    <div className="status-badge completed" style={{ padding: '4px 8px', fontSize: 11 }}>
                      Completed
                    </div>
                  </div>
                  {task.project && (
                    <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>
                      Project: {task.project.name}
                    </div>
                  )}
                  <div style={{ fontSize: 12, color: '#10b981', fontWeight: 500 }}>
                    Completed on {task.completedAt ? new Date(task.completedAt).toLocaleDateString() : new Date(task.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
