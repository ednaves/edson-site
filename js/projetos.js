/* Edson Naves © — página com todos os projetos */
(async function () {
  'use strict';
  const { preencher, iniciar, traduzir, cardProjeto, emBreve, videosCards } = window.EN;

  let site, projetos;
  try { ({ site, projetos } = await iniciar()); }
  catch (e) { console.error(e); window.__conteudoPronto && window.__conteudoPronto(); return; }

  preencher(site);
  const grade = document.querySelector('.cards-grade');
  grade.innerHTML = projetos.map(cardProjeto).join('') + emBreve(Number((site.projetos || {}).em_breve) || 0);
  // cada card aparece em sequência ao rolar
  [...grade.children].forEach((c, k) => { c.classList.add('revelar'); c.style.transitionDelay = `${(k % 2) * 90}ms`; });
  videosCards(grade);

  // botão flutuante de orçamento: fica no canto e sai no rodapé (que já tem o convite)
  const flut = document.querySelector('.cta-flutuante');
  const posicionar = () => {
    const rod = document.querySelector('.rodape');
    flut.classList.toggle('visivel', !(rod && rod.getBoundingClientRect().top < innerHeight));
  };
  addEventListener('scroll', posicionar, { passive: true }); posicionar();

  traduzir(document);
  window.__conteudoPronto && window.__conteudoPronto();
})();
