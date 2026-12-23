import type { BoxProps, ElementConstructor, RenderElement, SvgProps, TextProps } from 'claude-code'

import { altezzaSvg, coloreDiFondo, LARGHEZZA_SVG, larghezzaDisegno, sfondoSvg } from './svg'

// Disegno della barra animata, per due strade:
// - il modulo Client `sfondo.tsx` (terminale): celle colorate, col suo orologio sul thread di disegno;
// - il modulo degli hook (app desktop): i riquadri sopra un `Svg` che anima il browser (`svg.ts`),
//   liscio e senza celle; a ogni ridisegno il disegno riparte dal punto in cui era arrivato.
// Funzioni pure: nessun `$`, nessuno stato.

export type Pillola = { testo: string; colore: string }

export type SfondoProps = {
  pillole: Pillola[]
  effetto: string
  attivo: boolean
  righe: number
  scritte: string
}

export type Elementi = { Box: ElementConstructor<BoxProps>; Text: ElementConstructor<TextProps> }
export type ElementiSvg = Elementi & { Svg: ElementConstructor<SvgProps> }

/**
 * Lo sfondo della barra sull'app desktop, steso sulla cornice che l'app disegna intorno alla
 * fascia (grigia, raggio 10 px, margine 8 px ai lati e (40px - 1lh)/2 sopra e sotto, mezza riga
 * con righe da 20 px): un Box assoluto ancorato ai bordi della barra e allargato con i margini
 * negativi di mezza riga e di una colonna. Il bordo `round` ha il raggio della cornice (10 px,
 * 12 px con la densita' «comfortable»); la sua linea di 1 px e' trasparente e lascia vedere il
 * colore di fondo, non il grigio. Il bordo porta un margine interno dell'app: `padding: 0` lo toglie.
 */
export const sfondoCornice = (colore: string): Partial<BoxProps> => ({
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  marginX: -1,
  marginY: -1,
  borderStyle: 'round',
  borderColor: '#00000000',
  backgroundColor: colore,
  overflow: 'hidden',
  padding: 0,
})

/**
 * Le pillole due volte: la copia nel flusso da' l'altezza alla barra (va a capo quando e'
 * stretta) e resta coperta dallo sfondo; quella assoluta, ultima, si vede sopra e va a capo
 * negli stessi punti perche' ha la stessa larghezza e gli stessi margini.
 */
const barraSuSfondo = ({ Box, Text }: Elementi, pillole: Pillola[], righe: number, trasparenti: boolean, sfondo: RenderElement): RenderElement => {
  const riquadri = (chiave: string, posizione: Partial<BoxProps>) =>
    Box({
      key: chiave,
      ...posizione,
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: 1,
      paddingX: 1,
      // Le scritte al centro: le righe in piu' si dividono sopra e sotto.
      paddingY: Math.floor((righe - 1) / 2),
      children: pillole.map(p =>
        trasparenti
          ? Box({
              paddingX: 1,
              flexShrink: 0,
              children: [Text({ color: schiarisci(p.colore), bold: true, wrap: 'truncate', children: [p.testo] })],
            })
          : Box({
              backgroundColor: p.colore,
              paddingX: 1,
              flexShrink: 0,
              children: [Text({ color: '#ffffff', bold: true, wrap: 'truncate', children: [p.testo] })],
            }),
      ),
    })

  return Box({
    key: 'barra',
    position: 'relative',
    flexDirection: 'column',
    width: '100%',
    children: [riquadri('misura', {}), sfondo, riquadri('riquadri', { position: 'absolute', top: 0, left: 0, right: 0 })],
  })
}

/** La barra con lo sfondo fisso del tema (animazione spenta) sull'app desktop, steso sulla cornice. */
export const disegnaBarraFissa = (el: Elementi, pillole: Pillola[], colore: string, scritte = 'colorate'): RenderElement =>
  barraSuSfondo(el, pillole, 1, scritte === 'trasparenti', el.Box({ key: 'sfondo', ...sfondoCornice(colore) }))

// ---------------------------------------------------------------- colori

type Rgb = [number, number, number]

/** Una cella dello sfondo: il colore di fondo e, a volte, un carattere col suo colore. */
type Cella = { bg: Rgb; ch?: string; fg?: Rgb }

