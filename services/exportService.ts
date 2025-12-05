
/**
 * Serviço de Exportação de Documentos
 * Gera arquivos compatíveis com MS Word (.doc) usando HTML Rich Text.
 * Esta abordagem funciona 100% no navegador sem dependências pesadas.
 */

export const exportToWord = (content: string, filename: string, title: string = "Minuta") => {
  // Cabeçalho para garantir que o Word interprete como documento de texto e UTF-8
  const header = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' 
          xmlns:w='urn:schemas-microsoft-com:office:word' 
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>${title}</title>
      <style>
        body {
          font-family: 'Times New Roman', serif;
          font-size: 12pt;
          line-height: 1.5;
          margin: 2cm;
          color: #000000;
          background-color: #ffffff;
        }
        h1, h2, h3 {
          font-family: 'Arial', sans-serif;
          color: #000000;
        }
        p {
          margin-bottom: 12pt;
          text-align: justify;
        }
        .header-tjmg {
          text-align: center;
          font-weight: bold;
          margin-bottom: 30px;
          text-transform: uppercase;
        }
        .process-info {
          font-weight: bold;
          margin-bottom: 20px;
        }
      </style>
    </head>
    <body>
      <div class="header-tjmg">
        TRIBUNAL DE JUSTIÇA DO ESTADO DE MINAS GERAIS<br/>
        PODER JUDICIÁRIO
      </div>
  `;

  // Formata o conteúdo (Markdown simples para HTML básico)
  // Substitui quebras de linha por parágrafos
  const formattedContent = content
    .split('\n\n')
    .map(para => `<p>${para.replace(/\n/g, '<br/>')}</p>`)
    .join('');

  const footer = "</body></html>";
  
  const sourceHTML = header + formattedContent + footer;
  
  // Cria o Blob com MIME type de Word
  const blob = new Blob(['\ufeff', sourceHTML], {
    type: 'application/msword'
  });
  
  // Link de download
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  
  link.href = url;
  // .doc abre nativamente no Word sem avisos de XML corrompido que .docx às vezes gera em libs JS puras
  link.download = `${filename}.doc`; 
  
  document.body.appendChild(link);
  link.click();
  
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};