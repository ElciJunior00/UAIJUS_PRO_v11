
import { ProcessAnalysisResult } from "../types";
import { getSupabase } from "./supabaseClient";

/**
 * REPOSITÓRIO DE PROCESSOS (Log & Cache)
 * Gerencia o ciclo de vida dos dados analisados para evitar releituras desnecessárias.
 * Regra: Logs são mantidos por 120 dias.
 */

const STORAGE_KEY_PREFIX = 'PROCESS_CACHE_';
const INDEX_KEY = 'PROCESS_INDEX';
const CACHE_VALIDITY_DAYS = 120;

export interface ProcessLogMeta {
  numeroProcesso: string;
  updatedAt: string;
  mode: string;
  preview: string;
}

export const ProcessRepository = {
  
  /**
   * Salva uma análise no repositório (Supabase ou Local).
   * Atualiza o timestamp para reiniciar a contagem de 120 dias.
   */
  save: async (result: ProcessAnalysisResult, mode: string): Promise<void> => {
    const supabase = getSupabase();
    const timestamp = new Date().toISOString();

    // 1. Tenta salvar no Supabase (se configurado)
    // Nota: Em um cenário real, teríamos uma tabela 'process_logs'.
    // Aqui simularemos a persistência local se o Supabase for Mock.
    
    // 2. Persistência Local (Fallback / Mock Mode)
    const cacheKey = `${STORAGE_KEY_PREFIX}${result.numeroProcesso}`;
    const payload = {
      data: result,
      meta: {
        updatedAt: timestamp,
        mode: mode,
        expiresAt: new Date(Date.now() + CACHE_VALIDITY_DAYS * 24 * 60 * 60 * 1000).toISOString()
      }
    };
    
    localStorage.setItem(cacheKey, JSON.stringify(payload));
    
    // Atualiza Índice para listagem rápida
    updateIndex(result.numeroProcesso, timestamp, mode, result.resumo.substring(0, 100) + '...');
  },

  /**
   * Busca uma análise válida no cache.
   * Retorna null se não existir ou estiver expirada (> 120 dias).
   */
  get: async (numeroProcesso: string): Promise<ProcessAnalysisResult | null> => {
    const cacheKey = `${STORAGE_KEY_PREFIX}${numeroProcesso}`;
    const stored = localStorage.getItem(cacheKey);
    
    if (!stored) return null;

    try {
      const parsed = JSON.parse(stored);
      const expiresAt = new Date(parsed.meta.expiresAt).getTime();
      
      if (Date.now() > expiresAt) {
        // Expirado
        localStorage.removeItem(cacheKey);
        removeFromIndex(numeroProcesso);
        return null;
      }
      
      // Atualiza o 'last_accessed' (renova validade na leitura? 
      // A regra de negócio diz "excluído se inativo", então sim, renovamos).
      // parsed.meta.expiresAt = new Date(Date.now() + CACHE_VALIDITY_DAYS * 24 * 60 * 60 * 1000).toISOString();
      // parsed.meta.updatedAt = new Date().toISOString();
      // localStorage.setItem(cacheKey, JSON.stringify(parsed));
      
      return parsed.data as ProcessAnalysisResult;
    } catch (e) {
      return null;
    }
  },

  /**
   * Lista histórico de logs.
   * daysFilter: Se fornecido, retorna apenas logs dos últimos X dias.
   * olderThan: Se true, retorna logs MAIS ANTIGOS que daysFilter.
   */
  listHistory: (daysFilter: number = 30, olderThan: boolean = false): ProcessLogMeta[] => {
    const indexStr = localStorage.getItem(INDEX_KEY);
    if (!indexStr) return [];
    
    let index: ProcessLogMeta[] = JSON.parse(indexStr);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysFilter);
    const cutoffTime = cutoffDate.getTime();

    return index.filter(item => {
      const itemTime = new Date(item.updatedAt).getTime();
      if (olderThan) {
        return itemTime < cutoffTime;
      } else {
        return itemTime >= cutoffTime;
      }
    }).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  },

  /**
   * Exclui um log manualmente.
   */
  delete: (numeroProcesso: string) => {
    const cacheKey = `${STORAGE_KEY_PREFIX}${numeroProcesso}`;
    localStorage.removeItem(cacheKey);
    removeFromIndex(numeroProcesso);
  }
};

// --- Helpers Internos ---

const updateIndex = (numeroProcesso: string, updatedAt: string, mode: string, preview: string) => {
  const indexStr = localStorage.getItem(INDEX_KEY);
  let index: ProcessLogMeta[] = indexStr ? JSON.parse(indexStr) : [];
  
  // Remove entrada existente
  index = index.filter(i => i.numeroProcesso !== numeroProcesso);
  
  // Adiciona nova no topo
  index.unshift({ numeroProcesso, updatedAt, mode, preview });
  
  localStorage.setItem(INDEX_KEY, JSON.stringify(index));
};

const removeFromIndex = (numeroProcesso: string) => {
  const indexStr = localStorage.getItem(INDEX_KEY);
  if (!indexStr) return;
  
  let index: ProcessLogMeta[] = JSON.parse(indexStr);
  index = index.filter(i => i.numeroProcesso !== numeroProcesso);
  localStorage.setItem(INDEX_KEY, JSON.stringify(index));
};