const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const esadecimale = ([r, g, b]: Rgb) =>
  `#${[r, g, b].map(c => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('')}`

const mescola = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

/** Il colore di un riquadro schiarito: il testo delle scritte trasparenti, leggibile sugli sfondi scuri. */
export const schiarisci = (hex: string) => esadecimale(mescola(rgb(hex), [255, 255, 255], 0.55))

/** Colore lungo una scala di tappe, v fra 0 e 1. */
const scala = (tappe: Rgb[], v: number): Rgb => {
  const x = Math.max(0, Math.min(0.9999, v)) * (tappe.length - 1)
  const i = Math.floor(x)
  return mescola(tappe[i] ?? tappe[0]!, tappe[i + 1] ?? tappe[i] ?? tappe[0]!, x - i)
}

// Tinte scure: il testo bianco dei riquadri deve restare leggibile sopra lo sfondo.
const FLUIDO = ['#1e1b4b', '#3b0764', '#5b21b6', '#155e75', '#1e3a8a', '#1e1b4b'].map(rgb)
const AURORA = ['#022c22', '#064e3b', '#0f766e', '#4c1d95', '#701a75', '#022c22'].map(rgb)
const FUOCO = ['#0c0402', '#3b0a05', '#7f1d1d', '#b91c1c', '#ea580c', '#f59e0b', '#fde68a'].map(rgb)
const NOTTE = rgb('#0b1026')
const NEON = ['#22d3ee', '#a78bfa', '#f472b6', '#34d399', '#fbbf24'].map(rgb)
const MATRIX_FONDO = rgb('#020804')
const MATRIX_SCURO = rgb('#064e1a')
const MATRIX_VIVO = rgb('#22c55e')
const MATRIX_TESTA = rgb('#d1fae5')
const CIELO = rgb('#050816')
const STELLA_LONTANA = rgb('#94a3b8')
const STELLA_VICINA = rgb('#e0e7ff')
const COMETA = rgb('#fde68a')

// Caratteri larghi una cella: katakana a mezza larghezza e cifre.
const GLIFI = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜ0123456789'

// ---------------------------------------------------------------- casualita' stabile

