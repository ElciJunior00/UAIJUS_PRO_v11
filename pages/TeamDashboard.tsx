import React, { useState } from 'react';
import { Users, UserPlus, TrendingUp, Award, Activity, Briefcase, Mail, Phone, Calendar, CheckCircle, Clock, AlertCircle, BarChart2, FileSpreadsheet, Upload, Download, BrainCircuit, Zap, Target, Layers } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { LearningMetric } from '../types';

interface Member {
  id: string;
  name: string;
  role: string;
  avatar: string;
  status: 'ONLINE' | 'OFFLINE' | 'BUSY';
  tasksCompleted: number;
  tasksPending: number;
  efficiency: number; // 0-100
}

const mockMembers: Member[] = [
  { id: '1', name: 'Dr. Carlos Silva', role: 'Juiz Titular', avatar: 'CS', status: 'ONLINE', tasksCompleted: 45, tasksPending: 12, efficiency: 98 },
  { id: '2', name: 'Mariana Costa', role: 'Assessora Chefe', avatar: 'MC', status: 'BUSY', tasksCompleted: 128, tasksPending: 34, efficiency: 95 },
  { id: '3', name: 'João Santos', role: 'Estagiário', avatar: 'JS', status: 'OFFLINE', tasksCompleted: 89, tasksPending: 5, efficiency: 88 },
  { id: '4', name: 'Ana Pereira', role: 'Assistente', avatar: 'AP', status: 'ONLINE', tasksCompleted: 112, tasksPending: 22, efficiency: 92 },
];

const productivityData = [
  { name: 'Seg', tasks: 24, entrada: 30 },
  { name: 'Ter', tasks: 35, entrada: 28 },
  { name: 'Qua', tasks: 42, entrada: 45 },
  { name: 'Qui', tasks: 38, entrada: 35 },
  { name: 'Sex', tasks: 45, entrada: 40 },
];

const conclusosData = [
  { name: '0-30 dias', qtd: 145 },
  { name: '30-60 dias', qtd: 45 },
  { name: '60-100 dias', qtd: 12 },
  { name: '> 100 dias', qtd: 8 },
];

const secretariaData = [
  { name: 'Aguardando Prazo', value: 450, color: '#6366f1' },
  { name: 'Expedição', value: 120, color: '#10b981' },
  { name: 'Triagem Inicial', value: 80, color: '#f59e0b' },
  { name: 'Arquivo', value: 50, color: '#64748b' },
];

const mockLearningLogs: LearningMetric[] = [
  { id: '1', data: 'Hoje, 10:30', categoria: 'CORRECAO_MINUTA', descricao: 'Ajuste no tom de "Dano Moral" (Mais severo).', impacto: 85, aplicadoAutomaticamente: true },
  { id: '2', data: 'Ontem, 16:45', categoria: 'PREFERENCIA_ESTILO', descricao: 'Preferência detectada: Citação de súmulas no início do parágrafo.', impacto: 70, aplicadoAutomaticamente: true },
  { id: '3', data: '12/10, 09:00', categoria: 'FLUXO_TRABALHO', descricao: 'Otimização de prioridade para processos de "Idoso".', impacto: 92, aplicadoAutomaticamente: true },
];

