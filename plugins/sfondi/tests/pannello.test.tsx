import { expect, mock, test } from 'claude-code/testing'

test('il pannello sul desktop disegna le schede con l\u2019anteprima', async $ => {
  const ui = await $.ui.mount({ plugin: 'sfondi', component: 'Pane', requestId: 'sfondi', props: { placement: 'dock', bodyColumns: 60 }, surface: 'desktop' } as never)
  const svg = await ui.find({ type: 'Svg' })

  expect(svg).toBeDefined()
  await ui.unmount()
})

test('scegliere uno sfondo dal pannello aggiorna scena e tinta nello stato, e il velo resta', async ($, on) => {
  const temi: unknown[] = []
  // Quello che la mod scrive nello stato: lo vede chiunque agganci `state.set`, come la barra.
  const scritti: Array<{ key: string; value: unknown }> = []

  on('state.set', { plugin: 'sfondi' }, ($, e, next) => {
    scritti.push({ key: e.key, value: e.value })

    return next(e)
  })

  // Il tema che la mod chiede all'app: qui si registra soltanto.
  on('theme.set', ((_: unknown, e: unknown) => {
    temi.push(e)

    return { value: undefined }
  }) as never)
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  mock.store(on, {})
  await $.session.start({ cwd: 'F:/x', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ plugin: 'sfondi', component: 'Pane', requestId: 'sfondi', props: { placement: 'dock', bodyColumns: 60 }, surface: 'desktop' } as never)

  await ui.press({ key: 'sfondo-sakura' })
  expect(scritti.filter(x => x.key === 'scena').at(-1)?.value).toBe('sakura')
  expect(scritti.filter(x => x.key === 'tinta').at(-1)?.value).toMatchObject({ accento: '#e07a9a', chiaro: false })
  await ui.press({ key: 'velo-75' })
  expect(scritti.filter(x => x.key === 'velo').at(-1)?.value).toBe('75')
  expect(JSON.stringify(temi.at(-1))).toContain('"opacity":0.75')
  await ui.unmount()
})

test('il camino porta lo stile dei messaggi, e un motore che non lo conosce riceve il tema senza', async ($, on) => {
  const temi: string[] = []
  let conosceLoStile = true

  on('theme.set', ((_: unknown, e: unknown) => {
    const testo = JSON.stringify(e)

    if (!conosceLoStile && testo.includes('"style"')) {
      throw new Error('theme.set does not know the attribute "style"')
    }
    temi.push(testo)

    return { value: undefined }
  }) as never)
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  mock.store(on, { scena: 'dis-camino' })
  await $.session.start({ cwd: 'F:/x', surface: 'desktop', isInteractive: true })
  expect(temi.at(-1)).toContain('"UserMessage"')
  expect(temi.at(-1)).toContain('"fontFamily":["serif"]')
  expect(temi.at(-1)).toContain('"scene":"dis-camino"')

  conosceLoStile = false
  temi.length = 0
  await $.session.start({ cwd: 'F:/x', surface: 'desktop', isInteractive: true })
  expect(temi.length).toBe(1)
  expect(temi[0]).toContain('"scene":"dis-camino"')
  expect(temi[0]).not.toContain('"style"')
})

test('lo sfondo scelto in un’altra sessione arriva anche qui, al giro successivo', async ($, on) => {
  const temi: string[] = []
  const store: Record<string, unknown> = { scena: 'sakura', velo: 'tema' }
  const orologio = mock.clock(on, { now: 1_700_000_000_000 })

  on('theme.set', ((_: unknown, e: unknown) => {
    temi.push(JSON.stringify(e))

    return { value: undefined }
  }) as never)
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  // Lo store lo tiene il test: l'altra sessione ci scrive senza passare da questa.
  on('store.get', (($: unknown, e: { key: string }) => ({ value: store[e.key] })) as never)
  on('store.set', (($: unknown, e: { key: string; value: unknown }) => {
    store[e.key] = e.value

    return { value: undefined }
  }) as never)
  await $.session.start({ cwd: 'F:/x', surface: 'desktop', isInteractive: true })
  expect(temi.at(-1)).toContain('"scene":"sakura"')

  // Niente di nuovo nello store: il giro non rimette il tema.
  const prima = temi.length

  await orologio.advance(3000)
  await orologio.settle()
  expect(temi.length).toBe(prima)

  // Un'altra sessione sceglie l'aurora e un velo piu' fitto.
  store.scena = 'aurora'
  store.velo = '90'
  await orologio.advance(3000)
  await orologio.settle()
  expect(temi.at(-1)).toContain('"scene":"aurora"')
  expect(temi.at(-1)).toContain('"opacity":0.9')
})
