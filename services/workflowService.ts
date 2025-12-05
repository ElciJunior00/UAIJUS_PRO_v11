
import { generateText, analyzeProcess, FilePayload } from "./geminiService";
import { 
  PROMPT_GERAR_FORMS_AVANCADO, 
  PROMPT_GERAR_MINUTA_V2,
  PROMPT_GERAR_ENQUETE,
  PROMPT_DESPACHO_V2,
  PROMPT_SENTENCA_V2,
  PROMPT_GERAR_PERGUNTAS_WIZARD,
  PROMPT_GERAR_MINUTA_COM_RESPOSTAS
} from "./prompts";
import { FormStructure, MinutaResult, QueueItem, SurveyStructure, ProcessAnalysisResult, WizardQuestion, DraftType } from "../types";
import { extractJSON } from "./utils";
import { ProcessRepository } from "./processRepository"; // Integração correta com o repositório central

// Helper para simular persistência de artefatos gerados
const saveToStorage = (key: string, data: any) => {
  localStorage.setItem(key, JSON.stringify(data));
};

// Helper modificado para retornar o objeto FilePayload
const processFileForUpload = (file: File): Promise<FilePayload> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      if (result && result.includes(',')) {
        let mimeType = file.type;
        // Fallback de inferência se o navegador não detectar
        if (!mimeType) {
          if (file.name.toLowerCase().endsWith('.pdf')) mimeType = 'application/pdf';
          else if (file.name.toLowerCase().endsWith('.txt')) mimeType = 'text/plain';
          else if (file.name.toLowerCase().endsWith('.json')) mimeType = 'application/json';
          else mimeType = 'application/octet-stream';
        }

        resolve({
          mimeType: mimeType,
          data: result.split(',')[1]
        });
      } else {
        reject(new Error("Falha ao ler formato do arquivo"));
      }
    };
    reader.onerror = error => reject(error);
  });
};

// Passo 1: Gerar Perguntas do Wizard de Decisão (Enquete Pop-up)
export const generateWizardQuestions = async (
  analiseJsonString: string,
  tipoMinuta: DraftType
): Promise<WizardQuestion[]> => {
  const prompt = PROMPT_GERAR_PERGUNTAS_WIZARD
    .replace('{analiseJson}', analiseJsonString)
    .replace('{tipoMinuta}', tipoMinuta);

  const response = await generateText(prompt, {
    model: 'gemini-3-pro-preview', // Upgrade para 3.0 para gerar perguntas mais inteligentes e aninhadas
    temperature: 0.3
  });

  const questions = extractJSON(response) as WizardQuestion[];
  if (!Array.isArray(questions)) throw new Error("Falha ao gerar perguntas do Wizard.");
  
  return questions;
};

// Passo 2: Gerar Minuta usando as Respostas do Wizard
export const generateDraftFromWizard = async (
  numeroProcesso: string,
  analiseJsonString: string,
  tipoMinuta: DraftType,
  questionsWithAnswers: WizardQuestion[]
): Promise<MinutaResult> => {
  
  // Formata as respostas para o prompt
  const respostasTexto = questionsWithAnswers.map(q => {
    let base = `- QUESTÃO: ${q.texto}\n  DECISÃO: ${q.respostaSelecionada || 'N/A'}`;
    
    // Adiciona texto divergente se houver
    if (q.respostaSelecionada === 'Entendimento Diverso' && q.textoDivergente) {
        base += `\n  FUNDAMENTAÇÃO ESPECÍFICA DO JUIZ: ${q.textoDivergente}`;
    }
    
    // Adiciona instruções livres do usuário (observaçõesUsuario)
    if (q.observacoesUsuario) {
        base += `\n  INSTRUÇÃO ADICIONAL: ${q.observacoesUsuario}`;
    }

    // Adiciona Sub-respostas
    if (q.subPerguntas && q.subPerguntas.length > 0) {
        base += "\n  DETALHES:";
        q.subPerguntas.forEach(sub => {
            if (sub.respostaSelecionada) {
                base += `\n    - ${sub.texto}: ${sub.respostaSelecionada}`;
            }
        });
    }

    // Adiciona Jurisprudência Selecionada
    if (q.jurisprudencia) {
        const selecionadas = q.jurisprudencia.filter(j => j.selecionada);
        if (selecionadas.length > 0) {
            base += "\n  JURISPRUDÊNCIA A CITAR:";
            selecionadas.forEach(j => {
                base += `\n    - ${j.numero}: "${j.ementa}"`;
            });
        }
    }

    return base;
  }).join('\n\n');

  const promptFinal = PROMPT_GERAR_MINUTA_COM_RESPOSTAS
    .replace('{tipoMinuta}', tipoMinuta)
    .replace('{analiseJson}', analiseJsonString)
    .replace('{respostasWizard}', respostasTexto);

  const response = await generateText(promptFinal, {
    model: 'gemini-3-pro-preview', // Melhor raciocínio para redação final
    temperature: 0.2
  });

  const result: MinutaResult = {
    texto: response,
    modelo: 'gemini-3-pro-preview',
    tokensTotal: response.length / 4
  };

  saveToStorage(`MINUTA_${numeroProcesso}`, result);
  return result;
};


