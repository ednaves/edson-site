/* Edson Naves © — funções comuns às páginas */
(function () {
  'use strict';

  const raiz = document.body.dataset.raiz || '';
  const I = window.EN_I18N;
  const t = I.t;
  const versao = Date.now().toString(36);

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const pegar = (obj, caminho) => caminho.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

  const url = (c) => {
    if (!c) return '';
    if (/^(https?:)?\/\//.test(c) || c.startsWith('data:')) return c;
    return raiz + c.replace(/^\//, '');
  };

  /* Texto com *trecho em cinza* (a segunda voz da marca).
     modo 'palavras': cada palavra vira <span class="p"> para acender ao rolar */
  function titulo(str, opcoes = {}) {
    const { modo = 'simples' } = opcoes;
    if (!str) return '';
    let html = '';
    String(str).split('*').forEach((trecho, k) => {
      if (!trecho) return;
      const cinza = k % 2 === 1;
      let miolo = trecho.split(/(\s+)/).map((w) => {
        if (!w) return '';
        if (/^\s+$/.test(w)) return /\n/.test(w) ? '<br>' : ' ';
        return modo === 'palavras' ? `<span class="p">${esc(w)}</span>` : esc(w);
      }).join('');
      html += cinza ? `<em>${miolo}</em>` : miolo;
    });
    return html;
  }

  /* Cidade com a setinha do site deitada para a direita: "Goiânia → Worldwide" */
  const cidade = (txt) => esc(txt).replace(/\s*(→|-&gt;)\s*/g,
    ' <svg class="ico-seta ico-lado" aria-hidden="true"><use href="#seta"/></svg> ');

  const paragrafos = (txt) => String(txt || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');

  async function json(caminho) {
    // o <head> da página já começou a baixar o conteúdo; se não deu certo, busca de novo aqui
    const cedo = window.EN_DADOS && window.EN_DADOS[caminho];
    if (cedo) delete window.EN_DADOS[caminho];
    const r = (cedo && await cedo) || await fetch(url(caminho) + '?v=' + versao, { cache: 'no-store' });
    if (!r.ok) throw new Error('Falha ao carregar ' + caminho);
    return r.json();
  }

  /* Preenche [data-campo], [data-titulo], [data-src], [data-href], [data-paragrafos] */
  function preencher(dados, escopo = document) {
    escopo.querySelectorAll('[data-campo]').forEach((el) => { el.textContent = pegar(dados, el.dataset.campo) || ''; });
    escopo.querySelectorAll('[data-titulo]').forEach((el) => {
      el.innerHTML = titulo(pegar(dados, el.dataset.titulo), { modo: el.hasAttribute('data-palavras') ? 'palavras' : 'simples' });
    });
    escopo.querySelectorAll('[data-src]').forEach((el) => { const v = pegar(dados, el.dataset.src); if (v) el.src = url(v); });
    escopo.querySelectorAll('[data-href]').forEach((el) => {
      const v = pegar(dados, el.dataset.href);
      if (v) el.href = v; else el.hidden = true;
    });
    escopo.querySelectorAll('[data-cidade]').forEach((el) => { el.innerHTML = cidade(pegar(dados, 'contato.cidade')); });
    escopo.querySelectorAll('[data-paragrafos]').forEach((el) => { el.innerHTML = paragrafos(pegar(dados, el.dataset.paragrafos)); });
  }

  /* ---------- Contato ---------- */
  const soDigitos = (s) => String(s || '').replace(/\D/g, '');
  function linkWhats(numero, msg) {
    let n = soDigitos(numero);
    if (!n) return '';
    if (n.length <= 11) n = '55' + n;
    return 'https://wa.me/' + n + (msg ? '?text=' + encodeURIComponent(msg) : '');
  }

  /* ---------- Relógio de Goiânia ---------- */
  const fmtHora = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  function relogio(el) {
    const tique = () => { el.textContent = fmtHora.format(new Date()) + ' BRT'; };
    tique(); setInterval(tique, 1000);
  }

  /* ---------- Cabeçalho, menu e rodapé ---------- */
  const NAV = [['Projetos', 'projetos'], ['Serviços', 'servicos'], ['Método', 'metodo'], ['Sobre', 'sobre'], ['Contato', 'orcamento']];
  // Projetos e Orçamento têm página própria; o resto são seções da página inicial
  const PAGINAS = { projetos: 'projetos.html', orcamento: 'orcamento.html' };
  const linkSecao = (id, home) => (PAGINAS[id] ? raiz + PAGINAS[id] : (home ? '#' + id : raiz + 'index.html#' + id));

  /* ---------- Chaves de idioma (PT / EN) e de tema (escuro / claro) ----------
     aparecem no cabeçalho (computador) e dentro do menu (celular) */
  function ajustes() {
    const id = I.idioma;
    return `
      <div class="ajustes">
        <div class="idiomas" role="group" aria-label="Idioma">
          <button type="button" data-idioma="pt" aria-pressed="${id === 'pt'}" lang="pt-BR">PT</button><span aria-hidden="true">/</span><button type="button" data-idioma="en" aria-pressed="${id === 'en'}" lang="en">EN</button>
        </div>
        <button type="button" class="chave-tema" role="switch" aria-checked="${I.temaAtual() === 'claro'}" aria-label="Tema claro" title="Tema claro"><i>
          <svg class="ico-lua" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7z"/></svg>
          <svg class="ico-sol" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.4"/><path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6M4.8 4.8l1.8 1.8M17.4 17.4l1.8 1.8M4.8 19.2l1.8-1.8M17.4 6.6l1.8-1.8"/></svg>
        </i></button>
      </div>`;
  }
  // menu de tela cheia do celular: as mesmas chaves do computador (PT / EN e a chave de tema),
  // maiores, com rótulo e com o nome do tema escrito ao lado, para ninguém precisar adivinhar
  function ajustesMovel() {
    const id = I.idioma, claro = I.temaAtual() === 'claro';
    return `
      <div class="ajustes-movel">
        <div class="aj-bloco">
          <span class="aj-rotulo">Idioma</span>
          <div class="aj-idiomas" role="group" aria-label="Idioma">
            <button type="button" data-idioma="pt" aria-pressed="${id === 'pt'}" lang="pt-BR">PT</button><span aria-hidden="true">/</span><button type="button" data-idioma="en" aria-pressed="${id === 'en'}" lang="en">EN</button>
          </div>
        </div>
        <div class="aj-bloco">
          <span class="aj-rotulo">Tema</span>
          <button type="button" class="aj-tema" role="switch" aria-checked="${claro}" aria-label="Tema claro">
            <span class="aj-tema-nome">${claro ? 'Claro' : 'Escuro'}</span>
            <span class="chave" aria-hidden="true"><i><svg class="ico-lua" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7z"/></svg><svg class="ico-sol" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.4"/><path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6M4.8 4.8l1.8 1.8M17.4 17.4l1.8 1.8M4.8 19.2l1.8-1.8M17.4 6.6l1.8-1.8"/></svg></i></span>
          </button>
        </div>
      </div>`;
  }
  function ligarAjustes() {
    document.querySelectorAll('[data-idioma]').forEach((b) => b.addEventListener('click', () => I.trocarIdioma(b.dataset.idioma)));
    const chaves = document.querySelectorAll('.chave-tema');
    const temaMovel = document.querySelectorAll('.aj-tema');
    const marcar = () => {
      const claro = I.temaAtual() === 'claro';
      chaves.forEach((c) => c.setAttribute('aria-checked', String(claro)));
      temaMovel.forEach((b) => {
        b.setAttribute('aria-checked', String(claro));
        b.querySelector('.aj-tema-nome').textContent = t(claro ? 'Claro' : 'Escuro');
      });
    };
    chaves.forEach((c) => c.addEventListener('click', () => { I.trocarTema(I.temaAtual() === 'claro' ? 'escuro' : 'claro'); }));
    temaMovel.forEach((b) => b.addEventListener('click', () => { I.trocarTema(I.temaAtual() === 'claro' ? 'escuro' : 'claro'); }));
    addEventListener('tema', marcar);
  }

  function montarCabecalho(site) {
    const home = document.body.dataset.pagina === 'inicio';
    const href = (id) => linkSecao(id, home);
    const c = site.contato || {};
    document.getElementById('topo-cabecalho').outerHTML = `
      <header class="cab" id="cab">
        <a class="cab-logo" href="${home ? '#inicio' : raiz + 'index.html'}" aria-label="Edson Naves, início">
          <svg viewBox="0 0 1009 96" fill="currentColor" aria-hidden="true"><use href="#logo"/></svg>
        </a>
        <a class="cab-simb" href="${home ? '#inicio' : raiz + 'index.html'}" aria-label="Edson Naves, início">
          <svg viewBox="0 0 507 422" fill="currentColor" aria-hidden="true"><use href="#simbolo"/></svg>
        </a>
        <div class="cab-dir">
          ${ajustes()}
          <div class="cab-menu-caixa">
            <button class="cab-menu" type="button" aria-expanded="false" aria-controls="cab-lista"><span class="cab-menu-ico" aria-hidden="true"><i></i><i></i></span><span class="cab-menu-txt">Menu</span></button>
            <nav class="cab-lista" id="cab-lista" aria-label="Principal">
              ${NAV.map(([n, id], k) => `<a href="${href(id)}" data-sec="${id}" style="--k:${k}">${n}<span>0${k + 1}</span></a>`).join('')}
            </nav>
          </div>
        </div>
      </header>
      <div class="menu-movel" id="menu-movel">
        <nav aria-label="Menu">
          ${NAV.map(([n, id], k) => `<a href="${href(id)}">${n}<span>0${k + 1}</span></a>`).join('')}
        </nav>
        ${ajustesMovel()}
      </div>`;

    const cab = document.getElementById('cab');
    const botao = cab.querySelector('.cab-menu');
    const txt = botao.querySelector('.cab-menu-txt');
    const caixa = cab.querySelector('.cab-menu-caixa');
    // computador: lista que abre ao passar o mouse ou clicar · celular: menu de tela cheia
    const telaCheia = matchMedia('(max-width:900px)');
    const comMouse = matchMedia('(hover:hover) and (pointer:fine)');
    const estado = (aberto) => {
      botao.setAttribute('aria-expanded', String(aberto));
      botao.setAttribute('aria-controls', telaCheia.matches ? 'menu-movel' : 'cab-lista');
      botao.classList.toggle('aberto', aberto);
      txt.textContent = aberto && telaCheia.matches ? t('Fechar') : 'Menu';
    };
    let espera = 0;
    const abrirLista = () => { clearTimeout(espera); caixa.classList.add('aberta'); estado(true); };
    const fecharLista = (logo) => {
      clearTimeout(espera);
      espera = setTimeout(() => { caixa.classList.remove('aberta'); estado(false); }, logo ? 0 : 220);
    };
    const fechar = () => { document.body.classList.remove('menu-aberto'); fecharLista(true); };
    ligarAjustes();
    botao.addEventListener('click', () => {
      if (telaCheia.matches) {
        const abre = !document.body.classList.contains('menu-aberto');
        document.body.classList.toggle('menu-aberto', abre);
        cab.classList.remove('escondido');
        estado(abre);
      } else if (caixa.classList.contains('aberta') && !comMouse.matches) fecharLista(true);
      else abrirLista();
    });
    caixa.addEventListener('mouseenter', () => { if (comMouse.matches && !telaCheia.matches) abrirLista(); });
    caixa.addEventListener('mouseleave', () => { if (comMouse.matches && !telaCheia.matches) fecharLista(); });
    caixa.addEventListener('focusout', (e) => { if (!caixa.contains(e.relatedTarget)) fecharLista(true); });
    document.addEventListener('pointerdown', (e) => { if (!caixa.contains(e.target)) fecharLista(true); });
    telaCheia.addEventListener('change', fechar);
    document.querySelectorAll('#menu-movel a, #cab-lista a').forEach((a) => a.addEventListener('click', fechar));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') { fechar(); } });

    // Esconde ao rolar para baixo, mostra ao subir
    let ultimo = scrollY;
    addEventListener('scroll', () => {
      const y = scrollY;
      if (document.body.classList.contains('menu-aberto')) return;
      cab.classList.toggle('rolado', y > 40);
      if (y > 300 && y > ultimo + 4 && !document.documentElement.classList.contains('pilha-servicos')) { cab.classList.add('escondido'); fecharLista(true); }
      else if (y < ultimo - 4 || y < 300) cab.classList.remove('escondido');
      ultimo = y;
    }, { passive: true });

    // Página própria (Projetos, Orçamento): o link dela fica aceso no cabeçalho
    const pagina = document.body.dataset.pagina;
    cab.querySelectorAll('.cab-lista a').forEach((l) => l.classList.toggle('ativo', Boolean(PAGINAS[l.dataset.sec]) && l.dataset.sec === pagina));

    // Link ativo conforme a seção visível
    if (home) {
      const links = cab.querySelectorAll('.cab-lista a');
      const obs = new IntersectionObserver((ents) => {
        ents.forEach((en) => {
          if (!en.isIntersecting) return;
          links.forEach((l) => {
            const eh = l.dataset.sec === en.target.id;
            l.classList.toggle('ativo', eh);
            if (!eh) l.classList.remove('clicado');
          });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      NAV.forEach(([, id]) => { const s = document.getElementById(id); if (s) obs.observe(s); });
      // o laranja aparece só no link clicado (e sai quando a pessoa rola para outra seção)
      links.forEach((l) => l.addEventListener('click', () => {
        links.forEach((o) => o.classList.toggle('clicado', o === l));
      }));
    }
  }

  function montarRodape(site) {
    const c = site.contato || {};
    const home = document.body.dataset.pagina === 'inicio';
    const href = (id) => linkSecao(id, home);
    const zap = linkWhats(c.whatsapp, t('Olá, Edson! Vim pelo site.'));
    const comDepoimentos = (site.depoimentos || {}).mostrar === true || I.previa;
    const navegar = [['Projetos', 'projetos'], ['Serviços', 'servicos'], ['Método', 'metodo'], ['Sobre', 'sobre'], ['Depoimentos', 'depoimentos'], ['Dúvidas', 'faq']]
      .filter(([, id]) => id !== 'depoimentos' || comDepoimentos);
    const contato = [
      zap && `<a href="${zap}" target="_blank" rel="noopener">WhatsApp</a>`,
      c.email && `<a href="mailto:${esc(c.email)}">E-mail</a>`,
      `<a href="${href('orcamento')}">Orçamento</a>`,
    ].filter(Boolean).join('');
    const redes = [
      c.instagram && `<a href="${esc(c.instagram)}" target="_blank" rel="noopener">Instagram</a>`,
      c.behance && `<a href="${esc(c.behance)}" target="_blank" rel="noopener">Behance</a>`,
      c.linkedin && `<a href="${esc(c.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>`,
    ].filter(Boolean).join('');
    document.getElementById('rodape').outerHTML = `
      <footer class="rodape">
        <div class="moldura rod-topo">
          <div class="rod-chamada">
            <h3>Pronto para construir uma marca que sustenta o que promete?</h3>
            ${document.body.dataset.pagina === 'orcamento' ? '' : `<a class="btn principal" href="${href('orcamento')}">Solicitar orçamento <span class="seta"><svg class="ico-seta" aria-hidden="true"><use href="#seta"/></svg></span></a>`}
          </div>
          <div class="rod-cols">
            <div class="rod-col"><small class="meta">Navegar</small>${navegar.map(([t, id]) => `<a href="${href(id)}">${t}</a>`).join('')}</div>
            <div class="rod-col"><small class="meta">Contato</small>${contato}</div>
            <div class="rod-col"><small class="meta">Redes</small>${redes}</div>
          </div>
        </div>
        <div class="moldura rod-base meta">
          <span>© ${new Date().getFullYear()} Edson Naves</span>
          <span>${cidade(c.cidade || 'Goiânia → Worldwide')}</span>
          <span data-relogio></span>
          <a href="${raiz}privacidade.html">Política de privacidade</a>
          <a href="#" data-topo>Voltar ao topo ↑</a>
        </div>
        <div class="moldura rod-logo" aria-hidden="true"><svg viewBox="0 0 1009 96" fill="currentColor"><use href="#logo"/></svg></div>
      </footer>`;
  }

  /* ---------- Rolagem suave até a seção (menu, botões e links internos) ---------- */
  const reduzirMov = matchMedia('(prefers-reduced-motion: reduce)');
  const curva = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let rolando = 0;
  function rolarAte(alvoY, extra = 0) {
    // extra: quanto a página ainda vai crescer (um item abrindo), para não parar antes do fim
    const max = document.documentElement.scrollHeight - innerHeight + extra;
    const destino = Math.max(0, Math.min(max, alvoY));
    const inicio = scrollY, dist = destino - inicio;
    cancelAnimationFrame(rolando);
    if (reduzirMov.matches || Math.abs(dist) < 2) { scrollTo(0, destino); return; }
    const dur = Math.min(1500, Math.max(650, Math.abs(dist) * 0.32));
    const t0 = performance.now();
    document.documentElement.style.scrollBehavior = 'auto';
    const passo = (agora) => {
      const t = Math.min(1, (agora - t0) / dur);
      scrollTo(0, inicio + dist * curva(t));
      if (t < 1) rolando = requestAnimationFrame(passo);
      else document.documentElement.style.scrollBehavior = '';
    };
    rolando = requestAnimationFrame(passo);
    // a pessoa rolou com a roda ou o dedo: para de puxar
    const parar = () => { cancelAnimationFrame(rolando); document.documentElement.style.scrollBehavior = ''; };
    addEventListener('wheel', parar, { once: true, passive: true });
    addEventListener('touchstart', parar, { once: true, passive: true });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.search !== location.search || u.pathname.replace(/index\.html$/, '') !== location.pathname.replace(/index\.html$/, '')) return;
    const topo = a.hasAttribute('data-topo');
    if (!topo && !u.hash) return;
    const alvo = topo ? null : document.getElementById(decodeURIComponent(u.hash.slice(1)));
    if (!topo && !alvo) return;
    e.preventDefault();
    rolarAte(topo ? 0 : alvo.getBoundingClientRect().top + scrollY);
    if (!topo) history.replaceState(null, '', u.hash);
  });

  /* ---------- Acordeão: ao abrir um item, rola só o necessário para ele aparecer inteiro ----------
     item: o bloco todo · corpo: a parte que abre (grid 0fr → 1fr, com um filho que tem o conteúdo)
     encolheAcima: quanto os itens que estão fechando acima vão encolher (o item sobe junto)
     Calcula o tamanho final na hora do clique e rola junto com a abertura. */
  function mostrarAberto(item, corpo, encolheAcima = 0) {
    const r = item.getBoundingClientRect();
    const cresce = Math.max(0, corpo.firstElementChild.scrollHeight - corpo.getBoundingClientRect().height);
    const topo = r.top - encolheAcima, base = r.bottom - encolheAcima + cresce;
    const cab = document.getElementById('cab');
    const livreTopo = (cab ? cab.offsetHeight : 72) + 16;
    const livreBaixo = innerHeight - (innerWidth <= 700 ? 84 : 92); // o botão flutuante fica no pé da tela
    let dy = 0;
    if (base > livreBaixo) dy = base - livreBaixo;           // falta ver o fim: sobe o necessário
    if (topo - dy < livreTopo) dy = topo - livreTopo;          // maior que a tela: o começo fica logo abaixo do cabeçalho
    if (Math.abs(dy) > 4) rolarAte(scrollY + dy, cresce);
  }

  /* ---------- Revelar ao rolar ---------- */
  function observarRevelar(escopo = document) {
    const obs = new IntersectionObserver((ents) => {
      ents.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        el.classList.add('visivel'); obs.unobserve(el);
        // depois de aparecer, o atraso escalonado não deve atrasar o hover
        if (el.style.transitionDelay) setTimeout(() => { el.style.transitionDelay = ''; }, 1600);
      });
    }, { rootMargin: '0px 0px 4% 0px', threshold: 0 });
    escopo.querySelectorAll('.revelar:not(.visivel)').forEach((el) => obs.observe(el));
  }

  /* ---------- Cursor: bolinha laranja que segue o mouse ----------
     · ponto pequeno em todo o site
     · só cresce sobre os projetos, com o rótulo ("Ver projeto")
     · fica preta sobre o que vira laranja (botões), para continuar visível
     · some nos campos de texto (lá fica o cursor de digitar) */
  function iniciarCursor() {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || reduzirMov.matches) return;
    const c = document.createElement('div');
    c.className = 'cursor';
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<div class="cursor-bola"><span class="cursor-rotulo"></span></div>';
    document.body.appendChild(c);
    document.documentElement.classList.add('com-cursor');
    const rotulo = c.querySelector('.cursor-rotulo');
    let x = 0, y = 0, cx = 0, cy = 0, estado = '', rodando = false, visto = false;

    const anima = () => {
      cx += (x - cx) * 0.24; cy += (y - cy) * 0.24;
      c.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      if (Math.abs(x - cx) + Math.abs(y - cy) > 0.2) requestAnimationFrame(anima); else rodando = false;
    };
    const mudar = (novo, texto) => {
      if (novo === estado && (!texto || rotulo.textContent === texto)) return;
      c.classList.remove('e-' + estado);
      estado = novo;
      if (novo) c.classList.add('e-' + novo);
      if (texto) rotulo.textContent = texto;
    };
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      if (!visto) { cx = x; cy = y; visto = true; }
      c.classList.add('on');
      if (!rodando) { rodando = true; requestAnimationFrame(anima); }
      const t = e.target.closest ? e.target : null;
      const rot = t && t.closest('[data-cursor]');
      if (rot) mudar('rotulo', rot.dataset.cursor);
      else if (t && t.closest('input, textarea, select')) mudar('oculto');
      // sobre algo que fica laranja (botões), a bolinha troca de cor para não sumir
      else if (t && t.closest('.cab-logo, .cab-simb')) mudar('marca'); // nome e símbolo laranja: bolinha na cor do texto (branca no escuro, preta no claro)
      else if (t && t.closest('.btn:not(:disabled), .cta-flutuante')) mudar('contraste');
      else mudar('');
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => c.classList.remove('on'));
    addEventListener('pointerdown', () => c.classList.add('apertado'));
    addEventListener('pointerup', () => c.classList.remove('apertado'));

    // Botões "magnéticos": acompanham o mouse alguns pixels
    document.addEventListener('pointermove', (e) => {
      const b = e.target.closest && e.target.closest('.btn, .cta-flutuante');
      if (ultimoBotao && ultimoBotao !== b) { ultimoBotao.style.transform = ''; ultimoBotao = null; }
      if (!b || b.disabled) return;
      const r = b.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      b.style.transform = `translate(${(dx * 10).toFixed(1)}px,${(dy * 8).toFixed(1)}px)`;
      ultimoBotao = b;
    }, { passive: true });
    let ultimoBotao = null;
  }
  iniciarCursor();

  /* ---------- Cards dos projetos (início e página de projetos) ---------- */
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VIMEO = 'https://player.vimeo.com';
  const vimeoUrl = (id) => `${VIMEO}/video/${id}?background=1&autoplay=1&loop=1&muted=1&autopause=0&dnt=1&quality=720p`;
  /* capas em mais de um tamanho: cada tela baixa a que cabe nela, sempre com nitidez de tela retina.
     Capa que não está nesta lista (trocada pelo painel, por exemplo) usa o arquivo inteiro. */
  const TAMANHOS = {
    'assets/projetos/alvura/17.webp': [[800, 1200, 1600], 2000],
    'assets/projetos/lisbonne/15.webp': [[700], 1400],
  };
  const capaPorTela = (capa, largura) => {
    const c = String(capa || '').replace(/^\//, ''), t = TAMANHOS[c];
    if (!t) return '';
    const lista = t[0].map((w) => `${url(c.replace(/\.webp$/, `-${w}.webp`))} ${w}w`).concat(`${url(c)} ${t[1]}w`);
    return ` srcset="${lista.join(', ')}" sizes="${largura}"`;
  };
  const LARGURA_CARD = {
    inicio: '(max-width:600px) 84vw, (max-width:900px) 72vw, (max-width:1520px) 43vw, 660px',
    projetos: '(max-width:700px) 95vw, (max-width:1520px) 48vw, 720px',
  };
  function cardProjeto(p) {
    const id = String(p.video_vimeo || '').replace(/\D/g, '');
    const mp4 = /\.(mp4|webm)$/i.test(p.video_card || '') ? url(p.video_card) : '';
    return `
    <a class="card" data-cursor="Ver projeto" href="${raiz}projeto.html?p=${encodeURIComponent(p.slug)}">
      <div class="card-midia"${id && !mp4 ? ` data-vimeo="${id}"` : ''}>
        <img${capaPorTela(p.capa, LARGURA_CARD[document.body.dataset.pagina] || LARGURA_CARD.projetos)} src="${esc(url(p.capa))}" alt="${esc(p.nome)}" loading="lazy" decoding="async">
        ${mp4 ? `<video src="${esc(mp4)}" muted loop playsinline preload="none"></video>` : ''}
        <span class="card-ver">Ver projeto <span class="seta"><svg class="ico-seta" aria-hidden="true"><use href="#seta"/></svg></span></span>
      </div>
      <div class="card-info">
        <div><h3>${esc(p.nome)}</h3>${p.tipo ? `<small class="card-tipo">${esc(p.tipo)}</small>` : ''}</div>
        <ul class="tags">${(p.servicos || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      </div>
    </a>`;
  }
  // lugar reservado para os próximos (quantidade em "projetos.em_breve" no painel; 0 = nenhum)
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
  /* Motion dos cards:
     · o vídeo do Vimeo só entra quando o card aparece na tela, e só aparece quando o player avisa
       que está tocando (se o Vimeo falhar, a capa continua)
     · na página inicial, o motion começa a carregar no primeiro movimento da pessoa (mouse, rolagem ou toque),
       não só quando o card aparece: ao chegar nos projetos, ele já está pronto. Fora da tela, fica pausado.
     · vigia: o celular (e o navegador, com a aba no fundo) pausa vídeos sozinho e nem sempre volta.
       A cada 2 s, todo card visível cujo vídeo parou de avançar recebe "tocar" de novo. */
  function videosCards(caixa) {
    const visiveis = new Set();
    const ultimoSinal = new WeakMap(); // iframe → quando o player avisou que estava tocando
    const tocar = (m) => {
      const v = m.querySelector('video');
      if (v && v.paused) v.play().catch(() => {});
      const f = m.querySelector('iframe');
      if (f && f.contentWindow) f.contentWindow.postMessage(JSON.stringify({ method: 'play' }), VIMEO);
    };
    const pausar = (m) => {
      const v = m.querySelector('video'), f = m.querySelector('iframe');
      if (v && !v.paused) v.pause();
      if (f && f.contentWindow) f.contentWindow.postMessage(JSON.stringify({ method: 'pause' }), VIMEO);
    };
    const carregar = (m) => {
      if (semMovimento) return;
      const v = m.querySelector('video');
      if (v && v.preload !== 'auto') {
        v.addEventListener('playing', () => m.classList.add('tocando'), { once: true });
        v.preload = 'auto';
      }
      if (m.dataset.vimeo && !m.querySelector('iframe')) {
        const f = document.createElement('iframe');
        f.src = vimeoUrl(m.dataset.vimeo); f.title = ''; f.tabIndex = -1;
        f.allow = 'autoplay; fullscreen; picture-in-picture';
        m.insertBefore(f, m.querySelector('.card-ver'));
      }
    };
    const obs = new IntersectionObserver((ents) => ents.forEach((en) => {
      const m = en.target;
      if (!en.isIntersecting) { visiveis.delete(m); pausar(m); return; }
      visiveis.add(m);
      if (semMovimento) return;
      carregar(m); tocar(m);
    }), { rootMargin: '200px 0px' });
    const midias = [...caixa.querySelectorAll('.card-midia')];
    midias.forEach((m) => obs.observe(m));
    if (semMovimento) return;
    // adianta os dois primeiros assim que a pessoa se mexe na página (depois da abertura)
    const SINAIS = ['pointermove', 'touchstart', 'scroll', 'keydown'];
    const adiantar = () => {
      if (document.documentElement.classList.contains('pre')) return;
      SINAIS.forEach((s) => removeEventListener(s, adiantar));
      midias.slice(0, 2).forEach(carregar);
    };
    SINAIS.forEach((s) => addEventListener(s, adiantar, { passive: true }));
    addEventListener('message', (e) => {
      if (e.origin !== VIMEO) return;
      let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      const f = [...caixa.querySelectorAll('iframe')].find((x) => x.contentWindow === e.source);
      if (!f || !d) return;
      if (d.event === 'ready') f.contentWindow.postMessage(JSON.stringify({ method: 'addEventListener', value: 'playProgress' }), VIMEO);
      if (d.event === 'playProgress') { ultimoSinal.set(f, performance.now()); f.parentElement.classList.add('tocando'); if (!visiveis.has(f.parentElement)) pausar(f.parentElement); }
    });
    setInterval(() => {
      if (document.hidden) return;
      const agora = performance.now();
      visiveis.forEach((m) => {
        const f = m.querySelector('iframe'), v = m.querySelector('video');
        if ((f && agora - (ultimoSinal.get(f) || 0) > 3000) || (v && v.paused)) tocar(m);
      });
    }, 2000);
    const retomar = () => { if (!document.hidden) visiveis.forEach(tocar); };
    document.addEventListener('visibilitychange', retomar);
    addEventListener('pageshow', retomar);
    addEventListener('focus', retomar);
  }

  /* ---------- Início comum ---------- */
  async function iniciar() {
    const en = I.idioma === 'en';
    const vazio = () => ({});
    let [site, projetos, siteEn, projEn] = await Promise.all([
      json('content/site.json'), json('content/projetos.json'),
      en ? json('content/site.en.json').catch(vazio) : {}, en ? json('content/projetos.en.json').catch(vazio) : {},
    ]).catch((e) => {
      // a internet falhou: mostra o texto simples que já veio na página, em vez de deixar vazio
      document.documentElement.classList.add('sem-conteudo');
      throw e;
    });
    if (en) {
      // o inglês só traz os textos: contatos, fotos e vídeos vêm do arquivo em português
      Object.keys(siteEn).forEach((k) => { if (k !== 'contato') site[k] = Object.assign({}, site[k], siteEn[k]); });
      const traducoes = Object.fromEntries((projEn.projetos || []).map((p) => [p.slug, p]));
      (projetos.projetos || []).forEach((p, k) => {
        const tr = traducoes[p.slug] || {};
        Object.keys(tr).forEach((c) => {
          const v = tr[c];
          if (v != null && v !== '' && !(Array.isArray(v) && !v.length)) projetos.projetos[k][c] = v;
        });
      });
    }
    montarCabecalho(site);
    montarRodape(site);
    I.traduzir(document.getElementById('cab').parentElement);
    document.querySelectorAll('[data-relogio]').forEach(relogio);
    return { site, projetos: projetos.projetos || [] };
  }

  document.addEventListener('carregou', () => {
    document.body.classList.add('carregado');
    observarRevelar();
  });

  // texto fixo que já está na página (tela de carregamento etc.)
  I.traduzir(document);

  /* ---------- Sem viúvas: palavras curtas (de, à, a, em, se, of, the…) não ficam soltas no fim da linha.
     O espaço depois delas vira espaço que não quebra, e a palavra desce junto com a seguinte.
     Vale para todo texto que entra na página, inclusive o montado depois e a troca de idioma. ---------- */
  const NBSP = ' ';
  const CURTA = /(^|[\s (“"])([^\s ]{1,3}) (?=\S)/g;
  const PULAR = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE']);
  const ultimaCurta = (txt) => { const w = (txt || '').trim().split(/[\s ]+/).pop(); return !!w && w.length <= 3; };
  function colarNo(no) {
    const pai = no.parentElement;
    // o título do topo fica de fora: ele se equilibra sozinho e juntar palavras ali o deixaria com uma linha a mais
    if (!pai || PULAR.has(pai.nodeName) || pai.closest('svg,[contenteditable],.hero-titulo')) return;
    const v = no.data;
    if (!v || !v.includes(' ')) return;
    let novo;
    if (/^ +$/.test(v)) {
      // espaço sozinho entre duas palavras em <span> (títulos que acendem palavra por palavra)
      novo = no.previousSibling && no.nextSibling && ultimaCurta(no.previousSibling.textContent) ? NBSP : v;
    } else {
      // duas passadas: pega também curtas seguidas ("se a sua")
      novo = v.replace(CURTA, (m, a, w) => a + w + NBSP).replace(CURTA, (m, a, w) => a + w + NBSP);
      // palavra curta no fim deste pedaço, antes de outro elemento ("… do primeiro <em>")
      if (/ $/.test(novo) && no.nextSibling && ultimaCurta(novo)) novo = novo.replace(/ $/, NBSP);
    }
    if (novo !== v) no.data = novo;
  }
  function semViuvas(raiz) {
    if (raiz.nodeType === 3) { colarNo(raiz); return; }
    if (raiz.nodeType !== 1 || PULAR.has(raiz.nodeName)) return;
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) colarNo(n);
  }
  /* e a última palavra de um parágrafo nunca fica sozinha na linha: desce junto com a anterior */
  const BLOCO = 'p,li,dd,blockquote,figcaption,.sub,.pergunta button,h3,h4';
  function colarFim(el) {
    if (el.closest('svg,[contenteditable]') || el.querySelector(BLOCO)) return;
    const txt = el.textContent.trim();
    if (txt.split(/[\s\u00a0]+/).length < 4) return;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let ultimo = null;
    for (let n = w.nextNode(); n; n = w.nextNode()) if (/\S/.test(n.data)) ultimo = n;
    if (!ultimo) return;
    const v = ultimo.data.replace(/\s+$/, '');
    const i = v.lastIndexOf(' ');
    // se o fim já está colado ("de marca", "à identidade"), não cola mais uma palavra
    if (i < 0 || v.length - i > 14 || v.slice(i + 1).includes(NBSP)) return;
    ultimo.data = v.slice(0, i) + NBSP + v.slice(i + 1) + ultimo.data.slice(v.length);
  }
  function arrumar(no) {
    semViuvas(no);
    const el = no.nodeType === 1 ? no : no.parentElement;
    if (!el) return;
    const dono = el.closest(BLOCO);
    if (dono) colarFim(dono);
    if (no.nodeType === 1) no.querySelectorAll(BLOCO).forEach(colarFim);
  }
  arrumar(document.body);
  new MutationObserver((muds) => muds.forEach((m) => m.addedNodes.forEach(arrumar)))
    .observe(document.body, { childList: true, subtree: true });

  window.EN = { t, traduzir: I.traduzir, idioma: I.idioma, esc, url, titulo, cidade, paragrafos, preencher, linkWhats, soDigitos, observarRevelar, iniciar, pegar, relogio, rolarAte, mostrarAberto, cardProjeto, emBreve, videosCards };
})();
