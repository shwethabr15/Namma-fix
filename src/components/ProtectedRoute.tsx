import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

export function getHomeRouteForRole(role: UserRole): string {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'official') return '/official/dashboard';
  return '/citizen/dashboard';
}

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F8FC]">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#0B1F3A] border-t-emerald-600 rounded-full animate-spin mx-auto" />
          <p className="text-sm text-slate-600">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  return <>{children}</>;
}
