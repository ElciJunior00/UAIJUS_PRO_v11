
import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { ProcessAnalysis } from './pages/ProcessAnalysis';
import { BatchProcessor } from './pages/BatchProcessor';
import { AdminDashboard } from './pages/AdminDashboard';
import { Assistant } from './pages/Assistant';
import { Studio } from './pages/Studio';
import { TeamDashboard } from './pages/TeamDashboard';
import { LoginPage } from './pages/LoginPage';
import { ErrorBoundary } from './components/ErrorBoundary'; // Importação do ErrorBoundary
import { AppRoute, UserRole } from './types';
import { HashRouter } from 'react-router-dom';
import { X, BookOpen, Key, Download, HelpCircle, LogOut, Lock, ShieldAlert } from 'lucide-react';
import { signOut, getSupabase } from './services/supabaseClient';

const HelpModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fadeIn">
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
      <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-950">
        <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <BookOpen className="text-indigo-600 dark:text-indigo-500" />
          Guia Rápido - UAIJUS PRO
        </h3>
        <button onClick={onClose} className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
          <X size={24} />
        </button>
      </div>
      
      <div className="overflow-y-auto p-8 space-y-8 custom-scrollbar bg-white dark:bg-slate-900">
        <section>
          <h4 className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mb-4 flex items-center gap-2">
            <Key size={20} /> 1. Segurança e Acesso
          </h4>
          <p className="text-slate-700 dark:text-slate-300">
            O acesso é controlado via Magic Link. Certifique-se de que sua organização está habilitada no painel administrativo.
          </p>
        </section>

        <section>
          <h4 className="text-lg font-bold text-amber-600 dark:text-amber-400 mb-4 flex items-center gap-2">
            <HelpCircle size={20} /> 2. Análise Processual
          </h4>
          <ul className="list-disc list-inside space-y-2 text-slate-700 dark:text-slate-300 ml-2">
            <li>Copie o número do processo (CNJ) e cole na tela <strong>Análise Individual</strong>.</li>
            <li>O sistema utiliza Gemini 2.0 para extração de entidades e identificação de controvérsias.</li>
            <li>Documentos PDF são processados via Vision API (sujeito a limites de tamanho).</li>
          </ul>
        </section>
      </div>
      
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end">
        <button onClick={onClose} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium transition-colors">
          Fechar
        </button>
      </div>
    </div>
  </div>
);

// Componente de Acesso Negado (403)
const AccessDenied: React.FC<{ role: string }> = ({ role }) => (
  <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-fadeIn bg-white dark:bg-slate-950 min-h-[60vh] rounded-xl border border-slate-200 dark:border-slate-800 m-8 shadow-sm">
    <div className="w-24 h-24 bg-rose-100 dark:bg-rose-500/10 rounded-full flex items-center justify-center mb-6 border border-rose-200 dark:border-rose-500/20 shadow-xl">
      <ShieldAlert size={48} className="text-rose-600 dark:text-rose-500" />
    </div>
    <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Acesso Restrito</h2>
    <p className="text-slate-600 dark:text-slate-400 max-w-md mb-8">
      A funcionalidade que você tentou acessar é exclusiva para o perfil <strong>Administrador Master</strong>. Seu perfil atual ({role}) não possui as credenciais necessárias.
    </p>
    <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300 flex items-center gap-3 shadow-sm">
      <Lock size={16} className="text-amber-500 dark:text-amber-400" />
      <span>Contate a Governança de TI do Tribunal para solicitar elevação de privilégio.</span>
    </div>
  </div>
);

