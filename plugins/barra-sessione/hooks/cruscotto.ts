import type { BoxProps, ElementConstructor, RenderElement, SvgProps, TextProps } from 'claude-code'

import { sfondoCornice } from './disegno'
import { LARGHEZZA_SVG } from './svg'

// Lo stile «cruscotto» della barra: un pannello scuro in stile plancia di nave, disegnato come UN
// solo `Svg` sull'app desktop (immagine non interattiva) con le animazioni dentro il disegno (SMIL),
// e un'alternativa a Box/Text dove l'Svg non c'e' (terminale). Funzioni pure: nessun `$`, nessuno
// stato. I colori seguono lo sfondo scelto con la mod `sfondi` (v. `tavolozzaDi`).
//
// Regole dell'app desktop che qui si rispettano:
// - niente timer che ridisegnano: il moto e' tutto dentro l'Svg, a giri lunghi, e a ogni ridisegno
//   ogni animazione riparte dal punto dell'orologio (`begin` negativo), come in svg.ts;
// - disegno piccolo (qualche decina di KB): l'app scarta quelli troppo pesanti (limite 131072).

export type DatiCruscotto = {
  /** L'ora, in millisecondi. */
  adesso: number
  /** Quando e' cominciata la sessione, in millisecondi. */
  inizio: number
  contesto: number | null
  token: number | null
  finestra: number | null
  limite5h: number | null
  reset5h: number | null
  limite7g: number | null
  reset7g: number | null
  costo: number | null
  branch: string | null
  /** File modificati; null se non si sa. */
  modificati: number | null
  sporco: boolean
  /** Istante dell'ultimo commit, in millisecondi; null se non si sa. */
  ultimoCommit: number | null
  turni: number
  strumenti: number
  /** Durata dell'ultimo giro concluso, in millisecondi. */
  ultimoGiro: number | null
  inLavoro: boolean
  /** L'ultimo strumento chiamato nel giro in corso. */
  strumento: string | null
  /** Il modello, gia' col nome da mostrare («Opus 5.5»). */
  modello?: string | null
  /** Task completati e creati nella sessione; null se non ce ne sono. */
  task?: { fatti: number; totali: number } | null
  /** Da quanto dura il giro in corso, in millisecondi, e quanti strumenti ha chiamato. */
  giro?: { durata: number; strumenti: number } | null
  /** La festa del giorno (o scelta a mano): decorazione, cappello alla mascotte e saluto suoi. */
  festa?: Festa | null
}

/** Le feste del cruscotto, ognuna con decorazione, cappello e saluto. */
export type Festa = 'natale' | 'capodanno' | 'befana' | 'pasqua'

export type ElementiCruscotto = {
  Box: ElementConstructor<BoxProps>
  Svg: ElementConstructor<SvgProps>
}

export type ElementiTesto = {
  Box: ElementConstructor<BoxProps>
  Text: ElementConstructor<TextProps>
}

/** Altezza del pannello in px: circa sei righe di testo, il cuore della barra. */
export const ALTEZZA_CRUSCOTTO = 136
/** Altezza del cruscotto in una riga sola (altezza 1). */
export const ALTEZZA_COMPATTO = 30
/** Altezza del cruscotto ridotto, tre righe: quando la sessione ha poco posto. */
export const ALTEZZA_RIDOTTO = 76

/** Le tre forme del cruscotto: il pannello intero, quello ridotto a tre righe, la riga sola. */
export type Forma = 'intero' | 'ridotto' | 'riga'

// ---------------------------------------------------------------- colori

type Rgb = [number, number, number]

const rgb = (colore: string): Rgb => {
  const v = parseInt(colore.slice(1), 16)
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}

const esa = ([r, g, b]: Rgb) =>
  `#${[r, g, b].map(c => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('')}`

/** Il colore `a` spostato verso `b` di una frazione `k`. */
const mescola = (a: string, b: string, k: number) => {
  const [r1, g1, b1] = rgb(a)
  const [r2, g2, b2] = rgb(b)
  return esa([r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k])
}

type Decorazione = 'stelle' | 'onda' | 'koi' | 'brace' | 'petali' | 'pioggia' | 'aurora' | Festa | 'nessuna'

/**
 * `chiaro`: tema chiaro, scritte scure. `inChiaro`: nessuno sfondo dice i colori, quindi il disegno
 * segue la modalita' dell'app da solo e con l'app chiara usa questa tavolozza, v. `conModoChiaro`.
 */
export type Tavolozza = { id: string; base: string; accento: string; decorazione: Decorazione; chiaro?: boolean; inChiaro?: Tavolozza }

/** Una per scena della mod `sfondi`: fondo, tinta e decorazione animata. */
const TAVOLOZZE: Record<string, Tavolozza> = {
  notte: { id: 'notte', base: '#0b0f24', accento: '#7f8fd0', decorazione: 'stelle' },
  laguna: { id: 'laguna', base: '#0a0f22', accento: '#4f7fd0', decorazione: 'onda' },
  koi: { id: 'koi', base: '#071a1e', accento: '#2fa3a8', decorazione: 'koi' },
  camino: { id: 'camino', base: '#140a08', accento: '#e8742e', decorazione: 'brace' },
  sakura: { id: 'sakura', base: '#140c16', accento: '#e07a9a', decorazione: 'petali' },
  pioggia: { id: 'pioggia', base: '#0a0d16', accento: '#6f8fd6', decorazione: 'pioggia' },
  aurora: { id: 'aurora', base: '#060d16', accento: '#2fc79a', decorazione: 'aurora' },
  // Scene che potranno arrivare: solo la tinta, nessuna decorazione.
  eclissi: { id: 'eclissi', base: '#020202', accento: '#ff9a2e', decorazione: 'nessuna' },
  terra: { id: 'terra', base: '#020202', accento: '#4fa3ff', decorazione: 'nessuna' },
  natale: { id: 'natale', base: '#0b1630', accento: '#4cc08d', decorazione: 'natale' },
}

/**
 * Per `nessuno`, gli id `te-…` e ogni scena sconosciuta: ciano su quasi nero con l'app scura, la
 * sua versione chiara (`NEUTRA_CHIARA`) con l'app chiara.
 */
const NEUTRA_CHIARA: Tavolozza = { id: 'neutra', base: '#f5f7fa', accento: '#1f9fb5', decorazione: 'nessuna', chiaro: true }
const NEUTRA: Tavolozza = { id: 'neutra', base: '#070a10', accento: '#35c6dc', decorazione: 'nessuna', inChiaro: NEUTRA_CHIARA }
/** La neutra di una festa: la sua tinta su scuro, e la versione per l'app chiara. */
const festiva = (id: Festa, base: string, accento: string, accentoChiaro: string): Tavolozza => ({
  id,
  base,
  accento,
  decorazione: id,
  inChiaro: { id, base: '#f5f7fa', accento: accentoChiaro, decorazione: id, chiaro: true },
})
const FESTIVE: Record<Festa, Tavolozza> = {
  natale: festiva('natale', '#0b1630', '#4cc08d', '#2f9e6e'),
  capodanno: festiva('capodanno', '#0d0b1e', '#e0b84a', '#c9971c'),
  befana: festiva('befana', '#120c1f', '#a77be0', '#8a5cc7'),
  pasqua: festiva('pasqua', '#0c1a14', '#7fcf8a', '#3f9b55'),
}
const FESTE_DECORAZIONI: readonly Decorazione[] = ['natale', 'capodanno', 'befana', 'pasqua']

/** La tavolozza della scena scelta con `sfondi` (stringa, o undefined se non c'e'). */
const ESA = /^#[0-9a-f]{6}$/i

/**
 * La tavolozza dello sfondo scelto con `sfondi`. `scena` e' l'id della scena (stringa) oppure
 * `{ id, base, accento, chiaro }` quando `sfondi` dice anche i colori del tema: allora valgono
 * quelli, per ogni sfondo, anche i temi copiati e quelli chiari.
 */
export const tavolozzaDi = (scena: unknown): Tavolozza => {
  const oggetto = typeof scena === 'object' && scena !== null ? (scena as Record<string, unknown>) : null
  const nome = oggetto ? oggetto['id'] : scena
  // Gli sfondi disegnati di `sfondi` (`dis-koi`, `dis-natale`) hanno la tavolozza del loro soggetto.
  const id = typeof nome === 'string' ? nome.replace(/^dis-/, '') : ''
  const nota = Object.hasOwn(TAVOLOZZE, id) ? TAVOLOZZE[id] : undefined
  const base = oggetto?.['base']
  const accento = oggetto?.['accento']
  if (typeof base === 'string' && typeof accento === 'string' && ESA.test(base) && ESA.test(accento)) {
    return { id: nota?.id ?? 'tinta', base, accento, decorazione: nota?.decorazione ?? 'nessuna', chiaro: oggetto?.['chiaro'] === true }
  }

  return nota ?? NEUTRA
}

/**
 * La tavolozza del disegno: quella dello sfondo; in un giorno di festa la neutra prende la tinta
 * della festa e ogni scena la sua decorazione al posto di quella di sempre.
 */
const tavolozzaPer = (scena: unknown, d: DatiCruscotto): Tavolozza => {
  const t = tavolozzaDi(scena)
  if (!d.festa) return t
  return t.inChiaro === NEUTRA_CHIARA ? FESTIVE[d.festa] : { ...t, decorazione: d.festa }
}

