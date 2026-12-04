/* Edson Naves © — símbolo em 3D desenhado só pelas arestas (traço branco), ao lado do texto do topo,
   com rótulos técnicos nas pontas das três barras (estratégia, identidade verbal, identidade visual).
   Gira devagar sozinho e acompanha o mouse. As linhas escondidas atrás do volume não aparecem,
   como num desenho técnico. */
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const PROFUNDIDADE = 0.32;   // espessura do símbolo (largura total = 2)
const TRACO = 1.15;          // espessura da linha em px
const OPACIDADE = 0.62;      // branco suave; fica ao lado do texto, não atrás
const CURVA = 72;            // segmentos por curva

const avisar = (ok) => { window.__logo3d = ok ? 'ok' : 'falhou'; document.dispatchEvent(new Event('logo3d')); };

/* ---------- 2D: contornos do símbolo e a borda da união das partes ---------- */
function poligonos(svgTexto) {
  const dados = new SVGLoader().parse(svgTexto);
  const formas = [];
  for (const path of dados.paths) for (const s of SVGLoader.createShapes(path)) {
    const ex = s.extractPoints(CURVA);
    formas.push({ shape: s, outer: ex.shape, holes: ex.holes });
  }
  // normaliza: centro na origem, largura maior = 2, y para cima
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of formas) for (const p of f.outer) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const e = 2 / Math.max(maxX - minX, maxY - minY), cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const conv = (pts) => pts.map((p) => new THREE.Vector2((p.x - cx) * e, -(p.y - cy) * e));
  return formas.map((f) => ({ outer: conv(f.outer), holes: f.holes.map(conv) }));
}

function dentroPoligono(p, pts) {
  let d = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) d = !d;
  }
  return d;
}
const dentroForma = (p, f) => dentroPoligono(p, f.outer) && !f.holes.some((h) => dentroPoligono(p, h));
const dentroUniao = (p, formas) => formas.some((f) => dentroForma(p, f));

/* Percorre cada aresta em passos curtos e guarda só os trechos que separam "dentro" de "fora" da união:
   assim as partes que se sobrepõem (barras entrando no anel) viram um único desenho limpo. */
function bordaDaUniao(formas) {
  const PASSO = 0.004, EPS = 0.0025;
  const trechos = [];
  const n = new THREE.Vector2(), m = new THREE.Vector2(), q = new THREE.Vector2();
  for (const f of formas) for (const anel of [f.outer, ...f.holes]) {
    for (let i = 0; i < anel.length; i++) {
      const a = anel[i], b = anel[(i + 1) % anel.length];
      const len = a.distanceTo(b);
      if (len < 1e-6) continue;
      n.set(-(b.y - a.y) / len, (b.x - a.x) / len);
      const k = Math.max(1, Math.ceil(len / PASSO));
      let inicio = null;
      for (let s = 0; s < k; s++) {
        const t0 = s / k, t1 = (s + 1) / k;
        m.lerpVectors(a, b, (t0 + t1) / 2);
        const lado1 = dentroUniao(q.copy(m).addScaledVector(n, EPS), formas);
        const lado2 = dentroUniao(q.copy(m).addScaledVector(n, -EPS), formas);
        const borda = lado1 !== lado2;
        if (borda && inicio === null) inicio = t0;
        if ((!borda || s === k - 1) && inicio !== null) {
          const fim = borda ? t1 : t0;
          trechos.push([a.clone().lerp(b, inicio), a.clone().lerp(b, fim)]);
          inicio = null;
        }
      }
    }
  }
  return trechos;
}

/* Quinas: pontos onde a borda muda de direção de forma marcada recebem uma aresta de profundidade. */
function quinas(trechos) {
  const pontas = [];
  for (const [a, b] of trechos) {
    const d = b.clone().sub(a).normalize();
    pontas.push({ p: a, d }, { p: b, d: d.clone().negate() });
  }
  const TOL = 0.012, LIM = Math.cos((24 * Math.PI) / 180);
  const usados = new Set(), res = [];
  for (let i = 0; i < pontas.length; i++) {
    if (usados.has(i)) continue;
    const grupo = [i];
    for (let j = i + 1; j < pontas.length; j++) if (!usados.has(j) && pontas[i].p.distanceTo(pontas[j].p) < TOL) grupo.push(j);
    grupo.forEach((g) => usados.add(g));
    if (grupo.length < 2) continue;
    // duas direções saindo do ponto: se não forem opostas (linha reta), é quina
    const d1 = pontas[grupo[0]].d, d2 = pontas[grupo[1]].d;
    if (-d1.dot(d2) < LIM) res.push(pontas[grupo[0]].p);
  }
  return res;
}

