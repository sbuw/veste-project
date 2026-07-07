import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { apiFetch } from '../lib/api';
import { motion } from 'motion/react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const setUser = useAuthStore((state) => state.setUser);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      setUser(data.user);
      navigate('/ideas');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-screen w-screen bg-[#0A0B10] flex flex-col md:flex-row overflow-hidden text-text-main">
      {/* Left side: branding/imagery */}
      <div className="hidden md:flex flex-1 bg-brand-accent text-white p-24 flex-col justify-between items-start relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] border-[60px] border-white rounded-full blur-3xl animate-pulse" />
           <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-white rounded-full blur-[120px] mix-blend-overlay" />
        </div>
        
        <h1 className="font-sans font-black text-9xl tracking-tighter leading-none z-10 uppercase">VESTE.</h1>
        <div className="space-y-8 z-10">
          <p className="text-4xl max-w-sm font-sans font-bold leading-tight">
            Центральный реестр студенческих инициатив и технологического совершенства.
          </p>
          <div className="h-1.5 w-24 bg-white" />
          <p className="font-mono text-[10px] uppercase tracking-[0.5em] text-white/60">SYS_CORE_V2.0 // ШЛЮЗ_АВТОРИЗАЦИИ</p>
        </div>
      </div>

      {/* Right side: login form */}
      <div className="flex-1 flex items-center justify-center p-12 bg-[#0F1117] relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-brand-accent/5 via-transparent to-transparent pointer-events-none" />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm space-y-12 relative z-10"
        >
          <div className="space-y-3">
            <h2 className="text-4xl font-sans font-bold tracking-tight text-white uppercase">Доступ в Систему</h2>
            <p className="text-text-muted font-sans text-sm border-l-2 border-brand-accent pl-4">Предоставьте действительные учетные данные для доступа в центральный репозиторий.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="font-mono text-[10px] uppercase font-bold tracking-[0.2em] text-text-muted ml-1 opacity-70">Личность персонала</label>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@university.edu"
                  className="w-full bg-white/5 border border-border rounded-xl p-4 font-sans text-lg text-text-main outline-none focus:border-brand-accent focus:bg-white/[0.08] focus:ring-4 focus:ring-brand-accent/10 transition-all placeholder:text-text-muted/20"
                />
              </div>
              <div className="space-y-2">
                <label className="font-mono text-[10px] uppercase font-bold tracking-[0.2em] text-text-muted ml-1 opacity-70">Код-пароль</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-border rounded-xl p-4 font-sans text-lg text-text-main outline-none focus:border-brand-accent focus:bg-white/[0.08] focus:ring-4 focus:ring-brand-accent/10 transition-all placeholder:text-text-muted/20"
                />
              </div>
            </div>

            {error && (
              <div className="text-rose-500 text-xs font-bold font-mono tracking-tight bg-rose-500/10 p-4 border border-rose-500/20 rounded-xl flex items-center gap-3">
                 <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                 ОТКАЗАНО_В_АВТОРИЗАЦИИ: {error.toUpperCase()}
              </div>
            )}

            <button
              disabled={isLoading}
              className="vintage-button w-full py-5 text-lg font-bold shadow-xl shadow-brand-accent/20"
            >
              {isLoading ? 'Проверка...' : 'Авторизовать вход'}
            </button>
          </form>

          <div className="pt-8 space-y-4">
            <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-text-muted/30 text-center">
              Ограниченный уровень доступа
            </div>
            <div className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl text-[10px] font-mono text-text-muted/50 text-center leading-relaxed backdrop-blur-sm">
              <span className="text-brand-accent font-bold">admin@veste.app</span> / password (АДМИН)<br/>
              <span className="text-brand-accent font-bold">user@veste.app</span> / password (ПОЛЬЗОВАТЕЛЬ)
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
