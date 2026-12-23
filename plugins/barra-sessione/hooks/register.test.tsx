import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { sorgenteCruscotto, tavolozzaDi } from './cruscotto'
import type { DatiCruscotto } from './cruscotto'
import { coloreDiFondo, sfondoSvg } from './svg'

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

const UN_ORA_23 = (60 + 23) * 60_000
const ATTESI = ['Opus 5.5', '1h 23m', '4.27', '62%', '5h 34%']
const EFFETTI = ['fluido', 'aurora', 'pixel', 'matrix', 'stelle', 'fiamme'] as const
/** Un pezzo che c'e' solo nel disegno SVG di quell'animazione. */
const MARCHE: Record<(typeof EFFETTI)[number], string> = {
  fluido: '#6d28d9',
  aurora: '#059669',
  pixel: 'url(#neon0)',
  matrix: 'class="m5"',
  stelle: 'href="#lontane"',
  fiamme: 'url(#fuoco)',
}
type NodoSvg = { props: { source: string; height: number; isInteractive?: boolean } } | undefined

/** Ora «locale» dei test del cruscotto: sabato 14 novembre 2026, 14:32. */
const ADESSO = new Date(2026, 10, 14, 14, 32).getTime()

const sessione = async (
  $: Engine,
  on: On,
  surface: 'terminal' | 'desktop',
  salvate?: Record<string, unknown>,
  registrati?: string[],
  adesso = UN_ORA_23,
) => {
  const orologio = mock.clock(on, { now: adesso })
  mock.store(on, salvate)
  on('command.register', ($, e) => {
    registrati?.push(e.name)
    return { value: { command: e.name } }
  })
  on('session.usage', () => ({
    value: {
      // La sessione dura sempre 1h 23m, a qualunque ora giri il test.
      startedAt: adesso - 83 * 60_000,
      context: { window: 200_000, tokens: 124_000, percent: 62 },
      rateLimits: [
        { kind: 'five_hour', percentUsed: 34, source: 'api', resetsAt: new Date(adesso + 3 * 3_600_000).toISOString() },
        { kind: 'seven_day', percentUsed: 12, source: 'api', resetsAt: new Date(adesso + 3 * 86_400_000).toISOString() },
      ],
      cost: { usd: 4.27 },
    },
  }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('process.run', ($, e) => ({
    value: {
      exitCode: 0,
      // L'ultimo commit risale a 12 minuti prima.
      stdout:
        e.argv[1] === 'branch' ? 'master\n' : e.argv[1] === 'log' ? `${Math.floor((adesso - 12 * 60_000) / 1000)}\n` : ' M Program.cs\n',
      stderr: '',
      isStdoutTruncated: false,
      isStderrTruncated: false,
    },
  }))
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: 'F:/x', surface, isInteractive: true })
  return orologio
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`barra fissa su ${surface}`, { options: { stile: 'classica', animazione: 'spenta' } }, async ($, on) => {
    await sessione($, on, surface)
    const ui = await $.ui.mount({ plugin: 'barra-sessione', surface, component: 'AbovePrompt', props: PROPS })
    // Sul desktop il fondo copre la cornice dell'app con gli angoli arrotondati; nel terminale il
    // bordo sarebbe una cornice di caratteri, e il fondo resta quello della riga.
    if (surface === 'desktop') expect(await ui.find({ key: 'sfondo' })).toMatchObject({ props: { ...CORNICE, backgroundColor: '#1e1b4b' } })
    else {
      const radice = (await ui.drawn()) as { props: Record<string, unknown> }
      expect(radice.props).toMatchObject({ backgroundColor: '#1e1b4b' })
      expect(radice.props.borderStyle).toBeUndefined()
    }
    for (const atteso of ATTESI) expect(await ui.find({ text: new RegExp(atteso) })).toBeDefined()
  })

  for (const effetto of EFFETTI) {
    test(`barra animata «${effetto}» su ${surface}`, { options: { stile: 'classica', animazione: effetto } }, async ($, on) => {
      const orologio = await sessione($, on, surface)
      const ui = await $.ui.mount({ plugin: 'barra-sessione', surface, component: 'AbovePrompt', props: PROPS })

      if (surface === 'desktop') {
        // Niente Client sul desktop: lo sfondo e' un Svg che anima il browser, i riquadri sopra.
        expect(await ui.find({ type: 'Client' })).toBeUndefined()
        for (const atteso of ATTESI) expect(await ui.find({ text: new RegExp(atteso) })).toBeDefined()
        // Lo sfondo copre la cornice dell'app con gli angoli arrotondati, il colore di fondo sotto
        // la linea trasparente del bordo; l'Svg sta in fondo e l'eccesso si taglia.
        expect(await ui.find({ key: 'barra' })).toMatchObject({ props: { width: '100%', position: 'relative' } })
        expect(await ui.find({ key: 'sfondo' })).toMatchObject({
          props: { ...CORNICE, backgroundColor: coloreDiFondo(effetto), justifyContent: 'flex-end' },
        })
        expect(await ui.find({ key: 'misura' })).toMatchObject({ props: { flexWrap: 'wrap', paddingY: 1 } })
        expect(await ui.find({ key: 'riquadri' })).toMatchObject({ props: { position: 'absolute', top: 0, left: 0, right: 0, flexWrap: 'wrap' } })
        // La copia visibile e' l'ultima: l'app disegna sopra quello che viene dopo.
        const figli = ((await ui.find({ key: 'barra' }))?.children ?? []) as { key?: string; props?: { key?: string } }[]
        expect(figli.map(f => f.key ?? f.props?.key)).toEqual(['misura', 'sfondo', 'riquadri'])
        // Un'immagine (il riquadro interattivo nell'app non si vede) piu' larga della fascia:
        // l'app la ferma alla riga. Mentre Claude lavora ha la scia; il tempo e' gia' riempito.
        const svg = (await ui.find({ type: 'Svg' })) as NodoSvg
        expect(svg).toMatchObject({ props: { width: 4000, height: 102 } })
        expect(svg?.props.isInteractive).toBeUndefined()
        expect(svg?.props.source.startsWith('<svg')).toBe(true)
        expect(svg?.props.source).toContain(MARCHE[effetto])
        expect(svg?.props.source).toContain('id="scia"')
        expect(svg?.props.source).not.toContain('§')
        // Nessun fotogramma: in un secondo la barra non cambia.
        const prima = JSON.stringify(await ui.drawn())
        await orologio.advance(1000)
        expect(JSON.stringify(await ui.drawn())).toBe(prima)
        return
      }

      expect(await ui.find({ type: 'Client' })).toBeDefined()

      await ui.resize({ columns: 120, rows: 3, in: 'sfondo' })
      for (const atteso of ATTESI) expect(await ui.find({ text: new RegExp(atteso), in: 'sfondo' })).toBeDefined()

      const prima = JSON.stringify(await ui.drawn({ in: 'sfondo' }))
      await ui.advance(1000)
      const dopo = JSON.stringify(await ui.drawn({ in: 'sfondo' }))
      expect(dopo).not.toBe(prima)
      expect(dopo.length).toBeLessThan(100_000)
    })
  }
}

