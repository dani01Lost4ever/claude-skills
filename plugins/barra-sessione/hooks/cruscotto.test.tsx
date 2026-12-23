import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { festaDel, pasquaDel, sorgenteCompatto, sorgenteCruscotto, sorgenteRidotto, tavolozzaDi } from './cruscotto'
import type { DatiCruscotto, Festa } from './cruscotto'

// Prove dello stile «cruscotto»: l'Svg dell'app desktop, la tavolozza che segue lo sfondo scelto
// con la mod `sfondi`, il peso del disegno, le larghezze strette, l'alternativa a testo.

/** Sabato 14 novembre 2026, 14:32, ora locale. */
const ADESSO = new Date(2026, 10, 14, 14, 32).getTime()

/** Lo sfondo desktop steso sulla cornice dell'app: mezza riga e una colonna oltre la barra, angoli tondi. */
const CORNICE = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  marginX: -1,
  marginY: -1,
  borderStyle: 'round',
  borderColor: '#00000000',
  overflow: 'hidden',
  padding: 0,
}

const PROPS = {
  hasSurvey: false,
  isCollapsed: false,
  isWorking: true,
  maxRows: 6,
  bodyColumns: 120,
  scroll: { offset: 0, bodyRows: 6 },
  view: {},
}

/** Una sessione di 1h 23m, con git su `master` (1 file modificato, ultimo commit 12 minuti fa). */
const sessione = async ($: Engine, on: On, surface: 'terminal' | 'desktop', salvate?: Record<string, unknown>) => {
  const orologio = mock.clock(on, { now: ADESSO })
  mock.store(on, salvate)
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  on('session.usage', () => ({
    value: {
      startedAt: ADESSO - 83 * 60_000,
      context: { window: 200_000, tokens: 124_000, percent: 62 },
      rateLimits: [
        { kind: 'five_hour', percentUsed: 34, source: 'api', resetsAt: new Date(ADESSO + 3 * 3_600_000).toISOString() },
        { kind: 'seven_day', percentUsed: 12, source: 'api', resetsAt: new Date(ADESSO + 3 * 86_400_000).toISOString() },
      ],
      cost: { usd: 4.27 },
    },
  }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('process.run', ($, e) => ({
    value: {
      exitCode: 0,
      stdout:
        e.argv[1] === 'branch'
          ? 'master\n'
          : e.argv[1] === 'log'
            ? `${Math.floor((ADESSO - 12 * 60_000) / 1000)}\n`
            : ' M Program.cs\n',
      stderr: '',
      isStdoutTruncated: false,
      isStderrTruncated: false,
    },
  }))
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: 'F:/x', surface, isInteractive: true })
  // Il giro di git partito all'avvio finisce prima di disegnare.
  await orologio.settle()
  return orologio
}

/** La scena che la mod `sfondi` terrebbe nel suo stato: il test risponde lui a `state.get`. */
const scenaSfondi = (on: On, leggi: () => string | undefined) =>
  on('state.get', { plugin: 'sfondi', key: 'scena' }, () => ({ value: { value: leggi(), version: 1 } }))

/** Dati di prova per il disegno diretto: c'e' tutto. */
const DATI: DatiCruscotto = {
  adesso: ADESSO,
  inizio: ADESSO - 83 * 60_000,
  contesto: 62,
  token: 124_000,
  finestra: 200_000,
  limite5h: 34,
  reset5h: ADESSO + 3 * 3_600_000,
  limite7g: 12,
  reset7g: ADESSO + 3 * 86_400_000,
  costo: 4.27,
  branch: 'feature/pagina-profilo',
  modificati: 3,
  sporco: true,
  ultimoCommit: ADESSO - 12 * 60_000,
  turni: 14,
  strumenti: 212,
  ultimoGiro: 48_000,
  inLavoro: false,
  strumento: null,
}

/** Colori di ogni scena e un pezzo che c'e' solo nella sua decorazione animata. */
const SCENE = {
  notte: { base: '#0b0f24', accento: '#7f8fd0', marca: 'fill="#cfd8ff"' },
  laguna: { base: '#0a0f22', accento: '#4f7fd0', marca: 'values="0 0;-56 0"' },
  koi: { base: '#071a1e', accento: '#2fa3a8', marca: '&gt;&lt;(((°&gt;' },
  camino: { base: '#140a08', accento: '#e8742e', marca: 'fill="#ff9d4d"' },
  sakura: { base: '#140c16', accento: '#e07a9a', marca: '<ellipse rx="2.5"' },
  pioggia: { base: '#0a0d16', accento: '#6f8fd6', marca: 'x2="-2.4" y2="9"' },
  aurora: { base: '#060d16', accento: '#2fc79a', marca: 'id="au1"' },
} as const
const NEUTRA = { base: '#070a10', accento: '#35c6dc' }
const MARCHE: string[] = Object.values(SCENE).map(s => s.marca)

