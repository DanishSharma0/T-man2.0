import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000')

const client = axios.create({ baseURL: API_BASE + '/api' })

export function setToken(token){
  if(token) client.defaults.headers.common['Authorization'] = 'Bearer ' + token
  else delete client.defaults.headers.common['Authorization']
}

// Auto-set token from localStorage when loaded in browser
if (typeof window !== 'undefined') {
  const t = localStorage.getItem('tman_token')
  if (t) setToken(t)
}

export default client