/** Un numero fra 0 e 1 che dipende solo dagli argomenti: lo stesso punto, lo stesso valore. */
const caso = (x: number, y: number, z = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

const liscio = (k: number) => k * k * (3 - 2 * k)

/** Rumore continuo: interpola i valori di `caso` sui punti interi vicini. */
const rumore = (x: number, y: number) => {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = liscio(x - ix)
  const fy = liscio(y - iy)
  const a = caso(ix, iy)
  const b = caso(ix + 1, iy)
  const c = caso(ix, iy + 1)
  const d = caso(ix + 1, iy + 1)
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy
}

// ---------------------------------------------------------------- effetti

type Effetto = (x: number, y: number, t: number, colonne: number, righe: number) => Cella

const fluido: Effetto = (x, y, t) => {
  const v =
    Math.sin(x * 0.11 + t) +
    Math.sin(y * 1.3 - t * 1.2) +
    Math.sin(x * 0.06 + y * 0.8 + t * 0.6) +
    Math.sin(Math.sqrt((x - 40) ** 2 * 0.02 + (y - 1) ** 2) - t * 0.9)
  return { bg: scala(FLUIDO, (v + 4) / 8) }
}

const aurora: Effetto = (x, y, t) => {
  const onda = Math.sin(x * 0.045 + t * 0.5) * 0.5 + Math.sin(x * 0.013 - t * 0.3) * 0.5
  const v = (onda + 1) / 2 + Math.sin(y * 0.9 + x * 0.03 + t) * 0.08
  return { bg: scala(AURORA, v) }
}

/** Scie luminose che scorrono da sinistra a destra, ognuna con la sua velocita'. */
const pixel: Effetto = (x, y, t, colonne, righe) => {
  const scie = Math.max(4, Math.round((colonne * righe) / 45))
  const giro = colonne + 12
  let luce: Rgb = NOTTE
  for (let i = 0; i < scie; i++) {
    if (i % righe !== y) continue
    const velocita = 9 + ((i * 37) % 11)
    const testa = (((i * 53) % giro) + t * velocita) % giro
    const distanza = testa - x
    if (distanza < 0 || distanza > 7) continue
    const intensita = 1 - distanza / 8
    luce = mescola(luce, NEON[i % NEON.length]!, intensita * intensita)
  }
  return { bg: luce }
}

/** Pioggia di caratteri verdi: ogni colonna ha la sua goccia, con la testa chiara e la scia che sfuma. */
const matrix: Effetto = (x, y, t, _colonne, righe) => {
  const velocita = 3 + caso(x, 1) * 5
  const periodo = righe + 4 + Math.floor(caso(x, 2) * 9)
  const testa = (t * velocita + caso(x, 3) * periodo) % periodo
  const distanza = testa - y
  if (distanza < 0 || distanza > 4) return { bg: MATRIX_FONDO }
  const glifo = GLIFI[Math.floor(caso(x, y, Math.floor(t * 6 + x)) * GLIFI.length)] ?? '0'
  const fg = distanza < 1 ? MATRIX_TESTA : mescola(MATRIX_SCURO, MATRIX_VIVO, 1 - distanza / 4)
  return { bg: MATRIX_FONDO, ch: glifo, fg }
}

/** Cielo in due piani che scorrono da sinistra a destra, stelle che brillano e ogni tanto una cometa. */
const stelle: Effetto = (x, y, t, colonne, righe) => {
  const piani = [
    { velocita: 1.2, densita: 0.07, colore: STELLA_LONTANA, glifo: '·' },
    { velocita: 3.5, densita: 0.035, colore: STELLA_VICINA, glifo: '+' },
  ]
  // La cometa: una ogni giro e mezzo della barra, su una riga che cambia ogni passaggio.
  const giro = colonne * 2.5
  const passaggio = Math.floor((t * 30) / giro)
  const posizione = (t * 30) % giro
  if (y === Math.floor(caso(passaggio, 7) * righe)) {
    const distanza = posizione - x
    if (distanza >= 0 && distanza < 1) return { bg: CIELO, ch: '*', fg: COMETA }
    if (distanza >= 1 && distanza < 6) return { bg: CIELO, ch: '─', fg: mescola(CIELO, COMETA, 1 - distanza / 6) }
  }
  for (let p = piani.length - 1; p >= 0; p--) {
    const piano = piani[p]!
    const sorgente = Math.floor(x - t * piano.velocita)
    if (caso(sorgente, y, p + 11) >= piano.densita) continue
    const brillio = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.5 + caso(sorgente, y, p + 21) * 6.28))
    return { bg: CIELO, ch: piano.glifo, fg: mescola(CIELO, piano.colore, brillio) }
  }
  return { bg: CIELO }
}

/** Fiamme che salgono: rumore che scorre verso l'alto, piu' caldo sulla riga di fondo. */
const fiamme: Effetto = (x, y, t, _colonne, righe) => {
  const calore =
    rumore(x * 0.22, y * 0.9 + t * 2.4) * 0.65 +
    rumore(x * 0.55 + 31, y * 1.8 + t * 4.1) * 0.35
  const base = (y + 1) / righe
  return { bg: scala(FUOCO, calore * 0.75 + base * 0.45 - 0.2) }
}

const EFFETTI: Record<string, Effetto> = { fluido, aurora, pixel, matrix, stelle, fiamme }

// ---------------------------------------------------------------- larghezze

/** Celle occupate da un testo: le emoji ne prendono due. Una stima basta, la riga taglia l'eccesso. */
const larghezza = (testo: string) => {
  let celle = 0
  for (const c of testo) {
    const cp = c.codePointAt(0) ?? 0
    if (cp === 0xfe0f) continue
    celle += cp >= 0x1f300 || cp === 0x23f1 || cp === 0x23f3 || cp === 0x2705 || cp === 0x26a1 ? 2 : 1
  }
  return celle
}

// ---------------------------------------------------------------- disegno

