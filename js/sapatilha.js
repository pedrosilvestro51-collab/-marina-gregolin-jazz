/* =====================================================================
   SAPATILHA · uma sapatilha de ponta pequena, pendurada pela fita
   - parada, ela fica pendurada no alto do palco, balançando de leve
   - com o mouse dentro do início, a fita passa para o cursor e a
     sapatilha vai junto, balançando como um pêndulo
   - um clique ou toque no palco faz a sapatilha dar uma pirueta
   - a rolagem da página também a faz balançar
   Canvas 2D, sem biblioteca. O estado { pausado, queda, alpha } é
   animado de fora (GSAP, em js/main.js).
   ===================================================================== */

/* Desenho da sapatilha (vista de lado, um pouco de cima): comprimento
   100 unidades, do calcanhar (x = 0) à ponta (x = 100); y negativo é para cima. */
const CONTORNO = 'M8 14 C2 12 -1 4 0 -4 C1 -11 3 -15 7 -16 C22 -22 45 -20 61 -11 C74 -9 86 -7 95 -4 C99 -2.5 101.5 1 101 5 C100.5 9 98 11.5 94 12 C72 13.5 46 13 30 13.5 C20 14 13 15.5 8 14 Z';
const ABERTURA = 'M7 -15.5 C22 -21.5 45 -19.5 60 -11 C47 -6.5 26 -6 9 -11.5 C7.5 -12.5 7 -14 7 -15.5 Z';
const CALCANHAR = 'M9 -11.5 C14 -9.5 20 -8.4 27 -7.8';      // borda de cá da abertura
const LACO = 'M58 -10.5 C55 -15 52 -13 56 -10.2 M58 -10.5 C61 -15 64 -13 60 -10.2';
const BRILHO = 'M66 -2.5 C77 -2.5 88 -0.5 96 2.5';
const BRILHO2 = 'M10 -2 C20 -1.5 34 -1 48 -1.2';
const SOLA = 'M24 12.6 C48 11.6 72 12 93 11.6';
const PRESA = [12, -13];          // onde as fitas estão costuradas (perto do calcanhar)
const BASE = 0.95;                // inclinação da sapatilha pendurada (rad): ponta para baixo e para a direita
const DIST_CENTRO = 30;           // distância da costura ao centro de massa (unidades do desenho)

const COR = [122, 213, 208], CLARO = [214, 247, 244], FOSCO = [52, 140, 136];   // cetim turquesa (a cor do logo)
const mistura = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const limite = (v, a, b) => Math.max(a, Math.min(b, v));

