

export interface TimelineEvent {
  data: string;
  evento: string;
  tipo: 'AUTOR' | 'REU' | 'JUIZO' | 'SISTEMA' | 'TERCEIRO';
  descricao?: string;
  folha?: string; // Referência à folha dos autos
}

// Nova estrutura detalhada para argumentos
export interface ArgumentoJuridico {
  argumento: string;
  fundamentacao?: string;
  provas?: string[];
}

export interface DocumentoResumo {
  id: string;
  titulo: string; // Ex: "Petição Inicial", "Contestação", "Laudo Pericial"
  tipo: string;   // Ex: "Peça Inaugural", "Defesa", "Prova Técnica"
  sinteseFatos: string;
  fundamentosJuridicos: string;
  pedidosOuConclusoes: string;
  grauRelevancia: 'ALTA' | 'MEDIA' | 'BAIXA';
}

export interface PontoControvertido {
  id: string;
  tema: string;
  contexto: string;
  // Agora são objetos estruturados, não apenas strings
  argumentosAutor: ArgumentoJuridico[];
  argumentosReu: ArgumentoJuridico[];
  jurisprudencia: string[];
  conclusaoSugerida: string;
  entendimentoJuizo?: string; // Novo campo para perfil do magistrado
  subitens?: { pergunta: string; tipo: 'FACTUAL' | 'JURIDICO' }[];
}

export interface ProcessAnalysisResult {
  numeroProcesso: string;
  classe: string;
  assunto: string;
  valorCausa: string;
  faseProcessual?: string;
  prioridade?: 'NORMAL' | 'IDOSO' | 'DOENCA_GRAVE' | 'URGENTE';
  
  partes: {
    autor: string;
    advogadoAutor?: string;
    reu: string;
    advogadoReu?: string;
  };
  
  timeline: TimelineEvent[];
  
  // Análise detalhada por documento (Nova Feature)
  analiseDocumentos?: DocumentoResumo[];

  peticaoInicial: {
    sintese: string;
    pedidos: string[];
    documentos: string[];
  };
  
  contestacao: {
    sintese: string;
    preliminares: string[];
    documentos: string[];
  };

  pontosControvertidos: PontoControvertido[];
  
  resumo: string; // Resumo Executivo
  probabilidade: number;
  sugestaoMinuta?: string;
  
  // Workflow de Gabinete
  statusAprovacao?: 'RASCUNHO' | 'AGUARDANDO_REVISAO' | 'APROVADO' | 'ASSINADO';
  revisorResponsavel?: string;
  autorMinuta?: string;
  
  // Metadados de Custo e Performance
  custoAnalise?: {
    totalTokens: number;
    custoEstimadoBRL: number;
    tempoProcessamento: number;
  };
}

// --- RATIONAL LLM TYPES ---
export interface RationalAnalysisResult {
  premissaMaior: string; // A Lei / Doutrina
  premissaMenor: string; // O Fato do caso
  inferencia: string;    // O Raciocínio lógico
  conclusao: string;     // O Veredito lógico
  confianca: number;
  thinkingProcess?: string; // Opcional: mostrar o "pensamento" bruto
}

export interface PjeConnectionStatus {
  connected: boolean;
  system: 'PJE' | 'EPROC' | 'PROJUDI' | 'EXTENSION_IMPORT' | null;
  tribunal: string | null;
  lastSync?: string;
}

export interface QueueItem {
  id: string;
  numeroProcesso: string;
  status: 'AGUARDANDO' | 'PROCESSANDO' | 'CONCLUIDO' | 'ERRO' | 'MINUTA_GERADA';
  prioridade: 'NORMAL' | 'ALTA' | 'URGENTE';
  dataEntrada: string;
  tipoMinuta?: string;
  linkForm?: string;
  linkMinuta?: string;
  linkEnquete?: string; // Novo campo
  obs?: string;
  files?: File[]; // Alterado para suportar array de arquivos (Agrupamento por pasta)
}