const GIORNO = 86_400_000

/** La domenica di Pasqua dell'anno, calendario gregoriano (algoritmo di Meeus), a mezzanotte locale. */
export const pasquaDel = (anno: number): Date => {
  const a = anno % 19
  const b = Math.floor(anno / 100)
  const c = anno % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mese = Math.floor((h + l - 7 * m + 114) / 31)
  const giorno = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(anno, mese - 1, giorno)
}

/**
 * La festa di un istante, ora locale: Capodanno il 31 dicembre e il 1° gennaio, Befana il 5 e il 6
 * gennaio, Natale dal 1° dicembre al 4 gennaio (tolto Capodanno), Pasqua dal giovedi' santo a
 * Pasquetta. Altrimenti null.
 */
export const festaDel = (ms: number): Festa | null => {
  const d = new Date(ms)
  const mese = d.getMonth()
  const giorno = d.getDate()
  if ((mese === 11 && giorno === 31) || (mese === 0 && giorno === 1)) return 'capodanno'
  if (mese === 0 && (giorno === 5 || giorno === 6)) return 'befana'
  if (mese === 11 || (mese === 0 && giorno <= 4)) return 'natale'
  const oggi = new Date(d.getFullYear(), mese, giorno).getTime()
  // Arrotondato: il cambio dell'ora legale fa un giorno di 23 o 25 ore.
  const scarto = Math.round((oggi - pasquaDel(d.getFullYear()).getTime()) / GIORNO)
  return scarto >= -3 && scarto <= 1 ? 'pasqua' : null
}

/** Il colore sotto il disegno: copre la cornice grigia dell'app attorno alla fascia. */
export const fondoCruscotto = (scena: unknown) => tavolozzaDi(scena).base

const ARANCIO = '#d97757'
const OCCHI = '#2a140d'
const OK = '#3fd391'
const MEDIO = '#f2b84b'
const ALTO = '#ff6b6b'

const colori = (t: Tavolozza) =>
  t.chiaro === true
    ? {
        // Tema chiaro: scritte scure, e la tinta scurita quel tanto che si legga. Anche verde,
        // ambra e rosso piu' scuri: quelli pensati per il nero sul bianco quasi spariscono.
        base: t.base,
        accento: mescola(t.accento, '#000000', 0.25),
        etichetta: mescola(t.accento, '#000000', 0.38),
        testo: mescola('#1b1e26', t.accento, 0.08),
        tenue: mescola(t.base, '#232733', 0.6),
        spento: mescola(t.base, t.accento, 0.28),
        ok: '#13804f',
        medio: '#a35f00',
        alto: '#c92a2a',
        neve: '#9fb4cf',
        pelliccia: '#d3d9e3',
        filo: '#5b6478',
        colorati: ['#b88600', '#d6337a', '#1f8fbf', '#4a9e1f'],
        pastello: ['#e07a9a', '#4ea3d6', '#d4a72c', '#5fb34a'],
      }
    : {
        base: t.base,
        accento: t.accento,
        etichetta: mescola(t.accento, '#ffffff', 0.18),
        testo: mescola('#eaf0fa', t.accento, 0.07),
        tenue: mescola(t.base, '#dfe6f3', 0.5),
        spento: mescola(t.base, t.accento, 0.2),
        ok: OK,
        medio: MEDIO,
        alto: ALTO,
        neve: '#e8f0ff',
        pelliccia: '#f4f6fa',
        filo: '#3a4256',
        colorati: ['#ffc933', '#ff5fa2', '#4dd8ff', '#9dff6a'],
        pastello: ['#ffb3c7', '#a8dcff', '#ffe98a', '#bdf0a8'],
      }
type Colori = ReturnType<typeof colori>

/** Il colore di una percentuale d'uso: tinta della scena, ambra oltre il 60, rosso oltre l'85. */
const livello = (pct: number, c: Colori) => (pct >= 85 ? c.alto : pct >= 60 ? c.medio : c.accento)

const COLORE_SVG = /\b(fill|stroke|stop-color)="(#[0-9a-f]{6})"/gi

/**
 * Il disegno che segue da solo la modalita' dell'app. L'app dice a Chromium la scelta chiaro/scuro
 * della persona (`nativeTheme.themeSource`), e un Svg mostrato come immagine la legge con
 * `prefers-color-scheme`. Si disegna due volte, con la tavolozza scura e con quella chiara: i due
 * disegni hanno la stessa struttura, quindi i colori si corrispondono uno a uno, e per ogni colore
 * scuro una regola CSS (che vince sull'attributo) mette quello chiaro quando l'app e' chiara.
 * Solo per la tavolozza neutra (anche quella delle feste): con uno sfondo di `sfondi` il tema dell'app e' gia' quello della scena.
 */
const conModoChiaro = (tav: Tavolozza, disegna: (t: Tavolozza) => string): string => {
  const scuro = disegna(tav)
  if (!tav.inChiaro) return scuro
  const chiaro = disegna(tav.inChiaro)
  const a = [...scuro.matchAll(COLORE_SVG)]
  const b = [...chiaro.matchAll(COLORE_SVG)]
  // Strutture diverse: meglio il disegno scuro di sempre che colori scambiati.
  if (a.length !== b.length || a.some((m, i) => m[1] !== b[i]?.[1])) return scuro
  const regole = new Map<string, string>()
  a.forEach((m, i) => {
    const prop = (m[1] ?? '').toLowerCase()
    const da = (m[2] ?? '').toLowerCase()
    const a2 = (b[i]?.[2] ?? '').toLowerCase()
    const chiave = `${prop}|${da}`
    if (da !== a2 && !regole.has(chiave)) regole.set(chiave, `[${prop}="${m[2]}"]{${prop}:${a2}}`)
  })
  if (regole.size === 0) return scuro
  const stile = `<style>@media (prefers-color-scheme:light){${[...regole.values()].join('')}}</style>`
  const fine = scuro.lastIndexOf('</svg>')
  return scuro.slice(0, fine) + stile + scuro.slice(fine)
}

// ---------------------------------------------------------------- formati

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato']
const GIORNI_BREVI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab']

const due = (v: number) => String(v).padStart(2, '0')

const ora = (ms: number) => {
  const d = new Date(ms)
  return `${due(d.getHours())}:${due(d.getMinutes())}`
}

/** «14 novembre 2026 · sabato». */
const dataEstesa = (ms: number) => {
  const d = new Date(ms)
  return `${d.getDate()} ${MESI[d.getMonth()]} ${d.getFullYear()} · ${GIORNI[d.getDay()]}`
}

/** Un intervallo mai negativo (gli orologi della barra si leggono a scatti). */
const nonNeg = (ms: number) => Math.max(0, ms)

/** Durata di sessione: «45s», «12m», «1h 23m». */
const durataSessione = (ms: number) => {
  const m = Math.floor(nonNeg(ms) / 60000)
  if (m < 1) return `${Math.floor(nonNeg(ms) / 1000)}s`
  if (m < 60) return `${m}m`
  return `${Math.floor(m / 60)}h ${due(m % 60)}m`
}

/** Durata di un giro: «12s», «1m 05s». */
const durataGiro = (ms: number) => {
  const s = Math.floor(nonNeg(ms) / 1000)
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${due(s % 60)}s`
}

/** Token in migliaia: «124K». */
const kilo = (v: number) => (v < 1000 ? String(Math.round(v)) : `${Math.round(v / 1000)}K`)

/** «ora», «12 min fa», «3 h fa», «2 giorni fa». */
const fa = (ms: number) => {
  const m = Math.floor(nonNeg(ms) / 60000)
  if (m < 1) return 'ora'
  if (m < 60) return `${m} min fa`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} h fa`
  const g = Math.floor(h / 24)
  return g === 1 ? '1 giorno fa' : `${g} giorni fa`
}

/** «reset 17:40» se e' oggi, «reset ven 09:00» altrimenti. */
const reset = (quando: number, adesso: number) => {
  const a = new Date(quando)
  const b = new Date(adesso)
  const stessoGiorno = a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  return stessoGiorno ? `reset ${ora(quando)}` : `reset ${GIORNI_BREVI[a.getDay()]} ${ora(quando)}`
}

/** «mcp__server__strumento» diventa «strumento»; il resto resta com'e'. */
export const nomeStrumento = (id: string) => {
  const pezzi = id.split('__')
  return pezzi.length > 1 ? (pezzi[pezzi.length - 1] ?? id) : id
}

const taglia = (testo: string, massimo: number) =>
  testo.length > massimo ? `${testo.slice(0, Math.max(1, massimo - 1))}…` : testo

// ---------------------------------------------------------------- SVG di base

const n = (v: number) => String(Math.round(v * 10) / 10)

