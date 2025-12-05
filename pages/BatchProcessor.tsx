
import React, { useState, useMemo, useRef } from 'react';
import { Upload, List, AlertCircle, ChevronLeft, ChevronRight, ArrowUpDown, ChevronUp, ChevronDown, Loader2, CheckCircle2, Clock, Play, FolderInput, FileText, Settings, BarChart3, AlertTriangle, FolderPlus, Layers, Info } from 'lucide-react';
import { QueueItem } from '../types';
import { processQueueItem } from '../services/workflowService';
import { getSystemConfig } from '../services/configService';

export const BatchProcessor: React.FC = () => {
  // Dados iniciais
  const [queue, setQueue] = useState<QueueItem[]>([
    { id: '1', numeroProcesso: '5001234-56.2025.8.13.0701', status: 'AGUARDANDO', prioridade: 'ALTA', dataEntrada: '10:30', tipoMinuta: 'DECISAO_SANEADORA' },
    { id: '2', numeroProcesso: '6005555-12.2024.8.13.0024', status: 'AGUARDANDO', prioridade: 'NORMAL', dataEntrada: '10:32', tipoMinuta: 'SENTENCA' },
    { id: '3', numeroProcesso: '7008888-99.2025.8.13.0079', status: 'AGUARDANDO', prioridade: 'URGENTE', dataEntrada: '10:35', tipoMinuta: 'DESPACHO' },
  ]);

  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Refs para inputs de arquivo
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  
  // Opções de Processamento
  const [options, setOptions] = useState({
    analiseCompleta: true,
    gerarForms: true,
    gerarEnquete: false,
    prioridadeDefault: 'NORMAL' as 'NORMAL' | 'ALTA' | 'URGENTE'
  });

  // Estados de Paginação e Ordenação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);
  const [sortConfig, setSortConfig] = useState<{ key: keyof QueueItem | null; direction: 'asc' | 'desc' }>({
    key: 'dataEntrada',
    direction: 'desc'
  });

  // Cálculo de Stats
  const stats = useMemo(() => {
    return {
      total: queue.length,
      processing: queue.filter(i => i.status === 'PROCESSANDO').length,
      completed: queue.filter(i => i.status === 'MINUTA_GERADA' || i.status === 'CONCLUIDO').length,
      failed: queue.filter(i => i.status === 'ERRO').length
    };
  }, [queue]);

  const runBatchProcessing = async () => {
    // 1. Verificação de Ambiente (Environment Managed)
    // O service getAIClient lançará erro se a chave não existir no ambiente.
    
    const itemsToProcess = queue.filter(i => i.status === 'AGUARDANDO');
    if (itemsToProcess.length === 0) {
      alert("Não há itens 'AGUARDANDO' na fila.");
      return;
    }

    setIsProcessing(true);
    
    // 2. Loop de Processamento Serial
    for (const item of itemsToProcess) {
      // Atualiza status para PROCESSANDO
      setQueue(prevQueue => prevQueue.map(p => 
        p.id === item.id ? { ...p, status: 'PROCESSANDO' } : p
      ));

      try {
        const result = await processQueueItem(item); 

        // Atualiza status para CONCLUÍDO/ERRO
        setQueue(prevQueue => prevQueue.map(p => 
          p.id === item.id ? { 
            ...p, 
            status: result.success ? 'MINUTA_GERADA' : 'ERRO',
            linkForm: result.linkForm,
            linkMinuta: result.linkMinuta,
            linkEnquete: result.linkEnquete,
            obs: result.success ? result.obs : result.error
          } : p
        ));
      } catch (error: any) {
        console.error("Erro no item", item.id, error);
        setQueue(prevQueue => prevQueue.map(p => 
          p.id === item.id ? { ...p, status: 'ERRO', obs: error.message || "Falha interna" } : p
        ));
      }
    }
    
    setIsProcessing(false);
    alert("Processamento em lote concluído! Os itens foram salvos no seu histórico.");
  };

  const handleAddBatch = () => {
    if (!inputText.trim()) return;
    const lines = inputText.split('\n').filter(l => l.trim());
    const newItems: QueueItem[] = lines.map((line, idx) => ({
      id: Date.now().toString() + idx,
      numeroProcesso: line.trim(),
      status: 'AGUARDANDO',
      prioridade: options.prioridadeDefault,
      dataEntrada: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
      tipoMinuta: 'DESPACHO'
    }));
    setQueue([...queue, ...newItems]);
    setInputText('');
  };

  const isSupportedFile = (file: File) => {
      const name = file.name.toLowerCase();
      return name.endsWith('.pdf') || name.endsWith('.txt') || name.endsWith('.json');
  }

  // Upload Simples (Arquivos Soltos) - Tenta agrupar por regex
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const newItems: QueueItem[] = [];
    const fileArray = Array.from(files) as File[];
    
    // Tenta encontrar número do processo no nome do arquivo (ex: 5001234-55.2024.pdf)
    const groupedFiles: Record<string, File[]> = {};
    const individualFiles: File[] = [];
    
    const cnjRegex = /\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/;

    fileArray.forEach(file => {
       if (!isSupportedFile(file)) return;

       const match = file.name.match(cnjRegex);
       if (match) {
         const procNum = match[0];
         if (!groupedFiles[procNum]) groupedFiles[procNum] = [];
         groupedFiles[procNum].push(file);
       } else {
         individualFiles.push(file);
       }
    });

    // Cria itens agrupados
    Object.keys(groupedFiles).forEach((procNum, idx) => {
        newItems.push({
          id: `f-${Date.now()}-${idx}`,
          numeroProcesso: procNum,
          status: 'AGUARDANDO',
          prioridade: options.prioridadeDefault,
          dataEntrada: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          tipoMinuta: 'SENTENCA',
          files: groupedFiles[procNum], // Array de arquivos
          obs: `${groupedFiles[procNum].length} volume(s) identificado(s)`
        });
    });

    // Cria itens soltos
    individualFiles.forEach((file, idx) => {
          const procNumber = file.name.replace(/\.(pdf|txt|json)$/i, '').replace(/_/g, ' ').trim();
          newItems.push({
            id: `s-${Date.now()}-${idx}`,
            numeroProcesso: procNumber,
            status: 'AGUARDANDO',
            prioridade: options.prioridadeDefault,
            dataEntrada: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            tipoMinuta: 'SENTENCA',
            files: [file],
            obs: `Arquivo avulso (${file.name.split('.').pop()})`
          });
    });

    if (newItems.length > 0) {
      setQueue([...queue, ...newItems]);
    } else {
      alert("Nenhum arquivo válido encontrado (PDF, TXT, JSON).");
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Upload de Pastas (Agrupamento por Diretório)
  const handleFolderUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files) as File[];
    const groups: Record<string, File[]> = {};

    // Agrupa arquivos baseado no nome da pasta pai (webkitRelativePath)
    // Ex: "Processo_5001234/peticao.pdf" -> Key: "Processo_5001234"
    fileArray.forEach(file => {
      if (!isSupportedFile(file)) return;

      const path = file.webkitRelativePath;
      if (path) {
        // Pega o nome da pasta raiz
        const rootFolder = path.split('/')[0]; 
        // Tenta limpar o nome para ficar parecido com um processo ou usa o nome da pasta
        const cleanName = rootFolder; 
        
        if (!groups[cleanName]) groups[cleanName] = [];
        groups[cleanName].push(file);
      }
    });

    const newItems: QueueItem[] = Object.entries(groups).map(([folderName, groupFiles], idx) => ({
      id: `dir-${Date.now()}-${idx}`,
      numeroProcesso: folderName, // Nome da pasta vira o "Processo"
      status: 'AGUARDANDO',
      prioridade: options.prioridadeDefault,
      dataEntrada: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
      tipoMinuta: 'SENTENCA',
      files: groupFiles,
      obs: `Pasta com ${groupFiles.length} volume(s)`
    }));

    if (newItems.length > 0) {
      setQueue([...queue, ...newItems]);
    } else {
      alert("Nenhum arquivo válido (PDF, TXT, JSON) encontrado nas pastas selecionadas.");
    }

    if (folderInputRef.current) folderInputRef.current.value = '';
  };

  // Ordenação e Paginação
  const sortedQueue = useMemo(() => {
    let sortableItems = [...queue];
    if (sortConfig.key !== null) {
      sortableItems.sort((a, b) => {
        // @ts-ignore
        if (a[sortConfig.key!] < b[sortConfig.key!]) return sortConfig.direction === 'asc' ? -1 : 1;
        // @ts-ignore
        if (a[sortConfig.key!] > b[sortConfig.key!]) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [queue, sortConfig]);

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = sortedQueue.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(queue.length / itemsPerPage);

  const requestSort = (key: keyof QueueItem) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc';
    setSortConfig({ key, direction });
  };

  const getStatusBadge = (status: QueueItem['status']) => {
    switch (status) {
      case 'PROCESSANDO':
        return <span className="badge badge-processing"><Loader2 size={12} className="animate-spin" /> Processando</span>;
      case 'MINUTA_GERADA':
        return <span className="badge badge-success"><CheckCircle2 size={12} /> Concluído</span>;
      case 'ERRO':
        return <span className="badge badge-error"><AlertCircle size={12} /> Erro</span>;
      default:
        return <span className="badge badge-default"><Clock size={12} /> Aguardando</span>;
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn pb-24">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <List className="text-indigo-600 dark:text-indigo-500" /> Processamento em Lote
          </h2>
          <p className="text-slate-500 dark:text-slate-400">Motor de workflow massivo (FIRAC {'>'} Forms {'>'} Minuta)</p>
        </div>
        <button
          onClick={runBatchProcessing}
          disabled={isProcessing || stats.total === 0}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-lg font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-50 transition-all hover:scale-105 active:scale-95"
        >
          {isProcessing ? <Loader2 className="animate-spin" /> : <Play size={20} />}
          {isProcessing ? 'Executando Fila...' : 'Iniciar Processamento'}
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Input & Options */}
        <div className="space-y-6">
          {/* Options Card */}
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
              <Settings size={18} className="text-indigo-500 dark:text-indigo-400" /> Opções de Processamento
            </h3>
            <div className="space-y-3">
              <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={options.analiseCompleta} onChange={e => setOptions({...options, analiseCompleta: e.target.checked})} className="accent-indigo-500 w-4 h-4"/>
                Gerar Análise FIRAC Completa
              </label>
              <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={options.gerarForms} onChange={e => setOptions({...options, gerarForms: e.target.checked})} className="accent-indigo-500 w-4 h-4"/>
                Gerar Google Forms Automático
              </label>
              <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={options.gerarEnquete} onChange={e => setOptions({...options, gerarEnquete: e.target.checked})} className="accent-indigo-500 w-4 h-4"/>
                Gerar Enquete Colaborativa
              </label>
              
              <div className="pt-2">
                <label className="text-xs text-slate-500 dark:text-slate-500 uppercase font-bold block mb-1">Prioridade Padrão</label>
                <select 
                  value={options.prioridadeDefault}
                  onChange={(e) => setOptions({...options, prioridadeDefault: e.target.value as any})}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-2 text-sm text-slate-800 dark:text-slate-200 focus:border-indigo-500 outline-none"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="ALTA">Alta</option>
                  <option value="URGENTE">Urgente</option>
                </select>
              </div>
            </div>
          </div>

          {/* Input Card */}
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
             <div className="flex gap-2 mb-2">
               {/* Botão de Upload de Pasta */}
               <button 
                  onClick={() => folderInputRef.current?.click()}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white py-4 rounded-lg font-medium transition-colors border border-indigo-500/50 flex flex-col items-center justify-center gap-2 group shadow-lg shadow-indigo-500/10"
               >
                  <FolderPlus size={24} className="text-white group-hover:scale-110 transition-transform"/>
                  <span className="text-xs font-bold text-center">Selecionar Pastas<br/>(Organizado)</span>
               </button>

               {/* Botão de Upload de Arquivos Avulsos */}
               <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-white py-4 rounded-lg font-medium transition-colors border border-slate-200 dark:border-slate-600 flex flex-col items-center justify-center gap-2 group"
               >
                  <FolderInput size={24} className="text-slate-400 dark:text-slate-300 group-hover:scale-110 transition-transform"/>
                  <span className="text-xs font-bold text-center">Arquivos Soltos<br/>(PDF, TXT, JSON)</span>
               </button>

               {/* Inputs ocultos */}
               <input 
                  type="file" 
                  multiple 
                  accept="application/pdf, text/plain, application/json" 
                  className="hidden" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                />
               <input 
                  type="file" 
                  // @ts-ignore - webkitdirectory is a valid attribute but not in standard types
                  webkitdirectory=""
                  directory=""
                  multiple
                  className="hidden" 
                  ref={folderInputRef} 
                  onChange={handleFolderUpload} 
                />
             </div>
             
             <p className="text-[10px] text-slate-500 text-center mb-4">
               Dica: Use "Selecionar Pastas" para agrupar volumes automaticamente.
             </p>

             <div className="relative mb-4">
               <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200 dark:border-slate-700"></div></div>
               <div className="relative flex justify-center text-xs uppercase"><span className="bg-white dark:bg-slate-800 px-2 text-slate-400 dark:text-slate-500 font-bold">Entrada Manual de Lista (CNJ)</span></div>
             </div>

             <div className="mb-3 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700/50 text-xs text-slate-500 dark:text-slate-400 flex items-start gap-2">
                <Info size={14} className="text-indigo-500 dark:text-indigo-400 mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold text-slate-700 dark:text-slate-300 mb-1">Processamento via Lista de CNJ</p>
                  <p>Cole uma lista de números de processos (um por linha) para iniciar a triagem. Ideal para simulações ou quando os arquivos serão importados via integração PJe posteriormente.</p>
                </div>
             </div>

             <textarea
               value={inputText}
               onChange={(e) => setInputText(e.target.value)}
               placeholder={`5002345-12.2024.8.13.0024\n5009876-99.2025.8.13.0024\n...`}
               className="w-full h-24 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-3 text-sm text-slate-800 dark:text-slate-300 focus:border-indigo-500 outline-none resize-none font-mono placeholder:text-slate-400"
             />
             <button onClick={handleAddBatch} className="mt-3 w-full bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white py-2 rounded-lg font-bold text-sm border border-slate-300 dark:border-slate-600">
               Adicionar Manualmente
             </button>
          </div>
        </div>

        {/* Right Column: Queue & Stats */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Stats Grid */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase">Total</span>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.total}</div>
            </div>
            <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <span className="text-xs text-indigo-600 dark:text-indigo-400 font-bold uppercase">Processando</span>
              <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">{stats.processing}</div>
            </div>
            <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold uppercase">Concluídos</span>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{stats.completed}</div>
            </div>
            <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <span className="text-xs text-rose-600 dark:text-rose-400 font-bold uppercase">Falhas</span>
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">{stats.failed}</div>
            </div>
          </div>

          {/* Queue Table */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm flex flex-col min-h-[400px]">
            <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
              <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <BarChart3 size={18} className="text-slate-500 dark:text-slate-400" /> Fila de Execução
              </h3>
            </div>
            
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 dark:bg-slate-950/50 text-slate-500 dark:text-slate-400 uppercase text-xs font-bold">
                  <tr>
                    <th className="px-6 py-4 cursor-pointer hover:text-slate-800 dark:hover:text-white" onClick={() => requestSort('numeroProcesso')}>
                       <div className="flex items-center gap-1">Processo {sortConfig.key === 'numeroProcesso' && (sortConfig.direction === 'asc' ? <ChevronUp size={12}/> : <ChevronDown size={12}/>)}</div>
                    </th>
                    <th className="px-6 py-4">Prioridade</th>
                    <th className="px-6 py-4 cursor-pointer hover:text-slate-800 dark:hover:text-white" onClick={() => requestSort('status')}>
                       <div className="flex items-center gap-1">Status {sortConfig.key === 'status' && (sortConfig.direction === 'asc' ? <ChevronUp size={12}/> : <ChevronDown size={12}/>)}</div>
                    </th>
                    <th className="px-6 py-4">Detalhes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {currentItems.length === 0 && (
                    <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-500">A fila está vazia.</td></tr>
                  )}
                  {currentItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {item.files && item.files.length > 0 ? (
                              item.files.length > 1 ? <Layers size={16} className="text-indigo-500 dark:text-indigo-400" /> : <FileText size={16} className="text-emerald-500"/>
                          ) : <List size={16} className="text-slate-400 dark:text-slate-500"/>}
                          
                          <span className="font-mono text-slate-800 dark:text-slate-300 font-medium">{item.numeroProcesso}</span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1 pl-6">{item.tipoMinuta} • {item.dataEntrada}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                          item.prioridade === 'URGENTE' ? 'bg-rose-100 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/20' :
                          item.prioridade === 'ALTA' ? 'bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/20' :
                          'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600'
                        }`}>
                          {item.prioridade}
                        </span>
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(item.status)}</td>
                      <td className="px-6 py-4 text-xs text-slate-500 max-w-[150px] truncate" title={item.obs}>
                         {item.files && item.files.length > 0 && <span className="block mb-1 text-slate-400">[{item.files.length} arquivos]</span>}
                         {item.obs}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">Pág {currentPage} de {totalPages}</span>
                <div className="flex gap-2">
                   <button onClick={() => setCurrentPage(c => Math.max(1, c - 1))} disabled={currentPage === 1} className="pagination-btn"><ChevronLeft size={16} /></button>
                   <button onClick={() => setCurrentPage(c => Math.min(totalPages, c + 1))} disabled={currentPage === totalPages} className="pagination-btn"><ChevronRight size={16} /></button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .badge { @apply inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border; }
        .badge-processing { @apply bg-indigo-100 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/20 shadow-sm; }
        .badge-success { @apply bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20; }
        .badge-error { @apply bg-rose-100 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/20; }
        .badge-default { @apply bg-slate-100 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600/50; }
        .pagination-btn { @apply p-1 rounded bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-30 border border-slate-200 dark:border-slate-700 shadow-sm; }
      `}</style>
    </div>
  );
};
