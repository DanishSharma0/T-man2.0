import React, { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import KanbanBoard from '../components/KanbanBoard';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

export default function Kanban() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadTasks = async () => {
      try {
        const r = await api.get('/tasks');
        setTasks(r.data);
        setError(null);
      } catch (err) {
        console.error(err);
        setError('Failed to load tasks');
        setTasks([]);
      } finally {
        setLoading(false);
      }
    };
    loadTasks();
  }, []);

  // memoize the columns structure so KanbanBoard doesn't rerender on unrelated updates
  const columns = useMemo(() => [
    { id: 'Not Started', title: 'Not Started', items: tasks.filter(t => t.status === 'Not Started') },
    { id: 'In Progress', title: 'In Progress', items: tasks.filter(t => t.status === 'In Progress') },
    { id: 'Completed', title: 'Completed', items: tasks.filter(t => t.status === 'Completed') },
    { id: 'Pending', title: 'Pending', items: tasks.filter(t => t.status === 'Pending') }
  ], [tasks]);

  const onDragEnd = (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    // optimistic update locally
    setTasks(prev => {
      const copy = [...prev];
      const idx = copy.findIndex(t => t._id === draggableId);
      if (idx !== -1) {
        copy[idx] = { ...copy[idx], status: destination.droppableId };
      }
      return copy;
    });

    api.patch(`/tasks/${draggableId}`, { status: destination.droppableId })
      .catch(err => {
        console.error(err);
        // revert by reloading from server
        api.get('/tasks').then(r => setTasks(r.data)).catch(console.error);
      });
  };

  if (loading) {
    return (
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Topbar />
          <div style={{padding:40,textAlign:'center',color:'#a3a3a3'}}>Loading tasks...</div>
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
          <h2>Kanban Board</h2>
          <KanbanBoard columns={columns} onDragEnd={onDragEnd} />
        </div>
      </main>
    </div>
  );
}