// Legacy: Gerar Estrutura do Forms (JSON)
export const generateFormStructure = async (
  numeroProcesso: string,
  analiseJsonString: string
): Promise<FormStructure> => {
  const prompt = `${PROMPT_GERAR_FORMS_AVANCADO}
  
  ANÁLISE DO PROCESSO (JSON):
  ${analiseJsonString}`;

  const response = await generateText(prompt, {
    model: 'gemini-2.5-flash',
    temperature: 0.2
  });
  
  const structure = extractJSON(response) as FormStructure;
  if (!structure) throw new Error("Falha ao gerar JSON do Forms");
  
  saveToStorage(`FORM_STRUCT_${numeroProcesso}`, structure);
  
  return structure;
};

// Legacy: Gerar Estrutura de Enquete (JSON)
export const generateSurveyStructure = async (
  numeroProcesso: string,
  analiseJsonString: string
): Promise<SurveyStructure> => {
  const prompt = `${PROMPT_GERAR_ENQUETE}
  
  ANÁLISE DO PROCESSO:
  ${analiseJsonString}`;
  
  const response = await generateText(prompt, {
    model: 'gemini-2.5-flash',
    temperature: 0.4
  });
  
  const structure = extractJSON(response);
  if (!structure) throw new Error("Falha ao gerar JSON da Enquete");
  
  // Garante campos obrigatórios
  structure.id = crypto.randomUUID();
  structure.numeroProcesso = numeroProcesso;
  structure.status = 'ATIVA';
  structure.criadoEm = new Date().toISOString();
  
  saveToStorage(`SURVEY_STRUCT_${numeroProcesso}`, structure);
  return structure as SurveyStructure;
};

// Legacy: Gerar Minuta Final
export const generateMinuta = async (
  numeroProcesso: string,
  analiseJsonString: string,
  contextoDecisao: string,
  tipoMinuta: string
): Promise<MinutaResult> => {
  
  let promptTipo = "";
  if (tipoMinuta === 'SENTENCA') promptTipo = PROMPT_SENTENCA_V2;
  else if (tipoMinuta === 'DESPACHO') promptTipo = PROMPT_DESPACHO_V2;
  else promptTipo = "Siga o padrão processual adequado para: " + tipoMinuta;

  const promptFinal = PROMPT_GERAR_MINUTA_V2
    .replace('{tipoMinuta}', tipoMinuta + "\n" + promptTipo)
    .replace('{analiseJson}', analiseJsonString)
    .replace('{contextoDecisao}', contextoDecisao);

  const response = await generateText(promptFinal, {
    model: 'gemini-2.5-flash',
    temperature: 0.3
  });
  
  const result: MinutaResult = {
    texto: response,
    modelo: 'gemini-2.5-flash',
    tokensTotal: response.length / 4 
  };

  saveToStorage(`MINUTA_${numeroProcesso}`, result);
  return result;
};

// Orquestrador de Lote (Workflow Engine)
export const processQueueItem = async (
  item: QueueItem
) => {
  try {
    let analiseJson: ProcessAnalysisResult | null = null;
    let analiseString = "";

    // 1. ANÁLISE (PDF ou Simulação)
    if (item.files && item.files.length > 0) {
      // Converte TODOS os arquivos para FilePayload (Suporte a múltiplos volumes e tipos)
      const payloadsPromises = item.files.map(f => processFileForUpload(f));
      const filePayloads = await Promise.all(payloadsPromises);
      
      // Envia todos os payloads para o Gemini analisar em conjunto
      analiseJson = await analyzeProcess(item.numeroProcesso, 'STANDARD', filePayloads);
    } else if (item.files) {
        // Fallback para caso raro (array vazio)
        analiseJson = await analyzeProcess(item.numeroProcesso, 'FAST');
    } else {
      // Simulação pura
      analiseJson = await analyzeProcess(item.numeroProcesso, 'FAST');
    }

    analiseString = JSON.stringify(analiseJson, null, 2);
    saveToStorage(`ANALYSIS_${item.numeroProcesso}`, analiseJson);

    // 2. GERAR FORMS
    await generateFormStructure(item.numeroProcesso, analiseString);
    
    // 3. GERAR ENQUETE (Novidade)
    await generateSurveyStructure(item.numeroProcesso, analiseString);

    // 4. GERAR MINUTA 
    const decisaoPadrao = "O magistrado acolhe a tese majoritária da jurisprudência citada na análise.";
    const minutaResult = await generateMinuta(item.numeroProcesso, analiseString, decisaoPadrao, item.tipoMinuta || 'DESPACHO');

    // 5. ATUALIZAR REPOSITÓRIO CENTRAL (Para unificar Histórico)
    if (analiseJson) {
      // Injeta a minuta gerada no objeto de análise para que esteja disponível no histórico
      analiseJson.sugestaoMinuta = minutaResult.texto;
      
      // Injeta metadados de origem batch se necessário
      if (!analiseJson.custoAnalise) {
        analiseJson.custoAnalise = {
          totalTokens: minutaResult.tokensTotal,
          custoEstimadoBRL: 0,
          tempoProcessamento: 0
        };
      }
      
      // Salva no repositório unificado (Log System)
      // Identifica como 'BATCH' para o meta-dado
      await ProcessRepository.save(analiseJson, 'BATCH');
    }

    return {
      success: true,
      linkForm: `#`,
      linkMinuta: `#`,
      linkEnquete: `#`,
      obs: item.files ? "Processado com IA Multimodal" : "Simulação concluída"
    };
  } catch (e: any) {
    console.error(e);
    return { success: false, error: e.message };
  }
};
