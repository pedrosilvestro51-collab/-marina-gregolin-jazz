/* =====================================================================
   CONFIGURAÇÃO — trocar aqui quando chegarem os dados reais
   ===================================================================== */
const CONFIG = {
  nome: 'Marina',
  whatsapp: '5566996002255',   // só números: 55 + DDD + número (post "Matrículas abertas 2027")
  fuso: 'America/Cuiaba',      // relógio do rodapé (Sorriso, MT)
  antecedenciaIdealDias: 45,   // abaixo disso o simulador avisa "data próxima"

  /* null = mostra "Sob consulta". Quando a Marina passar valores:
  precos: {
    casamento: { base: 0, porEnsaio: 0, porPessoaExtra: 0, pessoasInclusas: 2 },
    quinze:    { base: 0, porEnsaio: 0, porPessoaExtra: 0, pessoasInclusas: 2 },
    festa:     { base: 0, porEnsaio: 0, porPessoaExtra: 0, pessoasInclusas: 1 },
    deslocamento: 0   // somado quando o ensaio é em casa ou no salão
  }, */
  precos: null,
};

const BASE_JS = (document.currentScript && document.currentScript.src) || location.href;
const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouseFino = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;
const nav = document.getElementById('nav');

/* ---------- WhatsApp ---------- */
const wa = (msg) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
document.querySelectorAll('.js-wa').forEach((a) => {
  a.href = wa(a.dataset.msg || `Olá, ${CONFIG.nome}! Vim pelo site.`);
  a.target = '_blank';
  a.rel = 'noopener';
});

/* ---------- Ano e relógio de Sorriso ---------- */
const ano = document.getElementById('ano');
if (ano) ano.textContent = new Date().getFullYear();
(function relogio() {
  const el = document.getElementById('hora');
  if (!el) return;
  let fmt;
  try { fmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: CONFIG.fuso }); }
  catch (e) { fmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  const tic = () => { el.textContent = fmt.format(new Date()); };
  tic(); setInterval(tic, 15000);
})();

/* ---------- Botões: o texto rola para cima no hover ---------- */
document.querySelectorAll('.botao__txt').forEach((t) => {
  const r = document.createElement('span');
  r.className = 'r';
  r.textContent = t.textContent;
  t.textContent = '';
  t.append(r);
});

/* ---------- Espaços de foto: arte da fita até a foto chegar ---------- */
const semente = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7) >>> 0;
function arteFita(destino, nome, legenda) {
  if (!window.Fita) return;
  const largo = destino.clientWidth > destino.clientHeight * 1.2;
  const [w, h] = largo ? [1200, 680] : [480, 620];
  const arte = document.createElement('div');
  arte.className = 'ph__arte';
  arte.setAttribute('aria-hidden', 'true');
  arte.innerHTML = window.Fita.svg(semente(nome) % 997, w, h, { fios: 6 });
  destino.append(arte);
  if (legenda) {
    const l = document.createElement('span');
    l.className = 'ph__legenda';
    l.textContent = `Foto em breve: ${legenda}`;
    destino.append(l);
  }
}
document.querySelectorAll('.ph[data-foto]').forEach((ph) => {
  if (!ph.querySelector('img')) arteFita(ph, ph.dataset.foto, ph.dataset.ph);
});

