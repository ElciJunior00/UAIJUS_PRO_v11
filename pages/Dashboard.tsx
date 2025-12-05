import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, Clock, FileCheck, Coins, DollarSign, Zap, Shield, CheckCircle, Activity, Server, Database } from 'lucide-react';

const data = [
  { name: 'Seg', docs: 40, tokens: 2400, saved: 1200 },
  { name: 'Ter', docs: 30, tokens: 1398, saved: 900 },
  { name: 'Qua', docs: 20, tokens: 9800, saved: 600 },
  { name: 'Qui', docs: 27, tokens: 3908, saved: 810 },
  { name: 'Sex', docs: 18, tokens: 4800, saved: 540 },
  { name: 'Sáb', docs: 23, tokens: 3800, saved: 690 },
  { name: 'Dom', docs: 34, tokens: 4300, saved: 750 },
];

export const Dashboard: React.FC = () => {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fadeIn pb-24">
      <header>
        <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <TrendingUp className="text-indigo-600 dark:text-indigo-500" />
          Dashboard Executivo
        </h2>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Visão geral de produtividade e economia</p>
      </header>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 dark:opacity-10 group-hover:opacity-10 dark:group-hover:opacity-20 transition-opacity">
            <FileCheck size={60} />
          </div>
          <div className="flex items-center gap-3 mb-2">
             <div className="p-2 bg-indigo-50 dark:bg-indigo-500/10 rounded-lg text-indigo-600 dark:text-indigo-400"><FileCheck size={20} /></div>
             <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Processos</h3>
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-white">192</p>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 font-medium flex items-center gap-1"><TrendingUp size={12}/> +12% essa semana</p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 dark:opacity-10 group-hover:opacity-10 dark:group-hover:opacity-20 transition-opacity">
            <Coins size={60} />
          </div>
          <div className="flex items-center gap-3 mb-2">
             <div className="p-2 bg-amber-50 dark:bg-amber-500/10 rounded-lg text-amber-600 dark:text-amber-400"><Coins size={20} /></div>
             <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Tokens IA</h3>
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-white">30.4k</p>
          <p className="text-xs text-slate-500 dark:text-slate-500 mt-2 font-medium">Uso otimizado (Flash 2.0)</p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 dark:opacity-10 group-hover:opacity-10 dark:group-hover:opacity-20 transition-opacity">
            <Clock size={60} />
          </div>
          <div className="flex items-center gap-3 mb-2">
             <div className="p-2 bg-emerald-50 dark:bg-emerald-500/10 rounded-lg text-emerald-600 dark:text-emerald-400"><Clock size={20} /></div>
             <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Tempo Salvo</h3>
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-white">48h</p>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 font-medium">~6 dias de trabalho</p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 dark:opacity-10 group-hover:opacity-10 dark:group-hover:opacity-20 transition-opacity">
            <DollarSign size={60} />
          </div>
          <div className="flex items-center gap-3 mb-2">
             <div className="p-2 bg-rose-50 dark:bg-rose-500/10 rounded-lg text-rose-600 dark:text-rose-400"><DollarSign size={20} /></div>
             <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Economia</h3>
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-white">R$ 5.4k</p>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 font-medium">ROI Estimado: 450%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Charts */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <h3 className="font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
             <Zap size={18} className="text-amber-500 dark:text-amber-400" />
             Produtividade Semanal
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorDocs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--tooltip-bg, #fff)', 
                    borderColor: 'var(--tooltip-border, #e2e8f0)', 
                    borderRadius: '8px', 
                    color: 'var(--tooltip-text, #1e293b)',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                  itemStyle={{ color: '#6366f1' }}
                />
                <Area type="monotone" dataKey="docs" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorDocs)" name="Documentos" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activity / Status */}
        <div className="space-y-6">
           <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
             <div className="flex justify-between items-center mb-4">
               <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                 <Activity size={18} className="text-emerald-500 dark:text-emerald-400" /> Infraestrutura
               </h3>
               <span className="text-[10px] bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/20 font-bold tracking-wide">OPERACIONAL</span>
             </div>
             <div className="space-y-5">
                <div>
                   <div className="flex justify-between text-sm mb-1.5">
                     <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2 font-medium"><Server size={14} className="text-slate-400"/> Gemini 2.0 Flash</span>
                     <span className="text-emerald-600 dark:text-emerald-400 font-bold text-xs">ONLINE (14ms)</span>
                   </div>
                   <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full"><div className="bg-emerald-500 h-full rounded-full shadow-sm" style={{width: '100%'}}></div></div>
                </div>
                <div>
                   <div className="flex justify-between text-sm mb-1.5">
                     <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2 font-medium"><Database size={14} className="text-slate-400"/> Supabase DB</span>
                     <span className="text-emerald-600 dark:text-emerald-400 font-bold text-xs">CONNECTED</span>
                   </div>
                   <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full"><div className="bg-emerald-500 h-full rounded-full shadow-sm" style={{width: '98%'}}></div></div>
                </div>
                <div>
                   <div className="flex justify-between text-sm mb-1.5">
                     <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2 font-medium"><Shield size={14} className="text-slate-400"/> Firewall WAF</span>
                     <span className="text-indigo-600 dark:text-indigo-400 font-bold text-xs">ACTIVE</span>
                   </div>
                   <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full"><div className="bg-indigo-500 h-full rounded-full shadow-sm" style={{width: '100%'}}></div></div>
                </div>
             </div>
           </div>

           <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 p-6 rounded-xl border border-indigo-500/30 shadow-lg text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <Shield size={100} />
              </div>
              <h3 className="font-bold text-lg mb-4 relative z-10">Conformidade Legal ⚖️</h3>
              <ul className="text-sm space-y-3 text-indigo-100 relative z-10 font-medium">
                <li className="flex items-center gap-2"><CheckCircle size={16} className="text-emerald-300"/> LGPD Compliance Check</li>
                <li className="flex items-center gap-2"><CheckCircle size={16} className="text-emerald-300"/> Res. CNJ 332/2020</li>
                <li className="flex items-center gap-2"><CheckCircle size={16} className="text-emerald-300"/> ISO 27001 (Security)</li>
              </ul>
           </div>
        </div>
      </div>
      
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