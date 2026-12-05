import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { Shell } from './components/Shell';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { InvestorFlow } from './pages/investor/InvestorFlow';
import { AnalystCases } from './pages/analyst/AnalystCases';
import { AnalystCaseDetail } from './pages/analyst/AnalystCaseDetail';

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted" style={{ textAlign: 'center', marginTop: 40 }}>…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireRole({ role, children }: { role: 'investidor' | 'analista'; children: ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== role) return <Navigate to={user ? (user.role === 'analista' ? '/analyst' : '/onboarding') : '/login'} replace />;
  return <>{children}</>;
}

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'analista' ? '/analyst' : '/onboarding'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<HomeRedirect />} />
      <Route
        path="/onboarding"
        element={
          <RequireAuth>
            <RequireRole role="investidor">
              <Shell>
                <InvestorFlow />
              </Shell>
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/analyst"
        element={
          <RequireAuth>
            <RequireRole role="analista">
              <Shell>
                <AnalystCases />
              </Shell>
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route
        path="/analyst/:id"
        element={
          <RequireAuth>
            <RequireRole role="analista">
              <Shell>
                <AnalystCaseDetail />
              </Shell>
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
