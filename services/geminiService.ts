
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { ProcessAnalysisResult, AnalysisMode, GenerationOptions, MarketingPost, SalesProposal, RationalAnalysisResult } from "../types";
import { logUsage } from "./costService";
import { extractJSON } from "./utils";
import { GuardrailsService } from "./guardrailsService";
import { 
  PROMPT_ANALISE_COMPLETA, 
  PROMPT_MARKETING_POST, 
  PROMPT_SALES_PROPOSAL,
  PROMPT_RATIONAL_ANALYSIS
} from "./prompts";

// --- SERVICE LAYER ---

export interface FilePayload {
  mimeType: string;
  data: string; // base64
}

/**
 * Validação de tamanho de arquivo client-side.
 */
const validateFileSize = (totalLength: number) => {
  if (!totalLength) return;
  const sizeInBytes = (totalLength * 3) / 4;
  if (sizeInBytes > 20 * 1024 * 1024) { 
     throw new Error("SECURITY_LIMIT: O tamanho total dos arquivos excede o limite seguro (20MB).");
  }
};

/**
 * Helper para obter instância autenticada via Environment Variable.
 * Garante que a chave nunca seja passada pelo cliente manual.
 */
const getAIClient = () => {
  const key = process.env.API_KEY;
  if (!key) {
    console.error("CRITICAL: API Key not found in environment variables.");
    throw new Error("System Configuration Error: API Key missing.");
  }
  return new GoogleGenAI({ apiKey: key });
};

/**
 * Realiza análise processual completa.
 */
export const analyzeProcess = async (
  processNumber: string, 
  mode: AnalysisMode = 'STANDARD',
  filePayloads: FilePayload[] = []
): Promise<ProcessAnalysisResult> => {
  const startTime = Date.now();
  
  // GUARDRAIL: Input Validation
  const injectionCheck = GuardrailsService.validateInput(processNumber);
  if (injectionCheck.blocked) {
    throw new Error(`SECURITY GUARDRAIL: ${injectionCheck.message}`);
  }

  const ai = getAIClient();
  
  // Configuração de Modelo e Thinking
  let modelName = 'gemini-2.5-flash'; 
  const config: any = { 
    responseMimeType: 'application/json',
    temperature: 0.1
  };

  if (mode === 'DEEP') {
    modelName = 'gemini-3-pro-preview'; 
    // Configuração correta para Thinking no Gemini 3.0
    config.thinkingConfig = { thinkingBudget: 8192 }; 
    // Ativa Search Grounding para evitar alucinações no modo Deep
    config.tools = [{ googleSearch: {} }];
    // Temperature recomendada para reasoning
    config.temperature = 0.2;
    // Remove JSON enforcement para Deep Search as vezes
    config.responseMimeType = undefined; 
  } else if (mode === 'FAST') {
    modelName = 'gemini-2.5-flash';
    // Desabilita thinking para velocidade
    config.thinkingConfig = { thinkingBudget: 0 };
  }
  
  const prompt = `${PROMPT_ANALISE_COMPLETA}\n\nNúmero do Processo: ${processNumber}\n\nInstrução Adicional: Analise o conteúdo de TODOS os arquivos anexados (PDFs, TXT, JSON) como um único processo judicial.`;

  const parts: any[] = [];
  
  if (filePayloads && filePayloads.length > 0) {
    try {
      const totalSize = filePayloads.reduce((acc, curr) => acc + curr.data.length, 0);
      validateFileSize(totalSize);

      filePayloads.forEach(file => {
        parts.push({
          inlineData: {
            mimeType: file.mimeType,
            data: file.data
          }
        });
      });
    } catch (e: any) {
      throw e;
    }
  }
  parts.push({ text: prompt });

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: { parts: parts },
      config: config
    });

    // Se usar Search, o texto pode não vir puro. Tenta extrair.
    const text = response.text || "";
    
    // Log de Grounding para auditoria (Se houver)
    if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
       console.log("Grounding Chunks found:", response.candidates[0].groundingMetadata.groundingChunks);
    }

    if (!text) throw new Error("Gemini retornou resposta vazia.");

    const usageMetadata = response.usageMetadata;
    const usageLog = logUsage(
      modelName, 
      'ANALYSIS', 
      usageMetadata?.promptTokenCount || 0, 
      usageMetadata?.candidatesTokenCount || 0
    );

    const result = extractJSON(text) as ProcessAnalysisResult;
    
    // Fallback se não conseguiu extrair JSON no modo Deep (devido ao Grounding text)
    if (!result && mode === 'DEEP') {
         throw new Error("A IA gerou uma análise textual mas falhou na estruturação JSON. Tente o modo Standard.");
    }
    
    const structureCheck = GuardrailsService.validateOutputStructure(result, ['numeroProcesso', 'partes', 'timeline']);
    if (structureCheck.blocked) {
       console.warn("Structural Hallucination detected:", structureCheck.message);
       throw new Error(`SECURITY GUARDRAIL (Output): A IA falhou em gerar o formato estruturado seguro.`);
    }

    result.custoAnalise = {
      totalTokens: (usageMetadata?.promptTokenCount || 0) + (usageMetadata?.candidatesTokenCount || 0),
      custoEstimadoBRL: usageLog.costBRL,
      tempoProcessamento: Date.now() - startTime
    };

    return result;

  } catch (error: any) {
    console.error("Erro Crítico na Análise:", error);
    
    if (error.message?.includes("413") || error.status === 413) {
       throw new Error("ERRO 413: Arquivos muito grandes.");
    }
    if (error.message?.includes("429") || error.status === 429) {
       throw new Error("ERRO 429: Limite de requisições excedido.");
    }

    throw error;
  }
};

