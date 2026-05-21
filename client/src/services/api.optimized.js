import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000')

const client = axios.create({ baseURL: API_BASE + '/api' })

// Request cache for reducing redundant API calls
const requestCache = new Map();
const CACHE_DURATION = 30000; // 30 seconds

export function setToken(token){
  if(token) client.defaults.headers.common['Authorization'] = 'Bearer ' + token
  else delete client.defaults.headers.common['Authorization']
}

// Cached GET request to reduce redundant API calls
export function cachedGet(endpoint, duration = CACHE_DURATION) {
  const now = Date.now();
  const cached = requestCache.get(endpoint);
  
  // Return cached data if still valid
  if (cached && now - cached.timestamp < duration) {
    console.log(`✓ Cache hit for ${endpoint}`);
    return Promise.resolve(cached.data);
  }
  
  // Fetch fresh data and cache it
  return client.get(endpoint).then(res => {
    requestCache.set(endpoint, { 
      data: res.data, 
      timestamp: now 
    });
    console.log(`✓ Fetched and cached ${endpoint}`);
    return res.data;
  });
}

// Clear specific cache entry
export function invalidateCache(endpoint) {
  requestCache.delete(endpoint);
}

// Clear all cache
export function clearCache() {
  requestCache.clear();
}

// Auto-set token from localStorage when loaded in browser
if (typeof window !== 'undefined') {
  const t = localStorage.getItem('tman_token')
  if (t) setToken(t)
}

export default client