test('sul desktop la scia c\'e\' solo mentre Claude lavora', { options: { stile: 'classica', animazione: 'fiamme' } }, async ($, on) => {
  await sessione($, on, 'desktop')
  const ui = await $.ui.mount({ plugin: 'barra-sessione', surface: 'desktop', component: 'AbovePrompt', props: PROPS })
  const lavoro = (await ui.find({ type: 'Svg' })) as NodoSvg
  await ui.redraw({ ...PROPS, isWorking: false })
  const riposo = (await ui.find({ type: 'Svg' })) as NodoSvg
  expect(lavoro?.props.source).toContain('id="scia"')
  expect(riposo?.props.source).not.toContain('id="scia"')
  expect(riposo?.props.height).toBe(lavoro?.props.height)
})

test('a ogni ridisegno lo sfondo riparte dal punto in cui l\'orologio e\' arrivato', { options: { stile: 'classica', animazione: 'stelle' } }, async ($, on) => {
  const orologio = await sessione($, on, 'desktop')
  const ui = await $.ui.mount({ plugin: 'barra-sessione', surface: 'desktop', component: 'AbovePrompt', props: PROPS })
  const prima = ((await ui.find({ type: 'Svg' })) as NodoSvg)?.props.source
  // Il timer delle cifre ridisegna la barra dopo 5 s: il disegno nuovo e' 5 s piu' avanti.
  await orologio.advance(5000)
  const dopo = ((await ui.find({ type: 'Svg' })) as NodoSvg)?.props.source
  expect(dopo).not.toBe(prima)
  // Fluido: il primo colore ha un giro di 14 s, quindi a 5 s e a 19 s e' allo stesso punto.
  expect(sfondoSvg('fluido', 3, 800, false, 5)).toContain('dur="14s" begin="-5.00s"')
  expect(sfondoSvg('fluido', 3, 800, false, 19)).toContain('dur="14s" begin="-5.00s"')
})