/* ---------- Simulador "Monte sua mensagem" ---------- */
(function simulador() {
  const form = document.getElementById('simulador');
  if (!form) return;
  const resumo = document.getElementById('sim-resumo');
  const valor = document.getElementById('sim-valor');
  const alerta = document.getElementById('sim-alerta');
  const enviar = document.getElementById('sim-enviar');
  const oi = document.querySelector('.mensagem__oi');
  const outPessoas = document.getElementById('out-pessoas');
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  form.elements.data.min = iso(hoje);

  const nomes = {
    casamento: 'Primeira dança (casamento)',
    quinze: 'Valsa de 15 anos',
    festa: 'Coreografia para evento',
    aula: 'Matrícula 2027',
  };
  const brl = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const dataBR = (s) => s.split('-').reverse().join('/');

  function atualizar() {
    const f = new FormData(form);
    const tipo = f.get('tipo');
    const aula = tipo === 'aula';
    form.querySelectorAll('[data-para]').forEach((el) => { el.hidden = el.dataset.para !== (aula ? 'aula' : 'evento'); });

    const pessoas = Number(f.get('pessoas'));
    outPessoas.textContent = pessoas;

    const linhas = [['Pedido', nomes[tipo]]];
    let dias = null;
    if (aula) {
      linhas.push(['Turma', f.get('turma')]);
    } else {
      const data = f.get('data');
      if (data) {
        linhas.push(['Data da festa', dataBR(data)]);
        dias = Math.round((new Date(data + 'T00:00') - hoje) / 864e5);
      }
      linhas.push(['Pessoas dançando', String(pessoas)]);
      linhas.push(['Ensaios', f.get('ensaios')]);
      linhas.push(['Local dos ensaios', f.get('local')]);
      linhas.push(['Música', f.get('musica')]);
    }

    resumo.innerHTML = '';
    linhas.forEach(([k, v]) => {
      const d = document.createElement('div');
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      d.append(dt, dd); resumo.append(d);
    });

    const p = CONFIG.precos && CONFIG.precos[tipo];
    const ensaios = Number(f.get('ensaios'));
    if (!aula && p && ensaios) {
      let total = p.base + p.porEnsaio * ensaios + p.porPessoaExtra * Math.max(0, pessoas - p.pessoasInclusas);
      if (f.get('local') !== 'Na escola') total += CONFIG.precos.deslocamento || 0;
      valor.textContent = 'a partir de ' + brl(total);
    } else {
      valor.textContent = aula ? 'Consulte a turma' : 'Sob consulta';
    }

    if (dias !== null && dias >= 0 && dias < CONFIG.antecedenciaIdealDias) {
      alerta.hidden = false;
      alerta.textContent = `Faltam ${dias} dias para a festa. Chame já para garantir os horários de ensaio.`;
    } else {
      alerta.hidden = true;
    }

    const intro = aula
      ? `Olá, ${CONFIG.nome}! Vim pelo site e quero fazer minha matrícula para 2027.`
      : `Olá, ${CONFIG.nome}! Vim pelo site e quero um orçamento de coreografia.`;
    if (oi) oi.textContent = intro;
    enviar.href = wa(intro + '\n' + linhas.map(([k, v]) => `• ${k}: ${v}`).join('\n'));
  }

  form.addEventListener('input', atualizar);
  form.addEventListener('change', atualizar);
  form.addEventListener('submit', (e) => e.preventDefault());
  atualizar();
})();

/* ---------- Menu do celular ---------- */
const menu = document.getElementById('menu');
const botaoMenu = document.querySelector('.nav__menu');
function abrirMenu(abrir) {
  if (!menu || !botaoMenu) return;
  botaoMenu.setAttribute('aria-expanded', String(abrir));
  botaoMenu.querySelector('span').textContent = abrir ? 'Fechar' : 'Menu';
  menu.hidden = !abrir;
  root.classList.toggle('menu-aberto', abrir);
  if (abrir) {
    nav.classList.remove('nav--escondida', 'nav--clara');
    window.__lenis && window.__lenis.stop();
    if (window.gsap && !reduzir) {
      gsap.fromTo(menu.querySelectorAll('nav a, .menu__pe > *'), { yPercent: 50, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.045 });
    }
  } else {
    window.__lenis && window.__lenis.start();
  }
}
if (botaoMenu) {
  botaoMenu.addEventListener('click', () => abrirMenu(menu.hidden));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => abrirMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { abrirMenu(false); botaoMenu.focus(); } });
}