export function criarSapatilha(container, estado, opcoes = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'sapatilha';
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const toque = !matchMedia('(hover: hover) and (pointer: fine)').matches;

  const contorno = new Path2D(CONTORNO), abertura = new Path2D(ABERTURA), calcanhar = new Path2D(CALCANHAR);
  const laco = new Path2D(LACO), brilho = new Path2D(BRILHO), brilho2 = new Path2D(BRILHO2), sola = new Path2D(SOLA);

  let w = 1, h = 1, dpr = 1, tam = 52, esc = 0.52;
  let casa = { x: 0, y: 0 };                 // de onde a fita desce quando ninguém mexe
  const N = 12;                              // pontos da fita que segura a sapatilha
  const N2 = 9;                              // pontos da outra fita, solta
  const fita = Array.from({ length: N }, () => ({ x: 0, y: 0, px: 0, py: 0 }));
  const solta = Array.from({ length: N2 }, () => ({ x: 0, y: 0, px: 0, py: 0 }));
  const corpo = { x: 0, y: 0, px: 0, py: 0 };  // centro de massa da sapatilha
  const mao = { x: 0, y: 0 };                // ponta de cima da fita (casa ou cursor)
  let modo = 'casa', compAtual = 0, desbotar = 1;
  let mouse = null;                           // última posição do mouse na tela
  let tempo = 0, giro = 0, girando = false;

  function medir() {
    const r = container.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    const celular = w < 700;
    tam = celular ? limite(w * 0.15, 50, 62) : limite(w * 0.05, 60, 84);
    esc = tam / 100;
    // ao lado do "MARINA" no computador; acima do nome no celular
    casa = celular ? { x: w * 0.76, y: 68 } : { x: w * 0.74, y: 84 };
  }

  const compCasa = () => Math.max(tam, (w < 700 ? h * 0.25 : h * 0.36) - casa.y - tam * 0.2);
  const compMao = () => tam * 1.15;

  function posicionar(dx = 0) {
    compAtual = compCasa();
    mao.x = casa.x; mao.y = casa.y;
    const seg = compAtual / (N - 1);
    fita.forEach((p, i) => {
      p.x = p.px = casa.x + dx * (i / (N - 1));
      p.y = p.py = casa.y + seg * i;
    });
    const fim = fita[N - 1];
    corpo.x = corpo.px = fim.x + Math.cos(Math.PI / 2) * DIST_CENTRO * esc + dx * 0.3;
    corpo.y = corpo.py = fim.y + DIST_CENTRO * esc;
    solta.forEach((p) => { p.x = p.px = fim.x; p.y = p.py = fim.y; });
  }

  function restringir(a, b, d, pa) {           // pa = quanto do ajuste vai para "a"
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const k = (dist - d) / dist;
    a.x += dx * k * pa; a.y += dy * k * pa;
    b.x -= dx * k * (1 - pa); b.y -= dy * k * (1 - pa);
  }

  function integrar(p, g, vento, atrito) {
    const vx = (p.x - p.px) * atrito, vy = (p.y - p.py) * atrito;
    p.px = p.x; p.py = p.y;
    p.x += vx + vento; p.y += vy + g;
  }

  function passo() {
    tempo += 1 / 60;
    // de onde a fita é segurada: o cursor (se estiver no palco) ou a casa
    let alvoX = casa.x, alvoY = casa.y, novoModo = 'casa';
    if (mouse && !toque) {
      const r = container.getBoundingClientRect();
      const mx = mouse.x - r.left, my = mouse.y - r.top;
      if (mx > 0 && mx < w && my > 0 && my < h) { alvoX = mx; alvoY = my; novoModo = 'mao'; }
    }
    modo = novoModo;
    const suave = modo === 'mao' ? 0.35 : 0.06;
    mao.x += (alvoX - mao.x) * suave; mao.y += (alvoY - mao.y) * suave;
    compAtual += ((modo === 'mao' ? compMao() : compCasa()) - compAtual) * 0.05;
    desbotar += ((modo === 'mao' ? 0.15 : 1) - desbotar) * 0.08;

    const g = 0.32 * (1 + (estado.queda || 0) * 1.5);
    const brisa = Math.sin(tempo * 0.8) * 0.018 + Math.sin(tempo * 2.1) * 0.008;

    fita[0].x = mao.x; fita[0].y = mao.y; fita[0].px = mao.x; fita[0].py = mao.y;
    for (let i = 1; i < N; i++) integrar(fita[i], g * 0.6, brisa * (i / N), 0.985);
    integrar(corpo, g, brisa * 0.6, 0.988);

    const seg = compAtual / (N - 1);
    for (let it = 0; it < 10; it++) {
      fita[0].x = mao.x; fita[0].y = mao.y;
      for (let i = 0; i < N - 1; i++) restringir(fita[i], fita[i + 1], seg, i === 0 ? 0 : 0.5);
      restringir(fita[N - 1], corpo, DIST_CENTRO * esc, 0.75);
    }

    // a outra fita sai do mesmo ponto e cai solta, atrás da sapatilha
    const fim = fita[N - 1];
    solta[0].x = fim.x; solta[0].y = fim.y; solta[0].px = fim.x; solta[0].py = fim.y;
    for (let i = 1; i < N2; i++) integrar(solta[i], g * 0.5, brisa * 1.6 * (i / N2), 0.975);
    const seg2 = (tam * 0.95) / (N2 - 1);
    for (let it = 0; it < 6; it++) {
      solta[0].x = fim.x; solta[0].y = fim.y;
      for (let i = 0; i < N2 - 1; i++) restringir(solta[i], solta[i + 1], seg2, i === 0 ? 0 : 0.5);
    }

    if (girando) {
      giro += 1 / 60 / 0.95;
      if (giro >= 1) { giro = 0; girando = false; }
    }
  }

  /* fita de cetim: curva suave com torção (frente brilhante, verso fosco) */
  function amostrar(pts, sub) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < sub; k++) {
        const u = k / sub, u2 = u * u, u3 = u2 * u;
        out.push({
          x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * u + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3),
          y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * u + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3),
        });
      }
    }
    out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
    return out;
  }

  function desenharFita(pts, largura, fase, corte) {
    const a = amostrar(pts, 4), n = a.length;
    let s = 0;
    const lados = a.map((p, i) => {
      if (i > 0) s += Math.hypot(p.x - a[i - 1].x, p.y - a[i - 1].y);
      const q0 = a[Math.max(0, i - 1)], q1 = a[Math.min(n - 1, i + 1)];
      const tx = q1.x - q0.x, ty = q1.y - q0.y, l = Math.hypot(tx, ty) || 1;
      const c = Math.cos(fase + s * 0.028 + tempo * 1.1);
      const meia = (largura * (0.38 + 0.62 * Math.abs(c))) / 2;
      const cor = c >= 0 ? mistura(COR, CLARO, Math.pow(c, 8) * 0.85) : mistura(COR, FOSCO, 0.3 + 0.45 * -c);
      return { x: p.x, y: p.y, nx: -ty / l * meia, ny: tx / l * meia, tx: tx / l, ty: ty / l, meia, cor, s };
    });
    for (let i = 0; i < n - 1; i++) {
      const A = lados[i], B = lados[i + 1];
      ctx.fillStyle = ctx.strokeStyle = rgba(A.cor, 1);
      ctx.beginPath();
      ctx.moveTo(A.x + A.nx, A.y + A.ny);
      ctx.lineTo(B.x + B.nx, B.y + B.ny);
      if (corte && i === n - 2) ctx.lineTo(B.x - B.tx * B.meia * 1.8, B.y - B.ty * B.meia * 1.8);   // corte em V
      ctx.lineTo(B.x - B.nx, B.y - B.ny);
      ctx.lineTo(A.x - A.nx, A.y - A.ny);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
  }

  function desenharSapatilha() {
    const fim = fita[N - 1];
    const pend = Math.atan2(corpo.y - fim.y, corpo.x - fim.x);      // ~90° quando está parada
    const incl = BASE + (pend - Math.PI / 2) * 0.85;
    const e = giro < 0.5 ? 2 * giro * giro : 1 - 2 * (1 - giro) * (1 - giro);
    const pirueta = girando ? Math.cos(e * Math.PI * 2) : 1;
    ctx.save();
    ctx.translate(fim.x, fim.y);
    ctx.rotate(pend);
    ctx.scale(1, pirueta);                      // a pirueta gira em volta do eixo em que ela pende
    ctx.rotate(incl - pend);
    ctx.scale(esc, esc);
    ctx.translate(-PRESA[0], -PRESA[1]);

    ctx.shadowColor = 'rgba(0,0,0,.5)';
    ctx.shadowBlur = 10 * esc * dpr;
    ctx.shadowOffsetY = 4 * esc * dpr;
    const grad = ctx.createLinearGradient(0, -18, 0, 15);
    grad.addColorStop(0, rgba(CLARO, 1));
    grad.addColorStop(0.45, rgba(COR, 1));
    grad.addColorStop(1, rgba(FOSCO, 1));
    ctx.fillStyle = grad;
    ctx.fill(contorno);
    ctx.shadowColor = 'transparent';

    const forro = ctx.createLinearGradient(8, 0, 60, 0);
    forro.addColorStop(0, 'rgba(18,66,64,1)');
    forro.addColorStop(1, 'rgba(46,116,112,1)');
    ctx.fillStyle = forro;                      // forro, visto pela abertura
    ctx.fill(abertura);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(236,255,252,.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke(calcanhar);
    ctx.strokeStyle = 'rgba(242,255,253,.75)';
    ctx.lineWidth = 2.6;
    ctx.stroke(brilho);
    ctx.strokeStyle = 'rgba(242,255,253,.35)';
    ctx.lineWidth = 2;
    ctx.stroke(brilho2);
    ctx.strokeStyle = 'rgba(22,74,71,.95)';
    ctx.lineWidth = 2;
    ctx.stroke(sola);
    ctx.strokeStyle = 'rgba(222,249,246,.9)';
    ctx.lineWidth = 1.3;
    ctx.stroke(laco);                           // lacinho do cordão na frente da abertura
    ctx.restore();
  }

  function desenhar() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const queda = estado.queda || 0;
    const alpha = (estado.alpha == null ? 1 : estado.alpha) * (1 - limite((queda - 0.45) * 2, 0, 1));
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 0.6;
    ctx.lineJoin = 'round';
    const largura = tam * 0.075;
    desenharFita(solta, largura, 2.1, true);
    desenharSapatilha();
    ctx.lineWidth = 0.6;
    desenharFita(fita, largura, 0, false);
    // o começo da fita some no escuro (no alto do palco) ou nasce do cursor
    const sumir = 70 * desbotar;
    if (sumir > 2) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      const g = ctx.createLinearGradient(0, mao.y, 0, mao.y + sumir);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(mao.x - 50, mao.y - 50, 100, sumir + 50);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  medir();

  if (opcoes.estatica) {
    /* movimento reduzido: pendurada e parada */
    const parar = () => { posicionar(0); for (let i = 0; i < 400; i++) { passo(); tempo = 0; } girando = false; desenhar(); };
    parar();
    new ResizeObserver(() => { medir(); parar(); }).observe(container);
    return { canvas };
  }

  posicionar(w < 700 ? -40 : -70);              // entra balançando

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') mouse = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse = null; });

  // clique ou toque no palco (fora dos botões): pirueta
  container.parentElement.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    if (!girando) { girando = true; giro = 0; }
    if (e.pointerType !== 'mouse') {
      for (let i = 1; i < N; i++) fita[i].px -= (i / N) * 3;
      corpo.px -= 4;
    }
  });

  // a rolagem empurra a sapatilha (ela fica um pouco para trás)
  let ultimoScroll = window.scrollY;
  window.addEventListener('scroll', () => {
    const d = limite(window.scrollY - ultimoScroll, -40, 40);
    ultimoScroll = window.scrollY;
    if (modo !== 'casa') return;
    for (let i = 1; i < N; i++) fita[i].y += d * 0.25 * (i / N);
    corpo.y += d * 0.3;
  }, { passive: true });

  let visivel = true;
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }, { threshold: 0 }).observe(container);
  new ResizeObserver(() => { const ow = w; medir(); if (Math.abs(ow - w) > 40) posicionar(0); }).observe(container);

  let ultimo = performance.now(), acumulado = 0;
  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min(0.1, (agora - ultimo) / 1000);
    ultimo = agora;
    if (estado.pausado || !visivel || document.hidden) return;
    acumulado += dt;
    let n = 0;
    while (acumulado >= 1 / 60 && n < 4) { passo(); acumulado -= 1 / 60; n++; }
    if (n === 4) acumulado = 0;
    desenhar();
  }
  requestAnimationFrame(quadro);
  return { canvas };
}
