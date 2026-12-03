import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { useCompany } from '@/company/useCompany';
import type { UserRole } from '@/types';
import { canAccessArea } from '@/lib/modules';

export function ProtectedRoute({
  children,
  role,
  permission,
}: {
  children: ReactNode;
  role?: UserRole;
  permission?: string;
}) {
  const { user, loading } = useAuth();
  const { company } = useCompany();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (
    permission &&
    user.role !== 'admin' &&
    !(company?.permissions ?? []).includes(permission)
  ) {
    return <Navigate to="/" replace />;
  }

  if (role && user.role !== role) {
    // El área administrativa también es accesible para usuarios a quienes se
    // les asignaron módulos administrativos por permisos EN la compañía activa.
    const allowedByPermission =
      role === 'admin' &&
      canAccessArea(user.role, company?.permissions, 'admin');
    if (!allowedByPermission) {
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
}
