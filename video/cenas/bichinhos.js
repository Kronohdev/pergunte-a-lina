/* Bichinhos da equipe da Lina em SVG (port de src/components/equipe/BichinhoEquipe.tsx, versão estática).
 * bichinho(acessorio, cor, tamanho) devolve o HTML do <svg>. Partes animáveis: .o-todo .o-acess .o-olhos
 * .o-boca-n (boca neutra) .o-boca-s (sorriso) .o-brilho .o-folha .o-selo
 */
(() => {
  const CORPO = "M32 8 C47 7 58 19 58 34 C58 48 48 57 32 57 C16 57 6 48 6 34 C6 19 17 9 32 8 Z";
  const topo = {
    escudo: `<circle cx="15" cy="14" r="6" class="massa"/><circle cx="49" cy="14" r="6" class="massa"/><circle cx="15" cy="14" r="2.8" class="dentro"/><circle cx="49" cy="14" r="2.8" class="dentro"/>`,
    calendario: `<path d="M32 10 C32 5 31 3 29 1" class="caule"/><ellipse cx="25" cy="3.5" rx="5" ry="2.8" transform="rotate(-25 25 3.5)" class="folhinha"/><ellipse cx="36" cy="3" rx="5" ry="2.8" transform="rotate(25 36 3)" class="folhinha"/>`,
    lupa: `<path d="M28 10 C26 4 29 2 31 6 C32 1 36 2 35 8 C38 5 40 8 37 11 Z" class="massa"/>`,
    lapis: `<circle cx="32" cy="8" r="7" class="massa"/><path d="M26 11 Q32 15 38 11" class="risco"/>`,
    carimbo: `<path d="M22 12 C20 4 30 1 38 5 C34 5 31 7 30 11 Z" class="massa"/>`,
  };
  const acess = {
    escudo: `<path d="M47 34 L58 37.5 V46 C58 52 53 56 47 59 C41 56 36 52 36 46 V37.5 Z" fill="#0f5f6b" stroke="#073a43" stroke-width="1.6" stroke-linejoin="round"/><path d="M47 38.5 L54 41 V46 C54 49.5 51 52.5 47 54.5 Z" fill="#2b7681" opacity="0.7"/><path d="M47 42 l1.7 3.4 3.7.5 -2.7 2.6 .7 3.7 -3.4-1.8 -3.4 1.8 .7-3.7 -2.7-2.6 3.7-.5 Z" fill="#ffd45c" stroke="#e3a522" stroke-width=".6" stroke-linejoin="round"/><ellipse cx="41.5" cy="39.5" rx="2.2" ry="1.1" transform="rotate(-30 41.5 39.5)" fill="#fff" opacity=".6"/>`,
    calendario: `<rect x="35" y="35" width="23" height="22" rx="4.5" fill="#fffcf5" stroke="#38ae85" stroke-width="1.6"/><path d="M35 40.5 V39.5 a4.5 4.5 0 0 1 4.5-4.5 H53.5 a4.5 4.5 0 0 1 4.5 4.5 V40.5 Z" fill="#ff7a4d" stroke="#d9502a" stroke-width="1.2"/><circle cx="40" cy="35" r="1.5" fill="#fff6e3" stroke="#d9502a" stroke-width=".8"/><circle cx="53" cy="35" r="1.5" fill="#fff6e3" stroke="#d9502a" stroke-width=".8"/><g class="o-folha"><rect x="37.5" y="43" width="18" height="12" rx="2" fill="#fffcf5"/><path d="M40 47.5 h5 M40 51 h9 M48 47.5 h4" stroke="#8aa0a5" stroke-width="1.5" stroke-linecap="round"/></g>`,
    lupa: `<path d="M50.5 47.5 L58 56" stroke="#5a3510" stroke-width="4.4" stroke-linecap="round"/><circle cx="44" cy="41" r="9" fill="#ddf3f2" fill-opacity=".78" stroke="#0f5f6b" stroke-width="3"/><path d="M38.5 38 a6 6 0 0 1 4-3.4" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/>`,
    lapis: `<g transform="rotate(38 46 46)"><rect x="42.5" y="26" width="7" height="25" rx="1.6" fill="#ffd45c" stroke="#e3a522" stroke-width="1.2"/><rect x="42.5" y="26" width="7" height="4.5" rx="1.6" fill="#ffb08f" stroke="#d9502a" stroke-width="1"/><path d="M42.5 51 L46 59 L49.5 51 Z" fill="#ffefb0" stroke="#e3a522" stroke-width="1.1" stroke-linejoin="round"/><path d="M44.6 56 L46 59 L47.4 56 Z" fill="#1c2a30"/><path d="M44.6 31 V49" stroke="#fff" stroke-opacity=".6" stroke-width="1.2" stroke-linecap="round"/></g>`,
    carimbo: `<rect x="34" y="53" width="24" height="5" rx="2.2" fill="#ffefb0" stroke="#e3a522" stroke-width="1.3"/><rect x="37" y="46" width="18" height="8" rx="2" fill="#ff7a4d" stroke="#d9502a" stroke-width="1.3"/><path d="M43 46 C43 40 49 40 49 46" fill="#ff7a4d" stroke="#d9502a" stroke-width="1.3"/><ellipse cx="46" cy="36.5" rx="5.5" ry="4.8" fill="#ffb08f" stroke="#d9502a" stroke-width="1.3"/><ellipse cx="44.5" cy="35" rx="2" ry="1.2" fill="#fff" opacity=".65"/>`,
  };
  let n = 0;
  window.bichinho = (acessorio, cor, tamanho = 200) => {
    const id = "bi" + ++n;
    return `<svg class="bi cor-${cor}${cor === "petroleo" ? " escuro" : ""}" viewBox="0 0 64 64" width="${tamanho}" height="${tamanho}" style="overflow:visible">
<defs>
<radialGradient id="${id}c" cx="32%" cy="24%" r="85%"><stop offset="0%" stop-color="var(--hi)"/><stop offset="48%" stop-color="var(--c)"/><stop offset="100%" stop-color="var(--fim)"/></radialGradient>
<radialGradient id="${id}b" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff" stop-opacity=".85"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>
<ellipse cx="32" cy="59.5" rx="20" ry="3" class="sombra-chao"/>
<g class="o-todo">
<g style="fill:url(#${id}c)" class="topo">${topo[acessorio]}</g>
<path d="${CORPO}" fill="url(#${id}c)" class="corpo"/>
<path d="M10 41 C13 51 22 55 32 55" class="dobra"/>
<ellipse cx="22" cy="17.5" rx="9" ry="4.2" transform="rotate(-18 22 17.5)" fill="url(#${id}b)"/>
<g>
<ellipse cx="17.5" cy="37" rx="4" ry="2.6" class="bochecha"/><ellipse cx="41.5" cy="37" rx="4" ry="2.6" class="bochecha"/>
<g class="o-olhos olhos"><ellipse cx="23" cy="30" rx="3.1" ry="4" class="olho"/><ellipse cx="38" cy="30" rx="3.1" ry="4" class="olho"/><circle cx="24.1" cy="28.4" r="1.15" class="brilho-olho"/><circle cx="39.1" cy="28.4" r="1.15" class="brilho-olho"/></g>
<path class="boca o-boca-n" d="M26.5 39.5 Q30.5 42 34.5 39.5"/>
<path class="boca o-boca-s" d="M25 38 Q30.5 44.5 36 38"/>
</g>
<g class="o-acess">${acess[acessorio]}</g>
</g>
</svg>`;
  };
})();
