
/**
 * Remove formatação Markdown (ex: ```json ... ```) de uma string 
 * e tenta extrair o primeiro objeto JSON válido.
 */
export const extractJSON = (text: string): any => {
  if (!text) return null;

  try {
    // 1. Tenta parse direto (caso a IA retorne apenas o JSON)
    return JSON.parse(text);
  } catch (e) {
    // 2. Remove blocos de código Markdown
    const markdownRegex = /```(?:json)?\s*([\s\S]*?)\s*```/;
    const match = text.match(markdownRegex);
    
    if (match && match[1]) {
      try {
        return JSON.parse(match[1]);
      } catch (e2) {
        // Continua tentando outras estratégias
      }
    }

    // 3. Tenta encontrar o primeiro '{' e o último '}'
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    
    if (start !== -1 && end !== -1 && end > start) {
      const jsonStr = text.substring(start, end + 1);
      try {
        return JSON.parse(jsonStr);
      } catch (e3) {
        console.error("Falha fatal ao extrair JSON:", e3);
        return null;
      }
    }

    return null;
  }
};
