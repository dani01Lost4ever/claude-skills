import { Grid, hash } from '../scene'
import { W, attraversa, fbm, glifo, lim, pezzo, px, py, rumore, tono } from '../ascii'

// Pezzi di disegno che tornano in piu' scene: nuvole fitte, abeti, colline e sfere.

/** Una luce che arriva da una direzione (versore, z verso chi guarda). */
export const versore = (x: number, y: number, z: number): readonly [number, number, number] => {
  const l = Math.hypot(x, y, z)

  return [x / l, y / l, z / l]
}

/**
 * Una sfera (o un disco ombreggiato): per ogni cella del disco chiama `colora` con la
 * posizione sulla sfera e la luce (n.l, puo' essere negativa); torna carattere e colore.
 */
export const sfera = (
  g: Grid,
  cx: number,
  cy: number,
  raggio: number,
  luce: readonly [number, number, number],
  colora: (u: number, v: number, z: number, lam: number, x: number, y: number) => readonly [string, string] | undefined,
  asp = 23 / 12,
): void => {
  for (let y = Math.floor(cy - raggio - 1); y <= cy + raggio + 1; y++) {
    for (let x = Math.floor(cx - raggio * asp - 2); x <= cx + raggio * asp + 2; x++) {
      const u = (x - cx) / asp / raggio
      const v = (y - cy) / raggio
      const d2 = u * u + v * v

      if (d2 > 1) {
        continue
      }
      const z = Math.sqrt(1 - d2)
      const c = colora(u, v, z, luce[0] * u + luce[1] * v + luce[2] * z, x, y)

      if (c !== undefined) {
        g.put(x, y, c[0], c[1])
      }
    }
  }
}

/**
 * Una nuvola fitta come pezzo: la densita' sceglie il carattere, la luce da sopra sceglie il tono
 * (bordo alto chiaro, pancia scura). `toni` va dal piu' scuro al piu' chiaro.
 */
export const nuvolaFitta = (w: number, h: number, seme: number, pal: readonly string[], finestra: readonly [number, number] = [0.1, 0.55]): string =>
  pezzo(w, h, g => {
    const dens = (x: number, y: number): number => {
      const ex = (x - w / 2) / (w / 2)
      const ey = (y - h * 0.55) / (h * 0.5)
      const inv = 1 - ex * ex * 0.9 - ey * ey * (ey > 0 ? 1.7 : 0.8)

      return inv * 1.25 + (fbm(x * 0.1, y * 0.32, seme, 4) - 0.5) * 1.1
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d = dens(x, y)

        if (d < 0.22) {
          continue
        }
        const su = dens(x, y - 1)
        const alto = su < 0.22 ? 1 : lim((d - su) * 2.5 + 0.35)
        const t = lim(alto * 0.55 + 0.45 * lim((d - 0.22) * 1.1) * (1 - lim((y - h * 0.4) / (h * 0.6))))

        g.put(x, y, glifo(0.12 + 0.55 * lim((d - 0.2) * 1.2) + (hash(x, y, 3) - 0.5) * 0.04, finestra[0], finestra[1]), tono(pal, t))
      }
    }
  })

/** Una nuvola che attraversa lo schermo da fuori a fuori. */
export const nuvolaViaggio = (w: number, h: number, y: number, seme: number, pal: readonly string[], dur: number, fase: number): string =>
  attraversa(nuvolaFitta(w, h, seme, pal), y, -w - 2, W + 2, dur, fase)

/** Un abete: un triangolo di strati, con il lato verso la luce piu' chiaro. */
export const abete = (g: Grid, x: number, base: number, alto: number, pal: readonly string[], destra = true, seme = 0): void => {
  for (let k = 0; k < alto; k++) {
    const y = base - alto + k
    const mezzo = 0.6 + (k * 2.6) / alto + (k % 3 === 2 ? 0.8 : 0)

    for (let dx = -Math.ceil(mezzo); dx <= Math.ceil(mezzo); dx++) {
      if (Math.abs(dx) > mezzo) {
        continue
      }
      const lato = (destra ? dx : -dx) / Math.max(1, mezzo)
      const v = 0.5 + 0.28 * hash(x + dx, y, seme + 3) + 0.1 * lato

      g.put(x + dx, y, glifo(v, 0.35, 1), tono(pal, lim(0.35 + 0.4 * lato + 0.25 * hash(x + dx, y, seme + 4))))
    }
  }
  g.put(x, base, '|', tono(pal, 0.2))
}

/** Un profilo di colline: la quota (in righe) per ogni colonna. */
export const profilo = (base: number, ampio: number, freq: number, seme: number): number[] =>
  Array.from({ length: W }, (_, x) => base - ampio * (rumore(x * freq, seme, seme) - 0.5) * 2 - ampio * 0.5 * (rumore(x * freq * 2.3, seme + 4, seme + 1) - 0.5))

/** Il riempimento di una collina sotto il suo profilo: massa scura con la cresta piu' chiara. */
export const riempi = (g: Grid, cima: readonly number[], fondo: number, pal: readonly string[], finestra: readonly [number, number], seme: number): void => {
  for (let x = 0; x < W; x++) {
    const c = Math.floor(cima[x] ?? fondo)

    for (let y = c; y < fondo; y++) {
      const prof = lim((y - c) / 8)
      const v = 0.2 + 0.7 * hash(x, y, seme)

      g.put(x, y, glifo(v, finestra[0], finestra[1]), tono(pal, y === c ? 0.99 : y === c + 1 ? 0.8 : lim(0.62 - prof * 0.55)))
    }
  }
}

/** La sagoma piena (un poligono) sotto un profilo: da' corpo al testo che sta sopra, che e' sottile. */
export const sagoma = (cima: readonly number[], fondo: number, colore: string, salto = 2): string => {
  const alto = (x: number): number => py(Math.floor(cima[Math.min(W - 1, x)] ?? fondo))
  let punti = ''

  for (let x = 0; x < W; x += salto) {
    punti += `${px(x)},${alto(x)} `
  }

  return `<polygon points="${punti}${px(W)},${alto(W - 1)} ${px(W)},${py(fondo)} 0,${py(fondo)}" fill="${colore}"/>`
}
