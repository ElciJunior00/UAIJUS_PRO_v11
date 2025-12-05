console.log("UAIJUS Content Script Active");

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "capture") {
    try {
      // Tentativa de Extração baseada em seletores comuns do PJe/EPROC
      // Se não encontrar, usa valores genéricos para teste
      
      const getText = (selector) => document.querySelector(selector)?.innerText?.trim() || "";
      
      // Tenta pegar número do processo (Vários formatos possíveis)
      let numProc = getText("#j_id132\\:processoTrfViewView\\:j_id138") || 
                    getText(".processo-numero") || 
                    getText("span[id*='numeroProcesso']") ||
                    "5000000-00.2025.8.13.0000"; // Fallback para teste

      // Tenta pegar Classe
      let classe = getText("#classeJudicial") || 
                   getText("span[id*='classe']") || 
                   "Procedimento Comum Cível";

      // Tenta pegar Assunto
      let assunto = getText("#assunto") || 
                    getText("span[id*='assunto']") || 
                    "Direito Civil";

      // Tenta pegar Partes (Lógica simplificada para demonstração)
      let autor = "Autor Desconhecido";
      let reu = "Réu Desconhecido";
      
      // Procura tabelas de partes comuns no PJe
      const tabelas = document.querySelectorAll("table");
      tabelas.forEach(table => {
        if(table.innerText.includes("Polo Ativo")) autor = "Extraído do PJe (Polo Ativo)";
        if(table.innerText.includes("Polo Passivo")) reu = "Extraído do PJe (Polo Passivo)";
      });

      const processData = {
        numeroProcesso: numProc,
        dados: {
          classe: classe,
          assunto: assunto,
          valorCausa: getText("#valorCausa") || "R$ 0,00",
          autor: autor,
          reu: reu,
          resumo: `Captura automática realizada em ${new Date().toLocaleString()} da URL: ${window.location.href}. \n\nConteúdo parcial do texto da página: ${document.body.innerText.substring(0, 200)}...`
        }
      };
      
      console.log("Dados capturados:", processData);
      sendResponse({ success: true, data: processData });

    } catch (e) {
      console.error("Erro na extração:", e);
      sendResponse({ success: false, error: e.message });
    }
  }
  return true; // Mantém o canal de mensagem aberto para resposta assíncrona
});