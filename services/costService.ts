
import { TokenUsage } from "../types";

// Preços por milhão de tokens (USD)
const PRICING = {
  'gemini-2.0-flash': { input: 0.15, output: 0.60 },
  'gemini-2.5-flash': { input: 0.10, output: 0.40 }, // Atualizado
  'gemini-2.0-flash-lite': { input: 0.075, output: 0.30 },
  'gemini-1.5-flash': { input: 0.15, output: 0.60 },
  'gemini-1.5-pro': { input: 3.50, output: 10.50 }, // Legacy
  'gemini-3-pro-preview': { input: 2.50, output: 10.00 } // Estimativa Premium
};

const USD_TO_BRL = 5.80;

export const logUsage = (
  model: string,
  type: string,
  inputTokens: number,
  outputTokens: number
): TokenUsage => {
  const price = PRICING[model as keyof typeof PRICING] || { input: 0, output: 0 };
  const costUSD = ((inputTokens / 1_000_000) * price.input) + ((outputTokens / 1_000_000) * price.output);
  const costBRL = costUSD * USD_TO_BRL;

  const usage: TokenUsage = {
    timestamp: new Date().toISOString(),
    model,
    type,
    inputTokens,
    outputTokens,
    costUSD,
    costBRL
  };

  // Persist to local storage
  const existingLogs = getUsageLogs();
  const updatedLogs = [usage, ...existingLogs].slice(0, 1000); // Keep last 1000
  localStorage.setItem('USAGE_LOGS', JSON.stringify(updatedLogs));

  return usage;
};

export const getUsageLogs = (): TokenUsage[] => {
  const logs = localStorage.getItem('USAGE_LOGS');
  return logs ? JSON.parse(logs) : [];
};

export const getDailyReport = () => {
  const logs = getUsageLogs();
  const today = new Date().toISOString().split('T')[0];
  
  const todayLogs = logs.filter(l => l.timestamp.startsWith(today));
  
  return {
    calls: todayLogs.length,
    tokens: todayLogs.reduce((acc, l) => acc + l.inputTokens + l.outputTokens, 0),
    costBRL: todayLogs.reduce((acc, l) => acc + l.costBRL, 0)
  };
};

export const getTotalReport = () => {
  const logs = getUsageLogs();
  return {
    calls: logs.length,
    costBRL: logs.reduce((acc, l) => acc + l.costBRL, 0),
    tokens: logs.reduce((acc, l) => acc + l.inputTokens + l.outputTokens, 0)
  };
};
