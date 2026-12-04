/* =========================================================
   Anéis do método: três anéis em 3D que mudam de forma com a rolagem
   Imersão (anéis concêntricos que respiram em direção ao centro)
   → Diagnóstico (os mesmos anéis deitados e vistos de cima, empilhados como um funil)
   → Expressão (os anéis se juntam num globo que gira)
   No globo, dá para segurar e arrastar (mouse ou dedo): ele gira junto, continua com o embalo
   ao soltar, perde velocidade aos poucos e volta com calma para a pose original.
   Formas do Figma (quadros "Imersão" e globo, 835 × 835) e da referência do funil.
   ========================================================= */
(function () {
  const G = Math.PI / 180;
  // estados: cy = deslocamento vertical (positivo desce), r = raio, ax/ay = giro nos eixos X e Y (graus)
  // raio 1 = 312 px no quadro de 835 px
  const ESTADOS = [
    [ // 01 Imersão
      { cy: 0, r: 1, ax: 0, ay: 0 },
      { cy: 0, r: 0.753, ax: 0, ay: 0 },
      { cy: 0, r: 0.494, ax: 0, ay: 0 },
    ],
    [ // 02 Diagnóstico: deitados e vistos de cima, o maior no alto: um funil
      { cy: -0.425, r: 1, ax: -60, ay: 0 },
      { cy: 0.25, r: 0.75, ax: -60, ay: 0 },
      { cy: 0.675, r: 0.49, ax: -60, ay: 0 },
    ],
    [ // 03 Expressão: contorno, meridiano e equador
      { cy: 0, r: 1, ax: 0, ay: 0 },
      { cy: 0, r: 1, ax: 0, ay: 60 },
      { cy: 0, r: 1, ax: -60, ay: 0 },
    ],
  ];
  const ESCALA = 312 / 835; // raio 1 em relação ao lado do quadro
  const PASSOS = 200;
  const lerp = (a, b, t) => a + (b - a) * t;
  const curva = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function criar(canvas) {
    const ctx = canvas.getContext('2d');
    const semMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alvo = 0, s = 0, giro = 0, t0 = performance.now(), anterior = t0;
    let lado = 0, dpr = 1, visivel = false, quadro = 0;
    // giro feito pela pessoa: guinada (uy, eixo vertical) e arfagem (ux, eixo horizontal), em radianos
    let uy = 0, ux = 0, vy = 0, vx = 0, arrastando = false, pesoGlobo = 0;
    const VOLTA = Math.PI * 2;
    // cor do traço = cor do texto do tema (escuro ou claro)
    const lerCor = () => getComputedStyle(document.documentElement).getPropertyValue('--claro').trim() || '#f2f2f2';
    let cor = lerCor();
    addEventListener('tema', () => { cor = lerCor(); if (!visivel) desenhar(performance.now()); });

    function medir() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, devicePixelRatio || 1);
      lado = Math.min(r.width, r.height);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    }

    // um anel: círculo no plano XY, girado em X e depois em Y; z positivo vem para frente
    function desenharAnel(a, alfa) {
      const R = lado * ESCALA * dpr;
      const ox = canvas.width / 2, oy = canvas.height / 2 + a.cy * R;
      const cX = Math.cos(a.ax * G), sX = Math.sin(a.ax * G);
      const cY = Math.cos(a.ay * G), sY = Math.sin(a.ay * G);
      const gcY = Math.cos(a.gy || 0), gsY = Math.sin(a.gy || 0), gcX = Math.cos(a.gx || 0), gsX = Math.sin(a.gx || 0);
      let nivel = -1, px = 0, py = 0;
      for (let k = 0; k <= PASSOS; k++) {
        const u = (k / PASSOS) * Math.PI * 2;
        const x0 = Math.cos(u) * a.r, y0 = Math.sin(u) * a.r;
        const y1 = y0 * cX, z1 = y0 * sX;
        let x2 = x0 * cY + z1 * sY, z2 = -x0 * sY + z1 * cY, y2 = y1;
        if (a.gy || a.gx) {
          const x3 = x2 * gcY + z2 * gsY, z3 = -x2 * gsY + z2 * gcY;
          y2 = y1 * gcX - z3 * gsX; z2 = y1 * gsX + z3 * gcX; x2 = x3;
        }
        const x = ox + x2 * R, y = oy - y2 * R;
        // a metade de trás fica mais apagada: dá a leitura de volume
        const fundo = Math.max(0, -z2 / (a.r || 1));
        const n = Math.round((1 - 0.6 * fundo) * 6);
        if (k > 0) {
          if (n !== nivel) {
            if (nivel >= 0) ctx.stroke();
            ctx.globalAlpha = alfa * (n / 6);
            ctx.beginPath(); ctx.moveTo(px, py); nivel = n;
          }
          ctx.lineTo(x, y);
        }
        px = x; py = y;
      }
      ctx.stroke();
    }

    function desenhar(agora) {
      // o tempo entre quadros nunca pode ser negativo (chamadas fora do requestAnimationFrame)
      const dt = Math.min(0.05, Math.max(0, (agora - anterior) / 1000)); anterior = Math.max(anterior, agora);
      if (!Number.isFinite(s)) s = alvo;
      const t = semMov ? 0 : (agora - t0) / 1000;
      // segue a rolagem com atraso suave
      s += (alvo - s) * (semMov ? 1 : 1 - Math.pow(0.0015, dt));
      if (Math.abs(alvo - s) < 0.0005) s = alvo;

      const k = Math.min(1, Math.floor(s)), f = curva(Math.min(1, Math.max(0, s - k)));
      const pesoA = Math.max(0, 1 - s);
      const pesoB = Math.max(0, 1 - Math.abs(s - 1));
      const pesoC = Math.max(0, s - 1);

      // o globo gira só quando está formado; fora disso volta a uma posição de descanso
      pesoGlobo = pesoC;
      // física do arraste: embalo com atrito; quando quase parado, uma mola leve leva de volta à pose
      if (!arrastando) {
        const parando = Math.max(0, 1 - Math.abs(vy) / 2.5);
        const casaY = Math.round(uy / VOLTA) * VOLTA;
        vy += (-(uy - casaY) * 2.6 * parando - vy * 0.85) * dt;
        vx += (-ux * 5 - vx * 2.4) * dt;
        uy += vy * dt; ux += vx * dt;
        if (pesoC < 0.5) { uy += (casaY - uy) * Math.min(1, dt * 3); ux *= 1 - Math.min(1, dt * 3); vy *= 0.9; vx *= 0.9; }
      }

      if (pesoC > 0.985 && !semMov) giro += dt * 0.9;
      else { const casa = Math.round(giro / Math.PI) * Math.PI; giro += (casa - giro) * (1 - Math.pow(0.02, dt)); }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = cor;
      ctx.lineWidth = Math.max(1, lado / 520) * dpr;
      ctx.lineCap = 'round';

      ESTADOS[0].forEach((_, i) => {
        const a = ESTADOS[k][i], b = ESTADOS[k + 1][i];
        const anel = {
          cy: lerp(a.cy, b.cy, f), r: lerp(a.r, b.r, f),
          ax: lerp(a.ax, b.ax, f), ay: lerp(a.ay, b.ay, f),
        };
        if (!semMov) {
          // Imersão: uma onda que contrai os anéis de fora para dentro
          anel.r *= 1 - pesoA * 0.045 * (0.5 + 0.5 * Math.sin(t * 1.5 - i * 1.15));
          // Diagnóstico: o funil inclina e flutua de leve
          anel.ax += pesoB * 5 * Math.sin(t * 0.7 + i * 0.6);
          anel.cy += pesoB * 0.018 * Math.sin(t * 0.9 - i * 0.8);
        }
        if (i === 1) anel.ay += (giro / G) * Math.min(1, pesoC); // o meridiano gira
        // meridiano e equador seguem o arraste (o contorno é a silhueta da esfera: fica parado)
        if (i > 0) { const w = Math.min(1, pesoC); anel.gy = uy * w; anel.gx = ux * w; }
        desenharAnel(anel, 1);
      });

      if (visivel) quadro = requestAnimationFrame(desenhar);
    }

    /* ---------- arrastar o globo ---------- */
    // no celular o dedo na vertical continua rolando a página; na horizontal gira o globo
    canvas.style.touchAction = 'pan-y';
    let px0 = 0, py0 = 0, t0a = 0, id = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (pesoGlobo < 0.6 || (e.pointerType === 'mouse' && e.button !== 0)) return;
      arrastando = true; id = e.pointerId; px0 = e.clientX; py0 = e.clientY; t0a = performance.now();
      vy = vx = 0;
      try { canvas.setPointerCapture(id); } catch (err) { /* sem captura */ }
      if (e.pointerType === 'mouse') e.preventDefault();
      canvas.classList.add('girando');
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!arrastando || e.pointerId !== id) return;
      const agora = performance.now(), dtp = Math.max(1, agora - t0a) / 1000;
      const k = Math.PI / Math.max(120, lado);   // arrastar um diâmetro ≈ meia volta
      const dy = (e.clientX - px0) * k, dx = (e.clientY - py0) * k;
      uy += dy;
      ux = Math.max(-1.3, Math.min(1.3, ux + (e.pointerType === 'mouse' ? dx : 0)));
      // velocidade suavizada, para o embalo ao soltar
      vy = vy * 0.6 + (dy / dtp) * 0.4;
      vx = e.pointerType === 'mouse' ? vx * 0.6 + (dx / dtp) * 0.4 : 0;
      px0 = e.clientX; py0 = e.clientY; t0a = agora;
    });
    const soltar = (e) => {
      if (!arrastando || (e && e.pointerId !== id)) return;
      arrastando = false; canvas.classList.remove('girando');
      // soltou parado: sem embalo
      if (performance.now() - t0a > 90) { vy = 0; vx = 0; }
      vy = Math.max(-14, Math.min(14, vy)); vx = Math.max(-8, Math.min(8, vx));
    };
    canvas.addEventListener('pointerup', soltar);
    canvas.addEventListener('pointercancel', soltar);
    canvas.addEventListener('lostpointercapture', soltar);

    medir();
    addEventListener('resize', () => { medir(); if (!visivel) desenhar(performance.now()); });
    new IntersectionObserver(([e]) => {
      const era = visivel; visivel = e.isIntersecting;
      if (visivel && !era) { anterior = performance.now(); quadro = requestAnimationFrame(desenhar); }
      if (!visivel) cancelAnimationFrame(quadro);
    }).observe(canvas);

    return {
      // valor contínuo de 0 (Imersão) a 2 (Expressão)
      ir(v) { alvo = Math.max(0, Math.min(2, v)); },
      pular(v) { alvo = s = Math.max(0, Math.min(2, v)); },
    };
  }

  window.EN_aneis = criar;
})();