type NodoSvg = { props: { source: string; alt: string; height: number; width: number; isInteractive?: boolean } } | undefined
const sorgente = async (ui: { find: (q: { type: string }) => Promise<unknown> }) =>
  ((await ui.find({ type: 'Svg' })) as NodoSvg)?.props.source ?? ''

const montaDesktop = ($: Engine, props: Record<string, unknown> = PROPS) =>
  $.ui.mount({ plugin: 'barra-sessione', surface: 'desktop', component: 'AbovePrompt', props: props as typeof PROPS })

test('cruscotto su desktop: un solo Svg con contesto, branch e gli altri dati', async ($, on) => {
  scenaSfondi(on, () => 'notte')
  await sessione($, on, 'desktop')
  const ui = await montaDesktop($)

  // Due immagini: il disegno e, nel flusso, quella vuota che da' l'altezza alla fascia.
  expect(await ui.findAll({ type: 'Svg' })).toHaveLength(2)
  // Il disegno sta dentro il fondo assoluto: nel flusso l'app lo lascia coperto (barra nera).
  expect(await ui.find({ key: 'sfondo' })).toMatchObject({ props: { position: 'absolute', justifyContent: 'center' } })
  expect(await ui.find({ key: 'altezza' })).toBeDefined()
  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  const svg = (await ui.find({ type: 'Svg' })) as NodoSvg
  // Un'immagine non interattiva, larga piu' della fascia (l'app la ferma alla riga), alta ~6 righe.
  expect(svg).toMatchObject({ props: { width: 4000, height: 136 } })
  expect(svg?.props.isInteractive).toBeUndefined()
  const s = svg?.props.source ?? ''
  expect(s.startsWith('<svg')).toBe(true)
  expect(s).not.toContain('§')
  for (const atteso of [
    '>62%<',
    '124K / 200K TOKEN',
    'master',
    '● 1 file modificati',
    'ultimo commit 12 min fa',
    'LIMITE 5 ORE',
    '>34%<',
    'reset 17:32',
    'SETTIMANALE',
    '>12%<',
    'reset mar 14:32',
    'SESSIONE',
    'TURNI',
    'STRUMENTI',
    'DURATA',
    '1h 23m',
    '$4.27',
    'CLAUDE',
    '14 novembre 2026 · sabato',
    '14:32',
  ])
    expect(s).toContain(atteso)
  // PROPS dice che Claude lavora: il piede lo dice e la mascotte ha lo sguardo che corre.
  expect(s).toContain('Al lavoro')
  // Al lavoro gli occhi guardano da un lato all'altro e le zampe si alzano a coppie.
  expect(s).toContain('keyTimes="0;.15;.4;.6;.85;1"')
  expect(s).toContain('attributeName="height"')
  expect(svg?.props.alt).toContain('62%')
  expect(svg?.props.alt).toContain('master')
  // Il riquadro sulla cornice dell'app non ha colore: sotto si vede il pannello dell'app, in tinta col tema.
  const cornice = (await ui.find({ key: 'sfondo' })) as { props: Record<string, unknown> } | undefined
  expect(cornice).toMatchObject({ props: CORNICE })
  expect(cornice?.props.backgroundColor).toBeUndefined()
  expect(s).not.toContain('url(#bg)')
})

test('a riposo il cruscotto dice «rotta stabile» e la mascotte sbatte le palpebre', async ($, on) => {
  scenaSfondi(on, () => 'notte')
  await sessione($, on, 'desktop')
  const ui = await montaDesktop($, { ...PROPS, isWorking: false })
  const s = await sorgente(ui)
  expect(s).toContain('Rotta stabile · tutti i sistemi normali')
  expect(s).not.toContain('Al lavoro')
  // Occhi aperti e chiusi si scambiano di colpo (discreto), a giro lungo; niente sguardo laterale.
  expect(s).toContain('calcMode="discrete"')
  expect(s).toContain('values="0;1;0"')
  expect(s).not.toContain('keyTimes="0;.15;.4;.6;.85;1"')
  expect(s).not.toContain('attributeName="height"')
  // Il piede in versione di lavoro, con lo strumento.
  const lavoro = sorgenteCruscotto({ ...DATI, inLavoro: true, strumento: 'mcp__server__Bash' }, 'notte', 120, 5)
  expect(lavoro).toContain('Al lavoro · Bash')
})