/* ---------- Navegação: some ao descer, volta ao subir; WhatsApp fixo depois do início ---------- */
(function rolagem() {
  const waFixo = document.querySelector('.wa-fixo');
  let ultimo = window.scrollY, pedido = false;
  const atualizar = () => {
    pedido = false;
    const y = window.scrollY;
    const h = window.innerHeight;
    nav.classList.toggle('nav--fundo', y > h * 0.55);
    if (!root.classList.contains('menu-aberto')) {
      if (y > h * 0.9 && y > ultimo + 4) nav.classList.add('nav--escondida');
      else if (y < ultimo - 4 || y < h * 0.9) nav.classList.remove('nav--escondida');
    }
    if (waFixo) {
      const contato = document.getElementById('contato');
      const noFim = contato && contato.getBoundingClientRect().top < h * 0.6;
      waFixo.classList.toggle('wa-fixo--fora', y < h * 0.7 || noFim);
    }
    ultimo = y;
  };
  window.addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(atualizar); } }, { passive: true });
  atualizar();
})();

/* ---------- Link ativo na navegação ---------- */
(function linkAtivo() {
  if (!('IntersectionObserver' in window)) return;
  const links = new Map([...document.querySelectorAll('.nav__links a')].map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      const a = links.get(e.target.id);
      if (a) a.classList.toggle('ativo', e.isIntersecting);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
})();

/* ---------- Foto ampliada: toque numa foto real (não nos espaços reservados) ---------- */
(function fotoAmpliada() {
  const dlg = document.getElementById('foco');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const grande = dlg.querySelector('img');
  const fechar = () => dlg.close();
  document.querySelectorAll('.ph[data-foto]').forEach((ph) => {
    const img = ph.querySelector('img');
    if (!img || ph.closest('.casamentos__janela')) return;
    ph.classList.add('tem-foto');
    ph.dataset.cursor = 'Ampliar';
    ph.setAttribute('tabindex', '0');
    ph.setAttribute('role', 'button');
    ph.setAttribute('aria-label', `Ampliar foto: ${img.alt}`);
    const abrir = () => {
      grande.src = img.dataset.grande || img.currentSrc || img.src;
      grande.alt = img.alt;
      dlg.showModal();
      window.__lenis && window.__lenis.stop();
    };
    ph.addEventListener('click', abrir);
    ph.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } });
  });
  dlg.querySelector('.foco__fechar').addEventListener('click', fechar);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) fechar(); });
  dlg.addEventListener('close', () => { window.__lenis && window.__lenis.start(); });
})();

/* ---------- Vídeo do início (versão leve no celular; nada de autoplay com movimento reduzido) ---------- */
(function videoHero() {
  const v = document.querySelector('.hero__video');
  if (!v || reduzir) return;
  const src = (innerWidth < 768 && v.dataset.srcMobile) || v.dataset.src;
  if (!src) return;
  v.src = src;
  v.play().catch(() => {});
})();

/* =====================================================================
   SAPATILHA (canvas 2D, js/sapatilha.js): pendurada pela fita no palco
   ===================================================================== */
const estadoFita = { pausado: true, queda: 0, alpha: 0 };
function carregarFita(opcoes) {
  const alvo = document.querySelector('.hero__sapatilha');
  if (!alvo) return Promise.resolve(false);
  return import(new URL('sapatilha.js', BASE_JS).href)
    .then((m) => { m.criarSapatilha(alvo, estadoFita, opcoes); return true; })
    .catch((err) => { console.warn('Sapatilha indisponível.', err); return false; });
}

/* =====================================================================
   MOTION · GSAP + ScrollTrigger + Lenis
   ===================================================================== */
