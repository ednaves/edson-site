/* Edson Naves © — página inicial */
(async function () {
  'use strict';
  const { esc, url, preencher, observarRevelar, iniciar, traduzir, cardProjeto, emBreve, videosCards } = window.EN;
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let site, projetos;
  try { ({ site, projetos } = await iniciar()); }
  catch (e) { console.error(e); window.__conteudoPronto && window.__conteudoPronto(); return; }
  const c = site.contato || {};

  preencher(site);
  document.documentElement.classList.add('com-texto');

  /* ---------- Marcas atendidas (faixa contínua) ---------- */
  const nomes = ((site.clientes || {}).nomes || []).filter(Boolean);
  const faixa = document.querySelector('.clientes-faixa .trilho');
  if (!nomes.length) document.querySelector('.clientes').remove();
  else {
    const grupo = `<div class="grupo">${nomes.map((n) => `<span>${esc(n)}</span>`).join('')}</div>`;
    faixa.innerHTML = grupo + grupo.replace('class="grupo"', 'class="grupo" aria-hidden="true"');
  }

  /* ---------- Projetos: motion rodando em cada card (funções em comum.js) ---------- */
  const cards = document.querySelector('.cards');
  cards.innerHTML = projetos.map(cardProjeto).join('') + emBreve(Number((site.projetos || {}).em_breve) || 0);
  carrossel(cards, { auto: 5500 });
  videosCards(cards);

  /* ---------- Números ---------- */
  // colunas lado a lado: o número grande, a palavra embaixo e a legenda
  const valorEmDestaque = (v) => {
    const m = String(v || '').match(/^(\+?\d+%?)\s+(.*)$/);
    return m ? `<b>${esc(m[1])}</b><span>${esc(m[2])}</span>` : `<b>${esc(v)}</b>`;
  };
  document.querySelector('.numeros').innerHTML = ((site.numeros || {}).itens || []).map((n, k) => `
    <li class="numero revelar" style="transition-delay:${k * 80}ms">
      <span class="numero-n meta">0${k + 1}</span>
      <strong>${valorEmDestaque(n.valor)}</strong>
      <p>${esc(n.legenda)}</p>
    </li>`).join('');

  /* ---------- Serviços: cada um gruda no topo e o seguinte sobe por cima, até sobrar só a pilha de títulos ---------- */
  const servicos = document.querySelector('.servicos');
  const itensServ = (site.servicos || {}).itens || [];
  servicos.innerHTML = itensServ.map((s, k) => `
    <li class="servico" style="--i:${k}">
      <span class="n">${String(k + 1).padStart(2, '0')}</span>
      <div class="servico-main">
        <h3>${esc(s.nome)}</h3>
        <div class="desc"><p>${esc(s.texto)}</p></div>
      </div>
      <div class="entregas"><small class="meta">O que você recebe</small>
        <ul>${(s.entregas || []).map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>
      <button type="button" class="servico-seta" aria-label="${esc(window.EN.t('Ver serviço'))}: ${esc(s.nome)}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg></button>
    </li>`).join('');
  pilhaServicos(servicos);

  function pilhaServicos(lista) {
    const linhas = [...lista.children];
    if (!linhas.length) return;
    const ultima = linhas[linhas.length - 1];
    const empilha = () => !reduzir && getComputedStyle(ultima).position === 'sticky';
    const lift = () => parseFloat(lista.style.getPropertyValue('--lift')) || 0;
    // aberta = já chegou à sua posição na pilha e mostra mais do que a faixa do título (a seguinte ainda não a cobriu)
    const marcar = () => {
      const faixa = linhas[1] ? parseFloat(getComputedStyle(linhas[1]).top) - parseFloat(getComputedStyle(linhas[0]).top) : 0;
      linhas.forEach((l, i) => {
        const prox = linhas[i + 1], r = l.getBoundingClientRect();
        const chegou = !empilha() || r.top <= parseFloat(getComputedStyle(l).top) + 2;
        const visivel = (prox ? prox.getBoundingClientRect().top : Infinity) - r.top;
        l.classList.toggle('aberta', empilha() ? chegou && r.bottom > 0 && visivel > faixa * 1.6 : false);
      });
    };
    // no fim da lista a pilha inteira sobe junta (sem isso o navegador soltaria cada linha num momento)
    let pedido = false;
    const atualizar = () => {
      pedido = false;
      if (empilha()) {
        const antes = lift();
        const fimParada = parseFloat(getComputedStyle(ultima).top) + antes + ultima.offsetHeight;
        const novo = Math.max(0, Math.round(fimParada - lista.getBoundingClientRect().bottom));
        if (novo !== antes) lista.style.setProperty('--lift', `${novo}px`);
      } else lista.style.removeProperty('--lift');
      // enquanto a pilha está montada, o cabeçalho fica à vista (se sumisse, abriria um vão acima dos títulos)
      const cab = document.getElementById('cab'), rl = lista.getBoundingClientRect();
      const montada = empilha() && rl.top < (cab ? cab.offsetHeight : 72) + 1 && rl.bottom > innerHeight * 0.35;
      document.documentElement.classList.toggle('pilha-servicos', montada);
      if (montada && cab) cab.classList.remove('escondido');
      marcar();
    };
    const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(atualizar); } };
    // a última linha termina na mesma altura da penúltima parada: assim a pilha sai inteira, junta
    const medir = () => {
      ultima.style.minHeight = '';
      const pen = linhas[linhas.length - 2];
      if (empilha() && pen) {
        const faixa = parseFloat(getComputedStyle(ultima).top) - parseFloat(getComputedStyle(pen).top);
        ultima.style.minHeight = `${Math.max(0, pen.offsetHeight - faixa)}px`;
      }
      pedir();
    };
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', medir);
    if (document.fonts) document.fonts.ready.then(medir);
    medir();

    // posição de rolagem em que a linha i está parada na pilha, inteira à vista
    const abrirEm = (i) => {
      const topoLista = lista.getBoundingClientRect().top + scrollY;
      const natural = linhas.slice(0, i).reduce((soma, el) => soma + el.offsetHeight, 0);
      const parada = empilha() ? parseFloat(getComputedStyle(linhas[i]).top) + lift() : (document.getElementById('cab')?.offsetHeight || 72) + 16;
      return Math.round(topoLista + natural - parada);
    };
    // seta para baixo: traz o serviço. Seta para cima: passa para o seguinte; no último, volta ao início da lista
    linhas.forEach((l, i) => l.querySelector('.servico-seta').addEventListener('click', () => {
      const aberta = l.classList.contains('aberta');
      const alvo = !aberta ? abrirEm(i) : (i < linhas.length - 1 ? abrirEm(i + 1) : abrirEm(0));
      window.EN.rolarAte(alvo);
    }));
  }

  /* ---------- Método ---------- */
  const listaEtapas = (site.metodo || {}).etapas || [];
  const etapas = document.querySelector('.etapas');
  // cada etapa é um capítulo: contador, nome grande e, ao lado, frase, texto e formato
  const totalEtapas = String(listaEtapas.length).padStart(2, '0');
  etapas.innerHTML = listaEtapas.map((e, k) => `
    <li class="etapa${k ? '' : ' ativa'}">
      <div class="etapa-titulo">
        <span class="etapa-conta">Etapa <b>0${k + 1}</b> / ${totalEtapas}</span>
        <h3><span>${esc(e.nome)}</span></h3>
      </div>
      <div class="etapa-lado">
        <p class="frase">${esc(e.frase)}</p>
        <p class="txt">${esc(e.texto)}</p>
        <p class="formato">Formato · <b>${esc(e.formato)}</b></p>
      </div>
    </li>`).join('');
  // régua do pé: um trecho por etapa
  const regua = document.querySelector('.metodo-regua');
  regua.innerHTML = listaEtapas.map((e, k) => `<button type="button" tabindex="-1" data-etapa="${k}"${k ? '' : ' class="ativa"'}>0${k + 1}<b> ${esc(e.nome)}</b></button>`).join('');

  /* ---------- Sobre ---------- */
  const links = [['Instagram', c.instagram], ['Behance', c.behance], ['LinkedIn', c.linkedin]].filter(([, v]) => v);
  document.querySelector('.sobre-links').innerHTML = links.map(([t, v]) => `<a class="link-seta" href="${esc(v)}" target="_blank" rel="noopener">${t} <span><svg class="ico-seta" aria-hidden="true"><use href="#seta"/></svg></span></a>`).join('');

  /* ---------- Depoimentos ---------- */
  // para o público, só aparecem com "Mostrar no site" ligado no painel (os atuais são de exemplo);
  // no computador e no link de prévia da equipe (?previa=1) aparecem sempre
  const deps = (site.depoimentos || {}).itens || [];
  if (!deps.length || ((site.depoimentos || {}).mostrar !== true && !window.EN_I18N.previa)) document.getElementById('depoimentos').remove();
  else {
    const iniciais = (n) => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
    const trilho = document.querySelector('.deps');
    trilho.innerHTML = deps.map((d) => `
      <figure class="dep">
        <blockquote>“${esc(d.texto)}”</blockquote>
        <figcaption class="dep-autor">
          <span class="dep-av">${d.foto ? `<img src="${esc(url(d.foto))}" alt="" loading="lazy" decoding="async" draggable="false">` : esc(iniciais(d.nome))}</span>
          <span><b>${esc(d.nome)}</b><small>${esc(d.cargo || '')}</small></span>
        </figcaption>
      </figure>`).join('');
    carrossel(trilho);
  }

  /* ---------- FAQ ---------- */
  const lista = document.querySelector('.faq-lista');
  lista.innerHTML = ((site.faq || {}).itens || []).map((q, k) => `
    <div class="pergunta">
      <button type="button" aria-expanded="false" aria-controls="resp-${k}" id="perg-${k}">${esc(q.pergunta)}<i class="chev" aria-hidden="true"></i></button>
      <div class="resp" id="resp-${k}" role="region" aria-labelledby="perg-${k}"><div><p>${esc(q.resposta)}</p></div></div>
    </div>`).join('');
  lista.querySelectorAll('.pergunta button').forEach((b) => b.addEventListener('click', () => {
    const item = b.parentElement;
    const abre = !item.classList.contains('aberto');
    if (abre) {
      // a resposta aberta acima vai fechar: o item sobe esse tanto
      const acima = [...lista.querySelectorAll('.pergunta.aberto')].filter((o) => o.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING);
      window.EN.mostrarAberto(item, item.querySelector('.resp'), acima.reduce((t, o) => t + o.querySelector('.resp').getBoundingClientRect().height, 0));
    }
    lista.querySelectorAll('.pergunta.aberto').forEach((o) => { o.classList.remove('aberto'); o.querySelector('button').setAttribute('aria-expanded', 'false'); });
    item.classList.toggle('aberto', abre);
    b.setAttribute('aria-expanded', String(abre));
  }));

  // inglês: troca o texto fixo que veio do HTML e dos modelos acima
  traduzir(document);

  // endereço com seção (#faq): desce até ela quando a página abre. Fica antes do aviso de pronto,
  // porque sem a tela de abertura (vindo de outra página) o 'carregou' sai na mesma hora
  document.addEventListener('carregou', () => {
    if (location.hash) { const alvo = document.querySelector(location.hash); if (alvo) setTimeout(() => alvo.scrollIntoView(), 50); }
  });

  /* ---------- Pronto: espera o primeiro quadro do símbolo 3D (até 4 s) e libera o carregamento ---------- */
  await Promise.race([
    new Promise((r) => (window.__logo3d ? r() : document.addEventListener('logo3d', r, { once: true }))),
    new Promise((r) => setTimeout(r, 4000)),
  ]);
  window.__conteudoPronto && window.__conteudoPronto();
  observarRevelar();

  // Botão flutuante: aparece depois do topo e some no rodapé (que já tem o convite)
  const flut = document.querySelector('.cta-flutuante');
  const hero = document.getElementById('inicio');
  const posicionar = () => {
    const passouTopo = hero.getBoundingClientRect().bottom < innerHeight * 0.35;
    const rod = document.querySelector('.rodape');
    const noRodape = rod && rod.getBoundingClientRect().top < innerHeight;
    // o palco das etapas ocupa a tela toda: o botão sai da frente enquanto ele está preso
    const rm = document.querySelector('.metodo-rolo');
    const r = rm && rm.getBoundingClientRect();
    const noMetodo = r && r.top <= innerHeight * 0.2 && r.bottom >= innerHeight * 0.8;
    flut.classList.toggle('visivel', passouTopo && !noRodape && !noMetodo);
  };
  addEventListener('scroll', posicionar, { passive: true }); posicionar();

  // Etapas do método: o painel fica preso enquanto a seção rola;
  // a rolagem vira um valor de 0 a 2 que troca o texto e muda a forma dos anéis
  const rolo = document.querySelector('.metodo-rolo');
  const itensEtapa = [...etapas.children];
  const itensRegua = [...regua.children];
  const aneis = window.EN_aneis ? window.EN_aneis(document.querySelector('.aneis')) : null;
  const total = Math.max(1, itensEtapa.length - 1);
  // trechos da rolagem: parado, troca, parado, troca, parado
  const PARADA = 0.36; // fração de cada trecho em que a etapa fica parada
  const deRolagem = (p) => {
    const tam = 1 / (total + 1); // cada etapa ocupa um pedaço igual
    let v = 0;
    for (let k = 0; k < total; k++) {
      const ini = tam * (k + 0.5) + tam * PARADA / 2, fim = tam * (k + 1.5) - tam * PARADA / 2;
      v += Math.min(1, Math.max(0, (p - ini) / (fim - ini)));
    }
    return v;
  };
  const centroDa = (k) => (k + 0.5) / (total + 1); // p em que a etapa k está no meio da parada
  let etapaAtual = -1;
  const avancar = () => {
    const r = rolo.getBoundingClientRect();
    const curso = Math.max(1, r.height - innerHeight);
    const p = Math.min(1, Math.max(0, -r.top / curso));
    const v = deRolagem(p);
    if (aneis) aneis.ir(v);
    const atual = Math.round(v);
    // cada trecho da régua enche enquanto a rolagem passa pela etapa dele
    itensRegua.forEach((b, k) => b.style.setProperty('--f', Math.min(1, Math.max(0, p * (total + 1) - k)).toFixed(3)));
    if (atual !== etapaAtual) {
      etapaAtual = atual;
      itensEtapa.forEach((li, k) => { li.classList.toggle('ativa', k === atual); li.classList.toggle('passou', k < atual); });
      itensRegua.forEach((b, k) => b.classList.toggle('ativa', k === atual));
    }
  };
  // clicar num trecho da régua leva até a etapa
  regua.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-etapa]'); if (!b) return;
    const r = rolo.getBoundingClientRect();
    window.EN.rolarAte(r.top + scrollY + centroDa(+b.dataset.etapa) * (r.height - innerHeight));
  });
  addEventListener('scroll', avancar, { passive: true });
  addEventListener('resize', avancar);
  avancar();
  if (aneis) aneis.pular(deRolagem(Math.min(1, Math.max(0, -rolo.getBoundingClientRect().top / Math.max(1, rolo.offsetHeight - innerHeight)))));

})();

