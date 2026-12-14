/* One Guy: animaciones con GSAP. Para cambiar un precio basta con editar el texto en index.html. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const raiz = document.documentElement;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Velocidad de las entradas: 1 es rápido, .5 es la mitad
  const RITMO = .58;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- Odómetro ---------- */
  const COL = Array.from({ length: 20 }, (_, i) => i % 10).join('\n');
  function armarOdo(el) {
    const txt = el.textContent.trim();
    el.innerHTML = `<span class="solo-lector">${txt}</span><span class="odo-v" aria-hidden="true">` +
      [...txt].map((c) => (/\d/.test(c) ? `<span class="odo-c" data-n="${c}">${COL}</span>` : `<span>${c}</span>`)).join('') + '</span>';
  }
  // Cada columna tiene 0-9 dos veces: da una vuelta completa y frena en su dígito
  function girar(el) {
    const tl = gsap.timeline();
    $$('.odo-c', el).forEach((c, i) => {
      tl.fromTo(c, { yPercent: 0 }, { yPercent: -5 * (10 + +c.dataset.n), duration: 1.5 + i * .22, ease: 'expo.out' }, i * .05);
    });
    return tl;
  }

  /* ---------- Colores por sección y rótulo ---------- */
  const rotulo = $('.rotulo'), rotIn = $('.rotulo-in');
  const tema = (t) => { if (raiz.dataset.tema !== t) raiz.dataset.tema = t; };
  function rotular(txt, id) {
    $$('.menu li a').forEach((a) => a.classList.toggle('actual', a.hash === '#' + id));
    rotulo.classList.toggle('off', !txt);
    if (!txt || txt === rotIn.textContent) return;
    if (quieto) { rotIn.textContent = txt; return; }
    gsap.killTweensOf(rotIn);
    gsap.to(rotIn, {
      yPercent: -110, duration: .2, ease: 'power2.in',
      onComplete: () => {
        rotIn.textContent = txt;
        gsap.fromTo(rotIn, { yPercent: 110 }, { yPercent: 0, duration: .6, ease: 'expo.out' });
      }
    });
  }
  rotulo.classList.add('off');

  /* ---------- Scroll suave y navegación ---------- */
  let lenis = null;
  if (!quieto && window.Lenis) {
    lenis = new Lenis({ lerp: .085 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const menu = $('#menu'), btn = $('.punto-menu');
  $$('.menu li a').forEach((a, i) => a.style.setProperty('--i', i));
  function abrir(si) {
    raiz.classList.toggle('menu-on', si);
    menu.inert = !si;
    $('main').inert = $('footer').inert = si;
    btn.setAttribute('aria-expanded', si);
    btn.setAttribute('aria-label', si ? 'Cerrar el menú' : 'Abrir el menú');
    if (lenis) si ? lenis.stop() : lenis.start();
  }
  btn.addEventListener('click', () => abrir(!raiz.classList.contains('menu-on')));
  $('.menu-velo').addEventListener('click', () => abrir(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && raiz.classList.contains('menu-on')) { abrir(false); btn.focus(); } });
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    abrir(false);
    ir(a.hash.slice(1));
  }));

  const enCasa = () => !raiz.classList.contains('en-carta');
  const pintar = (s) => { tema(s.dataset.tema); rotular(s.dataset.label, s.id); };
  const casa = $$('main > [data-tema], footer[data-tema]');
  const temas = () => casa.forEach((s) => ScrollTrigger.create({
    trigger: s, start: 'top 50%', end: 'bottom 50%',
    onToggle: (st) => { if (st.isActive && enCasa()) pintar(s); }
  }));

  /* ---------- Carta: todas las secciones seguidas, con su barra ---------- */
  const carta = $('#carta'), cerrarBtn = $('.cerrar-btn'), chips = $('.chips');
  const platos = $$('section', carta);
  let vuelta = null, temasCarta = [];
  const saltar = (y) => {
    if (lenis) { lenis.resize(); lenis.scrollTo(y, { immediate: true, force: true }); }
    else if (typeof y === 'number') scrollTo(0, y); else y.scrollIntoView();
  };
  function irA(d, dur = 1.6) {
    if (lenis) { lenis.resize(); lenis.scrollTo(d, { duration: dur, easing: (t) => 1 - Math.pow(1 - t, 4), force: true }); }
    else saltar(d);
  }
  // Las fotos que recién se muestran mueven la página: se ajusta de nuevo, aún bajo el queso
  const asegurar = (d) => [60, 160, 320].forEach((ms) => setTimeout(() => {
    if (enCasa() !== platos.includes(d)) { ScrollTrigger.refresh(); saltar(d); }
  }, ms));
  function marcar(d) {
    pintar(d);
    $$('a', chips).forEach((a) => {
      if (a.hash !== '#' + d.id) { a.removeAttribute('aria-current'); return; }
      a.setAttribute('aria-current', 'true');
      chips.scrollTo({ left: a.offsetLeft - (chips.clientWidth - a.offsetWidth) / 2, behavior: quieto ? 'auto' : 'smooth' });
    });
  }
  function ponerPlato(d) {
    const entra = enCasa();
    if (entra) {
      vuelta = raiz.classList.contains('listo') ? scrollY : null;
      raiz.classList.add('en-carta');
      raiz.classList.remove('sobre-negro');
      carta.hidden = false;
      temasCarta = platos.map((s) => ScrollTrigger.create({
        trigger: s, start: 'top 50%', end: 'bottom 50%',
        onToggle: (st) => { if (st.isActive && !enCasa()) marcar(s); }
      }));
      ScrollTrigger.refresh();
    }
    $$('[data-in]', entra ? carta : d).forEach((el) => { const tl = tls.get(el); if (tl) tl.pause(0); });
    saltar(d);
    asegurar(d);
    marcar(d);
    const t = $('h3', d); t.tabIndex = -1; t.focus({ preventScroll: true });
  }
  function quitarCarta(d) {
    raiz.classList.remove('en-carta');
    carta.hidden = true;
    temasCarta.forEach((t) => t.kill());
    ScrollTrigger.refresh();
    const destino = d || (vuelta === null ? $('#ver') : vuelta);
    saltar(destino);
    if (typeof destino !== 'number') asegurar(destino);
    const m = innerHeight / 2;
    const s = casa.find((x) => { const r = x.getBoundingClientRect(); return r.top <= m && r.bottom > m; });
    if (s) pintar(s);
    if (!d) $('.ver-btn').focus({ preventScroll: true });
  }
  // Lleva a cualquier parte de la página; hacia o desde la carta, el cambio ocurre bajo el queso
  function ir(id, historial = true) {
    const d = document.getElementById(id);
    if (!d || derritiendo) return;
    const aCarta = platos.includes(d);
    if (aCarta && !enCasa() && $('[aria-current]', chips).hash === '#' + id) { irA(d, 1); return; }
    if (historial) history[aCarta && enCasa() ? 'pushState' : 'replaceState'](null, '', '#' + id);
    if (aCarta) derretir(() => ponerPlato(d), enCasa());
    else if (enCasa()) irA(d);
    else derretir(() => quitarCarta(id === 'ver' ? null : d), true);
  }
  $('.ver-btn').addEventListener('click', () => ir('burgers'));
  cerrarBtn.addEventListener('click', () => ir('ver'));
  $('.cerrar-2').addEventListener('click', () => ir('ver'));
  addEventListener('popstate', () => {
    const id = location.hash.slice(1);
    if (platos.some((s) => s.id === id)) ir(id, false); else if (!enCasa()) ir('ver', false);
  });

  /* ---------- Detalle: la foto en grande, con zoom que sigue al cursor o al dedo ---------- */
  const det = $('.detalle'), dFoto = $('.detalle-foto'), dImg = $('img', dFoto);
  const tactil = matchMedia('(hover: none)').matches;
  let grupo = [], actual = 0;
  $('.detalle-pista').textContent = tactil ? 'Toca y arrastra para acercar' : 'Pasa el cursor para acercar';
  function mostrar(i) {
    actual = (i + grupo.length) % grupo.length;
    const b = grupo[actual], caja = b.closest('li'), foto = $('img', b), precio = $('.odo', caja), picante = $('.aji', caja);
    dFoto.classList.remove('cerca');
    dImg.src = b.dataset.hd || foto.currentSrc || foto.src;
    dImg.alt = foto.alt;
    dFoto.style.setProperty('--zoom', b.dataset.hd ? 2.3 : b.closest('#salsas') ? 1.4 : 1.8);
    $('#detalle-n').textContent = $('h3, h4', caja).textContent;
    $('.detalle-d').textContent = ($(':scope > p', caja) || $('p', caja)).textContent;
    $('.detalle-p').textContent = precio ? ($('.solo-lector', precio) || precio).textContent : '';
    $('.detalle-aji').replaceChildren(...(picante ? [picante.cloneNode(true)] : []));
    if (!quieto) gsap.fromTo([dImg.parentNode, ...$('.detalle-txt').children], { autoAlpha: 0 }, { autoAlpha: 1, duration: .7, stagger: .05, ease: 'power2.out' });
  }
  $$('[data-detalle]').forEach((b) => b.addEventListener('click', () => {
    grupo = $$('[data-detalle]', b.closest('ul, ol'));
    det.showModal();
    mostrar(grupo.indexOf(b));
    if (lenis) lenis.stop();
  }));
  $$('[data-paso]').forEach((b) => b.addEventListener('click', () => mostrar(actual + +b.dataset.paso)));
  $('.detalle-x').addEventListener('click', () => det.close());
  det.addEventListener('click', (e) => { if (e.target === det) det.close(); });
  det.addEventListener('close', () => { if (lenis) lenis.start(); });
  det.addEventListener('keydown', (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) mostrar(actual + (e.key === 'ArrowRight' ? 1 : -1)); });
  const acercar = (e) => {
    const r = dFoto.getBoundingClientRect(), f = (v) => Math.max(0, Math.min(1, v)) * 100;
    dImg.style.transformOrigin = `${f((e.clientX - r.left) / r.width)}% ${f((e.clientY - r.top) / r.height)}%`;
    dFoto.classList.add('cerca');
  };
  dFoto.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) acercar(e); });
  dFoto.addEventListener('pointerdown', acercar);
  ['pointerleave', 'pointerup', 'pointercancel'].forEach((t) => dFoto.addEventListener(t, (e) => {
    if (t === 'pointerleave' || e.pointerType !== 'mouse') dFoto.classList.remove('cerca');
  }));

  /* ---------- Queso derretido (el dibujo está en queso.js) ---------- */
  const tls = new Map(), espera = new Set();
  let derritiendo = false, tapado = false;
  const queso = $('.queso'), pintarQueso = quieto ? null : window.Queso(queso);
  const azar = gsap.utils.random;
  function gotear(w) {
    const n = Math.min(pintarQueso.max, Math.max(5, Math.round(w / 118)));
    return Array.from({ length: n }, (_, i) => ({
      x: (i + .5 + azar(-.34, .34)) * w / n,
      r: azar(15, w < 700 ? 27 : 38),
      largo: azar(.12, .46),
      antes: azar(0, .2)
    }));
  }
  function derretir(cambio, lento) {
    if (!pintarQueso) { cambio(); return; }
    derritiendo = true;
    if (lenis) lenis.stop();
    const w = innerWidth, h = innerHeight, k = lento ? 1 : .72, t = { v: 0 };
    let g = gotear(w);
    const cubico = (u) => u * u * (3 - 2 * u);
    // Primero asoman las gotas y se estiran por su peso; la lámina baja detrás y las alcanza
    const cae = () => {
      const v = t.v, borde = -110 + (h + 260) * (.16 * cubico(Math.min(1, v * 2.2)) + .84 * Math.pow(v, 2.7));
      pintarQueso({
        borde, sentido: 1, flujo: borde * .8,
        gotas: g.map((p) => {
          const u = Math.max(0, (v - p.antes) / (1 - p.antes));
          return { x: p.x, r: p.r, y: borde + h * p.largo * 1.25 * Math.sin(Math.min(1, u * 1.5) * Math.PI / 2) };
        })
      });
    };
    // Al irse, deja hebras pegadas arriba que se adelgazan hasta soltarse
    const seVa = () => {
      const v = t.v, borde = -70 + (h + 260) * (.22 * v + .78 * Math.pow(v, 2.1));
      pintarQueso({
        borde, sentido: -1, flujo: h + borde * .9,
        gotas: g.map((p) => {
          const u = Math.max(0, (v - .16 - p.antes) / .62);
          return { x: p.x, r: p.r * Math.max(.12, 1 - v * .95), y: Math.min(borde, -90 + (borde + 90) * Math.pow(Math.min(1, u), 1.7)) };
        })
      });
    };
    cae();
    queso.classList.add('on');
    gsap.timeline({ onComplete: () => { queso.classList.remove('on'); derritiendo = false; } })
      .to(t, { v: 1, duration: 2.7 * k, ease: 'none', onUpdate: cae })
      .add(() => {
        tapado = true;
        // El fondo cambia de golpe mientras el queso lo tapa
        raiz.classList.add('sin-paso');
        cambio();
        g = gotear(w);
        t.v = 0;
        seVa();
      })
      .to({}, { duration: .2 })
      .add(() => gsap.to(t, { v: 1, duration: 2.5 * k, ease: 'none', onUpdate: seVa }))
      .add(() => {
        // Lo de abajo entra en escena recién cuando el queso empieza a soltarlo
        tapado = false;
        raiz.classList.remove('sin-paso');
        espera.forEach((el) => tls.get(el).timeScale(RITMO).play());
        espera.clear();
        if (lenis) lenis.start();
      }, `+=${1.1 * k}`)
      .to({}, { duration: 1.5 * k });
  }

  if (quieto) {
    raiz.classList.add('quieto', 'listo');
    ScrollTrigger.create({ trigger: '.manifiesto', start: 'top 50%', end: 'bottom 50%', onToggle: (s) => { if (s.isActive && enCasa()) { tema('negro'); rotular(''); } } });
    temas();
    const d = platos.find((s) => '#' + s.id === location.hash);
    if (d) ponerPlato(d);
    return;
  }

  $$('.odo').forEach(armarOdo);

  /* ---------- Aparecer y desaparecer ---------- */
  const subir = (el, tl) => tl.fromTo(el, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, ease: 'expo.out' });
  const entradas = {
    titulo: (el, tl) => tl.fromTo($$('.w > span', el), { yPercent: 165, rotation: 5 }, { yPercent: 0, rotation: 0, duration: 1.2, stagger: .09, ease: 'expo.out' }),
    fila: (el, tl) => tl
      .fromTo($('.fila-n > span', el), { yPercent: 115 }, { yPercent: 0, duration: .9, ease: 'expo.out' })
      .fromTo($('i', el), { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'expo.out' }, .1)
      .fromTo($$('.odo', el), { autoAlpha: 0 }, { autoAlpha: 1, duration: .25, stagger: .1 }, .05),
    precio: subir,
    bloque: subir,
    arte: (el, tl) => tl.fromTo($$('.p', el),
      { y: -140, scale: .4, rotation: (i) => (i % 2 ? 35 : -35), autoAlpha: 0 },
      { y: 0, scale: 1, rotation: 0, autoAlpha: 1, duration: 1.1, stagger: .13, ease: 'back.out(1.3)' }),
    foto: (el, tl) => tl.fromTo($$('.cubre', el), { scale: 1.35, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.3, stagger: .09, ease: 'expo.out' })
      .fromTo($$('.lupa-i', el), { autoAlpha: 0 }, { autoAlpha: 1, duration: .4, stagger: .09 }, .5),
    sello: (el, tl) => tl.fromTo(el.firstElementChild, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: .8, delay: .35, ease: 'back.out(1.9)' }),
    icono: (el, tl) => tl
      .fromTo($$('path', el), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.3, stagger: .14, ease: 'power2.inOut' })
      .fromTo([...el.children].slice(1), { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, stagger: .1, ease: 'expo.out' }, .3)
  };
  const ojo = new IntersectionObserver((es) => es.forEach((e) => {
    const tl = tls.get(e.target);
    if (tapado && e.isIntersecting) { espera.add(e.target); return; }
    espera.delete(e.target);
    // La salida va más rápida que la entrada
    e.isIntersecting ? tl.timeScale(RITMO).play() : tl.timeScale(1.5).reverse();
  }), { rootMargin: '-6% 0px -10% 0px' });

  function observar() {
    $$('[data-in]').forEach((el) => {
      const tl = gsap.timeline({ paused: true });
      entradas[el.dataset.in](el, tl);
      $$('.odo', el).forEach((o, i) => tl.add(girar(o), .1 + i * .12));
      tls.set(el, tl);
      ojo.observe(el);
    });
    const pie = $('.marca-pie');
    tls.set(pie, gsap.timeline({ paused: true }).fromTo($$('.w > span', pie), { yPercent: 165 }, { yPercent: 0, duration: 1.2, stagger: .06, ease: 'expo.out' }));
    ojo.observe(pie);
  }


  /* ---------- Portada: mazo que se abre y se pliega con el scroll ---------- */
  function portada() {
    const conCursor = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const est = { y: 150, abre: 0, p: 0 };
    const pinta = () => {
      const k = est.abre * (1 - est.p);
      gsap.set('.mazo-a', { yPercent: est.y });
      gsap.set('.mazo-b', { yPercent: est.y * 1.15, xPercent: -91 * k, rotation: -3 * k, scale: .94 });
      gsap.set('.mazo-d', { yPercent: est.y * 1.3, xPercent: 91 * k, rotation: 3 * k, scale: .94 });
    };
    pinta();
    gsap.set('.globo', { scale: 0, transformOrigin: '10% 110%' });
    gsap.set('.pin', { y: -260, autoAlpha: 0 });
    const entrada = gsap.timeline()
      .fromTo('.hero .marca .w > span', { yPercent: 165 }, { yPercent: 0, duration: 2.1, stagger: .12, ease: 'expo.out' })
      .to(est, { y: 0, duration: 2.6, ease: 'expo.out', onUpdate: pinta }, .25)
      .to(est, { abre: conCursor ? .12 : 1, duration: 2.2, ease: 'expo.out', onUpdate: pinta }, 1.5);
    // Con mouse, las fotos se abren al pasar por encima; en pantallas táctiles se abren solas
    if (conCursor) {
      const mazo = $('.mazo');
      const abrirMazo = (v, d) => { entrada.progress(1); gsap.to(est, { abre: v, duration: d, ease: 'expo.out', overwrite: 'auto', onUpdate: pinta }); };
      mazo.addEventListener('pointerenter', () => abrirMazo(1, 2));
      mazo.addEventListener('pointerleave', () => abrirMazo(.12, 1.5));
    }
    gsap.timeline({ scrollTrigger: { trigger: '.mapa', start: 'top 75%', toggleActions: 'play none none reverse' } })
      .to('.pin', { y: 0, autoAlpha: 1, duration: .9, ease: 'bounce.out' }, .3)
      .to('.globo', { scale: 1, rotation: 6, duration: .7, ease: 'back.out(2)' }, .9);
    gsap.to('.globo > span', { y: -10, duration: 2, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: .7 });
    gsap.to(est, { p: 1, ease: 'none', onUpdate: pinta, scrollTrigger: { start: 0, end: () => innerHeight * .7, scrub: 1 } });
  }

  /* ---------- Manifiesto: cuadro que crece, palabras y chorro de salsa ---------- */
  function manifiesto() {
    const w1 = $$('.mani-1 .w > span'), w2 = $$('.mani-2 .w > span'), s = $('.mani-salsa path'), sec = $('.manifiesto');
    let paso = 0;
    // El recorrido se calcula a la medida de la pantalla: filas unidas por curvas, sin puntas
    const trazar = () => {
      const w = innerWidth, h = $('.mani-pin').offsetHeight, n = 5;
      paso = h / n;
      const r = paso / 2, a = r * 1.1, b = w - r * 1.1;
      let d = `M${-paso} ${r} H${b}`;
      for (let i = 1; i < n; i++) {
        const y = r + i * paso, der = i % 2;
        d += ` A${r} ${r} 0 0 ${der ? 1 : 0} ${der ? b : a} ${y} H${i === n - 1 ? (der ? -paso : w + paso) : der ? a : b}`;
      }
      s.setAttribute('d', d);
      s.style.setProperty('--paso', paso + 'px');
    };
    trazar();
    ScrollTrigger.addEventListener('refreshInit', trazar);

    const FIN = 15.6;
    gsap.set(w2, { yPercent: 165, rotation: 5 });
    const tl = gsap.timeline({ defaults: { ease: 'none' } })
      .fromTo('.mani-cuadro', { scale: 0, borderRadius: 60 }, { scale: 1, borderRadius: 0, duration: 2.6, ease: 'sine.inOut' }, 0)
      .fromTo(w1, { yPercent: 165, rotation: 5 }, { yPercent: 0, rotation: 0, duration: 1.4, stagger: .35, ease: 'power2.out' }, 2)
      .to(w1, { yPercent: -175, duration: 1.2, stagger: .25, ease: 'sine.in' }, 4.8)
      // La salsa avanza a velocidad constante, con grosor parejo, y recién al final se ensancha
      .fromTo(s, { strokeDashoffset: 1020 }, { strokeDashoffset: 0, duration: 7 }, 5.4)
      .fromTo(s, { '--g': .5 }, { '--g': 1.08, duration: 2.8, ease: 'sine.inOut', immediateRender: false }, 12.4)
      .to('.mani-cuadro', { backgroundColor: '#e1141c', duration: 1 }, 14.4)
      .to(w2, { yPercent: 0, rotation: 0, duration: 1.4, stagger: .35, ease: 'power2.out' }, FIN)
      .to({}, { duration: 1.6 });
    const color = () => {
      const r = sec.getBoundingClientRect(), m = innerHeight / 2;
      if (r.top < m && r.bottom > m) {
        tema('rojo');
        const t = tl.time(), oscuro = t > 2.2 && t < 12.2;
        raiz.classList.toggle('sobre-negro', oscuro);
      }
      gsap.set('.mani-salsa, .mani-cuadro', { autoAlpha: tl.time() > FIN + .4 ? 0 : 1 });
    };
    tl.eventCallback('onUpdate', color);
    ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 1.2, animation: tl });
    ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (st) => { if (st.isActive && enCasa()) { rotular(''); color(); } else raiz.classList.remove('sobre-negro'); } });
  }

  /* ---------- Promos: riel horizontal ---------- */
  function promos() {
    const sec = $('.promos'), riel = $('.riel');
    const largo = () => Math.max(0, riel.scrollWidth - innerWidth);
    const medir = () => { sec.style.height = innerHeight + largo() * 1.7 + 'px'; };
    medir();
    ScrollTrigger.addEventListener('refreshInit', medir);
    gsap.to(riel, {
      x: () => -largo(), ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 1, invalidateOnRefresh: true }
    });
  }

  function iniciar() {
    observar();
    portada();
    promos();
    manifiesto();
    temas();
    raiz.classList.add('listo');
    ScrollTrigger.refresh();
    const d = location.hash && $(location.hash);
    // Quien entra directo a una sección de la carta vuelve a "Ver carta" al cerrarla
    if (platos.includes(d)) { ponerPlato(d); vuelta = null; }
    else if (d) saltar(d);
  }
  Promise.race([document.fonts.load('900 46px "Outfit"'), new Promise((r) => setTimeout(r, 1500))]).then(iniciar, iniciar);
})();
