/* =====================================================================
   FITA · arte generativa "O traço da coreografia"
   Uma fita de dança atravessa a tela fazendo laços (trocoide) e torcendo
   (os fios se cruzam onde a fita vira). A semente decide o desenho:
   o mesmo número sempre gera a mesma fita. Filosofia em ARTE.md.
   Uso: Fita.montar(elemento) lê data-fita="semente" e desenha um SVG.
   ===================================================================== */
(function () {
  /* aleatório com semente (mulberry32) */
  function sorteio(semente) {
    let a = semente >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ruído suave de -1 a 1: soma de ondas com frequência e fase sorteadas */
  function ruido(r, camadas) {
    const ondas = [];
    for (let i = 0; i < camadas; i++) ondas.push({ f: (i + 1) * (0.55 + r()), p: r() * Math.PI * 2, a: 1 / (i + 1) });
    const total = ondas.reduce((s, o) => s + o.a, 0);
    return (t) => ondas.reduce((s, o) => s + o.a * Math.sin((t * o.f + o.p / 6.2832) * 6.2832), 0) / total;
  }

  function gerar(semente, w, h, opcoes) {
    const op = opcoes || {};
    const r = sorteio(semente);
    const fios = op.fios || 7;
    const n = op.pontos || 320;
    const voltas = op.voltas || Math.max(2, Math.round(w / 300)) + Math.floor(r() * 2);   // laços: mais em telas largas
    const altura = ruido(r, 3), raio = ruido(r, 2), torcao = ruido(r, 2);
    const giro = 1.6 + r() * 1.6;                          // quantas vezes a fita torce
    const a = (w * 1.12) / (voltas * Math.PI * 2);         // avanço por radiano

    /* trajetória central: trocoide (laço quando o raio passa o avanço) */
    const c = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const th = t * voltas * Math.PI * 2;
      const b = h * (0.18 + 0.24 * (raio(t) + 1) / 2);
      c.push([-w * 0.06 + a * th - b * Math.sin(th), h * 0.5 + altura(t) * h * 0.16 - b * Math.cos(th) * 0.82]);
    }

    /* fios paralelos, deslocados na normal; a largura passa por zero onde a fita torce */
    const caminhos = [];
    for (let k = 0; k < fios; k++) {
      const u = fios === 1 ? 0 : (k / (fios - 1)) * 2 - 1;
      let d = '';
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const p = c[i], ant = c[Math.max(0, i - 1)], prox = c[Math.min(n, i + 1)];
        let nx = -(prox[1] - ant[1]), ny = prox[0] - ant[0];
        const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
        const larg = h * 0.075 * Math.cos((t * giro + torcao(t) * 0.35) * Math.PI * 2);
        const x = p[0] + nx * larg * u, y = p[1] + ny * larg * u;
        d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      const centro = 1 - Math.abs(u);
      caminhos.push({ d, largura: (0.6 + centro * 0.9).toFixed(2), opacidade: (0.28 + centro * 0.62).toFixed(2), ordem: Math.abs(u) });
    }
    return caminhos;
  }

  function svg(semente, w, h, opcoes) {
    const fios = gerar(semente, w, h, opcoes)
      .map((f) => `<path pathLength="1" d="${f.d}" stroke-width="${f.largura}" opacity="${f.opacidade}" data-ordem="${f.ordem.toFixed(2)}"/>`)
      .join('');
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${fios}</svg>`;
  }

  function montar(el, opcoes) {
    const w = Math.max(320, Math.round(el.clientWidth));
    const h = Math.max(100, Math.round(el.clientHeight));
    el.innerHTML = svg(Number(el.dataset.fita) || 1, w, h, opcoes);
    return [...el.querySelectorAll('path')];
  }

  window.Fita = { gerar, svg, montar };
})();
