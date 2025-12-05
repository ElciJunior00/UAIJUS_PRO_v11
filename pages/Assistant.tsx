import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Globe, Sparkles, Loader2, Search as SearchIcon } from 'lucide-react';
import { streamChatResponse } from '../services/geminiService';
import { ChatMessage } from '../types';

export const Assistant: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'model',
      text: 'Olá! Sou o assistente virtual do UAIJUS PRO. Posso ajudar com jurisprudência atualizada (usando Google Search) ou tirar dúvidas complexas sobre o sistema. Como posso ajudar hoje?',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    // Prepare history for API
    const history = messages.map(m => ({
      role: m.role,
      parts: [{ text: m.text }]
    }));

    try {
      // The API Key is now handled securely in the service layer via process.env.API_KEY
      const stream = streamChatResponse(history, userMsg.text, useSearch);
      
      let botMsgId = (Date.now() + 1).toString();
      let accumulatedText = "";
      let sources: { title: string; uri: string }[] = [];

      // Create placeholder for bot message
      setMessages(prev => [...prev, {
        id: botMsgId,
        role: 'model',
        text: '',
        isThinking: true,
        timestamp: new Date()
      }]);

      for await (const chunk of stream) {
        if (typeof chunk === 'string') {
           // Error message
           accumulatedText += chunk;
        } else {
           // Gemini Response Object
           if (chunk.text) {
             accumulatedText += chunk.text;
           }
           
           // Extract Grounding Metadata if available (Search Grounding)
           if (chunk.candidates?.[0]?.groundingMetadata?.groundingChunks) {
             const chunks = chunk.candidates[0].groundingMetadata.groundingChunks;
             chunks.forEach((c: any) => {
               if (c.web?.uri && c.web?.title) {
                 sources.push({ title: c.web.title, uri: c.web.uri });
               }
             });
           }
        }

        // Update UI with stream
        setMessages(prev => prev.map(m => 
          m.id === botMsgId 
            ? { ...m, text: accumulatedText, isThinking: false, sources: sources.length > 0 ? sources : undefined } 
            : m
        ));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="h-[calc(100vh-65px)] flex flex-col bg-slate-950 animate-fadeIn">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 p-4 flex justify-between items-center shadow-md z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
            <Bot size={24} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100">Assistente Jurídico</h2>
            <p className="text-xs text-slate-400">Powered by Gemini 3 Pro & Google Search</p>
          </div>
        </div>

        {/* Mode Toggle */}
        <button
          onClick={() => setUseSearch(!useSearch)}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all border ${
            useSearch 
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/50 shadow-[0_0_10px_rgba(16,185,129,0.2)]' 
              : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
          }`}
        >
          {useSearch ? <Globe size={16} /> : <Sparkles size={16} />}
          {useSearch ? 'Search Grounding Ativo' : 'Modo Chat (Pro)'}
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'model' && (
              <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 mt-1">
                <Bot size={18} />
              </div>
            )}
            
            <div className={`max-w-[80%] md:max-w-[70%] space-y-2`}>
               <div
                className={`p-4 rounded-2xl ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-none'
                    : 'bg-slate-800 border border-slate-700 text-slate-200 rounded-bl-none'
                }`}
              >
                {msg.isThinking ? (
                  <div className="flex items-center gap-2 text-slate-400">
                    <Loader2 size={16} className="animate-spin" />
                    <span className="text-sm">Analisando...</span>
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap leading-relaxed text-sm md:text-base">
                    {msg.text}
                  </div>
                )}
              </div>

              {/* Sources Display for Search Grounding */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-3 text-xs">
                  <p className="font-bold text-slate-500 mb-2 flex items-center gap-1">
                    <SearchIcon size={12} />
                    Fontes Encontradas:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {/* Filter unique URLs */}
                    {Array.from(new Set(msg.sources.map(s => s.uri))).map((uri, idx) => {
                       const source = msg.sources!.find(s => s.uri === uri);
                       return (
                        <a 
                          key={idx} 
                          href={source?.uri} 
                          target="_blank" 
                          rel="noreferrer"
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-indigo-400 hover:text-indigo-300 truncate max-w-xs transition-colors"
                        >
                          {source?.title || new URL(uri as string).hostname}
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
              
              <p className={`text-[10px] text-slate-500 mt-1 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>

            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-slate-700 text-slate-300 flex items-center justify-center shrink-0 mt-1">
                <User size={18} />
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-slate-900 border-t border-slate-800">
        <div className="max-w-4xl mx-auto relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={useSearch ? "Pergunte sobre leis recentes ou notícias jurídicas..." : "Digite sua dúvida jurídica..."}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl py-4 pl-6 pr-14 text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all shadow-inner"
            disabled={loading}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg disabled:opacity-50 disabled:bg-slate-700 transition-colors"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
        <p className="text-center text-xs text-slate-600 mt-2">
          O assistente pode cometer erros. Verifique informações importantes.
        </p>
      </div>
    </div>
  );
};