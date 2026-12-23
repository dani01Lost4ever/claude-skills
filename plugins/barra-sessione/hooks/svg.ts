// Sfondi animati della barra per l'app desktop: un SVG per animazione, che l'elemento `Svg`
// disegna come immagine e il browser anima con SMIL, liscio e senza celle.
//
// Nell'app (2.1.308) il riquadro interattivo (`isInteractive`) non si vede piu', e l'immagine
// riparte da capo a ogni ridisegno della barra. Per questo ogni ridisegno fa un disegno nuovo
// gia' avanti nel tempo: ogni animazione comincia indietro di quanto e' passato, sull'orologio,
// dentro il suo giro (`secondi`), e il moto continua invece di ripartire.

/**
 * Larghezza chiesta per l'immagine: piu' di ogni fascia, l'app la ferma alla larghezza della riga.
 */
export const LARGHEZZA_SVG = 4000

/**
 * Altezza dell'immagine in px: la barra (una riga di riquadri piu' le mezze righe di margine
 * sopra e sotto) e una riga di scorta se i riquadri vanno a capo, a 26 px la riga perche' la riga
 * dell'app cambia con la densita' e lo zoom, piu' la cornice dell'app che lo sfondo copre (~10 px
 * sopra e sotto). L'eccesso lo taglia il Box, in alto; quello che manca lo riempie il colore di fondo.
 */
export const altezzaSvg = (righe: number) => 26 * (Math.floor((Math.max(1, righe) - 1) / 2) + 2) + 24

/** Il colore sotto ogni disegno: riempie la linea del bordo e quello che l'immagine non copre. */
const FONDI: Record<string, string> = {
  fluido: '#1e1b4b',
  aurora: '#022c22',
  pixel: '#0b1026',
  matrix: '#020804',
  stelle: '#050816',
  fiamme: '#0c0402',
}

export const coloreDiFondo = (effetto: string) => FONDI[effetto] ?? FONDI.fluido!

/**
 * Larghezza propria del disegno, stimata dalle colonne della fascia (~8 px l'una): l'immagine
 * stira il disegno sulla riga, e con la misura giusta caratteri e stelle non si deformano.
 * A gradini di 50 px, cosi' i disegni pronti si riusano.
 */
export const larghezzaDisegno = (colonne: number) => Math.max(400, Math.round(((colonne > 0 ? colonne : 120) * 8) / 50) * 50)

/** Coordinate degli sfondi morbidi: si stirano sull'immagine (le forme sfocate non ne soffrono). */
const VISTA = { w: 1200, h: 80 }

const n = (v: number) => String(Math.round(v * 10) / 10)

