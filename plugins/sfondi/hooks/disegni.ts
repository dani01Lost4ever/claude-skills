import type { SceneId } from './scene'
import type { Stile, Tinta } from './temi'

// Sfondi disegnati, senza caratteri: poche forme grandi fatte di tracciati e sfumature, animate
// col CSS come i temi di theme-examples (niente testo, niente filtri, niente SMIL). Nell'app le
// scene ASCII piu' fitte (stagno, camino, eclissi) si fermano dopo pochi fotogrammi: qui gli
// stessi tre soggetti sono ridisegnati a forme. I colori dell'interfaccia sono quelli della scena
// ASCII con lo stesso soggetto, o una tinta propria (`tinta`) per i soggetti nuovi come il Natale.

export type Disegno = { id: string; nome: string; descrizione: string; tinta: SceneId | Tinta; stile?: Stile; scena: () => string }

const FERMO = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}'

const apri = (stile: string, defs: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><style>${stile}${FERMO}</style><defs>${defs}</defs>`

/** Una sfumatura tonda che si spegne verso il bordo: il modo di fare un alone senza filtri. */
const alone = (id: string, colore: string, picco: number): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${colore}" stop-opacity="${picco}"/><stop offset="1" stop-color="${colore}" stop-opacity="0"/></radialGradient>`

const n = (x: number): string => String(Math.round(x * 10) / 10)

/** Numeri a caso ma sempre gli stessi: il disegno non cambia da una volta all'altra. */
const caso = (seme: number): (() => number) => {
  let s = seme

  return () => {
    s = (s * 1664525 + 1013904223) >>> 0

    return s / 4294967296
  }
}

// ---- Stagno koi, visto dall'alto

const CORPO = 'M70 0C55 -22 10 -30 -30 -18C-55 -10 -70 -4 -80 0C-70 4 -55 10 -30 18C10 30 55 22 70 0Z'
const CODA = 'M-76 0C-100 -8 -125 -36 -142 -32C-134 -13 -129 -4 -122 0C-129 4 -134 13 -142 32C-125 36 -100 8 -76 0Z'
const PINNA = 'M32 -19C24 -44 2 -54 -12 -50C0 -40 8 -29 12 -19Z'

type Livrea = { corpo: string; pinne: string; macchie: string; segni: ReadonlyArray<readonly [number, number, number, number]> }

const KOHAKU: Livrea = { corpo: '#f4efe6', pinne: '#f7f2ea', macchie: '#e8632a', segni: [[26, -3, 20, 12], [-28, 4, 16, 9], [56, 0, 9, 8]] }
const ORO: Livrea = { corpo: '#e9a53a', pinne: '#f3c96f', macchie: '#f7dc94', segni: [[10, 0, 34, 6]] }
const ARANCIO: Livrea = { corpo: '#e8632a', pinne: '#f2915c', macchie: '#f6efe4', segni: [[-18, -4, 18, 9], [40, 5, 12, 7]] }
const TANCHO: Livrea = { corpo: '#f1ede6', pinne: '#e9e4dc', macchie: '#d8402c', segni: [[52, 0, 11, 10]] }
const NERO: Livrea = { corpo: '#23282a', pinne: '#3a4144', macchie: '#e9a53a', segni: [[20, 2, 18, 9], [-30, -3, 14, 8]] }

/** Una carpa col muso verso destra, centrata sull'origine: ombra, coda che batte, pinne, corpo e macchie. */
const carpa = (l: Livrea, battito: number): string =>
  `<path d="${CORPO}" transform="translate(9 14)" fill="#021010" opacity="0.28"/>` +
  `<g class="coda" style="transform-origin:-76px 0px;animation-duration:${battito}s"><path d="${CODA}" fill="${l.pinne}" opacity="0.8"/></g>` +
  `<path d="${PINNA}" fill="${l.pinne}" opacity="0.65"/><path d="${PINNA}" transform="scale(1 -1)" fill="${l.pinne}" opacity="0.65"/>` +
  `<path d="${CORPO}" fill="${l.corpo}"/>` +
  l.segni.map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${l.macchie}"/>`).join('') +
  '<circle cx="50" cy="-9" r="2.6" fill="#10201f"/><circle cx="50" cy="9" r="2.6" fill="#10201f"/>'

/** Una carpa che gira in tondo attorno a (cx, cy): un giro lento, il corpo che ondeggia, la coda che batte. */
const nuotatore = (cx: number, cy: number, r: number, periodo: number, ritardo: number, scala: number, orario: boolean, l: Livrea, battito: number): string =>
  `<g class="${orario ? 'giro' : 'controgiro'}" style="transform-origin:${cx}px ${cy}px;animation-duration:${periodo}s;animation-delay:-${ritardo}s">` +
  `<g transform="translate(${cx} ${cy - r}) scale(${orario ? scala : -scala} ${scala})"><g class="nuoto" style="animation-duration:${n(battito * 2.6)}s">${carpa(l, battito)}</g></g></g>`

const petali = (quanti: number, rx: number, ry: number, colore: string): string =>
  Array.from({ length: quanti }, (_, i) => `<ellipse rx="${rx}" ry="${ry}" cy="${-ry}" transform="rotate(${n((360 / quanti) * i)})" fill="${colore}"/>`).join('')

/** Una foglia di ninfea (un disco con lo spicchio tagliato), con le venature e, se serve, il fiore. */
const ninfea = (x: number, y: number, r: number, giro: number, durata: number, fiore = false): string => {
  const vene = [30, 75, 120, 165, 210, 255, 300]
    .map(a => {
      const t = (a * Math.PI) / 180

      return `M0 0L${n(0.86 * r * Math.cos(t))} ${n(0.86 * r * Math.sin(t))}`
    })
    .join('')
  const loto = fiore
    ? `<g transform="translate(${n(-0.25 * r)} ${n(0.22 * r)})">${petali(8, 8, 19, '#e58fa9')}${petali(6, 6, 13, '#f7c6d4')}<circle r="6" fill="#f6d776"/></g>`
    : ''

  return (
    `<g transform="translate(${x} ${y}) rotate(${giro})"><g class="foglia" style="animation-duration:${durata}s">` +
    `<circle cx="8" cy="11" r="${r}" fill="#031312" opacity="0.3"/>` +
    `<path d="M0 0L${r} 0A${r} ${r} 0 1 1 ${n(0.766 * r)} ${n(-0.643 * r)}Z" fill="url(#foglia)"/>` +
    `<path d="${vene}" stroke="#16432a" stroke-width="2" opacity="0.55" fill="none"/>${loto}</g></g>`
  )
}

const onda = (cx: number, cy: number, durata: number, ritardo: number): string =>
  `<circle class="onda" cx="${cx}" cy="${cy}" r="60" fill="none" stroke="#bfeee6" stroke-width="2" style="transform-origin:${cx}px ${cy}px;animation-duration:${durata}s;animation-delay:-${ritardo}s"/>`

const stagno = (): string =>
  apri(
    '.giro{animation:giro 120s linear infinite}.controgiro{animation:controgiro 120s linear infinite}' +
      '.coda{animation:coda 1.4s ease-in-out infinite alternate}.nuoto{animation:nuoto 3.6s ease-in-out infinite alternate}' +
      '.foglia{animation:foglia 13s ease-in-out infinite alternate}.onda{animation:onda 11s ease-out infinite}' +
      '.luce{animation:deriva 46s ease-in-out infinite alternate}.luce.b{animation-duration:63s;animation-direction:alternate-reverse}' +
      '@keyframes giro{to{transform:rotate(360deg)}}@keyframes controgiro{to{transform:rotate(-360deg)}}' +
      '@keyframes coda{from{transform:rotate(-17deg)}to{transform:rotate(17deg)}}' +
      '@keyframes nuoto{from{transform:rotate(-3.5deg)}to{transform:rotate(3.5deg)}}' +
      '@keyframes foglia{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}' +
      '@keyframes onda{0%{transform:scale(.15);opacity:0}12%{opacity:.4}100%{transform:scale(2.6);opacity:0}}' +
      '@keyframes deriva{from{transform:translate(-70px,-30px)}to{transform:translate(80px,40px)}}',
    '<radialGradient id="acqua" cx="0.5" cy="0.45" r="0.8"><stop offset="0" stop-color="#11585a"/><stop offset="0.55" stop-color="#0a3a3d"/><stop offset="1" stop-color="#051d20"/></radialGradient>' +
      '<radialGradient id="foglia" cx="0.4" cy="0.4" r="0.7"><stop offset="0" stop-color="#4a9a5c"/><stop offset="1" stop-color="#1f5c38"/></radialGradient>' +
      alone('chiaro', '#8fe6da', 0.17),
  ) +
  '<rect width="1600" height="1000" fill="url(#acqua)"/>' +
  // La luce che si muove sul fondo.
  '<ellipse class="luce" cx="330" cy="260" rx="420" ry="250" fill="url(#chiaro)"/>' +
  '<ellipse class="luce b" cx="1180" cy="330" rx="480" ry="270" fill="url(#chiaro)"/>' +
  '<ellipse class="luce b" cx="520" cy="800" rx="460" ry="240" fill="url(#chiaro)"/>' +
  '<ellipse class="luce" cx="1300" cy="820" rx="400" ry="230" fill="url(#chiaro)"/>' +
  onda(1010, 250, 11, 2) +
  onda(430, 610, 13, 7) +
  onda(1190, 700, 12, 10) +
  onda(700, 880, 15, 4) +
  nuotatore(800, 520, 400, 150, 20, 1.5, true, KOHAKU, 1.5) +
  nuotatore(800, 520, 320, 190, 110, 1.2, false, ORO, 1.3) +
  nuotatore(270, 760, 170, 95, 30, 1, true, ARANCIO, 1.1) +
  nuotatore(1340, 250, 180, 110, 70, 1.1, false, TANCHO, 1.2) +
  nuotatore(1320, 790, 150, 84, 50, 0.85, true, NERO, 1) +
  nuotatore(420, 230, 120, 70, 15, 0.7, false, ARANCIO, 0.9) +
  // Le ninfee stanno sopra: le carpe ci passano sotto.
  ninfea(150, 150, 96, 200, 13, true) +
  ninfea(310, 80, 58, 40, 17) +
  ninfea(60, 330, 50, 120, 11) +
  ninfea(1470, 880, 112, 20, 15, true) +
  ninfea(1350, 965, 62, 250, 12) +
  ninfea(1560, 700, 54, 160, 16) +
  ninfea(110, 910, 80, 300, 14) +
  ninfea(1510, 110, 74, 95, 12, true) +
  ninfea(780, 60, 52, 220, 18) +
  '</svg>'

// ---- Camino

const FIAMMA = 'M0 0C-55 0 -78 -45 -62 -92C-52 -120 -30 -128 -28 -165C-8 -150 -2 -175 6 -210C22 -170 66 -140 68 -78C70 -35 48 0 0 0Z'

const fiamma = (dx: number, scala: number, tinta: string, durata: number, ritardo: number, opacita = 1): string =>
  `<g transform="translate(${dx} 0) scale(${scala})"><path class="fiamma" style="animation-duration:${durata}s;animation-delay:-${ritardo}s" d="${FIAMMA}" fill="url(#${tinta})" opacity="${opacita}"/></g>`

const candela = (x: number, alta: number, ritardo: number): string =>
  `<rect x="${x - 9}" y="${330 - alta}" width="18" height="${alta}" rx="3" fill="#d9c7a8"/>` +
  `<circle class="lume" cx="${x}" cy="${318 - alta}" r="60" fill="url(#lume)" style="animation-delay:-${ritardo}s"/>` +
  `<g transform="translate(${x} ${328 - alta}) scale(0.13)"><path class="fiamma" style="animation-duration:1.9s;animation-delay:-${ritardo}s" d="${FIAMMA}" fill="#ffd97a"/></g>`

const camino = (): string => {
  const r = caso(11)
  const scintille = Array.from({ length: 18 }, (_, i) => {
    const x = 1180 + (r() - 0.5) * 260
    const y = 880 - r() * 60

    return `<circle class="scintilla s${i % 3}" cx="${n(x)}" cy="${n(y)}" r="${n(1.6 + r() * 2.2)}" fill="#ffc266" style="animation-duration:${n(5 + r() * 6)}s;animation-delay:-${n(r() * 11)}s"/>`
  }).join('')
  const stelle = Array.from({ length: 9 }, (_, i) => `<circle class="stella" cx="${n(170 + r() * 250)}" cy="${n(210 + r() * 300)}" r="${n(1 + r() * 1.4)}" fill="#dfe8ff" style="animation-delay:-${i}s"/>`).join('')

  return (
    apri(
      '.fiamma{animation:fiamma 1.3s ease-in-out infinite}.luce{animation:luce 2.3s ease-in-out infinite alternate}.luce.b{animation-duration:3.7s}' +
        '.lume{animation:luce 2.9s ease-in-out infinite alternate}.brace{animation:brace 4.1s ease-in-out infinite alternate}' +
        '.scintilla{animation:sale0 8s linear infinite}.s1{animation-name:sale1}.s2{animation-name:sale2}' +
        '.stella{animation:stella 7s ease-in-out infinite alternate}' +
        '@keyframes fiamma{0%{transform:scale(1,1) skewX(0deg)}25%{transform:scale(.93,1.1) skewX(-4deg)}50%{transform:scale(1.05,.92) skewX(3deg)}75%{transform:scale(.96,1.07) skewX(5deg)}100%{transform:scale(1,1) skewX(0deg)}}' +
        '@keyframes luce{from{opacity:.62}to{opacity:1}}@keyframes brace{from{opacity:.35}to{opacity:.95}}@keyframes stella{from{opacity:.25}to{opacity:.9}}' +
        '@keyframes sale0{0%{transform:translate(0,0);opacity:0}10%{opacity:1}75%{opacity:.5}100%{transform:translate(-50px,-360px);opacity:0}}' +
        '@keyframes sale1{0%{transform:translate(0,0);opacity:0}10%{opacity:1}75%{opacity:.5}100%{transform:translate(35px,-320px);opacity:0}}' +
        '@keyframes sale2{0%{transform:translate(0,0);opacity:0}10%{opacity:1}75%{opacity:.5}100%{transform:translate(70px,-380px);opacity:0}}',
      '<linearGradient id="muro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d120e"/><stop offset="1" stop-color="#0f0907"/></linearGradient>' +
        '<pattern id="mattoni" width="120" height="60" patternUnits="userSpaceOnUse"><rect width="120" height="60" fill="#3b231b"/><rect x="60" width="60" height="30" fill="#412820"/><rect y="30" width="60" height="30" fill="#35201a" transform="translate(-30 0)"/><path d="M0 2H120M0 32H120M2 0V30M62 30V60" stroke="#1c110d" stroke-width="4"/></pattern>' +
        '<linearGradient id="ombra" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="0.25" stop-color="#000" stop-opacity="0.05"/><stop offset="0.75" stop-color="#000" stop-opacity="0.05"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></linearGradient>' +
        '<radialGradient id="bocca" cx="0.5" cy="1" r="0.9"><stop offset="0" stop-color="#6a260d"/><stop offset="0.5" stop-color="#2a0f07"/><stop offset="1" stop-color="#0a0504"/></radialGradient>' +
        '<linearGradient id="rossa" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d5401c"/><stop offset="1" stop-color="#a3210f" stop-opacity="0.5"/></linearGradient>' +
        '<linearGradient id="arancio" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff9a2e"/><stop offset="1" stop-color="#e8641c" stop-opacity="0.6"/></linearGradient>' +
        '<linearGradient id="gialla" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#ffb93b" stop-opacity="0.7"/></linearGradient>' +
        '<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1730"/><stop offset="1" stop-color="#1a2a4a"/></linearGradient>' +
        alone('bagliore', '#ff8a2e', 0.34) +
        alone('calore', '#ffb04a', 0.55) +
        alone('lume', '#ffcf7a', 0.3),
    ) +
    '<rect width="1600" height="1000" fill="url(#muro)"/>' +
    // La finestra sulla notte, a sinistra.
    '<rect x="130" y="170" width="340" height="400" rx="6" fill="#2a1b15"/><rect x="150" y="190" width="300" height="360" fill="url(#cielo)"/>' +
    stelle +
    '<circle cx="375" cy="270" r="26" fill="#e9edf7" opacity="0.9"/><circle cx="386" cy="262" r="23" fill="#0f1c38"/>' +
    '<path d="M300 190V550M150 370H450" stroke="#2a1b15" stroke-width="12"/><rect x="118" y="566" width="364" height="18" rx="4" fill="#33211a"/>' +
    // Il bagliore del fuoco sul muro.
    '<ellipse class="luce" cx="1180" cy="760" rx="980" ry="720" fill="url(#bagliore)"/>' +
    // Il camino di mattoni, con la mensola e le candele.
    '<rect x="780" y="366" width="800" height="634" fill="url(#mattoni)"/><rect x="780" y="366" width="800" height="634" fill="url(#ombra)"/>' +
    '<ellipse class="luce b" cx="1180" cy="820" rx="460" ry="420" fill="url(#bagliore)"/>' +
    '<rect x="740" y="330" width="880" height="40" rx="4" fill="#2c1c16"/><rect x="740" y="330" width="880" height="5" fill="#553628" opacity="0.8"/>' +
    candela(830, 70, 0.4) +
    candela(872, 44, 1.6) +
    candela(1530, 58, 0.9) +
    '<path d="M910 1000V640Q910 500 1180 500Q1450 500 1450 640V1000Z" fill="url(#bocca)"/>' +
    '<path d="M910 1000V640Q910 500 1180 500Q1450 500 1450 640V1000" fill="none" stroke="#1a0f0b" stroke-width="14"/>' +
    '<ellipse class="luce" cx="1180" cy="900" rx="270" ry="230" fill="url(#calore)"/>' +
    // La legna, con la brace che pulsa.
    '<rect x="-160" y="-22" width="320" height="44" rx="22" fill="#2a1810" transform="translate(1150 922) rotate(-7)"/>' +
    '<rect x="-150" y="-20" width="300" height="40" rx="20" fill="#24140d" transform="translate(1215 930) rotate(9)"/>' +
    '<path class="brace" d="M1010 930L1290 898M1080 912L1350 950" stroke="#ff7a2a" stroke-width="5" stroke-linecap="round" fill="none"/>' +
    `<g transform="translate(1180 915)">` +
    fiamma(-78, 1.25, 'rossa', 1.7, 0.2, 0.9) +
    fiamma(70, 1.4, 'rossa', 1.5, 0.9, 0.9) +
    fiamma(-5, 1.7, 'rossa', 1.9, 0.5, 0.9) +
    fiamma(-45, 0.95, 'arancio', 1.3, 0.7) +
    fiamma(50, 1.05, 'arancio', 1.1, 0.1) +
    fiamma(5, 1.3, 'arancio', 1.45, 1.1) +
    fiamma(-22, 0.6, 'gialla', 0.95, 0.3) +
    fiamma(28, 0.68, 'gialla', 1.05, 0.8) +
    fiamma(2, 0.88, 'gialla', 1.2, 0.5) +
    `<g transform="scale(0.42)"><path class="fiamma" style="animation-duration:0.9s" d="${FIAMMA}" fill="#fff3c4" opacity="0.9"/></g>` +
    '</g>' +
    scintille +
    // Il pavimento, con il riflesso.
    '<rect y="952" width="1600" height="48" fill="#120b09"/><rect x="700" y="940" width="960" height="24" rx="4" fill="#241711"/>' +
    '<ellipse class="luce b" cx="1180" cy="985" rx="700" ry="70" fill="url(#bagliore)"/>' +
    '</svg>'
  )
}

// ---- Eclissi: un buco nero col suo disco

/** Meta' di un anello schiacciato del disco: quella dietro al buco o quella che gli passa davanti. */
const arco = (raggio: number, davanti: boolean): string => `M${-raggio} 0A${raggio} ${n(raggio * 0.22)} 0 0 ${davanti ? 0 : 1} ${raggio} 0`

// Raggio, spessore, opacita' e secondi per far scorrere un tratto: dentro la materia corre, fuori rallenta.
const ANELLI: ReadonlyArray<readonly [number, number, number, number]> = [
  [185, 30, 0.95, 5],
  [245, 24, 0.8, 8],
  [310, 20, 0.62, 12],
  [380, 16, 0.46, 17],
  [455, 12, 0.32, 23],
  [535, 9, 0.2, 30],
]

const disco = (davanti: boolean): string =>
  ANELLI.map(
    ([raggio, spesso, opaco, secondi]) =>
      `<path d="${arco(raggio, davanti)}" fill="none" stroke="url(#doppler)" stroke-width="${spesso}" opacity="${n(opaco * 0.5)}"/>` +
      `<path class="${davanti ? 'avanti' : 'dietro'}" style="animation-duration:${secondi}s" d="${arco(raggio, davanti)}" fill="none" stroke="url(#doppler)" stroke-width="${n(spesso * 0.55)}" opacity="${opaco}" stroke-dasharray="100 50" stroke-linecap="round"/>`,
  ).join('')

const eclissi = (): string => {
  const r = caso(5)
  const stelle = Array.from({ length: 150 }, (_, i) => `<circle class="t${i % 3}" cx="${n(r() * 1600)}" cy="${n(r() * 1000)}" r="${n(0.5 + r() * r() * 1.8)}" fill="${i % 7 === 0 ? '#ffd9a8' : '#e6ecff'}" style="animation-delay:-${n(r() * 9)}s"/>`).join('')

  return (
    apri(
      '.t0{animation:brilla 4s ease-in-out infinite alternate}.t1{animation:brilla 6.5s ease-in-out infinite alternate}.t2{animation:brilla 9s ease-in-out infinite alternate}' +
        '.dietro{animation:dietro 10s linear infinite}.avanti{animation:avanti 10s linear infinite}' +
        '.respiro{animation:respiro 9s ease-in-out infinite alternate}.nube{animation:nube 80s ease-in-out infinite alternate}.nube.b{animation-duration:110s;animation-direction:alternate-reverse}' +
        '@keyframes brilla{from{opacity:.2}to{opacity:.95}}@keyframes respiro{from{opacity:.65}to{opacity:1}}' +
        '@keyframes dietro{to{stroke-dashoffset:150}}@keyframes avanti{to{stroke-dashoffset:-150}}' +
        '@keyframes nube{from{transform:translate(-60px,-20px)}to{transform:translate(70px,30px)}}',
      '<radialGradient id="spazio" cx="0.66" cy="0.44" r="0.9"><stop offset="0" stop-color="#150d1f"/><stop offset="0.5" stop-color="#0a0714"/><stop offset="1" stop-color="#030207"/></radialGradient>' +
        '<linearGradient id="doppler" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff4d6"/><stop offset="0.35" stop-color="#ffb04a"/><stop offset="0.7" stop-color="#e0641f"/><stop offset="1" stop-color="#8a3214"/></linearGradient>' +
        alone('alone', '#ff9a2e', 0.38) +
        alone('viola', '#6a4bd0', 0.16) +
        alone('rame', '#d0642a', 0.12),
    ) +
    '<rect width="1600" height="1000" fill="url(#spazio)"/>' +
    '<ellipse class="nube" cx="300" cy="260" rx="560" ry="340" fill="url(#viola)"/>' +
    '<ellipse class="nube b" cx="1380" cy="880" rx="520" ry="300" fill="url(#rame)"/>' +
    stelle +
    '<g transform="translate(1060 440) rotate(-14)">' +
    '<ellipse class="respiro" rx="700" ry="250" fill="url(#alone)"/>' +
    disco(false) +
    // L'anello di luce piegata attorno al buco.
    '<circle class="respiro" r="152" fill="none" stroke="#ffb04a" stroke-width="10" opacity="0.22"/>' +
    '<circle r="121" fill="#000"/>' +
    '<circle class="respiro" r="124" fill="none" stroke="#ffe9bd" stroke-width="5" opacity="0.9"/>' +
    disco(true) +
    '</g></svg>'
  )
}

// ---- Natale: l'albero con le luci, la baita, il pupazzo di neve e la slitta che passa davanti alla luna

const LUCI = [
  ['lr', '#ff5a4d'],
  ['lo', '#ffd166'],
  ['lb', '#6bb6ff'],
  ['lv', '#7dffa1'],
] as const

/** Una lampadina col suo alone, che si accende e si spegne piano, ognuna col suo tempo. */
const lampadina = (x: number, y: number, i: number, r: () => number): string => {
  const [sfumatura, colore] = LUCI[i % LUCI.length]!

  return (
    `<g class="lampa" style="animation-duration:${n(1.8 + r() * 2.2)}s;animation-delay:-${n(r() * 4)}s">` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="19" fill="url(#${sfumatura})"/><circle cx="${n(x)}" cy="${n(y)}" r="5.5" fill="${colore}"/></g>`
  )
}

/** Un abete piccolo a tre balze, con la punta in (x, y) e alto h: quelli lontani, in controluce. */
const abete = (x: number, y: number, h: number, colore: string): string =>
  [0, 1, 2]
    .map(i => {
      const su = y + i * h * 0.22
      const giu = su + h * 0.42
      const w = h * (0.16 + 0.07 * i)

      return `<path d="M${n(x)} ${n(su)}L${n(x + w)} ${n(giu)}L${n(x - w)} ${n(giu)}Z" fill="${colore}"/>`
    })
    .join('') + `<rect x="${n(x - h * 0.03)}" y="${n(y + h * 0.86)}" width="${n(h * 0.06)}" height="${n(h * 0.14)}" fill="${colore}"/>`

const stella5 = (cx: number, cy: number, fuori: number, dentro: number): string =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const q = i % 2 === 0 ? fuori : dentro

    return `${n(cx + q * Math.cos(a))} ${n(cy + q * Math.sin(a))}`
  }).join('L')}Z`

/** L'albero grande: cinque balze con la neve sui rami, i fili di luci, le palline e la stella in cima. */
const alberoDiNatale = (cx: number, r: () => number): string => {
  let balze = ''
  let luci = ''
  let palline = ''

  for (let i = 4; i >= 0; i--) {
    const su = 310 + i * 96
    const giu = su + 190
    const w = 70 + i * 46
    const y0 = giu - 62
    const meta = w * 0.6
    const quante = 3 + 2 * i

    balze +=
      `<path d="M${cx} ${su}L${cx + w} ${giu}Q${cx} ${giu + 26} ${cx - w} ${giu}Z" fill="${i % 2 === 0 ? '#0f4a35' : '#0c3d2c'}"/>` +
      `<path d="M${cx - w + 8} ${giu}Q${cx} ${giu + 26} ${cx + w - 8} ${giu}" fill="none" stroke="#e4edfa" stroke-width="11" stroke-linecap="round" opacity="0.88"/>`
    luci += `<path d="M${n(cx - meta)} ${y0}Q${cx} ${y0 + 34} ${n(cx + meta)} ${y0}" fill="none" stroke="#d8b65a" stroke-width="2" opacity="0.5"/>`
    for (let k = 0; k < quante; k++) {
      const t = k / (quante - 1)

      luci += lampadina(cx - meta + 2 * meta * t, y0 + 68 * t * (1 - t) + 7, k + i, r)
    }
    if (i > 0) {
      for (const lato of [-1, 1]) {
        const x = cx + lato * w * (0.16 + 0.2 * r())
        const y = su + 124 + r() * 14
        const colore = (i + (lato + 1) / 2) % 2 === 0 ? '#c8372d' : '#e2b23f'

        palline += `<circle cx="${n(x)}" cy="${n(y)}" r="10" fill="${colore}"/><circle cx="${n(x - 3)}" cy="${n(y - 4)}" r="3" fill="#ffffff" opacity="0.55"/>`
      }
    }
  }

  return (
    `<rect x="${cx - 18}" y="866" width="36" height="46" fill="#4a2f1c"/>` +
    balze +
    `<path d="M${cx} 302L${cx + 34} 372Q${cx + 20} 392 ${cx + 9} 372Q${cx} 394 ${cx - 9} 372Q${cx - 20} 392 ${cx - 34} 372Z" fill="#e4edfa" opacity="0.92"/>` +
    luci +
    palline +
    `<circle class="respiro" cx="${cx}" cy="296" r="120" fill="url(#puntale)"/><path d="${stella5(cx, 296, 34, 14)}" fill="#ffe08a"/>`
  )
}

const pacco = (x: number, y: number, w: number, h: number, colore: string, nastro: string): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${colore}"/>` +
  `<rect x="${n(x + w / 2 - 5)}" y="${y}" width="10" height="${h}" fill="${nastro}"/><rect x="${x}" y="${n(y + h / 2 - 4)}" width="${w}" height="8" fill="${nastro}" opacity="0.85"/>` +
  `<circle cx="${n(x + w / 2 - 8)}" cy="${y - 4}" r="8" fill="${nastro}"/><circle cx="${n(x + w / 2 + 8)}" cy="${y - 4}" r="8" fill="${nastro}"/>`

/** La baita: tronchi scuri, il tetto carico di neve, le finestre accese, le lucine sulla gronda e il fumo dal camino. */
const baita = (r: () => number): string => {
  const finestra = (x: number): string =>
    `<circle class="luce" cx="${x + 29}" cy="774" r="96" fill="url(#caldo)"/>` +
    `<rect x="${x}" y="745" width="58" height="58" fill="#ffd27a" stroke="#2a180e" stroke-width="5"/>` +
    `<path d="M${x + 29} 745v58M${x} 774h58" stroke="#2a180e" stroke-width="4"/>`
  let gronda = ''

  for (let k = 0; k < 7; k++) {
    const t = (k + 0.5) / 7

    gronda += lampadina(1158 + 142 * t, 740 - 102 * t, k, r) + lampadina(1442 - 142 * t, 740 - 102 * t, k + 2, r)
  }
  const fumo = [0, 1.8, 3.6, 5.4, 7.2].map(d => `<circle class="fumo" r="14" fill="#c9d3e6" style="animation-delay:-${d}s"/>`).join('')

  return (
    `<g transform="translate(1383 590)">${fumo}</g>` +
    '<rect x="1368" y="600" width="30" height="80" fill="#4a2a1c"/><rect x="1361" y="592" width="44" height="13" rx="6" fill="#e4edfa"/>' +
    '<rect x="1180" y="700" width="240" height="152" fill="#3b2416"/>' +
    '<path d="M1180 730h240M1180 760h240M1180 790h240M1180 820h240" stroke="#2a180e" stroke-width="3"/>' +
    '<path d="M1150 714L1300 610L1450 714Z" fill="#24140b"/>' +
    '<path d="M1146 716L1300 606L1454 716" fill="none" stroke="#e4edfa" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"/>' +
    finestra(1205) +
    finestra(1337) +
    '<rect x="1283" y="772" width="44" height="80" fill="#2a170d"/><circle cx="1305" cy="797" r="11" fill="none" stroke="#2f8a57" stroke-width="6"/><circle cx="1305" cy="808" r="3.2" fill="#e2453c"/>' +
    gronda +
    '<ellipse cx="1300" cy="858" rx="170" ry="13" fill="#b4c6e6"/><ellipse class="luce" cx="1300" cy="886" rx="230" ry="36" fill="url(#caldo)"/>'
  )
}

const PUPAZZO =
  '<path d="M982 772L940 748M948 753l-8 -13M1038 772L1082 750M1075 754l11 -9" stroke="#4a2f1c" stroke-width="4" stroke-linecap="round" fill="none"/>' +
  '<circle cx="1010" cy="842" r="46" fill="#e9f0fb" stroke="#b9c8e2" stroke-width="2"/><circle cx="1010" cy="778" r="33" fill="#e9f0fb" stroke="#b9c8e2" stroke-width="2"/><circle cx="1010" cy="728" r="23" fill="#eef4fd" stroke="#b9c8e2" stroke-width="2"/>' +
  '<path d="M990 748Q1010 760 1031 748" fill="none" stroke="#c8372d" stroke-width="10" stroke-linecap="round"/><path d="M1027 751l7 30" stroke="#c8372d" stroke-width="9" stroke-linecap="round"/>' +
  '<circle cx="1002" cy="722" r="2.6" fill="#1a1a22"/><circle cx="1018" cy="722" r="2.6" fill="#1a1a22"/><path d="M1010 728L1037 733L1010 737Z" fill="#f08a3c"/>' +
  '<circle cx="1010" cy="768" r="3" fill="#1a1a22"/><circle cx="1010" cy="786" r="3" fill="#1a1a22"/>' +
  '<rect x="985" y="704" width="50" height="7" rx="3" fill="#1a1a22"/><rect x="994" y="674" width="32" height="32" fill="#1a1a22"/><rect x="994" y="696" width="32" height="6" fill="#c8372d"/>'

/** La slitta, col muso a destra: due renne (quella davanti col naso rosso) e la scia dorata. */
const slitta = (): string => {
  const renna = (x: number, naso: boolean): string =>
    `<g transform="translate(${x} 0)"><ellipse rx="24" ry="9"/><path d="M18 -4L34 -24L45 -22L41 -14L30 -9Z"/>` +
    '<path d="M36 -24l-4 -14m4 14l6 -14m-8 6l-7 -3m13 1l7 -4" stroke="#7a5533" stroke-width="2.5" fill="none"/>' +
    '<path d="M-16 6l-10 22M-8 8l-2 22M10 8l6 21M18 5l14 18M-23 -3l-9 -5" stroke="#7a5533" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
    (naso ? '<circle cx="46" cy="-19" r="3.6" fill="#ff4b3e"/>' : '') +
    '</g>'
  const scia = Array.from({ length: 8 }, (_, i) => `<circle class="t${i % 3}" cx="${-215 - i * 17}" cy="${i % 2 === 0 ? 6 : -8}" r="${n(2.6 - i * 0.2)}" fill="#ffe08a"/>`).join('')

  return (
    '<g class="slitta"><g class="dondolo"><g transform="scale(0.8)" fill="#7a5533">' +
    scia +
    '<circle cx="-162" cy="-8" r="17" fill="#5a3a22"/>' +
    '<path d="M-150 8C-152 -14 -140 -27 -128 -27C-116 -27 -108 -14 -110 8Z" fill="#a8261e"/><circle cx="-128" cy="-35" r="9" fill="#e9c9b0"/>' +
    '<path d="M-138 -39L-122 -57L-116 -41Z" fill="#c8372d"/><circle cx="-121" cy="-58" r="3.6" fill="#f4f6fb"/>' +
    '<path d="M-190 -14C-196 14 -180 22 -160 22L-96 22C-78 22 -70 8 -70 -8L-80 -8C-82 4 -90 8 -100 8L-150 8C-164 8 -168 -2 -166 -14Z" fill="#8a211b"/>' +
    '<path d="M-198 35L-90 35C-76 35 -70 27 -70 18M-170 22v13M-108 22v13M-112 -8L-30 -3L64 -4" stroke="#d8b65a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    renna(-8, false) +
    renna(88, true) +
    '</g></g></g>'
  )
}

/** Uno strato di neve: i fiocchi stanno due volte, a un'altezza di schermo di distanza, cosi' la caduta non ha stacco. */
const nevicata = (quanti: number, seme: number, minimo: number, massimo: number, opacita: number, caduta: number, onda: number): string => {
  const r = caso(seme)
  const fiocchi = Array.from({ length: quanti }, () => {
    const x = n(-40 + r() * 1680)
    const y = r() * 1000
    const raggio = n(minimo + r() * (massimo - minimo))

    return `<circle cx="${x}" cy="${n(y)}" r="${raggio}"/><circle cx="${x}" cy="${n(y - 1000)}" r="${raggio}"/>`
  }).join('')

  return `<g class="ond" style="animation-duration:${onda}s"><g class="cade" fill="#ffffff" opacity="${opacita}" style="animation-duration:${caduta}s">${fiocchi}</g></g>`
}

const natale = (): string => {
  const r = caso(2512)
  const stelle = Array.from({ length: 80 }, (_, i) => {
    const y = r() * 560

    return `<circle class="t${i % 3}" cx="${n(r() * 1600)}" cy="${n(y)}" r="${n(0.8 + r() * 1.5)}" fill="#e8eeff" style="animation-delay:-${n(r() * 6)}s"/>`
  }).join('')
  const lontani = Array.from({ length: 17 }, (_, i) => abete(30 + i * 96 + r() * 50, 520 + r() * 70, 110 + r() * 60, '#152a58')).join('')
  const vicini = Array.from({ length: 9 }, (_, i) => abete(520 + i * 80 + r() * 40 + (i > 4 ? 420 : 0), 560 + r() * 60, 170 + r() * 70, '#1b3567')).join('')

  return (
    apri(
      '.t0{animation:stella 3.1s ease-in-out infinite alternate}.t1{animation:stella 4.3s ease-in-out infinite alternate}.t2{animation:stella 5.7s ease-in-out infinite alternate}' +
        '.lampa{animation:lampa 2.6s ease-in-out infinite alternate}.respiro{animation:respiro 4.5s ease-in-out infinite alternate}.luce{animation:luce 3.4s ease-in-out infinite alternate}' +
        '.cade{animation:cade 30s linear infinite}.ond{animation:ondeggia 9s ease-in-out infinite alternate}' +
        '.fumo{animation:fumo 9s ease-out infinite}.slitta{animation:slitta 80s linear -30s infinite}.dondolo{animation:dondolo 3.2s ease-in-out infinite alternate}' +
        '@keyframes stella{from{opacity:.25}to{opacity:.95}}@keyframes lampa{from{opacity:.28}to{opacity:1}}@keyframes respiro{from{opacity:.55}to{opacity:1}}@keyframes luce{from{opacity:.6}to{opacity:1}}' +
        '@keyframes cade{to{transform:translateY(1000px)}}@keyframes ondeggia{from{transform:translateX(-28px)}to{transform:translateX(28px)}}' +
        '@keyframes fumo{0%{transform:translate(0,0) scale(.5);opacity:0}15%{opacity:.42}100%{transform:translate(95px,-270px) scale(3.1);opacity:0}}' +
        '@keyframes slitta{from{transform:translate(-420px,270px)}to{transform:translate(2020px,130px)}}@keyframes dondolo{from{transform:translateY(-7px)}to{transform:translateY(7px)}}',
      '<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060b20"/><stop offset="0.55" stop-color="#12234f"/><stop offset="1" stop-color="#2a3f73"/></linearGradient>' +
        '<linearGradient id="neve" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4c6e6"/><stop offset="1" stop-color="#6b85b8"/></linearGradient>' +
        alone('lunare', '#dfe8ff', 0.34) +
        alone('caldo', '#ffb85a', 0.5) +
        alone('puntale', '#ffe08a', 0.6) +
        LUCI.map(([id, colore]) => alone(id, colore, 0.75)).join(''),
    ) +
    '<rect width="1600" height="1000" fill="url(#cielo)"/>' +
    stelle +
    '<circle class="respiro" cx="1250" cy="190" r="270" fill="url(#lunare)"/><circle cx="1250" cy="190" r="62" fill="#f4f0dc"/>' +
    '<circle cx="1228" cy="172" r="12" fill="#e2dcc4" opacity="0.7"/><circle cx="1270" cy="208" r="16" fill="#e2dcc4" opacity="0.6"/><circle cx="1262" cy="160" r="7" fill="#e2dcc4" opacity="0.6"/>' +
    slitta() +
    lontani +
    '<path d="M0 660C220 590 430 640 640 650C860 660 1040 580 1250 610C1420 632 1520 600 1600 615L1600 1000L0 1000Z" fill="#27407a"/>' +
    vicini +
    '<path d="M0 760C200 720 420 770 660 750C900 730 1100 700 1320 730C1460 748 1540 720 1600 728L1600 1000L0 1000Z" fill="#4a66a3"/>' +
    nevicata(70, 11, 1.2, 2.2, 0.5, 46, 13) +
    '<path d="M0 880C180 850 380 905 600 890C820 875 980 835 1180 842C1380 850 1500 820 1600 830L1600 1000L0 1000Z" fill="url(#neve)"/>' +
    baita(r) +
    PUPAZZO +
    alberoDiNatale(300, r) +
    '<ellipse cx="300" cy="914" rx="170" ry="18" fill="#b4c6e6"/>' +
    pacco(150, 884, 70, 54, '#b3261e', '#ffd166') +
    pacco(408, 896, 86, 48, '#1f6b4a', '#f25c54') +
    pacco(236, 910, 56, 40, '#d9a441', '#b3261e') +
    nevicata(50, 23, 2, 3.4, 0.7, 30, 10) +
    nevicata(26, 37, 3.5, 6, 0.8, 19, 8) +
    '</svg>'
  )
}

// I messaggi davanti al camino: la bolla di chi scrive e' color brace, le risposte hanno un carattere
// con le grazie, le righe degli strumenti un riquadro scuro.
//
// Sopra uno sfondo l'app tiene i colori di una regola solo se il testo resta leggibile (3:1) qualunque
// cosa ci sia dietro, dal nero al bianco: altrimenti disegna quel messaggio con i suoi colori e tiene
// soltanto il carattere. Percio' la bolla e' quasi piena, e le risposte e i titoli, che non hanno un
// fondo loro, non dichiarano un colore.
const STILE_CAMINO: Stile = {
  UserMessage: {
    color: '#ffe9d6',
    backgroundColor: 'rgba(74,32,18,0.92)',
    borderColor: '#e8742e',
    borderWidth: 1,
    radius: [14, 14, 4, 14],
    paddingX: 14,
    paddingY: 10,
  },
  AssistantMessage: { fontFamily: ['serif'], fontSize: 15, lineHeight: 24 },
  Heading: { fontFamily: ['serif'], fontWeight: 'semibold' },
  ToolUse: { fontFamily: ['mono'], backgroundColor: 'rgba(20,10,8,0.8)', borderColor: 'rgba(232,116,46,0.35)', borderWidth: 1, radius: 8 },
}

export const DISEGNI: readonly Disegno[] = [
  { id: 'dis-koi', nome: 'Stagno koi', descrizione: 'Carpe che girano lente sotto le ninfee', tinta: 'koi', scena: stagno },
  { id: 'dis-camino', nome: 'Camino', descrizione: 'Il fuoco acceso tra i mattoni, le scintille e una finestra sulla notte', tinta: 'camino', stile: STILE_CAMINO, scena: camino },
  { id: 'dis-eclissi', nome: 'Eclissi', descrizione: 'Un buco nero, l’anello di luce e il disco di materia che gli scorre intorno', tinta: 'eclissi', scena: eclissi },
  {
    id: 'dis-natale',
    nome: 'Natale',
    descrizione: 'L’albero con le luci, la baita, la neve che cade e la slitta davanti alla luna',
    tinta: { nome: 'Natale', descrizione: 'Notte di neve', base: '#0b1630', accento: '#e0685c' },
    scena: natale,
  },
]

export const disegnoDi = (id: unknown): Disegno | undefined => DISEGNI.find(d => d.id === id)

const pronti = new Map<string, string>()

/** L'SVG di uno sfondo disegnato, costruito la prima volta che serve. */
export const svgDisegno = (d: Disegno): string => {
  const svg = pronti.get(d.id) ?? d.scena()

  pronti.set(d.id, svg)

  return svg
}
