import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface Project {
  id: string;
  title: string;
  customer: string;
  problem: string;
  status: 'RECRUITING' | 'IN_PROGRESS' | 'COMPLETED';
  initiatorName: string;
}

interface ExchangeDetail {
  id: string;
  title: string;
  description: string;
  deadline: string;
  projects: Project[];
}

export default function ExchangeDetailPage() {
  const { id } = useParams();
  const { data: exchange, isLoading } = useQuery<ExchangeDetail>({
    queryKey: ['exchanges', id],
    queryFn: () => apiFetch(`/api/exchanges/${id}`)
  });

  if (isLoading) return <div className="animate-pulse space-y-12"><div className="h-48 bg-brand/5" /><div className="h-96 bg-brand/5" /></div>;
  if (!exchange) return <div>Биржа не найдена.</div>;

  return (
    <div className="space-y-12">
      <Link to="/exchanges" className="inline-flex items-center gap-2 font-sans text-xs font-bold uppercase tracking-widest text-text-muted hover:text-brand-accent transition-colors group">
        <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" /> Вернуться в Реестр
      </Link>

      <header className="space-y-12 pb-16 border-b border-white/5">
        <div className="space-y-8">
          <div className="flex flex-wrap items-center gap-6">
            <div className="font-mono text-[10px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2.5 py-1 rounded">
              EXCHANGE // {exchange.id}
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[9px] uppercase font-bold text-text-muted/40 tracking-widest">СРОК ПОДАЧИ:</span>
              <span className="text-base font-sans font-bold text-text-main">{format(new Date(exchange.deadline), 'dd MMM yyyy', { locale: ru })}</span>
            </div>
          </div>
          <h1 className="text-5xl md:text-8xl font-sans font-bold leading-[0.9] tracking-tighter max-w-5xl uppercase text-text-main">
            {exchange.title}
          </h1>
        </div>
        
        <div className="flex flex-col md:flex-row gap-12 justify-between items-end">
          <p className="max-w-xl font-sans text-xl leading-relaxed text-text-muted/80">{exchange.description}</p>
          <div className="flex flex-col items-end relative">
            <div className="text-[140px] font-sans font-black leading-none text-white/[0.03] absolute -bottom-8 right-0 pointer-events-none tracking-tighter">0{exchange.projects.length}</div>
            <div className="relative text-right group">
              <div className="text-7xl font-sans font-black leading-none tabular-nums text-brand-accent tracking-tighter">{exchange.projects.length}</div>
              <div className="font-mono text-[10px] uppercase font-bold tracking-[0.2em] text-text-muted/40 mt-4 whitespace-nowrap group-hover:text-brand-accent transition-colors">ПРОЕКТОВ_В_РЕЕСТРЕ</div>
            </div>
          </div>
        </div>
      </header>

      <section className="space-y-10">
        <div className="flex items-center gap-4">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] font-bold text-text-muted/60 flex items-center gap-3">
            <div className="w-8 h-px bg-white/10" />
            СЕКЦИЯ_III // ДОСТУПНЫЕ_ПРОЕКТЫ
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {exchange.projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>
    </div>
  );
}

const ProjectCard: React.FC<{ project: Project }> = ({ project }) => {
  const statusLabels = {
    RECRUITING: 'Набор команды',
    IN_PROGRESS: 'Разработка',
    COMPLETED: 'Завершен'
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="h-full"
    >
      <Link 
        to={`/projects/${project.id}`}
        className="vintage-card group h-full flex flex-col animate-in fade-in zoom-in-95 duration-500"
      >
        <div className="flex justify-between items-start mb-8">
          <div className="font-mono text-[10px] font-bold text-text-muted tracking-[0.2em] uppercase bg-white/5 border border-white/10 px-2.5 py-1 rounded">
            PROJECT // {project.id}
          </div>
          <div className="flex items-center gap-2">
             <span className={`w-1.5 h-1.5 rounded-full ${project.status === 'RECRUITING' ? 'bg-emerald-500 animate-pulse' : 'bg-text-muted/30'}`} />
             <span className={`text-[10px] uppercase font-black tracking-widest ${
               project.status === 'RECRUITING' 
                 ? 'text-emerald-500' 
                 : 'text-text-muted/60'
             }`}>
               {statusLabels[project.status]}
             </span>
          </div>
        </div>
        
        <div className="space-y-3 mb-6">
          <h3 className="text-2xl font-sans font-bold leading-tight group-hover:text-brand-accent transition-colors uppercase text-text-main">
            {project.title}
          </h3>
          <p className="font-mono text-[10px] uppercase font-bold tracking-widest text-text-muted/40">{project.customer}</p>
        </div>
        
        <p className="text-sm font-sans text-text-muted/70 line-clamp-3 leading-relaxed mb-10 overflow-hidden">
          {project.problem}
        </p>

        <div className="pt-6 flex items-center justify-between mt-auto border-t border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/5 border border-border text-text-main flex items-center justify-center font-sans font-bold text-base group-hover:bg-brand-accent group-hover:border-brand-accent group-hover:text-white transition-all">
              {project.initiatorName[0]}
            </div>
            <div className="flex flex-col">
              <span className="font-mono text-[8px] font-bold text-text-muted/40 uppercase tracking-widest leading-none mb-1">ИНИЦИАТОР</span>
              <span className="font-sans text-xs font-bold text-text-main uppercase">{project.initiatorName}</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl border border-border flex items-center justify-center text-text-muted group-hover:bg-brand-accent group-hover:border-brand-accent group-hover:text-white group-hover:scale-110 transition-all">
            <ArrowRight size={18} />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
