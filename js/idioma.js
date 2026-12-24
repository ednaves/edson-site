/* Edson Naves © — idioma (PT / EN) e tema (escuro / claro)
   As regras de tema e idioma também estão no <script> do <head> de cada página, para ela já abrir certa
   sem esperar este arquivo: se mudar aqui, mudar lá.
   · idioma: ?lang=en|pt no endereço > escolha salva > idioma do navegador (pt → PT, outros → EN)
   · tema: pelo relógio do aparelho (claro das 6h às 18h, escuro das 18h às 6h);
     se a pessoa usar a chave, a escolha vale até a próxima virada (6h ou 18h)
   · o texto fixo das páginas (HTML e JS) é traduzido por este dicionário;
     o conteúdo editável vem de content/site.en.json e content/projetos.en.json */
(function () {
  'use strict';
  const raiz = document.documentElement;
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* modo privado */ } };
  const lerSalvo = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

  /* ---------- Tema ---------- */
  const COR_TEMA = { escuro: '#040404', claro: '#ffffff' };
  function aplicarTema(tema) {
    if (tema === 'claro') raiz.dataset.tema = 'claro'; else delete raiz.dataset.tema;
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = COR_TEMA[tema === 'claro' ? 'claro' : 'escuro'];
  }
  const DIA = [6, 18]; // claro das 6h às 18h
  const temaDaHora = (d = new Date()) => (d.getHours() >= DIA[0] && d.getHours() < DIA[1] ? 'claro' : 'escuro');
  function proximaVirada(d = new Date()) {
    const v = new Date(d); v.setMinutes(0, 0, 0);
    const h = d.getHours();
    if (h < DIA[0]) v.setHours(DIA[0]); else if (h < DIA[1]) v.setHours(DIA[1]); else { v.setDate(v.getDate() + 1); v.setHours(DIA[0]); }
    return v.getTime();
  }
  // escolha feita na chave: vale até a próxima virada de dia/noite
  function temaEscolhido() {
    const t = lerSalvo('en-tema'), ate = Number(lerSalvo('en-tema-ate'));
    return (t === 'claro' || t === 'escuro') && ate > Date.now() ? t : null;
  }
  aplicarTema(temaEscolhido() || temaDaHora());

  /* ---------- Tela de carregamento: só na primeira página que a pessoa abre na visita ---------- */
  try { if (sessionStorage.getItem('en-visto') === '1') raiz.classList.add('sem-carregar'); } catch (e) { /* modo privado */ }
  const temaAtual = () => (raiz.dataset.tema === 'claro' ? 'claro' : 'escuro');
  function trocarTema(tema, salvar = true) {
    raiz.classList.add('trocando-tema');
    aplicarTema(tema);
    if (salvar) { guardar('en-tema', tema); guardar('en-tema-ate', String(proximaVirada())); }
    dispatchEvent(new Event('tema'));
    clearTimeout(trocarTema.t);
    trocarTema.t = setTimeout(() => raiz.classList.remove('trocando-tema'), 520);
  }
  // com a página aberta: na virada do horário (ou ao voltar para a aba), troca sozinho
  function conferirHora() {
    const certo = temaEscolhido() || temaDaHora();
    if (certo !== temaAtual()) trocarTema(certo, false);
  }
  setInterval(conferirHora, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) conferirHora(); });

  /* ---------- Idioma ---------- */
  const doEndereco = new URLSearchParams(location.search).get('lang');
  const salvo = lerSalvo('en-idioma');
  const doNavegador = /^pt\b/i.test(navigator.language || 'pt') ? 'pt' : 'en';
  const idioma = ['pt', 'en'].includes(doEndereco) ? doEndereco : (['pt', 'en'].includes(salvo) ? salvo : doNavegador);
  if (doEndereco === idioma) guardar('en-idioma', idioma);
  raiz.lang = idioma === 'en' ? 'en' : 'pt-BR';

  function trocarIdioma(novo) {
    if (novo === idioma) return;
    guardar('en-idioma', novo);
    const u = new URL(location.href);
    if (novo === 'en') u.searchParams.set('lang', 'en'); else u.searchParams.delete('lang');
    location.href = u.toString();
  }

  // texto em português → inglês (o português é o texto original das páginas)
  const EN = {
    // cabeçalho, menu e rodapé
    'Edson Naves © · Estratégia e identidade de marca': 'Edson Naves © · Brand strategy and identity',
    'Estratégia de marca, naming e identidade verbal e visual para negócios que já entregam valor e precisam ser percebidos, lembrados e escolhidos.':
      'Brand strategy, naming, verbal and visual identity for businesses that already deliver value and need to be noticed, remembered and chosen.',
    'Seu negócio é melhor do que a sua marca faz parecer.': 'Your business is better than your brand makes it look.',
    'Edson Naves, início': 'Edson Naves, home',
    'Principal': 'Main',
    'Projetos': 'Projects',
    'Serviços': 'Services',
    'Método': 'Method',
    'Sobre': 'About',
    'Contato': 'Contact',
    'Depoimentos': 'Testimonials',
    'Dúvidas': 'FAQ',
    'Navegar': 'Navigate',
    'Redes': 'Social',
    'Orçamento': 'Quote',
    'E-mail': 'Email',
    'Voltar ao topo ↑': 'Back to top ↑',
    'Fechar': 'Close',
    'Pronto para construir uma marca que sustenta o que promete?': 'Ready to build a brand that lives up to its promise?',
    'Idioma': 'Language',
    'Tema claro': 'Light mode',
    'Tema': 'Theme',
    'Escuro': 'Dark',
    'Claro': 'Light',
    // carregamento
    'Marcas com fundamento, não só com visual.': 'Brands with substance, not just looks.',
    'Projeto': 'Project',
    'Carregando projeto': 'Loading project',
    // topo
    'Marca': 'Brand',
    'Estratégia': 'Strategy',
    'Role para conhecer': 'Scroll to explore',
    'Solicitar orçamento': 'Request a quote',
    'Ver projetos': 'See projects',
    'Todos os projetos': 'All projects',
    'Projetos · Edson Naves ©': 'Projects · Edson Naves ©',
    'Projetos de estratégia e identidade de marca por Edson Naves.': 'Brand strategy and identity projects by Edson Naves.',
    'Solicitar orçamento · Edson Naves ©': 'Request a quote · Edson Naves ©',
    'Conte um pouco sobre o seu negócio e peça um orçamento de estratégia e identidade de marca.': 'Tell me a little about your business and request a quote for brand strategy and identity.',
    // seções
    'Marcas atendidas': 'Brands served',
    'Ver projeto': 'View project',
    'O que você recebe': 'What you get',
    'Ver serviço': 'View service',
    'Etapas do método': 'Method steps',
    'Etapa': 'Step',
    'Formato ·': 'Format ·',
    'Ficou alguma dúvida?': 'Still have a question?',
    'Arraste para ver mais': 'Drag to see more',
    'Em breve': 'Coming soon',
    'Em construção': 'In progress',
    'Projeto anterior': 'Previous project',
    'Próximo projeto do carrossel': 'Next project',
    'Depoimento anterior': 'Previous testimonial',
    'Próximo depoimento': 'Next testimonial',
    'carrossel': 'carousel',
    'Fazer uma pergunta': 'Ask a question',
    // orçamento
    'Você envia o formulário': 'You send the form',
    'Você responde a aplicação': 'You fill in the application',
    '· 1 minuto': '· 1 minute',
    'Como funciona': 'How it works',
    'Prefere conversar direto?': 'Rather talk directly?',
    'Conversamos sobre o momento da marca': 'We talk about where your brand stands',
    'Apresento a proposta com escopo e investimento': 'I present a proposal with scope and investment',
    'Seu nome *': 'Your name *',
    'Como posso te chamar?': 'What should I call you?',
    'Marca ou empresa *': 'Brand or company *',
    'Nome do negócio': 'Business name',
    'WhatsApp *': 'WhatsApp or phone *',
    '(00) 00000-0000': '+1 555 000 0000',
    'voce@empresa.com': 'you@company.com',
    'O que você precisa? *': 'What do you need? *',
    'Projeto completo': 'Full project',
    'Identidade visual': 'Visual identity',
    'Identidade verbal': 'Verbal identity',
    'Ainda não sei': 'Not sure yet',
    'Momento da marca': 'Brand stage',
    'Marca nova': 'New brand',
    'Reposicionar uma marca existente': 'Repositioning an existing brand',
    'Quando quer começar?': 'When do you want to start?',
    'Agora': 'Now',
    'Em até 30 dias': 'Within 30 days',
    'Em até 3 meses': 'Within 3 months',
    'Só pesquisando': 'Just researching',
    'Conte sobre o negócio': 'Tell me about the business',
    'O que você vende, para quem e o que te incomoda hoje na marca.': 'What you sell, to whom, and what bothers you about your brand today.',
    'Enviar pedido': 'Send request',
    'Enviar pelo WhatsApp': 'Send via WhatsApp',
    'Enviar por e-mail': 'Send by email',
    'Enviando…': 'Sending…',
    'Confira os campos marcados.': 'Please check the highlighted fields.',
    'Recebi seu pedido. Respondo em breve com os próximos passos.': 'Got your request. I will reply soon with the next steps.',
    'Não consegui enviar agora. Tente de novo em instantes': 'Could not send right now. Please try again in a moment',
    ' ou me chame no WhatsApp.': ' or message me on WhatsApp.',
    'Abrimos o WhatsApp com sua mensagem pronta. É só enviar.': 'WhatsApp is open with your message ready. Just hit send.',
    'O canal de envio ainda não foi configurado. Cadastre o WhatsApp ou o e-mail no painel do site.': 'The contact channel is not set up yet.',
    // mensagem que chega no WhatsApp / e-mail
    'Olá, Edson! Vim pelo site.': 'Hi Edson! I found you through your website.',
    'Olá, Edson! Vim pelo site e quero solicitar um orçamento.': 'Hi Edson! I found you through your website and would like a quote.',
    'Nome': 'Name',
    'Marca/empresa': 'Brand/company',
    'Preciso de': 'I need',
    'Momento': 'Stage',
    'Quero começar': 'Start',
    'Sobre o negócio': 'About the business',
    'Pedido de orçamento': 'Quote request',
    // privacidade
    'Política de privacidade': 'Privacy policy',
    'Privacidade': 'Privacy',
    'Política de privacidade · Edson Naves ©': 'Privacy policy · Edson Naves ©',
    'Quais dados o site coleta, para que servem, por quanto tempo ficam guardados e como pedir acesso ou exclusão.':
      'What data this site collects, what it is for, how long it is kept and how to request access or deletion.',
    // página do projeto
    'Projeto · Edson Naves ©': 'Project · Edson Naves ©',
    'Projeto de estratégia e identidade de marca por Edson Naves.': 'Brand strategy and identity project by Edson Naves.',
    '← Todos os projetos': '← All projects',
    'Ficha técnica': 'Credits',
    'Ver no Behance': 'View on Behance',
    'Ver projeto completo': 'View full project',
    'Próximo projeto': 'Next project',
    'Quer uma marca com esse fundamento?': 'Want a brand built on this kind of foundation?',
    'Segmento': 'Industry',
    'Local': 'Location',
    'Ano': 'Year',
    'Escopo': 'Scope',
    'Projeto não': 'Project not',
    'encontrado.': 'found.',
    'O endereço pode ter mudado.': 'The address may have changed.',
    'Ver todos os projetos': 'See all projects',
  };

  const t = (s) => {
    if (idioma !== 'en' || s == null) return s;
    const k = String(s).trim();
    if (!(k in EN)) return s;
    // mantém os espaços das pontas (texto colado em <b>, ícones etc.)
    const ini = String(s).match(/^\s*/)[0], fim = String(s).match(/\s*$/)[0];
    return ini + EN[k] + fim;
  };

  // traduz o texto fixo de um trecho da página (texto e atributos visíveis)
  const ATRIBUTOS = ['placeholder', 'aria-label', 'aria-roledescription', 'alt', 'title', 'data-cursor'];
  function traduzir(escopo = document) {
    if (idioma !== 'en') return;
    if (escopo === document) {
      document.title = t(document.title);
      document.querySelectorAll('meta[name="description"],meta[property^="og:"]').forEach((m) => { m.content = t(m.content); });
    }
    const raizNo = escopo === document ? document.body : escopo;
    const andar = document.createTreeWalker(raizNo, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement && n.parentElement.closest('script,style,textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    for (let n = andar.nextNode(); n; n = andar.nextNode()) {
      if (!n.nodeValue.trim()) continue;
      const novo = t(n.nodeValue);
      if (novo !== n.nodeValue) n.nodeValue = novo;
    }
    raizNo.querySelectorAll('[placeholder],[aria-label],[aria-roledescription],[alt],[title],[data-cursor],input[type=checkbox],input[type=radio]').forEach((el) => {
      ATRIBUTOS.forEach((a) => { if (el.hasAttribute(a)) el.setAttribute(a, t(el.getAttribute(a))); });
      if (el.type === 'checkbox' || el.type === 'radio') el.value = t(el.value);
    });
  }

  /* ---------- Prévia interna ----------
     ?previa=1 no endereço mostra o que ainda não está liberado para o público (ex.: depoimentos
     de exemplo). O aparelho guarda a escolha (abre de novo sem o ?previa e continua vendo);
     ?previa=0 desliga. No computador (localhost) vale sempre. */
  let previa = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const pedido = new URLSearchParams(location.search).get('previa');
  if (pedido === '0') guardar('en-previa', '0');
  else if (pedido !== null) guardar('en-previa', '1');
  previa = previa || lerSalvo('en-previa') === '1';

  window.EN_I18N = { idioma, t, traduzir, trocarIdioma, trocarTema, temaAtual, previa };
})();
