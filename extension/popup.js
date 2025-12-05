// ATENÇÃO: Em produção, altere para a URL real da sua aplicação hospedada
const TARGET_APP_URL = "http://localhost:5173"; 
// Se estiver usando o preview do AI Studio, você precisaria da URL pública dele, 
// mas para extensões Chrome reais, localhost ou domínio próprio é o padrão.

document.getElementById('captureBtn').addEventListener('click', async () => {
  const statusEl = document.getElementById('status');
  const btn = document.getElementById('captureBtn');
  
  statusEl.style.display = 'block';
  statusEl.className = 'status';
  statusEl.textContent = "Lendo página...";
  btn.disabled = true;
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Injeta script se necessário (garantia)
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js']
    });

    // Envia mensagem
    chrome.tabs.sendMessage(tab.id, { action: "capture" }, (response) => {
      if (chrome.runtime.lastError) {
        showError("Erro de comunicação: Atualize a página e tente novamente.");
        return;
      }

      if (response && response.success) {
        statusEl.className = 'status success';
        statusEl.textContent = "Processo capturado! Redirecionando...";
        
        // Prepara payload
        const payload = JSON.stringify(response.data);
        // Codifica em Base64 para passar na URL de forma segura
        const encodedData = btoa(unescape(encodeURIComponent(payload)));
        
        // Abre o App UAIJUS com os dados
        const finalUrl = `${TARGET_APP_URL}/#/analysis?import=${encodedData}`;
        chrome.tabs.create({ url: finalUrl });
        
        window.close(); // Fecha o popup
      } else {
        showError("Falha ao extrair dados.");
      }
    });
  } catch (err) {
    showError("Erro: " + err.message);
  }

  function showError(msg) {
    statusEl.className = 'status error';
    statusEl.textContent = msg;
    btn.disabled = false;
  }
});