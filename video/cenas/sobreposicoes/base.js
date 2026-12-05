/* Sobreposições das capturas da demo: etiquetas em massinha e anéis de realce sobre fundo transparente.
 * Cada NN.html define window.SOBRE = { duracao, itens: [...] } antes de carregar este arquivo.
 *   { tipo: "chip", t0, t1, x, y, w, cor, sobre?, texto, som?, r? }
 *   { tipo: "anel", t0, t1, x, y, w, h, cor?, tag?, som? }
 * Coordenadas em pixels do quadro 1920x1080. A faixa inferior (y > 930) fica livre para a legenda.
 * window.EVENTOS lista os momentos de entrada (para os efeitos sonoros).
 */
(() => {
  const S = window.SOBRE;
  const palco = document.getElementById("palco");
  const eventos = [];

  S.itens.forEach((it, i) => {
    if (it.tipo === "chip") {
      const el = document.createElement("div");
      el.className = `abs chip peca cor-${it.cor || "manteiga"}`;
      el.style.left = it.x + "px";
      el.style.top = it.y + "px";
      el.style.width = it.w + "px";
      if (it.estilo) el.classList.add(it.estilo);
      el.innerHTML = (it.sobre ? `<span class="sobre mono">${it.sobre}</span>` : "") + `<span class="txt">${it.texto}</span>`;
      palco.appendChild(el);
      const r0 = it.r ?? (i % 2 ? 3 : -3);
      M.T(el, { o: [0, 1], s: [0.55, 1], y: [34, 0], r: [r0 * 3, r0] }, it.t0, 0.75, "boing");
      M.T(el, { o: 0, s: 0.86, y: -10 }, it.t1 - 0.28, 0.28, "in");
      M.flutua(el, 4, 3.2, i, 0.6);
      eventos.push({ t: +it.t0.toFixed(2), tipo: it.som || "pop", item: "etiqueta", texto: (it.sobre ? it.sobre + " · " : "") + it.texto.replace(/<br>/g, " ").replace(/<[^>]+>/g, "") });
    } else if (it.tipo === "anel") {
      const pad = 0;
      const W = it.w + pad * 2, H = it.h + pad * 2;
      const wrap = document.createElement("div");
      wrap.className = "abs anelr";
      wrap.style.left = it.x - pad + "px";
      wrap.style.top = it.y - pad + "px";
      wrap.style.width = W + "px";
      wrap.style.height = H + "px";
      const cor = it.cor || "coral";
      const rx = Math.min(28, H / 2);
      const per = 2 * (W + H - 4 * rx) + 2 * Math.PI * rx;
      wrap.innerHTML = `<svg width="${W + 20}" height="${H + 20}" viewBox="-10 -10 ${W + 20} ${H + 20}">
        <rect class="sombra" x="0" y="5" width="${W}" height="${H}" rx="${rx}" style="stroke:var(--${cor}-lo)"/>
        <rect class="traco" x="0" y="0" width="${W}" height="${H}" rx="${rx}" style="stroke:var(--${cor})" stroke-dasharray="${per}" stroke-dashoffset="${per}"/>
      </svg>` + (it.tag ? `<div class="tag peca cor-${cor}">${it.tag}</div>` : "");
      palco.appendChild(wrap);
      const tracos = wrap.querySelectorAll("rect");
      M.F(it.t0, 0.55, "suave", (p) => tracos.forEach((r) => r.setAttribute("stroke-dashoffset", (per * (1 - p)).toFixed(1))));
      M.T(wrap, { o: [0, 1], s: [1.06, 1] }, it.t0, 0.6, "mola");
      M.T(wrap, { o: 0, s: 1.03 }, it.t1 - 0.3, 0.3, "in");
      M.osc(wrap, it.t0 + 0.5, Math.max(0.1, it.t1 - it.t0 - 0.9), { s: 0.008, freq: 0.9 });
      const tag = wrap.querySelector(".tag");
      if (tag) M.T(tag, { o: [0, 1], s: [0.5, 1], r: [-12, -3] }, it.t0 + 0.25, 0.7, "boing");
      eventos.push({ t: +it.t0.toFixed(2), tipo: it.som || "brilho", item: "realce", texto: it.tag || it.rotulo || "realce" });
    }
  });

  eventos.sort((a, b) => a.t - b.t);
  window.EVENTOS = eventos;
  M.iniciar(S.duracao);
})();