test('ogni sfondo SVG sta nel limite dell\'elemento Svg, a ogni altezza e larghezza', () => {
  for (const effetto of EFFETTI)
    for (const righe of [1, 3, 5, 7])
      for (const larghezza of [400, 1200, 2400]) {
        const disegno = sfondoSvg(effetto, righe, larghezza, true, 86_400.5)
        expect(disegno.length).toBeLessThan(131_072)
        expect(disegno).not.toContain('§')
      }
})

test('all\'avvio registra /barra e /bolla anche se l\'elenco li mostra ancora (ricaricamento)', async ($, on) => {
  const registrati: string[] = []
  on('command.list', () => ({ value: [{ name: 'barra' }, { name: 'bolla' }] }) as never)
  const orologio = await sessione($, on, 'desktop', undefined, registrati)
  // Il giro di git partito all'avvio finisce prima della fine del test.
  await orologio.settle()
  expect(registrati).toEqual(['barra', 'bolla'])
})

test('un comando perso dopo l\'avvio torna entro un minuto', async ($, on) => {
  let elenco = [{ name: 'barra' }, { name: 'bolla' }]
  const registrati: string[] = []
  on('command.list', () => ({ value: elenco }) as never)
  const orologio = await sessione($, on, 'desktop', undefined, registrati)
  registrati.length = 0
  elenco = [{ name: 'bolla' }]
  await orologio.advance(5000)
  expect(registrati).toEqual(['barra'])
})