/**
 * Executa Análise Silogística (Reasoning)
 */
export const runRationalAnalysis = async (
  caseContext: string,
  question: string
): Promise<RationalAnalysisResult> => {
  // GUARDRAIL
  const guard = GuardrailsService.validateInput(question);
  if (guard.blocked) throw new Error(guard.message);

  const ai = getAIClient();
  const modelName = 'gemini-3-pro-preview'; 

  const prompt = PROMPT_RATIONAL_ANALYSIS
    .replace('{caseContext}', caseContext)
    .replace('{question}', question);

  const response = await ai.models.generateContent({
    model: modelName,
    contents: prompt,
    config: {
      // responseMimeType: 'application/json', // Desativado para permitir Grounding livre
      thinkingConfig: { thinkingBudget: 10000 }, 
      tools: [{ googleSearch: {} }], // Anti-hallucination
      temperature: 0.2
    }
  });

  const result = extractJSON(response.text || '{}') as RationalAnalysisResult;
  return result;
};

export const generateText = async (
  prompt: string,
  options: GenerationOptions = {}
): Promise<string> => {
  const guard = GuardrailsService.validateInput(prompt);
  if (guard.blocked) throw new Error(guard.message);

  const modelName = options.model || 'gemini-2.5-flash';
  const ai = getAIClient();
  
  const config: any = {
    temperature: options.temperature || 0.4
  };
  
  if (!options.tools) {
     if (prompt.includes("JSON") || prompt.includes("json")) {
        config.responseMimeType = 'application/json';
     }
  }

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: config
    });
    return response.text || "";
  } catch (e) {
    console.error(e);
    throw new Error(`Erro na geração de texto: ${e}`);
  }
};

export const streamChatResponse = async function* (
  history: { role: string; parts: { text: string }[] }[],
  currentMessage: string,
  useSearch: boolean = false
) {
  const inputGuard = GuardrailsService.validateInput(currentMessage);
  if (inputGuard.blocked) {
    yield { text: `🛑 **Bloqueio de Segurança:** ${inputGuard.message}` } as GenerateContentResponse;
    return;
  }

  const ai = getAIClient();
  const modelName = useSearch ? 'gemini-3-pro-preview' : 'gemini-2.5-flash';
  
  const config: any = {};
  if (useSearch) {
    config.tools = [{ googleSearch: {} }];
  }

  try {
    const chat = ai.chats.create({
      model: modelName,
      history: history,
      config: config
    });

    const result = await chat.sendMessageStream({ message: currentMessage });

    for await (const chunk of result) {
      yield chunk as GenerateContentResponse;
    }
  } catch (error) {
    console.error("Chat Error:", error);
    yield { text: "Erro de conexão com o modelo." } as GenerateContentResponse;
  }
};

export const generateMarketingPost = async (caseSummary: string): Promise<MarketingPost> => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `${PROMPT_MARKETING_POST}\n\nRESUMO:\n${caseSummary}`,
    config: { responseMimeType: 'application/json', temperature: 0.7 }
  });
  return extractJSON(response.text || '{}') as MarketingPost;
};

export const generateSalesProposal = async (caseData: string): Promise<SalesProposal> => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `${PROMPT_SALES_PROPOSAL}\n\nCASO:\n${caseData}`,
    config: { responseMimeType: 'application/json', temperature: 0.7 }
  });
  return extractJSON(response.text || '{}') as SalesProposal;
};