// --- ENQUETE DA MINUTA (Antigo WIZARD) ---
export type DraftType = 
  | 'DESPACHO_GENERICO' 
  | 'DECISAO_SANEADORA_357' 
  | 'DECISAO_INTERLOCUTORIA' 
  | 'SENTENCA_PROCEDENTE' 
  | 'SENTENCA_IMPROCEDENTE' 
  | 'SENTENCA_PARCIAL' 
  | 'EMBARGOS_DECLARACAO' 
  | 'CUMPRIMENTO_SENTENCA';

export interface JurisprudenciaSugestada {
  id: string;
  numero: string;
  ementa: string;
  link: string; // URL para abrir popup
  selecionada: boolean; // Se o usuário quer usar esta ementa na minuta
}

export interface WizardSubQuestion {
  id: string;
  texto: string;
  tipo: 'BINARY' | 'OPTIONS';
  opcoes: string[];
  respostaSelecionada?: string;
}

export interface WizardQuestion {
  id: string;
  texto: string; // A pergunta principal (ex: Acolher preliminar?)
  
  // Contexto Rico para Tomada de Decisão
  resumoAutor?: string; // O que o autor alegou sobre este ponto
  resumoReu?: string;   // O que o réu defendeu
  precedenteInterno?: string; // "Juízo em casos anteriores decidiu..."
  
  jurisprudencia?: JurisprudenciaSugestada[]; // Lista de ementas sugeridas

  tipo: 'BINARY' | 'TEXT' | 'OPTIONS'; 
  opcoes?: string[]; // Opções principais (Sim, Não, Parcial)
  
  // Lógica de Resposta
  respostaSelecionada?: string; 
  textoDivergente?: string; // Campo livre caso selecione "Entendimento Diverso"
  observacoesUsuario?: string; // Campo de livre digitação para instruções extras
  
  // Perguntas aninhadas (ex: Se deferiu pericia, quem paga?)
  subPerguntas?: WizardSubQuestion[];
}

export interface WizardSession {
  questions: WizardQuestion[];
  isComplete: boolean;
}

// --- SURVEY / ENQUETE TYPES (Novos) ---
export interface SurveyOption {
  texto: string;
  valor: 'AUTOR' | 'REU' | 'EQUILIBRADO' | 'INSUFICIENTE' | 'OUTRO';
  icone?: string;
  cor?: string;
}

export interface SurveySection {
  id: string;
  tipo: 'INFO' | 'TIMELINE' | 'COMPARISON' | 'INTERACTIVE_POLL' | 'FINAL_POLL';
  titulo: string;
  
  // Campos polimórficos dependendo do tipo
  conteudo?: string; // Para INFO
  eventos?: TimelineEvent[]; // Para TIMELINE
  
  ladoA?: { titulo: string; conteudo: string; argumentos?: string[] }; // Para COMPARISON
  ladoB?: { titulo: string; conteudo: string; argumentos?: string[] }; // Para COMPARISON
  
  pergunta?: string; // Para POLL
  opcoes?: SurveyOption[]; // Para POLL
  tema?: string; // Para POLL
  contexto?: string; // Para POLL
}

export interface SurveyStructure {
  id: string;
  numeroProcesso: string;
  titulo: string;
  status: 'ATIVA' | 'FECHADA';
  criadoEm: string;
  secoes: SurveySection[];
}

// --- JURISPRUDÊNCIA VERIFICADA ---
export interface VerifiedEmenta {
  id: string;
  tribunal: string;
  numeroJulgado: string;
  texto: string;
  relator: string;
  dataJulgamento: string;
  verificadoEm: string; // Timestamp da checagem na fonte oficial
  tags: string[];
  adicionadoPor: string; // ID do usuário
  equipeId?: string; // ID da equipe (para compartilhamento)
}

export interface UserPreference {
  id: string;
  tipo: 'MODELO_MINUTA' | 'ESTILO_ESCRITA' | 'EMENTA_FAVORITA';
  nome: string;
  conteudo: string;
  contextoAplicacao: string; // ex: "Dano Moral", "Revelia"
}

// --- BI & ESTATÍSTICAS ---
export interface BIDailyStats {
  data: string;
  processosConclusos: number;
  processosSecretaria: number;
  peticoesPendentes: number;
  minutasProduzidas: number;
  sentencasAssinadas: number;
  taxaVazao: number; // Output / Input
}

