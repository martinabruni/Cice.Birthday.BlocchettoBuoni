# Blocchetto a strappo

Il sito è statico. Per aprirlo in locale, avvia `python -m http.server 4173` dalla radice del repository e visita <http://localhost:4173/>.

- **Aprire:** afferra l’angolo in basso a destra della copertina e trascina verso l’alto a sinistra.
- **Richiudere:** afferra il dorso a sinistra e trascina verso il basso a destra. È lo stesso movimento 3D riprodotto al contrario.
- **Strappare:** afferra il buono vicino alla perforazione e trascina in basso a destra. Durante il festeggiamento il talloncino cade sullo sfondo, fino a uscire dall’inquadratura.
- **Archivio:** al centro sotto il blocchetto, trascina verso l’alto. Seleziona un buono per rivederlo con la stessa animazione del distacco. Trascina verso il basso dalla maniglia dell’archivio per chiuderlo, o premi Esc.

I tutorial luminosi si attivano in ordine: dopo tre secondi di inattività compare il suggerimento per aprire la copertina; tre secondi dopo l’apertura compare quello per lo strappo; tre secondi dopo la fine del primo festeggiamento compare quello per l’archivio. Il gesto comanda l’intero movimento: se arrivi in fondo, l’azione si completa anche mentre stai ancora premendo. Se lasci prima, la carta o il pannello tornano nella posizione di partenza. Da tastiera, porta il focus con Tab sulla superficie interessata e premi quattro volte la freccia nella direzione del gesto.

## Preparare la grafica

Usa **una sola immagine per ciascuna faccia**: copertina, singolo buono o fondo. Il sito mostra lo stesso file su entrambi i lati della perforazione e porta via solo la parte a destra. Puoi quindi fare continuare motivi e colori attraverso lo strappo.

Il formato orizzontale è **2610 × 1536 px**. La perforazione predefinita è al **24,5% da sinistra**. Se il buono ha già una perforazione stampata, usa il campo `perforation` per indicarne la posizione esatta in percentuale: il sito strapperà su quella linea senza disegnarne un’altra. Sui telefoni tenuti in verticale il sito si mostra già ruotato: puoi girare il dispositivo e leggere il blocchetto in orizzontale anche con la rotazione dello schermo bloccata.

Non serve esportare talloncino e buono separatamente. La copertina e il fondo usano l’intero foglio.

Metti i JPG, PNG, WebP, AVIF o SVG in `images/` e indica il percorso relativo in [`regalo.json`](regalo.json), per esempio `images/copertina.webp`. `cover`, `end` e ogni voce di `vouchers` possono avere `image` e `alt` (descrizione). Il colore della carta è unico e si modifica nella variabile `--paper` in [`blocchetto.css`](blocchetto.css). Ogni buono ha un `id` univoco e può avere un `title` da mostrare nell’archivio. I buoni con `used: true` sono già presenti nell’archivio all’avvio. I nuovi strappi sono conservati in memoria: al ricaricamento il sito torna allo stato del JSON.

Il campo `end` è l’ultima faccia, visibile dopo l’ultimo strappo. `recipient` personalizza l’etichetta accessibile della copertina. Il contenuto stampato dipende dall’immagine scelta.

## Pubblicare su GitHub Pages

1. Nel repository su GitHub, scegli **Settings → Pages → Build and deployment → Source → GitHub Actions**.
2. Pubblica le modifiche sul ramo `main`. Il [workflow](.github/workflows/pages.yml) pubblica il sito a ogni push su `main` e può essere avviato anche dalla scheda **Actions**.

Per impostare `restaurant` senza modificare il JSON, aggiungi la variabile di repository `RESTAURANT_NAME` in **Settings → Secrets and variables → Actions → Variables**. Il workflow la applica alla copia pubblicata di `regalo.json`; senza la variabile usa il valore del file. Il valore pubblicato compare nel JSON del sito.
