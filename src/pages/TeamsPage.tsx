import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { Plus, Users, Search, Link2, X, Trash2, Check, Settings, ShieldAlert, UserPlus, FileText, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Team {
  id: string;
  name: string;
  description: string;
  maxMembers: number;
  memberCount: number;
  leaderId: string;
  createdAt: string;
  members?: Array<{
    id: string;
    name: string;
    surname: string;
    email: string;
    groupName: string;
    role: 'LEADER' | 'MEMBER';
  }>;
}

export default function TeamsPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'ALL' | 'AVAILABLE' | 'MY_TEAM'>('ALL');

  const { data: teams, isLoading } = useQuery<Team[]>({
    queryKey: ['teams'],
    queryFn: () => apiFetch('/api/teams')
  });

  const { data: selectedTeam, isLoading: isTeamLoading } = useQuery<Team>({
    queryKey: ['teams', selectedTeamId],
    queryFn: () => apiFetch(`/api/teams/${selectedTeamId}`),
    enabled: !!selectedTeamId
  });

  const { data: activity } = useQuery<any>({
    queryKey: ['profile', 'activity'],
    queryFn: () => apiFetch('/api/profile/activity')
  });

  const userHasTeam = !!activity?.team;

  const filteredTeams = teams?.filter(team => {
    const matchesSearch = (team.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (team.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    if (availabilityFilter === 'AVAILABLE') {
      return matchesSearch && team.memberCount < team.maxMembers;
    }
    if (availabilityFilter === 'MY_TEAM') {
      return matchesSearch && activity?.team?.id === team.id;
    }
    return matchesSearch;
  });

  const joinMutation = useMutation({
    mutationFn: ({ teamId, message }: any) => apiFetch(`/api/teams/${teamId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      queryClient.invalidateQueries({ queryKey: ['profile', 'activity'] });
      queryClient.invalidateQueries({ queryKey: ['teams', selectedTeamId] });
      alert(res.message || 'Заявка на вступление отправлена');
    },
    onError: (err: any) => {
      alert(err.message || 'Ошибка при отправке заявки');
    }
  });

  return (
    <div className="space-y-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="space-y-4">
          <h1 className="text-5xl md:text-7xl font-sans font-bold tracking-tighter text-text-main uppercase">
            Реестр Команд
          </h1>
          <p className="max-w-xl text-text-muted text-lg font-sans leading-relaxed">
            Список активных проектных групп. Вступайте в существующие команды или создайте свою собственную.
          </p>
        </div>
        
        {!userHasTeam && (
          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="vintage-button"
          >
            <Plus size={20} /> Создать команду
          </button>
        )}
      </header>

      <div className="h-px w-full bg-border/50" />

      <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
        <div className="relative flex-1 group w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-brand-accent transition-colors" size={18} />
          <input 
            type="text"
            placeholder="Поиск по названию или описанию команды..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-border rounded-xl py-4 pl-12 pr-4 text-sm font-sans text-text-main outline-none focus:border-brand-accent focus:bg-white/[0.08] focus:ring-4 focus:ring-brand-accent/10 transition-all placeholder:text-text-muted/40"
          />
        </div>
        
        <div className="flex p-1 bg-white/5 border border-white/5 rounded-xl self-stretch md:self-auto overflow-x-auto thin-scrollbar">
          {(['ALL', 'AVAILABLE', 'MY_TEAM'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setAvailabilityFilter(filter)}
              className={`px-6 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${
                availabilityFilter === filter 
                  ? 'bg-brand-accent text-white shadow-lg shadow-brand-accent/20' 
                  : 'text-text-muted hover:text-text-main hover:bg-white/5'
              }`}
            >
              {filter === 'ALL' ? 'Все' : filter === 'AVAILABLE' ? 'Есть места' : 'Моя команда'}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map(n => <div key={n} className="h-96 bg-white/5 border border-border animate-pulse rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredTeams && filteredTeams.length > 0 ? (
            filteredTeams.map((team) => (
              <div 
                key={team.id}
                onClick={() => setSelectedTeamId(team.id)}
                className="vintage-card group animate-in fade-in slide-in-from-bottom-4 duration-500 cursor-pointer hover:bg-white/[0.04]"
              >
                <div className="flex justify-between items-start mb-8">
                  <div className="font-mono text-[10px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2.5 py-1 rounded">
                    КОМАНДА // {team.id}
                  </div>
                  {activity?.team?.id === team.id && (
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-brand-accent/20 text-brand-accent border border-brand-accent/20 rounded">Ваша команда</span>
                  )}
                </div>
                
                <h3 className="text-2xl font-sans font-bold mb-4 group-hover:text-brand-accent transition-colors leading-tight text-text-main uppercase">
                  {team.name}
                </h3>

                <p className="text-sm font-sans text-text-main/70 mb-8 line-clamp-3 leading-relaxed">
                  {team.description}
                </p>
                
                <div className="mt-auto space-y-6 pt-6 border-t border-white/10">
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-text-muted">Участники</span>
                    <span className="font-sans text-lg font-bold text-text-main">{team.memberCount} <span className="text-text-muted/40 font-medium text-sm">/ {team.maxMembers}</span></span>
                  </div>
                  
                  {activity?.team?.id === team.id ? (
                    <div className="text-center py-3 text-brand-accent text-[10px] font-bold uppercase tracking-[0.2em] border border-brand-accent/30 bg-brand-accent/5 rounded-xl">
                        ВАША КОМАНДА
                    </div>
                  ) : (
                    <div className="text-center py-3 text-text-main text-[10px] font-bold uppercase tracking-[0.2em] border border-white/10 bg-white/5 rounded-xl group-hover:bg-brand-accent group-hover:border-brand-accent group-hover:text-white transition-all shadow-lg shadow-black/20">
                        ПОДРОБНЕЕ
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full vintage-card p-24 text-center items-center justify-center border-dashed bg-white/[0.02]">
               <Users size={48} className="text-text-muted/20 mb-6" />
               <div className="text-2xl font-bold mb-2 text-text-main">РЕЕСТР ПУСТ</div>
               <p className="text-text-muted/60">Пока не зафиксировано ни одной сформированной команды.</p>
            </div>
          )}
        </div>
      )}

      <TeamDetailDrawer 
        team={selectedTeam} 
        isOpen={!!selectedTeamId} 
        onClose={() => setSelectedTeamId(null)}
        onJoin={(id: string, message: string) => joinMutation.mutate({ teamId: id, message })}
        isJoining={joinMutation.isPending}
        userHasTeam={userHasTeam}
        userTeamId={activity?.team?.id}
      />

      <CreateTeamModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} />
    </div>
  );
}

function TeamDetailDrawer({ team, isOpen, onClose, onJoin, isJoining, userHasTeam, userTeamId }: any) {
  const { user: currentUser } = useAuthStore();
  const queryClient = useQueryClient();
  const [activeDrawerTab, setActiveDrawerTab] = useState<'info' | 'members' | 'requests' | 'settings'>('info');

  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const [kickConfirmId, setKickConfirmId] = useState<string | null>(null);
  const [joinPromptMode, setJoinPromptMode] = useState(false);
  const [joinMessage, setJoinMessage] = useState('');
  const [editData, setEditData] = useState({ name: '', description: '', maxMembers: 5 });

  const isLeader = team?.leaderId === currentUser?.id;

  const { data: requests } = useQuery<any[]>({
    queryKey: ['teams', team?.id, 'requests'],
    queryFn: () => apiFetch(`/api/teams/${team?.id}/requests`),
    enabled: !!team?.id && isLeader && activeDrawerTab === 'requests'
  });

  const resolveMutation = useMutation({
    mutationFn: ({ requestId, action }: any) => 
      apiFetch(`/api/teams/${team.id}/requests/${requestId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', team.id] });
      queryClient.invalidateQueries({ queryKey: ['teams', team.id, 'requests'] });
    }
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) => 
      apiFetch(`/api/teams/${team.id}/members/${userId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', team.id] });
      queryClient.invalidateQueries({ queryKey: ['teams'] });
    }
  });

  const updateTeamMutation = useMutation({
    mutationFn: (data: any) => 
      apiFetch(`/api/teams/${team.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', team.id] });
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      alert('Данные команды обновлены');
    }
  });

  const leaveTeamMutation = useMutation({
    mutationFn: () => apiFetch(`/api/teams/${team.id}/leave`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', 'activity'] });
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      onClose();
      alert('Вы покинули команду');
    },
    onError: (err: any) => alert(err.message || 'Ошибка при выходе из команды')
  });

  useEffect(() => {
    if (team) setEditData({ name: team.name, description: team.description, maxMembers: team.maxMembers });
  }, [team]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110]"
          />
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 right-0 h-full w-full max-w-2xl bg-card border-l border-border shadow-2xl z-[120] flex flex-col"
          >
            {team ? (
              <>
                <div className="p-10 md:p-14 pb-0 flex-shrink-0 space-y-8">
                  <div className="flex justify-between items-start">
                     <div className="space-y-4">
                       <div className="flex items-center gap-3">
                         <div className="font-mono text-[10px] font-bold text-brand-accent tracking-[0.2em] uppercase bg-brand-accent/10 border border-brand-accent/20 px-3 py-1 rounded-lg inline-block">
                           КОМАНДА // {team.id}
                         </div>
                         {isLeader && (
                           <div className="font-mono text-[10px] font-bold text-yellow-500 tracking-[0.2em] uppercase bg-yellow-500/10 border border-yellow-500/20 px-3 py-1 rounded-lg inline-block">
                             ЛИДЕР
                           </div>
                         )}
                       </div>
                       <h2 className="text-5xl font-sans font-bold text-text-main leading-tight uppercase tracking-tighter">
                         «{team.name}»
                       </h2>
                     </div>
                     <button onClick={onClose} className="p-3 rounded-2xl bg-white/5 border border-border text-text-muted hover:text-text-main transition-colors">
                       <X size={24} />
                     </button>
                  </div>

                  <div className="flex gap-8 border-b border-white/5">
                      {[
                        { id: 'info', label: 'ОПИСАНИЕ', icon: FileText },
                        { id: 'members', label: 'СОСТАВ', icon: Users },
                        { id: 'projects', label: 'ПРОЕКТЫ', icon: Layers },
                        ...(isLeader ? [
                          { id: 'requests', label: 'ЗАЯВКИ', icon: UserPlus, count: (requests?.length || 0) },
                          { id: 'settings', label: 'НАСТРОЙКИ', icon: Settings }
                        ] : [])
                      ].map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveDrawerTab(tab.id as any)}
                        className={`flex items-center gap-2 pb-4 text-[10px] font-bold tracking-widest transition-all relative ${
                          activeDrawerTab === tab.id ? 'text-brand-accent' : 'text-text-muted hover:text-text-main'
                        }`}
                      >
                        <tab.icon size={14} />
                        {tab.label}
                        {tab.count !== undefined && tab.count > 0 && (
                          <span className="ml-1 bg-brand-accent text-white px-2 py-0.5 rounded-full text-[8px] animate-pulse">
                            {tab.count}
                          </span>
                        )}
                        {activeDrawerTab === tab.id && (
                          <motion.div layoutId="drawer-tab-line" className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-brand-accent" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 p-8 md:p-10 pt-10 overflow-y-auto custom-scrollbar">
                  {activeDrawerTab === 'info' && (
                    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-300">
                      <div className="space-y-4">
                        <div className="font-mono text-[10px] uppercase font-bold text-brand-accent/60 tracking-[0.2em] flex items-center gap-3">
                          <div className="w-6 h-px bg-brand-accent/20" />
                          О_КОМАНДЕ
                        </div>
                        <p className="text-xl text-text-main leading-relaxed font-sans italic opacity-90">
                          {team.description || 'Описание команды не предоставлено.'}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
                          <div className="text-[10px] font-mono text-text-muted/60 uppercase tracking-widest">Дата основания</div>
                          <div className="text-lg font-bold text-text-main font-sans">
                             {new Date(team.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
                          </div>
                        </div>
                        <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
                          <div className="text-[10px] font-mono text-text-muted/60 uppercase tracking-widest">Участники</div>
                          <div className="text-lg font-bold text-brand-accent font-sans">
                            {team.members?.length || 0} / {team.maxMembers}
                          </div>
                        </div>
                      </div>

                      <div className="pt-10 border-t border-white/10">
                        {userTeamId === team.id ? (
                          <div className="p-8 rounded-2xl bg-brand-accent/10 border border-brand-accent/30 text-center space-y-4">
                            <div className="w-14 h-14 bg-brand-accent text-white rounded-full flex items-center justify-center mx-auto mb-2 shadow-lg shadow-brand-accent/20">
                              <Users size={28} />
                            </div>
                            <div className="font-mono text-[12px] uppercase font-black text-brand-accent tracking-[0.3em]">ВЫ УЧАСТНИК ЭТОЙ КОМАНДЫ</div>
                            <p className="text-text-main/70 text-sm font-medium italic">Все системы работают в штатном режиме.</p>
                            
                            {!isLeader && (
                              leaveConfirm ? (
                                <div className="flex items-center justify-center gap-4 pt-4">
                                  <span className="text-[10px] text-text-muted uppercase font-bold">Точно выйти?</span>
                                  <button onClick={() => leaveTeamMutation.mutate()} className="text-[10px] text-red-500 uppercase font-bold hover:underline">Да</button>
                                  <button onClick={() => setLeaveConfirm(false)} className="text-[10px] text-text-muted uppercase font-bold hover:underline">Нет</button>
                                </div>
                              ) : (
                                <button 
                                  onClick={() => setLeaveConfirm(true)}
                                  className="text-[10px] uppercase font-bold text-red-400 hover:text-red-300 transition-colors pt-4 flex items-center justify-center gap-2 mx-auto"
                                >
                                  <X size={14} /> Покинуть команду
                                </button>
                              )
                            )}
                          </div>
                        ) : userHasTeam ? (
                          <div className="p-8 rounded-2xl bg-white/[0.04] border border-white/10 text-center space-y-3">
                            <div className="font-mono text-[11px] uppercase font-black text-text-main tracking-widest">ЛИМИТ КОМАНД ИСЧЕРПАН</div>
                            <p className="text-sm text-text-muted font-medium">Вы уже состоите в другой команде.</p>
                          </div>
                        ) : (
                          joinPromptMode ? (
                            <div className="space-y-4 p-6 rounded-2xl bg-white/[0.04] border border-white/10">
                              <p className="text-sm text-text-muted font-medium">Введите сообщение (необязательно):</p>
                              <input 
                                type="text"
                                value={joinMessage}
                                onChange={(e) => setJoinMessage(e.target.value)}
                                className="w-full bg-background-light border border-white/10 rounded-lg p-3 text-text-main text-sm"
                                placeholder="..." 
                              />
                              <div className="flex items-center gap-3">
                                <button onClick={() => {
                                  onJoin(team.id, joinMessage);
                                  setJoinPromptMode(false);
                                  setJoinMessage('');
                                }} className="flex-1 vintage-button py-3 text-sm">ОТПРАВИТЬ ЗАЯВКУ</button>
                                <button onClick={() => { setJoinPromptMode(false); setJoinMessage(''); }} className="px-4 py-3 text-[10px] uppercase font-bold text-text-muted hover:text-white">ОТМЕНА</button>
                              </div>
                            </div>
                          ) : (
                            <button 
                              onClick={() => setJoinPromptMode(true)}
                              disabled={isJoining || team.members?.length >= team.maxMembers}
                              className="vintage-button w-full py-6 text-xl shadow-2xl shadow-brand-accent/20 hover:scale-[1.02] active:scale-95 transition-all"
                            >
                              {isJoining ? 'ОБРАБОТКА...' : team.members?.length >= team.maxMembers ? 'МЕСТ НЕТ' : 'ПОДАТЬ ЗАЯВКУ НА ВСТУПЛЕНИЕ'}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {activeDrawerTab === 'members' && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                       <div className="font-mono text-[10px] uppercase font-bold text-brand-accent/60 tracking-[0.2em] flex items-center gap-3">
                         <div className="w-6 h-px bg-brand-accent/20" />
                         УЧАСТНИКИ
                       </div>
                       <div className="grid gap-4">
                          {team.members?.map((member: any) => (
                            <div key={member.id} className="flex items-center justify-between p-5 rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] transition-all group">
                              <div className="flex items-center gap-5">
                                <div className="w-12 h-12 rounded-xl bg-brand-accent text-white flex items-center justify-center font-bold text-xl uppercase shadow-lg shadow-brand-accent/20">
                                  {member.name[0]}
                                </div>
                                <div className="space-y-0.5">
                                   <div className="font-sans text-lg font-bold text-text-main leading-tight">{member.name} {member.surname}</div>
                                   <div className="font-mono text-[10px] text-text-muted font-bold uppercase tracking-widest">{member.groupName || 'Группа не указана'}</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className={`font-mono text-[10px] font-black px-4 py-2 rounded-lg border tracking-widest uppercase transition-all ${
                                  member.role === 'LEADER' 
                                    ? 'bg-brand-accent text-white border-brand-accent shadow-[0_0_15px_rgba(99,102,241,0.3)]' 
                                    : 'bg-white/10 text-text-main border-white/20'
                                }`}>
                                  {member.role === 'LEADER' ? 'ЛИДЕР' : 'УЧАСТНИК'}
                                </div>
                                {isLeader && member.id !== currentUser?.id && (
                                  kickConfirmId === member.id ? (
                                    <div className="flex items-center gap-2 bg-red-500/10 px-3 py-2 rounded-xl border border-red-500/20">
                                      <span className="text-[10px] text-red-500 uppercase font-bold">Изгнать?</span>
                                      <button onClick={() => { removeMemberMutation.mutate(member.id); setKickConfirmId(null); }} className="text-[10px] text-red-500 font-bold uppercase hover:underline">Да</button>
                                      <button onClick={() => setKickConfirmId(null)} className="text-[10px] text-text-muted font-bold uppercase hover:underline">Нет</button>
                                    </div>
                                  ) : (
                                    <button 
                                      onClick={() => setKickConfirmId(member.id)}
                                      className="p-3 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all"
                                      title="Исключить из команды"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  )
                                )}
                              </div>
                            </div>
                          ))}
                       </div>
                    </div>
                  )}

                  {activeDrawerTab === 'projects' && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                      <div className="font-mono text-[10px] uppercase font-bold text-brand-accent/60 tracking-[0.2em] flex items-center gap-3">
                        <div className="w-6 h-px bg-brand-accent/20" />
                        ПРОЕКТЫ
                      </div>
                      
                      {!team.projects || team.projects.length === 0 ? (
                        <div className="p-12 rounded-2xl border border-dashed border-white/10 text-center space-y-4">
                          <Layers size={32} className="mx-auto text-text-muted/20" />
                          <div className="text-text-muted/60 text-sm italic font-sans">Команда пока не участвует в проектах.</div>
                        </div>
                      ) : (
                        <div className="grid gap-4">
                          {team.projects.map((project: any) => (
                            <Link 
                              key={project.id} 
                              to={`/projects/${project.id}`}
                              className="p-6 rounded-2xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] transition-all group flex items-center justify-between"
                            >
                              <div className="space-y-1">
                                <div className="text-xl font-bold text-text-main group-hover:text-brand-accent transition-colors uppercase">«{project.title}»</div>
                                <div className="font-mono text-[10px] text-text-muted flex items-center gap-2">
                                  {project.applicationStatus === 'ACCEPTED' ? (
                                    <span className="text-emerald-500 flex items-center gap-1">
                                      <Check size={10} /> УТВЕРЖДЕНО
                                    </span>
                                  ) : project.applicationStatus === 'REJECTED' ? (
                                    <span className="text-red-500 flex items-center gap-1">
                                      <X size={10} /> ОТКЛОНЕНО
                                    </span>
                                  ) : (
                                    <span className="text-yellow-500 flex items-center gap-1">
                                      <Search size={10} /> НА РАССМОТРЕНИИ
                                    </span>
                                  )}
                                  <span className="opacity-20 text-text-main">|</span>
                                  <div className="font-mono text-[9px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2 py-0.5 rounded">
                                    PROJECT // {project.id}
                                  </div>
                                </div>
                              </div>
                              <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-text-muted group-hover:bg-brand-accent group-hover:text-white group-hover:border-brand-accent transition-all">
                                <Plus size={18} className="rotate-45" />
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeDrawerTab === 'requests' && isLeader && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                      <div className="font-mono text-[10px] uppercase font-bold text-brand-accent/60 tracking-[0.2em] flex items-center gap-3">
                        <div className="w-6 h-px bg-brand-accent/20" />
                        ЗАЯВКИ
                      </div>
                      
                      {!requests || requests.length === 0 ? (
                        <div className="p-12 rounded-2xl border border-dashed border-white/10 text-center space-y-4">
                          <UserPlus size={32} className="mx-auto text-text-muted/20" />
                          <div className="text-text-muted/60 text-sm italic font-sans">Новых заявок на вступление нет.</div>
                        </div>
                      ) : (
                        <div className="grid gap-4">
                          {requests.map((req: any) => (
                            <div key={req.id} className="p-6 rounded-2xl border border-white/10 bg-white/[0.04] space-y-6">
                              <div className="flex justify-between items-start">
                                <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-text-main font-bold uppercase">
                                    {req.name[0]}
                                  </div>
                                  <div>
                                    <div className="font-sans font-bold text-text-main">{req.name} {req.surname}</div>
                                    <div className="font-mono text-[9px] text-text-muted uppercase tracking-widest">{req.groupName}</div>
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                   <button 
                                     onClick={() => resolveMutation.mutate({ requestId: req.id, action: 'REJECT' })}
                                     className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-text-muted hover:bg-red-500/20 hover:text-red-500 hover:border-red-500/20 transition-all"
                                   >
                                     <X size={18} />
                                   </button>
                                   <button 
                                     onClick={() => resolveMutation.mutate({ requestId: req.id, action: 'ACCEPT' })}
                                     className="p-2.5 rounded-xl bg-brand-accent text-white shadow-lg shadow-brand-accent/20 hover:scale-105 transition-all"
                                   >
                                     <Check size={18} />
                                   </button>
                                </div>
                              </div>
                              
                              {req.message && (
                                <div className="p-4 rounded-xl bg-black/40 border border-white/5 font-sans text-sm text-text-muted italic leading-relaxed">
                                  "{req.message}"
                                </div>
                              )}

                              <div className="text-[9px] font-mono text-text-muted/30 uppercase tracking-tighter">
                                Дата подачи: {new Date(req.createdAt).toLocaleString()}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeDrawerTab === 'settings' && isLeader && (
                    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-300">
                      <div className="font-mono text-[10px] uppercase font-bold text-brand-accent/60 tracking-[0.2em] flex items-center gap-3">
                        <div className="w-6 h-px bg-brand-accent/20" />
                        НАСТРОЙКИ
                      </div>
                      <div className="p-6 rounded-2xl bg-yellow-500/5 border border-yellow-500/20 flex gap-4 items-center">
                        <ShieldAlert className="text-yellow-500 shrink-0" size={24} />
                        <div className="text-xs text-yellow-500/80 font-medium leading-relaxed">
                          Вы находитесь в режиме управления командой.
                        </div>
                      </div>

                      <div className="space-y-6">
                        <FormField 
                          label="Название команды" 
                          value={editData.name} 
                          onChange={(v: string) => setEditData({...editData, name: v})} 
                        />
                        <FormField 
                          label="Описание команды" 
                          type="textarea" 
                          value={editData.description} 
                          onChange={(v: string) => setEditData({...editData, description: v})} 
                        />
                        <FormField 
                          label="Максимальное число участников" 
                          type="number" 
                          value={editData.maxMembers.toString()} 
                          onChange={(v: string) => setEditData({...editData, maxMembers: parseInt(v)})} 
                        />
                        
                        <div className="pt-4">
                           <button 
                             onClick={() => updateTeamMutation.mutate(editData)}
                             disabled={updateTeamMutation.isPending}
                             className="vintage-button w-full py-5 shadow-xl shadow-brand-accent/10"
                           >
                             {updateTeamMutation.isPending ? 'СОХРАНЕНИЕ...' : 'ОБНОВИТЬ ДАННЫЕ'}
                           </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full space-y-4">
                <div className="w-16 h-16 border-4 border-brand-accent border-t-transparent rounded-full animate-spin" />
                <div className="font-mono text-xs uppercase tracking-widest text-text-muted">Загрузка данных...</div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function CreateTeamModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [formData, setFormData] = useState({ name: '', description: '', maxMembers: 5 });
  const [createdTeamId, setCreatedTeamId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (data: any) => apiFetch('/api/teams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      queryClient.invalidateQueries({ queryKey: ['profile', 'activity'] });
      setCreatedTeamId(res.id);
    }
  });

  if (!isOpen) return null;

  if (createdTeamId) {
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-6 text-text-main font-sans">
        <div className="bg-card p-10 md:p-14 max-w-xl w-full border-b-4 border-brand-accent text-center shadow-2xl rounded-2xl animate-in zoom-in-95">
          <div className="w-20 h-20 bg-brand-accent/20 text-brand-accent rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg shadow-brand-accent/20">
             <Link2 size={40} />
          </div>
          <h2 className="text-4xl font-bold uppercase mb-4 tracking-tight text-white">Команда создана!</h2>
          <p className="text-lg text-text-muted/80 mb-8 leading-relaxed">Поздравляем, теперь вы Лидер группы. Поделитесь ID команды с потенциальными участниками:</p>
          <div className="bg-white/5 border border-border rounded-2xl p-6 font-mono text-3xl md:text-4xl mb-10 select-all tracking-wider text-brand-accent font-bold">
            {createdTeamId}
          </div>
          <button 
            onClick={() => {
              setCreatedTeamId(null);
              onClose();
            }}
            className="vintage-button w-full py-5 text-lg"
          >
            Вернуться в список
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-card w-full max-w-lg p-8 md:p-10 rounded-2xl border border-border shadow-[0_0_50px_rgba(0,0,0,0.5)] relative"
      >
        <button onClick={onClose} className="absolute top-6 right-6 p-2 text-text-muted hover:text-text-main transition-colors">
          <X size={20} />
        </button>

        <div className="space-y-8">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-text-main">Создать команду</h2>
            <p className="text-sm text-text-muted">Сформируйте новую проектную группу.</p>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(formData); }} className="space-y-6">
            <div className="space-y-4">
              <FormField label="Название команды" value={formData.name} onChange={(v: string) => setFormData({...formData, name: v})} required placeholder="Введите название" />
              <FormField label="Описание" type="textarea" value={formData.description} onChange={(v: string) => setFormData({...formData, description: v})} placeholder="О чем ваша команда?" />
              <FormField label="Макс. количество участников" type="number" value={formData.maxMembers.toString()} onChange={(v: string) => setFormData({...formData, maxMembers: parseInt(v)})} required />
            </div>

            <div className="flex justify-end gap-6 pt-4 items-center">
               <button type="button" onClick={onClose} className="text-[11px] uppercase font-bold tracking-widest text-text-muted hover:text-text-main transition-colors">Отмена</button>
               <button 
                 disabled={mutation.isPending}
                 className="vintage-button px-10 py-4 shadow-lg shadow-brand-accent/20"
               >
                 {mutation.isPending ? 'Создание...' : 'Создать команду'}
               </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

function FormField({ label, value, onChange, type = 'text', required = false, placeholder }: any) {
  const InputTag = type === 'textarea' ? 'textarea' : 'input';
  return (
    <div className="space-y-2">
      <label className="text-[10px] uppercase tracking-widest font-bold text-text-muted ml-1 opacity-80">{label}</label>
      <InputTag
        type={type}
        required={required}
        value={value}
        onChange={(e: any) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white/5 border border-border rounded-xl p-4 text-sm font-sans text-text-main outline-none focus:border-brand-accent focus:bg-white/[0.08] focus:ring-4 focus:ring-brand-accent/10 transition-all placeholder:text-text-muted/30"
        {...(type === 'textarea' ? { rows: 3 } : {})}
      />
    </div>
  );
}