/** Escape per il testo dell'Svg; via i caratteri di controllo. */
const esc = (testo: string) =>
  testo
    .replace(/[\u0000-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

/** Numeri casuali ripetibili: lo stesso seme, lo stesso disegno. */
const generatore = (seme: number) => () => {
  seme = (seme + 0x6d2b79f5) | 0
  let t = Math.imul(seme ^ (seme >>> 15), 1 | seme)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const limita = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

type Ctx = { W: number; H: number; c: Colori; secondi: number }

/**
 * L'inizio di un'animazione di `durata` secondi, sfasata di `scarto`, riportata al punto in cui
 * sarebbe arrivata a `secondi`: a ogni ridisegno il moto continua invece di ripartire.
 */
const inizio = (k: Ctx, scarto: number, durata: number) =>
  `begin="-${((scarto + k.secondi) % durata).toFixed(2)}s"`

/** Un testo: `classe` da <style>, `fill` e `ancora` opzionali. */
const testo = (x: number, y: number, classe: string, fill: string, contenuto: string, ancora?: 'middle' | 'end') =>
  `<text x="${n(x)}" y="${n(y)}" class="${classe}" fill="${fill}"${ancora ? ` text-anchor="${ancora}"` : ''}>${esc(contenuto)}</text>`

const linea = (x1: number, y1: number, x2: number, y2: number, colore: string, opacita: number) =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${colore}" stroke-opacity="${opacita}" stroke-width="1"/>`

/**
 * Barra a celle (▮ accese e spente): due linee tratteggiate, una sotto con tutte le celle spente e
 * una sopra con quelle accese. Poche decine di caratteri, quante che siano le celle.
 */
const barra = (x: number, y: number, w: number, pct: number, colore: string, c: Colori, alto: number) => {
  const vuoto = 2
  const celle = Math.max(4, Math.floor((w + vuoto) / alto))
  const passo = (w + vuoto) / celle
  const cella = passo - vuoto
  const accese = pct > 0 ? limita(Math.round((limita(pct, 0, 100) / 100) * celle), 1, celle) : 0
  const dash = `${cella.toFixed(2)} ${vuoto}`
  const spente = `<line x1="${n(x)}" y1="${n(y)}" x2="${(x + w).toFixed(2)}" y2="${n(y)}" stroke="${c.spento}" stroke-width="${alto}" stroke-dasharray="${dash}"/>`
  const accesa =
    accese > 0
      ? `<line x1="${n(x)}" y1="${n(y)}" x2="${(x + accese * passo - vuoto).toFixed(2)}" y2="${n(y)}" stroke="${colore}" stroke-width="${alto}" stroke-dasharray="${dash}"/>`
      : ''
  return spente + accesa
}

// ---------------------------------------------------------------- decorazioni dello sfondo

// Ogni decorazione e' sottile e a bassa opacita': sta dietro il testo e non lo disturba. Giri
// lunghi, `begin` negativo, nessun filtro tranne l'aurora (una macchia sfocata, come in svg.ts).

const stelle = (k: Ctx) => {
  const caso = generatore(5)
  const quante = limita(Math.round(k.W / 40), 10, 34)
  return Array.from({ length: quante }, () => {
    const durata = Math.round((2.4 + caso() * 4) * 10) / 10
    const x = n(caso() * k.W)
    const y = n(4 + caso() * (k.H - 8))
    const r = n(0.6 + caso() * 0.9)
    return (
      `<circle cx="${x}" cy="${y}" r="${r}" fill="#cfd8ff" opacity=".2">` +
      `<animate attributeName="opacity" values=".12;.75;.12" dur="${durata}s" ${inizio(k, caso() * durata, durata)} repeatCount="indefinite"/></circle>`
    )
  }).join('')
}

/** Due onde lente lungo il bordo basso: un tratto periodico che scorre di un periodo intero. */
const onda = (k: Ctx) => {
  const una = (y: number, ampiezza: number, periodo: number, durata: number, opacita: number, verso: 1 | -1, scarto: number) => {
    const segmenti = Math.ceil(k.W / (periodo / 2)) + 3
    const d = `M0 ${n(y)}q${n(periodo / 4)} ${n(-ampiezza)} ${n(periodo / 2)} 0${`t${n(periodo / 2)} 0`.repeat(segmenti)}`
    const valori = verso === 1 ? `0 0;${-periodo} 0` : `${-periodo} 0;0 0`
    return (
      `<path d="${d}" fill="none" stroke="${k.c.accento}" stroke-width="1.2" stroke-linecap="round" opacity="${opacita}">` +
      `<animateTransform attributeName="transform" type="translate" values="${valori}" dur="${durata}s" ${inizio(k, scarto, durata)} repeatCount="indefinite"/></path>`
    )
  }
  return una(k.H - 6.5, 2.4, 56, 9, 0.5, 1, 0) + una(k.H - 4.5, 1.6, 38, 13, 0.28, -1, 3)
}

/** Un koi minuscolo che attraversa il bordo basso, lentissimo, e dondola appena. */
const koi = (k: Ctx) => {
  const durata = 46
  const y = n(k.H - 4.5)
  return (
    `<g opacity=".6"><animateTransform attributeName="transform" type="translate" values="-90 ${y};${n(k.W + 20)} ${y}" dur="${durata}s" ${inizio(k, 12, durata)} repeatCount="indefinite"/>` +
    `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -1.6;0 0" dur="3.4s" ${inizio(k, 0, 3.4)} repeatCount="indefinite"/>` +
    `<text font-size="9" fill="${k.c.accento}">${esc('><(((°>')}</text></g></g>`
  )
}

/** Braci che salgono dal fondo, sfumando in alto. */
const brace = (k: Ctx) => {
  const caso = generatore(13)
  const quante = limita(Math.round(k.W / 55), 8, 22)
  const tinte = ['#ff9d4d', '#e8742e', '#ffd08a', '#ff7a2a']
  return Array.from({ length: quante }, (_, i) => {
    const x = caso() * k.W
    const durata = Math.round((5 + caso() * 7) * 10) / 10
    const ini = inizio(k, caso() * durata, durata)
    const sale = (attributo: string, valori: string, extra = '') =>
      `<animate attributeName="${attributo}" values="${valori}"${extra} dur="${durata}s" ${ini} repeatCount="indefinite"/>`
    return (
      `<circle cx="${n(x)}" cy="${n(k.H + 4)}" r="${n(0.8 + caso() * 1.1)}" fill="${tinte[i % tinte.length]}" opacity="0">` +
      sale('cy', `${n(k.H + 4)};-6`) +
      sale('cx', `${n(x)};${n(x + (caso() - 0.5) * 36)}`) +
      sale('opacity', '0;.8;.55;0', ' keyTimes="0;.15;.6;1"') +
      `</circle>`
    )
  }).join('')
}

/** Petali che scivolano da in alto a sinistra verso il basso, girando su se stessi. */
const petali = (k: Ctx) => {
  const caso = generatore(29)
  const quanti = limita(Math.round(k.W / 110), 4, 12)
  return Array.from({ length: quanti }, () => {
    const x0 = caso() * k.W * 0.9 - 20
    const durata = Math.round((12 + caso() * 10) * 10) / 10
    const giro = Math.round((4 + caso() * 3) * 10) / 10
    return (
      `<g><animateTransform attributeName="transform" type="translate" values="${n(x0)} -6;${n(x0 + 40 + caso() * 60)} ${n(k.H + 6)}" dur="${durata}s" ${inizio(k, caso() * durata, durata)} repeatCount="indefinite"/>` +
      `<ellipse rx="2.5" ry="1.4" fill="${k.c.accento}" opacity=".5">` +
      `<animateTransform attributeName="transform" type="rotate" values="0;360" dur="${giro}s" ${inizio(k, 0, giro)} repeatCount="indefinite"/></ellipse></g>`
    )
  }).join('')
}

/** Strisce di pioggia leggere, in diagonale. */
const pioggia = (k: Ctx) => {
  const caso = generatore(41)
  const quante = limita(Math.round(k.W / 42), 10, 36)
  return Array.from({ length: quante }, () => {
    const durata = Math.round((1.4 + caso() * 1.6) * 10) / 10
    const x = caso() * (k.W + 16)
    return (
      `<line x1="0" y1="0" x2="-2.4" y2="9" stroke="${k.c.accento}" stroke-width=".8" stroke-linecap="round" opacity=".22">` +
      `<animateTransform attributeName="transform" type="translate" values="${n(x)} -12;${n(x - 16)} ${n(k.H + 12)}" dur="${durata}s" ${inizio(k, caso() * durata, durata)} repeatCount="indefinite"/></line>`
    )
  }).join('')
}

/** Due nastri sfocati che ondeggiano piano, uno verde e uno violetto: il bagliore dell'aurora. */
const aurora = (k: Ctx) => {
  const passi = 8
  const forma = (fase: number, y0: number) => {
    const alto: string[] = []
    const basso: string[] = []
    for (let i = 0; i <= passi; i++) {
      const x = n((k.W * i) / passi)
      const ya = y0 + 12 * Math.sin(i * 0.85 + fase)
      alto.push(`${x} ${n(ya)}`)
      basso.push(`${x} ${n(ya + 24 + 6 * Math.sin(i * 0.6 + fase * 1.3))}`)
    }
    return `M${alto.join('L')}L${basso.reverse().join('L')}Z`
  }
  const nastro = (fase: number[], y0: number, sfumatura: string, durata: number, scarto: number, respiro: number) =>
    `<path d="${forma(fase[0] ?? 0, y0)}" fill="url(#${sfumatura})" opacity=".5">` +
    `<animate attributeName="d" values="${fase.map(f => forma(f, y0)).concat(forma(fase[0] ?? 0, y0)).join(';')}" dur="${durata}s" ${inizio(k, scarto, durata)} repeatCount="indefinite"/>` +
    `<animate attributeName="opacity" values=".3;.7;.3" dur="${respiro}s" ${inizio(k, scarto, respiro)} repeatCount="indefinite"/></path>`
  const sfuma = (id: string, a: string, b: string) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">` +
    `<stop offset="0" stop-color="${a}" stop-opacity="0"/><stop offset=".3" stop-color="${a}" stop-opacity=".5"/>` +
    `<stop offset=".6" stop-color="${b}" stop-opacity=".42"/><stop offset=".85" stop-color="${a}" stop-opacity=".4"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></linearGradient>`
  return (
    `<defs>${sfuma('au1', k.c.accento, '#6b6be0')}${sfuma('au2', '#6b6be0', k.c.accento)}` +
    `<filter id="aus" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="7 5"/></filter></defs>` +
    `<g filter="url(#aus)">${nastro([0, 2.1, 4.2], 34, 'au1', 17, 0, 8)}${nastro([1.3, 3.4, 5.5], 52, 'au2', 23, 7, 11)}</g>`
  )
}

// I colori delle lucine: uguali col tema chiaro e scuro, si vedono su tutti e due.
const LUCINE = ['#ff4d4d', '#3ddc84', '#ffc933', '#4da6ff']

/**
 * Un filo di lucine lungo il bordo alto, a festoni, che si accendono a turno (quattro gruppi,
 * un'animazione per gruppo: poche righe qualunque sia la larghezza).
 */
const lucine = (k: Ctx) => {
  const passo = 26
  const festone = passo * 2
  const tratti = Math.ceil(k.W / festone) + 1
  const filo = `M0 2${`q${festone / 2} 9 ${festone} 0`.repeat(tratti)}`
  // La y del filo sotto la lampadina: la parabola del festone in cui cade.
  const y = (x: number) => {
    const t = (x % festone) / festone
    return 2 + 9 * 2 * t * (1 - t)
  }
  const gruppi: string[][] = LUCINE.map(() => [])
  for (let i = 0; 6 + i * passo + passo / 2 <= k.W - 4; i++) {
    const x = 6 + i * passo + passo / 2
    const cy = y(x)
    gruppi[i % LUCINE.length]?.push(
      `<rect x="${n(x - 0.9)}" y="${n(cy)}" width="1.8" height="1.6" fill="${k.c.filo}"/><ellipse cx="${n(x)}" cy="${n(cy + 3.6)}" rx="1.9" ry="2.5"/>`,
    )
  }
  const accese = gruppi
    .map((g, i) => {
      const durata = 2.4
      const valori = i % 2 === 0 ? '1;.25;1' : '.25;1;.25'
      return (
        `<g fill="${LUCINE[i]}">` +
        `<animate attributeName="opacity" values="${valori}" keyTimes="0;.5;1" calcMode="discrete" dur="${durata}s" ${inizio(k, i * 0.3, durata)} repeatCount="indefinite"/>` +
        `${g.join('')}</g>`
      )
    })
    .join('')
  return `<path d="${filo}" fill="none" stroke="${k.c.filo}" stroke-width=".9"/>${accese}`
}

/** Fiocchi che scendono piano, ondeggiando appena. */
const neve = (k: Ctx) => {
  const caso = generatore(61)
  const quanti = limita(Math.round(k.W / 38), 8, 40)
  return Array.from({ length: quanti }, () => {
    const x = caso() * k.W
    const durata = Math.round((7 + caso() * 7) * 10) / 10
    const deriva = (caso() - 0.5) * 24
    return (
      `<circle r="${n(0.7 + caso() * 1)}" fill="${k.c.neve}" opacity="${(0.35 + caso() * 0.4).toFixed(2)}">` +
      `<animateTransform attributeName="transform" type="translate" values="${n(x)} -4;${n(x + deriva)} ${n(k.H / 2)};${n(x)} ${n(k.H + 4)}" dur="${durata}s" ${inizio(k, caso() * durata, durata)} repeatCount="indefinite"/></circle>`
    )
  }).join('')
}

const natale = (k: Ctx) => neve(k) + lucine(k)

/** Stelline che brillano piano, del colore della neve: si vedono sul chiaro e sullo scuro. */
const stelline = (k: Ctx, seme: number) => {
  const caso = generatore(seme)
  const quante = limita(Math.round(k.W / 60), 6, 24)
  return Array.from({ length: quante }, () => {
    const durata = Math.round((2.4 + caso() * 4) * 10) / 10
    return (
      `<circle cx="${n(caso() * k.W)}" cy="${n(4 + caso() * (k.H - 8))}" r="${n(0.6 + caso() * 0.8)}" fill="${k.c.neve}" opacity=".2">` +
      `<animate attributeName="opacity" values=".1;.7;.1" dur="${durata}s" ${inizio(k, caso() * durata, durata)} repeatCount="indefinite"/></circle>`
    )
  }).join('')
}

/** Fuochi d'artificio: scoppi di scintille che si aprono e svaniscono, ognuno col suo colore e il suo tempo. */
const fuochi = (k: Ctx) => {
  const caso = generatore(73)
  const quanti = limita(Math.round(k.W / 120), 4, 12)
  return Array.from({ length: quanti }, (_, i) => {
    const cx = 20 + caso() * Math.max(1, k.W - 40)
    const cy = 10 + caso() * k.H * 0.45
    const durata = Math.round((3.2 + caso() * 2.4) * 10) / 10
    const raggio = 11 + caso() * 9
    const ini = inizio(k, caso() * durata, durata)
    const scintille = Array.from({ length: 12 }, (_, j) => {
      const a = (j / 12) * 2 * Math.PI
      return `<circle cx="${n(Math.cos(a) * raggio)}" cy="${n(Math.sin(a) * raggio)}" r="1.4"/><circle cx="${n(Math.cos(a) * raggio * 0.6)}" cy="${n(Math.sin(a) * raggio * 0.6)}" r=".8"/>`
    }).join('')
    return (
      `<g transform="translate(${n(cx)} ${n(cy)})"><g fill="${k.c.colorati[i % k.c.colorati.length] ?? k.c.accento}" opacity="0">` +
      `<animateTransform attributeName="transform" type="scale" values=".15;1;1.15" keyTimes="0;.35;1" dur="${durata}s" ${ini} repeatCount="indefinite"/>` +
      `<animate attributeName="opacity" values="0;.9;0;0" keyTimes="0;.12;.45;1" dur="${durata}s" ${ini} repeatCount="indefinite"/>` +
      `${scintille}</g></g>`
    )
  }).join('')
}

const capodanno = (k: Ctx) => stelline(k, 67) + fuochi(k)

/** La Befana sulla scopa, col sacco: attraversa il pannello in alto, lenta, ondeggiando. */
const voloBefana = (k: Ctx) => {
  const durata = 38
  const sagoma =
    `<path d="M-24 4l8 3M-24 7h8M-24 10l8 -3" stroke="#c9a25a" stroke-width="1.2"/>` +
    `<line x1="-16" y1="7" x2="12" y2="3" stroke="#8a5a2b" stroke-width="1.5" stroke-linecap="round"/>` +
    `<circle cx="-9" cy="0" r="3.4" fill="#8a5a2b"/>` +
    `<path d="M-6 5L3 4L-1 -6Z" fill="${k.c.accento}"/>` +
    `<circle cx="-1" cy="-8" r="2.4" fill="#e8b98f"/>` +
    `<path d="M-5 -9.5h8l-3.5 -8Z" fill="${k.c.accento}"/>`
  return (
    `<g opacity=".85"><animateTransform attributeName="transform" type="translate" values="-40 22;${n(k.W + 40)} 22" dur="${durata}s" ${inizio(k, 9, durata)} repeatCount="indefinite"/>` +
    `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="2.6s" ${inizio(k, 0, 2.6)} repeatCount="indefinite"/>${sagoma}</g></g>`
  )
}

const befana = (k: Ctx) => stelline(k, 89) + voloBefana(k)

/** Uova colorate appese lungo il bordo alto, che dondolano piano. */
const uova = (k: Ctx) => {
  const caso = generatore(83)
  const quante = limita(Math.round(k.W / 110), 4, 14)
  return Array.from({ length: quante }, (_, i) => {
    const x = (k.W * (i + 0.5)) / quante + (caso() - 0.5) * 24
    const durata = Math.round((2.6 + caso() * 1.8) * 10) / 10
    return (
      `<g transform="translate(${n(x)} 0)"><g><animateTransform attributeName="transform" type="rotate" values="-9;9;-9" dur="${durata}s" ${inizio(k, caso() * durata, durata)} repeatCount="indefinite"/>` +
      `<line x1="0" y1="0" x2="0" y2="4" stroke="${k.c.filo}" stroke-width=".7"/>` +
      `<ellipse cx="0" cy="8.4" rx="3.4" ry="4.4" fill="${k.c.pastello[i % k.c.pastello.length] ?? k.c.accento}"/>` +
      `<path d="M-3.2 8l1.6 -1.2 1.6 1.2 1.6 -1.2 1.6 1.2" fill="none" stroke="${k.c.pelliccia}" stroke-width=".7"/></g></g>`
    )
  }).join('')
}

const pasqua = (k: Ctx) => petali(k) + uova(k)

const DECORAZIONI: Record<Decorazione, (k: Ctx) => string> = {
  stelle,
  onda,
  koi,
  brace,
  petali,
  pioggia,
  aurora,
  natale,
  capodanno,
  befana,
  pasqua,
  nessuna: () => '',
}

// ---------------------------------------------------------------- mascotte

const LARGHEZZA_AVATAR = 84
const ALTEZZA_AVATAR = 92
/** Lato di un pixel della mascotte, in px. */
const PIXEL = 3.6

/**
 * La mascotte di Claude Code a pixel, 18 per 10: il corpo largo, due occhi stretti, le braccine ai
 * lati e quattro zampe. A riposo sbatte le palpebre ogni 5,6 s; mentre Claude lavora cammina sul
 * posto (le zampe si alzano a coppie) e gli occhi guardano da un lato all'altro.
 */
// I cappelli delle feste: colori uguali col tema chiaro e scuro.
const ROSSO_CAPPELLO = '#d42a2a'
const ORO = '#f2b84b'
const FUCSIA = '#ff5fa2'
const STREGA = '#4b2d73'
const ROSA_ORECCHIE = '#ff9cb8'

const figura = (x0: number, y0: number, u: number, k: Ctx, lavoro: boolean, cappello: Festa | null = null) => {
  const px = (col: number, riga: number, w: number, h: number, colore: string, dentro = '') =>
    `<rect x="${n(x0 + col * u)}" y="${n(y0 + riga * u)}" width="${n(w * u)}" height="${n(h * u)}" fill="${colore}"${dentro ? `>${dentro}</rect>` : '/>'}`

  // Le zampe: ferme a riposo; al lavoro si alzano a coppie alternate, mezzo pixel alla volta.
  const zampa = (col: number, scarto: number) =>
    px(
      col,
      8,
      1,
      2,
      ARANCIO,
      lavoro ? `<animate attributeName="height" values="${n(2 * u)};${n(1.1 * u)}" calcMode="discrete" dur=".7s" ${inizio(k, scarto, 0.7)} repeatCount="indefinite"/>` : '',
    )
  const corpo = px(3, 0, 12, 8, ARANCIO) + px(1, 4, 2, 2, ARANCIO) + px(15, 4, 2, 2, ARANCIO) + zampa(4, 0) + zampa(6, 0.35) + zampa(11, 0.35) + zampa(13, 0)

  const occhi = px(5, 2, 1, 2, OCCHI) + px(12, 2, 1, 2, OCCHI)
  let faccia: string
  if (lavoro) {
    const lato = n(u * 0.9)
    faccia = `<g><animateTransform attributeName="transform" type="translate" values="0 0;-${lato} 0;-${lato} 0;${lato} 0;${lato} 0;0 0" keyTimes="0;.15;.4;.6;.85;1" calcMode="discrete" dur="3.6s" ${inizio(k, 0, 3.6)} repeatCount="indefinite"/>${occhi}</g>`
  } else {
    // La palpebra: un pixel del colore del corpo che copre l'occhio per un istante.
    const palpebre = `<g opacity="0"><animate attributeName="opacity" values="0;1;0" keyTimes="0;.955;.985" calcMode="discrete" dur="5.6s" ${inizio(k, 1.2, 5.6)} repeatCount="indefinite"/>${px(5, 2, 1, 1.5, ARANCIO)}${px(12, 2, 1, 1.5, ARANCIO)}</g>`
    faccia = occhi + palpebre
  }

  // Un respiro: la mascotte sale e scende di un pixel dello schermo, piu' svelta quando lavora.
  const durataRespiro = lavoro ? 1.4 : 3.8
  const respiro = `<animateTransform attributeName="transform" type="translate" values="0 0;0 -1.2;0 0" dur="${durataRespiro}s" ${inizio(k, 0, durataRespiro)} repeatCount="indefinite"/>`

  const CAPPELLI: Record<Festa, () => string> = {
    // Natale: il cappello rosso, piegato a sinistra, col bordo e il pompon bianchi.
    natale: () =>
      px(4, -2, 10, 1, ROSSO_CAPPELLO) +
      px(5, -3, 7, 1, ROSSO_CAPPELLO) +
      px(4, -4, 5, 1, ROSSO_CAPPELLO) +
      px(2, -5, 4, 1, ROSSO_CAPPELLO) +
      px(2.5, -1, 13, 1.3, k.c.pelliccia) +
      px(0, -6, 2, 2, k.c.pelliccia),
    // Capodanno: il cappellino a cono, a strisce oro e fucsia, col pompon.
    capodanno: () =>
      px(6, -1, 6, 1, ORO) + px(6.5, -2, 5, 1, FUCSIA) + px(7, -3, 4, 1, ORO) + px(7.5, -4, 3, 1, FUCSIA) + px(8, -5, 2, 1, ORO) + px(7.5, -6.5, 3, 1.5, k.c.pelliccia),
    // Befana: il cappello da strega a punta piegata, con la fascia d'oro.
    befana: () =>
      px(1.5, -1, 15, 1, STREGA) + px(5, -2, 8, 1, ORO) + px(6, -3, 6, 1, STREGA) + px(7, -4, 4, 1, STREGA) + px(8, -5, 3, 1, STREGA) + px(10, -6, 3, 1, STREGA),
    // Pasqua: due orecchie da coniglio, rosa dentro.
    pasqua: () =>
      px(4, -6, 2, 6, k.c.pelliccia) + px(4.5, -5, 1, 4, ROSA_ORECCHIE) + px(12, -6, 2, 6, k.c.pelliccia) + px(12.5, -5, 1, 4, ROSA_ORECCHIE),
  }
  const sopra = cappello ? CAPPELLI[cappello]() : ''

  return `<g class="m"><g>${respiro}${corpo}${faccia}${sopra}</g></g>`
}

/** La mascotte nel suo riquadro, col nome sotto: la prima colonna del pannello intero. */
const mascotte = (x: number, k: Ctx, lavoro: boolean, cappello: Festa | null = null) => {
  // Tre puntini che si accendono uno dopo l'altro, in alto a destra, mentre lavora.
  const puntini = lavoro
    ? [0, 1, 2]
        .map(
          i =>
            `<circle cx="${n(x + LARGHEZZA_AVATAR - 24 + i * 6)}" cy="21" r="1.6" fill="${ARANCIO}" opacity=".25">` +
            `<animate attributeName="opacity" values=".25;1;.25" dur="1.2s" ${inizio(k, i * 0.2, 1.2)} repeatCount="indefinite"/></circle>`,
        )
        .join('')
    : ''

  return (
    `<rect x="${n(x)}" y="10" width="${LARGHEZZA_AVATAR}" height="${ALTEZZA_AVATAR}" rx="7" fill="${ARANCIO}" fill-opacity=".07" stroke="${k.c.accento}" stroke-opacity=".4"/>` +
    // Col cappello la mascotte scende un poco, che il cappello stia nel riquadro.
    figura(x + (LARGHEZZA_AVATAR - 18 * PIXEL) / 2, cappello ? 40 : 30, PIXEL, k, lavoro, cappello) +
    puntini +
    testo(x + LARGHEZZA_AVATAR / 2, 97, 'e', k.c.etichetta, 'CLAUDE', 'middle')
  )
}

// ---------------------------------------------------------------- sezioni

/** Il blocco in basso di una colonna: etichetta, scadenza a destra, percentuale e barra a celle. */
const bloccoBasso = (k: Ctx, x: number, w: number, etichetta: string, pct: number, scadenza: string | null) => {
  const colore = livello(pct, k.c)
  const barraX = x + 40
  return (
    testo(x, 88, 'e', k.c.etichetta, etichetta) +
    (scadenza && w >= 150 ? testo(x + w, 88, 't', k.c.tenue, scadenza, 'end') : '') +
    `<text x="${n(x)}" y="104" font-size="14" font-weight="700" fill="${colore}">${Math.round(pct)}%</text>` +
    barra(barraX, 99.5, Math.max(20, w - 40), pct, colore, k.c, 7)
  )
}

const sezioneContesto = (k: Ctx, x: number, w: number, d: DatiCruscotto) => {
  let s = ''
  if (d.contesto !== null) {
    const colore = livello(d.contesto, k.c)
    s += testo(x, 21, 'e', k.c.etichetta, 'CONTESTO')
    if (d.token !== null && d.finestra !== null && w >= 150)
      s += testo(x + w, 21, 't', k.c.tenue, `${kilo(d.token)} / ${kilo(d.finestra)} TOKEN`, 'end')
    s += `<text x="${n(x)}" y="52" font-size="30" font-weight="700" fill="${colore}">${Math.round(d.contesto)}%</text>`
    s += barra(x, 63, w, d.contesto, colore, k.c, 9)
  }
  if (d.limite5h !== null) {
    if (d.contesto !== null) s += linea(x, 76, x + w, 76, k.c.accento, 0.18)
    s += bloccoBasso(k, x, w, 'LIMITE 5 ORE', d.limite5h, d.reset5h !== null ? reset(d.reset5h, d.adesso) : null)
  }
  return s
}

/** Il glifo del branch, disegnato: due nodi, un ramo e il tronco. */
const iconaBranch = (x: number, y: number, colore: string) =>
  `<g fill="none" stroke="${colore}" stroke-width="1.6" stroke-linecap="round"><circle cx="${n(x + 2)}" cy="${n(y + 2)}" r="1.9"/><circle cx="${n(x + 2)}" cy="${n(y + 14)}" r="1.9"/><circle cx="${n(x + 11)}" cy="${n(y + 5)}" r="1.9"/><path d="M${n(x + 2)} ${n(y + 4)}V${n(y + 12)}M${n(x + 11)} ${n(y + 7)}C${n(x + 11)} ${n(y + 11)} ${n(x + 2)} ${n(y + 9)} ${n(x + 2)} ${n(y + 12)}"/></g>`

const sezioneGit = (k: Ctx, x: number, w: number, d: DatiCruscotto) => {
  let s = ''
  if (d.branch !== null) {
    s += testo(x, 21, 'e', k.c.etichetta, 'GIT')
    if (d.ultimoCommit !== null && w >= 190)
      s += testo(x + w, 21, 't', k.c.tenue, `ultimo commit ${fa(d.adesso - d.ultimoCommit)}`, 'end')
    // Il nome del branch si rimpicciolisce prima di venire tagliato.
    const disponibile = w - 20
    const corpo = limita(disponibile / Math.max(1, d.branch.length) / 0.6, 13, 19)
    const massimo = Math.max(4, Math.floor(disponibile / (corpo * 0.6)))
    s += iconaBranch(x, 31, k.c.accento)
    s += `<text x="${n(x + 20)}" y="48" font-size="${n(corpo)}" font-weight="700">${esc(taglia(d.branch, massimo))}</text>`
    const riga =
      d.sporco || (d.modificati ?? 0) > 0
        ? { colore: k.c.medio, testo: d.modificati ? `● ${d.modificati} file modificati` : '● modifiche non committate' }
        : { colore: k.c.ok, testo: '✓ pulito, tutto committato' }
    s += testo(x, 66, 'v', riga.colore, taglia(riga.testo, Math.floor(w / 6.3)))
  }
  if (d.limite7g !== null) {
    if (d.branch !== null) s += linea(x, 76, x + w, 76, k.c.accento, 0.18)
    s += bloccoBasso(k, x, w, 'SETTIMANALE', d.limite7g, d.reset7g !== null ? reset(d.reset7g, d.adesso) : null)
  }
  return s
}

const sezioneSessione = (k: Ctx, x: number, w: number, d: DatiCruscotto) => {
  const righe: [string, string][] = [
    ['TURNI', String(d.turni)],
    ['STRUMENTI', String(d.strumenti)],
  ]
  if (d.ultimoGiro !== null) righe.push(['ULTIMO GIRO', durataGiro(d.ultimoGiro)])
  righe.push(['DURATA', durataSessione(d.adesso - d.inizio)])
  if (d.costo !== null) righe.push(['COSTO', `$${d.costo.toFixed(2)}`])
  return (
    testo(x, 21, 'e', k.c.etichetta, 'SESSIONE') +
    righe
      .map(([nome, valore], i) => {
        const y = 40 + i * 15
        return testo(x, y, 't', k.c.tenue, nome) + testo(x + w, y, 'b', k.c.testo, valore, 'end')
      })
      .join('')
  )
}

// ---------------------------------------------------------------- piede

/** Il saluto della festa, al posto di «Rotta stabile» quando tutto va bene. */
const saluto = (d: DatiCruscotto): { lungo: string; breve: string } | null => {
  const oggi = new Date(d.adesso)
  switch (d.festa) {
    case 'natale':
      return { lungo: 'Buone feste', breve: 'Buone feste' }
    case 'capodanno':
      return oggi.getMonth() === 11 ? { lungo: 'Buona fine e buon principio', breve: 'Buon anno' } : { lungo: 'Buon anno', breve: 'Buon anno' }
    case 'befana':
      return { lungo: 'Buona Befana', breve: 'Buona Befana' }
    case 'pasqua':
      // Il lunedi' dopo Pasqua e' Pasquetta.
      return oggi.getDay() === 1 ? { lungo: 'Buona Pasquetta', breve: 'Buona Pasquetta' } : { lungo: 'Buona Pasqua', breve: 'Buona Pasqua' }
    default:
      return null
  }
}

/** La frase di stato a sinistra: colore del rombo e testo, in versione lunga e breve. */
const frase = (d: DatiCruscotto, c: Colori) => {
  if (d.inLavoro) {
    const lavoro = d.strumento ? nomeStrumento(d.strumento) : null
    return {
      colore: c.accento,
      lunga: lavoro ? `Al lavoro · ${taglia(lavoro, 26)}` : 'Al lavoro',
      breve: 'Al lavoro',
    }
  }
  const pieno = d.contesto !== null && d.contesto >= 85
  const limite = Math.max(d.limite5h ?? 0, d.limite7g ?? 0) >= 85
  if (pieno) return { colore: c.alto, lunga: 'Attenzione · contesto quasi pieno', breve: 'Attenzione' }
  if (limite) return { colore: c.medio, lunga: 'Attenzione · limite quasi raggiunto', breve: 'Attenzione' }
  const s = saluto(d)
  if (s) return { colore: c.ok, lunga: `${s.lungo} · tutti i sistemi normali`, breve: s.breve }
  return { colore: c.ok, lunga: 'Rotta stabile · tutti i sistemi normali', breve: 'Rotta stabile' }
}

/**
 * Il piede: la frase di stato a sinistra, data e ora a destra. Quando manca posto si toglie prima
 * la data, poi la coda della frase; l'ora resta sempre.
 */
const piede = (k: Ctx, d: DatiCruscotto) => {
  const f = frase(d, k.c)
  const largo = k.W - 2 * PAD
  const cifra = 6.3
  const orologio = ora(d.adesso)
  const data = dataEstesa(d.adesso)
  const larghezzaOrologio = orologio.length * 6.9
  const occupa = (s: string) => (s.length + 2) * cifra
  let scritta = f.lunga
  let conData = true
  if (occupa(scritta) + (data.length + 2) * cifra + larghezzaOrologio + 24 > largo) conData = false
  if (occupa(scritta) + larghezzaOrologio + 24 > largo) scritta = f.breve
  if (occupa(scritta) + larghezzaOrologio + 12 > largo) scritta = ''
  const rombo =
    `<text x="${PAD}" y="126" class="v" fill="${f.colore}">◆` +
    (d.inLavoro ? `<animate attributeName="opacity" values="1;.35;1" dur="1.4s" ${inizio(k, 0, 1.4)} repeatCount="indefinite"/>` : '') +
    `</text>`
  return (
    linea(PAD, 111, k.W - PAD, 111, k.c.accento, 0.22) +
    rombo +
    (scritta ? testo(PAD + 13, 126, 'v', k.c.testo, scritta) : '') +
    (conData ? testo(k.W - PAD - larghezzaOrologio - 12, 126, 'v', k.c.tenue, data, 'end') : '') +
    testo(k.W - PAD, 126, 'b', k.c.testo, orologio, 'end')
  )
}

// ---------------------------------------------------------------- disposizione

type Colonna = 'avatar' | 'contesto' | 'git' | 'sessione'

const PAD = 10
/** Spazio fra due colonne: in mezzo c'e' la linea di separazione. */
const SPAZIO = 18
const MINIMI: Record<Colonna, number> = { avatar: LARGHEZZA_AVATAR, contesto: 176, git: 212, sessione: 150 }
/** Come si divide il posto che avanza: la mascotte ha sempre la sua misura. */
const PESI: Record<Colonna, number> = { avatar: 0, contesto: 1, git: 1.25, sessione: 0.9 }
/** Quando la barra e' stretta si tolgono, in quest'ordine, le meno importanti; il contesto resta. */
const DA_TOGLIERE: Colonna[] = ['sessione', 'avatar', 'git']

/** Le colonne che entrano in `W` px, con la loro x e larghezza. */
const dispone = (W: number, presenti: Colonna[]): { id: Colonna; x: number; w: number }[] => {
  let attive = presenti
  const minimo = (a: Colonna[]) => a.reduce((s, id) => s + MINIMI[id], 0) + SPAZIO * Math.max(0, a.length - 1) + 2 * PAD
  for (const id of DA_TOGLIERE) {
    if (attive.length <= 1 || minimo(attive) <= W) break
    attive = attive.filter(a => a !== id)
  }
  const extra = Math.max(0, W - minimo(attive))
  const pesi = attive.reduce((s, id) => s + PESI[id], 0)
  let x = PAD
  return attive.map(id => {
    // Una colonna sola in uno spazio piu' stretto del suo minimo si adatta.
    const base = attive.length === 1 ? Math.min(MINIMI[id], W - 2 * PAD) : MINIMI[id]
    const w = base + (pesi > 0 ? (extra * PESI[id]) / pesi : 0)
    const colonna = { id, x, w }
    x += w + SPAZIO
    return colonna
  })
}

/**
 * Il disegno del cruscotto: sorgente SVG per un pannello largo `W` px, al punto in cui le
 * animazioni sono arrivate a `secondi`. `colonne` e' la larghezza della fascia in celle di testo.
 */
export const sorgenteCruscotto = (d: DatiCruscotto, scena: unknown, colonne: number, secondi: number): string =>
  conModoChiaro(tavolozzaPer(scena, d), tav => cruscottoCon(d, tav, colonne, secondi))

const cruscottoCon = (d: DatiCruscotto, tav: Tavolozza, colonne: number, secondi: number): string => {
  const c = colori(tav)
  const W = Math.max(280, Math.round((colonne > 0 ? colonne : 120) * 8))
  const H = ALTEZZA_CRUSCOTTO
  const k: Ctx = { W, H, c, secondi: Number.isFinite(secondi) && secondi >= 0 ? secondi : 0 }

  const presenti: Colonna[] = ['avatar']
  if (d.contesto !== null || d.limite5h !== null) presenti.push('contesto')
  if (d.branch !== null || d.limite7g !== null) presenti.push('git')
  presenti.push('sessione')

  const colonneDisposte = dispone(W, presenti)
  const sezioni = colonneDisposte
    .map(col => {
      switch (col.id) {
        case 'avatar':
          return mascotte(col.x, k, d.inLavoro, d.festa ?? null)
        case 'contesto':
          return sezioneContesto(k, col.x, col.w, d)
        case 'git':
          return sezioneGit(k, col.x, col.w, d)
        case 'sessione':
          return sezioneSessione(k, col.x, col.w, d)
      }
    })
    .join('')
  // Le linee di separazione stanno a meta' dello spazio fra due colonne.
  const separatori = colonneDisposte
    .slice(0, -1)
    .map(col => linea(col.x + col.w + SPAZIO / 2, 16, col.x + col.w + SPAZIO / 2, 100, c.accento, 0.28))
    .join('')

  const stile =
    `<style>.e{font-size:8.5px;letter-spacing:1.2px;font-weight:700}.t{font-size:8.5px}` +
    `.v{font-size:10.5px}.b{font-size:10.5px;font-weight:700}.m{font-size:12.5px}</style>`
  const sfondo =
    // Nessun fondo proprio: il disegno sta sul pannello dell'app, che ha gia' i colori del tema.
    `<defs><clipPath id="pn"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="8"/></clipPath></defs>`

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" ` +
    `font-family="'Cascadia Mono',Consolas,'SF Mono','Courier New',monospace" fill="${c.testo}">` +
    stile +
    sfondo +
    `<g clip-path="url(#pn)">${DECORAZIONI[tav.decorazione](k)}</g>` +
    separatori +
    sezioni +
    piede(k, d) +
    `</svg>`
  )
}

/**
 * Il cruscotto in una riga, per quando la sessione ha poco posto: lo stato, poi contesto, limiti,
 * branch e costo, e l'ora a destra. Quello che non entra si toglie dal fondo; l'ora resta sempre.
 */
export const sorgenteCompatto = (d: DatiCruscotto, scena: unknown, colonne: number): string =>
  conModoChiaro(tavolozzaPer(scena, d), tav => compattoCon(d, tav, colonne))

const compattoCon = (d: DatiCruscotto, tav: Tavolozza, colonne: number): string => {
  const c = colori(tav)
  const W = Math.max(280, Math.round((colonne > 0 ? colonne : 120) * 8))
  const H = ALTEZZA_COMPATTO
  const f = frase(d, c)
  const voci: { etichetta: string; valore: string; colore: string }[] = []
  if (d.contesto !== null) voci.push({ etichetta: 'CTX', valore: `${Math.round(d.contesto)}%`, colore: livello(d.contesto, c) })
  if (d.limite5h !== null) voci.push({ etichetta: '5H', valore: `${Math.round(d.limite5h)}%`, colore: livello(d.limite5h, c) })
  if (d.limite7g !== null) voci.push({ etichetta: '7G', valore: `${Math.round(d.limite7g)}%`, colore: livello(d.limite7g, c) })
  if (d.branch !== null) {
    const nome = d.branch.length > 26 ? `${d.branch.slice(0, 25)}…` : d.branch
    voci.push({ etichetta: 'GIT', valore: `${nome}${d.sporco ? ' ●' : ''}`, colore: c.testo })
  }
  if (d.costo !== null) voci.push({ etichetta: '$', valore: d.costo.toFixed(2), colore: c.testo })
  const orologio = ora(d.adesso)
  const fine = W - PAD - orologio.length * 6.9 - 14
  let x = PAD + 16
  let corpo =
    `<text x="${PAD}" y="19.5" class="v" fill="${f.colore}">◆` +
    (d.inLavoro ? `<animate attributeName="opacity" values="1;.35;1" dur="1.4s" repeatCount="indefinite"/>` : '') +
    `</text>`
  for (const v of voci) {
    const larghezzaEtichetta = v.etichetta.length * 6.4 + 5
    const larghezza = larghezzaEtichetta + v.valore.length * 6.4 + 16
    if (x + larghezza > fine) break
    corpo += testo(x, 19, 'e', c.etichetta, v.etichetta) + testo(x + larghezzaEtichetta, 19.5, 'b', v.colore, v.valore)
    x += larghezza
  }
  corpo += testo(W - PAD, 19.5, 'b', c.testo, orologio, 'end')
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" ` +
    `font-family="'Cascadia Mono',Consolas,'SF Mono','Courier New',monospace" fill="${c.testo}">` +
    `<style>.e{font-size:8.5px;letter-spacing:1.2px;font-weight:700}.v{font-size:10.5px}.b{font-size:10.5px;font-weight:700}</style>` +
    corpo +
    `</svg>`
  )
}

/**
 * Il cruscotto ridotto, tre righe, per quando la sessione ha poco posto: piu' o meno i dati della
 * barra classica. Prima riga contesto (con la sua barretta), limiti e task; seconda modello,
 * durata, costo, branch e giro; terza la frase di stato con data e ora. La mascotte, piccola, sta
 * a sinistra se c'e' posto. Una voce che non entra nella sua riga non si mostra.
 */
export const sorgenteRidotto = (d: DatiCruscotto, scena: unknown, colonne: number, secondi: number): string =>
  conModoChiaro(tavolozzaPer(scena, d), tav => ridottoCon(d, tav, colonne, secondi))

const ridottoCon = (d: DatiCruscotto, tav: Tavolozza, colonne: number, secondi: number): string => {
  const c = colori(tav)
  const W = Math.max(280, Math.round((colonne > 0 ? colonne : 120) * 8))
  const H = ALTEZZA_RIDOTTO
  const k: Ctx = { W, H, c, secondi: Number.isFinite(secondi) && secondi >= 0 ? secondi : 0 }
  const f = frase(d, c)
  type Voce = { etichetta: string; valore: string; colore: string; barra?: number }
  const pct = (etichetta: string, v: number | null, barra = false): Voce[] =>
    v === null ? [] : [{ etichetta, valore: `${Math.round(v)}%`, colore: livello(v, c), ...(barra ? { barra: v } : {}) }]
  const prima: Voce[] = [...pct('CONTESTO', d.contesto, true), ...pct('5 ORE', d.limite5h), ...pct('7 GIORNI', d.limite7g)]
  if (d.task) prima.push({ etichetta: 'TASK', valore: `${d.task.fatti}/${d.task.totali}`, colore: c.testo })
  const seconda: Voce[] = []
  if (d.modello) seconda.push({ etichetta: 'MODELLO', valore: d.modello, colore: c.testo })
  seconda.push({ etichetta: 'DURATA', valore: durataSessione(d.adesso - d.inizio), colore: c.testo })
  if (d.costo !== null) seconda.push({ etichetta: 'COSTO', valore: `$${d.costo.toFixed(2)}`, colore: c.testo })
  if (d.branch !== null) {
    const nome = d.branch.length > 28 ? `${d.branch.slice(0, 27)}…` : d.branch
    seconda.push({ etichetta: 'GIT', valore: `${nome}${d.sporco ? ' ●' : ''}`, colore: c.testo })
  }
  if (d.giro) seconda.push({ etichetta: 'GIRO', valore: `${durataGiro(d.giro.durata)} · ${d.giro.strumenti} tool`, colore: c.accento })
  else if (d.ultimoGiro !== null) seconda.push({ etichetta: 'ULTIMO GIRO', valore: durataGiro(d.ultimoGiro), colore: c.tenue })

  const pixel = 2.6
  const conMascotte = W >= 560
  const da = PAD + (conMascotte ? 18 * pixel + 14 : 0)
  const LARGO_BARRA = 56
  const riga = (y: number, voci: Voce[]) => {
    let x = da
    let fuori = ''
    for (const v of voci) {
      const etichetta = v.etichetta.length * 6.4 + 5
      const barra = v.barra === undefined ? 0 : LARGO_BARRA + 7
      const larga = etichetta + v.valore.length * 6.4 + barra + 18
      if (x + larga > W - PAD) continue
      fuori += testo(x, y, 'e', c.etichetta, v.etichetta) + testo(x + etichetta, y + 0.5, 'b', v.colore, v.valore)
      if (v.barra !== undefined) {
        const bx = x + etichetta + v.valore.length * 6.4 + 7
        fuori +=
          `<rect x="${n(bx)}" y="${n(y - 7)}" width="${LARGO_BARRA}" height="5" rx="2.5" fill="${c.spento}"/>` +
          `<rect x="${n(bx)}" y="${n(y - 7)}" width="${n((LARGO_BARRA * limita(v.barra, 0, 100)) / 100)}" height="5" rx="2.5" fill="${v.colore}"/>`
      }
      x += larga
    }
    return fuori
  }

  const orologio = ora(d.adesso)
  const data = dataEstesa(d.adesso)
  const larghezzaOrologio = orologio.length * 6.9
  const largo = W - 2 * PAD
  const occupa = (t: string) => (t.length + 2) * 6.3
  let scritta = f.lunga
  let conData = true
  if (occupa(scritta) + occupa(data) + larghezzaOrologio + 24 > largo) conData = false
  if (occupa(scritta) + larghezzaOrologio + 24 > largo) scritta = f.breve
  const piede =
    linea(PAD, 51, W - PAD, 51, c.accento, 0.22) +
    `<text x="${PAD}" y="66" class="v" fill="${f.colore}">◆` +
    (d.inLavoro ? `<animate attributeName="opacity" values="1;.35;1" dur="1.4s" ${inizio(k, 0, 1.4)} repeatCount="indefinite"/>` : '') +
    `</text>` +
    testo(PAD + 13, 66, 'v', c.testo, scritta) +
    (conData ? testo(W - PAD - larghezzaOrologio - 12, 66, 'v', c.tenue, data, 'end') : '') +
    testo(W - PAD, 66, 'b', c.testo, orologio, 'end')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" ` +
    `font-family="'Cascadia Mono',Consolas,'SF Mono','Courier New',monospace" fill="${c.testo}">` +
    `<style>.e{font-size:8.5px;letter-spacing:1.2px;font-weight:700}.v{font-size:10.5px}.b{font-size:10.5px;font-weight:700}</style>` +
    // Nel ridotto le sole decorazioni sono quelle delle feste: stanno nei margini.
    (FESTE_DECORAZIONI.includes(tav.decorazione) ? DECORAZIONI[tav.decorazione](k) : '') +
    (conMascotte ? (d.festa ? figura(PAD, 22, pixel, k, d.inLavoro, d.festa) : figura(PAD, 11, pixel, k, d.inLavoro)) : '') +
    riga(21, prima) +
    riga(40, seconda) +
    piede +
    `</svg>`
  )
}

