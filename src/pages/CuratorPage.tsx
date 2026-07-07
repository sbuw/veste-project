import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { 
  Briefcase, 
  Lightbulb, 
  Inbox, 
  Check, 
  X, 
  Clock, 
  ChevronRight, 
  ExternalLink, 
  Search,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';

interface Project {
  id: string;
  title: string;
  status: 'RECRUITING' | 'IN_PROGRESS' | 'COMPLETED';
  exchangeTitle: string;
  pendingApplicationsCount: number;
  createdAt: string;
}

interface Application {
  id: number;
  projectId: string;
  projectTitle: string;
  applicantName: string;
  applicantGroup: string;
  teamName: string | null;
  roleTitle: string | null;
  message: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  type: 'SINGLE' | 'TEAM';
  createdAt: string;
}

interface Idea {
  id: string;
  title: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export default function CuratorPage() {
  const [activeTab, setActiveTab] = useState<'projects' | 'ideas' | 'applications'>('projects');
  const queryClient = useQueryClient();

  const { data: projects, isLoading: projectsLoading } = useQuery<Project[]>({
    queryKey: ['curator-projects'],
    queryFn: () => apiFetch('/api/curator/projects')
  });

  const { data: ideas, isLoading: ideasLoading } = useQuery<Idea[]>({
    queryKey: ['curator-ideas'],
    queryFn: () => apiFetch('/api/curator/ideas')
  });

  const { data: applications, isLoading: appsLoading } = useQuery<Application[]>({
    queryKey: ['curator-applications'],
    queryFn: () => apiFetch('/api/curator/applications')
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, status }: { id: number, status: 'ACCEPTED' | 'REJECTED' }) => 
      apiFetch(`/api/curator/applications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['curator-applications'] });
      queryClient.invalidateQueries({ queryKey: ['curator-projects'] });
    }
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'RECRUITING': return 'text-brand-accent bg-brand-accent/10 border-brand-accent/20';
      case 'IN_PROGRESS': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'COMPLETED': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
      case 'APPROVED': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
      case 'REJECTED': return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
      case 'PENDING': return 'text-text-muted bg-white/5 border-white/10';
      default: return 'text-text-muted bg-white/5 border-white/10';
    }
  };

  const tabs = [
    { id: 'projects', label: 'Мои проекты', icon: Briefcase, count: projects?.length },
    { id: 'ideas', label: 'Мои идеи', icon: Lightbulb, count: ideas?.length },
    { id: 'applications', label: 'Заявки', icon: Inbox, count: applications?.filter(a => a.status === 'PENDING').length },
  ];

  return (
    <div className="space-y-12 pb-20">
      <header className="space-y-4">
        <h1 className="text-5xl md:text-7xl font-bold tracking-tighter uppercase leading-none">КАБИНЕТ КУРАТОРА</h1>
        <p className="text-text-muted text-lg max-w-2xl leading-relaxed font-sans">
          Управляйте своими проектами, отслеживайте статус идей и модерируйте заявки от участников и команд.
        </p>
      </header>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-white/5 border border-white/10 rounded-2xl w-fit backdrop-blur-xl">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`group relative flex items-center gap-2.5 px-6 md:px-7 py-2.5 rounded-xl font-mono text-[10px] font-bold uppercase tracking-widest transition-all duration-300 ${
              activeTab === tab.id ? 'text-white' : 'text-text-muted hover:text-text-main hover:bg-white/5'
            }`}
          >
            {activeTab === tab.id && (
              <motion.div 
                layoutId="curator-tab-active"
                className="absolute inset-0 bg-brand-accent rounded-xl shadow-lg shadow-brand-accent/25" 
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2.5">
              <tab.icon size={14} className={activeTab === tab.id ? 'text-white' : 'text-brand-accent group-hover:scale-110 transition-transform'} />
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`px-1.5 py-0.5 rounded-md text-[8px] tracking-normal ${
                  activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-white/10 text-text-muted'
                }`}>
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>

      <div className="min-h-[400px]">
        <AnimatePresence mode="wait">
          {activeTab === 'projects' && (
            <motion.div
              key="projects"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {projects?.length === 0 ? (
                <div className="col-span-full py-20 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-3xl">
                  <Briefcase size={40} className="mx-auto mb-4 text-text-muted opacity-20" />
                  <p className="text-text-muted font-medium">У вас пока нет активных проектов.</p>
                  <Link to="/ideas" className="text-brand-accent text-xs uppercase font-bold mt-4 inline-block hover:underline">Предложить идею</Link>
                </div>
              ) : projects?.map((project) => (
                <div key={project.id} className="group p-8 bg-card border border-white/5 rounded-3xl hover:border-brand-accent/30 transition-all flex flex-col justify-between h-full">
                  <div>
                    <div className="flex justify-between items-start mb-6">
                      <div className={`px-3 py-1 rounded-full border text-[9px] font-bold uppercase tracking-widest ${getStatusColor(project.status)}`}>
                        {project.status === 'RECRUITING' ? 'Набор' : project.status === 'IN_PROGRESS' ? 'В работе' : 'Завершен'}
                      </div>
                      {project.pendingApplicationsCount > 0 && (
                        <div className="flex items-center gap-1.5 text-[9px] font-bold text-brand-accent uppercase bg-brand-accent/10 px-2 py-1 rounded-full border border-brand-accent/20 animate-pulse">
                          <Inbox size={10} />
                          {project.pendingApplicationsCount} новых
                        </div>
                      )}
                    </div>
                    <h3 className="text-xl font-bold mb-3 leading-tight group-hover:text-brand-accent transition-colors">{project.title}</h3>
                    <p className="text-xs text-text-muted font-mono uppercase tracking-widest">{project.exchangeTitle}</p>
                  </div>
                  
                  <div className="mt-8 pt-8 border-t border-white/5">
                    <Link 
                      to={`/projects/${project.id}`}
                      className="flex items-center justify-between group/link"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted group-hover/link:text-text-main transition-colors">Управление проектом</span>
                      <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-text-muted group-hover/link:bg-brand-accent group-hover/link:text-white transition-all">
                        <ChevronRight size={14} />
                      </div>
                    </Link>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {activeTab === 'ideas' && (
            <motion.div
              key="ideas"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {ideas?.length === 0 ? (
                <div className="py-20 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-3xl">
                  <Lightbulb size={40} className="mx-auto mb-4 text-text-muted opacity-20" />
                  <p className="text-text-muted font-medium">Вы еще не подавали идей на биржу.</p>
                </div>
              ) : ideas?.map((idea) => (
                <div key={idea.id} className="p-6 bg-card border border-white/5 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-6">
                    <div className="w-10 h-10 rounded-xl bg-brand-accent/10 flex items-center justify-center text-brand-accent">
                      <Lightbulb size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold mb-1">{idea.title}</h4>
                      <div className="flex items-center gap-4 text-[10px] text-text-muted font-mono uppercase tracking-widest">
                        <div className="font-mono text-[9px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2 py-0.5 rounded">
                          IDEA // {idea.id}
                        </div>
                        <span>{new Date(idea.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-6 text-right">
                    <div className={`px-3 py-1 rounded-full border text-[9px] font-bold uppercase tracking-widest ${getStatusColor(idea.status)}`}>
                      {idea.status === 'PENDING' ? 'Модерация' : idea.status === 'APPROVED' ? 'Одобрено' : 'Отклонено'}
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {activeTab === 'applications' && (
            <motion.div
              key="applications"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {applications?.length === 0 ? (
                <div className="py-20 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-3xl">
                  <Inbox size={40} className="mx-auto mb-4 text-text-muted opacity-20" />
                  <p className="text-text-muted font-medium">Входящих заявок пока нет.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {applications?.map((app) => (
                    <div key={app.id} className={`p-8 rounded-3xl border transition-all ${app.status === 'PENDING' ? 'bg-white/[0.04] border-white/10 shadow-xl' : 'bg-transparent border-white/5 opacity-60'}`}>
                      <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                        <div className="space-y-4 flex-1">
                          <div className="flex items-center gap-3">
                            <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-widest ${getStatusColor(app.status)}`}>
                              {app.status === 'PENDING' ? 'Ожидание' : app.status === 'ACCEPTED' ? 'Принято' : 'Отклонено'}
                            </span>
                            <span className="text-[10px] text-text-muted font-mono uppercase tracking-widest">Проект: {app.projectTitle}</span>
                          </div>
                          
                          <div>
                            <div className="text-lg font-bold mb-1">
                              {app.applicantName}
                              {app.teamName && <span className="text-brand-accent ml-2">({app.teamName})</span>}
                              {app.roleTitle && <span className="text-sm font-normal text-text-muted ml-3 tracking-normal">на роль: <span className="text-brand-accent font-bold uppercase">{app.roleTitle}</span></span>}
                            </div>
                            <div className="text-xs text-text-muted uppercase tracking-widest font-mono">Группа: {app.applicantGroup}</div>
                          </div>

                          <div className="p-4 rounded-xl bg-background-light/50 border border-white/5 text-sm leading-relaxed text-text-main/80 italic">
                            "{app.message || 'Без комментария'}"
                          </div>
                        </div>

                        {app.status === 'PENDING' && (
                          <div className="flex flex-row md:flex-col gap-2 w-full md:w-auto">
                            <button 
                              onClick={() => resolveMutation.mutate({ id: app.id, status: 'ACCEPTED' })}
                              disabled={resolveMutation.isPending}
                              className="flex-1 md:w-32 py-3 rounded-xl bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-600 transition-all flex items-center justify-center gap-2"
                            >
                              <Check size={14} /> Принять
                            </button>
                            <button 
                              onClick={() => resolveMutation.mutate({ id: app.id, status: 'REJECTED' })}
                              disabled={resolveMutation.isPending}
                              className="flex-1 md:w-32 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-[10px] font-bold uppercase tracking-widest hover:bg-red-500/20 hover:text-red-500 hover:border-red-500/20 transition-all flex items-center justify-center gap-2"
                            >
                              <X size={14} /> Отклонить
                            </button>
                          </div>
                        )}
                        
                        {app.status !== 'PENDING' && (
                          <div className="text-right">
                             <div className={`flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest ${app.status === 'ACCEPTED' ? 'text-emerald-500' : 'text-rose-500'}`}>
                               {app.status === 'ACCEPTED' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                               {app.status === 'ACCEPTED' ? 'ПРИНЯТО' : 'ОТКЛОНЕНО'}
                             </div>
                             <div className="text-[9px] text-text-muted font-mono mt-1">{new Date(app.createdAt).toLocaleString()}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
