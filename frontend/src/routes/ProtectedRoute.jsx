import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/common/UI';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user, loading, getDashboardPath } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoader label="Checking session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={getDashboardPath(user?.role)} replace />;
  }

  return children;
};

export default ProtectedRoute;
