/* Motor de animação por tempo das cenas do vídeo. Determinístico: nada depende do relógio real.
 * window.irPara(t) posiciona toda a animação no instante t (em segundos).
 *
 *   M.T(el, { x:[de,para], y:100, s:[.8,1], r:[-10,0], o:[0,1], bl:[8,0] }, inicio, duracao, "mola")
 *   M.S(lista, props, inicio, duracao, ease, passo)   // escalonado
 *   M.F(inicio, duracao, ease, (p) => ...)            // função livre (contadores, traços SVG)
 *   M.I(el, (t) => ({ x, y, r, s, o }))               // movimento aditivo contínuo (flutuar, respirar)
 *   M.dividir(el, { letras })                         // quebra o texto em palavras/letras animáveis
 */
(() => {
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const mola = (z, w) => (p) => {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    return 1 - Math.exp(-z * p) * (Math.cos(w * p) + (z / w) * Math.sin(w * p));
  };
  const E = {
    lin: (p) => p,
    out: (p) => 1 - Math.pow(1 - p, 3),
    suave: (p) => 1 - Math.pow(1 - p, 4),
    in: (p) => p * p * p,
    inout: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    mola: mola(6.2, 11),
    suaveMola: mola(7.5, 8),
    lenta: mola(5.2, 7.5),
    boing: mola(4.4, 14),
    quica: (p) => { const n1 = 7.5625, d1 = 2.75; if (p < 1 / d1) return n1 * p * p; if (p < 2 / d1) return n1 * (p -= 1.5 / d1) * p + 0.75; if (p < 2.5 / d1) return n1 * (p -= 2.25 / d1) * p + 0.9375; return n1 * (p -= 2.625 / d1) * p + 0.984375; },
    degrau: (p) => (p >= 1 ? 1 : 0),
  };
  const DEF = { x: 0, y: 0, s: 1, sx: 1, sy: 1, r: 0, o: 1, bl: 0 };
  const reg = new Map();
  const fns = [];
  let preparado = false;

  const q = (el) => (typeof el === "string" ? document.querySelector(el) : el);

  function T(el, props, a, d = 0.7, e = "mola") {
    el = q(el);
    if (!el) throw new Error("elemento ausente");
    let r = reg.get(el);
    if (!r) { r = { tw: {}, idle: [] }; reg.set(el, r); }
    const fe = typeof e === "function" ? e : E[e];
    if (!fe) throw new Error("ease desconhecido: " + e);
    for (const k of Object.keys(props)) {
      const v = props[k];
      const [from, to] = Array.isArray(v) ? v : [undefined, v];
      (r.tw[k] ||= []).push({ a, d: d || 1e-6, from, to, e: fe });
    }
    preparado = false;
    return el;
  }
  function S(els, props, a, d, e, passo = 0.08) {
    [...els].forEach((el, i) => T(el, props, a + i * passo, d, e));
    return els;
  }
  function F(a, d, e, cb) {
    fns.push({ a, d: d || 1e-6, e: typeof e === "function" ? e : E[e || "lin"], cb });
  }
  function I(el, fn) {
    el = q(el);
    let r = reg.get(el);
    if (!r) { r = { tw: {}, idle: [] }; reg.set(el, r); }
    r.idle.push(fn);
    return el;
  }
  function flutua(el, amp = 10, per = 4, fase = 0, rot = 0) {
    return I(el, (t) => ({ y: amp * Math.sin((t / per) * 2 * Math.PI + fase), r: rot * Math.sin((t / per) * 2 * Math.PI + fase + 1.2) }));
  }
  /** Pulso aditivo (gangorra) dentro de uma janela de tempo. */
  function osc(el, a, d, { r = 0, x = 0, y = 0, s = 0, freq = 3 } = {}) {
    return I(el, (t) => {
      if (t < a || t > a + d) return null;
      const p = (t - a) / d;
      const env = Math.sin(Math.PI * p);
      const w = Math.sin(2 * Math.PI * freq * (t - a)) * env;
      return { r: r * w, x: x * w, y: y * w, s: s * w };
    });
  }

  function dividir(el, { letras = false } = {}) {
    el = q(el);
    const alvos = [];
    const walk = (no) => {
      [...no.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          const partes = c.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          partes.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span");
            w.className = "w";
            if (letras) {
              [...p].forEach((ch) => {
                const l = document.createElement("span");
                l.className = "l";
                l.textContent = ch;
                w.appendChild(l);
                alvos.push(l);
              });
            } else {
              const l = document.createElement("span");
              l.className = "l";
              l.textContent = p;
              w.appendChild(l);
              alvos.push(l);
            }
            frag.appendChild(w);
          });
          no.replaceChild(frag, c);
        } else if (c.nodeType === 1 && !c.classList.contains("w")) walk(c);
      });
    };
    walk(el);
    return alvos;
  }

  function prep() {
    for (const r of reg.values()) for (const k of Object.keys(r.tw)) r.tw[k].sort((a, b) => a.a - b.a);
    preparado = true;
  }
  function val(list, k, t) {
    if (t < list[0].a) return list[0].from !== undefined ? list[0].from : DEF[k];
    let i = 0;
    for (let j = 0; j < list.length; j++) { if (list[j].a <= t) i = j; else break; }
    const c = list[i];
    const from = c.from !== undefined ? c.from : i > 0 ? list[i - 1].to : DEF[k];
    const p = clamp((t - c.a) / c.d);
    return from + (c.to - from) * c.e(p);
  }
  function aplicar(el, r, t) {
    const g = (k) => (r.tw[k] ? val(r.tw[k], k, t) : DEF[k]);
    let x = g("x"), y = g("y"), s = g("s"), sx = g("sx"), sy = g("sy"), rot = g("r"), o = g("o"), bl = g("bl");
    for (const f of r.idle) {
      const a = f(t);
      if (!a) continue;
      x += a.x || 0; y += a.y || 0; rot += a.r || 0; s *= 1 + (a.s || 0);
      if (a.o !== undefined) o *= a.o;
    }
    el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${rot.toFixed(3)}deg) scale(${(s * sx).toFixed(4)},${(s * sy).toFixed(4)})`;
    el.style.opacity = o < 0.002 ? 0 : o.toFixed(4);
    el.style.visibility = o < 0.002 ? "hidden" : "visible";
    el.style.filter = bl > 0.05 ? `blur(${bl.toFixed(2)}px)` : "";
  }

  window.irPara = (t) => {
    if (!preparado) prep();
    for (const [el, r] of reg) aplicar(el, r, t);
    for (const f of fns) {
      const raw = clamp((t - f.a) / f.d);
      f.cb(f.e(raw), raw, t);
    }
  };

  window.M = { T, S, F, I, E, flutua, osc, dividir, clamp, q };

  /** Chamar no fim do script de cada cena. */
  M.iniciar = (duracao, poster) => {
    window.DURACAO = duracao;
    window.POSTER = poster;
    window.irPara(0);
    const pronto = Promise.all([
      document.fonts.ready,
      ...[...document.images].map((im) => (im.decode ? im.decode().catch(() => {}) : Promise.resolve())),
    ]);
    pronto.then(() => { window.irPara(0); window.__pronto = true; });
    if (location.search.includes("play")) {
      const t0 = performance.now();
      const loop = () => {
        const t = ((performance.now() - t0) / 1000) % (duracao + 1.5);
        window.irPara(t);
        requestAnimationFrame(loop);
      };
      pronto.then(() => requestAnimationFrame(loop));
    }
  };
})();
