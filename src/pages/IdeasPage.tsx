import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { Plus, X, Copy, Check, Filter, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface Idea {
  id: string;
  title: string;
  customer: string;
  problem: string;
  solution: string;
  result: string;
  resources: string;
  initiatorId: string;
  initiatorName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  createdAt: string;
}

export default function IdeasPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: ideas, isLoading, isError, error } = useQuery<Idea[]>({
    queryKey: ['ideas'],
    queryFn: () => apiFetch('/api/ideas')
  });

  const filteredIdeas = ideas?.filter(idea => {
    const matchesSearch = (idea.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (idea.initiatorName || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || idea.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const selectedIdeaId = searchParams.get('id');
  const selectedIdea = ideas?.find(i => i.id === selectedIdeaId);

  const closeDrawer = () => {
    searchParams.delete('id');
    setSearchParams(searchParams);
  };

  const openIdea = (id: string) => {
    setSearchParams({ id });
  };

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="space-y-4">
          <h1 className="text-5xl md:text-7xl font-sans font-bold tracking-tighter text-text-main uppercase">
            Банк Идей
          </h1>
          <p className="max-w-xl text-text-muted text-lg font-sans leading-relaxed">
            Коллекция концепций, технологических вызовов и гипотез, ожидающих своей технической реализации.
          </p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="vintage-button"
        >
          <Plus size={20} />
          Предложить идею
        </button>
      </div>

      <div className="h-px w-full bg-border/50" />

      <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
        <div className="relative flex-1 w-full group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-brand-accent transition-colors" size={18} />
          <input 
            type="text"
            placeholder="Поиск по названию или автору..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-border rounded-xl py-4 pl-12 pr-4 text-sm font-sans text-text-main outline-none focus:border-brand-accent focus:bg-white/[0.08] focus:ring-4 focus:ring-brand-accent/10 transition-all placeholder:text-text-muted/40"
          />
        </div>
        
        <div className="flex p-1 bg-white/5 border border-white/5 rounded-xl self-stretch md:self-auto overflow-x-auto thin-scrollbar">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`px-6 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${
                statusFilter === filter 
                  ? 'bg-brand-accent text-white shadow-lg shadow-brand-accent/20' 
                  : 'text-text-muted hover:text-text-main hover:bg-white/5'
              }`}
            >
              {filter === 'ALL' ? 'Все' : filter === 'PENDING' ? 'Модерация' : filter === 'APPROVED' ? 'Одобрено' : 'Отклонено'}
            </button>
          ))}
        </div>
      </div>

      {isError && (
        <div className="bg-red-500/10 text-red-500 border border-red-500/20 p-6 text-center rounded-2xl font-mono text-sm max-w-2xl mx-auto">
          SYSTEM ERROR: {error?.message}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map(n => <div key={n} className="h-80 bg-white/5 border border-border animate-pulse rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredIdeas && filteredIdeas.length > 0 ? (
            filteredIdeas.map((idea) => (
              <motion.div
                layoutId={`idea-${idea.id}`}
                key={idea.id}
                onClick={() => openIdea(idea.id)}
                className="vintage-card cursor-pointer group animate-in fade-in zoom-in-95 duration-500"
              >
                <div className="flex justify-between items-start mb-8 text-text-muted">
                  <div className="font-mono text-[10px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2.5 py-1 rounded">
                    ИДЕЯ // {idea.id}
                  </div>
                  <StatusBadge status={idea.status} isTransparent />
                </div>
                
                <h3 className="text-2xl font-sans font-bold mb-10 group-hover:text-brand-accent transition-colors leading-tight text-text-main">
                  «{idea.title}»
                </h3>
                
                <div className="mt-auto flex items-center justify-between pt-6 border-t border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-brand-accent/20 text-brand-accent flex items-center justify-center font-sans font-bold text-sm">
                      {idea.initiatorName?.[0] || '?'}
                    </div>
                    <span className="font-sans text-[10px] font-semibold text-text-muted/80 uppercase tracking-wider">{idea.initiatorName}</span>
                  </div>
                  <div className="font-mono text-xs text-text-main font-bold">
                    {format(new Date(idea.createdAt), 'dd.MM.yy')}
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="col-span-full vintage-card p-24 text-center items-center justify-center border-dashed bg-white/[0.02]">
              <div className="text-2xl font-bold mb-2 text-text-main">СПИСОК ПУСТ</div>
              <p className="text-text-muted/60">Предложений пока не зафиксировано.</p>
            </div>
          )}
        </div>
      )}

      {/* Idea Detail Drawer */}
      <AnimatePresence>
        {selectedIdea && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeDrawer}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed right-0 top-0 h-full w-full max-w-2xl bg-card/95 backdrop-blur-2xl border-l border-border z-[70] shadow-[0_0_50px_rgba(0,0,0,0.5)] p-8 md:p-12 overflow-y-auto"
            >
              <div className="flex justify-between items-start mb-12">
                <div className="space-y-1">
                  <div className="font-mono text-[10px] text-brand-accent tracking-[0.2em] font-bold uppercase mb-1 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-accent" />
                    ИДЕЯ // {selectedIdea.id}
                  </div>
                  <div className="font-sans text-sm text-text-muted">
                    Дата публикации: {format(new Date(selectedIdea.createdAt), 'dd MMMM yyyy', { locale: ru })}
                  </div>
                </div>
                <div className="flex gap-4">
                  <ShareButton id={selectedIdea.id} title={selectedIdea.title} />
                  <button onClick={closeDrawer} className="p-2.5 rounded-xl border border-border text-text-muted hover:bg-white/5 hover:text-text-main transition-all">
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="space-y-10">
                <header className="space-y-6 pb-10 border-b border-white/5">
                  <StatusBadge status={selectedIdea.status} />
                  <h2 className="text-4xl md:text-5xl font-sans font-bold leading-tight text-text-main">«{selectedIdea.title}»</h2>
                  <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                    <div className="w-12 h-12 rounded-xl bg-brand-accent text-white flex items-center justify-center font-sans font-bold text-xl shadow-lg shadow-brand-accent/20">
                      {selectedIdea.initiatorName[0]}
                    </div>
                    <div className="space-y-0.5">
                      <div className="font-sans text-lg font-bold text-text-main leading-tight">{selectedIdea.initiatorName}</div>
                      <div className="font-mono text-[11px] text-text-muted uppercase tracking-widest font-bold">Автор идеи</div>
                    </div>
                  </div>
                </header>

                <Section title="Заказчик / Контекст" content={selectedIdea.customer || 'н/д'} />
                <Section title="Описание проблемы" content={selectedIdea.problem} />
                <Section title="Концепция решения" content={selectedIdea.solution} />
                <Section title="Ожидаемый результат" content={selectedIdea.result} />
                <Section title="Требуемые ресурсы" content={selectedIdea.resources} />

                {selectedIdea.status === 'REJECTED' && (
                  <div className="bg-rose-500/10 p-8 rounded-2xl border border-rose-500/20 space-y-3 mt-12">
                    <div className="font-mono text-[10px] uppercase font-bold text-rose-500 tracking-widest">Комментарий к отказу</div>
                    <p className="text-lg font-sans font-semibold text-rose-200/80 leading-relaxed">{selectedIdea.rejectionReason}</p>
                  </div>
                )}
                
                {(user?.role === 'ADMIN' || user?.role === 'MODERATOR') && selectedIdea.status === 'PENDING' && (
                   <ModerationActions idea={selectedIdea} />
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Create Idea Modal */}
      <CreateIdeaModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}

function Section({ title, content }: { title: string; content: string }) {
  return (
    <div className="space-y-2">
      <h4 className="text-[10px] uppercase font-bold tracking-[0.2em] text-text-muted/60">{title}</h4>
      <p className="text-base text-text-main/90 leading-relaxed font-medium">{content}</p>
    </div>
  );
}

function StatusBadge({ status, isTransparent }: { status: string; isTransparent?: boolean }) {
  const norm = String(status || 'PENDING').toUpperCase().trim();
  const styles: Record<string, string> = {
    PENDING: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    APPROVED: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    REJECTED: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
  };
  
  const transparentStyles: Record<string, string> = {
    PENDING: 'text-amber-500 border-amber-500/20 bg-amber-500/5',
    APPROVED: 'text-emerald-500 border-emerald-500/20 bg-emerald-500/5',
    REJECTED: 'text-rose-500 border-rose-500/20 bg-rose-500/5',
  };

  const labels: Record<string, string> = { 
    PENDING: 'Модерация', 
    APPROVED: 'Одобрено', 
    REJECTED: 'Отклонено' 
  };
  
  const currentStyle = isTransparent 
    ? (transparentStyles[norm] || transparentStyles.PENDING)
    : (styles[norm] || styles.PENDING);
    
  const currentLabel = labels[norm] || norm;
  
  return (
    <span className={`inline-flex items-center justify-center text-[10px] uppercase font-bold px-3 py-1 rounded-md border ${currentStyle} tracking-wider min-w-[90px]`}>
      {currentLabel}
    </span>
  );
}

function CreateIdeaModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [formData, setFormData] = useState({
    title: '', customer: '', problem: '', solution: '', result: '', resources: ''
  });
  const [isSuccess, setIsSuccess] = useState(false);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (data: any) => apiFetch('/api/ideas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ideas'] });
      setIsSuccess(true);
      setFormData({ title: '', customer: '', problem: '', solution: '', result: '', resources: '' });
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 2500);
    }
  });

  if (!isOpen) return null;

  if (isSuccess) {
    return (
      <div className="fixed inset-0 bg-brand/90 backdrop-blur-md z-[100] flex items-center justify-center p-6 text-text-main font-sans">
        <div className="bg-card p-12 max-w-xl w-full border-b-4 border-brand-accent text-center shadow-2xl rounded-2xl animate-in zoom-in-95">
          <div className="w-20 h-20 bg-brand-accent/20 text-brand-accent rounded-full flex items-center justify-center mx-auto mb-8">
            <Check size={40} />
          </div>
          <h2 className="text-4xl font-bold uppercase mb-4 tracking-tight">Принято!</h2>
          <p className="text-lg text-text-muted/80 leading-relaxed">Ваша идея отправлена на модерацию. Она появится в списке после одобрения модератором.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm min-h-screen z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-card w-full max-w-4xl p-8 md:p-10 rounded-2xl border border-border shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-y-auto max-h-[90vh]"
      >
        <div className="flex justify-between items-start mb-8">
          <div className="space-y-1">
            <h2 className="text-3xl font-bold tracking-tight text-text-main">Новая идея проекта</h2>
            <p className="text-text-muted text-sm border-l-2 border-brand-accent pl-4">Предложите свою идею.</p>
          </div>
          <button onClick={onClose} className="p-2.5 rounded-xl border border-border text-text-muted hover:bg-white/5 hover:text-text-main transition-all">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(formData); }} className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <FormField label="Название идеи" value={formData.title} onChange={(v: string) => setFormData({...formData, title: v})} required placeholder="Короткое и звучное название" />
          <FormField label="Заказчик" value={formData.customer} onChange={(v: string) => setFormData({...formData, customer: v})} placeholder="Организация или стейкхолдер" />
          <div className="md:col-span-2">
            <FormField label="Суть проблемы" type="textarea" value={formData.problem} onChange={(v: string) => setFormData({...formData, problem: v})} required placeholder="Какую боль или потребность мы закрываем?" />
          </div>
          <FormField label="Концепция решения" type="textarea" value={formData.solution} onChange={(v: string) => setFormData({...formData, solution: v})} required placeholder="Как именно мы решим проблему?" />
          <FormField label="Ожидаемый результат" type="textarea" value={formData.result} onChange={(v: string) => setFormData({...formData, result: v})} required placeholder="Что будет конечным продуктом?" />
          <div className="md:col-span-2">
            <FormField label="Требуемые ресурсы" value={formData.resources} onChange={(v: string) => setFormData({...formData, resources: v})} required placeholder="Стек технологий, оборудование, знания..." />
          </div>

          <div className="md:col-span-2 pt-6 flex justify-end gap-6 items-center">
            <button type="button" onClick={onClose} className="text-[11px] uppercase tracking-widest font-bold text-text-muted hover:text-text-main transition-colors">Отмена</button>
            <button 
              className="vintage-button px-10 py-4 shadow-lg shadow-brand-accent/20"
              disabled={mutation.isPending}
            >
              <Plus size={18} />
              {mutation.isPending ? 'Отправка...' : 'Отправить на модерацию'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function FormField({ label, value, onChange, type = 'text', required = false, placeholder }: any) {
  const InputTag = type === 'textarea' ? 'textarea' : 'input';
  return (
    <div className="space-y-2">
      <label className="text-[10px] uppercase tracking-widest font-bold text-text-muted ml-1 opacity-80">{label} {required && '*'}</label>
      <InputTag
        required={required}
        value={value}
        onChange={(e: any) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white/5 border border-border rounded-xl p-4 text-sm font-sans text-text-main outline-none focus:border-brand-accent focus:bg-white/[0.08] focus:ring-4 focus:ring-brand-accent/10 transition-all placeholder:text-text-muted/30"
        {...(type === 'textarea' ? { rows: 4 } : {})}
      />
    </div>
  );
}

function ShareButton({ id, title }: { id: string, title?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    const url = `${window.location.origin}/ideas?id=${id}`;
    
    if (navigator.share) {
      navigator.share({
        title: `Idea: ${title || 'Untitled'}`,
        url: url
      }).catch(console.error);
    } else {
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  return (
    <button onClick={copy} className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold bg-brand-accent/10 border border-brand-accent/20 text-brand-accent px-4 py-2 rounded-xl hover:bg-brand-accent hover:text-white transition-all">
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied ? 'Скопировано' : 'Поделиться'}
    </button>
  );
}

function ModerationActions({ idea }: { idea: Idea }) {
  const queryClient = useQueryClient();
  const [rejectPromptMode, setRejectPromptMode] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const mutation = useMutation({
    mutationFn: (data: any) => apiFetch(`/api/ideas/${idea.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ideas'] })
  });

  return (
    <div className="pt-12 border-t border-brand/20 space-y-6">
      <h4 className="text-[10px] uppercase font-bold tracking-[0.2em]">Модерация</h4>
      {rejectPromptMode ? (
        <div className="flex gap-2 w-full max-w-sm">
          <input
            type="text"
            className="flex-1 bg-white/5 border border-white/10 p-3 text-sm focus:outline-none focus:border-brand-accent/50 text-text-main"
            placeholder="Укажите причину отказа..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <button 
             onClick={() => {
               if (rejectReason.trim()) {
                 mutation.mutate({ status: 'REJECTED', rejectionReason: rejectReason });
               }
             }}
             className="bg-red-600 text-white px-6 py-3 text-[10px] uppercase font-bold tracking-widest"
          >
            ОК
          </button>
          <button 
             onClick={() => {
               setRejectPromptMode(false);
               setRejectReason('');
             }}
             className="bg-white/10 text-text-muted px-6 py-3 text-[10px] uppercase font-bold tracking-widest hover:text-white"
          >
            Отмена
          </button>
        </div>
      ) : (
        <div className="flex gap-4">
          <button 
             onClick={() => mutation.mutate({ status: 'APPROVED' })}
             className="bg-green-600 text-white px-8 py-3 text-[10px] uppercase font-bold tracking-widest"
          >
            Одобрить
          </button>
          <button 
             onClick={() => {
               setRejectPromptMode(true);
             }}
             className="bg-red-600 text-white px-8 py-3 text-[10px] uppercase font-bold tracking-widest"
          >
            Отклонить
          </button>
        </div>
      )}
    </div>
  );
}
