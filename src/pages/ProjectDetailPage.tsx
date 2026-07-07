import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Share2, Users, Calendar, ArrowLeft, Plus, CheckCircle2, Circle, Edit3, Save, Trash2, X, LayoutDashboard, Inbox, UserCheck, UserX } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Vacancy {
  id: number;
  roleTitle: string;
  status: 'OPEN' | 'CLOSED';
  userId?: string;
  userName?: string;
  userEmail?: string;
}

interface Task {
  id: number;
  title: string;
  description?: string;
  status: 'TODO' | 'DOING' | 'DONE';
}

interface ProjectDetail {
  id: string;
  title: string;
  customer: string;
  problem: string;
  solution: string;
  result: string;
  resources: string;
  status: string;
  initiatorId: string;
  initiatorName: string;
  initiatorEmail: string;
  teamId?: string;
  teamName?: string;
  vacancies: Vacancy[];
  tasks: Task[];
  teamMembers?: { id: string; name: string; email: string; }[];
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedVacancyId, setSelectedVacancyId] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    customer: '',
    problem: '',
    solution: '',
    result: '',
    resources: '',
    status: ''
  });

  const { data: project, isLoading } = useQuery<ProjectDetail>({
    queryKey: ['projects', id],
    queryFn: () => apiFetch(`/api/projects/${id}`)
  });

  const { data: curatorApps } = useQuery<any[]>({
    queryKey: ['curator-applications', id],
    queryFn: () => apiFetch('/api/curator/applications'),
    enabled: !!user && project?.initiatorId === user?.id
  });

  const projectApps = curatorApps?.filter(a => a.projectId === id && a.status === 'PENDING') || [];

  const updateProjectMutation = useMutation({
    mutationFn: (data: any) => apiFetch(`/api/curator/projects/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', id] });
      setIsEditing(false);
    },
    onError: (err: any) => alert(err.message || 'Ошибка обновления проекта')
  });

  const [showAddRoleInput, setShowAddRoleInput] = useState(false);
  const [newRoleTitle, setNewRoleTitle] = useState('');
  const [vacancyToDelete, setVacancyToDelete] = useState<number | null>(null);

  const deleteVacancyMutation = useMutation({
    mutationFn: (vacancyId: number) => apiFetch(`/api/projects/${id}/vacancies/${vacancyId}`, {
      method: 'DELETE'
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects', id] }),
    onError: (err: any) => alert(err.message || 'Ошибка удаления роли')
  });

  const addVacancyMutation = useMutation({
    mutationFn: (roleTitle: string) => apiFetch(`/api/projects/${id}/vacancies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roleTitle })
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects', id] }),
    onError: (err: any) => alert(err.message || 'Ошибка добавления роли')
  });

  const resolveAppMutation = useMutation({
    mutationFn: ({ appId, status }: { appId: number, status: 'ACCEPTED' | 'REJECTED' }) => 
      apiFetch(`/api/curator/applications/${appId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['curator-applications', id] });
      queryClient.invalidateQueries({ queryKey: ['projects', id] });
    }
  });

  const isCurator = !!user && (project?.initiatorId === user.id || user.role === 'ADMIN' || user.role === 'MODERATOR');

  const isMember = project?.vacancies.some(v => v.userId === user?.id) || 
                   isCurator || 
                   project?.teamMembers?.some(m => m.id === user?.id);

  const { data: activity } = useQuery<any>({ 
    queryKey: ['profile', 'activity'], 
    queryFn: () => apiFetch('/api/profile/activity'), 
    enabled: !!user 
  });

  const isLeader = activity?.team?.role === 'LEADER';
  const userTeamId = activity?.team?.id;
  const projectHasTeam = !!project?.teamId;

  const hasApplied = activity?.applications?.some((a: any) => a.projectId === id && a.status === 'PENDING' && a.type === 'SINGLE') || false;
  const teamHasApplied = activity?.applications?.some((a: any) => a.projectId === id && a.status === 'PENDING' && a.type === 'TEAM') || false;

  React.useEffect(() => {
    if (project) {
      setEditForm({
        title: project.title,
        customer: project.customer,
        problem: project.problem,
        solution: project.solution,
        result: project.result,
        resources: project.resources,
        status: project.status
      });
    }
  }, [project]);

  const moveTaskMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: number; status: string }) => 
      apiFetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects', id] })
  });

  const addTaskMutation = useMutation({
    mutationFn: (data: { projectId: string; title: string; description: string; status: string }) =>
      apiFetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects', id] })
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: number) =>
      apiFetch(`/api/tasks/${taskId}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects', id] })
  });

  if (isLoading) return <div className="space-y-12 p-12"><div className="h-64 bg-brand/5 animate-pulse" /></div>;
  if (!project) return <div>Проект не найден.</div>;

  const handleDragEnd = (result: any) => {
    if (!result.destination) return;
    moveTaskMutation.mutate({
      taskId: parseInt(result.draggableId),
      status: result.destination.droppableId
    });
  };

  const handleAddTask = (status: string, title: string, description: string) => {
    if (!id || !title.trim()) return;
    addTaskMutation.mutate({ projectId: id, title, description, status });
  };

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row justify-between items-start gap-8">
        <div className="space-y-8 flex-1">
              <Link to={`/exchanges`} className="inline-flex items-center gap-2 font-sans text-xs font-bold uppercase tracking-widest text-text-muted hover:text-brand-accent transition-colors group">
            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" /> Вернуться в Реестр
          </Link>
          
          <div className="space-y-6">
             <div className="flex items-center gap-6">
               <div className="font-mono text-[10px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2.5 py-1 rounded">
                 ПРОЕКТ // {project.id}
               </div>
               <StatusBadge status={isEditing ? editForm.status : project.status} />
             </div>
             {isEditing ? (
               <input 
                 type="text"
                 value={editForm.title}
                 onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                 className="text-5xl md:text-7xl font-sans font-bold leading-[0.9] tracking-tighter text-text-main uppercase bg-transparent border-b-2 border-brand-accent/30 w-full focus:outline-none focus:border-brand-accent"
               />
             ) : (
               <h1 className="text-5xl md:text-7xl font-sans font-bold leading-[0.9] tracking-tighter text-text-main uppercase">{project.title}</h1>
             )}
             <div className="font-mono text-[10px] uppercase tracking-[0.2em] font-bold text-text-muted/40 flex items-center gap-3 italic">
               <div className="w-8 h-px bg-white/10" />
               Источник Архива: {isEditing ? (
                 <input 
                   type="text"
                   value={editForm.customer}
                   onChange={e => setEditForm({ ...editForm, customer: e.target.value })}
                   className="bg-transparent border-b border-white/20 focus:border-white focus:outline-none"
                 />
               ) : project.customer}
             </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {isCurator && (
            isEditing ? (
              <div className="flex gap-2">
                <button 
                  onClick={() => updateProjectMutation.mutate(editForm)}
                  disabled={updateProjectMutation.isPending}
                  className="vintage-button flex items-center gap-3 bg-emerald-600 border-emerald-500 hover:bg-emerald-500 text-white"
                >
                  <Save size={18} /> Сохранить
                </button>
                <button 
                  onClick={() => setIsEditing(false)}
                  className="vintage-button flex items-center gap-3 bg-white/5 border-white/10 hover:bg-white/10 text-white"
                >
                  <X size={18} />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setIsEditing(true)}
                className="vintage-button flex items-center gap-3 bg-brand-accent/10 border-brand-accent/20 hover:bg-brand-accent/20 text-brand-accent"
              >
                <Edit3 size={18} /> Редактировать
              </button>
            )
          )}
          <button 
            onClick={() => {
              const shareData = {
                title: `Проект: ${project.title}`,
                text: project.problem,
                url: window.location.href,
              };
              if (navigator.share) {
                navigator.share(shareData).catch(console.error);
              } else {
                navigator.clipboard.writeText(window.location.href);
                alert('Ссылка скопирована');
              }
            }}
            className="vintage-button flex items-center gap-3 bg-white/5 border-white/10 hover:bg-white/10 text-text-main"
          >
            <Share2 size={18} strokeWidth={2} /> Поделиться записью
          </button>
        </div>
      </div>

      <div className="h-px w-full bg-border/30" />

      <div className="grid grid-cols-12 gap-12 lg:gap-20">
        <div className="col-span-12 lg:col-span-8 space-y-24">
          <section className="space-y-12">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.5em] font-bold text-text-muted/40 flex items-center gap-4">
              <div className="w-10 h-px bg-brand-accent/30" />
              СЕКЦИЯ_I // МЕТАДАННЫЕ_ПРЕДЛОЖЕНИЯ
            </h2>
            <div className="grid md:grid-cols-2 gap-x-16 gap-y-12">
               <ProjectSection 
                title="Суть проблемы" 
                content={project.problem} 
                isEditing={isEditing} 
                value={editForm.problem} 
                onChange={(v) => setEditForm({ ...editForm, problem: v })} 
               />
               <ProjectSection 
                title="Концепция решения" 
                content={project.solution} 
                isEditing={isEditing} 
                value={editForm.solution} 
                onChange={(v) => setEditForm({ ...editForm, solution: v })} 
               />
               <ProjectSection 
                title="Ожидаемый результат" 
                content={project.result} 
                isEditing={isEditing} 
                value={editForm.result} 
                onChange={(v) => setEditForm({ ...editForm, result: v })} 
               />
               <ProjectSection 
                title="Требуемый стек" 
                content={project.resources} 
                isEditing={isEditing} 
                value={editForm.resources} 
                onChange={(v) => setEditForm({ ...editForm, resources: v })} 
               />
            </div>
          </section>

          {isEditing && (
            <section className="space-y-8 p-8 bg-brand-accent/5 border border-brand-accent/20 rounded-3xl">
               <h3 className="font-mono text-[10px] uppercase tracking-[0.3em] font-bold text-brand-accent">СМЕНА_СТАТУСА_ПРОЕКТА</h3>
               <div className="flex gap-4">
                 {['RECRUITING', 'IN_PROGRESS', 'COMPLETED'].map(s => (
                   <button
                    key={s}
                    onClick={() => setEditForm({ ...editForm, status: s })}
                    className={`flex-1 py-4 rounded-xl border text-[10px] font-bold uppercase tracking-widest transition-all ${
                      editForm.status === s ? 'bg-brand-accent text-white border-brand-accent' : 'bg-white/5 border-white/10 text-text-muted'
                    }`}
                   >
                     {s === 'RECRUITING' ? 'Набор' : s === 'IN_PROGRESS' ? 'Разработка' : 'Завершено'}
                   </button>
                 ))}
               </div>
            </section>
          )}

          {isCurator && projectApps.length > 0 && (
            <section className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
               <h2 className="font-mono text-[10px] uppercase tracking-[0.5em] font-bold text-brand-accent flex items-center gap-4">
                <div className="w-10 h-px bg-brand-accent/30" />
                СЕКЦИЯ_III // ВХОДЯЩИЕ_ЗАЯВКИ_КУРАТОРУ
              </h2>
              <div className="grid gap-6">
                {projectApps.map(app => (
                  <div key={app.id} className="p-8 bg-white/[0.04] border border-white/10 rounded-3xl flex justify-between items-center gap-8">
                    <div className="space-y-4 flex-1">
                      <div>
                        <div className="text-xl font-bold">
                          {app.applicantName} {app.teamName && <span className="text-brand-accent">({app.teamName})</span>}
                          {app.roleTitle && <span className="text-sm font-normal text-text-muted ml-3">на роль: <span className="text-brand-accent font-bold uppercase">{app.roleTitle}</span></span>}
                        </div>
                        <div className="text-[10px] text-text-muted uppercase tracking-widest font-mono">{app.applicantGroup} // {app.type === 'TEAM' ? 'КОМАНДНАЯ' : 'ИНДИВИДУАЛЬНАЯ'}</div>
                      </div>
                      <div className="text-sm text-text-main/70 italic border-l-2 border-white/10 pl-4">"{app.message || 'Без комментария'}"</div>
                    </div>
                    <div className="flex gap-2">
                       <button 
                        onClick={() => resolveAppMutation.mutate({ appId: app.id, status: 'ACCEPTED' })}
                        className="p-3 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-xl hover:bg-emerald-500 hover:text-white transition-all"
                        title="Принять"
                       >
                         <UserCheck size={20} />
                       </button>
                       <button 
                        onClick={() => resolveAppMutation.mutate({ appId: app.id, status: 'REJECTED' })}
                        className="p-3 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl hover:bg-red-500 hover:text-white transition-all"
                        title="Отклонить"
                       >
                         <UserX size={20} />
                       </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-12 pt-20 border-t border-white/5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <h2 className="font-mono text-[10px] uppercase tracking-[0.5em] font-bold text-text-muted/40 flex items-center gap-4">
                <div className="w-10 h-px bg-brand-accent/30" />
                СЕКЦИЯ_II // ЖУРНАЛ_ОПЕРАЦИЙ
              </h2>
              <span className={`font-mono text-[10px] uppercase tracking-widest font-black px-4 py-1.5 rounded border transition-all ${
                isMember 
                  ? 'text-brand-accent bg-brand-accent/10 border-brand-accent/20' 
                  : 'text-text-muted/60 bg-white/5 border-border/50'
              }`}>
                {isMember ? '/// ВЫ — УЧАСТНИК' : '/// ВЫ — ГОСТЬ'}
              </span>
            </div>
            
            <DragDropContext onDragEnd={isMember ? handleDragEnd : () => {}}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <KanbanColumn id="TODO" title="К ВЫПОЛНЕНИЮ" tasks={project.tasks.filter(t => t.status === 'TODO')} isMember={isMember} onAddTask={handleAddTask} onDeleteTask={(id) => deleteTaskMutation.mutate(id)} />
                <KanbanColumn id="DOING" title="В ПРОЦЕССЕ" tasks={project.tasks.filter(t => t.status === 'DOING')} isMember={isMember} onAddTask={handleAddTask} onDeleteTask={(id) => deleteTaskMutation.mutate(id)} />
                <KanbanColumn id="DONE" title="ВЫПОЛНЕНО" tasks={project.tasks.filter(t => t.status === 'DONE')} isMember={isMember} onAddTask={handleAddTask} onDeleteTask={(id) => deleteTaskMutation.mutate(id)} />
              </div>
            </DragDropContext>
          </section>
        </div>

        <aside className="col-span-12 lg:col-span-4 lg:pl-12 lg:border-l border-white/10 space-y-12">
          <div className="vintage-card space-y-10 bg-white/[0.02]">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-[10px] uppercase tracking-[0.3em] font-bold text-text-muted/40">УЧАСТНИКИ</h3>
                {isCurator && !showAddRoleInput && (
                  <button 
                    onClick={() => setShowAddRoleInput(true)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-brand-accent/30 text-brand-accent hover:bg-brand-accent hover:text-white transition-all text-[10px] font-bold uppercase tracking-widest"
                    title="Добавить вакансию"
                  >
                    <Plus size={14} /> ДОБАВИТЬ ВАКАНСИЮ
                  </button>
                )}
              </div>
              
              {isCurator && showAddRoleInput && (
                <div className="flex gap-2 animate-in fade-in slide-in-from-top-2">
                  <input
                    autoFocus
                    type="text"
                    value={newRoleTitle}
                    onChange={e => setNewRoleTitle(e.target.value)}
                    placeholder="Название роли (напр: Frontend)"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-text-main focus:border-brand-accent outline-none font-sans"
                    onKeyDown={e => {
                      if (e.key === 'Enter' && newRoleTitle.trim()) {
                        addVacancyMutation.mutate(newRoleTitle.trim());
                        setNewRoleTitle('');
                        setShowAddRoleInput(false);
                      } else if (e.key === 'Escape') {
                        setNewRoleTitle('');
                        setShowAddRoleInput(false);
                      }
                    }}
                  />
                  <button
                    onClick={() => {
                      if (newRoleTitle.trim()) {
                        addVacancyMutation.mutate(newRoleTitle.trim());
                        setNewRoleTitle('');
                        setShowAddRoleInput(false);
                      }
                    }}
                    className="bg-brand-accent text-white px-3 space-x-1 rounded-xl text-xs font-bold uppercase"
                  >
                     <CheckCircle2 size={16} />
                  </button>
                  <button
                    onClick={() => {
                      setNewRoleTitle('');
                      setShowAddRoleInput(false);
                    }}
                    className="bg-white/5 text-text-muted hover:text-white px-3 rounded-xl transition-colors"
                  >
                     <X size={16} />
                  </button>
                </div>
              )}
            </div>
            <div className="space-y-6">
              {project.teamId && (
                <div className="p-6 bg-brand-accent/10 border border-brand-accent/20 rounded-2xl space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-brand-accent text-white flex items-center justify-center">
                      <Users size={16} />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-brand-accent">Проект выполняет</div>
                      <div className="text-lg font-bold">{project.teamName}</div>
                    </div>
                  </div>
                </div>
              )}

              {project.vacancies.map((v) => (
                <div key={v.id} className="flex items-center justify-between group p-3 rounded-xl border border-transparent hover:border-white/5 hover:bg-white/[0.02] transition-all relative">
                  <div className="space-y-1">
                    <div className="font-sans text-lg font-bold text-text-main leading-tight">{v.roleTitle}</div>
                    <div className={`font-mono text-[9px] uppercase tracking-widest font-bold leading-none ${v.status === 'OPEN' ? 'text-brand-accent' : 'text-text-muted/40'}`}>
                      {v.status === 'OPEN' ? 'ДОСТУПНО' : v.userName}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isCurator && (
                      <div className="flex items-center gap-2">
                        {vacancyToDelete === v.id ? (
                          <div className="flex items-center space-x-1 animate-in fade-in">
                            <span className="text-[10px] uppercase font-bold text-red-500/80 mr-2 uppercase tracking-widest">Удалить?</span>
                            <button
                              onClick={() => {
                                deleteVacancyMutation.mutate(v.id);
                                setVacancyToDelete(null);
                              }}
                              className="w-6 h-6 flex items-center justify-center bg-red-500/20 text-red-500 rounded hover:bg-red-500 hover:text-white transition-all"
                            >
                              <CheckCircle2 size={12} />
                            </button>
                            <button
                              onClick={() => setVacancyToDelete(null)}
                              className="w-6 h-6 flex items-center justify-center bg-white/5 text-text-muted rounded hover:bg-white/10 transition-all"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ) : (
                          <button 
                            onClick={() => setVacancyToDelete(v.id)}
                            className="p-2 text-text-muted hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
                            title="Удалить роль"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    )}
                    {!isMember && v.status === 'OPEN' ? (
                      <button 
                        disabled={hasApplied}
                        onClick={() => { setSelectedVacancyId(v.id); setIsApplyModalOpen(true); }}
                        className={`border px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${
                          hasApplied 
                            ? 'border-white/10 text-text-muted bg-white/5 cursor-not-allowed' 
                            : 'border-brand-accent/30 text-brand-accent hover:bg-brand-accent hover:text-white'
                        }`}
                      >
                        {hasApplied ? 'ОЖИДАНИЕ' : 'ПОДАТЬ'}
                      </button>
                    ) : v.status === 'CLOSED' ? (
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/20">
                         <CheckCircle2 size={16} />
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            {isLeader && !projectHasTeam && !isCurator && !isMember && (
              <div className="pt-8 border-t border-white/5">
                <button 
                  disabled={teamHasApplied}
                  onClick={() => { setSelectedVacancyId(null); setIsApplyModalOpen(true); }}
                  className={`w-full py-4 rounded-xl border text-[10px] font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-3 ${
                    teamHasApplied
                      ? 'border-white/10 text-text-muted bg-white/5 cursor-not-allowed'
                      : 'border-brand-accent bg-brand-accent/10 text-brand-accent hover:bg-brand-accent hover:text-white shadow-lg shadow-brand-accent/5'
                  }`}
                >
                  <Users size={16} />
                  {teamHasApplied ? 'ЗАЯВКА КОМАНДЫ ОТПРАВЛЕНА' : 'ПОДАТЬ ЗАЯВКУ ОТ КОМАНДЫ'}
                </button>
                <p className="mt-3 text-[9px] text-center text-text-muted uppercase tracking-[0.1em] leading-relaxed">
                  Заявка от команды рассматривается как готовность реализовать весь проект целиком
                </p>
              </div>
            )}
            
            <div className="pt-8 border-t border-white/5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-brand-accent text-white flex items-center justify-center font-sans font-bold text-xl shadow-lg shadow-brand-accent/20">
                {project.initiatorName[0]}
              </div>
              <div className="space-y-0.5">
                 <div className="font-sans text-base font-bold text-text-main uppercase leading-tight">{project.initiatorName}</div>
                 <div className="font-mono text-[8px] text-text-muted/40 uppercase tracking-widest font-black italic">Инициатор проекта</div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <ApplyModal 
        isOpen={isApplyModalOpen} 
        onClose={() => setIsApplyModalOpen(false)} 
        vacancy={project.vacancies.find(v => v.id === selectedVacancyId)}
        projectId={project.id}
      />
    </div>
  );
}

function ProjectSection({ title, content, isEditing, value, onChange }: { title: string; content: string; isEditing?: boolean; value?: string; onChange?: (v: string) => void }) {
  return (
    <div className="space-y-2 border-l-2 border-white/5 pl-6 hover:border-brand-accent/40 transition-colors">
      <h4 className="font-mono text-[9px] uppercase font-bold tracking-[0.2em] text-text-muted/40 uppercase mb-2">{title}</h4>
      {isEditing ? (
        <textarea 
          value={value}
          onChange={e => onChange?.(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-text-main focus:border-brand-accent outline-none min-h-[120px] resize-none"
        />
      ) : (
        <p className="text-lg md:text-xl leading-relaxed font-sans font-medium text-text-main/90">{content}</p>
      )}
    </div>
  );
}

function KanbanColumn({ id, title, tasks, isMember, onAddTask, onDeleteTask }: { id: string; title: string; tasks: Task[]; isMember: boolean; onAddTask: (status: string, title: string, description: string) => void; onDeleteTask: (id: number) => void }) {
  const [showInput, setShowInput] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTaskTitle.trim()) {
      onAddTask(id, newTaskTitle, newTaskDesc);
      setNewTaskTitle('');
      setNewTaskDesc('');
      setShowInput(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="font-mono text-[10px] uppercase tracking-[0.3em] font-bold text-text-muted/60 flex items-center justify-between border-b border-white/10 pb-4">
        {title}
        <div className="flex items-center gap-3">
          {isMember && (
            <button 
              onClick={() => setShowInput(!showInput)}
              className="p-1 hover:text-brand-accent transition-colors"
            >
              <Plus size={14} />
            </button>
          )}
          <span className="text-brand-accent bg-brand-accent/10 px-2.5 py-0.5 rounded text-[10px] font-black">[{tasks.length}]</span>
        </div>
      </div>

      {showInput && (
        <form onSubmit={handleSubmit} className="animate-in fade-in slide-in-from-top-2 space-y-3">
          <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden focus-within:border-brand-accent transition-colors">
            <input 
              autoFocus
              type="text"
              value={newTaskTitle}
              onChange={e => setNewTaskTitle(e.target.value)}
              placeholder="Название задачи..."
              className="w-full bg-transparent p-4 text-sm font-sans outline-none"
            />
            <textarea
              value={newTaskDesc}
              onChange={e => setNewTaskDesc(e.target.value)}
              placeholder="Описание (по желанию)..."
              rows={3}
              className="w-full bg-transparent p-4 text-[11px] font-sans text-text-muted outline-none border-t border-white/5 resize-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button 
              type="button"
              onClick={() => setShowInput(false)}
              className="px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-widest text-text-muted hover:bg-white/5 transition-all"
            >
              Отмена
            </button>
            <button 
              type="submit"
              disabled={!newTaskTitle.trim()}
              className="px-3 py-1.5 rounded-lg bg-brand-accent text-white text-[9px] font-bold uppercase tracking-widest hover:brightness-110 disabled:opacity-50 transition-all font-mono"
            >
              Создать
            </button>
          </div>
        </form>
      )}

      <Droppable droppableId={id} isDropDisabled={!isMember}>
        {(provided) => (
          <div {...provided.droppableProps} ref={provided.innerRef} className="min-h-[450px] space-y-4">
            {tasks.map((task, index) => (
              // @ts-ignore
              <Draggable key={task.id.toString()} draggableId={task.id.toString()} index={index} isDragDisabled={!isMember}>
                {(provided) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    className={`bg-white/[0.04] p-6 rounded-2xl border border-white/5 shadow-2xl group transition-all relative overflow-hidden ${
                      isMember ? 'cursor-grab active:cursor-grabbing hover:bg-white/[0.08] hover:border-brand-accent/40' : 'cursor-default opacity-90'
                    }`}
                  >
                    <div className={`absolute top-0 left-0 w-1 h-full bg-white/10 ${isMember ? 'group-hover:bg-brand-accent' : ''} transition-colors`} />
                    <div className="flex flex-col gap-2">
                      <p className={`text-base font-sans font-bold text-text-main leading-tight uppercase tracking-tight transition-colors ${isMember ? 'group-hover:text-brand-accent' : ''}`}>{task.title}</p>
                      {task.description && (
                        <p className="text-[10px] text-text-muted/70 leading-relaxed font-sans">{task.description}</p>
                      )}
                    </div>
                    {isMember && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onDeleteTask(task.id); }}
                          className="opacity-0 group-hover:opacity-100 p-1 text-text-muted hover:text-red-500 transition-all"
                        >
                          <Plus size={14} className="rotate-45" />
                        </button>
                      )}
                    </div>
                  )}
                </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const labels: any = { RECRUITING: 'Набор команды', IN_PROGRESS: 'Разработка', COMPLETED: 'Готов к релизу' };
  return (
    <span className="font-sans text-[10px] font-black uppercase tracking-widest bg-brand-accent/10 text-brand-accent border border-brand-accent/20 px-3 py-1 rounded inline-flex items-center gap-2 animate-in fade-in zoom-in-95">
      <div className="w-1.5 h-1.5 rounded-full bg-brand-accent animate-pulse" />
      {labels[status] || status}
    </span>
  );
}

function ApplyModal({ isOpen, onClose, vacancy, projectId }: any) {
  const { user } = useAuthStore();
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'SINGLE' | 'TEAM'>('SINGLE');
  const [isSuccess, setIsSuccess] = useState(false);
  
  const queryClient = useQueryClient();
  const { data: activity } = useQuery<any>({ queryKey: ['profile', 'activity'], queryFn: () => apiFetch('/api/profile/activity'), enabled: isOpen });

  const mutation = useMutation({
    mutationFn: (data: any) => apiFetch('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      setIsSuccess(true);
      queryClient.invalidateQueries({ queryKey: ['projects', projectId] });
      setTimeout(() => { setIsSuccess(false); onClose(); setMessage(''); }, 2000);
    }
  });

  if (!isOpen) return null;

  const isLeader = activity?.team?.role === 'LEADER';
  const isTeamApply = !vacancy;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="vintage-card bg-card/95 backdrop-blur-2xl w-full max-w-lg p-10 md:p-12 shadow-[0_0_50px_rgba(0,0,0,0.5)] relative border border-border"
      >
        <button onClick={onClose} className="absolute top-8 right-8 p-2.5 rounded-xl border border-border text-text-muted hover:bg-white/5 hover:text-text-main transition-all">
          <X size={20} />
        </button>

        {isSuccess ? (
          <div className="text-center py-12 space-y-8 animate-in zoom-in-95">
            <div className="w-20 h-20 border-2 border-emerald-500/20 rounded-full flex items-center justify-center mx-auto text-emerald-500 bg-emerald-500/5 shadow-lg shadow-emerald-500/10">
               <CheckCircle2 size={40} strokeWidth={2} />
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-bold uppercase text-text-main tracking-tight">Заявка принята</h2>
              <p className="font-mono text-[10px] uppercase tracking-widest font-bold text-text-muted opacity-60">Ожидайте ответа от инициатора</p>
            </div>
          </div>
        ) : (
          <div className="space-y-12">
            <div className="space-y-3">
              <h4 className="font-mono text-[10px] uppercase font-bold tracking-[0.4em] text-text-muted/40">ОТПРАВКА_ЗАЯВКИ</h4>
              <h2 className="text-4xl font-bold text-text-main uppercase tracking-tight">«{vacancy ? vacancy.roleTitle : 'КОМАНДНАЯ РЕАЛИЗАЦИЯ'}»</h2>
              <p className="font-mono text-[10px] text-brand-accent uppercase tracking-widest font-bold">ПРОЕКТ // {projectId}</p>
            </div>

            <div className="space-y-8">
               <div className="flex gap-4">
                 {isTeamApply ? (
                    <div className="flex-1 py-4 rounded-xl border bg-brand-accent text-white border-brand-accent shadow-xl shadow-brand-accent/20 flex items-center justify-center gap-3">
                      <Users size={16} />
                      <span className="text-[11px] uppercase font-black tracking-widest">ОТ ЛИЦА КОМАНДЫ</span>
                    </div>
                 ) : (
                    <div className="flex-1 py-4 rounded-xl border bg-brand-accent text-white border-brand-accent shadow-xl shadow-brand-accent/20 flex items-center justify-center gap-3">
                      <UserCheck size={16} />
                      <span className="text-[11px] uppercase font-black tracking-widest">ЛИЧНО</span>
                    </div>
                 )}
               </div>

               <div className="space-y-3">
                 <label className="font-mono text-[10px] uppercase tracking-[0.2em] font-bold text-text-muted ml-1 opacity-70">Обоснование цели</label>
                 <textarea
                   value={message}
                   onChange={e => setMessage(e.target.value)}
                   className="w-full bg-white/5 border border-border rounded-2xl p-6 text-sm font-sans text-text-main outline-none focus:border-brand-accent focus:bg-white/[0.08] focus:ring-4 focus:ring-brand-accent/10 transition-all resize-none min-h-[160px] placeholder:text-text-muted/30"
                   placeholder={vacancy ? "Укажите обоснование вашего соответствия данной роли..." : "Опишите опыт команды и почему вы должны реализовывать этот проект..."}
                 />
               </div>

               <button 
                 onClick={() => mutation.mutate({ 
                   projectId, 
                   vacancyId: vacancy?.id || null, 
                   type: vacancy ? 'SINGLE' : 'TEAM', 
                   message,
                   teamId: !vacancy ? activity?.team?.id : null 
                 })}
                 disabled={mutation.isPending}
                 className="vintage-button w-full py-5 text-base"
               >
                 {mutation.isPending ? 'ОБРАБОТКА...' : 'ПОДТВЕРДИТЬ ОТПРАВКУ'}
               </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

