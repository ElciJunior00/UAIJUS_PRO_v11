// background.js - Gerenciador de eventos do UAIJUS PRO

chrome.runtime.onInstalled.addListener(() => {
  console.log("UAIJUS PRO Extension Instalada com Sucesso!");
  
  chrome.contextMenus.create({
    id: "analisarProcesso",
    title: "Analisar Seleção com UAIJUS PRO",
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "analisarProcesso") {
    // Exemplo de funcionalidade futura: analisar texto selecionado
    console.log("Texto selecionado:", info.selectionText);
    
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icon.png',
      title: 'UAIJUS PRO',
      message: 'Texto enviado para análise (Simulação)'
    });
  }
});

// Listener para mensagens do content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "capture") {
    console.log("Solicitação de captura recebida.");
    // Pode-se adicionar lógica de persistência ou log aqui
  }
});
