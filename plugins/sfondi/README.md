# sfondi

Sfondi animati per l'app desktop di Claude, con un pannello per sceglierli.

![Le dieci scene della mod](../../docs/sfondi.jpg)

## Installazione

In Claude Code:

```
/plugin marketplace add dani01Lost4ever/claude-skills
/plugin install sfondi@dani-skills
```

## Come si usa

Scrivi `/sfondi` nella casella dei messaggi: si apre il pannello con le anteprime. Un clic su uno sfondo lo applica
subito; la scelta resta anche alle sessioni successive.

Nel pannello trovi:

- **Scene disegnate**: koi, camino, eclissi, Natale. Sono disegni vettoriali animati.
- **Scene ASCII**: notte, laguna, sakura, pioggia, aurora, terra.
- **Venti temi d'esempio**, ognuno con i suoi colori (chiari o scuri).
- **Velo dietro al testo**: `del tema`, `60%`, `75%`, `90%`. Più è alto, più il testo si legge sopra lo sfondo.

Ogni sfondo porta con sé i colori dell'interfaccia. La mod `barra-sessione`, se è attiva, prende gli stessi colori.

## Note

- Le animazioni si vedono nell'app desktop; nel terminale lo sfondo non c'è.
- Non serve alcuna configurazione.

## Licenze

- Il codice della mod e le scene disegnate e ASCII sono distribuiti con licenza [MIT](../../LICENSE).
- I venti temi in `hooks/temi-esempio/` vengono dal plugin ufficiale `theme-examples` di Anthropic, copiati senza modifiche e distribuiti con licenza Apache 2.0: il testo è in [`LICENSE-theme-examples`](LICENSE-theme-examples).
- `hooks/make-colors.js` è il file dei colori che Claude Code fornisce da copiare nelle mod. È di Anthropic, è incluso così com'è e non rientra nella licenza MIT di questa repo.
