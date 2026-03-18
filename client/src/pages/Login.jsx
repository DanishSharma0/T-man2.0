import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api, { setToken } from '../services/api'
import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import { validateFormField } from '../utils/validation'

export default function Login(){
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const { login } = useContext(AuthContext)
  const nav = useNavigate()

  const validateField = (fieldName, value) => {
    const validation = validateFormField(fieldName, value)
    setFieldErrors(prev => {
      if (validation.valid) {
        const updated = { ...prev }
        delete updated[fieldName]
        return updated
      } else {
        return {
          ...prev,
          [fieldName]: validation.message
        }
      }
    })
    return validation.valid
  }

  const handleEmailChange = (e) => {
    const value = e.target.value
    setEmail(value)
    if (value) validateField('email', value)
  }

  const handlePasswordChange = (e) => {
    const value = e.target.value
    setPassword(value)
    if (value) validateField('password', value)
  }

  const validateForm = () => {
    const errors = {}
    const emailValidation = validateFormField('email', email)
    if (!emailValidation.valid) errors.email = emailValidation.message
    const passwordValidation = validateFormField('password', password)
    if (!passwordValidation.valid) errors.password = passwordValidation.message
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!validateForm()) return
    setLoading(true)
    try{
      const res = await api.post('/auth/login', { email, password })
      const { token, user } = res.data
      setToken(token)
      // store in context and localStorage
      login(user, token)
      nav('/dashboard')
    }catch(err){
      setError(err?.response?.data?.message || 'Login failed. Please check your credentials.')
    }finally{ setLoading(false) }
  }

  return (
    <div className="login-container">
      <div className="login-navbar">
        <Link to="/" className="login-navbar-brand">T-MAN</Link>
        <div style={{display:'flex',gap:20}}>
          <a href="#features" className="login-navbar-link">Features</a>
          <a href="#pricing" className="login-navbar-link">Pricing</a>
          <Link to="/signup" className="login-navbar-link">Sign up</Link>
        </div>
      </div>

      <div className="login-content">
        <div className="login-box">
          <div className="login-bg"></div>
          <div className="login-right">
            <form className="login-card-new" onSubmit={submit}>
              <div>
                <h2 style={{marginTop:0,marginBottom:8,fontSize:24}}>Welcome back</h2>
                <div style={{color:'rgba(255,255,255,0.7)',marginBottom:24,fontSize:13}}>Sign in to continue</div>
                {error && <div style={{color:'#ff6b6b',marginBottom:16,fontSize:13,padding:10,background:'rgba(255,107,107,0.1)',borderRadius:6}}>{error}</div>}
                
                <label style={{fontSize:12,color:'rgba(255,255,255,0.8)',display:'block',marginBottom:6}}>Email</label>
                <input className="login-input-new" placeholder="demo@tman.com" value={email} onChange={handleEmailChange} onBlur={() => validateField('email', email)} style={{borderColor: fieldErrors.email ? '#ff6b6b' : 'rgba(255,255,255,0.2)'}} />
                {fieldErrors.email && <div style={{fontSize:11,color:'#ff6b6b',marginTop:4}}>{fieldErrors.email}</div>}
                
                <label style={{fontSize:12,color:'rgba(255,255,255,0.8)',display:'block',marginBottom:6,marginTop:14}}>Password</label>
                <input className="login-input-new" type="password" placeholder="Password" value={password} onChange={handlePasswordChange} onBlur={() => validateField('password', password)} style={{borderColor: fieldErrors.password ? '#ff6b6b' : 'rgba(255,255,255,0.2)'}} />
                {fieldErrors.password && <div style={{fontSize:11,color:'#ff6b6b',marginTop:4}}>{fieldErrors.password}</div>}
                
                <button className="login-btn-new" type="submit" disabled={loading || !email || !password || Object.keys(fieldErrors).length > 0}>{loading ? 'Signing in...' : 'Sign in'}</button>
                
                {/* <div style={{marginTop:12,fontSize:11,color:'rgba(255,255,255,0.5)'}}>Demo: demo@tman.com / password123</div> */}
              </div>
              
              <div style={{textAlign:'center',fontSize:13}}>
                <span style={{color:'rgba(255,255,255,0.6)'}}>Don't have account? </span>
                <Link to="/signup" style={{color:'#3b82f6',textDecoration:'none',fontWeight:500}}>Sign up</Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
