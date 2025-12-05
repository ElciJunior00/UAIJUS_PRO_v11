
import { GoogleGenAI } from "@google/genai";
import { RagResult, RagOptions, VerifiedEmenta, UserPreference } from "../types";

// Cache for embeddings to avoid redundant API calls during session
const _embeddingCache: Record<string, number[]> = {};

// Mock DB for Verified Jurisprudence (In production, this is Supabase)
const VERIFIED_EMENTAS_DB: VerifiedEmenta[] = [];

// Mock DB for User Preferences
const USER_PREFERENCES_DB: UserPreference[] = [];

// Synonym groups for query expansion
const SYNONYM_GROUPS = [
  { terms: ['gratuidade de justiça', 'justiça gratuita', 'assistência judiciária'] },
  { terms: ['tutela de urgência', 'tutela antecipada', 'medida liminar'] },
  { terms: ['autor', 'requerente', 'demandante', 'parte autora'] },
  { terms: ['negativação', 'inscrição indevida', 'protesto indevido', 'cadastro de inadimplentes'] },
  { terms: ['posse', 'reintegração de posse', 'esbulho', 'turbação'] }
];

const getSupabaseConfig = () => {
  const url = localStorage.getItem('SUPABASE_URL') || process.env.SUPABASE_URL || '';
  const key = localStorage.getItem('SUPABASE_KEY') || process.env.SUPABASE_KEY || '';
  return { url, key };
};

export const generateEmbedding = async (text: string, apiKey: string): Promise<number[]> => {
  const key = text.trim().toLowerCase();
  if (!key) throw new Error("Texto vazio para embedding");
  
  if (_embeddingCache[key]) return _embeddingCache[key];

  const ai = new GoogleGenAI({ apiKey });
  const model = "text-embedding-004";

  try {
    const result = await ai.models.embedContent({
      model: model,
      contents: text
    });

    const embedding = result.embeddings?.[0];

    if (!embedding || !embedding.values) {
      throw new Error("Embedding vazio retornado pelo Gemini");
    }

    _embeddingCache[key] = embedding.values;
    return embedding.values;
  } catch (e: any) {
    console.error("Erro no embedding:", e);
    throw e;
  }
};

/**
 * SALVA EMENTA VERIFICADA (Anti-Alucinação)
 * Simula verificação na fonte oficial (TJMG/STJ)
 */
export const verifyAndSaveEmenta = async (
  texto: string,
  tribunal: string,
  userId: string
): Promise<VerifiedEmenta> => {
  // Lógica simulada de verificação na fonte
  // Em produção: fetch(`api.tjmg.jus.br/jurisprudencia/verificar?texto=${...}`)
  
  const verifiedEmenta: VerifiedEmenta = {
    id: crypto.randomUUID(),
    texto: texto,
    tribunal: tribunal,
    numeroJulgado: "AI 1.0000.23.123456-7/001", // Mock
    relator: "Des. Exemplo",
    dataJulgamento: new Date().toISOString(),
    verificadoEm: new Date().toISOString(),
    tags: ["VERIFICADO_FONTE_OFICIAL"],
    adicionadoPor: userId
  };

  VERIFIED_EMENTAS_DB.push(verifiedEmenta);
  return verifiedEmenta;
};

/**
 * BUSCA PREFERÊNCIAS DO USUÁRIO
 * Retorna modelos ou ementas favoritas
 */
export const getUserPreferences = (userId: string, type: 'MODELO_MINUTA' | 'EMENTA_FAVORITA'): UserPreference[] => {
  return USER_PREFERENCES_DB.filter(p => p.tipo === type);
};

export const saveUserPreference = (pref: UserPreference) => {
  USER_PREFERENCES_DB.push(pref);
};

export const expandQueryWithSynonyms = (queryBase: string): string[] => {
  const base = queryBase.trim();
  if (!base) return [];
  const baseLower = base.toLowerCase();

  const variations: string[] = [base];

  SYNONYM_GROUPS.forEach(group => {
    const hasTerm = group.terms.some(t => baseLower.includes(t));
    if (hasTerm) {
      group.terms.forEach(t => variations.push(`${base} ${t}`));
    }
  });

  return Array.from(new Set(variations))
    .sort((a, b) => a.length - b.length)
    .slice(0, 3);
};

export const querySupabaseRag = async (
  queryText: string, 
  apiKey: string,
  threshold: number, 
  matchCount: number
): Promise<RagResult[]> => {
  const { url, key } = getSupabaseConfig();
  
  if (!url || !key) {
    // Fallback: Busca apenas nas ementas verificadas locais (Mock)
    const localResults = VERIFIED_EMENTAS_DB
      .filter(e => e.texto.toLowerCase().includes(queryText.toLowerCase()))
      .map(e => ({
        id: e.id,
        content: e.texto,
        similarity: 1,
        metadata: { tribunal: e.tribunal, julgado: e.numeroJulgado },
        verified: true
      }));
      
    return localResults;
  }

  try {
    const embedding = await generateEmbedding(queryText, apiKey);
    
    const response = await fetch(`${url}/rest/v1/rpc/match_legal_embeddings_2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': key,
        'Authorization': `Bearer ${key}`
      },
      body: JSON.stringify({
        query_embedding: embedding,
        similarity_threshold: threshold,
        match_count: matchCount
      })
    });

    if (!response.ok) {
      throw new Error(`Erro Supabase: ${response.statusText}`);
    }

    const data = await response.json();
    return data.map((item: any) => ({
      id: item.id,
      content: item.content,
      similarity: item.similarity,
      metadata: item.metadata,
      verified: item.verified || false
    }));

  } catch (e) {
    console.error("Erro na consulta RAG:", e);
    return [];
  }
};

export const searchLegalPrecedents = async (
  query: string, 
  apiKey: string,
  options?: RagOptions
): Promise<RagResult[]> => {
  const thresholdBase = options?.threshold || 0.60;
  const matchCount = options?.matchCount || 3;
  
  // 1. PRIORIDADE ZERO: Busca Ementas Verificadas pelo Usuário (Anti-Alucinação Estrita)
  // Simula busca vetorial no DB local de ementas
  const verifiedMatches = VERIFIED_EMENTAS_DB.filter(e => 
    e.texto.toLowerCase().includes(query.toLowerCase())
  ).map(e => ({
    id: e.id,
    content: e.texto,
    similarity: 0.99, // Força prioridade máxima
    metadata: { source: 'USER_VERIFIED', tribunal: e.tribunal },
    verified: true
  }));

  if (verifiedMatches.length > 0) {
    return verifiedMatches;
  }

  // 2. Busca RAG Geral (Sintética/Expandida)
  const queries = expandQueryWithSynonyms(query);
  const aggregates: Record<string, RagResult> = {};

  for (const q of queries) {
    const results = await querySupabaseRag(q, apiKey, thresholdBase, matchCount);
    
    let finalResults = results;
    if (results.length === 0 && thresholdBase > 0.55) {
       finalResults = await querySupabaseRag(q, apiKey, 0.55, matchCount);
    }

    finalResults.forEach(res => {
      if (!aggregates[res.id] || res.similarity > aggregates[res.id].similarity) {
        aggregates[res.id] = res;
      }
    });
  }

  return Object.values(aggregates)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, matchCount);
};