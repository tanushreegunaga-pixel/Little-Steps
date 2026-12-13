import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  isFirebaseConfigured,
  logoutParent,
  subscribeAuthState,
} from '../config/firebase.js';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [token, setToken] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const syncProfile = useCallback(async (user) => {
    if (!user) {
      setToken(null);
      setProfile(null);
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    try {
      const idToken = await user.getIdToken();
      setToken(idToken);
      const data = await api.getMyProfile(idToken);
      setProfile(data.profile);
      setIsAdmin(Boolean(data.isAdmin));
    } catch {
      setProfile(null);
      setIsAdmin(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return () => {};
    }
    const unsub = subscribeAuthState((user) => {
      setFirebaseUser(user);
      syncProfile(user);
    });
    return unsub;
  }, [syncProfile]);

  const refreshTokenAndProfile = useCallback(async () => {
    if (!firebaseUser) return null;
    const freshToken = await firebaseUser.getIdToken(true);
    setToken(freshToken);
    const data = await api.getMyProfile(freshToken);
    setProfile(data.profile);
    setIsAdmin(Boolean(data.isAdmin));
    return freshToken;
  }, [firebaseUser]);

  const logout = async () => {
    await logoutParent();
    setFirebaseUser(null);
    setToken(null);
    setProfile(null);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        token,
        profile,
        setProfile,
        isAdmin,
        loading,
        isAuthenticated: Boolean(firebaseUser && token),
        isFirebaseConfigured,
        refreshTokenAndProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
