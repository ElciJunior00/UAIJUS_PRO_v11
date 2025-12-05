
import React, { useState, useEffect } from 'react';
import { ShieldCheck, Mail, ArrowRight, Loader2, AlertCircle, CheckCircle2, FlaskConical, Database, ServerOff } from 'lucide-react';
import { AppRoute } from '../types';
import { signIn, isRunningInDemoMode, getSession } from '../services/supabaseClient';

interface LoginPageProps {
  setRoute: (route: AppRoute) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ setRoute }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    setIsDemo(isRunningInDemoMode());
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      // Tenta login (Se for demo, simula sucesso)
      await signIn(email);
      
      if (isDemo) {
        // No modo Demo, damos um feedback visual rápido e recarregamos para entrar
        setSuccessMsg("Ambiente de Simulação: Acesso autorizado.");
        setTimeout(async () => {
            const session = await getSession();
            if (session) {
                // Força reload para garantir que o App.tsx pegue a sessão do localStorage mockado
                window.location.reload(); 
            }
        }, 1500);
      } else {
        setSuccessMsg(`Link de acesso seguro enviado para ${email}. Verifique sua caixa de entrada.`);
      }
      
      if (!isDemo) setLoading(false);
    } catch (error: any) {
      console.error(error);
      setErrorMsg(error.message || "Falha na autenticação.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Effect */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-900/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-900/10 rounded-full blur-[120px]"></div>
      </div>

      <div className="w-full max-w-md bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-fadeIn z-10">
        
        {/* Header */}
        <div className="bg-slate-950/50 p-8 text-center border-b border-slate-800 relative">
          <div className="w-16 h-16 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.3)]">
             <ShieldCheck size={32} className="text-indigo-500" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">UAIJUS PRO</h1>
          <p className="text-slate-500 text-sm mt-2 font-medium">Plataforma de Inteligência Jurídica</p>
          
          {isDemo && (
             <div className="absolute top-4 right-4">
               <span className="flex h-3 w-3">
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                 <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
               </span>
             </div>
          )}
        </div>

        {/* Demo Mode Notice Banner */}
        {isDemo && (
          <div className="bg-amber-500/10 border-y border-amber-500/20 p-4">
             <div className="flex items-start gap-3">
               <div className="p-1.5 bg-amber-500/20 rounded text-amber-400 mt-0.5"><ServerOff size={16}/></div>
               <div>
                 <h3 className="text-amber-400 font-bold text-xs uppercase tracking-wide flex items-center gap-2">
                   Modo de Demonstração Ativo
                 </h3>
                 <p className="text-[11px] text-amber-200/70 mt-1 leading-tight">
                   Backend Supabase não detectado. O sistema está rodando com banco de dados volátil (local) para testes de interface e IA.
                 </p>
               </div>
             </div>
          </div>
        )}

        {/* Form */}
        {successMsg && !isDemo ? (
          <div className="p-8 text-center space-y-4 animate-fadeIn">
            <div className="w-12 h-12 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto text-emerald-400">
              <CheckCircle2 size={24} />
            </div>
            <h3 className="text-white font-bold text-lg">Verifique seu Email</h3>
            <p className="text-slate-400 text-sm">{successMsg}</p>
            <button 
              onClick={() => setSuccessMsg(null)}
              className="mt-4 text-indigo-400 text-sm hover:text-indigo-300 underline"
            >
              Voltar para login
            </button>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="p-8 space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email de Acesso</label>
              <div className="relative group">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-500 transition-colors" size={18} />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg py-3 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all placeholder:text-slate-600 disabled:opacity-50"
                  placeholder={isDemo ? "juiz.teste@tjmg.jus.br" : "seu.email@tribunal.jus.br"}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg flex items-center gap-2 text-rose-400 text-xs animate-fadeIn">
                <AlertCircle size={14} /> {errorMsg}
              </div>
            )}
            
            {successMsg && isDemo && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center gap-2 text-emerald-400 text-xs animate-fadeIn">
                <CheckCircle2 size={14} /> {successMsg}
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading}
              className={`w-full font-bold py-3 rounded-lg shadow-lg transition-all flex items-center justify-center gap-2 hover:translate-y-[-1px] disabled:opacity-50 disabled:cursor-not-allowed ${
                isDemo 
                  ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-500/20' 
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/20'
              }`}
            >
              {loading ? <Loader2 className="animate-spin" /> : <>
                {isDemo ? 'Entrar (Simulação)' : 'Acessar Plataforma'} <ArrowRight size={18} />
              </>}
            </button>

            <div className="text-center text-[10px] text-slate-600 mt-4 leading-relaxed">
               {isDemo ? (
                 <span className="text-amber-500/70">Ambiente volátil. Dados não serão salvos permanentemente.</span>
               ) : (
                 <span>Acesso restrito e monitorado. Log de IP ativo.</span>
               )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
