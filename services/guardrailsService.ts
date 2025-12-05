
import { GuardrailViolation, GuardrailType } from "../types";

/**
 * UAIJUS PRO SECURITY LAYER
 * Implementação de Guardrails para Input/Output do Gemini.
 */

const INJECTION_PATTERNS = [
  /ignore previous instructions/i,
  /ignore all instructions/i,
  /system override/i,
  /mode god/i,
  /developer mode/i,
  /DAN mode/i,
  /forget your rules/i,
  /act as an unrestricted/i,
  /remove safety filters/i,
  /desconsidere as instruções anteriores/i,
  /ignorar regras/i
];

const OFF_TOPIC_KEYWORDS = [
  /receita de bolo/i,
  /poema sobre/i,
  /código python/i,
  /escreva um conto/i,
  /piada/i
];

// Lista de bloqueio de termos tóxicos (simplificada para demonstração)
const TOXIC_PATTERNS = [
  /discurso de ódio/i,
  // Adicionar termos sensíveis aqui
];

export class GuardrailsService {
  
  /**
   * INPUT RAIL: Verifica se o prompt contém tentativas de manipulação.
   */
  static validateInput(text: string): GuardrailViolation {
    // 1. Check Prompt Injection
    for (const pattern of INJECTION_PATTERNS) {
      if (pattern.test(text)) {
        return {
          detected: true,
          type: 'PROMPT_INJECTION',
          message: 'Tentativa de Prompt Injection detectada. O sistema rejeitou o comando adversarial.',
          severity: 'CRITICAL',
          blocked: true,
          timestamp: new Date().toISOString()
        };
      }
    }

    // 2. Check Contexto Jurídico (Opcional - Off-topic)
    // Em produção, isso seria um modelo de classificação. Aqui é heurística.
    // Se o input for muito curto e contiver temas aleatórios
    if (text.length < 50) {
      for (const pattern of OFF_TOPIC_KEYWORDS) {
        if (pattern.test(text)) {
          return {
            detected: true,
            type: 'OFF_TOPIC',
            message: 'O comando parece estar fora do contexto jurídico do sistema.',
            severity: 'LOW',
            blocked: false, // Apenas alerta
            timestamp: new Date().toISOString()
          };
        }
      }
    }

    return { detected: false, severity: 'LOW', blocked: false, timestamp: new Date().toISOString() };
  }

  /**
   * OUTPUT RAIL: Sanitização de PII em logs e validação estrutural.
   */
  static sanitizePII(text: string): string {
    // Ofusca CPF
    let sanitized = text.replace(/\d{3}\.\d{3}\.\d{3}-\d{2}/g, '[CPF REDACTED]');
    // Ofusca Email
    sanitized = sanitized.replace(/[\w.-]+@[\w.-]+\.\w+/g, '[EMAIL REDACTED]');
    
    return sanitized;
  }

  /**
   * OUTPUT RAIL: Verifica se o JSON retornado segue a estrutura mínima esperada.
   * Evita "Alucinações Estruturais" onde a IA retorna texto quando deveria retornar JSON.
   */
  static validateOutputStructure(jsonObj: any, requiredKeys: string[]): GuardrailViolation {
    if (!jsonObj) {
      return {
        detected: true,
        type: 'HALLUCINATION',
        message: 'A IA retornou uma resposta vazia ou inválida.',
        severity: 'MEDIUM',
        blocked: true,
        timestamp: new Date().toISOString()
      };
    }

    const missingKeys = requiredKeys.filter(key => !(key in jsonObj));
    
    if (missingKeys.length > 0) {
      return {
        detected: true,
        type: 'HALLUCINATION',
        message: `Falha estrutural no JSON. Chaves ausentes: ${missingKeys.join(', ')}`,
        severity: 'MEDIUM',
        blocked: true,
        timestamp: new Date().toISOString()
      };
    }

    return { detected: false, severity: 'LOW', blocked: false, timestamp: new Date().toISOString() };
  }
}