const App: React.FC = () => {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(AppRoute.LOGIN);
  const [userRole, setUserRole] = useState<UserRole>('ADMIN');
  const [showHelp, setShowHelp] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [session, setSession] = useState<any>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved) return saved as 'light' | 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'dark';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  useEffect(() => {
    const sb = getSupabase();
    
    const checkSession = async () => {
      if (sb) {
        const { data } = await sb.auth.getSession();
        if (data.session) {
          setSession(data.session);
          setCurrentRoute(AppRoute.DASHBOARD);
        } else {
          setCurrentRoute(AppRoute.LOGIN);
        }

        const { data: { subscription } } = sb.auth.onAuthStateChange((_event, session) => {
          setSession(session);
          if (!session) {
             setCurrentRoute(AppRoute.LOGIN);
          }
        });

        setSessionLoading(false);
        return () => subscription.unsubscribe();
      } else {
        setSessionLoading(false);
        setCurrentRoute(AppRoute.LOGIN);
      }
    };

    checkSession();
  }, []);

  const handleLogout = async () => {
    await signOut();
    setSession(null);
    setCurrentRoute(AppRoute.LOGIN);
  };

  const renderContent = () => {
    switch (currentRoute) {
      case AppRoute.LOGIN:
        return <LoginPage setRoute={setCurrentRoute} />;
      case AppRoute.ANALYSIS:
        // PASSANDO A PROP userRole
        return <ProcessAnalysis userRole={userRole} />;
      case AppRoute.BATCH:
        return <BatchProcessor />;
      case AppRoute.ASSISTANT:
        return <Assistant />;
    }

    const restrictedRoutes = [AppRoute.DASHBOARD, AppRoute.STUDIO, AppRoute.ADMIN, AppRoute.TEAM];
    
    if (restrictedRoutes.includes(currentRoute)) {
      if (userRole === 'ADMIN') {
        switch (currentRoute) {
          case AppRoute.DASHBOARD: return <Dashboard />;
          case AppRoute.STUDIO: return <Studio />;
          case AppRoute.ADMIN: return <AdminDashboard />;
          case AppRoute.TEAM: return <TeamDashboard />;
        }
      } else {
        return <AccessDenied role={userRole} />;
      }
    }

    return <Dashboard />;
  };

  if (sessionLoading) {
    return (
      <div className="min-h-screen bg-emerald-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-indigo-600 dark:border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-600 dark:text-slate-400 animate-pulse font-mono uppercase tracking-widest text-xs">Securing Connection...</p>
        </div>
      </div>
    );
  }

  // Wrap de Segurança com ErrorBoundary
  return (
    <ErrorBoundary>
      <HashRouter>
        <div className="flex min-h-screen bg-emerald-50/60 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-indigo-500 selection:text-white transition-colors duration-300">
          {!session && currentRoute !== AppRoute.LOGIN ? (
             <LoginPage setRoute={setCurrentRoute} />
          ) : (
             <>
                {currentRoute !== AppRoute.LOGIN && (
                  <Sidebar 
                    currentRoute={currentRoute} 
                    setRoute={setCurrentRoute} 
                    userRole={userRole} 
                    setUserRole={setUserRole} 
                    theme={theme}
                    toggleTheme={toggleTheme}
                  />
                )}
                
                <main className={`flex-1 ${currentRoute !== AppRoute.LOGIN ? 'ml-64' : ''} relative transition-all`}>
                  {currentRoute !== AppRoute.LOGIN && (
                    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-8 py-4 flex justify-between items-center transition-colors duration-300 shadow-sm">
                      <div className="flex items-center gap-3">
                        <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${userRole === 'ADMIN' ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {session?.user?.email ? `SESSION: ${session.user.email}` : 'SYSTEM_READY'} • <span className="font-bold uppercase text-indigo-700 dark:text-indigo-400">{userRole} MODE</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <button 
                          onClick={() => setShowHelp(true)}
                          className="text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-white transition-colors flex items-center gap-2"
                        >
                          <BookOpen size={16} /> Docs
                        </button>
                        <div className="h-4 w-px bg-slate-300 dark:bg-slate-700"></div>
                        <button
                          onClick={handleLogout}
                          className="text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors flex items-center gap-2"
                        >
                          <LogOut size={16} /> Sair
                        </button>
                        <div className="w-8 h-8 rounded-full bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white font-bold text-xs cursor-pointer hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-colors shadow-lg shadow-indigo-500/20" title={session?.user?.email}>
                          {session?.user?.email?.substring(0,2).toUpperCase() || 'AD'}
                        </div>
                      </div>
                    </header>
                  )}

                  <div className={currentRoute !== AppRoute.LOGIN ? "min-h-[calc(100vh-65px)]" : ""}>
                    {renderContent()}
                  </div>
                </main>
             </>
          )}
          
          {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
        </div>
      </HashRouter>
    </ErrorBoundary>
  );
};

export default App;
