# barra-sessione

Mod per Claude Code (terminale e app desktop). Mette sopra il prompt una barra colorata e animata con le cifre della sessione e cambia la bolla dei tuoi messaggi.

## Installazione

In Claude Code:

```
/plugin marketplace add dani01Lost4ever/claude-skills
/plugin install barra-sessione@dani-skills
```

## Due stili

- **cruscotto** (predefinito): un pannello scuro in stile plancia di nave, con la mascotte Claude a sinistra, poi le sezioni CONTESTO (percentuale, token usati e barra a celle, più il limite di 5 ore), GIT (branch, stato, ultimo commit, più il limite settimanale con la scadenza) e SESSIONE (turni, strumenti, ultimo giro, durata, costo); in fondo una frase di stato (`Rotta stabile`, `Al lavoro · <strumento>`, `Attenzione` se contesto o limiti superano l'85%), la data e l'ora. Un campo di cui la mod non ha il dato non si mostra. Con la fascia stretta si tolgono prima la sessione, poi la mascotte, poi il git; il contesto resta.
- **classica**: la barra di riquadri colorati con lo sfondo animato, descritta sotto.

Si cambia con `/barra cruscotto` e `/barra classica` (o dal pannello di `/barra`).

### Feste

Nei giorni di festa il cruscotto si veste a tema, con la sua decorazione, un cappello per la mascotte e un saluto al posto di «Rotta stabile»:

- **Natale** (dal 1° dicembre al 4 gennaio, tolto Capodanno): lucine lungo il bordo alto che si accendono a turno, neve, cappello rosso, «Buone feste».
- **Capodanno** (31 dicembre e 1° gennaio): fuochi d'artificio, cappellino a cono, «Buona fine e buon principio» e poi «Buon anno».
- **Befana** (5 e 6 gennaio): la Befana che attraversa il pannello sulla scopa, stelline, cappello da strega, «Buona Befana».
- **Pasqua** (dal giovedì santo a Pasquetta, data calcolata ogni anno): uova appese che dondolano, petali, orecchie da coniglio, «Buona Pasqua» e «Buona Pasquetta».

Senza sfondo i colori sono quelli della festa (in chiaro e in scuro); con uno sfondo di `sfondi` resta la sua tinta e la decorazione della festa prende il posto della sua. Si sceglie in `/barra`: `calendario` (predefinito, segue le date), una festa per tenerla sempre (`natale`, `capodanno`, `befana`, `pasqua`), oppure `no-feste`. Anche `/barra pasqua` e simili.

### Colori del cruscotto

Seguono lo sfondo scelto con la mod `sfondi`: la mod legge lo stato `sfondi.scena` (qualunque plugin può leggere lo stato di un altro; lo scrive solo il proprietario) e si ridisegna quando cambia. Ogni scena ha la sua tavolozza e una piccola decorazione animata nel fondo: notte (stelle che brillano), laguna (onda lenta sul bordo basso), koi (un koi `><(((°>` che attraversa), camino (braci che salgono), sakura (petali), pioggia (strisce leggere), aurora (nastri sfocati). `eclissi` (arancio su nero) e `terra` (blu su nero) hanno solo la tinta. Con `nessuno`, un tema `te-…` o se `sfondi` non c'è, la barra segue la modalità dell'app: ciano su scuro con l'app scura, scritte scure (e verde, ambra e rosso più scuri) con l'app chiara. Il disegno porta entrambe le versioni e sceglie con `prefers-color-scheme`, quindi cambia da solo quando si passa da chiaro a scuro, senza ricaricare.

### Come è disegnato

- **App desktop**: un solo `Svg` non interattivo (qualche KB, ben sotto il limite di 131072 caratteri), con tutte le animazioni dentro il disegno (SMIL, giri lunghi). Nessun timer ridisegna la barra per animarla; a ogni ridisegno le animazioni ripartono dal punto dell'orologio. La mascotte è fatta di blocchi in monospace: sbatte le palpebre ogni pochi secondi e, mentre Claude lavora, ha le sopracciglia aggrottate e gli occhi che guardano da un lato all'altro.
- **Terminale**: Box e Text con gli stessi dati e gli stessi colori, a capo quando la fascia è stretta.

## Cosa mostra la barra classica

- durata e costo della sessione
- contesto usato (%)
- limiti di 5 ore e di 7 giorni
- task completati sul totale
- branch git, con ● se ci sono modifiche
- il giro in corso (durata e tool usati) o l'ultimo concluso

Mentre Claude lavora, nel terminale l'animazione accelera; nell'app desktop la attraversa una scia di luce.

## Comandi

- `/barra` apre le impostazioni (nel terminale in un pannello, nell'app desktop nella riga del comando).
- `/barra <scelta>` cambia un'impostazione al volo, per esempio `/barra stelle`, `/barra trasparenti`, `/barra 5`.
- `/bolla` e `/bolla <stile>` cambiano la bolla dei tuoi messaggi.

Le scelte valgono subito e restano per le sessioni successive.

## Impostazioni

Animazione, scritte e sfondo fisso valgono per lo stile classica. L'altezza vale per tutti e due: con `auto` (predefinita) la barra e' grande quando la sessione ha posto e si riduce a tre righe (contesto, limiti, task, modello, durata, costo, branch, giro: piu' o meno i dati della classica) quando e' stretta, cioe' sotto 64 colonne o 28 righe, per esempio con quattro sessioni nella stessa finestra; nel cruscotto `1` e' la riga sola, `3` il pannello ridotto, `5` e `7` quello intero.

| Gruppo | Valori |
| --- | --- |
| Stile | cruscotto, classica |
| Animazione | fluido, aurora, pixel, matrix, stelle, fiamme, spenta |
| Scritte | colorate (riquadri pieni), trasparenti (solo testo) |
| Altezza | auto, 1, 3, 5, 7 righe |
| Bolla | info (quella dell'app più ora e token stimati), indaco, chat, normale |
| Sfondo fisso (con animazione spenta) | notte, aurora, neutro |

Le bolle «indaco» e «chat» le disegna la mod, quindi non hanno i controlli dell'app (fork, «invia ora»); «info» li mantiene.

## Come funziona lo sfondo

- **App desktop**: lo sfondo è un'immagine SVG animata dal browser con SMIL. A ogni ridisegno le animazioni ripartono dal punto in cui l'orologio è arrivato, così il moto non salta. Lo sfondo copre la cornice grigia che l'app disegna intorno alla barra, con gli stessi angoli arrotondati (10 px).
- **Terminale**: lo sfondo è disegnato a celle da un modulo di superficie (`hooks/sfondo.tsx`) con un suo timer.

## Sviluppo

```bash
claude plugin validate .
claude plugin test .
```

## Licenza

[MIT](../../LICENSE). La mascotte riprende quella di Claude Code, che è di Anthropic: questa mod non è un prodotto ufficiale.