test('la tavolozza del cruscotto segue la scena scelta con sfondi', async ($, on) => {
  let scena: string | undefined = 'notte'
  scenaSfondi(on, () => scena)
  await sessione($, on, 'desktop')
  const ui = await montaDesktop($)

  for (const [id, scelta] of Object.entries(SCENE)) {
    scena = id
    await ui.redraw(PROPS)
    const s = await sorgente(ui)
    expect(s).toContain(`stroke="${scelta.accento}"`)
    // La sua decorazione c'e', quelle delle altre scene no.
    for (const marca of MARCHE) {
      if (marca === scelta.marca) expect(s).toContain(marca)
      else expect(s).not.toContain(marca)
    }
    expect(s).toContain('repeatCount="indefinite"')
  }

  // `nessuno`, un tema di esempio, una scena sconosciuta o nessuno stato: neutro, senza decorazione.
  for (const altra of ['nessuno', 'te-sakura', 'boh', 'constructor', undefined]) {
    scena = altra
    await ui.redraw(PROPS)
    const s = await sorgente(ui)
    expect(s).toContain(`stroke="${NEUTRA.accento}"`)
    for (const marca of MARCHE) expect(s).not.toContain(marca)
  }

  // Le scene che potranno arrivare: arancio e blu su nero.
  expect(tavolozzaDi('eclissi')).toMatchObject({ accento: '#ff9a2e', decorazione: 'nessuna' })
  expect(tavolozzaDi('terra')).toMatchObject({ accento: '#4fa3ff', decorazione: 'nessuna' })
  for (const id of ['eclissi', 'terra']) expect(tavolozzaDi(id).base).toMatch(/^#0[0-3]0[0-3]0[0-3]$/)
})

test('il disegno del cruscotto sta sotto i 60 KB, largo e stretto', async ($, on) => {
  let scena: string | undefined = 'camino'
  scenaSfondi(on, () => scena)
  await sessione($, on, 'desktop')
  // Dall'app: una fascia larga e una stretta, per ogni scena.
  const largo = await montaDesktop($, { ...PROPS, bodyColumns: 200 })
  const stretto = await montaDesktop($, { ...PROPS, bodyColumns: 40 })
  for (const id of [...Object.keys(SCENE), 'nessuno']) {
    scena = id
    await largo.redraw({ ...PROPS, bodyColumns: 200 })
    await stretto.redraw({ ...PROPS, bodyColumns: 40 })
    expect((await sorgente(largo)).length).toBeLessThan(60_000)
    expect((await sorgente(stretto)).length).toBeLessThan(60_000)
  }
  // Dal disegno diretto, a ogni larghezza e a ogni ora dell'orologio.
  for (const id of [...Object.keys(SCENE), 'nessuno'])
    for (const colonne of [20, 40, 60, 80, 120, 200, 400])
      for (const inLavoro of [false, true]) {
        const s = sorgenteCruscotto({ ...DATI, inLavoro, strumento: inLavoro ? 'Bash' : null }, id, colonne, 1_780_000_000.5)
        expect(s.length).toBeLessThan(60_000)
        expect(s).not.toContain('NaN')
        expect(s).not.toContain('undefined')
      }
})

test("quando la barra e' stretta il cruscotto toglie prima la sessione, poi la mascotte, poi il git", () => {
  const s = (colonne: number) => sorgenteCruscotto(DATI, 'notte', colonne, 5)
  const tutto = s(120)
  for (const c of ['CLAUDE', 'CONTESTO', 'GIT', 'SESSIONE', 'LIMITE 5 ORE', 'SETTIMANALE']) expect(tutto).toContain(c)
  const medio = s(80)
  expect(medio).not.toContain('SESSIONE')
  for (const c of ['CLAUDE', 'CONTESTO', 'GIT']) expect(medio).toContain(c)
  const stretto = s(60)
  expect(stretto).not.toContain('SESSIONE')
  expect(stretto).not.toContain('CLAUDE')
  for (const c of ['CONTESTO', 'GIT']) expect(stretto).toContain(c)
  const minimo = s(40)
  expect(minimo).toContain('CONTESTO')
  expect(minimo).not.toContain('>GIT<')
  // Il piede c'e' sempre, con l'ora; la data va via per prima.
  for (const x of [tutto, medio, stretto, minimo]) expect(x).toContain('14:32')
  expect(minimo).not.toContain('novembre')
})

test('il cruscotto nasconde quello che non sa e non inventa cifre', () => {
  const vuoti: DatiCruscotto = {
    ...DATI,
    contesto: null,
    token: null,
    finestra: null,
    limite5h: null,
    reset5h: null,
    limite7g: null,
    reset7g: null,
    costo: null,
    branch: null,
    modificati: null,
    sporco: false,
    ultimoCommit: null,
    ultimoGiro: null,
  }
  const s = sorgenteCruscotto(vuoti, 'notte', 120, 5)
  for (const c of ['CONTESTO', 'TOKEN', 'LIMITE 5 ORE', 'SETTIMANALE', 'GIT', 'COSTO', 'ULTIMO GIRO', 'reset', 'ultimo commit', '%'])
    expect(s).not.toContain(c)
  // Restano la sessione e il piede.
  for (const c of ['SESSIONE', 'TURNI', 'STRUMENTI', 'DURATA', 'CLAUDE', '14:32']) expect(s).toContain(c)
  // Un repo senza modifiche e senza commit noto: «pulito», niente «ultimo commit».
  const pulito = sorgenteCruscotto({ ...DATI, sporco: false, modificati: 0, ultimoCommit: null }, 'notte', 120, 5)
  expect(pulito).toContain('✓ pulito, tutto committato')
  expect(pulito).not.toContain('ultimo commit')
  // Un nome di branch con caratteri da markup non rompe il disegno.
  const strano = sorgenteCruscotto({ ...DATI, branch: 'fix/<a&b>"x"' }, 'notte', 120, 5)
  expect(strano).toContain('fix/&lt;a&amp;b&gt;&quot;x&quot;')
  expect(strano).not.toContain('<a&b>')
})

test('cruscotto sul terminale: nessun Svg, Box e Text con gli stessi dati', async ($, on) => {
  scenaSfondi(on, () => 'koi')
  await sessione($, on, 'terminal')
  const ui = await $.ui.mount({
    plugin: 'barra-sessione',
    surface: 'terminal',
    component: 'AbovePrompt',
    props: { ...PROPS, isWorking: false },
  })
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  for (const atteso of [
    'CONTESTO',
    '62%',
    '124K/200K',
    'GIT',
    'master',
    '● 1 file modificati',
    'ultimo commit 12 min fa',
    'SETTIMANA',
    'TURNI',
    'DURATA',
    '1h 23m',
    '\\$4.27',
    'Rotta stabile',
    '14 novembre 2026 · sabato',
  ])
    expect(await ui.find({ text: new RegExp(atteso) })).toBeDefined()
  const radice = (await ui.drawn()) as { props: Record<string, unknown> }
  expect(radice.props).toMatchObject({ backgroundColor: SCENE.koi.base, borderStyle: 'round', borderColor: '#2fa3a8' })
})

test('/barra classica e /barra cruscotto cambiano stile al volo; la classica resta quella di prima', async ($, on) => {
  scenaSfondi(on, () => 'notte')
  await sessione($, on, 'desktop')
  const ui = await montaDesktop($)
  // Di base: cruscotto.
  expect(await ui.find({ key: 'cruscotto' })).toBeDefined()
  expect(await ui.find({ key: 'misura' })).toBeUndefined()

  const risposta = await $.command.run({ command: 'barra', args: 'classica' } as never)
  expect(JSON.stringify(risposta)).toContain('stile = classica')
  await ui.redraw(PROPS)
  expect(await ui.find({ key: 'cruscotto' })).toBeUndefined()
  expect(await ui.find({ key: 'misura' })).toBeDefined()
  expect(await ui.find({ key: 'riquadri' })).toBeDefined()
  for (const atteso of ['Opus 5.5', '1h 23m', '4.27', '62%', '5h 34%']) expect(await ui.find({ text: new RegExp(atteso) })).toBeDefined()
  expect(await sorgente(ui)).not.toContain('CLAUDE')

  await $.command.run({ command: 'barra', args: 'cruscotto' } as never)
  await ui.redraw(PROPS)
  expect(await ui.find({ key: 'cruscotto' })).toBeDefined()
  expect(await ui.find({ key: 'misura' })).toBeUndefined()

  // Una scelta sbagliata non cambia niente e dice cosa c'e'.
  const sbagliata = await $.command.run({ command: 'barra', args: 'plancia' } as never)
  expect(JSON.stringify(sbagliata)).toContain('Stile: cruscotto o classica')
})

test('lo stile salvato in una sessione precedente batte quello del manifest', async ($, on) => {
  scenaSfondi(on, () => 'notte')
  await sessione($, on, 'desktop', { scelte: { stile: 'classica' } })
  const ui = await montaDesktop($)
  expect(await ui.find({ key: 'cruscotto' })).toBeUndefined()
  expect(await ui.find({ key: 'misura' })).toBeDefined()
})

/** Il valore scritto accanto a un'etichetta della sezione SESSIONE. */
const valoreDi = (svg: string, etichetta: string) =>
  new RegExp(`>${etichetta}</text><text[^>]*>([^<]*)</text>`).exec(svg)?.[1]

test('il cruscotto conta turni e strumenti e dice lo strumento in corso', async ($, on) => {
  scenaSfondi(on, () => 'notte')
  on('prompt.submit', ($, e) => ({ text: e.text }))
  on('tool.call', () => ({ result: 'ok', text: 'ok' }) as never)
  on('turn.complete', () => ({ text: '' }))
  await sessione($, on, 'desktop')
  const ui = await montaDesktop($)
  expect(valoreDi(await sorgente(ui), 'TURNI')).toBe('0')

  await $.prompt.submit({ text: 'ciao' } as never)
  await $.tool.call({ tool: 'mcp__server__Bash', command: 'ls' } as never)
  await $.tool.call({ tool: 'Read', file_path: 'x' } as never)
  await ui.redraw(PROPS)
  let s = await sorgente(ui)
  expect(valoreDi(s, 'STRUMENTI')).toBe('2')
  expect(valoreDi(s, 'TURNI')).toBe('0')
  expect(s).toContain('Al lavoro · Read')

  // Un giro finito (non quello di un agente): un turno in piu', l'ultimo giro dura 4 s.
  const giro = { turnId: 't1', isAborted: false, text: 'fatto', durationMs: 4800 }
  await $.turn.complete({ ...giro, reason: 'answer', agentId: 'a1' } as never)
  await $.turn.complete({ ...giro, reason: 'answer' } as never)
  await ui.redraw({ ...PROPS, isWorking: false })
  s = await sorgente(ui)
  expect(valoreDi(s, 'TURNI')).toBe('1')
  expect(valoreDi(s, 'STRUMENTI')).toBe('2')
  expect(valoreDi(s, 'ULTIMO GIRO')).toBe('4s')
  expect(s).toContain('Rotta stabile')
})

test("con l'altezza auto il cruscotto e' intero se c'e' posto e ridotto a tre righe se la sessione e' stretta", async ($, on) => {
  scenaSfondi(on, () => 'dis-natale')
  await sessione($, on, 'desktop')
  const grande = (await (await montaDesktop($)).find({ type: 'Svg' })) as NodoSvg

  expect(grande).toMatchObject({ props: { height: 136 } })
  const stretta = await montaDesktop($, { ...PROPS, bodyColumns: 50 })
  const svg = (await stretta.find({ type: 'Svg' })) as NodoSvg

  expect(svg).toMatchObject({ props: { height: 76 } })
  const s = svg?.props.source ?? ''

  // Piu' o meno i dati della barra classica: contesto, limiti, modello, durata, costo.
  for (const atteso of ['>62%<', '>CONTESTO<', '>34%<', '>12%<', 'Opus 5.5', '1h 23m', '$4.27']) expect(s).toContain(atteso)
  // Leggero; lo sfondo di Natale aggiunge lucine e neve anche al ridotto.
  expect(s.length < 9000).toBe(true)
  // I colori sono quelli dello sfondo disegnato con lo stesso soggetto.
  expect(s).toContain('#4cc08d')
  expect(tavolozzaDi('dis-natale').id).toBe('natale')
  expect(tavolozzaDi('dis-koi').id).toBe('koi')
  expect(tavolozzaDi('te-snow-pines').id).toBe('neutra')
})

test("le scelte salvate prima della 0.9 (senza stile) passano al cruscotto con l'altezza automatica", async ($, on) => {
  await sessione($, on, 'desktop', { scelte: { animazione: 'stelle', tema: 'neutro', scritte: 'trasparenti', altezza: '3', bolla: 'info' } })
  const stretta = (await (await montaDesktop($, { ...PROPS, bodyColumns: 50 })).find({ type: 'Svg' })) as NodoSvg

  expect(stretta).toMatchObject({ props: { height: 76 } })
})

test("con l'altezza 1 il cruscotto resta a una riga anche quando c'e' posto", async ($, on) => {
  await sessione($, on, 'desktop', { scelte: { stile: 'cruscotto', altezza: '1' } })

  expect((await (await montaDesktop($)).find({ type: 'Svg' })) as NodoSvg).toMatchObject({ props: { height: 30 } })
})

test('con i colori del tema detti da sfondi il cruscotto usa quelli, temi chiari compresi', async ($, on) => {
  expect(tavolozzaDi({ id: 'te-paper-garden', base: '#f3efe6', accento: '#3a8f6b', chiaro: true })).toMatchObject({ id: 'tinta', chiaro: true, decorazione: 'nessuna' })
  // La decorazione resta quella del soggetto; colori sbagliati non contano.
  expect(tavolozzaDi({ id: 'dis-koi', base: '#0a2026', accento: '#44c0c8', chiaro: false })).toMatchObject({ accento: '#44c0c8', decorazione: 'koi' })
  expect(tavolozzaDi({ id: 'boh', base: 'rosso', accento: '#44c0c8' }).id).toBe('neutra')
  const chiaro = sorgenteCruscotto(DATI, { id: 'te-paper-garden', base: '#f3efe6', accento: '#3a8f6b', chiaro: true }, 120, 5)
  // Scritte scure sul pannello chiaro dell'app.
  expect(chiaro).toMatch(/<svg [^>]*fill="#[12][0-9a-f]{5}"/)

  // La barra legge `sfondi.tinta` accanto alla scena.
  scenaSfondi(on, () => 'te-paper-garden')
  on('state.get', { plugin: 'sfondi', key: 'tinta' }, () => ({ value: { value: { base: '#f3efe6', accento: '#3a8f6b', chiaro: true }, version: 1 } }))
  await sessione($, on, 'desktop')
  const s = await sorgente(await montaDesktop($))
  expect(s).toMatch(/<svg [^>]*fill="#[12][0-9a-f]{5}"/)
  expect(s).not.toContain('#35c6dc')
})

test("senza sfondo il cruscotto segue la modalita' chiara o scura dell'app; con uno sfondo no", () => {
  const regole = (s: string) => {
    const m = /<style>@media \(prefers-color-scheme:light\)\{(.*?)\}<\/style><\/svg>$/.exec(s)
    return m ? new Map([...(m[1] ?? '').matchAll(/\[(fill|stroke|stop-color)="(#[0-9a-f]{6})"\]\{\1:(#[0-9a-f]{6})\}/g)].map(r => [`${r[1]}|${r[2]}`, r[3] ?? ''])) : null
  }
  const lum = (h: string) => {
    const v = parseInt(h.slice(1), 16)
    return 0.2126 * ((v >> 16) & 255) + 0.7152 * ((v >> 8) & 255) + 0.0722 * (v & 255)
  }
  for (const s of [
    sorgenteCruscotto(DATI, 'nessuno', 120, 5),
    sorgenteCruscotto({ ...DATI, contesto: 70, sporco: false, modificati: 0 }, undefined, 120, 5),
    sorgenteRidotto(DATI, 'nessuno', 120, 5),
    sorgenteCompatto(DATI, 'te-sakura', 120),
  ]) {
    const r = regole(s)
    expect(r).not.toBe(null)
    // Le scritte (il fill del disegno) passano da chiare a scure.
    const testo = /^<svg [^>]*fill="(#[0-9a-f]{6})"/.exec(s)?.[1] ?? ''
    expect(lum(testo) > 180).toBe(true)
    expect(lum(r?.get(`fill|${testo}`) ?? '#ffffff') < 60).toBe(true)
    // Nessun colore scuro resta senza la sua versione chiara... tranne quelli uguali nei due modi (mascotte).
    for (const [, chiaro] of r ?? []) expect(chiaro).toMatch(/^#[0-9a-f]{6}$/)
  }
  // Con uno sfondo di `sfondi` l'app e' gia' nel suo tema: nessuna regola.
  expect(sorgenteCruscotto(DATI, 'notte', 120, 5)).not.toContain('prefers-color-scheme')
  expect(sorgenteCruscotto(DATI, { id: 'te-paper-garden', base: '#f3efe6', accento: '#3a8f6b', chiaro: true }, 120, 5)).not.toContain('prefers-color-scheme')
})

test('a Natale il cruscotto ha lucine, neve, il cappello alla mascotte e «Buone feste», in chiaro e in scuro', () => {
  const natale = { ...DATI, festa: 'natale' as const, contesto: 20, limite5h: 10, limite7g: 10 }
  const neutra = sorgenteCruscotto(natale, 'nessuno', 120, 5)
  for (const c of ['#ff4d4d', '#3ddc84', '#ffc933', '#4da6ff', '#d42a2a', 'Buone feste']) expect(neutra).toContain(c)
  // Senza sfondo: verde abete, e segue la modalita' dell'app.
  expect(neutra).toContain('stroke="#4cc08d"')
  expect(neutra).toContain('prefers-color-scheme')
  // Con uno sfondo: la sua tinta, lucine al posto delle stelle, nessuna regola per il chiaro.
  const notte = sorgenteCruscotto(natale, 'notte', 120, 5)
  expect(notte).toContain('#ff4d4d')
  expect(notte).not.toContain('#cfd8ff')
  expect(notte).not.toContain('prefers-color-scheme')
  // Ridotto: lucine e cappello; riga sola: niente lucine (non c'e' posto).
  const ridotto = sorgenteRidotto(natale, 'nessuno', 120, 5)
  expect(ridotto).toContain('#ff4d4d')
  expect(ridotto).toContain('#d42a2a')
  expect(sorgenteCompatto(natale, 'nessuno', 120)).not.toContain('#ff4d4d')
  // Fuori dalle feste, niente.
  const normale = sorgenteCruscotto({ ...DATI, contesto: 20, limite5h: 10, limite7g: 10 }, 'nessuno', 120, 5)
  for (const c of ['#ff4d4d', '#d42a2a', 'Buone feste']) expect(normale).not.toContain(c)
})

test('Capodanno, Befana e Pasqua hanno decorazione, cappello e saluto loro, sotto i 60 KB', () => {
  const tranquillo = { ...DATI, contesto: 20, limite5h: 10, limite7g: 10 }
  // Ogni festa: un colore del suo cappello e il suo saluto, nell'intero e nel ridotto.
  const attese: [Festa, number, string, string][] = [
    ['capodanno', new Date(2026, 11, 31, 18).getTime(), '#ff5fa2', 'Buona fine e buon principio'],
    ['capodanno', new Date(2027, 0, 1, 11).getTime(), '#ff5fa2', 'Buon anno'],
    ['befana', new Date(2027, 0, 6, 11).getTime(), '#4b2d73', 'Buona Befana'],
    ['pasqua', new Date(2027, 2, 28, 11).getTime(), '#ff9cb8', 'Buona Pasqua'],
    ['pasqua', new Date(2027, 2, 29, 11).getTime(), '#ff9cb8', 'Buona Pasquetta'],
  ]
  for (const [festa, adesso, cappello, saluto] of attese) {
    const d = { ...tranquillo, festa, adesso }
    const intero = sorgenteCruscotto(d, 'nessuno', 120, 5)
    expect(intero).toContain(cappello)
    expect(intero).toContain(saluto)
    expect(intero).toContain('prefers-color-scheme')
    expect(sorgenteRidotto(d, 'nessuno', 120, 5)).toContain(cappello)
    for (const colonne of [20, 60, 120, 400])
      for (const scena of ['nessuno', 'koi']) {
        const s = sorgenteCruscotto(d, scena, colonne, 1_780_000_000.5)
        expect(s.length).toBeLessThan(60_000)
        expect(s).not.toContain('NaN')
        expect(s).not.toContain('undefined')
      }
  }
  // Le decorazioni: fuochi (scale), la Befana in volo (la scopa), le uova (zigzag).
  expect(sorgenteCruscotto({ ...tranquillo, festa: 'capodanno' }, 'nessuno', 120, 5)).toContain('type="scale"')
  expect(sorgenteCruscotto({ ...tranquillo, festa: 'befana' }, 'nessuno', 120, 5)).toContain('#8a5a2b')
  expect(sorgenteCruscotto({ ...tranquillo, festa: 'pasqua' }, 'nessuno', 120, 5)).toContain('l1.6 -1.2 1.6 1.2')
})

test('il calendario delle feste: Natale, Capodanno, Befana e Pasqua (mobile)', () => {
  const del = (a: number, m: number, g: number) => festaDel(new Date(a, m, g, 12).getTime())
  expect(del(2026, 10, 30)).toBe(null)
  expect(del(2026, 11, 1)).toBe('natale')
  expect(del(2026, 11, 25)).toBe('natale')
  expect(del(2026, 11, 31)).toBe('capodanno')
  expect(del(2027, 0, 1)).toBe('capodanno')
  expect(del(2027, 0, 2)).toBe('natale')
  expect(del(2027, 0, 5)).toBe('befana')
  expect(del(2027, 0, 6)).toBe('befana')
  expect(del(2027, 0, 7)).toBe(null)
  // Pasqua: 5 aprile 2026, 28 marzo 2027, 16 aprile 2028, 20 aprile 2025.
  expect(pasquaDel(2025).getTime()).toBe(new Date(2025, 3, 20).getTime())
  expect(pasquaDel(2026).getTime()).toBe(new Date(2026, 3, 5).getTime())
  expect(pasquaDel(2027).getTime()).toBe(new Date(2027, 2, 28).getTime())
  expect(pasquaDel(2028).getTime()).toBe(new Date(2028, 3, 16).getTime())
  // Dal giovedi' santo a Pasquetta (2027: 25-29 marzo), anche a cavallo dell'ora legale (28 marzo).
  expect(del(2027, 2, 24)).toBe(null)
  for (const g of [25, 26, 27, 28, 29]) expect(del(2027, 2, g)).toBe('pasqua')
  expect(del(2027, 2, 30)).toBe(null)
  expect(festaDel(new Date(2027, 2, 29, 23, 59).getTime())).toBe('pasqua')
  expect(festaDel(new Date(2027, 2, 25, 0, 1).getTime())).toBe('pasqua')
})

test("la mascotte e' quella di Claude Code a pixel: corpo, due occhi, braccia e quattro zampe", () => {
  const s = sorgenteCruscotto(DATI, 'notte', 120, 5)
  const inizio = s.indexOf('<g class="m">')
  const pezzo = s.slice(inizio, s.indexOf('</g></g>', inizio))
  // Corpo, due braccia e quattro zampe arancio; due occhi scuri; niente caratteri.
  expect((pezzo.match(/fill="#d97757"/g) ?? []).length >= 7).toBe(true)
  expect((pezzo.match(/fill="#2a140d"/g) ?? []).length).toBe(2)
  expect(pezzo).not.toContain('<text')
})

test("con l'altezza 3 il cruscotto e' ridotto anche quando c'e' posto, con la mascotte piccola e la frase di stato", async ($, on) => {
  await sessione($, on, 'desktop', { scelte: { stile: 'cruscotto', altezza: '3' } })
  const svg = (await (await montaDesktop($)).find({ type: 'Svg' })) as NodoSvg

  expect(svg).toMatchObject({ props: { height: 76 } })
  const s = svg?.props.source ?? ''

  expect(s).toContain('master')
  expect(s).toContain('Al lavoro')
  expect(s).toContain('fill="#d97757"')
  expect(s.length < 6000).toBe(true)
})

test('la barra rilegge scena e colori di sfondi fuori dal disegno e usa la lettura piu\u2019 recente', async ($, on) => {
  // La lettura fatta mentre si disegna resta ferma alla versione 1 (come nell'app); quella fuori dal disegno avanza.
  let versione = 1
  let fuori = false
  const tinta = () => (fuori ? { base: '#071a1e', accento: '#2fa3a8', chiaro: false } : { base: '#05040a', accento: '#ff9a2e', chiaro: false })

  on('state.get', { plugin: 'sfondi', key: 'scena' }, () => ({ value: { value: fuori ? 'dis-koi' : 'dis-eclissi', version: fuori ? versione : 1 } }))
  on('state.get', { plugin: 'sfondi', key: 'tinta' }, () => ({ value: { value: tinta(), version: fuori ? versione : 1 } }))
  const orologio = await sessione($, on, 'desktop')
  const ui = await montaDesktop($)

  expect(await sorgente(ui)).toContain('#ff9a2e')
  // `sfondi` cambia sfondo: il timer rilegge (versione 2) e la barra passa ai colori nuovi anche se,
  // mentre disegna, la lettura diretta e' ancora quella vecchia.
  versione = 2
  fuori = true
  await orologio.advance(5000)
  await orologio.settle()
  fuori = false
  await ui.redraw(PROPS)
  const s = await sorgente(ui)

  expect(s).toContain('#2fa3a8')
  expect(s).not.toContain('#ff9a2e')
})
