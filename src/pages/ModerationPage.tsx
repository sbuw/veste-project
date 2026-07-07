import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { Plus, Briefcase, Layers, Calendar, Check, X, Search, Filter, ShieldCheck, ArrowRight, Trash2, UserCog, Power, RefreshCcw, Lightbulb, Users, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Navigate, Link } from 'react-router-dom';

interface Exchange {
  id: string;
  title: string;
  description: string;
  deadline: string;
  status: 'ACTIVE' | 'CLOSED';
}

interface User {
  id: string;
  name: string;
  surname: string;
  email: string;
  role: 'USER' | 'ADMIN' | 'MODERATOR';
  groupName: string;
  createdAt: string;
}

interface ModerationProject {
  id: string;
  title: string;
  customer: string;
  status: 'RECRUITING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  exchangeTitle: string;
  initiatorName: string;
}

interface Idea {
  id: string;
  title: string;
  initiatorName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  createdAt: string;
}

function StatusBadge({ status }: { status: string }) {
  const norm = String(status || 'PENDING').toUpperCase().trim();
  const styles: Record<string, string> = {
    PENDING: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    APPROVED: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    REJECTED: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
  };
  const labels: Record<string, string> = { 
    PENDING: 'Модерация', 
    APPROVED: 'Одобрено', 
    REJECTED: 'Отклонено' 
  };
  
  const currentStyle = styles[norm] || 'bg-white/5 text-text-muted border-white/10';
  const currentLabel = labels[norm] || norm;
  
  return (
    <span className={`inline-flex items-center justify-center text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${currentStyle} min-w-[90px]`}>
      {currentLabel}
    </span>
  );
}

