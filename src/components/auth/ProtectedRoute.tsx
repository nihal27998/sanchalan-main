import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: 'admin' | 'telecaller';
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, userRole, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // If a specific role is required, check it
  if (requiredRole && userRole !== requiredRole) {
    // Redirect admin trying to access telecaller routes to admin dashboard
    if (userRole === 'admin' && requiredRole === 'telecaller') {
      return <Navigate to="/admin" replace />;
    }
    // Redirect telecaller trying to access admin routes to telecaller dashboard
    if (userRole === 'telecaller' && requiredRole === 'admin') {
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
}
