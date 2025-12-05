import React, { useEffect, useState } from 'react';
import { ShieldCheck, Users, CreditCard, Terminal, Coins, Settings, Save, ExternalLink, Activity, Lock, Eye, AlertOctagon, Server, Database, CheckSquare, ListTodo, Rocket } from 'lucide-react';
import { getDailyReport, getTotalReport, getUsageLogs } from '../services/costService';
import { getSystemConfig, saveSystemConfig, resetSystemConfig } from '../services/configService';
import { TokenUsage, SystemConfig } from '../types';

export const AdminDashboard: React.FC = () => {
  const [dailyReport, setDailyReport] = useState({ calls: 0, costBRL: 0, tokens: 0 });
  const [totalReport, setTotalReport] = useState({ calls: 0, costBRL: 0, tokens: 0 });
  const [logs, setLogs] = useState<TokenUsage[]>([]);
  
  // Config State
  const [config, setConfig] = useState<SystemConfig>(getSystemConfig());
  const [activeTab, setActiveTab] = useState<'COMMAND' | 'AUDIT' | 'SETUP' | 'HEALTH' | 'GOVERNANCE' | 'ROADMAP'>('ROADMAP');
  const [saveStatus, setSaveStatus] = useState('');

  // Simulação de Status de Serviços (Health Check)
  const servicesStatus = [
    { name: 'Geração de Minuta', status: 'OPERACIONAL', latency: '1.2s', uptime: '100.00%' },
    { name: 'Chat', status: 'OPERACIONAL', latency: '450ms', uptime: '100.00%' },
  ];

  useEffect(() => {
    setDailyReport(getDailyReport());
    setTotalReport(getTotalReport());
    setLogs(getUsageLogs().slice(0, 100)); 
    setConfig(getSystemConfig());
  }, []);

  const handleSaveConfig = () => {
    saveSystemConfig(config);
    setSaveStatus('Configurações salvas e auditadas!');
    setTimeout(() => setSaveStatus(''), 3000);
  };

  const handleResetConfig = () => {
    if (confirm('Atenção: Ação destrutiva. Restaurar padrões?')) {
      const def = resetSystemConfig();
      setConfig(def);
      setSaveStatus('Configurações restauradas.');
      setTimeout(() => setSaveStatus(''), 3000);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto animate-fadeIn pb-20">
      <header className="mb-8 flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="text-indigo-600 dark:text-indigo-500" />
            Centro de Comando
          </h2>
          <p className="text-slate-500 dark:text-slate-400">Controle, Governança e Auditoria</p>
        </div>
        
        <div className="flex bg-white dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 overflow-x-auto shadow-sm">
           <button onClick={() => setActiveTab('COMMAND')} className={`tab-btn ${activeTab === 'COMMAND' ? 'active' : ''}`}>Visão Geral</button>
           <button onClick={() => setActiveTab('GOVERNANCE')} className={`tab-btn ${activeTab === 'GOVERNANCE' ? 'active' : ''}`}>Governança IA</button>
           <button onClick={() => setActiveTab('ROADMAP')} className={`tab-btn ${activeTab === 'ROADMAP' ? 'active' : ''} flex items-center gap-1`}><Rocket size={14}/> Roadmap</button>
           <button onClick={() => setActiveTab('AUDIT')} className={`tab-btn ${activeTab === 'AUDIT' ? 'active' : ''}`}>Auditoria</button>
           <button onClick={() => setActiveTab('HEALTH')} className={`tab-btn ${activeTab === 'HEALTH' ? 'active' : ''}`}>Health</button>
           <button onClick={() => setActiveTab('SETUP')} className={`tab-btn ${activeTab === 'SETUP' ? 'active' : ''}`}>Setup</button>
        </div>
      </header>

      {/* COMMAND TAB (Visão Executiva) */}
      {activeTab === 'COMMAND' && (
        <div className="space-y-8 animate-fadeIn">
          {/* KPI Cards would go here */}
        </div>
      )}

      {/* SETUP TAB */}
      {activeTab === 'SETUP' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
             <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
               <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                 <Terminal size={18} className="text-emerald-600 dark:text-emerald-400"/> Credenciais & Integrações
               </h3>
             </div>
             <div className="p-6 space-y-4">
               <div>
                 <label className="block text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Google Gemini API Key</label>
                 <div className="flex gap-2">
                   <div className="flex-1 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded px-3 py-2 text-emerald-800 dark:text-emerald-200 text-sm font-mono flex items-center gap-2">
                      <Lock size={14} />
                      CHAVE GERENCIADA PELO AMBIENTE (PROCESS.ENV)
                   </div>
                 </div>
                 <p className="text-xs text-slate-500 mt-1">A chave de API está sendo injetada seguramente pelo ambiente de execução (Zero-Config).</p>
               </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};