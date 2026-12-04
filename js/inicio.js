/* Edson Naves © — página inicial */
(async function () {
  'use strict';
  const { esc, url, preencher, linkWhats, observarRevelar, iniciar, t, traduzir, idioma } = window.EN;
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let site, projetos;
  try { ({ site, projetos } = await iniciar()); }
  catch (e) { console.error(e); window.__conteudoPronto && window.__conteudoPronto(); return; }
  const c = site.contato || {};

  preencher(site);

  /* ---------- Marcas atendidas (faixa contínua) ---------- */
  const nomes = ((site.clientes || {}).nomes || []).filter(Boolean);
  const faixa = document.querySelector('.clientes-faixa .trilho');
  if (!nomes.length) document.querySelector('.clientes').remove();
  else {
    const grupo = `<div class="grupo">${nomes.map((n) => `<span>${esc(n)}</span>`).join('')}</div>`;
    faixa.innerHTML = grupo + grupo.replace('class="grupo"', 'class="grupo" aria-hidden="true"');
  }

  /* ---------- Projetos: motion rodando em cada card ---------- */
  const cards = document.querySelector('.cards');
  const vimeo = (id) => `https://player.vimeo.com/video/${id}?background=1&autoplay=1&loop=1&muted=1&dnt=1&quality=720p`;
  cards.innerHTML = projetos.map((p, k) => {
    const id = String(p.video_vimeo || '').replace(/\D/g, '');
    const mp4 = /\.(mp4|webm)$/i.test(p.video_card || '') ? url(p.video_card) : '';
    return `
    <a class="card" data-cursor="Ver projeto" href="projeto.html?p=${encodeURIComponent(p.slug)}">
      <div class="card-midia"${id && !mp4 ? ` data-vimeo="${id}"` : ''}>
        <img src="${esc(url(p.capa))}" alt="${esc(p.nome)}" loading="lazy" decoding="async">
        ${mp4 ? `<video src="${esc(mp4)}" muted loop playsinline autoplay preload="metadata"></video>` : ''}
        <span class="card-ver">Ver projeto <span class="seta"><svg class="ico-seta" aria-hidden="true"><use href="#seta"/></svg></span></span>
      </div>
      <div class="card-info">
        <div><h3>${esc(p.nome)}</h3>${p.tipo ? `<small class="card-tipo">${esc(p.tipo)}</small>` : ''}</div>
        <ul class="tags">${(p.servicos || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>
    </a>`;
  }).join('') + emBreve(Number((site.projetos || {}).em_breve) || 0);
  carrossel(cards, { auto: 5500 });
  // O vídeo do Vimeo só entra quando o card aparece na tela (e sai quando some)
  if (!reduzir) {
    const obsVideo = new IntersectionObserver((ents) => ents.forEach((en) => {
      const m = en.target;
      if (en.isIntersecting && !m.querySelector('iframe')) {
        const f = document.createElement('iframe');
        f.src = vimeo(m.dataset.vimeo); f.title = ''; f.tabIndex = -1;
        f.allow = 'autoplay; fullscreen; picture-in-picture';
        m.insertBefore(f, m.querySelector('.card-ver'));
      }
    }), { rootMargin: '200px 0px' });
    // Só mostra o vídeo quando o player avisa que está tocando (se o Vimeo falhar, a capa continua)
    addEventListener('message', (e) => {
      if (!/^https:\/\/player\.vimeo\.com$/.test(e.origin)) return;
      let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      const f = [...cards.querySelectorAll('iframe')].find((x) => x.contentWindow === e.source);
      if (!f || !d) return;
      if (d.event === 'ready') f.contentWindow.postMessage(JSON.stringify({ method: 'addEventListener', value: 'playProgress' }), e.origin);
      if (d.event === 'playProgress') f.parentElement.classList.add('tocando');
    });
    cards.querySelectorAll('[data-vimeo]').forEach((m) => obsVideo.observe(m));
  }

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

  /* ---------- Serviços (acordeão, o primeiro aberto) ---------- */
  const servicos = document.querySelector('.servicos');
  servicos.innerHTML = ((site.servicos || {}).itens || []).map((s, k) => `
    <article class="servico revelar${k === 0 ? ' aberto' : ''}">
      <button type="button" class="servico-topo" aria-expanded="${k === 0}" aria-controls="serv-${k}">
        <span class="n">0${k + 1}</span>
        <h3>${esc(s.nome)}</h3>
        <i class="mais" aria-hidden="true"></i>
      </button>
      <div class="servico-corpo" id="serv-${k}"><div><div class="servico-grade">
        <div class="desc"><strong>${esc(s.frase)}</strong><p>${esc(s.texto)}</p></div>
        <div class="entregas"><small class="meta">O que você recebe</small>
          <ul>${(s.entregas || []).map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>
      </div></div></div>
    </article>`).join('');
  servicos.querySelectorAll('.servico-topo').forEach((b) => b.addEventListener('click', () => {
    const item = b.parentElement, abre = !item.classList.contains('aberto');
    item.classList.toggle('aberto', abre);
    b.setAttribute('aria-expanded', String(abre));
  }));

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
  // no ar, só aparecem com "Mostrar no site" ligado no painel (os atuais são fictícios);
  // no computador (localhost) aparecem sempre, para conferir o layout
  const deps = (site.depoimentos || {}).itens || [];
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (!deps.length || ((site.depoimentos || {}).mostrar !== true && !local)) document.getElementById('depoimentos').remove();
  else {
    const iniciais = (n) => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
    const trilho = document.querySelector('.deps');
    trilho.innerHTML = deps.map((d) => `
      <figure class="dep">
        <blockquote>“${esc(d.texto)}”</blockquote>
        <figcaption class="dep-autor">
          <span class="dep-av">${d.foto ? `<img src="${esc(url(d.foto))}" alt="" draggable="false">` : esc(iniciais(d.nome))}</span>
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
    lista.querySelectorAll('.pergunta.aberto').forEach((o) => { o.classList.remove('aberto'); o.querySelector('button').setAttribute('aria-expanded', 'false'); });
    item.classList.toggle('aberto', abre);
    b.setAttribute('aria-expanded', String(abre));
  }));

  /* ---------- Contatos diretos (orçamento) ---------- */
  const zap = linkWhats(c.whatsapp, t('Olá, Edson! Vim pelo site.'));
  const contatos = [
    zap && ['WhatsApp', c.whatsapp, zap],
    c.email && ['E-mail', c.email, 'mailto:' + c.email],
    c.instagram && ['Instagram', '@' + (c.instagram.replace(/\/+$/, '').split('/').pop() || ''), c.instagram],
  ].filter(Boolean);
  document.querySelector('.orc-contatos').innerHTML = contatos.map(([rot, txt, href]) => `
    <a href="${esc(href)}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}><small class="meta">${rot}</small><span>${esc(txt)} <svg class="ico-seta" aria-hidden="true"><use href="#seta"/></svg></span></a>`).join('');

  /* ---------- Formulário de orçamento ---------- */
  const form = document.getElementById('form-orcamento');
  const aviso = form.querySelector('.form-aviso');
  const rotuloEnvio = form.querySelector('.rotulo-envio');
  if (c.web3forms_chave) rotuloEnvio.textContent = t('Enviar pedido');
  else if (c.whatsapp) rotuloEnvio.textContent = t('Enviar pelo WhatsApp');
  else if (c.email) rotuloEnvio.textContent = t('Enviar por e-mail');

  const tel = form.elements.whatsapp;
  // máscara brasileira só no português; em inglês o número fica livre (+ código do país)
  if (idioma !== 'en') tel.addEventListener('input', () => {
    const d = tel.value.replace(/\D/g, '').slice(0, 11);
    tel.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`
      : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
  });
  form.addEventListener('input', (e) => { const campo = e.target.closest('.campo'); if (campo) campo.classList.remove('erro'); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    aviso.className = 'form-aviso'; aviso.textContent = '';
    const fe = form.elements;
    const marcar = (el) => { el.closest('.campo').classList.add('erro'); return el; };
    const erros = [];
    if (!fe.nome.value.trim()) erros.push(marcar(fe.nome));
    if (!fe.marca.value.trim()) erros.push(marcar(fe.marca));
    if (fe.whatsapp.value.replace(/\D/g, '').length < 10) erros.push(marcar(fe.whatsapp));
    if (fe.email.value && !fe.email.checkValidity()) erros.push(marcar(fe.email));
    const servicos = [...form.querySelectorAll('input[name="servicos"]:checked')].map((x) => x.value);
    if (!servicos.length) erros.push(marcar(form.querySelector('input[name="servicos"]')));
    if (erros.length) {
      aviso.className = 'form-aviso erro';
      aviso.textContent = t('Confira os campos marcados.');
      if (erros[0].type !== 'checkbox') erros[0].focus();
      return;
    }
    const val = (n) => (form.querySelector(`input[name="${n}"]:checked`) || {}).value || '';
    const mensagem = [
      t('Olá, Edson! Vim pelo site e quero solicitar um orçamento.'), '',
      `${t('Nome')}: ${fe.nome.value.trim()}`,
      `${t('Marca/empresa')}: ${fe.marca.value.trim()}`,
      `WhatsApp: ${fe.whatsapp.value.trim()}`,
      fe.email.value && `${t('E-mail')}: ${fe.email.value.trim()}`,
      `${t('Preciso de')}: ${servicos.join(', ')}`,
      val('momento') && `${t('Momento')}: ${val('momento')}`,
      val('inicio') && `${t('Quero começar')}: ${val('inicio')}`,
      fe.mensagem.value.trim() && `\n${t('Sobre o negócio')}: ${fe.mensagem.value.trim()}`,
    ].filter(Boolean).join('\n');

    if (c.web3forms_chave) {
      const botao = form.querySelector('button[type="submit"]');
      botao.disabled = true; rotuloEnvio.textContent = t('Enviando…');
      try {
        const r = await fetch('https://api.web3forms.com/submit', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ access_key: c.web3forms_chave, subject: `${t('Pedido de orçamento')}: ${fe.marca.value.trim()}`, from_name: 'Site Edson Naves', replyto: fe.email.value || undefined, message: mensagem }),
        });
        const d = await r.json();
        if (!d.success) throw new Error(d.message);
        form.reset();
        aviso.className = 'form-aviso ok';
        aviso.textContent = t('Recebi seu pedido. Respondo em breve com os próximos passos.');
      } catch (err) {
        aviso.className = 'form-aviso erro';
        aviso.textContent = t('Não consegui enviar agora. Tente de novo em instantes') + (c.whatsapp ? t(' ou me chame no WhatsApp.') : '.');
      } finally { botao.disabled = false; rotuloEnvio.textContent = t('Enviar pedido'); }
      return;
    }
    if (c.whatsapp) {
      window.open(linkWhats(c.whatsapp, mensagem), '_blank', 'noopener');
      aviso.className = 'form-aviso ok';
      aviso.textContent = t('Abrimos o WhatsApp com sua mensagem pronta. É só enviar.');
      return;
    }
    if (c.email) {
      location.href = `mailto:${c.email}?subject=${encodeURIComponent(t('Pedido de orçamento') + ': ' + fe.marca.value.trim())}&body=${encodeURIComponent(mensagem)}`;
      return;
    }
    aviso.className = 'form-aviso erro';
    aviso.textContent = t('O canal de envio ainda não foi configurado. Cadastre o WhatsApp ou o e-mail no painel do site.');
  });

  // inglês: troca o texto fixo que veio do HTML e dos modelos acima
  traduzir(document);

  /* ---------- Pronto: espera o primeiro quadro do símbolo 3D (até 4 s) e libera o carregamento ---------- */
  await Promise.race([
    new Promise((r) => (window.__logo3d ? r() : document.addEventListener('logo3d', r, { once: true }))),
    new Promise((r) => setTimeout(r, 4000)),
  ]);
  window.__conteudoPronto && window.__conteudoPronto();
  observarRevelar();

  // Botão flutuante: aparece depois do topo e some perto do formulário
  const flut = document.querySelector('.cta-flutuante');
  const orc = document.getElementById('orcamento');
  const hero = document.getElementById('inicio');
  const posicionar = () => {
    const passouTopo = hero.getBoundingClientRect().bottom < innerHeight * 0.35;
    const pertoForm = orc.getBoundingClientRect().top < innerHeight * 0.9;
    const rod = document.querySelector('.rodape');
    const noRodape = rod && rod.getBoundingClientRect().top < innerHeight;
    // o palco das etapas ocupa a tela toda: o botão sai da frente enquanto ele está preso
    const rm = document.querySelector('.metodo-rolo');
    const r = rm && rm.getBoundingClientRect();
    const noMetodo = r && r.top <= innerHeight * 0.2 && r.bottom >= innerHeight * 0.8;
    flut.classList.toggle('visivel', passouTopo && !pertoForm && !noRodape && !noMetodo);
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

  document.addEventListener('carregou', () => {
    if (location.hash) { const alvo = document.querySelector(location.hash); if (alvo) setTimeout(() => alvo.scrollIntoView(), 50); }
  });
})();

/* ---------- Cards "Em breve" no fim dos projetos ----------
   lugar reservado para os próximos (quantidade em "projetos.em_breve" no painel; 0 = nenhum) */
function emBreve(n) {
  return Array.from({ length: Math.max(0, Math.min(6, n)) }, () => `
    <div class="card card-breve">
      <div class="card-midia">
        <span class="breve-selo">Em breve</span>
        <svg viewBox="0 0 507 422" aria-hidden="true" vector-effect="non-scaling-stroke"><use href="#simbolo"/></svg>
      </div>
      <div class="card-info"><div><h3>Próximo projeto</h3><small class="card-tipo">Em construção</small></div></div>
    </div>`).join('');
}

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
