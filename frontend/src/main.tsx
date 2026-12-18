import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';
import App from './App.tsx';
import { AuthProvider } from './auth/AuthProvider.tsx';
import { CompanyProvider } from './company/CompanyProvider.tsx';
import { RequirePasswordChange } from './components/RequirePasswordChange.tsx';
import { PublicPqrsPage } from './pages/PublicPqrsPage.tsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 1 },
  },
});

export function Application() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, '');
  if (path === '/pqrs-publica') return <Navigate to="/public/pqrs" replace />;
  if (path === '/public/pqrs') return <PublicPqrsPage />;
  return (
    <AuthProvider>
      <RequirePasswordChange>
        <CompanyProvider>
          <App />
        </CompanyProvider>
      </RequirePasswordChange>
    </AuthProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Application />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
