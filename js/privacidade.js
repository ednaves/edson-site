/* Edson Naves © — política de privacidade (o texto fica em privacidade.html, nos dois idiomas) */
(async function () {
  'use strict';
  const { iniciar, linkWhats, traduzir } = window.EN;
  try {
    const { site } = await iniciar();
    const zap = linkWhats((site.contato || {}).whatsapp);
    if (zap) document.querySelectorAll('[data-zap]').forEach((a) => { a.href = zap; });
  } catch (e) { console.error(e); }
  traduzir(document);
  window.__conteudoPronto && window.__conteudoPronto();
})();
