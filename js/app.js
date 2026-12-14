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
  // La barra del navegador del celular lleva el mismo color que lo que se está viendo
  const barraNav = $('meta[name="theme-color"]');
  const colorear = () => {
    const negro = raiz.dataset.tema === 'negro' || ['mani-negro', 'con-detalle', 'menu-on'].some((c) => raiz.classList.contains(c));
    const color = negro ? '#120d0c' : '#e1141c';
    if (barraNav.content !== color) barraNav.content = color;
  };
  const tema = (t) => { if (raiz.dataset.tema !== t) raiz.dataset.tema = t; colorear(); };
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
    colorear();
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
      raiz.classList.remove('sobre-negro', 'mani-negro');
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
  const det = $('.detalle'), dCaja = $('.detalle-caja'), dFoto = $('.detalle-foto'), dTxt = $('.detalle-txt'), dP = $('.detalle-p');
  let grupo = [], actual = 0, lam = null, dImg = null, pasoTl = null, textoTl = null, cerrando = false;
  $('.detalle-pista').textContent = matchMedia('(hover: none)').matches ? 'Toca y arrastra para acercar' : 'Pasa el cursor para acercar';
  // Cada foto va en su propia lámina, para que una empuje a la otra
  function lamina(b) {
    const foto = $('img', b), el = document.createElement('div');
    el.className = 'detalle-lam';
    el.innerHTML = '<div><img draggable="false"></div>';
    const im = $('img', el);
    im.src = b.dataset.hd || foto.currentSrc || foto.src;
    im.alt = foto.alt;
    // En la carta la hamburguesa está a la derecha de la foto
    if (!b.dataset.hd && b.closest('#carta')) im.style.objectPosition = '74% 50%';
    im.style.setProperty('--zoom', b.dataset.hd ? 2.3 : 1.8);
    return el;
  }
  function escribir(b) {
    const caja = b.closest('li'), precio = $('.odo', caja), picante = $('.aji', caja);
    $('#detalle-n').textContent = $('h3, h4', caja).textContent;
    dP.textContent = precio ? ($('.solo-lector', precio) || precio).textContent : '';
    dP.parentNode.hidden = !precio;
    if (precio && !quieto) armarOdo(dP);
    $('.detalle-nota').textContent = b.dataset.nota;
    $('.detalle-aji').replaceChildren(...(picante ? [picante.cloneNode(true)] : []));
    $('.detalle-d').textContent = b.dataset.d;
    $('.detalle-lleva h3').textContent = b.closest('.riel') ? 'Incluye' : 'Lleva';
    $('.detalle-lleva ul').replaceChildren(...b.dataset.l.split('|').map((t) => Object.assign(document.createElement('li'), { textContent: t })));
    $('.detalle-c').textContent = `${actual + 1} / ${grupo.length}`;
    dTxt.scrollTop = 0;
  }
  // Los textos suben de a uno y el precio rueda hasta su número
  const entraTexto = (tl, t, x = 0) => {
    tl.fromTo(dTxt.children, { x, y: x ? 0 : 46, autoAlpha: 0 }, { x: 0, y: 0, autoAlpha: 1, duration: 1.4, stagger: .11, ease: 'expo.out' }, t)
      .fromTo('.detalle-lleva li', { scale: .7, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .8, stagger: .08, ease: 'back.out(1.4)' }, t + .55);
    if (!dP.parentNode.hidden) tl.add(girar(dP).timeScale(.62), t + .2);
  };
  // Si hay un cambio a medias lo termina: primero la foto, que es la que lanza el texto
  const acabar = () => { if (pasoTl) pasoTl.progress(1); if (textoTl) textoTl.progress(1); };
  // Dónde está la foto tocada, respecto al centro de la pantalla: de ahí sale el plato y ahí vuelve
  function origen(b) {
    const r = b.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return { x: 0, y: innerHeight * .3, scale: .8 };
    return { x: r.left + r.width / 2 - innerWidth / 2, y: r.top + r.height / 2 - innerHeight / 2, scale: Math.max(.2, r.width / dCaja.offsetWidth) };
  }
  function cerrarDetalle() {
    if (cerrando || !det.open) return;
    if (quieto) { det.close(); return; }
    acabar();
    cerrando = true;
    dFoto.classList.remove('cerca');
    pasoTl = gsap.timeline({ onComplete: () => det.close() })
      .to('.detalle-b', { scale: 0, duration: .45, stagger: .06, ease: 'back.in(1.6)' }, 0)
      .to(dTxt.children, { y: 26, autoAlpha: 0, duration: .45, stagger: { each: .05, from: 'end' }, ease: 'power2.in' }, 0)
      .to(dCaja, { ...origen(grupo[actual]), duration: 1.15, ease: 'power3.inOut' }, .25)
      .to(dCaja, { autoAlpha: 0, duration: .4, ease: 'power1.in' }, 1)
      .to('.detalle-velo', { autoAlpha: 0, duration: .85, ease: 'power1.inOut' }, .55);
  }
  function abrirDetalle(b) {
    grupo = $$('[data-detalle]', b.closest('ul, ol'));
    actual = grupo.indexOf(b);
    acabar();
    $$('.detalle-lam', dFoto).forEach((l) => l.remove());
    lam = lamina(b); dImg = $('img', lam);
    dFoto.prepend(lam);
    escribir(b);
    det.showModal();
    raiz.classList.add('con-detalle');
    colorear();
    if (lenis) lenis.stop();
    if (quieto) return;
    pasoTl = gsap.timeline()
      .fromTo('.detalle-velo', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1, ease: 'power1.out' })
      .fromTo(dCaja, origen(b), { x: 0, y: 0, scale: 1, duration: 1.5, ease: 'power3.inOut', clearProps: 'transform' }, 0)
      .fromTo(dCaja, { autoAlpha: 0 }, { autoAlpha: 1, duration: .45, ease: 'power1.out' }, 0)
      .fromTo(lam.firstChild, { scale: 1.35 }, { scale: 1, duration: 2.4, ease: 'power3.out' }, .2)
      .fromTo('.detalle-b', { scale: 0 }, { scale: 1, duration: .9, stagger: .12, ease: 'back.out(1.6)', clearProps: 'transform' }, 1.2);
    entraTexto(pasoTl, .95);
  }
  async function pasar(dir) {
    if (cerrando) return;
    acabar();
    actual = (actual + dir + grupo.length) % grupo.length;
    const b = grupo[actual], sale = lam, entra = lamina(b);
    lam = entra; dImg = $('img', entra);
    // Espera a que la foto esté lista, para que no entre en blanco
    await Promise.race([dImg.decode().catch(() => {}), new Promise((r) => setTimeout(r, 700))]);
    // Otro clic, o cerrar, mientras cargaba: manda el último
    if (lam !== entra || !det.open || cerrando) return;
    const viejas = $$('.detalle-lam', dFoto);
    viejas[viejas.length - 1].after(entra);
    const limpiar = () => viejas.forEach((l) => l.remove());
    if (quieto || !sale) { limpiar(); escribir(b); return; }
    gsap.fromTo($(dir > 0 ? '.detalle-sig svg' : '.detalle-ant svg'), { x: 0 }, { keyframes: [{ x: dir * 12, duration: .16, ease: 'power2.out' }, { x: 0, duration: .6, ease: 'elastic.out(1, .5)' }] });
    // La foto nueva empuja a la anterior; el texto sale hacia el mismo lado y entra por el otro
    pasoTl = gsap.timeline({ defaults: { ease: 'power3.inOut', duration: 1.35 } })
      .fromTo(entra, { xPercent: dir * 100 }, { xPercent: 0 }, 0)
      .fromTo(entra.firstChild, { xPercent: dir * -55, scale: 1.2 }, { xPercent: 0, scale: 1 }, 0)
      .to(viejas, { xPercent: dir * -45 }, 0)
      .to(dTxt.children, { x: dir * -50, autoAlpha: 0, duration: .45, stagger: .04, ease: 'power2.in' }, 0)
      // El texto nuevo entra mientras la foto termina de llegar
      .add(() => { escribir(b); textoTl = gsap.timeline(); entraTexto(textoTl, 0, dir * 60); }, .68)
      .add(limpiar, 1.36);
  }
  $$('[data-detalle]').forEach((b) => b.addEventListener('click', () => abrirDetalle(b)));
  $$('[data-paso]').forEach((b) => b.addEventListener('click', () => pasar(+b.dataset.paso)));
  $('.detalle-x').addEventListener('click', cerrarDetalle);
  $('.detalle-velo').addEventListener('click', cerrarDetalle);
  det.addEventListener('cancel', (e) => { e.preventDefault(); cerrarDetalle(); });
  det.addEventListener('close', () => {
    cerrando = false;
    if (pasoTl) pasoTl.kill();
    if (textoTl) textoTl.kill();
    pasoTl = textoTl = null;
    if (!quieto) gsap.set([dCaja, '.detalle-b', '.detalle-velo'], { clearProps: 'all' });
    raiz.classList.remove('con-detalle');
    colorear();
    if (lenis) lenis.start();
  });
  det.addEventListener('keydown', (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) pasar(e.key === 'ArrowRight' ? 1 : -1); });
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

  /* ---------- Queso derretido ---------- */
  const tls = new Map(), espera = new Set();
  let derritiendo = false, tapado = false;
  const queso = $('.queso'), qA = $('.queso-a'), qB = $('.queso-b'), qC = $('.queso-c');
  function gotas(w) {
    const n = Math.max(5, Math.round(w / (w < 700 ? 74 : 128))), pts = [];
    const az = gsap.utils.random;
    for (let i = 0; i <= n * 2; i++) {
      const punta = i % 2 === 1;
      const x = i === 0 ? -20 : i === n * 2 ? w + 20 : (i + az(-.28, .28)) * w / (n * 2);
      // Las puntas bajan primero y arrastran al resto
      pts.push({ x, punta, d: punta ? az(0, .24) : az(.22, .38) });
    }
    return pts;
  }
  const borde = (pts, y) => pts.map((p, i) => {
    if (!i) return `L${p.x} ${y(p)}`;
    const a = pts[i - 1], dx = (p.x - a.x) * .72;
    return `C${a.x + dx} ${y(a)} ${p.x - dx} ${y(p)} ${p.x} ${y(p)}`;
  }).join('');
  function derretir(cambio, lento) {
    if (quieto) { cambio(); return; }
    derritiendo = true;
    if (lenis) lenis.stop();
    const w = innerWidth, h = innerHeight, k = lento ? 1 : .68, t = { v: 0 };
    let pts = gotas(w);
    // Se asoma apenas se aprieta, se estira lento y después cae de golpe
    const baja = (p, v) => {
      const u = Math.max(0, (v - p.d) / (1 - p.d));
      return (.3 * u + .7 * Math.pow(u, 2.5)) * (h + 130) - 26;
    };
    const brillo = (y, dir) => pts.filter((p) => p.punta).map((p, i) => {
      const largo = 26 + (i * 37) % 48, x = p.x - Math.min(16, w / pts.length * .22), b = y(p) + dir * 34;
      return `M${x} ${b}V${b + dir * largo}`;
    }).join('');
    const cae = () => {
      const y = (p) => baja(p, t.v), grueso = Math.min(1, t.v * 4) * 20;
      qA.setAttribute('d', `M-20 -80${borde(pts, y)}L${w + 20} -80Z`);
      qB.setAttribute('d', `M-20 -80${borde(pts, (p) => y(p) + grueso)}L${w + 20} -80Z`);
      qC.setAttribute('d', brillo(y, -1));
    };
    const seVa = () => {
      const y = (p) => baja(p, t.v) - 10;
      qA.setAttribute('d', `M-20 ${h + 200}${borde(pts, y)}L${w + 20} ${h + 200}Z`);
      qB.setAttribute('d', `M-20 ${h + 200}${borde(pts, (p) => y(p) - 20)}L${w + 20} ${h + 200}Z`);
      qC.setAttribute('d', brillo(y, 1));
    };
    cae();
    queso.classList.add('on');
    gsap.timeline({ onComplete: () => { queso.classList.remove('on'); derritiendo = false; } })
      .to(t, { v: 1, duration: 2.3 * k, ease: 'none', onUpdate: cae })
      .add(() => {
        tapado = true;
        // El fondo cambia de golpe mientras el queso lo tapa
        raiz.classList.add('sin-paso');
        cambio();
        pts = gotas(w);
        t.v = 0;
        seVa();
      })
      .to({}, { duration: .12 })
      .add(() => gsap.to(t, { v: 1, duration: 2 * k, ease: 'none', onUpdate: seVa }))
      .add(() => {
        // Lo de abajo entra en escena recién cuando el queso empieza a soltarlo
        tapado = false;
        raiz.classList.remove('sin-paso');
        espera.forEach((el) => tls.get(el).timeScale(RITMO).play());
        espera.clear();
        if (lenis) lenis.start();
      }, `+=${.9 * k}`)
      .to({}, { duration: 1.15 * k });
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
    // Las tarjetas apiladas entran una sola vez: si se vaciaran al salir, al volver se verían sin foto
    if (!e.isIntersecting && e.target.closest('.pila')) return;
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
    const ENTRA = 3.4, DURA = 11.2;
    let paso = 0, corte = 0;
    // El recorrido se calcula a la medida de la pantalla: filas unidas por curvas, sin puntas
    const trazar = () => {
      const pin = $('.mani-pin'), w = pin.clientWidth, h = pin.offsetHeight, n = w < 700 ? 9 : 5;
      paso = h / n;
      // Las curvas caben enteras, con aire hasta el borde de la pantalla
      const r = paso / 2, a = r * 1.5 + Math.min(28, w * .04), b = w - a;
      let d = `M${-paso} ${r} H${b}`;
      for (let i = 1; i < n; i++) {
        const y = r + i * paso, der = i % 2;
        d += ` A${r} ${r} 0 0 ${der ? 1 : 0} ${der ? b : a} ${y} H${i === n - 1 ? (der ? -paso : w + paso) : der ? a : b}`;
      }
      s.setAttribute('d', d);
      s.style.setProperty('--paso', paso + 'px');
      // Cuánto hay que estirar el dibujo para que las curvas salgan de la pantalla
      s.parentNode.style.setProperty('--estira', w / (w - 2 * a) * 1.04 - 1);
      // Momento en que la última fila pasa bajo el botón del menú
      corte = ENTRA + DURA * (1 - (w + paso - a) / s.getTotalLength());
    };
    trazar();
    ScrollTrigger.addEventListener('refreshInit', trazar);

    const FIN = 16.5;
    gsap.set(w2, { yPercent: 165, rotation: 5 });
    const tl = gsap.timeline({ defaults: { ease: 'none' } })
      .fromTo('.mani-cuadro', { scale: 0, borderRadius: 60 }, { scale: 1, borderRadius: 0, duration: 2, ease: 'sine.inOut' }, 0)
      .fromTo(w1, { yPercent: 165, rotation: 5 }, { yPercent: 0, rotation: 0, duration: 1.2, stagger: .3, ease: 'power2.out' }, 1.3)
      .to(w1, { yPercent: -175, duration: 1.2, stagger: .25, ease: 'sine.in' }, 4.3)
      // La salsa entra mientras las palabras se van, avanza lento y parejo, y recién al final se ensancha
      .fromTo(s, { strokeDashoffset: 1000 }, { strokeDashoffset: 0, duration: DURA }, ENTRA)
      // Al cerrar, las curvas salen por los lados y las franjas negras se adelgazan parejas hasta juntarse
      .fromTo('.mani-salsa', { '--x': 0 }, { '--x': 1, duration: 1.5, ease: 'sine.inOut' }, 14.4)
      .fromTo(s, { '--g': .5 }, { '--g': 1.06, duration: 2, ease: 'sine.inOut' }, 14.5)
      .to('.mani-cuadro', { backgroundColor: '#e1141c', duration: .1 }, 16.5)
      .to(w2, { yPercent: 0, rotation: 0, duration: 1.4, stagger: .35, ease: 'power2.out' }, FIN)
      .to({}, { duration: 1.6 });
    const color = () => {
      const r = sec.getBoundingClientRect(), m = innerHeight / 2;
      if (r.top < m && r.bottom > m) {
        raiz.classList.toggle('mani-negro', tl.time() > 1.9 && tl.time() < 15.6);
        tema('rojo');
        const t = tl.time(), oscuro = t > 1.7 && t < corte;
        raiz.classList.toggle('sobre-negro', oscuro);
      }
      gsap.set('.mani-salsa, .mani-cuadro', { autoAlpha: tl.time() > FIN + .15 ? 0 : 1 });
    };
    tl.eventCallback('onUpdate', color);
    ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', scrub: .7, animation: tl });
    ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (st) => { if (st.isActive && enCasa()) { rotular(''); color(); } else { raiz.classList.remove('sobre-negro', 'mani-negro'); colorear(); } } });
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
