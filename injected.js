// injected.js - roda no contexto da página (world: MAIN)
// Intercepta o XMLHttpRequest do Bling para capturar o idContato
// quando o usuário clica nos três pontinhos de uma OS

const origOpen = XMLHttpRequest.prototype.open;
const origSend = XMLHttpRequest.prototype.send;

XMLHttpRequest.prototype.open = function(method, url) {
  this._url = url;
  return origOpen.apply(this, arguments);
};

XMLHttpRequest.prototype.send = function(body) {
  if (this._url && this._url.includes('buscarDadosWhatsApp') && body) {
    const match = body.toString().match(/xajaxargs\[\]=(\d+)/);
    if (match) {
      window._automasoluct_idContato = match[1];
      window.dispatchEvent(new CustomEvent('automasoluct_contato', { detail: match[1] }));
    }
  }
  return origSend.apply(this, arguments);
};
