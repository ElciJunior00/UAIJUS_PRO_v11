import React, { useState, useEffect } from 'react';
import { Palette, Share2, Briefcase, Zap, Copy, Image as ImageIcon, Instagram, Linkedin, DollarSign, Calendar, Target, PenTool } from 'lucide-react';
import { generateMarketingPost, generateSalesProposal } from '../services/geminiService';
import { MarketingPost, SalesProposal, ProcessAnalysisResult } from '../types';

export const Studio: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'VISUAL' | 'MARKETING' | 'SALES'>('VISUAL');
  const [selectedCase, setSelectedCase] = useState<ProcessAnalysisResult | null>(null);
  const [history, setHistory] = useState<ProcessAnalysisResult[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Results
  const [postResult, setPostResult] = useState<MarketingPost | null>(null);
  const [salesResult, setSalesResult] = useState<SalesProposal | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('ANALYSIS_HISTORY');
    if (saved) {
      const parsed = JSON.parse(saved);
      setHistory(parsed);
      if (parsed.length > 0) setSelectedCase(parsed[0]);
    }
  }, []);

  const handleCreatePost = async (platform: 'INSTAGRAM' | 'LINKEDIN') => {
    if (!selectedCase) return;
    setLoading(true);
    try {
      const summary = `Caso: ${selectedCase.assunto}. Resumo: ${selectedCase.resumo}. Tese vencedora (simulada): ${selectedCase.pontosControvertidos[0]?.conclusaoSugerida || 'Vitória do consumidor'}.`;
      const result = await generateMarketingPost(summary);
      setPostResult({...result, platform});
    } catch (e) {
      console.error(e);
      alert('Erro ao gerar post');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProposal = async () => {
    if (!selectedCase) return;
    setLoading(true);
    try {
      const caseData = `Cliente potencial com caso de ${selectedCase.assunto}. Valor da causa: ${selectedCase.valorCausa}. Complexidade: Média.`;
      const result = await generateSalesProposal(caseData);
      setSalesResult(result);
    } catch (e) {
      console.error(e);
      alert('Erro ao gerar proposta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fadeIn pb-24">
      {/* Header */}
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Palette className="text-pink-500" />
            UaiJus Studio
          </h2>
          <p className="text-slate-500 dark:text-slate-400">Design Visual, Marketing Jurídico e Vendas</p>
        </div>
        
        {/* Case Selector */}
        <div className="flex items-center gap-2">
           <span className="text-sm text-slate-500">Caso Base:</span>
           <select 
             className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-sm rounded-lg p-2 max-w-[200px]"
             onChange={(e) => setSelectedCase(history.find(h => h.numeroProcesso === e.target.value) || null)}
             value={selectedCase?.numeroProcesso || ''}
           >
             {history.map(h => (
               <option key={h.numeroProcesso} value={h.numeroProcesso}>{h.numeroProcesso} - {h.assunto}</option>
             ))}
           </select>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex bg-white dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 w-fit shadow-sm">
         <button onClick={() => setActiveTab('VISUAL')} className={`px-6 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'VISUAL' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
           <ImageIcon size={16} /> Visual Law
         </button>
         <button onClick={() => setActiveTab('MARKETING')} className={`px-6 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'MARKETING' ? 'bg-pink-600 text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
           <Share2 size={16} /> Marketing
         </button>
         <button onClick={() => setActiveTab('SALES')} className={`px-6 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'SALES' ? 'bg-emerald-600 text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
           <Briefcase size={16} /> Vendas (CRM)
         </button>
      </div>

      {/* Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Workspace */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* VISUAL LAW TAB */}
          {activeTab === 'VISUAL' && selectedCase && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-8 shadow-sm animate-fadeIn relative overflow-hidden">
               <div className="absolute top-0 right-0 p-4 opacity-5"><Palette size={200} /></div>
               
               <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                 <Zap className="text-indigo-600 dark:text-indigo-400" /> Linha do Tempo Visual
               </h3>

               {/* Timeline Visual Law Style */}
               <div className="relative border-l-4 border-indigo-500/30 ml-4 space-y-8 pl-8 py-4">
                 {selectedCase.timeline.map((evt, idx) => (
                   <div key={idx} className="relative group">
                     <span className={`absolute -left-[42px] w-6 h-6 rounded-full border-4 border-emerald-50 dark:border-slate-900 z-10 transition-transform group-hover:scale-125 ${
                       evt.tipo === 'AUTOR' ? 'bg-indigo-500' : evt.tipo === 'REU' ? 'bg-rose-500' : 'bg-emerald-500'
                     }`}></span>
                     
                     <div className="bg-slate-50 dark:bg-slate-900/80 p-5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-lg hover:border-indigo-500/50 transition-all">
                       <div className="flex justify-between items-start mb-2">
                         <span className="text-xs font-bold font-mono bg-white dark:bg-slate-800 px-2 py-1 rounded text-slate-500 dark:text-slate-300 border border-slate-200 dark:border-transparent">{evt.data}</span>
                         <span className={`text-[10px] uppercase font-bold tracking-wider ${
                           evt.tipo === 'AUTOR' ? 'text-indigo-600 dark:text-indigo-400' : evt.tipo === 'REU' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                         }`}>{evt.tipo}</span>
                       </div>
                       <h4 className="text-lg font-bold text-slate-800 dark:text-white mb-1">{evt.evento}</h4>
                       <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{evt.descricao}</p>
                     </div>
                   </div>
                 ))}
               </div>

               <div className="mt-8 flex justify-end">
                 <button className="btn-secondary" onClick={() => window.print()}>
                   <Copy size={16} /> Exportar PDF (Print)
                 </button>
               </div>
            </div>
          )}

          {/* MARKETING TAB */}
          {activeTab === 'MARKETING' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                <h3 className="font-bold text-slate-800 dark:text-white mb-4">Gerador de Conteúdo Jurídico</h3>
                <div className="flex gap-4 mb-6">
                  <button onClick={() => handleCreatePost('INSTAGRAM')} disabled={loading} className="flex-1 py-4 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg font-bold text-white flex items-center justify-center gap-2 hover:opacity-90 transition-opacity shadow-lg shadow-pink-500/20">
                    <Instagram size={20} /> Post Instagram
                  </button>
                  <button onClick={() => handleCreatePost('LINKEDIN')} disabled={loading} className="flex-1 py-4 bg-[#0077b5] rounded-lg font-bold text-white flex items-center justify-center gap-2 hover:opacity-90 transition-opacity shadow-lg shadow-blue-500/20">
                    <Linkedin size={20} /> Artigo LinkedIn
                  </button>
                </div>
              </div>

              {loading && <div className="text-center p-8"><div className="animate-spin w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full mx-auto"></div><p className="mt-2 text-slate-400">Criando copy persuasiva...</p></div>}

              {postResult && (
                <div className="bg-slate-900 border border-slate-700 rounded-xl overflow-hidden shadow-2xl">
                  <div className="p-4 bg-slate-950 border-b border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-bold uppercase text-slate-500 tracking-wider">Preview {postResult.platform}</span>
                    <button className="text-slate-400 hover:text-white" onClick={() => navigator.clipboard.writeText(postResult.title + '\n\n' + postResult.caption)}><Copy size={16}/></button>
                  </div>
                  <div className="p-8">
                     <div className="mb-6 bg-slate-800 aspect-square rounded-lg flex items-center justify-center border-2 border-dashed border-slate-700 relative group">
                        <div className="text-center p-6">
                          <ImageIcon size={48} className="mx-auto text-slate-600 mb-2" />
                          <p className="text-xs text-slate-500 font-mono">{postResult.imagePrompt}</p>
                        </div>
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="text-white text-sm font-bold">Prompt para Designer / Midjourney</span>
                        </div>
                     </div>
                     <h2 className="text-xl font-bold text-white mb-4">{postResult.title}</h2>
                     <p className="text-slate-300 whitespace-pre-line mb-6">{postResult.caption}</p>
                     <div className="flex flex-wrap gap-2">
                       {postResult.hashtags.map(tag => (
                         <span key={tag} className="text-blue-400 text-sm">{tag}</span>
                       ))}
                     </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SALES TAB */}
          {activeTab === 'SALES' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center shadow-sm">
                 <div>
                   <h3 className="font-bold text-slate-800 dark:text-white">Proposta de Honorários Inteligente</h3>
                   <p className="text-sm text-slate-500 dark:text-slate-400">Gere uma proposta baseada na complexidade deste caso.</p>
                 </div>
                 <button onClick={handleCreateProposal} disabled={loading} className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20">
                   <DollarSign size={20} /> Gerar Proposta
                 </button>
              </div>

              {loading && <div className="text-center p-8"><div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto"></div><p className="mt-2 text-slate-400">Calculando estratégia e pricing...</p></div>}

              {salesResult && (
                <div className="bg-white text-slate-900 rounded-xl shadow-2xl overflow-hidden border border-slate-200">
                   <div className="bg-slate-900 text-white p-8">
                     <div className="flex justify-between items-start mb-8">
                       <h1 className="text-2xl font-bold flex items-center gap-2"><Briefcase className="text-emerald-400"/> PROPOSTA DE SERVIÇOS JURÍDICOS</h1>
                       <div className="text-right">
                         <p className="text-sm opacity-70">Data</p>
                         <p className="font-mono">{new Date().toLocaleDateString()}</p>
                       </div>
                     </div>
                     <p className="text-xl">Para: {salesResult.clientName}</p>
                   </div>
                   
                   <div className="p-8 space-y-8">
                     <section>
                       <h4 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2 mb-4 flex items-center gap-2">
                         <Target size={20} className="text-indigo-600" /> Estratégia Jurídica
                       </h4>
                       <p className="text-slate-600 leading-relaxed whitespace-pre-line">{salesResult.strategy}</p>
                     </section>

                     <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <section className="bg-slate-50 p-6 rounded-lg border border-slate-200">
                           <h4 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                             <DollarSign size={20} className="text-emerald-600" /> Investimento
                           </h4>
                           <p className="text-slate-700 font-medium whitespace-pre-line">{salesResult.pricing}</p>
                        </section>

                        <section className="bg-slate-50 p-6 rounded-lg border border-slate-200">
                           <h4 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                             <Calendar size={20} className="text-amber-600" /> Estimativa de Tempo
                           </h4>
                           <p className="text-slate-700 whitespace-pre-line">{salesResult.timeline}</p>
                        </section>
                     </div>

                     <section className="bg-indigo-50 p-6 rounded-lg border border-indigo-100">
                        <p className="text-indigo-900 italic text-center font-medium">"{salesResult.closingPitch}"</p>
                     </section>
                   </div>
                   
                   <div className="bg-slate-100 p-4 text-center text-xs text-slate-500 border-t border-slate-200">
                     Gerado por UaiJus Pro Intelligence • Documento Confidencial
                   </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Right Sidebar (Context) */}
        <div className="lg:col-span-1 space-y-4">
           {!selectedCase ? (
             <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 text-center text-slate-500 dark:text-slate-400 shadow-sm">
               <p>Selecione um caso do histórico para ativar o Studio.</p>
             </div>
           ) : (
             <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 sticky top-24 shadow-sm">
               <h4 className="font-bold text-slate-800 dark:text-white mb-4 border-b border-slate-200 dark:border-slate-700 pb-2">Contexto do Caso</h4>
               <ul className="space-y-4 text-sm">
                 <li>
                   <span className="text-xs text-slate-500 dark:text-slate-400 block uppercase">Processo</span>
                   <span className="text-indigo-600 dark:text-indigo-400 font-mono">{selectedCase.numeroProcesso}</span>
                 </li>
                 <li>
                   <span className="text-xs text-slate-500 dark:text-slate-400 block uppercase">Assunto</span>
                   <span className="text-slate-700 dark:text-slate-300">{selectedCase.assunto}</span>
                 </li>
                 <li>
                   <span className="text-xs text-slate-500 dark:text-slate-400 block uppercase">Valor</span>
                   <span className="text-emerald-600 dark:text-emerald-400 font-bold">{selectedCase.valorCausa}</span>
                 </li>
               </ul>
               
               <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
                 <h4 className="font-bold text-slate-800 dark:text-white mb-3 text-xs uppercase">Sugestões da IA</h4>
                 <div className="space-y-2">
                   <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400">
                     ✨ O tema "Dano Moral" tem alto engajamento no Instagram.
                   </div>
                   <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400">
                     📈 Este caso tem perfil para honorários de êxito (30%).
                   </div>
                 </div>
               </div>
             </div>
           )}
        </div>

      </div>
      
      <style>{`
        .btn-secondary { @apply bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-4 py-2 rounded-lg font-medium transition-all duration-200 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-sm shadow-sm; }
      `}</style>
    </div>
  );
};