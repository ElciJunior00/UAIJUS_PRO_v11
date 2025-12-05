import React, { useState, useEffect, useRef } from 'react';
import { Search, FileText, Scale, Database, UploadCloud, User, Gavel, BookOpen, PenTool, Layout, Copy, CheckCircle, Plus, Trash2, Zap, BrainCircuit, Scan, AlertCircle, Calendar, Info, FileSearch, Loader2, X, Paperclip, ShieldAlert, Lock, Clock, History, Sparkles, ChevronRight, MessageSquare, FolderInput, Filter, ScrollText, FlaskConical, FolderPlus, FileJson, FileType } from 'lucide-react';
import { analyzeProcess, FilePayload } from '../services/geminiService';
import { generateDraftFromWizard, generateWizardQuestions } from '../services/workflowService';
import { ProcessAnalysisResult, AnalysisMode, DraftType, WizardQuestion, PjeConnectionStatus } from '../types';
import { useLocation, useNavigate } from 'react-router-dom';
import { exportToWord } from '../services/exportService';
import { ProcessRepository, ProcessLogMeta } from '../services/processRepository';

const MAX_TOTAL_SIZE_MB = 20;
const MAX_TOTAL_SIZE_BYTES = MAX_TOTAL_SIZE_MB * 1024 * 1024;

interface ProcessAnalysisProps {
  userRole?: string;
}