/**
 * Il cruscotto per l'app desktop: il disegno e' un `Svg`, steso sulla cornice che l'app disegna
 * intorno alla fascia. La struttura e' quella della barra classica, l'unica che nell'app si vede:
 * il fondo e' assoluto e copre tutto cio' che sta nel flusso, quindi il disegno sta dentro il fondo;
 * nel flusso resta un'immagine vuota, alta quanto il disegno, che da' l'altezza alla fascia.
 */
export const disegnaCruscottoSvg = (
  { Box, Svg }: ElementiCruscotto,
  d: DatiCruscotto,
  scena: unknown,
  colonne: number,
  secondi: number,
  forma: Forma = 'intero',
): RenderElement => {
  const altezza = forma === 'riga' ? ALTEZZA_COMPATTO : forma === 'ridotto' ? ALTEZZA_RIDOTTO : ALTEZZA_CRUSCOTTO
  const sorgente =
    forma === 'riga' ? sorgenteCompatto(d, scena, colonne) : forma === 'ridotto' ? sorgenteRidotto(d, scena, colonne, secondi) : sorgenteCruscotto(d, scena, colonne, secondi)
  // La cornice senza colore: sotto resta il pannello dell'app, gia' in tinta col tema.
  const { backgroundColor: _nessuno, ...cornice } = sfondoCornice('')

  return Box({
    key: 'cruscotto',
    position: 'relative',
    flexDirection: 'column',
    width: '100%',
    children: [
      // Il riquadro steso sulla cornice dell'app tiene dentro il disegno, al centro: e' il posto
      // in cui l'app mostra l'immagine della barra classica. Non ha colore: si vede il pannello dell'app.
      Box({
        key: 'sfondo',
        ...cornice,
        flexDirection: 'column',
        justifyContent: 'center',
        children: [
          Box({
            key: 'disegno',
            flexShrink: 0,
            children: [
              // Immagine, non riquadro interattivo: quello nell'app non si vede (2.1.308).
              Svg({
                source: sorgente,
                alt: `Cruscotto della sessione: ${d.contesto !== null ? `contesto al ${Math.round(d.contesto)}%` : 'cifre della sessione'}${d.branch ? `, branch ${d.branch}` : ''}`,
                width: LARGHEZZA_SVG,
                height: altezza,
              }),
            ],
          }),
        ],
      }),
      Box({
        key: 'altezza',
        flexShrink: 0,
        children: [
          Svg({
            source: `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="${altezza}"/>`,
            alt: 'Spazio del cruscotto',
            width: 8,
            height: altezza,
          }),
        ],
      }),
    ],
  })
}

