// Da SMIL a CSS. Nell'app un Svg si anima in modo affidabile solo come fanno i temi di
// theme-examples: `isInteractive` e `@keyframes` nel suo `<style>` (lo SMIL parte e dopo
// pochi fotogrammi si ferma). Le scene nascono con `<animate>` e `<animateTransform>`:
// qui ogni animazione diventa una regola CSS sull'elemento che la conteneva. Bastano
// due casi, gli unici usati dalle scene: l'opacita' e la traslazione, a giro infinito.

const TAG = /<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>/g

const attributi = (testo: string): Record<string, string> =>
  Object.fromEntries([...testo.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]))

const percento = (t: number): string => `${Number((t * 100).toFixed(3))}%`

/** Il corpo dei fotogrammi chiave e la curva di tempo di un `<animate>` o `<animateTransform>`. */
const fotogrammi = (a: Record<string, string>, trasla: boolean, scatti: number): { corpo: string; curva: string } => {
  const valori = (a['values'] ?? '').split(';').map(v => v.trim())
  const aScatti = a['calcMode'] === 'discrete'
  const n = valori.length
  const tempi = a['keyTimes']?.split(';').map(Number) ?? valori.map((_, i) => (aScatti ? i / n : n === 1 ? 0 : i / (n - 1)))
  const curve = a['calcMode'] === 'spline' ? (a['keySplines'] ?? '').split(';').map(c => c.trim().split(/[ ,]+/).join(',')) : []
  const regola = (v: string): string => {
    if (!trasla) {
      return `opacity:${v}`
    }
    const [x = '0', y = '0'] = v.split(/[ ,]+/)

    return `transform:translate(${x}px,${y}px)`
  }
  // Pochi cambi al secondo al posto di uno per fotogramma: `salti` e' quanti ne fa un tratto.
  const durata = Number.parseFloat(a['dur'] ?? '1')
  const salti = (i: number): number => Math.max(1, Math.round(durata * ((tempi[i + 1] ?? 1) - (tempi[i] ?? 0)) * scatti))
  const rallenta = scatti > 0 && !aScatti
  // Con un tratto solo la curva sta nella regola `animation`, e i fotogrammi restano condivisi.
  const unTratto = rallenta && n === 2
  const passi = valori.map((v, i) => {
    const curva =
      rallenta && !unTratto && i < n - 1
        ? `;animation-timing-function:steps(${salti(i)},end)`
        : rallenta || curve[i] === undefined || curve[i] === ''
          ? ''
          : `;animation-timing-function:cubic-bezier(${curve[i]})`

    return `${percento(tempi[i] ?? 1)}{${regola(v)}${curva}}`
  })

  // A scatti l'ultimo valore resta fino alla fine del giro.
  if (aScatti && (tempi[n - 1] ?? 1) < 1) {
    passi.push(`100%{${regola(valori[n - 1] ?? '')}}`)
  }

  return { corpo: passi.join(''), curva: aScatti ? 'step-end' : unTratto ? `steps(${salti(0)},end)` : 'linear' }
}

/**
 * La scena con le animazioni SMIL riscritte come animazioni CSS, in un `<style>` in testa.
 * Con `scatti` ogni animazione continua cambia solo quel numero di volte al secondo.
 */
export const conCss = (svg: string, scatti = 0): string => {
  const pezzi: string[] = []
  const aperti: number[] = []
  const animati = new Map<number, string[]>()
  const chiave = new Map<string, string>()
  const classi = new Map<string, string>()
  let fine = 0
  let m: RegExpExecArray | null

  TAG.lastIndex = 0
  while ((m = TAG.exec(svg)) !== null) {
    const [tutto, chiude, nome = '', dentro = '', vuoto] = m

    pezzi.push(svg.slice(fine, m.index))
    fine = TAG.lastIndex
    if (nome === 'animate' || nome === 'animateTransform') {
      const padre = aperti.at(-1)

      if (chiude === '' && padre !== undefined) {
        const a = attributi(dentro)
        const { corpo, curva } = fotogrammi(a, nome === 'animateTransform', scatti)
        const quadro = chiave.get(corpo) ?? `k${chiave.size}`

        chiave.set(corpo, quadro)
        animati.set(padre, [...(animati.get(padre) ?? []), `${quadro} ${a['dur'] ?? '1s'} ${curva} ${a['begin'] ?? '0s'} infinite`])
      }
      continue
    }
    pezzi.push(tutto)
    if (chiude === '/') {
      aperti.pop()
    } else if (vuoto === '') {
      aperti.push(pezzi.length - 1)
    }
  }
  pezzi.push(svg.slice(fine))
  for (const [i, lista] of animati) {
    const regola = lista.join(',')
    const classe = classi.get(regola) ?? `a${classi.size}`

    classi.set(regola, classe)
    pezzi[i] = `${(pezzi[i] ?? '').slice(0, -1)} class="${classe}">`
  }
  const stile =
    '<style>' +
    [...classi].map(([regola, classe]) => `.${classe}{animation:${regola}}`).join('') +
    [...chiave].map(([corpo, quadro]) => `@keyframes ${quadro}{${corpo}}`).join('') +
    '</style>'
  const testo = pezzi.join('')
  const radice = testo.indexOf('>') + 1

  return testo.slice(0, radice) + stile + testo.slice(radice)
}

/** La scena senza sfocature: ne' le definizioni dei filtri ne' il loro uso. */
export const senzaFiltri = (svg: string): string =>
  svg.replaceAll(/<filter\b[^]*?<\/filter>/g, '').replaceAll(/ filter="url\(#[^)]*\)"/g, '')
