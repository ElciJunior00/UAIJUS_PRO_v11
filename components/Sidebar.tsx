import React, { useEffect, useState } from 'react';
import { LayoutDashboard, FileText, Layers, Settings, ShieldCheck, Users, Bot, Palette, Zap, Building, Moon, Sun, Lock } from 'lucide-react';
import { AppRoute, UserProfile, UserRole } from '../types';

interface SidebarProps {
  currentRoute: AppRoute;
  setRoute: (route: AppRoute) => void;
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  theme?: 'light' | 'dark';
  toggleTheme?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentRoute, setRoute, userRole, setUserRole, theme, toggleTheme }) => {
  const [userProfile, setUserProfile] = useState<UserProfile>({
    id: 'u1',
    email: 'juiz.titular@tjmg.jus.br',
    role: userRole,
    plan: 'ENTERPRISE',
    teamId: 'gabinete-12',
    credits: {
      available: 5000,
      used: 150,
      limit: 10000
    }
  });

  useEffect(() => {
    setUserProfile(prev => ({ ...prev, role: userRole }));
  }, [userRole]);

  useEffect(() => {
    const usageLogs = JSON.parse(localStorage.getItem('USAGE_LOGS') || '[]');
    const totalTokens = usageLogs.reduce((acc: number, log: any) => acc + (log.inputTokens + log.outputTokens), 0);
    const usedCredits = Math.floor(totalTokens / 1000);
    
    setUserProfile(prev => ({
      ...prev,
      credits: {
        ...prev.credits,
        used: usedCredits,
        available: Math.max(0, prev.credits.limit - usedCredits)
      }
    }));
  }, []);

  const commonItems = [
    { id: AppRoute.ANALYSIS, label: 'Análise Processual', icon: FileText },
    { id: AppRoute.BATCH, label: 'Processamento Lote', icon: Layers },
    { id: AppRoute.ASSISTANT, label: 'Assistente IA', icon: Bot },
  ];

  const adminItems = [
    { id: AppRoute.DASHBOARD, label: 'Dashboard Executivo', icon: LayoutDashboard },
    { id: AppRoute.STUDIO, label: 'UaiJus Studio', icon: Palette },
    { id: AppRoute.ADMIN, label: 'Painel Master', icon: ShieldCheck },
  ];

  const operationalItems = userRole === 'ADMIN' 
    ? [...adminItems.slice(0, 1), ...commonItems, ...adminItems.slice(1)]
    : commonItems;

  const getPlanColor = (plan: string) => {
    if (plan === 'PRO') return 'text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/20';
    if (plan === 'ENTERPRISE') return 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20';
    return 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700';
  };

  const percentageUsed = (userProfile.credits.used / userProfile.credits.limit) * 100;

  return (
    <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-screen fixed left-0 top-0 z-50 transition-colors duration-300">
      <div className="p-6 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-700 to-emerald-600 dark:from-indigo-400 dark:to-emerald-400 bg-clip-text text-transparent flex items-center gap-2">
          <ShieldCheck className="w-8 h-8 text-indigo-700 dark:text-indigo-500" />
          UaiJus
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-500 mt-1 uppercase tracking-wider font-semibold flex items-center gap-1">
          <Lock size={10} className="text-emerald-500"/> Assistida por IA
        </p>
      </div>

      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto custom-scrollbar">
        
        {userProfile.teamId && (
          <div className="mb-6 px-4 py-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700/50 flex items-center gap-3">
             <div className="p-1.5 bg-indigo-100 dark:bg-indigo-500/20 rounded text-indigo-700 dark:text-indigo-400"><Building size={16}/></div>
             <div>
               <p className="text-[10px] text-slate-500 uppercase font-bold">Gabinete Virtual</p>
               <p className="text-xs text-slate-700 dark:text-slate-200 font-bold">12ª Vara Cível TJMG</p>
             </div>
          </div>
        )}

        <p className="px-4 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Operacional</p>
        {operationalItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setRoute(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 font-medium text-sm ${
              currentRoute === item.id
                ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-l-4 border-indigo-600 dark:border-indigo-500'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <item.icon size={18} />
            <span>{item.label}</span>
          </button>
        ))}

        {userRole === 'ADMIN' && (
          <div className="pt-6 animate-fadeIn">
            <p className="px-4 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Gestão (Master)</p>
            <button 
              onClick={() => setRoute(AppRoute.TEAM)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 font-medium text-sm ${
                currentRoute === AppRoute.TEAM
                  ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-l-4 border-indigo-600 dark:border-indigo-500'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Users size={18} />
              <span>Membros & Equipe</span>
            </button>
          </div>
        )}
      </nav>

      <div className="px-4 mb-2">
         <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm">
            <label className="text-[10px] text-slate-500 uppercase font-bold block mb-2">Simular Perfil</label>
            <div className="flex gap-1">
               <button 
                 onClick={() => setUserRole('ADMIN')}
                 className={`flex-1 text-[10px] py-1.5 rounded font-medium transition-colors ${userRole === 'ADMIN' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
               >
                 Admin
               </button>
               <button 
                 onClick={() => setUserRole('JUIZ')}
                 className={`flex-1 text-[10px] py-1.5 rounded font-medium transition-colors ${userRole === 'JUIZ' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
               >
                 Juiz
               </button>
               <button 
                 onClick={() => setUserRole('ASSESSOR')}
                 className={`flex-1 text-[10px] py-1.5 rounded font-medium transition-colors ${userRole === 'ASSESSOR' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
               >
                 Assessor
               </button>
            </div>
         </div>
      </div>

      <div className="px-4 mb-2">
        <div className={`rounded-xl p-4 border shadow-sm ${getPlanColor(userProfile.plan)}`}>
           <div className="flex justify-between items-center mb-2">
             <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1">
               <Zap size={12} /> Plano {userProfile.plan}
             </span>
             {userRole === 'ADMIN' && <button className="text-[10px] font-medium underline hover:text-slate-900 dark:hover:text-white">Gerenciar</button>}
           </div>
           
           <div className="mb-1 flex justify-between text-xs">
             <span className="text-slate-500 dark:text-slate-400 font-medium">Tokens IA</span>
             <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{userProfile.credits.available}</span>
           </div>
           <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
             <div 
               className={`h-full rounded-full ${percentageUsed > 90 ? 'bg-rose-500' : 'bg-indigo-500'}`} 
               style={{ width: `${Math.min(percentageUsed, 100)}%` }}
             ></div>
           </div>
        </div>
      </div>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50/50 dark:bg-slate-900/50">
          {toggleTheme && (
            <button
              onClick={toggleTheme}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 hover:shadow-sm border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
            >
              {theme === 'dark' ? <Sun size={18} className="text-amber-500"/> : <Moon size={18} className="text-indigo-600"/>}
              <span className="font-medium text-sm">{theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}</span>
            </button>
          )}

          <button
            onClick={() => setRoute(AppRoute.SETTINGS)}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 text-sm font-medium ${
              currentRoute === AppRoute.SETTINGS
                ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 shadow-sm border border-indigo-100 dark:border-transparent'
                : 'text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 hover:shadow-sm border border-transparent hover:border-slate-200 dark:hover:border-slate-700'
            }`}
          >
            <Settings size={18} />
            <span>Configurações</span>
          </button>
      </div>
    </aside>
  );
};