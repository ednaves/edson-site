/* Edson Naves © — página de orçamento: aplicação passo a passo (uma pergunta por tela)
   · as perguntas ficam na lista PERGUNTAS abaixo (português e inglês lado a lado)
   · escolha única e nota avançam sozinhas; texto avança com Enter ou OK; letras A, B, C… marcam opções
   · as respostas ficam guardadas na aba até o envio (a pessoa pode sair para ver um projeto e voltar)
   · envio: com a chave do Web3Forms no painel, as respostas chegam no e-mail; no fim, a pessoa
     ainda tem o botão para mandar as mesmas respostas pelo WhatsApp. Sem a chave, o WhatsApp é o envio.
   · as respostas também entram no CRM do portal (tabela contatos_site no Supabase). A chave abaixo é
     a pública ("publishable"): o banco só deixa o site GRAVAR, nunca ler o que já chegou. */
(async function () {
  'use strict';
  const { esc, preencher, linkWhats, iniciar, t, traduzir, idioma, rolarAte } = window.EN;
  const en = idioma === 'en';
  const L = (pt, ing) => (en ? ing : pt);

  let site;
  try { ({ site } = await iniciar()); }
  catch (e) { console.error(e); window.__conteudoPronto && window.__conteudoPronto(); return; }
  const c = site.contato || {};

  preencher(site);

  /* ---------- Contatos diretos ---------- */
  const zap = linkWhats(c.whatsapp, t('Olá, Edson! Vim pelo site.'));
  const contatos = [
    zap && ['WhatsApp', c.whatsapp, zap],
    c.email && ['E-mail', c.email, 'mailto:' + c.email],
    c.instagram && ['Instagram', '@' + (c.instagram.replace(/\/+$/, '').split('/').pop() || ''), c.instagram],
  ].filter(Boolean);
  // botões com ícone (formato diferente da lista do "Como funciona", para não se confundirem)
  const ICONES = {
    WhatsApp: '<path d="M4.5 19.5l1.2-3.6A7.8 7.8 0 1 1 8.6 18.6z"/><path d="M9.3 9.2c.2 1.9 1.6 3.4 3.6 3.9l.9-.9 1.7.8-.3 1.2c-3 .2-6.2-2.6-6.4-5.7l1.2-.3.8 1.7z"/>',
    Instagram: '<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="4.6"/><circle cx="12" cy="12" r="3.8"/><circle cx="17" cy="7" r=".4"/>',
    'E-mail': '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
  };
  document.querySelector('.orc-contatos').innerHTML = contatos.map(([rot, txt, href]) => `
    <a class="btn contorno" href="${esc(href)}" title="${esc(txt)}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>
      <svg class="orc-ico" viewBox="0 0 24 24" aria-hidden="true">${ICONES[rot]}</svg>${rot}<span class="seta"><svg class="ico-seta" aria-hidden="true"><use href="#seta"/></svg></span></a>`).join('');

  /* ---------- Perguntas ----------
     tipo: texto · tel · email · longo (várias linhas) · uma (escolha única) · varias (múltipla) · nota (1 a 5)
     rotulo: como a resposta aparece no e-mail / WhatsApp */
  const nomeDe = (r) => String(r.nome || '').trim().split(/\s+/)[0] || '';
  const PERGUNTAS = [
    { id: 'nome', tipo: 'texto', obrig: true, auto: 'name', rotulo: L('Nome', 'Name'),
      q: L('Como posso te chamar?', 'What should I call you?'), ph: L('Seu nome', 'Your name') },
    { id: 'whatsapp', tipo: 'tel', obrig: true, auto: 'tel', rotulo: 'WhatsApp',
      q: (r) => L(`Prazer, ${nomeDe(r)}. Qual o seu WhatsApp?`, `Nice to meet you, ${nomeDe(r)}. What's your WhatsApp?`),
      desc: L('Com DDD. É por lá que eu te respondo.', 'With country code. That is where I will reply.'),
      ph: L('(00) 00000-0000', '+1 555 000 0000') },
    { id: 'email', tipo: 'email', obrig: false, auto: 'email', rotulo: 'E-mail',
      q: L('E o seu e-mail?', 'And your email?'), desc: L('Opcional.', 'Optional.'), ph: L('voce@empresa.com', 'you@company.com') },
    { id: 'empresa', tipo: 'texto', obrig: true, auto: 'organization', rotulo: L('Empresa', 'Company'),
      q: (r) => L(`${nomeDe(r)}, qual o nome da sua empresa?`, `${nomeDe(r)}, what is your company called?`), ph: L('Nome do negócio', 'Business name') },
    { id: 'segmento', tipo: 'lista', obrig: true, rotulo: L('Segmento', 'Industry'),
      q: L('Qual é o segmento do seu negócio?', 'What industry is your business in?'),
      desc: L('Se não estiver na lista, escolha “Outro” e escreva.', 'If it is not on the list, pick “Other” and type it in.'),
      ph: L('Escolher segmento', 'Choose an industry'), outro: L('Outro', 'Other'), phOutro: L('Qual é o seu segmento?', 'What is your industry?'),
      ops: [L('Advocacia', 'Law'), L('Arquitetura e engenharia', 'Architecture and engineering'), L('Marca de roupa', 'Clothing brand'),
        L('Saúde: médicos, dentistas e afins', 'Health: doctors, dentists and related'), L('Clínica de estética', 'Aesthetic clinic'),
        L('Consultoria, mentoria e infoprodutos', 'Consulting, mentoring and digital products'), L('Empresa de tecnologia', 'Tech company'),
        L('Restaurante e gastronomia', 'Restaurant and food'), L('Produtora', 'Production company')] },
    { id: 'momento', tipo: 'uma', obrig: true, rotulo: L('Momento', 'Stage'),
      q: L('Qual é o momento do seu negócio?', 'Where is your business right now?'),
      ops: [L('Estou iniciando meu negócio.', 'I am starting my business.'), L('Já tenho uma empresa e quero evoluir.', 'I already have a company and want to grow.')] },
    { id: 'instagram', tipo: 'texto', obrig: true, rotulo: 'Instagram', auto: 'off',
      q: L('Qual o Instagram da empresa?', 'What is your business Instagram?'),
      desc: L('Pode ser o @ ou o link.', 'The @ or the link.'), ph: '@',
      semResposta: { botao: L('Ainda não tenho', 'I don’t have one yet'), valor: L('Ainda não tem', 'Does not have one yet') } },
    { id: 'servicos', tipo: 'varias', obrig: true, grade: true, rotulo: L('Procura', 'Looking for'),
      q: L('O que você procura?', 'What are you looking for?'), desc: L('Pode marcar mais de uma opção.', 'You can pick more than one.'),
      ops: [L('Projeto completo', 'Full project'), L('Estratégia de marca', 'Brand strategy'), L('Identidade visual', 'Visual identity'), L('Identidade verbal', 'Verbal identity'),
        'Naming', 'Motion', L('Site', 'Website'), L('Ainda não sei', 'Not sure yet')] },
    { id: 'representa', tipo: 'nota', obrig: true, rotulo: L('A marca representa o negócio (1 a 5)', 'Brand represents the business (1 to 5)'),
      q: L('Sente que sua marca representa bem quem você é e o que você entrega?', 'Do you feel your brand represents who you are and what you deliver?'),
      legendas: [L('Não, e isso me trava.', 'No, and it holds me back.'), L('Mais ou menos', 'Somewhat'), L('Sim, totalmente', 'Yes, completely')] },
    { id: 'captacao', tipo: 'uma', obrig: true, rotulo: L('Como conquista clientes', 'How they win clients'),
      q: L('Como você conquista clientes hoje?', 'How do you win clients today?'),
      ops: [L('Indicação, networking, boca a boca.', 'Referrals, networking, word of mouth.'),
        L('Redes sociais, sem uma estratégia clara.', 'Social media, without a clear strategy.'),
        L('Anúncios ou um funil de vendas bem definido.', 'Ads or a well-defined sales funnel.')] },
    { id: 'incomoda', tipo: 'varias', max: 2, obrig: true, rotulo: L('O que mais incomoda', 'Main pains'),
      q: L('O que mais te incomoda hoje na sua marca?', 'What bothers you most about your brand today?'), desc: L('Escolha até 2.', 'Pick up to 2.'),
      ops: [L('Sinto que minha marca não me representa.', 'My brand does not represent me.'),
        L('Tenho dificuldade de cobrar o valor que meu trabalho merece.', 'I struggle to charge what my work is worth.'),
        L('Perto dos concorrentes, pareço amador.', 'Next to competitors, I look amateur.'),
        L('Dependo de indicação: quando ela para, não entra cliente.', 'I depend on referrals: when they stop, no clients come in.'),
        L('Atraio o cliente errado, que pechincha e dá mais trabalho.', 'I attract the wrong clients, who haggle and take more work.'),
        L('Vou lançar ou reposicionar e não sei por onde começar.', 'I am launching or repositioning and do not know where to start.')] },
    { id: 'inicio', tipo: 'uma', obrig: true, rotulo: L('Quer começar', 'Wants to start'),
      q: L('Quando você quer começar?', 'When do you want to start?'),
      ops: [L('Agora', 'Now'), L('Em até 30 dias', 'Within 30 days'), L('Em até 3 meses', 'Within 3 months'), L('Só pesquisando por enquanto', 'Just researching for now')] },
    { id: 'origem', tipo: 'uma', obrig: true, rotulo: L('Como me conheceu', 'Found me through'),
      q: L('Por último: como você me conheceu?', 'Last one: how did you find me?'),
      ops: ['Instagram', L('Indicação de alguém', 'Someone referred me'), 'Google', 'Behance', L('Outro', 'Other')] },
  ];
  const total = PERGUNTAS.length;
  const dois = (n) => String(n).padStart(2, '0');
  const LETRAS = 'ABCDEFGHIJ';
  const SETA = '<svg class="ico-seta" aria-hidden="true"><use href="#seta"/></svg>';

  /* ---------- Estado (guardado na aba) ---------- */
  const CHAVE = 'en-aplicacao';
  let resp = {}, k = 0;
  try { const s = JSON.parse(sessionStorage.getItem(CHAVE) || 'null'); if (s && s.resp) { resp = s.resp; k = Math.min(total - 1, s.k || 0); } } catch (e) { /* modo privado */ }
  const guardar = () => { try { sessionStorage.setItem(CHAVE, JSON.stringify({ resp, k })); } catch (e) { /* modo privado */ } };

  /* ---------- Montagem ---------- */
  const caixa = document.getElementById('aplicacao');
  caixa.innerHTML = `
    <div class="apl-topo"><span class="apl-nome"><i aria-hidden="true"></i>${L('Aplicação', 'Application')}</span>
      ${k ? `<button type="button" class="apl-recomecar">${L('Continuando de onde parou · recomeçar', 'Picking up where you left off · start over')}</button>` : ''}
      <span class="apl-meta"><span>${L('Leva 1 minuto', 'Takes 1 minute')}</span><span aria-hidden="true">·</span><span class="apl-conta"></span></span></div>
    <div class="apl-barra" aria-hidden="true"><i></i></div>
    <form class="apl-passo" novalidate></form>
    <p class="apl-priv">${L('Ao enviar, suas respostas ficam guardadas para eu responder ao seu pedido.', 'When you send, your answers are saved so I can reply to your request.')}
      <a href="privacidade.html" target="_blank" rel="noopener">${L('Política de privacidade', 'Privacy policy')}</a></p>`;
  const passo = caixa.querySelector('.apl-passo');
  const conta = caixa.querySelector('.apl-conta');
  const barra = caixa.querySelector('.apl-barra i');
  let interagiu = false;
  // voltou com respostas guardadas: avisa e oferece recomeçar do zero
  const recomecar = caixa.querySelector('.apl-recomecar');
  if (recomecar) recomecar.addEventListener('click', () => {
    resp = {}; k = 0; guardar(); interagiu = true; recomecar.remove(); mostrar(-1);
  });

  function campo(p) {
    const v = resp[p.id];
    if (p.tipo === 'lista') {
      // botão que abre a lista de segmentos; "Outro" mostra um campo para escrever
      const outro = !!v && !p.ops.includes(v), escolhido = outro ? p.outro : v;
      return `<div class="apl-lista">
        <button type="button" class="apl-lista-botao${escolhido ? ' cheio' : ''}" aria-haspopup="listbox" aria-expanded="false">
          <span>${esc(escolhido || p.ph)}</span><i aria-hidden="true"></i></button>
        <div class="apl-lista-caixa"><div><ul role="listbox" aria-labelledby="apl-t">${[...p.ops, p.outro].map((o) =>
          `<li><button type="button" role="option" class="apl-lista-op" aria-selected="${o === escolhido}" data-v="${esc(o)}">${esc(o)}</button></li>`).join('')}</ul></div></div>
        <div class="apl-outro"${outro ? '' : ' hidden'}><input class="apl-input" name="v" type="text" enterkeyhint="next" placeholder="${esc(p.phOutro)}" value="${esc(outro ? v : '')}" aria-label="${esc(p.phOutro)}"></div>
      </div>`;
    }
    if (p.tipo === 'longo') return `<textarea class="apl-input" name="v" rows="3" enterkeyhint="next" placeholder="${esc(p.ph || '')}" aria-labelledby="apl-t">${esc(v || '')}</textarea>`;
    if (['texto', 'tel', 'email'].includes(p.tipo)) {
      const tipo = p.tipo === 'texto' ? 'text' : p.tipo;
      const sem = p.semResposta && v === p.semResposta.valor;
      return `<input class="apl-input" name="v" type="${tipo}"${p.tipo === 'tel' ? ' inputmode="tel"' : ''}${p.id === 'nome' ? ' autocapitalize="words"' : ''}${p.tipo === 'email' || p.id === 'instagram' ? ' autocapitalize="off" spellcheck="false"' : ''} enterkeyhint="next" autocomplete="${p.auto || 'off'}" placeholder="${esc(p.ph || '')}" value="${esc(sem ? '' : v || '')}" aria-labelledby="apl-t">
        ${p.semResposta ? `<button type="button" class="apl-sem" aria-pressed="${sem}">${esc(p.semResposta.botao)}</button>` : ''}`;
    }
    if (p.tipo === 'nota') {
      return `<div class="apl-nota" role="radiogroup" aria-labelledby="apl-t">${[1, 2, 3, 4, 5].map((n) =>
        `<button type="button" role="radio" aria-checked="${v === n}" data-v="${n}">${n}</button>`).join('')}</div>
        <div class="apl-legendas" aria-hidden="true">${p.legendas.map((l) => `<span>${esc(l)}</span>`).join('')}</div>`;
    }
    const varias = p.tipo === 'varias', marcados = varias ? (v || []) : [v];
    return `<div class="apl-ops${p.grade ? ' grade' : ''}" role="${varias ? 'group' : 'radiogroup'}" aria-labelledby="apl-t">${p.ops.map((o, i) =>
      `<button type="button" class="apl-op" role="${varias ? 'checkbox' : 'radio'}" aria-checked="${marcados.includes(o)}" data-v="${esc(o)}"><kbd>${LETRAS[i]}</kbd><span>${esc(o)}</span></button>`).join('')}</div>`;
  }

  // texto do botão de avançar: "Enviar" na última, "Pular" na opcional ainda vazia, "OK" nas outras
  const rotuloOk = (p, v = resp[p.id]) => (p === PERGUNTAS[total - 1] ? L('Enviar aplicação', 'Send application')
    : !p.obrig && !v ? L('Pular', 'Skip') : 'OK');

  function mostrar(dir = 1) {
    const p = PERGUNTAS[k], ultimo = k === total - 1;
    const titulo = typeof p.q === 'function' ? p.q(resp) : p.q;
    conta.textContent = `${dois(k + 1)} / ${dois(total)}`;
    barra.style.transform = `scaleX(${k / total})`;
    passo.dataset.tipo = p.tipo;
    passo.innerHTML = `
      <div class="apl-q">
        <p class="apl-n">${dois(k + 1)} ${SETA}</p>
        <h2 class="apl-titulo" id="apl-t">${esc(titulo)}</h2>
        ${p.desc ? `<p class="apl-desc">${esc(p.desc)}</p>` : ''}
        <div class="apl-campo">${campo(p)}</div>
      </div>
      <div class="apl-pe">
        ${k ? `<button type="button" class="apl-voltar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>${L('Voltar', 'Back')}</button>` : '<span></span>'}
        <p class="apl-aviso" role="alert"></p>
        <span class="apl-acoes">
          ${['texto', 'tel', 'email', 'longo'].includes(p.tipo) ? `<span class="apl-dica">${p.tipo === 'longo' ? 'Shift + Enter ' + L('pula linha', 'new line') : L('ou aperte Enter ↵', 'or press Enter ↵')}</span>` : ''}
          <button class="btn principal" type="submit"><span class="apl-ok">${rotuloOk(p)}</span> <span class="seta">${SETA}</span></button>
        </span>
      </div>`;
    passo.dataset.dir = dir;
    passo.classList.remove('entra'); void passo.offsetWidth; passo.classList.add('entra');

    const entrada = focavel();
    if (entrada && p.tipo === 'tel' && !en) mascara(entrada);
    if (interagiu) {
      // mantém a pergunta à vista (no celular a caixa pode ter subido com o teclado)
      const r = caixa.getBoundingClientRect(), cab = 80;
      if (r.top < cab || r.top > innerHeight * 0.5) rolarAte(r.top + scrollY - cab - 12);
      if (entrada) setTimeout(() => entrada.focus({ preventScroll: true }), 260);
    }
  }

  // o que recebe o foco: na lista de segmentos, o botão (ou o campo de "Outro", se estiver aberto)
  function focavel() {
    if (passo.dataset.tipo !== 'lista') return passo.querySelector('.apl-input');
    const outro = passo.querySelector('.apl-outro');
    return outro && !outro.hidden ? outro.querySelector('input') : passo.querySelector('.apl-lista-botao');
  }

  function mascara(el) {
    const aplicar = () => {
      const d = el.value.replace(/\D/g, '').slice(0, 11);
      el.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
    };
    el.addEventListener('input', aplicar); aplicar();
  }

  const avisar = (msg) => { const a = passo.querySelector('.apl-aviso'); a.textContent = msg; passo.classList.toggle('com-erro', !!msg); };

  // confere a resposta da pergunta atual; devolve o texto do erro (ou '')
  function conferir() {
    const p = PERGUNTAS[k];
    if (p.tipo === 'lista') {
      const caixaOutro = passo.querySelector('.apl-outro');
      if (!caixaOutro.hidden) resp[p.id] = caixaOutro.querySelector('input').value.trim();
      if (!resp[p.id]) return caixaOutro.hidden ? L('Escolha uma opção para continuar.', 'Pick an option to continue.') : L('Escreva o seu segmento.', 'Please type your industry.');
      return '';
    }
    const entrada = passo.querySelector('.apl-input');
    const semMarcado = passo.querySelector('.apl-sem[aria-pressed="true"]');
    if (entrada) resp[p.id] = entrada.value.trim() || (semMarcado ? p.semResposta.valor : '');
    const v = resp[p.id];
    if (p.tipo === 'tel' && (v || '').replace(/\D/g, '').length < (en ? 7 : 10)) return L('Confira o número com DDD.', 'Please check the number, with country code.');
    if (p.tipo === 'email' && v && !entrada.checkValidity()) return L('Confira o e-mail.', 'Please check the email.');
    if (!p.obrig) return '';
    if (Array.isArray(v) ? !v.length : !v) return p.tipo === 'varias' || p.tipo === 'uma' || p.tipo === 'nota'
      ? L('Escolha uma opção para continuar.', 'Pick an option to continue.') : L('Responda para continuar.', 'Please answer to continue.');
    return '';
  }

  function avancar() {
    interagiu = true;
    const erro = conferir();
    if (erro) { avisar(erro); const e = focavel(); if (e) e.focus(); return; }
    if (k === total - 1) { enviar(); return; }
    k++; guardar(); mostrar(1);
  }

  function abrirLista(lista, abre) {
    lista.classList.toggle('aberta', abre);
    lista.querySelector('.apl-lista-botao').setAttribute('aria-expanded', String(abre));
    if (abre) {
      window.EN.mostrarAberto(lista, lista.querySelector('.apl-lista-caixa'));
      const marcado = lista.querySelector('[aria-selected="true"]');
      if (marcado) marcado.scrollIntoView({ block: 'nearest' });
    }
  }
  document.addEventListener('click', (e) => {
    const aberta = passo.querySelector('.apl-lista.aberta');
    if (aberta && !aberta.contains(e.target)) abrirLista(aberta, false);
  });
  passo.addEventListener('keydown', (e) => {
    const aberta = passo.querySelector('.apl-lista.aberta');
    if (e.key === 'Escape' && aberta) { abrirLista(aberta, false); aberta.querySelector('.apl-lista-botao').focus(); return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.closest('.apl-lista')) {
      e.preventDefault();
      const lista = e.target.closest('.apl-lista');
      if (!lista.classList.contains('aberta')) abrirLista(lista, true);
      const ops = [...lista.querySelectorAll('.apl-lista-op')], i = ops.indexOf(document.activeElement);
      const prox = i < 0 ? (lista.querySelector('[aria-selected="true"]') || ops[0]) : ops[Math.min(ops.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))];
      prox.focus({ preventScroll: true }); prox.scrollIntoView({ block: 'nearest' });
    }
  });

  passo.addEventListener('submit', (e) => { e.preventDefault(); avancar(); });
  passo.addEventListener('input', (e) => {
    avisar('');
    const p = PERGUNTAS[k];
    if (e.target.classList.contains('apl-input')) {
      passo.querySelector('.apl-ok').textContent = rotuloOk(p, e.target.value.trim());
      // começou a digitar: desmarca o "Ainda não tenho"
      const sem = passo.querySelector('.apl-sem');
      if (sem && e.target.value.trim()) sem.setAttribute('aria-pressed', 'false');
    }
  });
  let esperando = 0;
  passo.addEventListener('click', (e) => {
    const p = PERGUNTAS[k];
    if (e.target.closest('.apl-voltar')) { interagiu = true; conferir(); k = Math.max(0, k - 1); guardar(); mostrar(-1); return; }
    const lb = e.target.closest('.apl-lista-botao');
    if (lb) { interagiu = true; abrirLista(lb.parentElement, !lb.parentElement.classList.contains('aberta')); return; }
    const lo = e.target.closest('.apl-lista-op');
    if (lo) {
      interagiu = true; avisar('');
      const lista = lo.closest('.apl-lista'), v = lo.dataset.v, outro = v === p.outro;
      lista.querySelectorAll('.apl-lista-op').forEach((x) => x.setAttribute('aria-selected', String(x === lo)));
      const lbotao = lista.querySelector('.apl-lista-botao');
      lbotao.querySelector('span').textContent = v; lbotao.classList.add('cheio');
      abrirLista(lista, false);
      const caixaOutro = lista.querySelector('.apl-outro');
      caixaOutro.hidden = !outro;
      clearTimeout(esperando);
      if (outro) {
        // "Outro": a pessoa escreve e avança com OK / Enter
        const campoOutro = caixaOutro.querySelector('input');
        resp[p.id] = campoOutro.value.trim(); guardar();
        setTimeout(() => campoOutro.focus(), 60);
      } else { resp[p.id] = v; guardar(); esperando = setTimeout(avancar, 320); }
      return;
    }
    const sem = e.target.closest('.apl-sem');
    if (sem) {
      interagiu = true; avisar('');
      passo.querySelector('.apl-input').value = '';
      sem.setAttribute('aria-pressed', 'true');
      resp[p.id] = p.semResposta.valor; guardar();
      clearTimeout(esperando); esperando = setTimeout(() => { k++; guardar(); mostrar(1); }, 320);
      return;
    }
    const b = e.target.closest('.apl-op, .apl-nota button');
    if (!b) return;
    interagiu = true; avisar('');
    if (p.tipo === 'varias') {
      const lista = resp[p.id] || [], v = b.dataset.v, tem = lista.includes(v);
      if (!tem && p.max && lista.length >= p.max) { avisar(L(`Escolha até ${p.max}. Desmarque uma para trocar.`, `Pick up to ${p.max}. Unselect one to switch.`)); return; }
      resp[p.id] = tem ? lista.filter((x) => x !== v) : [...lista, v];
      b.setAttribute('aria-checked', String(!tem));
      guardar();
      return;
    }
    // escolha única e nota: marca e passa para a próxima sozinha
    resp[p.id] = p.tipo === 'nota' ? Number(b.dataset.v) : b.dataset.v;
    b.parentElement.querySelectorAll('[aria-checked]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    guardar();
    clearTimeout(esperando);
    if (k < total - 1) esperando = setTimeout(avancar, 320);
  });
  // teclado: Enter avança (Shift + Enter pula linha no texto longo); letras marcam opções; números dão a nota
  passo.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'TEXTAREA' && !e.shiftKey) { e.preventDefault(); avancar(); }
  });
  addEventListener('keydown', (e) => {
    const foco = document.activeElement.tagName;
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(foco)) return;
    if (e.key === 'Enter' && /^(BUTTON|A)$/.test(foco)) return; // o próprio botão já responde ao Enter
    if (!caixa.contains(document.activeElement) && document.activeElement !== document.body) return;
    const p = PERGUNTAS[k];
    if (!p || passo.classList.contains('fim')) return;
    if (p.tipo === 'nota' && /^[1-5]$/.test(e.key)) passo.querySelector(`.apl-nota [data-v="${e.key}"]`).click();
    const i = LETRAS.indexOf(e.key.toUpperCase());
    if ((p.tipo === 'uma' || p.tipo === 'varias') && i >= 0 && p.ops[i]) passo.querySelectorAll('.apl-op')[i].click();
    if (e.key === 'Enter' && (p.tipo === 'varias' || p.tipo === 'nota' || p.tipo === 'uma')) { e.preventDefault(); avancar(); }
  });

  /* ---------- Envio ---------- */
  const PORTAL = {
    url: 'https://yelvjsendzjetjtdjvcm.supabase.co/rest/v1/contatos_site',
    chave: 'sb_publishable_DO2h1xTtQiL-A8lae4HlLw_7QkfGSi1',
  };
  // no e-mail e no WhatsApp: sem o ponto final das opções e várias escolhas separadas por " / "
  const limpar = (x) => String(x).replace(/\.$/, '');
  const valor = (p) => { const v = resp[p.id]; return Array.isArray(v) ? v.map(limpar).join(' / ') : (v == null ? '' : (p.ops ? limpar(v) : String(v))); };
  function mensagem() {
    return [L('Olá, Edson! Vim pelo site e quero aplicar para um projeto de marca.', 'Hi Edson! I found you through your website and would like to apply for a brand project.'), '',
      ...PERGUNTAS.filter((p) => valor(p)).map((p) => `${p.rotulo}: ${valor(p)}`)].join('\n');
  }

  // grava uma cópia no CRM do portal (se falhar, nada muda para quem preenche)
  async function gravarNoPortal() {
    const curto = (x, n) => (x == null || x === '' ? null : String(x).slice(0, n));
    const campos = Object.fromEntries(PERGUNTAS.filter((p) => valor(p)).map((p) => [p.rotulo, valor(p)]));
    try {
      const r = await fetch(PORTAL.url, {
        method: 'POST',
        keepalive: true, // termina de gravar mesmo se a pessoa sair da página
        headers: { apikey: PORTAL.chave, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({
          nome: curto(resp.nome, 120) || '?', empresa: curto(resp.empresa, 160), whatsapp: curto(resp.whatsapp, 40),
          email: curto(resp.email, 200), instagram: curto(resp.instagram, 120), segmento: curto(resp.segmento, 120),
          origem: curto(valor(PERGUNTAS.find((p) => p.id === 'origem')), 120), idioma: en ? 'en' : 'pt', respostas: campos,
        }),
      });
      if (!r.ok) throw new Error('portal ' + r.status);
    } catch (err) { console.error(err); }
  }

  async function enviar() {
    const botao = passo.querySelector('button[type="submit"]');
    let porEmail = false, falhou = false;
    gravarNoPortal(); // em silêncio: não muda nada do que a pessoa vê
    if (c.web3forms_chave) {
      botao.disabled = true; botao.querySelector('.apl-ok').textContent = L('Enviando…', 'Sending…');
      try {
        const campos = Object.fromEntries(PERGUNTAS.filter((p) => valor(p)).map((p) => [p.rotulo, valor(p)]));
        const r = await fetch('https://api.web3forms.com/submit', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: c.web3forms_chave,
            subject: `${L('Aplicação pelo site', 'Website application')}: ${resp.empresa || resp.nome}`,
            from_name: 'Site Edson Naves', replyto: resp.email || undefined, ...campos,
          }),
        });
        const d = await r.json();
        if (!d.success) throw new Error(d.message);
        porEmail = true;
      } catch (err) { console.error(err); falhou = true; }
    }
    fim(porEmail, falhou);
  }

  function fim(porEmail, falhou) {
    const link = linkWhats(c.whatsapp, mensagem());
    const nome = nomeDe(resp);
    const textos = porEmail
      ? [L(`Recebi sua aplicação, ${nome}.`, `Got your application, ${nome}.`),
        L('Estamos a um passo de construir uma marca bem posicionada. Vou analisar suas respostas e entro em contato para marcarmos uma conversa.', 'We are one step away from building a well-positioned brand. I will review your answers and get in touch to set up a call.'),
        L('Se quiser agilizar, mande também pelo WhatsApp: suas respostas já vão prontas.', 'To speed things up, send it on WhatsApp too: your answers are already filled in.'),
        L('Enviar também pelo WhatsApp', 'Also send on WhatsApp')]
      : [falhou ? L(`Quase lá, ${nome}.`, `Almost there, ${nome}.`) : L(`Último passo, ${nome}.`, `One last step, ${nome}.`),
        falhou ? L('Não consegui enviar por aqui agora. Mande pelo WhatsApp: suas respostas já vão prontas, é só tocar em enviar.', 'I could not send it from here right now. Send it on WhatsApp: your answers are already filled in, just hit send.')
          : L('Toque no botão abaixo para me enviar suas respostas pelo WhatsApp. Elas já vão prontas, é só tocar em enviar.', 'Tap the button below to send me your answers on WhatsApp. They are already filled in, just hit send.'),
        '', L('Enviar pelo WhatsApp', 'Send on WhatsApp')];
    conta.textContent = `${dois(total)} / ${dois(total)}`;
    barra.style.transform = 'scaleX(1)';
    passo.classList.add('fim');
    passo.innerHTML = `
      <div class="apl-q apl-fim">
        <svg class="apl-simb" viewBox="0 0 507 422" aria-hidden="true"><use href="#simbolo"/></svg>
        <h2 class="apl-titulo">${esc(textos[0])}</h2>
        <p class="apl-desc">${esc(textos[1])}</p>
        ${link ? `${textos[2] ? `<p class="apl-desc">${esc(textos[2])}</p>` : ''}
        <a class="btn ${porEmail ? 'contorno' : 'principal'} apl-zap" href="${esc(link)}" target="_blank" rel="noopener">${esc(textos[3])} <span class="seta">${SETA}</span></a>` : ''}
      </div>`;
    passo.classList.remove('entra'); void passo.offsetWidth; passo.classList.add('entra');
    // enviado por e-mail: limpa as respostas guardadas (sem e-mail, guarda até a pessoa mandar no WhatsApp)
    const limparGuardadas = () => { try { sessionStorage.removeItem(CHAVE); } catch (e) { /* modo privado */ } };
    const zapFim = passo.querySelector('.apl-zap');
    if (porEmail) limparGuardadas(); else if (zapFim) zapFim.addEventListener('click', limparGuardadas);
  }

  mostrar(1);
  traduzir(document);
  window.__conteudoPronto && window.__conteudoPronto();
})();
