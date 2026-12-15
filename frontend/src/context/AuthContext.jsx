import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as authApi from '../api/auth';
import { clearToken, getToken, saveToken, setSessionExpiredHandler } from '../api/client';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(getToken);
  const [loading, setLoading] = useState(false);

  const logout = useCallback(() => {
    clearToken();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(logout);
  }, [logout]);

  // After a page reload only the token is left, so look up who it belongs to.
  useEffect(() => {
    if (!token || user) return;
    authApi.getCurrentUser().then(setUser).catch(logout);
  }, [token, user, logout]);

  // Resolves to { success } or { success: false, error }.
  const startSession = async (signIn) => {
    setLoading(true);
    try {
      const session = await signIn();
      saveToken(session.token);
      setToken(session.token);
      setUser(session.user);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const login = (email, password) => startSession(() => authApi.login(email, password));
  const register = (email, password, name) => startSession(() => authApi.register(email, password, name));

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
