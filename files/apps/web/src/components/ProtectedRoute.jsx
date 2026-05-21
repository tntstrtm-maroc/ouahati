import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const { t } = useSettings();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[var(--green-deep)] to-[var(--green-mid)]">
        <div className="text-white text-2xl font-cairo">{t('protected.loading')}</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;