/** La barra intera: righe di celle animate, i riquadri sulla riga centrale. */
export const disegnaBarra = (
  { Box, Text }: Elementi,
  pillole: Pillola[],
  nomeEffetto: string,
  righeChieste: number,
  colonne: number,
  t: number,
  scritte = 'colorate',
): RenderElement => {
  const righe = Math.max(1, righeChieste)
  const effetto = EFFETTI[nomeEffetto] ?? fluido
  const rigaPillole = Math.floor(righe / 2)
  const trasparenti = scritte === 'trasparenti'

  if (colonne <= 0) return Box({ height: righe, children: [] })

  /** Celle animate da `da` a `a` (esclusa) sulla riga y: i fondi uguali e senza carattere si fondono. */
  const tratto = (y: number, da: number, a: number): RenderElement[] => {
    const pezzi: RenderElement[] = []
    let inizio = da
    let colore = ''
    const chiudi = (x: number) => {
      if (colore && x > inizio) pezzi.push(Text({ backgroundColor: colore, children: [' '.repeat(x - inizio)] }))
      colore = ''
    }
    for (let x = da; x < a; x++) {
      const cella = effetto(x, y, t, colonne, righe)
      const fondo = esadecimale(cella.bg)
      if (cella.ch) {
        chiudi(x)
        pezzi.push(Text({ backgroundColor: fondo, color: esadecimale(cella.fg ?? cella.bg), children: [cella.ch] }))
        inizio = x + 1
        continue
      }
      if (fondo !== colore) {
        chiudi(x)
        colore = fondo
        inizio = x
      }
    }
    chiudi(a)
    return pezzi
  }

  const file: RenderElement[] = []
  for (let y = 0; y < righe; y++) {
    const celle: RenderElement[] = []
    if (y === rigaPillole) {
      celle.push(...tratto(y, 0, Math.min(colonne, 1)))
      let x = 1
      pillole.forEach(p => {
        const testo = ` ${p.testo} `
        celle.push(
          trasparenti
            ? Text({ backgroundColor: esadecimale(effetto(x, y, t, colonne, righe).bg), color: schiarisci(p.colore), bold: true, children: [testo] })
            : Text({ backgroundColor: p.colore, color: '#ffffff', bold: true, children: [testo] }),
        )
        x += larghezza(testo)
        celle.push(...tratto(y, x, Math.min(colonne, x + 1)))
        x += 1
      })
      celle.push(...tratto(y, x, colonne))
    } else {
      celle.push(...tratto(y, 0, colonne))
    }
    file.push(Box({ key: `riga${y}`, flexDirection: 'row', overflow: 'hidden', height: 1, children: celle }))
  }

  return Box({ flexDirection: 'column', width: colonne, children: file })
}

/**
 * La barra per l'app desktop: i riquadri informativi sopra un `Svg` disegnato come immagine e
 * animato dal browser. I riquadri stanno nel flusso e vanno a capo interi quando la barra e'
 * stretta: la barra si allunga e lo sfondo, ancorato ai quattro bordi, la segue. L'app ricarica
 * l'immagine a ogni ridisegno, quindi il disegno nasce gia' al punto dell'orologio (`secondi`);
 * mentre Claude lavora ha in piu' una scia di luce. Lo sfondo copre la cornice dell'app, con i suoi
 * angoli arrotondati (`sfondoCornice`).
 */
export const disegnaBarraSvg = (
  { Box, Text, Svg }: ElementiSvg,
  pillole: Pillola[],
  nomeEffetto: string,
  righeChieste: number,
  colonne: number,
  attivo: boolean,
  secondi: number,
  scritte = 'colorate',
): RenderElement => {
  const righe = Math.max(1, righeChieste)

  // L'immagine e' piu' alta della cornice: sta in fondo, e l'eccesso lo taglia questo Box in alto.
  const sfondo = Box({
    key: 'sfondo',
    ...sfondoCornice(coloreDiFondo(nomeEffetto)),
    flexDirection: 'column',
    justifyContent: 'flex-end',
    children: [
      Box({
        key: 'disegno',
        flexShrink: 0,
        children: [
          // Immagine, non riquadro interattivo: quello nell'app non si vede (2.1.308).
          Svg({
            source: sfondoSvg(nomeEffetto, righe, larghezzaDisegno(colonne), attivo, secondi),
            alt: `Sfondo animato della barra: ${nomeEffetto}`,
            width: LARGHEZZA_SVG,
            height: altezzaSvg(righe),
          }),
        ],
      }),
    ],
  })

  return barraSuSfondo({ Box, Text }, pillole, righe, scritte === 'trasparenti', sfondo)
}