/** Numeri casuali ripetibili: lo stesso seme, lo stesso disegno. */
const generatore = (seme: number) => () => {
  seme = (seme + 0x6d2b79f5) | 0
  let t = Math.imul(seme ^ (seme >>> 15), 1 | seme)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// ---------------------------------------------------------------- tempo

/**
 * L'inizio di un'animazione di `durata` secondi, sfasata di `scarto`: un segnaposto che
 * `sfondoSvg` riempie con l'ora del ridisegno.
 */
const inizio = (scarto: number, durata: number) => `begin="§${n(scarto)}§${n(durata)}§"`

/** Ogni segnaposto diventa un inizio nel passato: dove l'animazione sarebbe arrivata a `secondi`. */
const aOra = (disegno: string, secondi: number) =>
  disegno.replace(/begin="§([\d.]+)§([\d.]+)§"/g, (_, scarto: string, durata: string) => {
    const giro = Number(durata)
    return `begin="-${((Number(scarto) + secondi) % giro).toFixed(2)}s"`
  })

/** Un `<animate>` che va avanti e indietro fra i valori, con partenza e arrivo morbidi. */
const anima = (attributo: string, valori: (string | number)[], secondi: number): string => {
  const giro = [...valori, valori[0]!]
  const tempi = giro.map((_, i) => (i / (giro.length - 1)).toFixed(3)).join(';')
  const curve = giro.slice(1).map(() => '0.45 0 0.55 1').join(';')
  return `<animate attributeName="${attributo}" values="${giro.join(';')}" keyTimes="${tempi}" calcMode="spline" keySplines="${curve}" dur="${secondi}s" ${inizio(0, secondi)} repeatCount="indefinite"/>`
}

/** La scia di luce che attraversa la barra mentre Claude lavora. */
const scia = (larghezza: number) =>
  `<linearGradient id="scia" x1="0" x2="1" y1="0" y2="0">` +
  `<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".75" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>` +
  `</linearGradient>` +
  `<rect x="${-larghezza * 0.3}" y="0" width="${larghezza * 0.3}" height="100%" fill="url(#scia)">` +
  `<animate attributeName="x" values="${-larghezza * 0.3};${larghezza}" dur="1.6s" ${inizio(0, 1.6)} repeatCount="indefinite"/></rect>`

const apri = (larghezza: number, alto: number, vista: { w: number; h: number }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${larghezza}" height="${alto}" viewBox="0 0 ${vista.w} ${vista.h}" preserveAspectRatio="none">`

// ---------------------------------------------------------------- fluido e aurora

type Macchia = { rx: number; ry: number; cx: number[]; cy: number[]; dx: number; dy: number; respiro?: number[]; dr?: number }

/** Un fondo a gradiente che cambia tinta e macchie sfocate, di un tono piu' acceso, che vagano piano. */
const sfumato = (fondo: string[], luci: string[], macchie: Macchia[]) => {
  const [a, b, m, d, e] = [fondo[0]!, fondo[1]!, fondo[2]!, fondo[3]!, fondo[4]!]
  const forme = macchie
    .map(
      (k, i) =>
        `<ellipse cx="${k.cx[0]}" cy="${k.cy[0]}" rx="${k.rx}" ry="${k.ry}" fill="${luci[i % luci.length]}">` +
        anima('cx', k.cx, k.dx) +
        anima('cy', k.cy, k.dy) +
        (k.respiro ? anima('opacity', k.respiro, k.dr ?? 8) : '') +
        `</ellipse>`,
    )
    .join('')
  return (
    `<defs>` +
    `<linearGradient id="fondo" x1="0" y1="0" x2="1" y2="0">` +
    `<stop offset="0" stop-color="${a}">${anima('stop-color', [a, b, d], 14)}</stop>` +
    `<stop offset="0.5" stop-color="${b}">${anima('stop-color', [b, e, m], 11)}</stop>` +
    `<stop offset="1" stop-color="${d}">${anima('stop-color', [d, m, a], 17)}</stop>` +
    `</linearGradient>` +
    `<filter id="sfuma" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="24 12"/></filter>` +
    `</defs>` +
    `<rect width="${VISTA.w}" height="${VISTA.h}" fill="url(#fondo)"/>` +
    `<g filter="url(#sfuma)" opacity="0.9">${forme}</g>`
  )
}

const fluido = () =>
  sfumato(['#1e1b4b', '#3b0764', '#5b21b6', '#155e75', '#1e3a8a'], ['#6d28d9', '#0e7490', '#1d4ed8', '#7e22ce'], [
    { rx: 220, ry: 40, cx: [120, 760, 380], cy: [18, 62, 40], dx: 17, dy: 9 },
    { rx: 260, ry: 36, cx: [980, 300, 640], cy: [58, 24, 46], dx: 21, dy: 11 },
    { rx: 190, ry: 44, cx: [560, 1120, 160], cy: [40, 14, 66], dx: 19, dy: 8 },
    { rx: 240, ry: 38, cx: [300, 900, 1180], cy: [70, 36, 20], dx: 23, dy: 13 },
  ])

/** Come fluido, ma tende piu' alte e strette che respirano: le onde verdi e viola dell'aurora. */
const aurora = () =>
  sfumato(['#022c22', '#064e3b', '#0f766e', '#4c1d95', '#701a75'], ['#059669', '#0d9488', '#6d28d9', '#a21caf'], [
    { rx: 160, ry: 55, cx: [100, 520, 300], cy: [30, 50, 40], dx: 19, dy: 13, respiro: [0.9, 0.5, 0.8], dr: 7 },
    { rx: 200, ry: 50, cx: [700, 1100, 880], cy: [50, 30, 44], dx: 23, dy: 11, respiro: [0.6, 1, 0.7], dr: 9 },
    { rx: 150, ry: 60, cx: [1050, 640, 200], cy: [36, 56, 28], dx: 21, dy: 15, respiro: [1, 0.6, 0.9], dr: 8 },
    { rx: 180, ry: 45, cx: [400, 80, 760], cy: [60, 24, 48], dx: 25, dy: 12, respiro: [0.7, 0.9, 0.5], dr: 11 },
  ])

// ---------------------------------------------------------------- pixel

const NEON = ['#22d3ee', '#a78bfa', '#f472b6', '#34d399', '#fbbf24']

/** Scie luminose che scorrono da sinistra a destra, ognuna sulla sua corsia e con la sua velocita'. */
const pixel = (righe: number) => {
  const caso = generatore(7)
  // Corsie di ~15 px su tutta l'immagine, di cui la barra mostra la parte bassa.
  const corsie = righe + 2
  const h = VISTA.h / corsie
  const gradienti = NEON.map(
    (c, i) =>
      `<linearGradient id="neon${i}"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".85" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}"/></linearGradient>`,
  ).join('')
  const scie = Array.from({ length: 4 + 2 * righe }, (_, i) => {
    const durata = Math.round((7 + caso() * 7) * 10) / 10
    const y = (i % corsie) * h + h * 0.2
    return (
      `<rect x="-140" y="${n(y)}" width="140" height="${n(h * 0.6)}" rx="${n(h * 0.3)}" fill="url(#neon${i % NEON.length})">` +
      `<animate attributeName="x" values="-140;${VISTA.w}" dur="${durata}s" ${inizio(caso() * durata, durata)} repeatCount="indefinite"/>` +
      `</rect>`
    )
  }).join('')
  return `<defs>${gradienti}</defs><rect width="${VISTA.w}" height="${VISTA.h}" fill="#0b1026"/>${scie}`
}

// ---------------------------------------------------------------- matrix

// Caratteri larghi una cella: katakana a mezza larghezza e cifre.
const GLIFI = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜ0123456789'
/** I colori di una goccia, dalla coda scura alla testa chiara (in basso). */
const GOCCIA = ['#064e1a', '#0b6b26', '#15803d', '#16a34a', '#22c55e', '#d1fae5']

/** Pioggia di caratteri verdi: ogni colonna ha la sua goccia, la sua velocita' e la sua pausa. In px. */
const matrix = (larghezza: number, alto: number) => {
  const caso = generatore(11)
  const passo = 17
  const discesa = GOCCIA.length * passo + passo
  const stile = `<style>text{font:14px monospace}${GOCCIA.map((c, i) => `.m${i}{fill:${c}}`).join('')}</style>`
  const gocce = Array.from({ length: Math.ceil(larghezza / 20) }, (_, i) => {
    const glifi = GOCCIA.map(
      (_c, k) => `<tspan x="0" dy="${passo}" class="m${k}">${GLIFI[Math.floor(caso() * GLIFI.length)]}</tspan>`,
    ).join('')
    const caduta = 1.4 + caso() * 2.4
    const durata = Math.round((caduta + caso() * 2.5) * 10) / 10
    return (
      `<g transform="translate(${4 + i * 20} 0)"><g>` +
      `<animateTransform attributeName="transform" type="translate" values="0 -${discesa};0 ${alto};0 ${alto}" keyTimes="0;${Math.min(0.98, caduta / durata).toFixed(3)};1" dur="${durata}s" ${inizio(caso() * durata, durata)} repeatCount="indefinite"/>` +
      `<text>${glifi}</text></g></g>`
    )
  }).join('')
  return `${stile}<rect width="100%" height="100%" fill="#020804"/>${gocce}`
}

// ---------------------------------------------------------------- stelle

/** Cielo in due piani che scorrono da sinistra a destra, stelle che brillano e ogni tanto una cometa. In px. */
const stelle = (larghezza: number, alto: number) => {
  const caso = generatore(23)
  // Stelle per pixel come nella barra a celle: ~0,07 e ~0,035 per cella di 8x20 px.
  const area = larghezza * alto
  const piano = (id: string, quante: number, raggio: number, colore: string) =>
    `<g id="${id}">` +
    Array.from({ length: quante }, (_, i) => {
      const cerchio = `cx="${n(caso() * larghezza)}" cy="${n(2 + caso() * (alto - 4))}" r="${raggio}" fill="${colore}"`
      if (i % 3 !== 0) return `<circle ${cerchio}/>`
      const brillio = Math.round((1.8 + caso() * 2.4) * 10) / 10
      return `<circle ${cerchio}><animate attributeName="opacity" values="1;.25;1" dur="${brillio}s" ${inizio(caso() * brillio, brillio)} repeatCount="indefinite"/></circle>`
    }).join('') +
    `</g>`
  // Due copie affiancate che scorrono di una larghezza intera: il giro si chiude senza salti.
  // La velocita' e' quella della barra a celle: ~10 e ~28 px al secondo.
  const scorre = (contenuto: string, id: string, pxAlSecondo: number) => {
    const durata = Math.round((larghezza / pxAlSecondo) * 10) / 10
    return (
      `<g><animateTransform attributeName="transform" type="translate" values="0 0;${larghezza} 0" dur="${durata}s" ${inizio(0, durata)} repeatCount="indefinite"/>` +
      `${contenuto}<use href="#${id}" x="-${larghezza}"/></g>`
    )
  }
  const cometa = (y: number, durata: number, scarto: number) =>
    `<g><animateTransform attributeName="transform" type="translate" values="-120 ${n(y)};${larghezza + 100} ${n(y)};${larghezza + 100} ${n(y)}" keyTimes="0;.6;1" dur="${durata}s" ${inizio(scarto, durata)} repeatCount="indefinite"/>` +
    `<rect x="-70" y="-1" width="70" height="2" fill="url(#coda)"/><circle r="2" fill="#fde68a"/></g>`
  return (
    `<linearGradient id="coda"><stop offset="0" stop-color="#fde68a" stop-opacity="0"/><stop offset="1" stop-color="#fde68a"/></linearGradient>` +
    `<rect width="100%" height="100%" fill="#050816"/>` +
    scorre(piano('lontane', Math.round((area * 0.07) / 160), 0.9, '#94a3b8'), 'lontane', 10) +
    scorre(piano('vicine', Math.round((area * 0.035) / 160), 1.3, '#e0e7ff'), 'vicine', 28) +
    cometa(alto * 0.35, 9, 3) +
    cometa(alto * 0.62, 14, 11)
  )
}

// ---------------------------------------------------------------- fiamme

const LINGUE = ['#ea580c', '#f59e0b', '#b91c1c', '#ea580c', '#fde68a']

/** Fiamme che salgono: lingue sfocate che nascono sul fondo, si stringono e si spengono in alto. */
const fiamme = () => {
  const caso = generatore(31)
  const lingue = Array.from({ length: 22 }, (_, i) => {
    const cx = caso() * VISTA.w
    const rx = 30 + caso() * 45
    const durata = Math.round((1.3 + caso() * 1.4) * 10) / 10
    const scarto = caso() * durata
    const sale = (attributo: string, da: string, a: string) =>
      `<animate attributeName="${attributo}" values="${da};${a}" dur="${durata}s" ${inizio(scarto, durata)} repeatCount="indefinite"/>`
    return (
      `<ellipse cx="${n(cx)}" cy="92" rx="${n(rx)}" ry="24" fill="${LINGUE[i % LINGUE.length]}">` +
      sale('cy', '92', '6') +
      sale('ry', '24', '6') +
      sale('rx', n(rx), n(rx * 0.4)) +
      sale('opacity', '.95', '0') +
      sale('cx', n(cx), n(cx + (caso() - 0.5) * 40)) +
      `</ellipse>`
    )
  }).join('')
  return (
    `<defs>` +
    `<linearGradient id="brace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0402"/><stop offset=".45" stop-color="#3b0a05"/><stop offset=".8" stop-color="#7f1d1d"/><stop offset="1" stop-color="#b91c1c"/></linearGradient>` +
    `<filter id="fuoco" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14 7"/></filter>` +
    `</defs>` +
    `<rect width="${VISTA.w}" height="${VISTA.h}" fill="url(#brace)"/>` +
    `<g filter="url(#fuoco)" opacity=".85">` +
    `<rect y="62" width="${VISTA.w}" height="18" fill="#f59e0b" opacity=".35"><animate attributeName="opacity" values=".25;.45;.3;.4;.25" dur="1.7s" ${inizio(0, 1.7)} repeatCount="indefinite"/></rect>` +
    lingue +
    `</g>`
  )
}

// ---------------------------------------------------------------- scelta

/** Un disegno pronto, con i segnaposto del tempo: il contenuto e il sistema di coordinate. */
type Pronto = { corpo: string; vista: { w: number; h: number } }

const disegna = (effetto: string, righe: number, larghezza: number, alto: number): Pronto => {
  const px = { w: larghezza, h: alto }
  switch (effetto) {
    case 'aurora':
      return { corpo: aurora(), vista: VISTA }
    case 'pixel':
      return { corpo: pixel(righe), vista: VISTA }
    case 'matrix':
      return { corpo: matrix(larghezza, alto), vista: px }
    case 'stelle':
      return { corpo: stelle(larghezza, alto), vista: px }
    case 'fiamme':
      return { corpo: fiamme(), vista: VISTA }
    default:
      return { corpo: fluido(), vista: VISTA }
  }
}

const pronti = new Map<string, Pronto>()

/**
 * Lo sfondo SVG di un'animazione per una barra di `righe` righe, largo `larghezza` px, al punto
 * in cui l'animazione e' arrivata a `secondi` (l'orologio, in secondi); con la scia di luce se
 * Claude lavora. Fluido se l'animazione non ne ha uno.
 */
export const sfondoSvg = (effetto: string, righe: number, larghezza: number, attivo: boolean, secondi: number): string => {
  const r = Math.max(1, righe)
  const alto = altezzaSvg(r)
  const chiave = `${effetto}:${r}:${larghezza}`
  let pronto = pronti.get(chiave)
  if (!pronto) {
    pronto = disegna(effetto, r, larghezza, alto)
    pronti.set(chiave, pronto)
  }
  const lampo = attivo ? scia(pronto.vista.w) : ''
  return aOra(`${apri(larghezza, alto, pronto.vista)}${pronto.corpo}${lampo}</svg>`, secondi)
}