export const ProcessAnalysis: React.FC<ProcessAnalysisProps> = ({ userRole = 'ASSESSOR' }) => {
  // --- STATE MANAGEMENT ---
  const [processNumber, setProcessNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("Iniciando...");
  const [result, setResult] = useState<ProcessAnalysisResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('STANDARD');
  const [activeTab, setActiveTab] = useState<'PANORAMA' | 'CONTROVERSIA' | 'LABORATORIO'>('PANORAMA');

  // Wizard / Minuta State
  const [selectedDraftType, setSelectedDraftType] = useState<DraftType>('SENTENCA_PROCEDENTE');
  const [wizardLoading, setWizardLoading] = useState(false);
  const [wizardQuestions, setWizardQuestions] = useState<WizardQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [generatedMinuta, setGeneratedMinuta] = useState<string | null>(null);

  // Security & PJe
  const [securityAlert, setSecurityAlert] = useState<string | null>(null);
  const [pjeStatus, setPjeStatus] = useState<PjeConnectionStatus>({ connected: false, system: null, tribunal: null });

  // History State
  const [historyRecent, setHistoryRecent] = useState<ProcessLogMeta[]>([]);
  const [historySearch, setHistorySearch] = useState('');
  const [historyCategory, setHistoryCategory] = useState<'TODOS' | 'SENTENCA' | 'DECISAO' | 'DESPACHO'>('TODOS');

  // File Upload State
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [filePayloads, setFilePayloads] = useState<FilePayload[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [readingFilesProgress, setReadingFilesProgress] = useState<{current: number, total: number} | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const location = useLocation();
  const navigate = useNavigate();

  // --- LIFECYCLE HOOKS ---

  useEffect(() => {
    refreshHistory();
  }, []);

  // Handle Extension Import
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const importData = searchParams.get('import');

    if (importData) {
      try {
        setLoading(true);
        setLoadingMsg("Importando dados da Extensão...");
        
        const jsonString = decodeURIComponent(escape(window.atob(importData)));
        const data = JSON.parse(jsonString);
        
        if (data.dados) {
            const importedResult: ProcessAnalysisResult = {
                numeroProcesso: data.numeroProcesso,
                classe: data.dados.classe,
                assunto: data.dados.assunto,
                valorCausa: data.dados.valorCausa,
                partes: { autor: data.dados.autor, reu: data.dados.reu },
                resumo: data.dados.resumo,
                probabilidade: 85,
                timeline: [],
                peticaoInicial: { sintese: "Importado via Extensão", pedidos: [], documentos: [] },
                contestacao: { sintese: "Importado via Extensão", preliminares: [], documentos: [] },
                pontosControvertidos: [
                    {
                        id: "1",
                        tema: "Controvérsia Principal (Importada)",
                        contexto: "Gerado a partir da captura de tela do PJe.",
                        argumentosAutor: [{ argumento: "Vide petição inicial nos autos." }],
                        argumentosReu: [{ argumento: "Vide contestação nos autos." }],
                        jurisprudencia: [],
                        conclusaoSugerida: "Necessária análise dos PDFs para aprofundamento."
                    }
                ],
                faseProcessual: "Em andamento"
            };
            
            setResult(importedResult);
            setProcessNumber(data.numeroProcesso);
            setPjeStatus({
                connected: true,
                system: 'EXTENSION_IMPORT',
                tribunal: 'Detectado via Browser',
                lastSync: new Date().toLocaleTimeString()
            });
            ProcessRepository.save(importedResult, 'STANDARD');
            navigate(location.pathname, { replace: true });
        }
      } catch (e) {
        console.error("Falha ao importar dados da extensão:", e);
        alert("Erro ao ler dados da extensão.");
      } finally {
        setLoading(false);
      }
    }
  }, [location, navigate]);

  // --- HISTORY LOGIC ---

  const refreshHistory = () => {
    const recent = ProcessRepository.listHistory(60, false);
    setHistoryRecent(recent);
  };

  const getCategoryFromLog = (log: ProcessLogMeta): string => {
    const text = (log.preview || '').toLowerCase();
    const mode = (log.mode || '').toUpperCase();
    
    if (text.includes('sentença') || text.includes('julgo') || text.includes('procedente') || mode.includes('SENTENCA')) return 'SENTENCA';
    if (text.includes('decisão') || text.includes('tutela') || text.includes('liminar') || mode.includes('DECISAO')) return 'DECISAO';
    if (text.includes('despacho') || text.includes('intime-se') || text.includes('vista') || mode.includes('DESPACHO')) return 'DESPACHO';
    return 'OUTROS';
  };

  const filteredHistory = historyRecent.filter(log => {
    const matchesSearch = log.numeroProcesso.includes(historySearch) || 
                          (log.preview && log.preview.toLowerCase().includes(historySearch.toLowerCase()));
    
    if (historyCategory === 'TODOS') return matchesSearch;
    const cat = getCategoryFromLog(log);
    return matchesSearch && (historyCategory === 'SENTENCA' ? cat === 'SENTENCA' : historyCategory === 'DECISAO' ? cat === 'DECISAO' : cat === 'DESPACHO');
  });

  const loadHistoryItem = async (procNum: string) => {
    setLoading(true);
    setLoadingMsg("Restaurando análise...");
    setProcessNumber(procNum);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
       const cached = await ProcessRepository.get(procNum);
       if (cached) {
          setResult(cached);
          if (cached.sugestaoMinuta) {
             setActiveTab('LABORATORIO');
             setGeneratedMinuta(cached.sugestaoMinuta);
          } else {
             setActiveTab('PANORAMA');
          }
       } else {
         alert("Este item expirou ou foi removido do cache local.");
         refreshHistory();
       }
    } catch (e) {
       console.error(e);
    } finally {
       setLoading(false);
    }
  };

  // --- UPLOAD LOGIC ---

  const processFiles = async (newFiles: File[]) => {
    setFileError(null);
    if (newFiles.length === 0) return;

    // Filtra Arquivos Suportados
    const validFiles = newFiles.filter(f => 
      f.type === 'application/pdf' || 
      f.name.toLowerCase().endsWith('.pdf') ||
      f.name.toLowerCase().endsWith('.txt') ||
      f.name.toLowerCase().endsWith('.json')
    );
    
    if (validFiles.length === 0) {
       setFileError("Nenhum arquivo válido encontrado (PDF, TXT, JSON).");
       return;
    }
    if (validFiles.length !== newFiles.length) {
       console.warn("Alguns arquivos não suportados foram ignorados.");
    }

    // Validação de Tamanho
    const currentTotalSize = uploadedFiles.reduce((acc, f) => acc + f.size, 0);
    const newTotalSize = validFiles.reduce((acc, f) => acc + f.size, 0);
    
    if (currentTotalSize + newTotalSize > MAX_TOTAL_SIZE_BYTES) {
      setFileError(`Excesso de Tamanho: O total excede ${MAX_TOTAL_SIZE_MB}MB. Tente menos arquivos.`);
      return;
    }

    // Tenta extrair CNJ do nome do primeiro arquivo
    if (!processNumber) {
       const match = validFiles[0].name.match(/\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/);
       if (match) setProcessNumber(match[0]);
    }

    // Leitura em Fila (Sequential Queue) para não travar a UI
    setReadingFilesProgress({ current: 0, total: validFiles.length });
    const newPayloads: FilePayload[] = [];
    
    for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        try {
            // Pequeno delay para permitir que o React renderize a barra de progresso
            await new Promise(resolve => setTimeout(resolve, 10));
            const payload = await readFileForPayload(file);
            newPayloads.push(payload);
            setReadingFilesProgress({ current: i + 1, total: validFiles.length });
        } catch (err) {
            console.error(`Erro ao ler arquivo ${file.name}`, err);
        }
    }

    setUploadedFiles(prev => [...prev, ...validFiles]);
    setFilePayloads(prev => [...prev, ...newPayloads]);
    setReadingFilesProgress(null);
  };

  const readFileForPayload = (file: File): Promise<FilePayload> => {
      return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
             const res = reader.result as string;
             // Remove o prefixo data:mime;base64,
             const base64 = res.split(',')[1];
             
             // Determina MimeType
             let mime = file.type;
             if (!mime) {
               if (file.name.toLowerCase().endsWith('.pdf')) mime = 'application/pdf';
               else if (file.name.toLowerCase().endsWith('.txt')) mime = 'text/plain';
               else if (file.name.toLowerCase().endsWith('.json')) mime = 'application/json';
               else mime = 'application/octet-stream';
             }

             resolve({ mimeType: mime, data: base64 });
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
      });
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files ? Array.from(event.target.files) : [];
    processFiles(files);
  };

  const handleFolderChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files ? Array.from(event.target.files) : [];
    processFiles(files);
  }

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const files: File[] = [];
    
    if (event.dataTransfer.items) {
      for (let i = 0; i < event.dataTransfer.items.length; i++) {
        if (event.dataTransfer.items[i].kind === 'file') {
          const file = event.dataTransfer.items[i].getAsFile();
          if (file) files.push(file);
        }
      }
    } else {
       for (let i = 0; i < event.dataTransfer.files.length; i++) {
         const f = event.dataTransfer.files.item(i);
         if (f) files.push(f);
       }
    }
    processFiles(files);
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    setFilePayloads(prev => prev.filter((_, i) => i !== index));
    // Reset inputs
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (folderInputRef.current) folderInputRef.current.value = '';
  };

  const clearAllFiles = () => {
    setUploadedFiles([]);
    setFilePayloads([]);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (folderInputRef.current) folderInputRef.current.value = '';
  };

  // --- ANALYSIS LOGIC ---

  const handleAnalyze = async () => {
    if (!processNumber && uploadedFiles.length === 0) return;

    setLoading(true);
    setSecurityAlert(null);
    setResult(null);
    setProgress(5);
    setActiveTab('PANORAMA');
    setWizardQuestions([]);
    setGeneratedMinuta(null);

    // Mock progress interval
    const interval = setInterval(() => {
      setProgress(prev => (prev < 90 ? prev + Math.random() * 10 : prev));
    }, 800);
    
    try {
      if (analysisMode === 'DEEP') {
         setLoadingMsg("Raciocínio Profundo em andamento (Gemini 3.0 Thinking)...");
      } else {
         setLoadingMsg(`Processando ${uploadedFiles.length > 0 ? uploadedFiles.length + ' arquivos' : 'autos digitais'}...`);
      }

      const data = await analyzeProcess(processNumber || "Sem Número", analysisMode, filePayloads);
      await ProcessRepository.save(data, analysisMode);
      refreshHistory();
      
      setProgress(100);
      setTimeout(() => {
        clearInterval(interval);
        setLoading(false);
        setResult(data);
      }, 500);

    } catch (error: any) {
      console.error(error);
      clearInterval(interval);
      setLoading(false);
      
      if (error.message.includes('SECURITY')) {
        setSecurityAlert(error.message);
      } else {
        alert("Erro na análise: " + error.message);
      }
    }
  };

  // --- WIZARD LOGIC ---

  const startWizard = async () => {
     if (!result) return;
     setWizardLoading(true);
     try {
       const analiseStr = JSON.stringify(result);
       const questions = await generateWizardQuestions(analiseStr, selectedDraftType);
       setWizardQuestions(questions);
       setCurrentQuestionIndex(0);
       setActiveTab('LABORATORIO');
     } catch (e) {
       console.error(e);
       alert("Erro ao iniciar a enquete decisória.");
     } finally {
       setWizardLoading(false);
     }
  };

  const handleWizardAnswer = (answer: string, extraText?: string) => {
    setWizardQuestions(prev => prev.map((q, idx) => 
       idx === currentQuestionIndex ? { ...q, respostaSelecionada: answer, textoDivergente: extraText } : q
    ));
  };

  const finishWizard = async () => {
    if (!result) return;
    setWizardLoading(true);
    setGeneratedMinuta(null);
    
    try {
      const analiseStr = JSON.stringify(result);
      const draftResult = await generateDraftFromWizard(
         result.numeroProcesso, 
         analiseStr, 
         selectedDraftType,
         wizardQuestions
      );
      setGeneratedMinuta(draftResult.texto);
      
      const updatedResult = { ...result, sugestaoMinuta: draftResult.texto };
      setResult(updatedResult);
      ProcessRepository.save(updatedResult, 'DRAFT_GENERATED');
      refreshHistory();

    } catch (e) {
      console.error(e);
      alert("Erro ao gerar minuta final.");
    } finally {
      setWizardLoading(false);
    }
  };

  // --- RENDER ---

  const getFileIcon = (fileName: string) => {
    if (fileName.endsWith('.json')) return <FileJson size={14} className="text-amber-400"/>;
    if (fileName.endsWith('.txt')) return <FileType size={14} className="text-slate-400"/>;
    return <FileText size={14} className="text-indigo-400"/>;
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fadeIn pb-24">
      {/* 1. HEADER & INPUT SECTION */}
      <section className="space-y-6">
        <div className="flex justify-between items-start">
           <div>
              <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-3">
                <Scale className="text-indigo-600 dark:text-indigo-500" size={32} />
                Análise Processual
              </h2>
              <div className="flex items-center gap-2 mt-2">
                 <span className="text-xs font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/30">
                   Assistida por IA
                 </span>
                 {pjeStatus.connected && (
                   <span className="text-xs font-bold bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-500/30 flex items-center gap-1">
                     <Database size={10} /> Integrado ao PJe
                   </span>
                 )}
              </div>
           </div>
           
           <button 
             onClick={() => document.getElementById('history-section')?.scrollIntoView({ behavior: 'smooth' })}
             className="flex flex-col items-center gap-1 group"
           >
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center border border-slate-200 dark:border-slate-700 group-hover:border-indigo-500 transition-colors">
                 <History size={18} className="text-slate-500 dark:text-slate-400 group-hover:text-indigo-500"/>
              </div>
              <span className="text-[10px] text-slate-500 font-bold group-hover:text-indigo-500">Histórico</span>
           </button>
        </div>

        {securityAlert && (
          <div className="bg-rose-50 dark:bg-rose-900/20 border-l-4 border-rose-500 p-4 rounded-r shadow-sm animate-pulse">
            <div className="flex items-start gap-3">
              <ShieldAlert className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                 <h3 className="text-rose-700 dark:text-rose-300 font-bold text-sm uppercase">Alerta de Integridade Processual</h3>
                 <p className="text-rose-600 dark:text-rose-400 text-sm mt-1">{securityAlert}</p>
              </div>
            </div>
          </div>
        )}

        {/* Upload Area */}
        <div className="bg-slate-900 rounded-xl p-8 shadow-2xl border border-slate-800 relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
             <Gavel size={200} className="text-white" />
           </div>

           <div className="relative z-10 max-w-3xl mx-auto space-y-6">
              
              <div 
                className={`bg-slate-950/50 border-2 border-dashed ${fileError ? 'border-rose-500' : 'border-slate-700 hover:border-indigo-500'} rounded-xl p-8 transition-all text-center relative`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
              >
                 {loading ? (
                   <div className="py-8 space-y-4">
                     <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                     <p className="text-slate-300 font-medium animate-pulse">{loadingMsg}</p>
                     <div className="w-64 h-1.5 bg-slate-800 rounded-full mx-auto overflow-hidden">
                       <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${progress}%` }}></div>
                     </div>
                   </div>
                 ) : (
                   <>
                     <input 
                       type="text" 
                       value={processNumber}
                       onChange={(e) => setProcessNumber(e.target.value)}
                       placeholder="Cole o CNJ (ex: 5001234...) ou arraste múltiplos arquivos..."
                       className="w-full bg-transparent text-center text-xl font-mono text-white placeholder:text-slate-600 focus:outline-none mb-4"
                     />
                     
                     {uploadedFiles.length > 0 ? (
                        <div className="space-y-2">
                           <div className="flex flex-wrap gap-2 justify-center max-h-32 overflow-y-auto p-2">
                              {uploadedFiles.map((f, i) => (
                                <div key={i} className="bg-slate-800 px-3 py-1.5 rounded-lg flex items-center gap-2 text-sm text-slate-300 border border-slate-700">
                                   {getFileIcon(f.name)}
                                   <span className="truncate max-w-[150px]">{f.name}</span>
                                   <button onClick={() => removeFile(i)} className="hover:text-rose-400"><X size={14}/></button>
                                </div>
                              ))}
                           </div>
                           
                           {readingFilesProgress ? (
                             <p className="text-xs text-indigo-400 font-bold animate-pulse">
                               Processando fila: {readingFilesProgress.current} de {readingFilesProgress.total} arquivos...
                             </p>
                           ) : (
                             <div className="flex justify-center gap-2 mt-2">
                               <p className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                                  <CheckCircle size={12}/> {uploadedFiles.length} arquivos prontos ({(uploadedFiles.reduce((acc, f)=>acc+f.size,0)/1024/1024).toFixed(1)} MB)
                               </p>
                               <button onClick={clearAllFiles} className="text-xs text-slate-500 hover:text-rose-400 underline">Limpar</button>
                             </div>
                           )}
                        </div>
                     ) : (
                        <div className="space-y-4">
                           <div className="flex justify-center gap-4">
                              <button 
                                onClick={() => fileInputRef.current?.click()}
                                className="group/btn flex items-center gap-3 px-6 py-3 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 hover:border-slate-600 transition-all"
                              >
                                 <div className="p-2 bg-slate-700 group-hover/btn:bg-slate-600 rounded-md text-slate-300">
                                    <UploadCloud size={20}/>
                                 </div>
                                 <div className="text-left">
                                    <span className="block text-sm font-bold text-slate-200">Arquivos Soltos</span>
                                    <span className="block text-[10px] text-slate-500">PDF, TXT ou JSON</span>
                                 </div>
                              </button>

                              <button 
                                onClick={() => folderInputRef.current?.click()}
                                className="group/btn flex items-center gap-3 px-6 py-3 bg-indigo-900/30 hover:bg-indigo-900/50 rounded-lg border border-indigo-500/30 hover:border-indigo-500/50 transition-all"
                              >
                                 <div className="p-2 bg-indigo-500/20 group-hover/btn:bg-indigo-500/30 rounded-md text-indigo-400">
                                    <FolderPlus size={20}/>
                                 </div>
                                 <div className="text-left">
                                    <span className="block text-sm font-bold text-indigo-100">Pasta Completa</span>
                                    <span className="block text-[10px] text-indigo-300/70">Upload em lote</span>
                                 </div>
                              </button>
                           </div>
                           <p className="text-xs text-slate-500">
                             Limite: {MAX_TOTAL_SIZE_MB}MB. Suporta PDFs, Textos e JSON.
                           </p>
                        </div>
                     )}

                     {fileError && <p className="text-rose-500 text-sm mt-2 font-bold bg-rose-500/10 py-1 rounded">{fileError}</p>}
                     
                     <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" multiple accept="application/pdf, text/plain, application/json" />
                     {/* @ts-ignore */}
                     <input type="file" ref={folderInputRef} onChange={handleFolderChange} className="hidden" webkitdirectory="" directory="" multiple />
                   </>
                 )}
              </div>

              {/* Botões de Ação */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                 {[
                    { id: 'FAST', label: 'Flash (Triagem)', sub: 'Velocidade Máxima', icon: Zap, color: 'text-amber-400' },
                    { id: 'STANDARD', label: 'Standard (Análise)', sub: 'Otimizado', icon: Scan, color: 'text-indigo-400' },
                    { id: 'DEEP', label: 'Deep (Reasoning)', sub: 'Thinking 2.0', icon: BrainCircuit, color: 'text-emerald-400' },
                 ].map(mode => (
                    <button 
                      key={mode.id}
                      onClick={() => setAnalysisMode(mode.id as AnalysisMode)}
                      className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all ${analysisMode === mode.id ? 'bg-slate-800 border-indigo-500 shadow-lg shadow-indigo-900/20' : 'bg-slate-900/50 border-slate-800 hover:bg-slate-800 text-slate-500'}`}
                    >
                       <mode.icon size={24} className={analysisMode === mode.id ? mode.color : ''} />
                       <div className="text-center">
                          <span className={`block font-bold ${analysisMode === mode.id ? 'text-white' : 'text-slate-400'}`}>{mode.label}</span>
                          <span className="text-[10px] opacity-70">{mode.sub}</span>
                       </div>
                    </button>
                 ))}

                 <button 
                   onClick={handleAnalyze}
                   disabled={loading || (!processNumber && uploadedFiles.length === 0)}
                   className="md:col-span-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-3 transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                 >
                    {loading ? <Loader2 className="animate-spin" /> : <Sparkles className="fill-white" />}
                    ANALISAR COM UAIJUS
                 </button>
              </div>
           </div>
        </div>
      </section>

      {/* 2. RESULTS AREA (TABS) */}
      {result && (
        <section className="animate-fadeIn space-y-6">
           <div className="flex border-b border-slate-200 dark:border-slate-700">
              <button onClick={() => setActiveTab('PANORAMA')} className={`px-6 py-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'PANORAMA' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>
                 <Layout size={18}/> Panorama Geral
              </button>
              <button onClick={() => setActiveTab('CONTROVERSIA')} className={`px-6 py-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'CONTROVERSIA' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>
                 <Scale size={18}/> Confronto & Controvérsia
              </button>
              <button onClick={() => setActiveTab('LABORATORIO')} className={`px-6 py-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'LABORATORIO' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>
                 <FlaskConical size={18}/> Laboratório de Sentença
              </button>
           </div>

           <div className="bg-white dark:bg-slate-800 rounded-b-xl border border-t-0 border-slate-200 dark:border-slate-700 p-6 min-h-[500px]">
              
              {/* TAB 1: PANORAMA */}
              {activeTab === 'PANORAMA' && (
                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="space-y-6">
                       <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                          <h3 className="font-bold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2 text-sm uppercase"><Info size={16}/> Dados Básicos</h3>
                          <ul className="space-y-3 text-sm">
                             <li className="flex justify-between"><span className="text-slate-500">Classe</span> <span className="font-medium text-slate-800 dark:text-slate-200 text-right">{result.classe}</span></li>
                             <li className="flex justify-between"><span className="text-slate-500">Assunto</span> <span className="font-medium text-slate-800 dark:text-slate-200 text-right">{result.assunto}</span></li>
                             <li className="flex justify-between"><span className="text-slate-500">Valor</span> <span className="font-bold text-emerald-600 dark:text-emerald-400">{result.valorCausa}</span></li>
                             <li className="flex justify-between"><span className="text-slate-500">Fase</span> <span className="font-medium text-indigo-600 dark:text-indigo-400">{result.faseProcessual}</span></li>
                          </ul>
                       </div>
                       <div className="bg-indigo-50 dark:bg-slate-900/50 p-4 rounded-lg border border-indigo-100 dark:border-slate-700">
                          <h3 className="font-bold text-indigo-800 dark:text-indigo-300 mb-2 text-sm uppercase">Probabilidade</h3>
                          <div className="flex items-center gap-4">
                             <div className="text-4xl font-bold text-indigo-600 dark:text-indigo-400">{result.probabilidade}%</div>
                             <p className="text-xs text-indigo-700 dark:text-indigo-300/70 leading-tight">Estimativa baseada em jurisprudência do TJMG.</p>
                          </div>
                       </div>
                    </div>

                    <div className="lg:col-span-2 space-y-6">
                       <div>
                          <h3 className="font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-2"><FileSearch size={20} className="text-indigo-500"/> Resumo Executivo</h3>
                          <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-justify bg-slate-50 dark:bg-slate-900/50 p-6 rounded-xl border border-slate-200 dark:border-slate-700">{result.resumo}</p>
                       </div>
                       <div>
                          <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2"><Calendar size={20} className="text-slate-500"/> Linha do Tempo</h3>
                          <div className="relative border-l-2 border-slate-200 dark:border-slate-700 ml-3 space-y-6 pl-6 py-2">
                             {result.timeline.map((evt, idx) => (
                                <div key={idx} className="relative">
                                   <div className={`absolute -left-[31px] w-4 h-4 rounded-full border-2 border-white dark:border-slate-800 ${evt.tipo === 'AUTOR' ? 'bg-indigo-500' : evt.tipo === 'REU' ? 'bg-rose-500' : 'bg-emerald-500'}`}></div>
                                   <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 px-2 rounded">{evt.data}</span>
                                   <p className="font-bold text-sm text-slate-800 dark:text-slate-200 mt-1">{evt.evento}</p>
                                   <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{evt.descricao}</p>
                                </div>
                             ))}
                          </div>
                       </div>
                    </div>
                 </div>
              )}

              {/* TAB 2: CONTROVERSIA */}
              {activeTab === 'CONTROVERSIA' && (
                 <div className="space-y-8">
                    {result.pontosControvertidos.map((ponto, idx) => (
                       <div key={idx} className="bg-slate-50 dark:bg-slate-900/30 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                          <div className="bg-white dark:bg-slate-800 p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                             <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2">
                                <span className="bg-indigo-100 text-indigo-700 text-xs px-2 py-1 rounded">Ponto {idx + 1}</span>
                                {ponto.tema}
                             </h3>
                             <span className="text-xs text-slate-500 dark:text-slate-400 max-w-md text-right truncate">{ponto.contexto}</span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-700">
                             <div className="p-6 space-y-4">
                                <h4 className="font-bold text-indigo-700 dark:text-indigo-400 text-sm uppercase flex items-center gap-2"><User size={16}/> Tese do Autor</h4>
                                <ul className="space-y-4">
                                   {ponto.argumentosAutor.map((arg, i) => (
                                      <li key={i} className="bg-white dark:bg-slate-800 p-3 rounded border border-slate-200 dark:border-slate-700 shadow-sm">
                                         <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">"{arg.argumento}"</p>
                                      </li>
                                   ))}
                                </ul>
                             </div>
                             <div className="p-6 space-y-4 bg-slate-50/50 dark:bg-slate-900/20">
                                <h4 className="font-bold text-rose-700 dark:text-rose-400 text-sm uppercase flex items-center gap-2"><User size={16}/> Tese do Réu</h4>
                                <ul className="space-y-4">
                                   {ponto.argumentosReu.map((arg, i) => (
                                      <li key={i} className="bg-white dark:bg-slate-800 p-3 rounded border border-slate-200 dark:border-slate-700 shadow-sm">
                                         <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">"{arg.argumento}"</p>
                                      </li>
                                   ))}
                                </ul>
                             </div>
                          </div>
                       </div>
                    ))}
                 </div>
              )}

              {/* TAB 3: LABORATORIO (WIZARD) */}
              {activeTab === 'LABORATORIO' && (
                 <div className="max-w-4xl mx-auto">
                    {!generatedMinuta ? (
                       <div className="space-y-8 animate-fadeIn">
                          {wizardQuestions.length === 0 ? (
                             <div className="text-center py-12 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                                <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mx-auto mb-4 text-indigo-600 dark:text-indigo-400">
                                   <PenTool size={32}/>
                                </div>
                                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Iniciar Minuta Guiada</h3>
                                <p className="text-slate-500 dark:text-slate-400 mb-6 max-w-md mx-auto">
                                   A IA irá gerar uma enquete baseada nas controvérsias. Você decide, o UaiJus escreve.
                                </p>
                                <div className="flex justify-center gap-4 items-center">
                                   <select 
                                     value={selectedDraftType}
                                     onChange={(e) => setSelectedDraftType(e.target.value as any)}
                                     className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-4 py-2 text-sm"
                                   >
                                      <option value="SENTENCA_PROCEDENTE">Sentença Procedente</option>
                                      <option value="SENTENCA_IMPROCEDENTE">Sentença Improcedente</option>
                                      <option value="SENTENCA_PARCIAL">Sentença Parcial</option>
                                      <option value="DECISAO_SANEADORA_357">Saneador (Art. 357)</option>
                                   </select>
                                   <button 
                                     onClick={startWizard}
                                     disabled={wizardLoading}
                                     className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-indigo-500/20 flex items-center gap-2"
                                   >
                                      {wizardLoading ? <Loader2 className="animate-spin"/> : <Zap size={18}/>}
                                      Gerar Enquete
                                   </button>
                                </div>
                             </div>
                          ) : (
                             // WIZARD UI
                             <div className="space-y-6">
                                <div className="flex justify-between items-center mb-4">
                                   <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                                     <MessageSquare size={20} className="text-indigo-500"/>
                                     Enquete Decisória ({currentQuestionIndex + 1}/{wizardQuestions.length})
                                   </h3>
                                   <div className="flex gap-2">
                                      <button onClick={() => setCurrentQuestionIndex(c => Math.max(0, c - 1))} disabled={currentQuestionIndex === 0} className="p-2 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">Anterior</button>
                                      {currentQuestionIndex < wizardQuestions.length - 1 ? (
                                        <button onClick={() => setCurrentQuestionIndex(c => c + 1)} className="bg-indigo-600 text-white px-4 py-2 rounded text-sm font-bold">Próxima</button>
                                      ) : (
                                        <button onClick={finishWizard} disabled={wizardLoading} className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded text-sm font-bold flex items-center gap-2">
                                          {wizardLoading ? <Loader2 className="animate-spin" size={16}/> : <CheckCircle size={16}/>} Gerar Texto
                                        </button>
                                      )}
                                   </div>
                                </div>
                                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-8 shadow-sm">
                                   <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-4">{wizardQuestions[currentQuestionIndex].texto}</h4>
                                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                                      <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded text-sm border border-slate-200 dark:border-slate-700">
                                         <span className="text-indigo-600 font-bold block mb-1">Autor:</span> {wizardQuestions[currentQuestionIndex].resumoAutor}
                                      </div>
                                      <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded text-sm border border-slate-200 dark:border-slate-700">
                                         <span className="text-rose-600 font-bold block mb-1">Réu:</span> {wizardQuestions[currentQuestionIndex].resumoReu}
                                      </div>
                                   </div>
                                   <div className="space-y-3">
                                      {wizardQuestions[currentQuestionIndex].opcoes?.map((opt) => (
                                         <label key={opt} className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-all ${wizardQuestions[currentQuestionIndex].respostaSelecionada === opt ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-500 ring-1 ring-indigo-500' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
                                            <input type="radio" name={`q-${currentQuestionIndex}`} checked={wizardQuestions[currentQuestionIndex].respostaSelecionada === opt} onChange={() => handleWizardAnswer(opt)} className="w-4 h-4 text-indigo-600"/>
                                            <span className="font-medium text-slate-800 dark:text-slate-200">{opt}</span>
                                         </label>
                                      ))}
                                   </div>
                                   {wizardQuestions[currentQuestionIndex].respostaSelecionada === 'Entendimento Diverso' && (
                                      <textarea className="w-full mt-4 p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-900 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Descreva seu entendimento..." value={wizardQuestions[currentQuestionIndex].textoDivergente || ''} onChange={(e) => handleWizardAnswer('Entendimento Diverso', e.target.value)} rows={3}/>
                                   )}
                                </div>
                             </div>
                          )}
                       </div>
                    ) : (
                       // MINUTA FINAL
                       <div className="animate-fadeIn">
                          <div className="flex justify-between items-center mb-6 bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-lg border border-emerald-100 dark:border-emerald-800">
                             <div className="flex items-center gap-3">
                                <div className="bg-emerald-500 text-white p-2 rounded-full"><CheckCircle size={24}/></div>
                                <div><h3 className="font-bold text-emerald-800 dark:text-emerald-200">Minuta Pronta</h3></div>
                             </div>
                             <div className="flex gap-2">
                                <button onClick={() => exportToWord(generatedMinuta, processNumber, selectedDraftType)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs flex items-center gap-2 shadow">
                                   <FileText size={14}/> Exportar Word (.doc)
                                </button>
                             </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm font-serif leading-loose text-justify text-slate-800 dark:text-slate-300 whitespace-pre-wrap min-h-[500px]">
                             {generatedMinuta}
                          </div>
                       </div>
                    )}
                 </div>
              )}
           </div>
        </section>
      )}
      
      {/* 3. HISTORY SECTION (BOTTOM) */}
      <section id="history-section" className="mt-12 pt-12 border-t border-slate-200 dark:border-slate-800">
         <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
            <div>
               <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <History className="text-indigo-600 dark:text-indigo-500" />
                  Histórico de Minutas
               </h2>
               <p className="text-slate-500 dark:text-slate-400 mt-1">Acesse seus últimos trabalhos salvos.</p>
            </div>
            
            <div className="relative w-full md:w-auto">
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
               <input 
                 type="text" 
                 placeholder="Buscar processo..." 
                 value={historySearch}
                 onChange={(e) => setHistorySearch(e.target.value)}
                 className="w-full md:w-80 pl-9 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:border-indigo-500 shadow-sm"
               />
            </div>
         </div>

         <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
            {[
              { id: 'TODOS', label: 'Todos' },
              { id: 'SENTENCA', label: 'Sentenças' },
              { id: 'DECISAO', label: 'Decisões' },
              { id: 'DESPACHO', label: 'Despachos' }
            ].map(cat => (
               <button
                  key={cat.id}
                  onClick={() => setHistoryCategory(cat.id as any)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap border ${historyCategory === cat.id ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'}`}
               >
                  {cat.label}
               </button>
            ))}
         </div>

         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredHistory.map(log => (
               <div key={log.numeroProcesso} onClick={() => loadHistoryItem(log.numeroProcesso)} className="cursor-pointer group bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-500 transition-all shadow-sm hover:shadow-lg hover:-translate-y-1 relative overflow-hidden h-full flex flex-col">
                  <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-10 transition-opacity"><FileText size={60} /></div>
                  <div className="flex justify-between items-start mb-3">
                     <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-xs bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded border border-slate-200 dark:border-slate-600">{log.numeroProcesso}</span>
                     <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${getCategoryFromLog(log) === 'SENTENCA' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{getCategoryFromLog(log)}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 mb-4 flex-1">{log.preview}</p>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-700 text-[10px] text-slate-400">
                     <span className="flex items-center gap-1 font-medium"><Clock size={12}/> {new Date(log.updatedAt).toLocaleDateString()}</span>
                     <span className="group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors flex items-center gap-1 font-bold">Abrir <ChevronRight size={12}/></span>
                  </div>
               </div>
            ))}
            {filteredHistory.length === 0 && (
               <div className="col-span-full py-16 text-center rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
                  <p className="text-slate-500 dark:text-slate-400 font-medium">Nenhum processo encontrado neste filtro.</p>
               </div>
            )}
         </div>
      </section>
    </div>
  );
};