/* ---------- 3D ---------- */
function montarSimbolo(svgTexto) {
  const formas = poligonos(svgTexto);
  const trechos = bordaDaUniao(formas);
  const z = PROFUNDIDADE / 2;
  const pos = [];
  for (const [a, b] of trechos) {
    pos.push(a.x, a.y, z, b.x, b.y, z);
    pos.push(a.x, a.y, -z, b.x, b.y, -z);
  }
  for (const p of quinas(trechos)) pos.push(p.x, p.y, z, p.x, p.y, -z);

  const grupo = new THREE.Group();

  // volume preto (mesma cor do fundo) que esconde as linhas de trás
  const shapes = formas.map((f) => {
    const s = new THREE.Shape(f.outer);
    f.holes.forEach((h) => s.holes.push(new THREE.Path(h)));
    return s;
  });
  const vol = new THREE.ExtrudeGeometry(shapes, { depth: PROFUNDIDADE * 0.995, bevelEnabled: false, curveSegments: CURVA });
  vol.translate(0, 0, -PROFUNDIDADE * 0.995 / 2);
  const ocultar = new THREE.Mesh(vol, new THREE.MeshBasicMaterial({
    color: 0x040404, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  }));
  grupo.add(ocultar);

  const geo = new LineSegmentsGeometry().setPositions(pos);
  const mat = new LineMaterial({ color: 0xf2f2f2, linewidth: TRACO, transparent: true, opacity: OPACIDADE, depthTest: true });
  const linhas = new LineSegments2(geo, mat);
  grupo.add(linhas);
  // acompanha a chave de tema: o volume tem a cor do fundo e as arestas a cor do texto
  const cores = () => {
    const css = getComputedStyle(document.documentElement);
    ocultar.material.color.set(css.getPropertyValue('--preto').trim() || '#040404');
    mat.color.set(css.getPropertyValue('--claro').trim() || '#f2f2f2');
  };
  cores();
  addEventListener('tema', cores);
  return { grupo, mat };
}

