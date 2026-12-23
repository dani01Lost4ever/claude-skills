import type { ThemeBackdropGlass, ThemeSetArgs } from 'claude-code'

import { auroraSvg, deepWaterSvg, emberSvg } from './temi-esempio/classic'
import { blueprintSvg } from './temi-esempio/blueprint'
import { brailleStarsSvg } from './temi-esempio/braille-stars'
import { departureBoardSvg } from './temi-esempio/departure-board'
import { ditherDunesNightSvg, ditherDunesSvg } from './temi-esempio/dither-dunes'
import { halftoneDawnSvg, halftoneDuskSvg } from './temi-esempio/halftone-dawn'
import { honuLagoonSvg } from './temi-esempio/honu-lagoon'
import { koiMosaicSvg } from './temi-esempio/koi-mosaic'
import { nightReefSvg } from './temi-esempio/night-reef'
import { paperGardenKraftSvg, paperGardenSvg } from './temi-esempio/paper-garden'
import { plotterTideNightSvg, plotterTideSvg } from './temi-esempio/plotter-tide'
import { snowPinesSvg } from './temi-esempio/snow-pines'
import { teletextCloudsSvg } from './temi-esempio/teletext-clouds'
import { vectorRangeSvg } from './temi-esempio/vector-range'

// I 20 temi del plugin ufficiale theme-examples (Anthropic, Apache-2.0, vedi
// LICENSE-theme-examples), copiati cosi' come sono in temi-esempio/: ogni scena e'
// un SVG che si anima da se' con il suo CSS. Gli id hanno il prefisso `te-`.

export type Esempio = {
  id: string
  nome: string
  descrizione: string
  finestra: 'light' | 'dark'
  glass: ThemeBackdropGlass
  scena: () => string
}

const e = (id: string, nome: string, descrizione: string, finestra: 'light' | 'dark', glass: ThemeBackdropGlass, scena: () => string): Esempio => ({
  id: `te-${id}`,
  nome,
  descrizione,
  finestra,
  glass,
  scena,
})

export const ESEMPI: readonly Esempio[] = [
  e('night-reef', 'Night Reef', 'La laguna di notte: tartaruga e razza che brillano', 'dark', { blur: 14, tint: '#0a1430', opacity: 0.4 }, nightReefSvg),
  e('snow-pines', 'Snow Pines', 'Pineta ASCII al tramonto, con la neve che cade', 'dark', { blur: 16, tint: '#14143a', opacity: 0.5 }, snowPinesSvg),
  e('braille-stars', 'Braille Stars', 'Cielo notturno lento, punto per punto in braille', 'dark', { blur: 20, tint: '#0a1430', opacity: 0.3 }, brailleStarsSvg),
  e('teletext-clouds', 'Block Clouds', 'Nuvole notturne a blocchi, stile televideo', 'dark', { blur: 12, tint: '#0d173f', opacity: 0.34 }, teletextCloudsSvg),
  e('vector-range', 'Vector Range', 'Montagne al fosforo e un raggio ambra che le ripassa', 'dark', { blur: 22, tint: '#0e2f27', opacity: 0.42 }, vectorRangeSvg),
  e('departure-board', 'Departure Board', 'Tabellone LED ambra che si riscrive riga per riga', 'dark', { blur: 14, tint: '#1a120b', opacity: 0.34 }, departureBoardSvg),
  e('blueprint', 'Blueprint', 'Cianotipia con una cometa che gira nella sua orbita', 'dark', { blur: 14, tint: '#0c2444', opacity: 0.42 }, blueprintSvg),
  e('deep-water', 'Deep Water', 'Luce che scende in acqua profonda e una tartaruga', 'dark', { blur: 14, tint: '#062c3a', opacity: 0.34 }, deepWaterSvg),
  e('aurora', 'Aurora (classica)', 'Aurora boreale che ondeggia su una cresta scura', 'dark', { blur: 18, tint: '#14123a', opacity: 0.3 }, auroraSvg),
  e('ember', 'Ember', 'Bagliore caldo negli angoli e braci che salgono', 'dark', { blur: 12, tint: '#2a0d12', opacity: 0.3 }, emberSvg),
  e('halftone-dusk', 'Halftone Dusk', 'Sole di brace a retino su carta blu notte', 'dark', { blur: 14, tint: '#1f2336', opacity: 0.5 }, halftoneDuskSvg),
  e('plotter-tide-night', 'Plotter Tide, Night', 'Linee di marea a plotter, inchiostro chiaro su notte', 'dark', { blur: 0, tint: '#141a27', opacity: 0.32 }, plotterTideNightSvg),
  e('dither-dunes-night', 'Dither Dunes Night', 'Dune a puntini dopo il tramonto, sole di brace', 'dark', { blur: 18, tint: '#1c1712', opacity: 0.4 }, ditherDunesNightSvg),
  e('paper-garden-kraft', 'Paper Garden, Kraft', 'Foglie di carta su kraft scuro, un fiore corallo', 'dark', { blur: 16, tint: '#35312a', opacity: 0.5 }, paperGardenKraftSvg),
  e('honu-lagoon', 'Honu Lagoon', 'Laguna ASCII vista dall’alto con una tartaruga', 'light', { blur: 7, tint: '#e6fbff', opacity: 0.42 }, honuLagoonSvg),
  e('koi-mosaic', 'Koi Mosaic', 'Stagno di koi a mosaico, ninfee e cerchi lenti', 'light', { blur: 12, tint: '#eef8f1', opacity: 0.36 }, koiMosaicSvg),
  e('halftone-dawn', 'Halftone Dawn', 'Alba risograph a due inchiostri, punti che respirano', 'light', { blur: 14, tint: '#f6ead9', opacity: 0.55 }, halftoneDawnSvg),
  e('plotter-tide', 'Plotter Tide', 'Linee di marea che si disegnano su carta calda', 'light', { blur: 0, tint: '#f4efe4', opacity: 0.32 }, plotterTideSvg),
  e('dither-dunes', 'Dither Dunes', 'Dune a un bit su carta sabbia, sole terracotta', 'light', { blur: 18, tint: '#f1e8d6', opacity: 0.34 }, ditherDunesSvg),
  e('paper-garden', 'Paper Garden', 'Foglie di carta ritagliata su un foglio bianco caldo', 'light', { blur: 16, tint: '#fbf6ec', opacity: 0.5 }, paperGardenSvg),
]

