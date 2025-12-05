
import { createClient, SupabaseClient, Session } from '@supabase/supabase-js';

// Definição de tipos para garantir segurança no uso
export type AuthError = {
  message: string;
};

// Singleton do Cliente Supabase
let supabaseInstance: SupabaseClient | null = null;
let isMockClient = false;

// Helper para leitura segura de variáveis de ambiente
const getEnv = (key: string) => {
  try {
    // @ts-ignore
    if (typeof process !== 'undefined' && process.env && process.env[key]) {
      // @ts-ignore
      return process.env[key];
    }
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      // @ts-ignore
      return import.meta.env[key] || import.meta.env[`VITE_${key}`];
    }
  } catch (e) {
    return undefined;
  }
  return undefined;
};

// MOCK CLIENT implementation for Demo Mode
// Permite que o app funcione visualmente mesmo sem chaves de backend configuradas
const createMockClient = (): any => {
  console.warn("⚠️ UAIJUS PRO: Running in MOCK/DEMO mode (No Backend Configured)");
  isMockClient = true;
  
  const mockStorageKey = 'uaijus-mock-session';
  
  return {
    auth: {
      getSession: async () => {
        const stored = localStorage.getItem(mockStorageKey);
        return { data: { session: stored ? JSON.parse(stored) : null }, error: null };
      },
      signInWithOtp: async ({ email }: { email: string }) => {
        console.log(`[MOCK AUTH] Simulating login for ${email}`);
        
        // Simula uma sessão válida
        const mockSession: Partial<Session> = {
          access_token: 'mock-token-' + Date.now(),
          token_type: 'bearer',
          expires_in: 3600,
          refresh_token: 'mock-refresh',
          user: {
            id: 'mock-user-id-123',
            aud: 'authenticated',
            role: 'authenticated',
            email: email,
            email_confirmed_at: new Date().toISOString(),
            phone: '',
            app_metadata: { provider: 'email' },
            user_metadata: { name: 'Usuário Demo' },
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            identities: []
          }
        };
        
        // Persiste a sessão simulada
        localStorage.setItem(mockStorageKey, JSON.stringify(mockSession));
        
        // Simula delay de rede para realismo
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        return { data: { session: null }, error: null }; 
      },
      signOut: async () => {
        localStorage.removeItem(mockStorageKey);
        return { error: null };
      },
      onAuthStateChange: (callback: any) => {
        // Mock subscription que não faz nada, apenas evita crash
        return { data: { subscription: { unsubscribe: () => {} } } };
      }
    },
    // Mock para outras tabelas se necessário no futuro
    from: (table: string) => ({
      select: () => Promise.resolve({ data: [], error: null }),
      insert: () => Promise.resolve({ data: [], error: null }),
      update: () => Promise.resolve({ data: [], error: null }),
      delete: () => Promise.resolve({ data: [], error: null }),
    })
  };
};

export const getSupabase = (): SupabaseClient | any => {
  if (supabaseInstance) return supabaseInstance;

  const url = getEnv('SUPABASE_URL');
  const key = getEnv('SUPABASE_ANON_KEY');

  // Tenta inicializar o cliente real se as chaves existirem
  if (url && key && url.startsWith('http')) {
    try {
      supabaseInstance = createClient(url, key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storage: window.localStorage // Explicit storage definition
        }
      });
      isMockClient = false;
      return supabaseInstance;
    } catch (error) {
      console.error("[CRITICAL] Falha ao inicializar Supabase Client Real:", error);
    }
  }

  // Fallback para Mock Client (Modo Demo/Deploy Inicial)
  if (!supabaseInstance) {
    supabaseInstance = createMockClient();
  }

  return supabaseInstance;
};

// Inicializa
export const supabase = getSupabase();

export const isSupabaseConfigured = () => {
  getSupabase();
  return !isMockClient;
};

export const isRunningInDemoMode = () => {
  getSupabase(); // Garante inicialização
  return isMockClient;
}

// --- Auth Helpers ---

export const signIn = async (email: string) => {
  const client = getSupabase();
  
  const { data, error } = await client.auth.signInWithOtp({ 
    email,
    options: {
      emailRedirectTo: window.location.origin
    }
  });
  
  if (error) throw error;
  return data;
};

export const signOut = async () => {
  const client = getSupabase();
  if (client) {
    await client.auth.signOut();
  }
};

export const getSession = async () => {
  const client = getSupabase();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session;
};