function splitPalavras(el) {
  const andar = (no) => {
    [...no.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((parte) => {
          if (!parte) return;
          if (/^\s+$/.test(parte)) { frag.append(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w'; w.textContent = parte;
          frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') {
        andar(n);
      }
    });
  };
  andar(el);
  return [...el.querySelectorAll('.w')];
}

/* Quebra o título em linhas reais (como o navegador quebrou) e põe cada uma numa máscara */
function splitLinhas(el) {
  splitPalavras(el);
  // cada palavra vira um bloco independente (o <em> acompanha a palavra)
  const pecas = [];
  [...el.childNodes].forEach((n) => {
    if (n.nodeType === 1 && n.classList.contains('w')) pecas.push(n);
    else if (n.nodeType === 1) {
      [...n.querySelectorAll('.w')].forEach((w) => {
        const casca = n.cloneNode(false);
        casca.append(w.cloneNode(true));
        pecas.push(casca);
      });
    }
  });
  el.textContent = '';
  pecas.forEach((p, i) => { el.append(p); if (i < pecas.length - 1) el.append(document.createTextNode(' ')); });
  // mesma linha = mesma altura do meio (o itálico serifado fica um pouco mais alto que as maiúsculas)
  const tolerancia = parseFloat(getComputedStyle(el).fontSize) * 0.45;
  const grupos = [];
  let meio = null;
  pecas.forEach((p) => {
    const r = p.getBoundingClientRect();
    const m = r.top + r.height / 2;
    if (meio === null || Math.abs(m - meio) > tolerancia) { grupos.push([]); meio = m; }
    grupos[grupos.length - 1].push(p);
  });
  el.textContent = '';
  return grupos.map((g) => {
    const linha = document.createElement('span'); linha.className = 'linha';
    const dentro = document.createElement('span'); dentro.className = 'linha__in';
    g.forEach((p, i) => { dentro.append(p); if (i < g.length - 1) dentro.append(document.createTextNode(' ')); });
    linha.append(dentro);
    el.append(linha);
    return dentro;
  });
}

function iniciarMotion() {
  gsap.registerPlugin(ScrollTrigger);
  gsap.config({ nullTargetWarn: false });

  /* Rolagem suave (um único motor) */
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.085 });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const alvo = document.querySelector(id);
      if (!alvo || !lenis) return;
      e.preventDefault();
      lenis.scrollTo(alvo, { offset: id === '#topo' ? 0 : -10, duration: 1.5 });
    });
  });

  const pronto3d = carregarFita({});

  /* Entrada do início: o nome sobe da máscara, a sapatilha entra balançando */
  const revelarHero = (tl, t) => tl
    .call(() => { estadoFita.pausado = false; }, null, t - 0.2)
    .to(estadoFita, { alpha: 1, duration: 0.8, ease: 'power1.out' }, t - 0.2)
    .fromTo('.hero__linha > span', { yPercent: 105, y: 0, skewY: 7 },
      { yPercent: 0, skewY: 0, duration: 1.5, ease: 'expo.out', stagger: 0.12 }, t)
    .fromTo(['.hero__pre', '.hero__lugar', '.hero__aviso'], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.08 }, t + 0.35)
    .fromTo('.hero__base > *', { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08 }, t + 0.5)
    .to('.nav', { opacity: 1, duration: 1, ease: 'power2.out' }, t + 0.6);

  /* 1 · ABERTURA: na contagem "5, 6, 7, 8" o logo da escola se monta e o 8 corta tudo ao meio */
  const abertura = document.querySelector('.abertura');
  if (abertura) {
    const cima = abertura.querySelector('.abertura__metade--cima');
    const baixo = abertura.querySelector('.abertura__metade--baixo');
    const copia = cima.querySelector('.logo').cloneNode(true);   // a metade de baixo mostra a mesma arte
    copia.querySelector('clipPath').id = 'lg-mostra-2';
    copia.querySelector('.logo__nome').setAttribute('clip-path', 'url(#lg-mostra-2)');
    baixo.querySelector('.abertura__logo').append(copia);
    const letras = abertura.querySelectorAll('.logo__arco use');
    const porCopia = letras.length / 2;
    const bailarinas = abertura.querySelectorAll('.logo__bailarina');
    const mostras = abertura.querySelectorAll('.logo__mostra');
    const larguraNome = mostras[0].getAttribute('width');
    const contas = abertura.querySelectorAll('.abertura__conta span');

    let curta = false;
    try { curta = sessionStorage.getItem('mg-abertura') === '1'; } catch (e) { /* modo privado */ }
    if (location.hash) curta = true;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (!location.hash) { window.scrollTo(0, 0); lenis && lenis.scrollTo(0, { immediate: true, force: true }); }
    root.classList.add('intro');
    lenis && lenis.stop();

    const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
    const gatilhos = ['keydown', 'wheel', 'touchmove'];
    let tlB = null, pulou = false, liberado = false;
    const liberar = () => {
      if (liberado) return;
      liberado = true;
      gatilhos.forEach((ev) => window.removeEventListener(ev, segurar));
      root.classList.remove('intro');
      lenis && lenis.start();
      try { sessionStorage.setItem('mg-abertura', '1'); } catch (e) { /* ok */ }
      const alvo = location.hash && document.querySelector(location.hash);
      if (alvo) (lenis ? lenis.scrollTo(alvo, { offset: -10, immediate: true }) : alvo.scrollIntoView());
      ScrollTrigger.refresh();
    };

    const abrir = () => {
      if (tlB) return;
      contas.forEach((s) => s.classList.add('on'));
      const desliza = Math.min(innerWidth * 0.022, 28);
      tlB = gsap.timeline({ onComplete: () => abertura.remove() })
        .to('.abertura__pular', { opacity: 0, duration: 0.25 }, 0)
        .to('.abertura__corte', { scaleX: 1, duration: 0.5, ease: 'expo.inOut' }, 0)
        .to(cima, { x: -desliza, duration: 0.4, ease: 'power2.out' }, 0.38)
        .to(baixo, { x: desliza, duration: 0.4, ease: 'power2.out' }, 0.38)
        .to('.abertura__corte', { autoAlpha: 0, duration: 0.3 }, 0.7)
        .to(cima, { yPercent: -104, rotationX: 24, duration: 1.1, ease: 'expo.inOut' }, 0.58)
        .to(baixo, { yPercent: 104, rotationX: -24, duration: 1.1, ease: 'expo.inOut' }, 0.58)
        .call(liberar, null, 1.4);
      revelarHero(tlB, 0.85);
      if (pulou) tlB.timeScale(1.6);
    };

    const tlA = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      // espera a sapatilha carregar (no máximo um pouco) para o corte não engasgar
      onComplete: () => { Promise.race([pronto3d, esperar(curta ? 250 : 900)]).then(abrir); },
    });
    if (curta) {
      gsap.set([letras, bailarinas], { opacity: 1 });
      contas.forEach((s) => s.classList.add('on'));
      tlA.to({}, { duration: 0.25 });
    } else {
      tlA
        // a bailarina sobe no "5", as letras do arco entram uma a uma, a assinatura se escreve
        .fromTo(bailarinas, { opacity: 0, y: 80, scale: 0.9, transformOrigin: '50% 100%' },
          { opacity: 1, y: 0, scale: 1, duration: 1.2, ease: 'expo.out' }, 0.1)
        .fromTo(letras, { opacity: 0, y: 30, scale: 0.4, transformOrigin: '50% 100%' },
          { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'back.out(1.7)', stagger: (i) => (i % porCopia) * 0.035 }, 0.4)
        .fromTo(mostras, { attr: { width: 0 } }, { attr: { width: larguraNome }, duration: 1.1, ease: 'power2.inOut' }, 0.85)
        .from('.abertura__canto', { autoAlpha: 0, y: 10, duration: 0.8, stagger: 0.1, ease: 'expo.out' }, 0.1)
        .to('.abertura__pular', { opacity: 0.7, duration: 0.6 }, 0.9)
        .to({}, { duration: 0.1 }, 1.45);
      contas.forEach((s, i) => tlA.call(() => s.classList.add('on'), null, 0.2 + i * 0.4));   // 5 · 6 · 7 · 8
    }

    /* Toque, clique, tecla ou rolagem: pula direto para o corte */
    function pular() {
      if (pulou) return;
      pulou = true;
      tlA.progress(1);
      abrir();
      tlB.timeScale(1.6);
    }
    const teclasRolagem = /^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| |Spacebar)$/;
    function segurar(e) {
      if (e.type !== 'keydown' || teclasRolagem.test(e.key)) e.preventDefault();
      pular();
    }
    abertura.addEventListener('click', pular);
    gatilhos.forEach((ev) => window.addEventListener(ev, segurar, { passive: false }));
  } else {
    revelarHero(gsap.timeline(), 0.2);
  }

  /* 2 · Ao rolar, o nome se abre para os lados e a sapatilha some */
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } })
    .to('.hero__linha--1 > span', { xPercent: -16, ease: 'none', duration: 1 }, 0)
    .to('.hero__linha--2 > span', { xPercent: 12, ease: 'none', duration: 1 }, 0)
    .to('.hero__base', { opacity: 0, y: -30, ease: 'power1.in', duration: 0.5 }, 0)
    .to(estadoFita, { queda: 1, ease: 'none', duration: 1 }, 0);

  /* Navegação escura sobre a seção clara */
  ScrollTrigger.create({
    trigger: '#casamentos', start: 'top 40px', end: 'bottom 40px',
    toggleClass: { targets: nav, className: 'nav--clara' },
  });

  /* Faixa corrida: acelera e muda de direção com a rolagem */
  const trilhoFaixa = document.querySelector('.faixa__trilho');
  if (trilhoFaixa) {
    trilhoFaixa.innerHTML += trilhoFaixa.innerHTML;
    const loop = gsap.to(trilhoFaixa, { xPercent: -50, ease: 'none', duration: 30, repeat: -1 });
    loop.totalTime(loop.duration() * 200);
    let sentido = 1;
    if (lenis) {
      lenis.on('scroll', (l) => {
        if (l.direction) sentido = l.direction;
        const v = Math.min(Math.abs(l.velocity) * 0.18, 6);
        gsap.to(loop, { timeScale: sentido * (1 + v), duration: 0.5, overwrite: true });
      });
    }
  }

  /* 3 · Títulos: cada linha sobe de dentro da sua máscara */
  gsap.utils.toArray('[data-linhas]').forEach((el) => {
    const linhas = splitLinhas(el);
    gsap.set(el, { visibility: 'visible' });
    gsap.from(linhas, {
      yPercent: 108, rotation: 2.5, transformOrigin: '0% 100%', duration: 1.3, ease: 'expo.out', stagger: 0.09,
      scrollTrigger: { trigger: el, start: 'top 86%', once: true },
    });
  });

  /* Manifesto: as palavras acendem conforme a leitura */
  gsap.utils.toArray('[data-acende]').forEach((el) => {
    const palavras = splitPalavras(el);
    gsap.to(palavras, {
      opacity: 1, ease: 'none', stagger: 0.12,
      scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 42%', scrub: true },
    });
  });

  /* Fotos: abrem de baixo para cima, com a imagem assentando */
  gsap.utils.toArray('.ph[data-foto]').forEach((ph) => {
    if (ph.closest('.casamentos__janela') || ph.closest('.previa')) return;
    const dentro = ph.querySelector('img, .ph__arte');
    const tl = gsap.timeline({ scrollTrigger: { trigger: ph, start: 'top 90%', once: true } });
    tl.fromTo(ph, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' }, 0);
    if (dentro) tl.fromTo(dentro, { scale: 1.35 }, { scale: 1, duration: 1.8, ease: 'expo.out' }, 0.1);
  });

  /* Números contam até o valor */
  gsap.utils.toArray('[data-conta]').forEach((el) => {
    const fim = Number(el.dataset.conta);
    const obj = { v: 0 };
    gsap.to(obj, {
      v: fim, duration: 1.6, ease: 'power3.out',
      onUpdate: () => { el.textContent = Math.round(obj.v); },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });
  gsap.from('.numeros > div', {
    y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08,
    scrollTrigger: { trigger: '.numeros', start: 'top 88%', once: true },
  });

  /* Parallax leve (fotos da escola e da galeria) */
  gsap.utils.toArray('[data-speed]').forEach((el) => {
    const s = parseFloat(el.dataset.speed);
    gsap.fromTo(el, { yPercent: -s }, {
      yPercent: s, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  /* Caminhos: as linhas entram e a prévia segue o mouse */
  gsap.from('.caminhos__lista li', {
    y: 50, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1,
    scrollTrigger: { trigger: '.caminhos__lista', start: 'top 85%', once: true },
  });

  const mm = gsap.matchMedia();

  /* 5 · Aulas: o trilho corre de lado enquanto a página desce */
  mm.add('(min-width: 900px)', () => {
    const trilho = document.querySelector('.aulas__trilho');
    const distancia = () => Math.max(0, trilho.scrollWidth - window.innerWidth);
    const corre = gsap.to(trilho, {
      x: () => -distancia(), ease: 'none',
      scrollTrigger: {
        trigger: '.aulas__pin', start: 'top top', end: () => '+=' + distancia(),
        pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1,
      },
    });
    gsap.utils.toArray('.turma__termo').forEach((t) => {
      gsap.fromTo(t, { xPercent: 18 }, {
        xPercent: -22, ease: 'none',
        scrollTrigger: { trigger: t.parentElement, containerAnimation: corre, start: 'left right', end: 'right left', scrub: true },
      });
    });
    gsap.utils.toArray('.turma').forEach((c) => {
      gsap.from(c, {
        rotationY: -18, transformPerspective: 1200, transformOrigin: '0% 50%', opacity: 0.4, ease: 'none',
        scrollTrigger: { trigger: c, containerAnimation: corre, start: 'left right', end: 'left 60%', scrub: true },
      });
    });
  });

  /* 6 · Casamentos: a janela da foto se abre até ocupar a tela */
  gsap.fromTo('.casamentos__janela', { clipPath: 'inset(6% 22% 6% 22% round 16px)' }, {
    clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
    scrollTrigger: { trigger: '.casamentos__janela', start: 'top 88%', end: 'center 55%', scrub: true },
  });
  gsap.fromTo('.casamentos__janela .ph > *', { scale: 1.3 }, {
    scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.casamentos__janela', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  gsap.from('.contagem li', {
    y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12,
    scrollTrigger: { trigger: '.contagem', start: 'top 82%', once: true },
  });
  gsap.from('.contagem__n', {
    yPercent: 40, rotationX: -70, transformPerspective: 600, transformOrigin: '50% 100%',
    duration: 1.3, ease: 'expo.out', stagger: 0.12,
    scrollTrigger: { trigger: '.contagem', start: 'top 82%', once: true },
  });

  /* 7 · 15 anos: o "15" gira em 3D com a rolagem */
  gsap.fromTo('.quinze__num', { rotationY: -32, yPercent: -8, transformPerspective: 1400 }, {
    rotationY: 24, yPercent: 12, ease: 'none',
    scrollTrigger: { trigger: '#quinze', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  gsap.from('.repertorio li', {
    x: 40, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07,
    scrollTrigger: { trigger: '.repertorio', start: 'top 85%', once: true },
  });

  /* Orçamento: o cartão da mensagem entra inclinado */
  gsap.from('.mensagem', {
    y: 80, rotation: -3, opacity: 0, duration: 1.4, ease: 'expo.out',
    scrollTrigger: { trigger: '.orcamento', start: 'top 70%', once: true },
  });

  /* Contato e rodapé */
  gsap.from('.redondo', {
    scale: 0, rotation: -90, duration: 1.4, ease: 'expo.out',
    scrollTrigger: { trigger: '.contato', start: 'top 60%', once: true },
  });
  const logoRodape = document.querySelector('.rodape__logo');
  if (logoRodape) {
    gsap.timeline({ scrollTrigger: { trigger: logoRodape, start: 'top 85%', once: true } })
      .from(logoRodape.querySelector('.logo__bailarina'), { opacity: 0, y: 80, scale: 0.9, transformOrigin: '50% 100%', duration: 1.2, ease: 'expo.out' }, 0)
      .from(logoRodape.querySelectorAll('.logo__arco use'), {
        opacity: 0, y: 30, scale: 0.4, transformOrigin: '50% 100%', duration: 0.7, ease: 'back.out(1.7)', stagger: 0.035,
      }, 0.2)
      .from(logoRodape.querySelector('.logo__nome'), { opacity: 0, x: -40, duration: 1.2, ease: 'expo.out' }, 0.6);
  }

  /* ---------- Só com mouse: cursor, prévia dos caminhos e botões magnéticos ---------- */
  if (mouseFino) {
    root.classList.add('tem-cursor');
    const cursor = document.querySelector('.cursor');
    const rotulo = cursor.querySelector('.cursor__rotulo');
    const cx = gsap.quickTo(cursor, 'x', { duration: 0.3, ease: 'power3.out' });
    const cy = gsap.quickTo(cursor, 'y', { duration: 0.3, ease: 'power3.out' });
    window.addEventListener('pointermove', (e) => { cx(e.clientX); cy(e.clientY); cursor.classList.remove('cursor--fora'); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => cursor.classList.add('cursor--fora'));
    document.addEventListener('pointerover', (e) => {
      const alvo = e.target.closest('[data-cursor], a, button, label.chip, summary, select, input');
      cursor.classList.toggle('cursor--sobre-cor', !!e.target.closest('.rodape, .faixa'));   // no turquesa, o cursor fica preto
      cursor.classList.remove('cursor--link', 'cursor--rotulo');
      rotulo.textContent = '';
      if (!alvo || alvo.closest('.abertura')) return;
      if (alvo.dataset.cursor) { rotulo.textContent = alvo.dataset.cursor; cursor.classList.add('cursor--rotulo'); }
      else cursor.classList.add('cursor--link');
    });

    /* prévia: a foto (ou a arte) de cada caminho segue o mouse */
    const previa = document.querySelector('.previa');
    const itens = document.querySelectorAll('.caminhos__lista a');
    if (previa && itens.length) {
      itens.forEach((a) => {
        a.dataset.cursor = 'Ver';
        const ph = document.createElement('div');
        ph.className = 'ph';
        ph.dataset.para = a.dataset.previa;
        const img = document.querySelector(`[data-foto="${a.dataset.previa}"] img`);
        if (img) { const c = img.cloneNode(); c.loading = 'eager'; ph.append(c); }
        previa.append(ph);
        if (!img) arteFita(ph, a.dataset.previa + '-previa');
      });
      const px = gsap.quickTo(previa, 'x', { duration: 0.6, ease: 'power3.out' });
      const py = gsap.quickTo(previa, 'y', { duration: 0.6, ease: 'power3.out' });
      const pr = gsap.quickTo(previa, 'rotation', { duration: 0.8, ease: 'power3.out' });
      let ultimoX = 0;
      const lista = document.querySelector('.caminhos__lista');
      lista.addEventListener('pointermove', (e) => {
        px(e.clientX + 28); py(e.clientY - previa.offsetHeight / 2);
        pr(gsap.utils.clamp(-12, 12, (e.clientX - ultimoX) * 0.6));
        ultimoX = e.clientX;
      });
      lista.addEventListener('pointerenter', (e) => {
        gsap.set(previa, { x: e.clientX + 28, y: e.clientY - previa.offsetHeight / 2 });
        gsap.to(previa, { opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out' });
      });
      lista.addEventListener('pointerleave', () => gsap.to(previa, { opacity: 0, scale: 0.6, duration: 0.4, ease: 'power2.in' }));
      itens.forEach((a) => a.addEventListener('pointerenter', () => {
        previa.querySelectorAll('.ph').forEach((p) => p.classList.toggle('on', p.dataset.para === a.dataset.previa));
      }));
    }

    /* botões magnéticos */
    document.querySelectorAll('[data-magnetico]').forEach((el) => {
      const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
      const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * 0.3);
        my((e.clientY - (r.top + r.height / 2)) * 0.35);
      });
      el.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
  }

  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

if (!reduzir && window.gsap && window.ScrollTrigger) {
  try { iniciarMotion(); } catch (err) { console.error(err); root.classList.remove('motion', 'intro'); }
} else {
  root.classList.remove('motion');
  estadoFita.alpha = 1;
  carregarFita({ estatica: true });   // movimento reduzido: a sapatilha aparece parada
}
window.__motionOk = true;
