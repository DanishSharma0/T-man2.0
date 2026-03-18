import React from 'react';
import ProfileSection from '../components/ProfileSection';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

export default function Profile() {
  return (
    <div className="layout">
      <Sidebar />
      <main className="main">
        <Topbar />
        <div style={{marginTop:20}}>
          <ProfileSection />
        </div>
      </main>
    </div>
  );
}