export const TeamDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'TEAM' | 'BI'>('BI');
  const [members, setMembers] = useState(mockMembers);
  const [filter, setFilter] = useState<'ALL' | 'ONLINE'>('ALL');
  const [importLoading, setImportLoading] = useState<string | null>(null);

  const filteredMembers = filter === 'ALL' ? members : members.filter(m => m.status === 'ONLINE' || m.status === 'BUSY');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ONLINE': return 'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20';
      case 'BUSY': return 'text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20';
      default: return 'text-slate-400 bg-slate-100 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600/50';
    }
  };

  const simulateImport = (type: string) => {
    setImportLoading(type);
    setTimeout(() => {
        setImportLoading(null);
        alert(`Dados de "${type}" importados e processados pelo motor de BI.`);
    }, 2000);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fadeIn pb-24">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            {activeTab === 'TEAM' ? <Users className="text-indigo-500" /> : <BarChart2 className="text-indigo-500" />}
            {activeTab === 'TEAM' ? 'Gestão de Gabinete' : 'Inteligência & Produtividade'}
          </h2>
          <p className="text-slate-500 dark:text-slate-400">
            {activeTab === 'TEAM' 
             ? 'Controle de equipe, distribuição de processos e produtividade.' 
             : 'BI Judicial, Estatísticas em Tempo Real e Aprendizado de Máquina.'}
          </p>
        </div>
        
        <div className="flex bg-white dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm">
           <button 
             onClick={() => setActiveTab('BI')} 
             className={`px-4 py-2 rounded text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'BI' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
           >
             <Activity size={16}/> BI & Produtividade
           </button>
           <button 
             onClick={() => setActiveTab('TEAM')} 
             className={`px-4 py-2 rounded text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'TEAM' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
           >
             <Users size={16}/> Equipe
           </button>
        </div>
      </header>

      {/* --- ABA BI & ESTATÍSTICA --- */}
      {activeTab === 'BI' && (
        <div className="space-y-8 animate-fadeIn">
            
            {/* 1. DATA IMPORT SECTION */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                        <FileSpreadsheet size={20} className="text-emerald-500"/>
                        Alimentação de Dados (Integração PJe/Extension)
                    </h3>
                    <span className="text-xs bg-slate-50 dark:bg-slate-900 px-3 py-1 rounded text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 font-mono">
                        Última Sincronização: Hoje, 08:00
                    </span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {[
                        { id: 'CONCLUSOS', label: 'Relação de Conclusos', icon: Layers, desc: 'Processos prontos para sentença' },
                        { id: 'SECRETARIA', label: 'Acervo Secretaria', icon: Briefcase, desc: 'Aguardando prazo, expedição...' },
                        { id: 'PETICOES', label: 'Petições Pendentes', icon: Mail, desc: 'Juntadas não lidas' },
                        { id: 'ESTATISTICA', label: 'Produtividade Diária', icon: TrendingUp, desc: 'Metas CNJ e Saídas' }
                    ].map(item => (
                        <button 
                            key={item.id}
                            onClick={() => simulateImport(item.label)}
                            disabled={!!importLoading}
                            className="flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700/50 hover:border-indigo-400 dark:hover:border-indigo-500/30 transition-all group relative overflow-hidden"
                        >
                            {importLoading === item.label ? (
                                <div className="absolute inset-0 bg-slate-100/80 dark:bg-slate-900/80 flex items-center justify-center z-10">
                                    <Clock className="animate-spin text-indigo-500" />
                                </div>
                            ) : null}
                            <item.icon size={24} className="text-indigo-500 mb-2 group-hover:scale-110 transition-transform"/>
                            <span className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-1">{item.label}</span>
                            <span className="text-[10px] text-slate-500 text-center">{item.desc}</span>
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Upload size={14} className="text-emerald-500"/>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* 2. KPI CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="kpi-card border-l-4 border-indigo-500 bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm">
                    <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold mb-1">Acervo Total</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">4.285</p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 flex items-center gap-1"><TrendingUp size={12}/> -2% vs mês anterior</p>
                </div>
                <div className="kpi-card border-l-4 border-rose-500 bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm">
                    <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold mb-1">Conclusos > 100 dias</p>
                    <p className="text-3xl font-bold text-rose-600 dark:text-rose-400">8</p>
                    <p className="text-xs text-slate-500 mt-2">Meta CNJ: Zero</p>
                </div>
                <div className="kpi-card border-l-4 border-amber-500 bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm">
                    <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold mb-1">Petições Pendentes</p>
                    <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">142</p>
                    <p className="text-xs text-slate-500 mt-2">Média leitura: 2 min/doc</p>
                </div>
                <div className="kpi-card border-l-4 border-emerald-500 bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm">
                    <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold mb-1">Taxa de Vazão</p>
                    <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">105%</p>
                    <p className="text-xs text-slate-500 mt-2">Saídas > Entradas</p>
                </div>
            </div>

            {/* 3. GRÁFICOS DE GESTÃO */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Conclusos por Idade */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <h3 className="font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                        <Clock size={18} className="text-rose-500"/> Idade do Acervo (Conclusos)
                    </h3>
                    <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={conclusosData} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false}/>
                                <XAxis type="number" stroke="#64748b" fontSize={12} />
                                <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={12} width={80}/>
                                <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ backgroundColor: 'var(--tooltip-bg, #fff)', borderColor: 'var(--tooltip-border, #e2e8f0)', color: 'var(--tooltip-text, #000)' }} />
                                <Bar dataKey="qtd" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Status Secretaria */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <h3 className="font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                        <Briefcase size={18} className="text-amber-500"/> Distribuição Secretaria
                    </h3>
                    <div className="flex items-center justify-between">
                         <div className="h-[250px] w-[250px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={secretariaData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                        {secretariaData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: 'var(--tooltip-bg, #fff)', borderColor: 'var(--tooltip-border, #e2e8f0)', color: 'var(--tooltip-text, #000)' }} />
                                </PieChart>
                            </ResponsiveContainer>
                         </div>
                         <div className="flex-1 pl-6 space-y-3">
                            {secretariaData.map(d => (
                                <div key={d.name} className="flex items-center justify-between text-sm">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full" style={{backgroundColor: d.color}}></div>
                                        <span className="text-slate-600 dark:text-slate-300">{d.name}</span>
                                    </div>
                                    <span className="font-bold text-slate-900 dark:text-white">{d.value}</span>
                                </div>
                            ))}
                         </div>
                    </div>
                </div>
            </div>
            
            {/* 4. LEARNING LOOP (O CORAÇÃO INTELIGENTE) */}
            <div className="bg-gradient-to-r from-slate-900 to-indigo-950 dark:from-slate-900 dark:to-indigo-950 p-8 rounded-xl border border-indigo-500/30 shadow-2xl relative overflow-hidden">
                <div className="absolute -right-10 -top-10 opacity-10"><BrainCircuit size={200}/></div>
                
                <div className="relative z-10">
                    <h3 className="text-2xl font-bold text-white mb-2 flex items-center gap-3">
                        <Zap className="text-amber-400 fill-amber-400" />
                        Algoritmo de Aprendizado Contínuo (RLHF)
                    </h3>
                    <p className="text-slate-300 mb-8 max-w-2xl">
                        O sistema analisa suas correções nas minutas e interações no dashboard para personalizar os prompts e fluxos de trabalho automaticamente.
                    </p>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Metrics */}
                        <div className="bg-white/10 dark:bg-slate-950/50 p-6 rounded-xl border border-white/20 dark:border-indigo-500/20 backdrop-blur-sm">
                            <h4 className="text-sm font-bold text-indigo-200 dark:text-indigo-300 uppercase mb-4">Métricas de Assertividade</h4>
                            <div className="space-y-4">
                                <div>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="text-slate-200 dark:text-slate-400">Minutas sem Correção</span>
                                        <span className="text-emerald-300 dark:text-emerald-400 font-bold">94%</span>
                                    </div>
                                    <div className="w-full bg-slate-800/50 h-2 rounded-full"><div className="bg-emerald-500 h-full rounded-full" style={{width: '94%'}}></div></div>
                                </div>
                                <div>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="text-slate-200 dark:text-slate-400">Sugestão de Jurisprudência</span>
                                        <span className="text-indigo-300 dark:text-indigo-400 font-bold">88%</span>
                                    </div>
                                    <div className="w-full bg-slate-800/50 h-2 rounded-full"><div className="bg-indigo-500 h-full rounded-full" style={{width: '88%'}}></div></div>
                                </div>
                            </div>
                        </div>

                        {/* Recent Logs */}
                        <div className="lg:col-span-2 bg-white/10 dark:bg-slate-950/50 p-6 rounded-xl border border-white/20 dark:border-indigo-500/20 backdrop-blur-sm">
                            <h4 className="text-sm font-bold text-indigo-200 dark:text-indigo-300 uppercase mb-4 flex justify-between">
                                <span>Logs de Auto-Aperfeiçoamento</span>
                                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 dark:text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/30">ATIVO</span>
                            </h4>
                            <div className="space-y-3">
                                {mockLearningLogs.map(log => (
                                    <div key={log.id} className="flex items-start gap-3 p-3 bg-slate-900/40 rounded border border-slate-700/50 hover:border-indigo-400/50 transition-colors">
                                        <div className="mt-1">
                                            {log.categoria === 'CORRECAO_MINUTA' ? <Target size={16} className="text-rose-400"/> : 
                                             log.categoria === 'PREFERENCIA_ESTILO' ? <Award size={16} className="text-amber-400"/> :
                                             <Activity size={16} className="text-emerald-400"/>}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start">
                                                <p className="text-sm text-slate-100 dark:text-slate-200 font-medium">{log.descricao}</p>
                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">{log.data}</span>
                                            </div>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="text-[10px] bg-slate-800 px-1.5 rounded text-slate-300 dark:text-slate-400 border border-slate-600 dark:border-slate-700">{log.categoria}</span>
                                                {log.aplicadoAutomaticamente && <span className="text-[10px] text-emerald-400 flex items-center gap-0.5"><CheckCircle size={10}/> Aplicado</span>}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* --- ABA EQUIPE (ORIGINAL) --- */}
      {activeTab === 'TEAM' && (
        <>
            {/* KPI Cards (Team) */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 animate-fadeIn">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-indigo-500/20 rounded-full text-indigo-600 dark:text-indigo-400"><Users size={24}/></div>
                    <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold">Total Membros</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">{members.length}</p>
                    </div>
                </div>
                {/* ... existing KPIs ... */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-emerald-500/20 rounded-full text-emerald-600 dark:text-emerald-400"><CheckCircle size={24}/></div>
                    <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold">Minutas Hoje</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">42</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
                
                {/* Members List */}
                <div className="lg:col-span-2 space-y-6">
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
                    <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                        <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                        <Briefcase size={18} className="text-indigo-600 dark:text-indigo-400"/> Membros da Equipe
                        </h3>
                        <div className="flex bg-slate-100 dark:bg-slate-800 rounded p-1 border border-slate-200 dark:border-slate-700">
                            <button onClick={() => setFilter('ALL')} className={`text-xs px-3 py-1 rounded transition-colors ${filter === 'ALL' ? 'bg-indigo-600 text-white' : 'text-slate-500 dark:text-slate-400 hover:text-white'}`}>Todos</button>
                            <button onClick={() => setFilter('ONLINE')} className={`text-xs px-3 py-1 rounded transition-colors ${filter === 'ONLINE' ? 'bg-emerald-600 text-white' : 'text-slate-500 dark:text-slate-400 hover:text-white'}`}>Online</button>
                        </div>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                        {filteredMembers.map(member => (
                        <div key={member.id} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/20 transition-colors group">
                            <div className="flex items-center gap-4">
                                <div className="relative">
                                    <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-600">
                                    {member.avatar}
                                    </div>
                                    <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white dark:border-slate-800 ${member.status === 'ONLINE' ? 'bg-emerald-500' : member.status === 'BUSY' ? 'bg-amber-500' : 'bg-slate-500'}`}></div>
                                </div>
                                <div>
                                    <h4 className="font-bold text-slate-800 dark:text-slate-200">{member.name}</h4>
                                    <p className="text-xs text-slate-500 flex items-center gap-1">
                                    {member.role} • <span className="font-mono">{member.efficiency}% Eficiência</span>
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-6">
                                <div className="text-right hidden md:block">
                                    <p className="text-xs text-slate-400 uppercase">Tarefas</p>
                                    <p className="text-sm font-bold text-slate-900 dark:text-white">{member.tasksCompleted} <span className="text-slate-400 dark:text-slate-600">/ {member.tasksCompleted + member.tasksPending}</span></p>
                                </div>
                                <div className={`text-[10px] font-bold px-2 py-1 rounded border ${getStatusColor(member.status)}`}>
                                    {member.status}
                                </div>
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                                    <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-white" title="Email"><Mail size={16}/></button>
                                    <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-white" title="Ver Perfil"><Activity size={16}/></button>
                                </div>
                            </div>
                        </div>
                        ))}
                    </div>
                </div>
                </div>

                {/* Productivity Chart & Sidebar */}
                <div className="space-y-6">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <h3 className="font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                        <TrendingUp size={18} className="text-emerald-500"/> Produtividade Semanal
                    </h3>
                    <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={productivityData}>
                            <defs>
                            <linearGradient id="colorTasks" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                            </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                            <Tooltip 
                            contentStyle={{ backgroundColor: 'var(--tooltip-bg, #fff)', borderColor: 'var(--tooltip-border, #e2e8f0)', borderRadius: '8px', color: 'var(--tooltip-text, #000)' }}
                            itemStyle={{ color: '#34d399' }}
                            />
                            <Area type="monotone" dataKey="tasks" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorTasks)" />
                        </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-gradient-to-br from-indigo-800 to-slate-900 p-6 rounded-xl border border-indigo-500/30 text-center relative overflow-hidden text-white shadow-lg">
                    <div className="absolute top-0 right-0 p-4 opacity-5"><Award size={100}/></div>
                    <div className="w-16 h-16 bg-indigo-500 rounded-full mx-auto mb-4 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.4)]">
                        <Award size={32} className="text-white"/>
                    </div>
                    <h3 className="text-xl font-bold text-white">Destaque do Mês</h3>
                    <p className="text-indigo-300 font-bold mt-1">Mariana Costa</p>
                    <p className="text-xs text-slate-400 mt-2">128 Minutas elaboradas com 98% de taxa de aprovação sem correções.</p>
                </div>
                </div>

            </div>
        </>
      )}
      
      <style>{`
        .dark {
          --tooltip-bg: #0f172a;
          --tooltip-border: #334155;
          --tooltip-text: #f8fafc;
        }
      `}</style>
    </div>
  );
};