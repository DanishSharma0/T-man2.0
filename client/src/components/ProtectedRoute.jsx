import React, { useContext } from 'react'
import { Navigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'

// roles: array of allowed role strings. if omitted, any authenticated user is allowed.
const ProtectedRoute = ({ children, roles }) => {
  const token = localStorage.getItem('tman_token')
  const { user, loading } = useContext(AuthContext)
  
  // While auth is being initialized, show loading state instead of blank
  if (loading) {
    return (
      <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',color:'#a3a3a3'}}>
        <div>Loading...</div>
      </div>
    );
  }
  
  if (!token || !user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />
  }
  return children
}

export default ProtectedRoute