function CustomSelect({ 
  value, 
  onChange, 
  options, 
  placeholder = "Выберите...", 
  className = "",
  small = false
}: { 
  value: string, 
  onChange: (val: string) => void, 
  options: { value: string, label: string }[],
  placeholder?: string,
  className?: string,
  small?: boolean
}) {
  const [isOpen, setIsOpen] = useState(false);
  const currentOption = options.find(o => o.value === value);

  return (
    <div className={`relative ${className}`}>
      <button 
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between gap-2 rounded-xl transition-all hover:bg-white/10 text-left ${
          small ? 'px-3 py-1.5 bg-white/5 border border-white/10' : 'px-6 py-4 bg-white/5 border border-white/10'
        }`}
      >
        <span className={`${small ? 'text-[9px]' : 'text-[11px]'} font-bold uppercase tracking-widest ${!currentOption ? 'text-text-muted/40' : 'text-text-main'}`}>
          {currentOption ? currentOption.label : placeholder}
        </span>
        <ChevronDown size={small ? 12 : 14} className={`text-text-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      
      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-[150]" onClick={() => setIsOpen(false)} />
            <motion.div 
              initial={{ opacity: 0, y: 5, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 5, scale: 0.98 }}
              className={`absolute left-0 top-full mt-2 z-[160] bg-[#161616] border border-white/10 rounded-2xl shadow-2xl overflow-hidden py-2 ${
                small ? 'w-32 right-0 left-auto' : 'w-full'
              }`}
            >
              {options.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-5 py-3 font-bold uppercase tracking-widest transition-colors hover:bg-white/5 ${
                    small ? 'text-[9px] py-2' : 'text-[11px] py-3'
                  } ${
                    value === opt.value ? 'text-brand-accent bg-brand-accent/5' : 'text-text-muted hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ModerationPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'exchanges' | 'projects' | 'users' | 'ideas'>('exchanges');
  const [isExchangeModalOpen, setIsExchangeModalOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);

  // States for replacing window.confirm/prompt in Ideas
  const [deleteIdeaConfirmId, setDeleteIdeaConfirmId] = useState<string | null>(null);
  const [deleteUserConfirmId, setDeleteUserConfirmId] = useState<string | null>(null);
  const [rejectIdeaPromptId, setRejectIdeaPromptId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');
  const [deleteExchangeConfirmId, setDeleteExchangeConfirmId] = useState<string | null>(null);
  const [deleteProjectConfirmId, setDeleteProjectConfirmId] = useState<string | null>(null);
  const [convertingIdeaId, setConvertingIdeaId] = useState<string | null>(null);
  const [selectedExchangeId, setSelectedExchangeId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [ideaSearchQuery, setIdeaSearchQuery] = useState('');
  const [ideaStatusFilter, setIdeaStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [projectSearchQuery, setProjectSearchQuery] = useState('');
  const [projectStatusFilter, setProjectStatusFilter] = useState<'ALL' | 'RECRUITING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [exchangeSearchQuery, setExchangeSearchQuery] = useState('');
  const [exchangeStatusFilter, setExchangeStatusFilter] = useState<'ALL' | 'ACTIVE' | 'CLOSED'>('ALL');

  // Exchange Form State
  const [exchangeForm, setExchangeForm] = useState({
    title: '',
    description: '',
    deadline: ''
  });

  // Project Form State
  const [projectForm, setProjectForm] = useState({
    title: '',
    customer: '',
    problem: '',
    solution: '',
    result: '',
    resources: '',
    exchangeId: ''
  });

  // Queries
  const { data: exchanges } = useQuery<Exchange[]>({
    queryKey: ['exchanges'],
    queryFn: () => apiFetch('/api/exchanges')
  });

  const { data: modProjects } = useQuery<ModerationProject[]>({
    queryKey: ['moderation-projects'],
    queryFn: () => apiFetch('/api/moderation/projects'),
    enabled: activeTab === 'projects'
  });

  const { data: modUsers } = useQuery<User[]>({
    queryKey: ['moderation-users'],
    queryFn: () => apiFetch('/api/moderation/users'),
    enabled: activeTab === 'users'
  });

  const { data: modIdeas } = useQuery<Idea[]>({
    queryKey: ['ideas'],
    queryFn: () => apiFetch('/api/ideas'),
    enabled: activeTab === 'ideas'
  });

  // Mutations
  const createExchangeMutation = useMutation({
    mutationFn: (data: typeof exchangeForm) => apiFetch('/api/exchanges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exchanges'] });
      setIsExchangeModalOpen(false);
      setExchangeForm({ title: '', description: '', deadline: '' });
    },
    onError: (err: any) => alert(err.message)
  });

  const toggleExchangeStatus = useMutation({
    mutationFn: ({ id, status }: { id: string, status: string }) => apiFetch(`/api/moderation/exchanges/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['exchanges'] }),
    onError: (err: any) => alert(err.message)
  });

  const deleteExchange = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/moderation/exchanges/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['exchanges'] }),
    onError: (err: any) => alert(err.message)
  });

  const createProjectMutation = useMutation({
    mutationFn: (data: typeof projectForm) => apiFetch('/api/moderation/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exchanges'] });
      queryClient.invalidateQueries({ queryKey: ['moderation-projects'] });
      setIsProjectModalOpen(false);
      setProjectForm({ title: '', customer: '', problem: '', solution: '', result: '', resources: '', exchangeId: '' });
      alert('Проект успешно создан и добавлен на биржу');
    },
    onError: (err: any) => alert(err.message)
  });

  const updateProjectStatus = useMutation({
    mutationFn: ({ id, status }: { id: string, status: string }) => apiFetch(`/api/moderation/projects/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['moderation-projects'] }),
    onError: (err: any) => alert(err.message)
  });

  const deleteProject = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/moderation/projects/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['moderation-projects'] }),
    onError: (err: any) => alert(err.message)
  });

  const updateUserRole = useMutation({
    mutationFn: ({ id, role }: { id: string, role: string }) => apiFetch(`/api/moderation/users/${id}/role`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role })
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['moderation-users'] }),
    onError: (err: any) => alert(err.message)
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/moderation/users/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['moderation-users'] });
      setDeleteUserConfirmId(null);
    },
    onError: (err: any) => alert(err.message)
  });

  const deleteIdea = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/moderation/ideas/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ideas'] }),
    onError: (err: any) => alert(err.message)
  });

  const updateIdeaStatus = useMutation({
    mutationFn: ({ id, status, rejectionReason }: { id: string, status: string, rejectionReason?: string }) => apiFetch(`/api/ideas/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, rejectionReason })
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ideas'] }),
    onError: (err: any) => alert(err.message)
  });

  const convertIdeaMutation = useMutation({
    mutationFn: ({ ideaId, exchangeId }: { ideaId: string, exchangeId: string }) => apiFetch(`/api/moderation/ideas/${ideaId}/convert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exchangeId })
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ideas'] });
      queryClient.invalidateQueries({ queryKey: ['moderation-projects'] });
      setConvertingIdeaId(null);
      setSelectedExchangeId('');
      alert('Проект успешно создан из идеи');
    },
    onError: (err: any) => alert(err.message)
  });

  if (!user || user.role !== 'ADMIN') {
    return <Navigate to="/ideas" />;
  }

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div>
          <h1 className="font-display font-bold text-5xl md:text-7xl tracking-tighter text-text-main leading-none">
            МОДЕРАЦИЯ
          </h1>
          <p className="mt-6 text-text-muted text-lg max-w-2xl font-sans leading-relaxed">
            Центральное управление экосистемой: модерация идей, распределение ролей и контроль жизненного цикла проектов.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 p-1.5 bg-white/5 border border-white/10 rounded-2xl w-fit backdrop-blur-xl">
        {[
          { id: 'exchanges', label: 'БИРЖИ', icon: Briefcase },
          { id: 'projects', label: 'ПРОЕКТЫ', icon: Layers },
          { id: 'ideas', label: 'ИДЕИ', icon: Lightbulb },
          { id: 'users', label: 'УЧАСТНИКИ', icon: Users },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`group relative flex items-center gap-2.5 px-6 md:px-7 py-2.5 rounded-xl font-mono text-[10px] font-bold uppercase tracking-widest transition-all duration-300 ${
              activeTab === tab.id 
                ? 'text-white' 
                : 'text-text-muted hover:text-text-main hover:bg-white/5'
            }`}
          >
            {activeTab === tab.id && (
              <motion.div
                layoutId="activeTabBg"
                className="absolute inset-0 bg-brand-accent rounded-xl shadow-lg shadow-brand-accent/25"
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2.5">
              <tab.icon size={14} className={activeTab === tab.id ? 'text-white' : 'text-brand-accent group-hover:scale-110 transition-transform'} />
              {tab.label}
            </span>
          </button>
        ))}
      </div>

      <div className="min-h-[400px]">
        {activeTab === 'exchanges' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <h3 className="font-display text-2xl font-bold uppercase tracking-tight">Список бирж</h3>
              
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-3 px-4 py-2 bg-white/5 border border-white/10 rounded-xl">
                  <Search size={14} className="text-text-muted" />
                  <input 
                    type="text" 
                    placeholder="Поиск по названию..." 
                    value={exchangeSearchQuery}
                    onChange={(e) => setExchangeSearchQuery(e.target.value)}
                    className="bg-transparent border-none outline-none text-xs font-sans w-48 text-text-main placeholder:text-text-muted/30"
                  />
                </div>

                <div className="flex items-center gap-2 p-1 bg-white/5 border border-white/10 rounded-xl">
                  {[
                    { id: 'ALL', label: 'Все' },
                    { id: 'ACTIVE', label: 'Активны' },
                    { id: 'CLOSED', label: 'Закрыты' },
                  ].map(f => (
                    <button
                      key={f.id}
                      onClick={() => setExchangeStatusFilter(f.id as any)}
                      className={`px-4 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-widest transition-all ${
                        exchangeStatusFilter === f.id 
                          ? 'bg-brand-accent text-white shadow-lg shadow-brand-accent/20' 
                          : 'text-text-muted hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <button 
                  onClick={() => setIsExchangeModalOpen(true)}
                  className="flex items-center gap-3 px-6 py-3 bg-white text-surface rounded-xl font-mono text-[11px] font-black uppercase tracking-widest hover:bg-brand-accent hover:text-white transition-all shadow-xl shadow-white/5"
                >
                  <Plus size={18} /> Создать Биржу
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {(exchanges || [])
                .filter(ex => {
                  const matchesSearch = ex.title.toLowerCase().includes(exchangeSearchQuery.toLowerCase());
                  const matchesStatus = exchangeStatusFilter === 'ALL' || ex.status === exchangeStatusFilter;
                  return matchesSearch && matchesStatus;
                })
                .map((exp) => (
                <div key={exp.id} className="vintage-card p-8 group hover:border-brand-accent/30 transition-all flex flex-col">
                  <div className="flex justify-between items-start mb-6">
                    <div className="font-mono text-[10px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2.5 py-1 rounded">
                      БИРЖА // {exp.id}
                    </div>
                    <div className={`text-[10px] font-bold px-2 py-0.5 rounded border ${exp.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                      {exp.status === 'ACTIVE' ? 'АКТИВНА' : 'ЗАКРЫТА'}
                    </div>
                  </div>
                  <h4 className="text-xl font-bold mb-4 group-hover:text-brand-accent transition-colors uppercase">«{exp.title}»</h4>
                  <p className="text-sm text-text-muted mb-8 line-clamp-3 italic opacity-80">{exp.description}</p>
                  
                  <div className="mt-auto flex flex-col gap-4">
                    <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-text-muted font-mono text-[10px]">
                        <Calendar size={12} className="text-brand-accent" />
                        СРОК: {new Date(exp.deadline).toLocaleDateString('ru-RU')}
                      </div>
                    </div>
                    <div className="flex gap-2">
                       <button 
                         onClick={() => toggleExchangeStatus.mutate({ id: exp.id, status: exp.status === 'ACTIVE' ? 'CLOSED' : 'ACTIVE' })}
                         className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-white/5 border border-white/10 text-[10px] font-bold uppercase transition-all hover:bg-white/10"
                       >
                         <Power size={12} /> {exp.status === 'ACTIVE' ? 'ЗАКРЫТЬ' : 'ОТКРЫТЬ'}
                       </button>
                       {deleteExchangeConfirmId === exp.id ? (
                         <div className="flex items-center gap-2">
                           <span className="text-[10px] text-text-muted uppercase font-bold">Удалить?</span>
                           <button onClick={() => { deleteExchange.mutate(exp.id); setDeleteExchangeConfirmId(null); }} className="text-[10px] text-red-500 uppercase font-bold hover:underline">Да</button>
                           <button onClick={() => setDeleteExchangeConfirmId(null)} className="text-[10px] text-text-muted uppercase font-bold hover:underline">Нет</button>
                         </div>
                       ) : (
                         <button 
                           onClick={() => setDeleteExchangeConfirmId(exp.id)}
                           className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 transition-all"
                         >
                           <Trash2 size={16} />
                         </button>
                       )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <h3 className="font-display text-2xl font-bold uppercase tracking-tight">Полный реестр проектов</h3>
              
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-3 px-4 py-2 bg-white/5 border border-white/10 rounded-xl">
                  <Search size={14} className="text-text-muted" />
                  <input 
                    type="text" 
                    placeholder="Поиск по названию или автору..." 
                    value={projectSearchQuery}
                    onChange={(e) => setProjectSearchQuery(e.target.value)}
                    className="bg-transparent border-none outline-none text-xs font-sans w-48 text-text-main placeholder:text-text-muted/30"
                  />
                </div>

                <div className="flex items-center gap-2 p-1 bg-white/5 border border-white/10 rounded-xl">
                  {[
                    { id: 'ALL', label: 'Все' },
                    { id: 'RECRUITING', label: 'Набор' },
                    { id: 'IN_PROGRESS', label: 'В работе' },
                    { id: 'COMPLETED', label: 'Завершены' },
                    { id: 'CANCELLED', label: 'Отменены' },
                  ].map(f => (
                    <button
                      key={f.id}
                      onClick={() => setProjectStatusFilter(f.id as any)}
                      className={`px-4 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-widest transition-all ${
                        projectStatusFilter === f.id 
                          ? 'bg-brand-accent text-white shadow-lg shadow-brand-accent/20' 
                          : 'text-text-muted hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <button 
                  onClick={() => setIsProjectModalOpen(true)}
                  className="flex items-center gap-3 px-6 py-3 bg-white text-surface rounded-xl font-mono text-[11px] font-black uppercase tracking-widest hover:bg-brand-accent hover:text-white transition-all shadow-xl shadow-white/5"
                >
                  <Plus size={18} /> Создать Проект
                </button>
              </div>
            </div>

            <div className="grid gap-4">
              {(modProjects || [])
                .filter(project => {
                  const matchesSearch = 
                    project.title.toLowerCase().includes(projectSearchQuery.toLowerCase()) || 
                    project.initiatorName.toLowerCase().includes(projectSearchQuery.toLowerCase()) ||
                    project.exchangeTitle?.toLowerCase().includes(projectSearchQuery.toLowerCase());
                  const matchesStatus = projectStatusFilter === 'ALL' || project.status === projectStatusFilter;
                  return matchesSearch && matchesStatus;
                })
                .map((project) => (
                <div key={project.id} className="p-6 rounded-2xl border border-white/10 bg-white/[0.04] flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-white/[0.08] transition-all">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <h4 className="text-lg font-bold uppercase tracking-tight">«{project.title}»</h4>
                      <div className="font-mono text-[10px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2.5 py-1 rounded">
                        ПРОЕКТ // {project.id}
                      </div>
                    </div>
                    <div className="text-xs text-text-muted font-medium flex flex-wrap gap-x-4 gap-y-1">
                      <span className="flex items-center gap-1.5"><Briefcase size={12} className="text-brand-accent" /> {project.exchangeTitle || 'ЛОКАЛЬНЫЙ'}</span>
                      <span className="flex items-center gap-1.5"><Users size={12} className="text-brand-accent" /> {project.initiatorName}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <CustomSelect 
                      value={project.status}
                      onChange={(val) => updateProjectStatus.mutate({ id: project.id, status: val as any })}
                      small
                      options={[
                        { value: 'RECRUITING', label: 'НАБОР' },
                        { value: 'IN_PROGRESS', label: 'В РАБОТЕ' },
                        { value: 'COMPLETED', label: 'ЗАВЕРШЕН' },
                        { value: 'CANCELLED', label: 'ОТМЕНЕН' },
                      ]}
                    />

                    <Link to={`/projects/${project.id}`} className="p-2 rounded-lg bg-brand-accent/10 border border-brand-accent/20 text-brand-accent hover:bg-brand-accent/20 transition-all">
                      <ArrowRight size={16} />
                    </Link>
                    
                    {deleteProjectConfirmId === project.id ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-text-muted uppercase font-bold">Удалить?</span>
                        <button onClick={() => { deleteProject.mutate(project.id); setDeleteProjectConfirmId(null); }} className="text-[10px] text-red-500 uppercase font-bold hover:underline">Да</button>
                        <button onClick={() => setDeleteProjectConfirmId(null)} className="text-[10px] text-text-muted uppercase font-bold hover:underline">Нет</button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => setDeleteProjectConfirmId(project.id)}
                        className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'ideas' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <h3 className="font-display text-2xl font-bold uppercase tracking-tight">Инкубатор идей</h3>
              
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-3 px-4 py-2 bg-white/5 border border-white/10 rounded-xl">
                  <Search size={14} className="text-text-muted" />
                  <input 
                    type="text" 
                    placeholder="Поиск по названию или автору..." 
                    value={ideaSearchQuery}
                    onChange={(e) => setIdeaSearchQuery(e.target.value)}
                    className="bg-transparent border-none outline-none text-xs font-sans w-48 text-text-main placeholder:text-text-muted/30"
                  />
                </div>

                <div className="flex items-center gap-2 p-1 bg-white/5 border border-white/10 rounded-xl">
                  {[
                    { id: 'ALL', label: 'Все' },
                    { id: 'PENDING', label: 'На модерации' },
                    { id: 'APPROVED', label: 'Одобрено' },
                    { id: 'REJECTED', label: 'Отклонено' },
                  ].map(f => (
                    <button
                      key={f.id}
                      onClick={() => setIdeaStatusFilter(f.id as any)}
                      className={`px-4 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-widest transition-all ${
                        ideaStatusFilter === f.id 
                          ? 'bg-brand-accent text-white shadow-lg shadow-brand-accent/20' 
                          : 'text-text-muted hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-4">
              {(modIdeas || [])
                .filter(idea => {
                  const matchesSearch = 
                    idea.title.toLowerCase().includes(ideaSearchQuery.toLowerCase()) || 
                    idea.initiatorName.toLowerCase().includes(ideaSearchQuery.toLowerCase());
                  const matchesStatus = ideaStatusFilter === 'ALL' || idea.status === ideaStatusFilter;
                  return matchesSearch && matchesStatus;
                })
                .map((idea) => (
                <div key={idea.id} className="p-6 rounded-2xl border border-white/10 bg-white/[0.04] flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-white/[0.08] transition-all">
                   <div className="space-y-1">
                    <h4 className="text-lg font-bold italic opacity-90">«{idea.title}»</h4>
                    <div className="text-xs text-text-muted flex items-center gap-4">
                      <span className="flex items-center gap-1.5"><Users size={12} className="text-brand-accent" /> {idea.initiatorName}</span>
                      <span className="flex items-center gap-1.5"><Calendar size={12} className="text-brand-accent" /> {new Date(idea.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {rejectIdeaPromptId === idea.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Причина отказа..."
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          className="bg-background-light border border-white/10 rounded px-2 py-1 text-xs text-text-main w-32 focus:outline-none focus:border-rose-500/50"
                        />
                        <button
                          onClick={() => {
                            if (rejectReason.trim()) {
                              updateIdeaStatus.mutate({ id: idea.id, status: 'REJECTED', rejectionReason: rejectReason });
                              setRejectIdeaPromptId(null);
                              setRejectReason('');
                            }
                          }}
                          className="text-[10px] uppercase font-bold text-rose-500 hover:text-rose-400"
                        >
                          ОК
                        </button>
                        <button
                          onClick={() => {
                            setRejectIdeaPromptId(null);
                            setRejectReason('');
                          }}
                          className="text-[10px] uppercase font-bold text-text-muted hover:text-white"
                        >
                          Отмена
                        </button>
                      </div>
                    ) : (
                      <>
                        <StatusBadge status={idea.status} />

                        {(!idea.status || String(idea.status).toUpperCase() === 'PENDING') && (
                          <>
                            <div className="h-6 w-px bg-white/10 mx-1" />
                            <button 
                              onClick={() => updateIdeaStatus.mutate({ id: idea.id, status: 'APPROVED' })}
                              className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/20 transition-all"
                              title="Утвердить"
                            >
                              <Check size={16} />
                            </button>
                            <button 
                              onClick={() => {
                                setRejectIdeaPromptId(idea.id);
                                setRejectReason('');
                              }}
                              className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 transition-all"
                              title="Отклонить"
                            >
                              <X size={16} />
                            </button>
                          </>
                        )}

                        {String(idea.status).toUpperCase() === 'APPROVED' && (
                          <button 
                            onClick={() => setConvertingIdeaId(idea.id)}
                            className="p-2 rounded-lg bg-brand-accent/10 border border-brand-accent/20 text-brand-accent hover:bg-brand-accent/20 transition-all ml-1"
                            title="Создать проект"
                          >
                            <Plus size={16} />
                          </button>
                        )}
                        
                        {deleteIdeaConfirmId === idea.id ? (
                          <div className="flex items-center gap-2 ml-2">
                            <span className="text-[10px] text-text-muted uppercase font-bold">Точно?</span>
                            <button onClick={() => { deleteIdea.mutate(idea.id); setDeleteIdeaConfirmId(null); }} className="text-[10px] text-red-500 uppercase font-bold hover:underline">Да</button>
                            <button onClick={() => setDeleteIdeaConfirmId(null)} className="text-[10px] text-text-muted uppercase font-bold hover:underline">Нет</button>
                          </div>
                        ) : (
                          <button 
                            onClick={() => setDeleteIdeaConfirmId(idea.id)}
                            className="p-2 rounded-lg bg-white/5 border border-white/10 text-text-muted hover:text-red-500 transition-all ml-1"
                            title="Удалить"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center">
              <h3 className="font-display text-2xl font-bold uppercase tracking-tight">Реестр участников</h3>
              <div className="flex items-center gap-3 px-4 py-2 bg-white/5 border border-white/10 rounded-xl">
                <Search size={14} className="text-text-muted" />
                <input 
                  type="text" 
                  placeholder="Поиск по фамилии или email..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent border-none outline-none text-xs font-sans w-48 text-text-main placeholder:text-text-muted/30"
                />
              </div>
            </div>
            
            <div className="grid gap-3">
              {(modUsers || [])
                .filter(u => 
                  u.surname.toLowerCase().includes(searchQuery.toLowerCase()) || 
                  u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  u.email.toLowerCase().includes(searchQuery.toLowerCase())
                )
                .map((u) => (
                <div key={u.id} className="group p-4 rounded-2xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] hover:border-white/10 transition-all flex items-center justify-between gap-6">
                  <div className="flex items-center gap-6 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-brand-accent/10 flex items-center justify-center text-brand-accent font-black text-sm uppercase">
                      {u.name[0]}{u.surname[0]}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="font-bold text-text-main truncate text-base">{u.name} {u.surname}</span>
                        <span className="font-mono text-[8px] font-black tracking-[0.2em] uppercase bg-white/5 text-text-muted/60 px-2 py-0.5 rounded-md border border-white/5">
                          #{u.id}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-[10px] text-text-muted font-mono">
                        <span className="flex items-center gap-1.5 grayscale opacity-60">
                           {u.email}
                        </span>
                        {u.groupName && (
                          <span className="flex items-center gap-1.5">
                            <Layers size={10} className="text-brand-accent/40" /> {u.groupName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-8">
                    <div className="flex flex-col items-end gap-1">
                      <span className="font-mono text-[8px] uppercase font-bold text-text-muted tracking-widest">Роль в системе</span>
                      <CustomSelect 
                        value={u.role} 
                        onChange={(role) => updateUserRole.mutate({ id: u.id, role: role as any })} 
                        small
                        options={[
                          { value: 'USER', label: 'УЧАСТНИК' },
                          { value: 'MODERATOR', label: 'МОДЕРАТОР' },
                          { value: 'ADMIN', label: 'АДМИН' },
                        ]}
                      />
                    </div>
                    
                    {deleteUserConfirmId === u.id ? (
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => deleteUserMutation.mutate(u.id)}
                          className="px-3 py-2 rounded-lg bg-red-500 text-white font-mono text-[9px] font-bold uppercase transition-all hover:bg-red-600"
                        >
                          ДА
                        </button>
                        <button 
                          onClick={() => setDeleteUserConfirmId(null)}
                          className="px-3 py-2 rounded-lg bg-white/10 text-white font-mono text-[9px] font-bold uppercase transition-all hover:bg-white/20"
                        >
                          НЕТ
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => setDeleteUserConfirmId(u.id)}
                        className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 text-text-muted hover:bg-red-500/20 hover:text-red-500 transition-all border border-transparent hover:border-red-500/30"
                        title="Удалить пользователя"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modals from previous version kept but updated logic */}
      <AnimatePresence>
        {/* ... Exchange Modal content remains similar but ensuring mutations are correct ... */}
        {isExchangeModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-12">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsExchangeModalOpen(false)} className="absolute inset-0 bg-surface/80 backdrop-blur-xl" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-2xl bg-card border border-white/10 rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-full">
              <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-brand-accent/20 rounded-lg text-brand-accent"><Plus size={20} /></div>
                  <h3 className="font-display text-xl font-bold uppercase tracking-tight">Новая Биржа</h3>
                </div>
                <button onClick={() => setIsExchangeModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-text-muted"><X size={20} /></button>
              </div>
              <div className="p-10 overflow-y-auto custom-scrollbar space-y-8">
                <div className="space-y-4">
                  <label className="font-mono text-[10px] uppercase font-bold text-text-muted tracking-widest block ml-1">Название площадки</label>
                  <input type="text" value={exchangeForm.title} onChange={e => setExchangeForm({...exchangeForm, title: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm font-sans focus:border-brand-accent outline-none transition-all" placeholder="ОСЕННЯЯ БИРЖА 2026"/>
                </div>
                <div className="space-y-4">
                  <label className="font-mono text-[10px] uppercase font-bold text-text-muted tracking-widest block ml-1">Описание регламента</label>
                  <textarea value={exchangeForm.description} onChange={e => setExchangeForm({...exchangeForm, description: e.target.value})} rows={4} className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm font-sans focus:border-brand-accent outline-none resize-none transition-all" placeholder="Правила участия..."/>
                </div>
                <div className="space-y-4">
                  <label className="font-mono text-[10px] uppercase font-bold text-text-muted tracking-widest block ml-1">Deadline</label>
                  <input type="date" value={exchangeForm.deadline} onChange={e => setExchangeForm({...exchangeForm, deadline: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm font-sans outline-none focus:border-brand-accent transition-all"/>
                </div>
                <button onClick={() => createExchangeMutation.mutate(exchangeForm)} disabled={createExchangeMutation.isPending || !exchangeForm.title} className="w-full py-5 bg-brand-accent text-white rounded-2xl font-mono text-sm font-black uppercase tracking-widest shadow-xl shadow-brand-accent/20">
                  {createExchangeMutation.isPending ? 'СОЗДАНИЕ...' : 'ИНИЦИИРОВАТЬ ПЛОЩАДКУ'}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {isProjectModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-12">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsProjectModalOpen(false)} className="absolute inset-0 bg-surface/80 backdrop-blur-xl" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-3xl bg-card border border-white/10 rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-full">
              <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-brand-accent/20 rounded-lg text-brand-accent"><Plus size={20} /></div>
                  <h3 className="font-display text-xl font-bold uppercase tracking-tight">Новый Проект</h3>
                </div>
                <button onClick={() => setIsProjectModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-text-muted"><X size={20} /></button>
              </div>
              <div className="p-10 overflow-y-auto custom-scrollbar space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <label className="font-mono text-[10px] uppercase font-bold text-text-muted tracking-widest block ml-1">Целевая биржа</label>
                    <CustomSelect 
                      value={projectForm.exchangeId}
                      onChange={val => setProjectForm({...projectForm, exchangeId: val})}
                      placeholder="Выберите биржу..."
                      options={exchanges?.map(ex => ({ value: ex.id, label: ex.title })) || []}
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="font-mono text-[10px] uppercase font-bold text-text-muted tracking-widest block ml-1">Заказчик</label>
                    <input type="text" value={projectForm.customer} onChange={e => setProjectForm({...projectForm, customer: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm font-sans focus:border-brand-accent outline-none" />
                  </div>
                </div>
                <div className="space-y-4">
                  <label className="font-mono text-[10px] uppercase font-bold text-text-muted tracking-widest block ml-1">Название проекта</label>
                  <input type="text" value={projectForm.title} onChange={e => setProjectForm({...projectForm, title: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm font-sans focus:border-brand-accent outline-none" />
                </div>
                {/* Textareas for problem, solution, result, resources kept brief for compactness */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   <textarea placeholder="Проблема" value={projectForm.problem} onChange={e => setProjectForm({...projectForm, problem: e.target.value})} rows={3} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm font-sans focus:border-brand-accent outline-none resize-none" />
                   <textarea placeholder="Решение" value={projectForm.solution} onChange={e => setProjectForm({...projectForm, solution: e.target.value})} rows={3} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm font-sans focus:border-brand-accent outline-none resize-none" />
                </div>
                <button onClick={() => createProjectMutation.mutate(projectForm)} disabled={createProjectMutation.isPending || !projectForm.title} className="w-full py-5 bg-brand-accent text-white rounded-2xl font-mono text-sm font-black uppercase tracking-widest shadow-xl shadow-brand-accent/20">
                  ЗАРЕГИСТРИРОВАТЬ ПРОЕКТ
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {convertingIdeaId && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConvertingIdeaId(null)} className="absolute inset-0 bg-surface/90 backdrop-blur-xl" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-md bg-card border border-white/10 rounded-3xl p-8 shadow-2xl">
              <h3 className="text-xl font-bold mb-6">ВЫБЕРИТЕ БИРЖУ ДЛЯ ПРОЕКТА</h3>
              <div className="space-y-4 mb-8">
                {exchanges?.map(ex => (
                  <button 
                    key={ex.id}
                    onClick={() => setSelectedExchangeId(ex.id)}
                    className={`w-full p-4 rounded-xl border text-left transition-all ${
                      selectedExchangeId === ex.id 
                        ? 'bg-brand-accent border-brand-accent text-white shadow-lg shadow-brand-accent/20' 
                        : 'bg-white/5 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="text-xs font-bold uppercase tracking-widest opacity-60 mb-1">{ex.id}</div>
                    <div className="font-bold">{ex.title}</div>
                  </button>
                ))}
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={() => setConvertingIdeaId(null)}
                  className="flex-1 py-4 text-[10px] font-bold uppercase tracking-widest text-text-muted hover:text-white transition-colors"
                >
                  Отмена
                </button>
                <button 
                  disabled={!selectedExchangeId || convertIdeaMutation.isPending}
                  onClick={() => convertIdeaMutation.mutate({ ideaId: convertingIdeaId, exchangeId: selectedExchangeId })}
                  className="flex-1 py-4 bg-brand-accent text-white rounded-xl text-[10px] font-bold uppercase tracking-widest disabled:opacity-50"
                >
                  {convertIdeaMutation.isPending ? 'СОЗДАНИЕ...' : 'СОЗДАТЬ ПРОЕКТ'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
