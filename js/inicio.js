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
    <a class="card revelar" data-cursor="Ver projeto" href="projeto.html?p=${encodeURIComponent(p.slug)}" style="transition-delay:${(k % 2) * 90}ms">
      <div class="card-midia"${id && !mp4 ? ` data-vimeo="${id}"` : ''}>
        <img src="${esc(url(p.capa))}" alt="${esc(p.nome)}" loading="lazy" decoding="async">
        ${mp4 ? `<video src="${esc(mp4)}" muted loop playsinline autoplay preload="metadata"></video>` : ''}
        <span class="card-ver">Ver projeto <span class="seta"><svg class="ico-seta" aria-hidden="true"><use href="#seta"/></svg></span></span>
      </div>
      <div class="card-info">
        <div><h3>${esc(p.nome)}</h3><p>${esc(p.resumo || p.frase || '')}</p></div>
        <ul class="tags">${(p.servicos || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>
    </a>`;
  }).join('');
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
  // só aparecem quando "Mostrar no site" estiver ligado no painel (os atuais são fictícios)
  const deps = (site.depoimentos || {}).itens || [];
  if (!deps.length || (site.depoimentos || {}).mostrar !== true) document.getElementById('depoimentos').remove();
  else {
    const iniciais = (n) => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
    document.querySelector('.deps').innerHTML = deps.map((d, k) => `
      <figure class="dep revelar" style="transition-delay:${k * 90}ms">
        <blockquote>“${esc(d.texto)}”</blockquote>
        <figcaption class="dep-autor">
          <span class="dep-av">${d.foto ? `<img src="${esc(url(d.foto))}" alt="">` : esc(iniciais(d.nome))}</span>
          <span><b>${esc(d.nome)}</b><small>${esc(d.cargo || '')}</small></span>
        </figcaption>
      </figure>`).join('');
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
