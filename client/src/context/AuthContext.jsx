import React, { createContext, useState, useEffect } from 'react';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('tman_user');
    const token = localStorage.getItem('tman_token');
    
    if (stored && token) {
      try {
        let parsed = JSON.parse(stored);
        // if id missing but token present, decode it from token
        if (parsed && !parsed.id && token) {
          try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            if (payload && payload.id) {
              parsed = { ...parsed, id: payload.id };
            }
          } catch (e) {
            console.warn('failed to decode token', e);
          }
        }
        setUser(parsed);
      } catch (e) {
        console.warn('Failed to parse user from storage', e);
        localStorage.removeItem('tman_user');
      }
    }
    setLoading(false);
  }, []);

  const login = (userData, token) => {
    localStorage.setItem('tman_user', JSON.stringify(userData));
    localStorage.setItem('tman_token', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('tman_user');
    localStorage.removeItem('tman_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
