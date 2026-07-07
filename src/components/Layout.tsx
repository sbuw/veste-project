import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { LogOut, User, Lightbulb, Briefcase, Users, ShieldCheck, LayoutDashboard } from 'lucide-react';
import { motion } from 'motion/react';

export default function Layout() {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Идеи', path: '/ideas', icon: Lightbulb },
    { name: 'Биржи', path: '/exchanges', icon: Briefcase },
    { name: 'Команды', path: '/teams', icon: Users },
    { name: 'Проекты', path: '/curator', icon: LayoutDashboard },
  ];

  if (user?.role === 'ADMIN') {
    navItems.push({ name: 'Модерация', path: '/moderation', icon: ShieldCheck });
  }

  return (
    <div className="flex h-screen bg-surface text-text-main font-sans antialiased overflow-hidden">
      {/* Left Navigation Rail */}
      <nav className="w-20 border-r border-border flex flex-col items-center py-8 gap-10 bg-card/40 backdrop-blur-md shrink-0">
        <Link to="/" className="font-sans font-bold text-2xl tracking-tighter mb-12 text-brand-accent hover:opacity-80 transition-all">
          V
        </Link>
        <div className="flex flex-col gap-8 flex-1 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`p-3 transition-all duration-300 relative group rounded-xl ${isActive ? 'text-brand-accent bg-brand-accent/10' : 'text-text-muted hover:text-text-main hover:bg-white/5'}`}
                title={item.name}
              >
                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                {isActive && (
                  <motion.div 
                    layoutId="nav-glow"
                    className="absolute -right-[41px] top-1/2 -translate-y-1/2 w-[3px] h-8 bg-brand-accent rounded-l-full shadow-[0_0_15px_rgba(99,102,241,0.5)]"
                  />
                )}
              </Link>
            );
          })}
        </div>
        
        <div className="flex flex-col gap-6 items-center">
          <Link
            to="/profile"
            className={`w-10 h-10 rounded-full flex items-center justify-center font-mono text-[11px] font-bold tracking-tighter transition-all ${
              location.pathname === '/profile' 
                ? 'bg-brand-accent text-white shadow-[0_0_15px_rgba(99,102,241,0.3)]' 
                : 'bg-white/5 border border-border text-text-muted hover:border-brand-accent/50'
            }`}
          >
            {user?.name[0]}{user?.surname[0]}
          </Link>
          <button
            onClick={handleLogout}
            className="text-text-muted hover:text-red-500 transition-colors mb-8 p-1"
          >
            <LogOut size={18} strokeWidth={1.5} />
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        <header className="px-10 py-6 flex justify-between items-center border-b border-border bg-card/20 backdrop-blur-sm">
          <div>
            <h2 className="font-mono text-[10px] font-semibold text-text-muted uppercase tracking-[0.2em] flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-accent animate-pulse" />
              ПОРТАЛ // {location.pathname.split('/')[1]?.toUpperCase() || 'ПАНОРАМА'}
            </h2>
          </div>
          <div className="flex items-center gap-6">
             <div className="text-right hidden sm:block">
               <div className="font-sans text-sm font-semibold text-text-main leading-none mb-1">{user?.name} {user?.surname}</div>
               <div className="text-[9px] text-text-muted font-mono tracking-widest uppercase opacity-70">USER // {user?.id?.slice(0, 8)}</div>
             </div>
          </div>
        </header>

        <section className="flex-1 overflow-y-auto px-10 py-12 scrollbar-thin scrollbar-thumb-border">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
            key={location.pathname}
            className="max-w-7xl mx-auto"
          >
            <Outlet />
          </motion.div>
        </section>
      </main>
    </div>
  );
}
