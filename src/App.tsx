import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './store/authStore';
import { apiFetch } from './lib/api';

// Pages
import LoginPage from './pages/LoginPage';
import IdeasPage from './pages/IdeasPage';
import ExchangesPage from './pages/ExchangesPage';
import ExchangeDetailPage from './pages/ExchangeDetailPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import TeamsPage from './pages/TeamsPage';
import ProfilePage from './pages/ProfilePage';
import ModerationPage from './pages/ModerationPage';
import CuratorPage from './pages/CuratorPage';
import Layout from './components/Layout';

const queryClient = new QueryClient();

export default function App() {
  const { user, setUser, isLoading } = useAuthStore();

  useEffect(() => {
    apiFetch('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, [setUser]);

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#0A0B10] text-white">
        <div className="relative">
          <div className="font-display font-bold text-5xl tracking-tighter mb-4">VESTE.</div>
          <div className="absolute -bottom-2 left-0 h-1 bg-indigo-500 transition-all duration-1000 animate-[loading-bar_2s_infinite]" style={{ width: '10%' }} />
        </div>
        <div className="mt-8 font-mono text-[10px] text-slate-500 uppercase tracking-[0.4em] animate-pulse">Initializing System</div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/ideas" />} />
          
          <Route element={user ? <Layout /> : <Navigate to="/login" />}>
            <Route path="/ideas" element={<IdeasPage />} />
            <Route path="/exchanges" element={<ExchangesPage />} />
            <Route path="/exchanges/:id" element={<ExchangeDetailPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />
            <Route path="/teams" element={<TeamsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/moderation" element={<ModerationPage />} />
            <Route path="/curator" element={<CuratorPage />} />
            <Route path="/" element={<Navigate to="/ideas" />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