const PANNELLO = {
  title: 'Barra della sessione',
  isFocused: true,
  bodyColumns: 80,
  placement: 'inline' as const,
  scroll: { offset: 0, bodyRows: 14 },
  view: {},
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`il pannello di /barra cambia l'animazione su ${surface}`, async ($, on) => {
    await sessione($, on, surface)
    const ui = await $.ui.mount({ plugin: 'barra-sessione', surface, component: 'Pane', requestId: 'barra-impostazioni', props: PANNELLO })
    expect(await ui.findAll({ type: 'Button' })).toHaveLength(2 + 6 + 7 + 2 + 5 + 3 + 4)
    expect((await ui.find({ key: 'animazione-fluido' }))?.props).toMatchObject({ variant: 'primary' })
    await ui.press({ key: 'animazione-matrix' })
    expect((await ui.find({ key: 'animazione-matrix' }))?.props).toMatchObject({ variant: 'primary' })
    expect((await ui.find({ key: 'animazione-fluido' }))?.props).toMatchObject({ variant: 'secondary' })
  })

  test(`/barra e /bolla senza argomenti: dove compaiono le impostazioni su ${surface}`, async ($, on) => {
    on('session.surfaces', () => ({ value: [surface] }))
    on('ui.open', () => ({ value: { isPlaced: true } }) as never)
    on('ui.render', { component: 'CommandOutput' }, ($, e) => ({ type: 'Text', props: {}, children: [e.props.text] }))
    await sessione($, on, surface)
    const barra = JSON.stringify(await $.command.run({ command: 'barra', args: '' } as never))
    const bolla = JSON.stringify(await $.command.run({ command: 'bolla', args: '' } as never))
    if (surface === 'terminal') {
      expect(barra).toContain('Impostazioni della barra aperte')
      return
    }
    // Nell'app: niente pannello, la scheda nella riga del comando.
    expect(barra).toContain('Impostazioni della barra qui sotto')
    expect(bolla).toContain('Bolla dei tuoi messaggi: scegli qui sotto')
    const riga = { command: 'barra', args: '', text: 'barra-sessione: Impostazioni della barra qui sotto (v0).', isErrored: false }
    const ui = await $.ui.mount({ plugin: 'barra-sessione', surface, component: 'CommandOutput', props: riga })
    expect(await ui.find({ key: 'scheda' })).toBeDefined()
    expect(await ui.findAll({ type: 'Button' })).toHaveLength(2 + 6 + 7 + 2 + 5 + 3 + 4)
    await ui.press({ key: 'bolla-indaco' })
    expect((await ui.find({ key: 'bolla-indaco' }))?.props).toMatchObject({ variant: 'primary' })

    const rigaBolla = { command: 'bolla', args: '', text: 'barra-sessione: Bolla dei tuoi messaggi: scegli qui sotto.', isErrored: false }
    const soloBolla = await $.ui.mount({ plugin: 'barra-sessione', surface, component: 'CommandOutput', props: rigaBolla })
    expect(await soloBolla.findAll({ type: 'Button' })).toHaveLength(4)

    // Le altre righe di /barra restano quelle dell'app.
    const altra = await $.ui.mount({ plugin: 'barra-sessione', surface, component: 'CommandOutput', props: { ...riga, args: 'matrix', text: 'barra-sessione: Barra: animazione = matrix.' } })
    expect(await altra.find({ key: 'scheda' })).toBeUndefined()
  })

  test(`le scelte salvate valgono alla sessione dopo su ${surface}`, async ($, on) => {
    await sessione($, on, surface, { scelte: { stile: 'classica', animazione: 'spenta', tema: 'aurora', altezza: '1' } })
    const ui = await $.ui.mount({ plugin: 'barra-sessione', surface, component: 'AbovePrompt', props: PROPS })
    if (surface === 'desktop') expect(await ui.find({ key: 'sfondo' })).toMatchObject({ props: { backgroundColor: '#4c1d95' } })
    else expect(await ui.drawn()).toMatchObject({ type: 'Box', props: { backgroundColor: '#4c1d95' } })
  })

  test(`scritte trasparenti e barra di 5 righe su ${surface}`, async ($, on) => {
    await sessione($, on, surface, { scelte: { stile: 'classica', animazione: 'fluido', tema: 'notte', scritte: 'trasparenti', altezza: '5' } })
    const ui = await $.ui.mount({ plugin: 'barra-sessione', surface, component: 'AbovePrompt', props: PROPS })
    if (surface === 'desktop') {
      expect(await ui.find({ key: 'misura' })).toMatchObject({ props: { paddingY: 2 } })
      expect(await ui.find({ type: 'Svg' })).toMatchObject({ props: { height: 128 } })
      const riquadri = (await ui.find({ key: 'riquadri' }))?.children as { props?: { backgroundColor?: string } }[]
      expect(riquadri.length).toBeGreaterThan(0)
      for (const r of riquadri) expect(r.props?.backgroundColor).toBeUndefined()
    } else {
      expect(await ui.find({ type: 'Client' })).toMatchObject({ props: { height: 5 } })
      await ui.resize({ columns: 120, rows: 5, in: 'sfondo' })
    }
    for (const atteso of ATTESI.slice(0, 2))
      expect(await ui.find({ text: new RegExp(atteso), ...(surface === 'terminal' ? { in: 'sfondo' } : {}) })).toBeDefined()
  })

  test(`la bolla «info» lascia la riga dell'app e ci scrive i token, su ${surface}`, async ($, on) => {
    let testoAllApp = ''
    on('ui.render', { component: 'UserMessage' }, ($, e) => {
      testoAllApp = e.props.text
      return { type: 'Text', props: {}, children: [e.props.text] }
    })
    await sessione($, on, surface)
    const messaggio = { text: 'rendi la mod permanente', origin: { kind: 'sdk' as const }, isExpanded: true }
    await $.ui.mount({ plugin: 'barra-sessione', surface, component: 'UserMessage', props: messaggio })
    expect(testoAllApp).toBe('~6 token\nrendi la mod permanente')
  })

  test(`la bolla dei tuoi messaggi, indaco e chat, su ${surface}`, async ($, on) => {
    await sessione($, on, surface)
    const scelta = await $.command.run({ command: 'bolla', args: 'indaco' } as never)
    expect(JSON.stringify(scelta)).toContain('invia ora')
    const messaggio = { text: 'rendi la mod permanente', origin: { kind: 'sdk' as const }, isExpanded: true }
    const ui = await $.ui.mount({ plugin: 'barra-sessione', surface, component: 'UserMessage', props: messaggio })
    expect(await ui.find({ key: 'bolla' })).toMatchObject({ props: { backgroundColor: '#1e1b4b', borderStyle: 'round' } })
    expect(await ui.find({ text: /👤 Tu/ })).toBeDefined()
    expect(await ui.find({ text: /~6 token/ })).toBeDefined()

    const comando = await $.command.run({ command: 'bolla', args: 'chat' } as never)
    expect(JSON.stringify(comando)).toContain('chat')
    await ui.redraw(messaggio)
    expect(await ui.find({ key: 'nuvola' })).toMatchObject({ props: { backgroundColor: '#d9fdd3' } })
    expect(await ui.find({ text: /✓✓/ })).toBeDefined()
  })
}