// ---------------------------------------------------------------- alternativa a testo

/**
 * Il cruscotto dove l'Svg non c'e' (terminale): righe di Box e Text con gli stessi dati e gli stessi
 * colori, a capo quando la fascia e' stretta. Una faccina al posto della mascotte.
 */
export const disegnaCruscottoTesto = (
  { Box, Text }: ElementiTesto,
  d: DatiCruscotto,
  scena: unknown,
  colonne: number,
): RenderElement => {
  const tav = tavolozzaDi(scena)
  const c = colori(tav)
  const celle = colonne >= 100 ? 14 : 8

  const coppia = (chiave: string, etichetta: string, valore: string, colore: string = c.testo) =>
    Box({
      key: chiave,
      flexDirection: 'row',
      columnGap: 1,
      flexShrink: 0,
      children: [
        Text({ color: c.etichetta, bold: true, wrap: 'truncate', children: [etichetta] }),
        Text({ color: colore, bold: true, wrap: 'truncate', children: [valore] }),
      ],
    })

  const celleBarra = (chiave: string, pct: number, colore: string) => {
    const accese = pct > 0 ? limita(Math.round((limita(pct, 0, 100) / 100) * celle), 1, celle) : 0
    return Box({
      key: chiave,
      flexDirection: 'row',
      flexShrink: 0,
      children: [
        Text({ color: colore, children: ['▮'.repeat(accese)] }),
        Text({ color: c.spento, children: ['▮'.repeat(celle - accese)] }),
      ],
    })
  }

  const blocco = (chiave: string, etichetta: string, pct: number, extra: string | null) =>
    Box({
      key: chiave,
      flexDirection: 'row',
      columnGap: 1,
      flexShrink: 0,
      children: [
        Text({ color: c.etichetta, bold: true, children: [etichetta] }),
        Text({ color: livello(pct, c), bold: true, children: [`${Math.round(pct)}%`] }),
        celleBarra(`${chiave}-celle`, pct, livello(pct, c)),
        ...(extra ? [Text({ color: c.tenue, children: [extra] })] : []),
      ],
    })

  const pezzi: RenderElement[] = [
    Text({ color: ARANCIO, bold: true, children: [d.inLavoro ? '(•▃•)' : '(•‿•)'] }),
  ]
  if (d.contesto !== null)
    pezzi.push(
      blocco('contesto', 'CONTESTO', d.contesto, d.token !== null && d.finestra !== null ? `${kilo(d.token)}/${kilo(d.finestra)}` : null),
    )
  if (d.limite5h !== null)
    pezzi.push(blocco('5h', '5 ORE', d.limite5h, d.reset5h !== null ? reset(d.reset5h, d.adesso) : null))
  if (d.limite7g !== null)
    pezzi.push(blocco('7g', 'SETTIMANA', d.limite7g, d.reset7g !== null ? reset(d.reset7g, d.adesso) : null))
  if (d.branch !== null) {
    const modificato = d.sporco || (d.modificati ?? 0) > 0
    pezzi.push(
      Box({
        key: 'git',
        flexDirection: 'row',
        columnGap: 1,
        flexShrink: 0,
        children: [
          Text({ color: c.etichetta, bold: true, children: ['GIT'] }),
          Text({ color: c.testo, bold: true, wrap: 'truncate', children: [taglia(d.branch, 32)] }),
          Text({
            color: modificato ? c.medio : c.ok,
            children: [modificato ? (d.modificati ? `● ${d.modificati} file modificati` : '● modifiche') : '✓ pulito'],
          }),
          ...(d.ultimoCommit !== null ? [Text({ color: c.tenue, children: [`ultimo commit ${fa(d.adesso - d.ultimoCommit)}`] })] : []),
        ],
      }),
    )
  }
  const sessione: RenderElement[] = [
    coppia('turni', 'TURNI', String(d.turni)),
    coppia('strumenti', 'STRUMENTI', String(d.strumenti)),
  ]
  if (d.ultimoGiro !== null) sessione.push(coppia('giro', 'ULTIMO GIRO', durataGiro(d.ultimoGiro)))
  sessione.push(coppia('durata', 'DURATA', durataSessione(d.adesso - d.inizio)))
  if (d.costo !== null) sessione.push(coppia('costo', 'COSTO', `$${d.costo.toFixed(2)}`))

  const f = frase(d, c)
  return Box({
    key: 'cruscotto',
    flexDirection: 'column',
    backgroundColor: tav.base,
    borderStyle: 'round',
    borderColor: c.accento,
    paddingX: 1,
    children: [
      Box({ key: 'cifre', flexDirection: 'row', flexWrap: 'wrap', columnGap: 2, children: [...pezzi, ...sessione] }),
      Box({
        key: 'piede',
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        columnGap: 2,
        children: [
          Text({ color: f.colore, bold: true, wrap: 'truncate', children: [`◆ ${f.lunga}`] }),
          Text({ color: c.tenue, wrap: 'truncate', children: [`${dataEstesa(d.adesso)}  ${ora(d.adesso)}`] }),
        ],
      }),
    ],
  })
}