async function montar(canvas) {
  const caixa = canvas.parentElement;
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = await fetch(canvas.dataset.svg).then((r) => r.text());

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 0, 6);

  const { grupo, mat } = montarSimbolo(svg);
  const raiz = new THREE.Group();
  raiz.add(grupo);
  cena.add(raiz);

  // caixa de referência (coluna da direita) e rótulos técnicos presos às pontas das três barras
  const hero = caixa.closest('section') || document.body;
  const caixaAlvo = hero.querySelector('.hero-alvo') || caixa;
  const guias = hero.querySelector('.hero-guias');
  const rotulos = [...hero.querySelectorAll('.hero-rotulos li')];
  const NS = 'http://www.w3.org/2000/svg';
  // pontas das três barras (rótulo à direita) e o topo do círculo, que é a marca (rótulo para cima)
  const PONTAS = [[0.998, 0.761], [0.998, 0], [0.998, -0.759], [-0.309, 0.696]];
  const pontaDe = (li) => {
    const [x, y] = PONTAS[Number(li.dataset.ponta)];
    return new THREE.Vector3(x, y, PROFUNDIDADE / 2);
  };
  const pontas = rotulos.map(pontaDe);
  const tracos = rotulos.map(() => {
    const l = document.createElementNS(NS, 'line'), c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', '2.5');
    guias?.append(l, c);
    return { l, c };
  });
  const temRotulos = () => guias && getComputedStyle(guias).display !== 'none';

  let sujo = true, larg = 1, alt = 1;
  const ajustar = () => {
    const r = caixa.getBoundingClientRect();
    larg = Math.max(1, r.width); alt = Math.max(1, r.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(larg, alt, false);
    camera.aspect = larg / alt;
    camera.updateProjectionMatrix();
    mat.resolution.set(larg, alt);
    // encaixa o símbolo na caixa da direita (px → unidades da cena no plano z = 0)
    const a = caixaAlvo.getBoundingClientRect();
    const unid = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z) / alt;
    raiz.scale.setScalar(Math.min((a.width * unid) / 2, (a.height * unid) / 1.665) * 0.96);
    raiz.position.set((a.left + a.width / 2 - r.left - larg / 2) * unid, -(a.top + a.height / 2 - r.top - alt / 2) * unid, 0);
    guias?.setAttribute('viewBox', `0 0 ${larg} ${alt}`);
    sujo = true;
  };
  const ro = new ResizeObserver(ajustar);
  ro.observe(caixa); ro.observe(caixaAlvo);
  ajustar();
  // A caixa do símbolo pode mudar de LUGAR sem mudar de tamanho (a fonte termina de carregar e o
  // título cresce, a barra do navegador do celular aparece/some…). O ResizeObserver não percebe isso,
  // então a cada quadro confere a posição relativa e reencaixa o símbolo se ela mudou.
  let ultimaCaixa = '';
  const conferirCaixa = () => {
    const r = caixa.getBoundingClientRect(), a = caixaAlvo.getBoundingClientRect();
    const chave = [a.left - r.left, a.top - r.top, a.width, a.height, r.width, r.height].map(Math.round).join();
    if (chave !== ultimaCaixa) { ultimaCaixa = chave; ajustar(); }
  };
  document.fonts?.ready.then(ajustar);
  addEventListener('load', ajustar);

  // mouse: posição normalizada (-1..1); no celular, gira sozinho
  const alvo = { x: 0, y: 0 }, atual = { x: 0, y: 0, rol: 0 };
  addEventListener('pointermove', (e) => {
    alvo.x = (e.clientX / innerWidth) * 2 - 1;
    alvo.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  let visivel = true, inicio = null;
  new IntersectionObserver(([en]) => { visivel = en.isIntersecting; }).observe(caixa);
  document.addEventListener('carregou', () => { inicio = performance.now(); });
  if (!document.documentElement.classList.contains('pre')) inicio = performance.now();

  const suave = (t) => 1 - Math.pow(1 - t, 3);
  const v = new THREE.Vector3();
  let ultimo = performance.now(), tempo = 0;
  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min(0.05, Math.max(0, (agora - ultimo) / 1000)); ultimo = Math.max(ultimo, agora);
    if (visivel) conferirCaixa();
    if (!visivel && !sujo) return;
    tempo += reduzir ? 0 : dt;
    const k = 1 - Math.pow(0.004, dt);
    atual.x += (alvo.x - atual.x) * k;
    atual.y += (alvo.y - atual.y) * k;
    const rol = Math.min(1, scrollY / Math.max(1, caixa.offsetHeight));
    atual.rol += (rol - atual.rol) * k;
    const entrada = inicio == null ? 0 : suave(Math.min(1, (agora - inicio) / 2200));
    const mov = reduzir ? 0 : 1;

    raiz.rotation.y = -0.42 + (1 - entrada) * -1.4 + mov * (Math.sin(tempo * 0.35) * 0.1 + atual.x * 0.42 + atual.rol * 0.5);
    raiz.rotation.x = 0.1 + mov * (Math.sin(tempo * 0.27) * 0.05 + atual.y * 0.24 - atual.rol * 0.2);
    raiz.rotation.z = mov * Math.sin(tempo * 0.2) * 0.02;
    const forca = entrada * (1 - atual.rol * 0.7);
    mat.opacity = OPACIDADE * forca;
    renderer.render(cena, camera);

    // rótulos: projeta a ponta de cada barra na tela e liga com uma linha curta
    if (temRotulos()) {
      raiz.updateMatrixWorld();
      const rv = Math.max(0, (entrada - 0.55) / 0.45) * (1 - atual.rol);
      const linha = larg < 600 ? 14 : 40;
      pontas.forEach((p, i) => {
        v.copy(p).applyMatrix4(grupo.matrixWorld).project(camera);
        const x = (v.x + 1) / 2 * larg, y = (1 - v.y) / 2 * alt;
        const { l, c } = tracos[i];
        c.setAttribute('cx', x); c.setAttribute('cy', y);
        l.style.opacity = c.style.opacity = rv;
        if (rotulos[i].classList.contains('para-cima')) {
          l.setAttribute('x1', x); l.setAttribute('y1', y - 6); l.setAttribute('x2', x); l.setAttribute('y2', y - linha);
          rotulos[i].style.transform = `translate(calc(${x.toFixed(1)}px - 50%), calc(${(y - linha - 8).toFixed(1)}px - 100%))`;
        } else {
          l.setAttribute('x1', x + 6); l.setAttribute('y1', y); l.setAttribute('x2', x + linha); l.setAttribute('y2', y);
          rotulos[i].style.transform = `translate(${(x + linha + 8).toFixed(1)}px, calc(${y.toFixed(1)}px - 50%))`;
        }
        rotulos[i].style.opacity = rv;
      });
    }
    sujo = false;
  }
  requestAnimationFrame(quadro);
  requestAnimationFrame(() => requestAnimationFrame(() => { caixa.classList.add('pronto'); avisar(true); }));
}

const canvas = document.querySelector('canvas[data-logo3d]');
if (canvas) {
  montar(canvas).catch((e) => {
    console.warn('Símbolo 3D indisponível:', e);
    (canvas.closest('section') || canvas.parentElement).classList.add('sem-3d');
    avisar(false);
  });
}
