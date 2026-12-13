import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function ProtectedRoute({ children, requireAdminRole = false }) {
  const { loading, isAuthenticated, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="container section">
        <div className="empty-state">Verifying your parent session...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdminRole && !isAdmin) {
    return (
      <div className="container section">
        <div className="alert alert-danger">
          <strong>Access Denied:</strong> Administrator authorization is required to view this page.
        </div>
      </div>
    );
  }

  return children;
}
