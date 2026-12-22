/* Edson Naves © — página de projeto (projeto.html?p=slug) */
(async function () {
  'use strict';
  const { esc, url, paragrafos, observarRevelar, iniciar, t, traduzir } = window.EN;

  let projetos;
  try { ({ projetos } = await iniciar()); }
  catch (e) { console.error(e); window.__conteudoPronto && window.__conteudoPronto(); return; }

  const slug = new URLSearchParams(location.search).get('p');
  const i = projetos.findIndex((p) => p.slug === slug);
  const p = projetos[i];
  const main = document.getElementById('conteudo');

  if (!p) {
    main.innerHTML = `<section class="secao nao-achou"><div class="moldura">
      <h1 class="titulo">${t('Projeto não')} <em>${t('encontrado.')}</em></h1>
      <p class="sub" style="margin:20px auto 32px">${t('O endereço pode ter mudado.')}</p>
      <a class="btn branco" href="projetos.html">${t('Ver todos os projetos')}</a></div></section>`;
    window.__conteudoPronto && window.__conteudoPronto();
    return;
  }

  document.title = `${p.nome} · Edson Naves ©`;
  const desc = document.querySelector('meta[name="description"]');
  if (desc && p.resumo) desc.content = p.resumo;
  const cgProj = document.querySelector('.cg-projeto');
  if (cgProj) cgProj.textContent = p.nome;

  /* Topo */
  main.querySelector('.pj-nome').textContent = p.nome;
  main.querySelector('.pj-frase').textContent = p.frase || '';
  const meta = [
    [t('Segmento'), p.segmento], [t('Local'), p.local], [t('Ano'), p.ano], [t('Escopo'), (p.servicos || []).join(', ')],
  ].filter(([, v]) => v);
  main.querySelector('.pj-meta').innerHTML = meta.map(([k, v]) => `<div><small>${k}</small><span>${esc(v)}</span></div>`).join('');

  const video = main.querySelector('.pj-video');
  const vid = String(p.video_vimeo || '').replace(/\D/g, '');
  if (/\.(mp4|webm)$/i.test(p.video_topo || '')) {
    // motion servido pelo próprio site: começa na hora
    video.hidden = false;
    video.innerHTML = `<video class="tocando" src="${esc(url(p.video_topo))}" poster="${esc(url(p.video_topo.replace(/\.(mp4|webm)$/i, '.jpg')))}" aria-label="${esc(p.nome)}" muted loop playsinline autoplay preload="auto"></video>`;
    const v = video.querySelector('video');
    v.muted = true;
    const tocar = () => { if (!document.hidden && v.paused) v.play().catch(() => {}); };
    tocar();
    document.addEventListener('visibilitychange', tocar);
    addEventListener('pageshow', tocar);
  } else if (vid) {
    video.hidden = false;
    // a capa fica no lugar até o Vimeo avisar que está tocando
    video.innerHTML = `${p.capa ? `<img src="${esc(url(p.capa))}" alt="">` : ''}<iframe src="https://player.vimeo.com/video/${vid}?background=1&autoplay=1&loop=1&muted=1&autopause=0&dnt=1" title="${esc(p.nome)}" allow="autoplay; fullscreen; picture-in-picture"></iframe>`;
    const VIMEO = 'https://player.vimeo.com', quadro = video.querySelector('iframe');
    const mostrar = () => quadro.classList.add('tocando');
    addEventListener('message', (e) => {
      if (e.origin !== VIMEO || e.source !== quadro.contentWindow) return;
      let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      if (d && d.event === 'ready') quadro.contentWindow.postMessage('{"method":"addEventListener","value":"playProgress"}', VIMEO);
      if (d && d.event === 'playProgress') mostrar();
    });
    setTimeout(mostrar, 8000); // se o aviso não vier, mostra o player assim mesmo
    // o celular pausa o vídeo quando a aba vai para o fundo: ao voltar, manda tocar de novo
    const tocar = () => { const f = video.querySelector('iframe'); if (!document.hidden && f && f.contentWindow) f.contentWindow.postMessage('{"method":"play"}', 'https://player.vimeo.com'); };
    document.addEventListener('visibilitychange', tocar);
    addEventListener('pageshow', tocar);
  } else if (p.capa) {
    video.hidden = false;
    video.innerHTML = `<img src="${esc(url(p.capa))}" alt="${esc(p.nome)}" style="width:100%;height:100%;object-fit:cover">`;
  }

  /* Textos */
  main.querySelector('.pj-textos').innerHTML = (p.textos || []).map((t) => `
    <div class="pj-bloco-texto revelar">
      <h2>${esc(t.titulo)}</h2>
      <div class="paragrafos">${paragrafos(t.texto)}</div>
    </div>`).join('');
  if (!(p.textos || []).length) main.querySelector('.pj-textos').closest('section').remove();

  /* Galeria: imagens e vídeos (mp4/webm) */
  const ehVideo = (f) => /\.(mp4|webm|mov)(\?|$)/i.test(f || '');
  main.querySelector('.pj-galeria').innerHTML = (p.galeria || []).filter((g) => g && g.arquivo).map((g) => {
    const cls = g.largura === 'metade' ? ' class="metade revelar"' : ' class="revelar"';
    const midia = ehVideo(g.arquivo)
      ? `<video src="${esc(url(g.arquivo))}" poster="${esc(url(g.arquivo.replace(/\.(mp4|webm|mov)$/i, '.jpg')))}" muted loop playsinline autoplay preload="metadata"></video>`
      : `<img src="${esc(url(g.arquivo))}" alt="${esc(g.legenda || p.nome)}" loading="lazy" decoding="async">`;
    return `<figure${cls}>${midia}${g.legenda ? `<figcaption>${esc(g.legenda)}</figcaption>` : ''}</figure>`;
  }).join('');

  // Vídeos só tocam quando aparecem na tela
  const obsVideo = new IntersectionObserver((ents) => ents.forEach((en) => {
    const v = en.target; if (en.isIntersecting) v.play().catch(() => {}); else v.pause();
  }), { threshold: 0.15 });
  main.querySelectorAll('.pj-galeria video').forEach((v) => obsVideo.observe(v));

  /* Créditos */
  if ((p.creditos || []).length || p.link_externo) {
    const box = main.querySelector('.pj-creditos');
    box.hidden = false;
    box.querySelector('dl').innerHTML = (p.creditos || []).map((c) => `<dt>${esc(c.funcao)}</dt><dd>${esc(c.nome)}</dd>`).join('');
    if (p.link_externo) {
      const a = box.querySelector('.pj-externo');
      a.hidden = false; a.href = p.link_externo;
      if (!/behance/.test(p.link_externo)) a.firstChild.textContent = t('Ver projeto completo') + ' ';
    }
  }

  /* Próximo projeto */
  if (projetos.length > 1) {
    const prox = projetos[(i + 1) % projetos.length];
    const a = main.querySelector('.pj-proximo');
    a.hidden = false;
    a.href = 'projeto.html?p=' + encodeURIComponent(prox.slug);
    a.querySelector('h2').textContent = prox.nome;
    a.querySelector('img').src = url(prox.capa);
  }

  traduzir(document);

  // Libera a tela de carregamento quando as primeiras imagens chegarem
  const primeiras = [...main.querySelectorAll('.pj-galeria img')].slice(0, 2);
  primeiras.forEach((im) => { im.loading = 'eager'; });
  await Promise.race([
    Promise.all(primeiras.map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; })))),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
  window.__conteudoPronto && window.__conteudoPronto();
  observarRevelar();
})();
