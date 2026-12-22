/* Calcula o desenho do símbolo 3D uma vez, no computador, e grava em dados.json.
   Assim o celular de quem visita não precisa fazer essa conta ao abrir o site.
   Rodar de novo só se o assets/marca/simbolo.svg mudar: sh _ferramentas/3d/gerar.sh */
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
globalThis.DOMParser = new JSDOM('').window.DOMParser;

const CURVA = 72;            // segmentos por curva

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

const [, , svg, saida] = process.argv;
const formas = poligonos(fs.readFileSync(svg, 'utf8'));
const trechos = bordaDaUniao(formas);
const n = (x) => Math.round(x * 1e6) / 1e6;
const plano = (pts) => pts.flatMap((p) => [n(p.x), n(p.y)]);
fs.writeFileSync(saida, JSON.stringify({
  formas: formas.map((f) => ({ outer: plano(f.outer), holes: f.holes.map(plano) })),
  trechos: trechos.flatMap(plano),
  quinas: plano(quinas(trechos)),
}));
console.log('formas', formas.length, 'trechos', trechos.length, 'bytes', fs.statSync(saida).size);