export const esempioDi = (id: unknown): Esempio | undefined => ESEMPI.find(x => x.id === id)

/** Il look di un tema copiato: lo sfondo con il suo vetro e il tipo di finestra, senza colori propri. */
export const lookEsempio = (x: Esempio): ThemeSetArgs => ({
  backdrop: { scene: x.id, glass: x.glass },
  overrideColorScheme: x.finestra,
})

const pronte = new Map<string, string>()

/** L'SVG di un tema copiato, costruito la prima volta che serve. */
export const svgEsempio = (x: Esempio): string => {
  const svg = pronte.get(x.id) ?? x.scena()

  pronte.set(x.id, svg)

  return svg
}

type Rgb = [number, number, number]

const rgbDi = (esa: string): Rgb => {
  const v = parseInt(esa.slice(1), 16)

  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}

const esaDi = (c: readonly number[]): string =>
  `#${c
    .slice(0, 3)
    .map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0'))
    .join('')}`

/** Tono (0-360) e vivacita' (0-1) di un colore. */
const tonoDi = ([r, g, b]: Rgb): { tono: number; vivo: number } => {
  const max = Math.max(r, g, b) / 255
  const min = Math.min(r, g, b) / 255
  const d = max - min
  const luce = (max + min) / 2

  if (d === 0) {
    return { tono: 0, vivo: 0 }
  }
  const tono = max === r / 255 ? ((g - b) / 255 / d + 6) % 6 : max === g / 255 ? (b - r) / 255 / d + 2 : (r - g) / 255 / d + 4

  return { tono: tono * 60, vivo: d / (1 - Math.abs(2 * luce - 1)) }
}

/** Il colore con quel tono, quella vivacita' e quella luce. */
const coloreDi = (tono: number, vivo: number, luce: number): Rgb => {
  const c = (1 - Math.abs(2 * luce - 1)) * vivo
  const x = c * (1 - Math.abs(((tono / 60) % 2) - 1))
  const m = luce - c / 2
  const [r, g, b] = tono < 60 ? [c, x, 0] : tono < 120 ? [x, c, 0] : tono < 180 ? [0, c, x] : tono < 240 ? [0, x, c] : tono < 300 ? [x, 0, c] : [c, 0, x]

  return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}

const tinte = new Map<string, { base: string; accento: string; chiaro: boolean }>()

/**
 * I colori di un tema copiato, per chi disegna sopra (la barra della sessione). Il tema non li
 * dichiara: il fondo e' la tinta del suo vetro, o la media dei colori della scena spinta verso il
 * chiaro o lo scuro della finestra; la tinta ha lo stesso tono del fondo, piu' viva e con la luce
 * giusta per leggersi. (Il colore piu' vivo della scena no: quasi ovunque e' l'arancio di un sole.)
 */
export const tintaEsempio = (x: Esempio): { base: string; accento: string; chiaro: boolean } => {
  const pronta = tinte.get(x.id)

  if (pronta !== undefined) {
    return pronta
  }
  const chiaro = x.finestra === 'light'
  const colori = [...svgEsempio(x).matchAll(/#[0-9a-f]{6}\b/gi)].map(m => rgbDi(m[0]))
  const somma = [0, 0, 0]

  for (const c of colori) {
    c.forEach((v, i) => {
      somma[i] = (somma[i] ?? 0) + v
    })
  }
  const verso = chiaro ? 255 : 0
  const media = colori.length > 0 ? somma.map(v => v / colori.length) : [128, 128, 128]
  const vetro = typeof x.glass === 'object' && x.glass !== null && typeof x.glass.tint === 'string' && /^#[0-9a-f]{6}$/i.test(x.glass.tint) ? x.glass.tint : undefined
  const base = vetro ?? esaDi(media.map(v => v + (verso - v) * 0.72))
  const { tono, vivo } = tonoDi(rgbDi(base))
  // Un fondo quasi grigio non ha un tono suo: prende quello medio della scena.
  const scelto = vivo > 0.12 ? tono : tonoDi([media[0] ?? 128, media[1] ?? 128, media[2] ?? 128]).tono
  const tinta = { base, accento: esaDi(coloreDi(scelto, chiaro ? 0.55 : 0.62, chiaro ? 0.36 : 0.68)), chiaro }

  tinte.set(x.id, tinta)

  return tinta
}