export interface LearningMetric {
  id: string;
  data: string;
  categoria: 'CORRECAO_MINUTA' | 'PREFERENCIA_ESTILO' | 'FLUXO_TRABALHO';
  descricao: string;
  impacto: number; // 0-100 (Quanto isso melhorou o modelo)
  aplicadoAutomaticamente: boolean;
}

// --- GUARDRAILS & SECURITY ---
export type GuardrailType = 'PROMPT_INJECTION' | 'PII_LEAK' | 'OFF_TOPIC' | 'TOXICITY' | 'HALLUCINATION';

export interface GuardrailViolation {
  detected: boolean;
  type?: GuardrailType;
  message?: string;
  severity: 'LOW' | 'MEDIUM' | 'CRITICAL';
  blocked: boolean;
  timestamp: string;
}

// --- Existing Types Below ---

export interface MetricData {
  name: string;
  value: number;
}

export enum AppRoute {
  LOGIN = 'login',
  DASHBOARD = 'dashboard',
  ANALYSIS = 'analysis',
  BATCH = 'batch',
  ADMIN = 'admin',
  SETTINGS = 'settings',
  ASSISTANT = 'assistant',
  STUDIO = 'studio',
  TEAM = 'team'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isThinking?: boolean;
  timestamp: Date;
  sources?: { title: string; uri: string }[];
}

export type AnalysisMode = 'FAST' | 'STANDARD' | 'DEEP';

export interface TokenUsage {
  timestamp: string;
  model: string;
  type: string;
  inputTokens: number;
  outputTokens: number;
  costUSD: number;
  costBRL: number;
}

export interface FormStructure {
  titulo: string;
  descricao: string;
  secoes: {
    id: string;
    titulo: string;
    descricao: string;
    perguntas: {
      id: string;
      tipo: string;
      titulo: string; 
      opcoes?: string[];
      obrigatoria?: boolean;
      descricao?: string;
      escalaMin?: number;
      escalaMax?: number;
      labelMin?: string;
      labelMax?: string;
    }[];
  }[];
}

export interface MinutaResult {
  texto: string;
  modelo: string;
  tokensTotal: number;
}

export interface DriveFolderConfig {
  autos: string;
  despachos: string;
  embargos: string;
  saneadoras: string;
  sentencas: string;
  tutelas: string;
}

export interface SystemConfig {
  driveFolders: DriveFolderConfig;
  apiKeys: {
    gemini: string;
    googleClientId?: string; // Google Picker Client ID
  };
  supabase?: {
    url: string;
    key: string;
  };
}

export type ModelTier = 'lite' | 'flash' | 'pro' | 'ultra';

export interface RagResult {
  id: string;
  content: string;
  similarity: number;
  metadata?: any;
  verified?: boolean; // Flag anti-alucinação
}

export interface RagOptions {
  threshold?: number;
  matchCount?: number;
}

export interface GenerationOptions {
  tier?: ModelTier;
  model?: string;
  type?: string;
  maxTokens?: number;
  temperature?: number;
  tools?: any[];
  retornoDetalhado?: boolean;
}

export interface MarketingPost {
  platform: 'INSTAGRAM' | 'LINKEDIN';
  title: string;
  caption: string;
  hashtags: string[];
  imagePrompt: string;
}

export interface SalesProposal {
  clientName: string;
  strategy: string;
  pricing: string;
  timeline: string;
  closingPitch: string;
}

export type PlanType = 'STARTER' | 'PRO' | 'ENTERPRISE';

export type UserRole = 'ADMIN' | 'JUIZ' | 'ASSESSOR' | 'ADVOGADO' | 'PROMOTOR' | 'ESTUDANTE' | 'PROFESSOR' | 'CONSULTOR';

export interface Team {
  id: string;
  name: string;
  leaderId: string;
  members: string[]; // IDs
}

export interface UserProfile {
  id: string;
  email: string;
  name?: string;
  role: UserRole;
  plan: PlanType;
  teamId?: string; // Vinculação a Gabinete/Escritório
  credits: {
    available: number;
    used: number;
    limit: number;
  };
}