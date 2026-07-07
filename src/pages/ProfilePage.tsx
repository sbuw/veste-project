import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { Settings, FileText, Briefcase, Users, Lightbulb, ExternalLink, Edit3, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'applications' | 'projects' | 'team' | 'ideas'>('applications');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: activity, isLoading } = useQuery<any>({
    queryKey: ['profile', 'activity'],
    queryFn: () => apiFetch('/api/profile/activity')
  });

  if (isLoading) return <div className="p-12 animate-pulse space-y-12"><div className="h-48 bg-brand/5" /></div>;

  const tabs = [
    { id: 'applications', label: 'Мои заявки', icon: FileText, count: activity?.applications?.length },
    { id: 'projects', label: 'Мои проекты', icon: Briefcase, count: activity?.projects?.length },
    { id: 'team', label: 'Моя команда', icon: Users, count: activity?.team ? 1 : 0 },
    { id: 'ideas', label: 'Мои идеи', icon: Lightbulb, count: activity?.ideas?.length },
  ];

  return (
    <div className="space-y-12">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-12">
        <div className="flex flex-col md:flex-row gap-10 items-start md:items-center">
          <div className="w-28 h-28 bg-brand-accent text-white flex items-center justify-center font-sans font-bold text-6xl rounded-2xl shadow-2xl relative overflow-hidden group">
            {user?.name[0]}{user?.surname[0]}
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent group-hover:opacity-0 transition-opacity" />
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-4">
               <span className="font-mono text-[11px] text-text-muted tracking-[0.2em] font-bold">ПОЛЬЗОВАТЕЛЬ // {user?.id?.slice(0, 8)}</span>
               <span className="vintage-tag border-brand-accent/30 text-brand-accent bg-brand-accent/5">
                 {user?.role === 'ADMIN' ? 'АДМИНИСТРАТОР' : user?.role === 'USER' ? 'ПОЛЬЗОВАТЕЛЬ' : user?.role}
               </span>
            </div>
            <h1 className="text-4xl md:text-6xl font-sans font-bold tracking-tight leading-none text-text-main">{user?.name} {user?.surname}</h1>
            <div className="text-sm font-sans text-text-muted flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>{user?.email}</span>
              <span className="w-1 h-1 rounded-full bg-border" />
              <span>Группа: {user?.groupName || 'Не указана'}</span>
            </div>
          </div>
        </div>
        <div className="flex justify-end">
           <button 
             onClick={() => setIsEditModalOpen(true)}
             className="vintage-button-outline flex items-center gap-3 py-3"
           >
             <Edit3 size={18} /> Редактировать профиль
           </button>
        </div>
      </header>

      {/* Promotional Banner (Small Version) */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative overflow-hidden rounded-3xl bg-brand-accent p-8 md:p-10 text-white shadow-xl shadow-brand-accent/10"
      >
        <div className="absolute top-0 right-0 w-1/2 h-full opacity-10 pointer-events-none">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent scale-150 transform translate-x-1/3" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-10">
          <div className="space-y-4 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              <span className="font-mono text-[8px] uppercase font-bold tracking-[0.2em]">Технологический Инкубатор 2024</span>
            </div>
            
            <h2 className="text-3xl md:text-4xl font-sans font-black tracking-tight leading-tight uppercase">
              Твоя идея — <br/>
              <span className="text-white/60 text-2xl md:text-3xl">наш технологический прорыв</span>
            </h2>
            
            <p className="text-sm md:text-base font-medium text-white/80 leading-relaxed">
              Превратите гипотезу в прототип. Мы даем ресурсы и спецов.
            </p>
          </div>
          
          <div className="flex items-center gap-6 shrink-0">
            <Link 
              to="/ideas"
              className="px-8 py-4 bg-white text-brand-accent rounded-xl font-sans font-black text-sm uppercase tracking-tight hover:scale-[1.05] active:scale-95 transition-all shadow-lg"
            >
              Перейти к банку
            </Link>
          </div>
        </div>
      </motion.div>

      <section className="space-y-8">
        <nav className="flex items-center gap-12 border-b border-border">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-3 pb-6 text-[10px] uppercase font-bold tracking-[0.2em] transition-all relative ${
                  isActive ? 'text-brand-accent' : 'text-text-muted hover:text-text-main'
                }`}
              >
                <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                {tab.label}
                {tab.count !== undefined && <span className={`text-[10px] font-mono ${isActive ? 'text-brand-accent' : 'text-text-muted/60'}`}>[{tab.count}]</span>}
                {isActive && <motion.div layoutId="profile-tab" className="absolute bottom-0 left-0 right-0 h-[3px] bg-brand-accent" />}
              </button>
            );
          })}
        </nav>

        <div className="min-h-[400px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="py-12"
            >
              {activeTab === 'applications' && <ActivityList items={activity?.applications} type="application" />}
              {activeTab === 'projects' && <ActivityList items={activity?.projects} type="project" />}
              {activeTab === 'team' && <TeamSection team={activity?.team} />}
              {activeTab === 'ideas' && <ActivityList items={activity?.ideas} type="idea" />}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <EditProfileModal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} />
    </div>
  );
}

function ActivityList({ items, type }: { items: any[]; type: string }) {
  if (!items?.length) return <EmptyState type={type} />;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {items.map((item, i) => (
        <div key={`${item.id}-${item.memberType || item.type || i}`} className="h-full">
          {type !== 'application' ? (
            <Link to={`/${type}s/${item.id}`} className="vintage-card group h-full cursor-pointer flex flex-col p-6">
              <div className="space-y-4 flex-1">
                 <div className="flex justify-between items-start">
                    <div className="font-mono text-[10px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2.5 py-1 rounded">
                      ID // {item.id}
                    </div>
                    {item.status && <ActivityBadge status={item.status} />}
                 </div>
                 <h4 className="text-xl font-bold group-hover:text-brand-accent transition-colors leading-tight text-text-main">«{item.title || item.projectTitle}»</h4>
                 {item.problem && <p className="text-sm text-text-muted line-clamp-3 leading-relaxed opacity-80">{item.problem}</p>}
              </div>
    
              <div className="pt-6 mt-auto border-t border-white/5 flex justify-between items-center">
                <div className="font-mono text-[11px] uppercase font-bold text-text-muted/60 tracking-[0.15em]">
                   {type === 'idea' ? 'Банк идей' : (item.memberType === 'INITIATOR' ? 'Инициатор' : 'Участник')}
                </div>
                <div className="p-2 rounded-lg bg-white/5 border border-border text-text-muted group-hover:bg-brand-accent group-hover:text-white group-hover:border-brand-accent transition-all ring-offset-card group-hover:ring-2 ring-brand-accent/20">
                  <ExternalLink size={14} />
                </div>
              </div>
            </Link>
          ) : (
            <div className="vintage-card group h-full flex flex-col p-6">
              <div className="space-y-4 flex-1">
                 <div className="flex justify-between items-start">
                    <div className="font-mono text-[10px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2.5 py-1 rounded">
                      ID // {item.id}
                    </div>
                    {item.status && <ActivityBadge status={item.status} />}
                 </div>
                 <h4 className="text-xl font-bold text-text-main leading-tight">«{item.title || item.projectTitle}»</h4>
                 {item.problem && <p className="text-sm text-text-muted line-clamp-3 leading-relaxed opacity-80">{item.problem}</p>}
              </div>
    
              <div className="pt-6 mt-auto border-t border-white/5 flex justify-between items-center">
                <div className="font-mono text-[11px] uppercase font-bold text-text-muted/60 tracking-[0.15em]">
                   {item.type === 'TEAM' ? 'Командная заявка' : 'Личная заявка'}
                </div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function TeamSection({ team }: { team: any }) {
  if (!team) return <EmptyState type="team" />;

  return (
    <div className="vintage-card max-w-xl relative overflow-hidden bg-gradient-to-br from-card to-brand-accent/[0.03] group">
      {/* Background Decorative Icon */}
      <div className="absolute -top-12 -right-12 p-8 opacity-[0.03] rotate-12 pointer-events-none text-brand-accent group-hover:scale-110 transition-transform duration-700">
        <Users size={240} />
      </div>
      
      <div className="space-y-8 relative z-10 flex flex-col h-full">
        <div className="flex justify-between items-start">
             <div className="space-y-2">
              <div className="font-mono text-[10px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2.5 py-1 rounded inline-block">
                 КОМАНДА // {team.id}
              </div>
              <div>
                <span className="vintage-tag border-brand-accent/40 text-brand-accent bg-brand-accent/10">
                   {team.role === 'LEADER' ? 'ЛИДЕР' : 'УЧАСТНИК'}
                </span>
              </div>
            </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-4xl md:text-5xl font-sans font-bold tracking-tight text-text-main uppercase leading-none">
            «{team.name}»
          </h2>
          <p className="text-lg font-sans text-text-muted leading-relaxed max-w-md font-medium">
             {team.description || "Описание команды отсутствует."}
          </p>
        </div>
        
        <div className="pt-8 mt-auto border-t border-white/5 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-mono text-[10px] uppercase font-bold tracking-widest text-text-muted">Статус: Активен</span>
          </div>
          
          <button className="group/btn relative px-6 py-2.5 rounded-xl overflow-hidden transition-all duration-300">
            <div className="absolute inset-0 bg-rose-500/10 group-hover/btn:bg-rose-500/20 transition-colors border border-rose-500/20" />
            <span className="relative z-10 text-[10px] uppercase font-bold text-rose-400 group-hover/btn:text-rose-300 tracking-widest flex items-center gap-2">
              Покинуть команду
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ type }: { type: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 space-y-4 rounded-3xl border border-dashed border-white/10 bg-white/[0.02]">
      <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-text-muted/20">
        {type === 'team' ? <Users size={32} /> : <FileText size={32} />}
      </div>
      <div className="text-center">
        <div className="text-[10px] uppercase tracking-[0.4em] font-bold text-text-muted/60 mb-2">Активных данных нет</div>
        <p className="text-sm text-text-muted/40 max-w-xs mx-auto">Здесь пока ничего нет. Начните работу с порталом, чтобы увидеть активность.</p>
      </div>
    </div>
  );
}

function ActivityBadge({ status }: { status: string }) {
  const norm = String(status || 'PENDING').toUpperCase().trim();
  const labels: Record<string, string> = { 
    PENDING: 'Ожидание', 
    ACCEPTED: 'Принято', 
    REJECTED: 'Отклонено', 
    APPROVED: 'Одобрено', 
    PENDING_MODERATION: 'На проверке',
    RECRUITING: 'Набор',
    IN_PROGRESS: 'В процессе',
    COMPLETED: 'Завершен',
    ACTIVE: 'Активна',
    CLOSED: 'Закрыта'
  };
  const colors: Record<string, string> = { 
    PENDING: 'bg-amber-500/10 text-amber-500 border-amber-500/20', 
    ACCEPTED: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20', 
    REJECTED: 'bg-rose-500/10 text-rose-500 border-rose-500/20', 
    APPROVED: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    RECRUITING: 'bg-brand-accent/10 text-brand-accent border-brand-accent/20',
    IN_PROGRESS: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    COMPLETED: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    ACTIVE: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    CLOSED: 'bg-rose-500/10 text-rose-500 border-rose-500/20'
  };
  return (
    <span className={`text-[11px] uppercase font-bold tracking-[0.15em] px-3 py-1.5 rounded-lg border ${colors[norm] || 'bg-white/5 border-border text-text-muted'}`}>
      {labels[norm] || norm}
    </span>
  );
}

function EditProfileModal({ isOpen, onClose }: any) {
  const { user, setUser } = useAuthStore();
  const [formData, setFormData] = useState({ name: user?.name || '', surname: user?.surname || '', groupName: user?.groupName || '' });
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (data: any) => apiFetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      setUser({ ...user!, ...formData });
      onClose();
    }
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[110] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-card w-full max-w-md p-8 md:p-10 rounded-2xl border border-border shadow-[0_0_50px_rgba(0,0,0,0.5)] relative"
      >
        <button onClick={onClose} className="absolute top-6 right-6 p-2 text-text-muted hover:text-text-main transition-colors">
          <X size={20} />
        </button>
        <div className="space-y-8">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight">Редактировать профиль</h2>
            <p className="text-sm text-text-muted">Обновите ваши персональные данные в системе.</p>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(formData); }} className="space-y-6">
            <div className="space-y-4">
              <FormField label="Имя" value={formData.name} onChange={(v: string) => setFormData({...formData, name: v})} required />
              <FormField label="Фамилия" value={formData.surname} onChange={(v: string) => setFormData({...formData, surname: v})} required />
              <FormField label="Группа" value={formData.groupName} onChange={(v: string) => setFormData({...formData, groupName: v})} />
            </div>
            <button className="vintage-button w-full py-4 text-sm font-bold uppercase tracking-widest">
              {mutation.isPending ? 'Сохранение...' : 'Подтвердить изменения'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

function FormField({ label, value, onChange, required = false }: any) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] uppercase tracking-widest font-bold text-text-muted ml-1">{label}</label>
      <input
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-white/5 border border-border rounded-xl p-4 text-sm font-sans text-text-main outline-none focus:border-brand-accent focus:bg-white/[0.08] focus:ring-4 focus:ring-brand-accent/10 transition-all placeholder:text-text-muted/30"
      />
    </div>
  );
}
