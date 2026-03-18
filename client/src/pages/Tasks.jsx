import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import AssigneeTasks from '../components/AssigneeTasks';
import ManagerTasks from '../components/ManagerTasks';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

export default function TasksPage() {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Topbar />
          <div style={{padding:40,textAlign:'center',color:'#a3a3a3'}}>Loading...</div>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Topbar />
          <div style={{padding:40,textAlign:'center',color:'#ef4444'}}>Unauthorized</div>
        </main>
      </div>
    );
  }

  if (user?.role === 'assignee') {
    return (
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Topbar />
          <div style={{marginTop:20}}>
            <AssigneeTasks />
          </div>
        </main>
      </div>
    );
  }

  // manager/admin gets full task manager
  if (user?.role === 'manager' || user?.role === 'admin') {
    return (
      <div className="layout">
        <Sidebar />
        <main className="main">
          <Topbar />
          <div style={{marginTop:20}}>
            <ManagerTasks />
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
        <div style={{padding:40,textAlign:'center',color:'#ef4444'}}>Unauthorized</div>
      </main>
    </div>
  );
}