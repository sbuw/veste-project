import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { Calendar, Layers, Plus, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface Exchange {
  id: string;
  title: string;
  description: string;
  deadline: string;
  status: 'ACTIVE' | 'CLOSED';
}

export default function ExchangesPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const { data: exchanges, isLoading } = useQuery<Exchange[]>({
    queryKey: ['exchanges'],
    queryFn: () => apiFetch('/api/exchanges')
  });

  const filteredExchanges = exchanges?.filter(ex => {
    const matchesSearch = (ex.title || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || ex.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-4">
          <h1 className="text-5xl md:text-7xl font-sans font-bold tracking-tighter text-text-main uppercase">
            Список Бирж
          </h1>
          <p className="max-w-xl text-text-muted text-lg font-sans leading-relaxed">
            Архив актуальных площадок для реализации студенческих инициатив и формирования междисциплинарных команд.
          </p>
        </div>
      </div>

      <div className="h-px w-full bg-border/50" />

      <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
        <div className="relative flex-1 group w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-brand-accent transition-colors" size={18} />
          <input 
            type="text"
            placeholder="Поиск по названию площадки..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-border rounded-xl py-4 pl-12 pr-4 text-sm font-sans text-text-main outline-none focus:border-brand-accent focus:bg-white/[0.08] focus:ring-4 focus:ring-brand-accent/10 transition-all placeholder:text-text-muted/40"
          />
        </div>
        
        <div className="flex p-1 bg-white/5 border border-white/5 rounded-xl self-stretch md:self-auto overflow-x-auto thin-scrollbar">
          {['ALL', 'ACTIVE', 'CLOSED'].map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`px-6 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${
                statusFilter === filter 
                  ? 'bg-brand-accent text-white shadow-lg shadow-brand-accent/20' 
                  : 'text-text-muted hover:text-text-main hover:bg-white/5'
              }`}
            >
              {filter === 'ALL' ? 'Все' : filter === 'ACTIVE' ? 'Активны' : 'Архив'}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {[1, 2].map(n => <div key={n} className="h-80 bg-white/5 rounded-2xl animate-pulse border border-border" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filteredExchanges && filteredExchanges.length > 0 ? (
            filteredExchanges.map((ex) => (
              <Link 
                key={ex.id}
                to={`/exchanges/${ex.id}`}
                className="vintage-card group animate-in fade-in slide-in-from-bottom-4 duration-500"
              >
                <div className="flex justify-between items-start mb-10">
                  <div className="font-mono text-[10px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2.5 py-1 rounded">
                    БИРЖА // {ex.id}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full animate-pulse ${ex.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    <span className={`text-[10px] font-bold uppercase tracking-[0.15em] ${
                      ex.status === 'ACTIVE' ? 'text-emerald-500' : 'text-rose-500'
                    }`}>
                      {ex.status === 'ACTIVE' ? 'Активна' : 'Закрыта'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col h-full">
                  <h2 className="text-3xl md:text-4xl font-sans font-bold mb-6 group-hover:text-brand-accent transition-colors leading-tight uppercase text-text-main">
                    {ex.title}
                  </h2>
                  
                  <div className="mt-auto grid grid-cols-2 gap-8 pt-6 border-t border-white/5">
                    <div>
                      <div className="font-mono text-xs uppercase font-bold text-text-main/80 mb-2 tracking-widest">Крайний срок</div>
                      <div className="text-base font-sans font-semibold text-text-main">{format(new Date(ex.deadline), 'dd MMM yyyy', { locale: ru })}</div>
                    </div>
                    <div>
                      <div className="font-mono text-xs uppercase font-bold text-text-main/80 mb-2 tracking-widest">Цикл</div>
                      <div className="text-base font-sans font-semibold text-text-main uppercase">ОСЕНЬ 2026</div>
                    </div>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="col-span-full vintage-card p-24 text-center items-center justify-center bg-white/[0.02] border-dashed">
              <Layers size={48} className="text-text-muted/20 mb-6" />
              <div className="text-2xl font-bold mb-2 text-text-main">Биржи не найдены</div>
              <p className="text-text-muted/60">В данный момент нет активных бирж проектов.</p>
            </div>
          )}
          
          <div 
            onClick={() => {
              alert('Ваш запрос на создание новой биржи проектов отправлен. Вы получите уведомление в профиле.');
            }}
            className="vintage-card border-dashed p-10 flex flex-col justify-center items-center cursor-pointer group hover:bg-brand-accent/5 hover:border-brand-accent/50 transition-all text-center min-h-[320px]"
          >
            <div className="w-16 h-16 rounded-2xl bg-white/5 border border-border flex items-center justify-center text-text-muted/40 group-hover:scale-110 group-hover:bg-brand-accent/10 group-hover:text-brand-accent group-hover:border-brand-accent/30 transition-all mb-6">
              <Plus size={32} strokeWidth={1.5} />
            </div>
            <span className="font-sans text-sm font-bold tracking-tight text-text-muted/60 group-hover:text-brand-accent transition-colors">Создать Новую Биржу</span>
          </div>
        </div>
      )}
    </div>
  );
}
