
import { SystemConfig } from "../types";

const STORAGE_KEY = 'UAIJUS_SYSTEM_CONFIG';

const DEFAULT_CONFIG: SystemConfig = {
  driveFolders: {
    autos: 'https://drive.google.com/drive/folders/0ALoQsLlYG_UaUk9PVA',
    despachos: 'https://drive.google.com/drive/folders/0ANTbOWCg89rbUk9PVA',
    embargos: 'https://drive.google.com/drive/folders/0AN0UJSG8rkv4Uk9PVA',
    saneadoras: 'https://drive.google.com/drive/folders/0AKVjwwg6nNliUk9PVA',
    sentencas: 'https://drive.google.com/drive/folders/0ANC7AXHxjhTVUk9PVA',
    tutelas: 'https://drive.google.com/drive/folders/0AF6zxOhzM4AOUk9PVA'
  },
  apiKeys: {
    gemini: '',
    googleClientId: ''
  }
};

export const getSystemConfig = (): SystemConfig => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      // Merge com default para garantir que novos campos existam
      return { 
        ...DEFAULT_CONFIG, 
        ...parsed, 
        driveFolders: { ...DEFAULT_CONFIG.driveFolders, ...parsed.driveFolders },
        apiKeys: { ...DEFAULT_CONFIG.apiKeys, ...parsed.apiKeys }
      };
    } catch (e) {
      console.error("Erro ao ler config:", e);
      return DEFAULT_CONFIG;
    }
  }
  
  // Tenta pegar API key antiga se existir isolada
  const oldKey = localStorage.getItem('GEMINI_API_KEY');
  if (oldKey) {
    DEFAULT_CONFIG.apiKeys.gemini = oldKey;
  }
  
  return DEFAULT_CONFIG;
};

export const saveSystemConfig = (config: SystemConfig) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  // Mantém retrocompatibilidade
  if (config.apiKeys.gemini) {
    localStorage.setItem('GEMINI_API_KEY', config.apiKeys.gemini);
  }
};

export const resetSystemConfig = () => {
  localStorage.removeItem(STORAGE_KEY);
  return DEFAULT_CONFIG;
};

export const getFolderLink = (type: string): string => {
  const config = getSystemConfig();
  const map: Record<string, string> = {
    'SENTENCA': config.driveFolders.sentencas,
    'DESPACHO': config.driveFolders.despachos,
    'DECISAO': config.driveFolders.saneadoras,
    'DECISAO_SANEADORA': config.driveFolders.saneadoras,
    'EMBARGOS': config.driveFolders.embargos,
    'TUTELA': config.driveFolders.tutelas,
    'AUTOS': config.driveFolders.autos
  };
  
  // Tenta match parcial ou retorna Autos como default
  const upperType = type.toUpperCase();
  for (const key in map) {
    if (upperType.includes(key)) return map[key];
  }
  
  return config.driveFolders.autos;
};