/* ---------- Carrossel (projetos e depoimentos) ----------
   · rola de lado com encaixe por card (scroll-snap)
   · mouse: segura e arrasta, com embalo ao soltar · dedo: rolagem nativa
   · setas e teclado (← →) andam um card · a linha mostra o trecho visível */
function carrossel(trilho, { auto = 0 } = {}) {
  const caixa = trilho.closest('.carr');
  const barra = caixa.querySelector('.carr-barra i');
  const setas = caixa.querySelectorAll('.carr-seta');
  const cards = () => [...trilho.children];
  const passo = () => { const c = cards(); return c.length > 1 ? c[1].offsetLeft - c[0].offsetLeft : trilho.clientWidth; };
  const maxX = () => trilho.scrollWidth - trilho.clientWidth;

  function atualizar() {
    const max = maxX();
    caixa.classList.toggle('sem-rolagem', max <= 2);
    const tam = trilho.clientWidth / trilho.scrollWidth;
    const pos = max > 0 ? trilho.scrollLeft / max : 0;
    barra.style.setProperty('--tam', `${tam * 100}%`);
    barra.style.setProperty('--pos', `${pos * (1 - tam) / tam * 100}%`);
    setas[0].disabled = trilho.scrollLeft <= 2;
    setas[1].disabled = trilho.scrollLeft >= max - 2;
  }
  // vai até o card mais perto de x (respeitando os limites)
  const irPara = (x) => {
    const p = passo();
    trilho.scrollTo({ left: Math.max(0, Math.min(maxX(), Math.round(x / p) * p)) });
  };
  setas.forEach((b) => b.addEventListener('click', () => irPara(trilho.scrollLeft + passo() * Number(b.dataset.dir))));
  trilho.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    irPara(trilho.scrollLeft + passo() * (e.key === 'ArrowRight' ? 1 : -1));
  });
  trilho.addEventListener('scroll', atualizar, { passive: true });
  addEventListener('resize', atualizar);
  cards().forEach((c) => c.querySelectorAll('img').forEach((i) => i.addEventListener('load', atualizar)));

  // arrastar com o mouse
  let x0 = 0, s0 = 0, ultX = 0, ultT = 0, vel = 0, ativo = false, moveu = false;
  trilho.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || maxX() <= 2) return;
    ativo = true; moveu = false;
    x0 = ultX = e.clientX; s0 = trilho.scrollLeft; ultT = performance.now(); vel = 0;
  });
  addEventListener('pointermove', (e) => {
    if (!ativo) return;
    const dx = e.clientX - x0;
    if (!moveu) {
      if (Math.abs(dx) < 4) return;
      moveu = true; trilho.classList.add('arrastando');
      try { trilho.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
    }
    const t = performance.now(), dt = Math.max(1, t - ultT);
    vel = vel * 0.6 + ((e.clientX - ultX) / dt) * 0.4; // px por ms, suavizado
    ultX = e.clientX; ultT = t;
    trilho.scrollLeft = s0 - dx;
  });
  const soltar = () => {
    if (!ativo) return;
    ativo = false;
    if (!moveu) return;
    const parado = performance.now() - ultT > 90; // segurou parado: sem embalo
    const embalo = parado ? 0 : Math.max(-1.6, Math.min(1.6, vel)) * 260;
    const alvo = trilho.scrollLeft - embalo;
    trilho.classList.remove('arrastando');
    irPara(alvo);
  };
  addEventListener('pointerup', soltar);
  addEventListener('pointercancel', soltar);
  // não deixa o arraste virar clique nem arrastar a imagem
  trilho.addEventListener('click', (e) => { if (moveu) { e.preventDefault(); e.stopPropagation(); moveu = false; } }, true);
  trilho.addEventListener('dragstart', (e) => e.preventDefault());

  atualizar();
  if (auto) passarSozinho();

  /* passa sozinho, devagar: espera a pessoa ver o primeiro card, anda um card a cada `auto` ms
     e volta ao começo no fim. Para com o mouse em cima e dá um tempo depois que a pessoa mexe. */
  function passarSozinho() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let visivel = false, sobre = false, pausaAte = 0, timer = 0, anim = 0;
    const agendar = (ms) => { clearTimeout(timer); timer = setTimeout(passar, ms); };
    const pausar = (ms) => { pausaAte = Date.now() + ms; cancelAnimationFrame(anim); trilho.classList.remove('arrastando'); };
    function deslizar(alvo, dur) {
      const ini = trilho.scrollLeft, d = alvo - ini, t0 = performance.now();
      if (Math.abs(d) < 2) return;
      trilho.classList.add('arrastando'); // tira o encaixe e a rolagem suave durante a animação
      const curva = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      const quadro = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        trilho.scrollLeft = ini + d * curva(k);
        if (k < 1) anim = requestAnimationFrame(quadro); else trilho.classList.remove('arrastando');
      };
      anim = requestAnimationFrame(quadro);
    }
    function passar() {
      if (!visivel || document.hidden || sobre || ativo || Date.now() < pausaAte) return agendar(1000);
      const max = maxX();
      if (max <= 2) return agendar(auto);
      const p = passo();
      const fim = trilho.scrollLeft >= max - 2;
      deslizar(fim ? 0 : Math.min(max, (Math.round(trilho.scrollLeft / p) + 1) * p), fim ? 1500 : 1100);
      agendar(auto);
    }
    new IntersectionObserver(([en]) => {
      const antes = visivel;
      visivel = en.isIntersecting;
      if (visivel && !antes) agendar(auto); // ao entrar na tela, começa a contar de novo
    }, { threshold: 0.45 }).observe(caixa);
    caixa.addEventListener('mouseenter', () => { sobre = true; });
    caixa.addEventListener('mouseleave', () => { sobre = false; pausaAte = Date.now() + 1500; });
    ['pointerdown', 'touchstart', 'keydown', 'focusin'].forEach((ev) =>
      caixa.addEventListener(ev, () => pausar(9000), { passive: true }));
    // rolagem de lado no trackpad também conta (a rolagem da página para baixo, não)
    caixa.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) pausar(9000); }, { passive: true });
  }
}
