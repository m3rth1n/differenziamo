# Differenziamo

Il calendario della raccolta differenziata del tuo comune: cosa esporre stasera,
i prossimi ritiri e i prossimi 14 giorni. Si installa sul telefono come un'app.

App: https://differenziamo.netlify.app

**Scaricare il progetto:** in alto su GitHub premi **Code → Download ZIP**, estrai la cartella e
avvia `avvia-locale.bat` (Windows, serve Python), oppure apri la cartella `public` con qualsiasi server web.

## Com'è fatta

È un sito statico, senza server e senza AI:

```
public/index.html, app.js    l'app
public/calendari.json        i calendari di tutti i comuni (campo codice = codice ISTAT del comune)
public/comuni-italia.json    regioni, province e comuni d'Italia (ISTAT, CC BY 3.0 IT, dati al 01/01/2020)
public/manifest.webmanifest, sw.js, icon-*.png   installazione sul telefono e uso offline
netlify.toml                 configurazione per Netlify
```

## Lavorare sul PC (senza consumare crediti)

Il progetto Netlify **non è collegato** a GitHub: le modifiche su GitHub non vengono pubblicate
e non consumano crediti. Si pubblica solo a mano, quando si decide.

1. Scarica il progetto con **GitHub Desktop** (Clone repository → `m3rth1n/differenziamo`); con **Pull** prendi gli aggiornamenti.
2. Doppio clic su **`avvia-locale.bat`**: si apre l'app su http://localhost:8000 (serve Python installato).
3. Dal telefono, sulla stessa rete Wi-Fi, apri l'indirizzo IPv4 del PC mostrato nella finestra, porta 8000.

In locale non funzionano l'installazione come app (serve https) e l'invio delle foto (passa da Netlify Forms).

**Per pubblicare una versione:** su Netlify apri il progetto → **Deploys** e trascina la cartella
**`public`** nel riquadro *"Drag and drop your project output folder here"*. Ogni pubblicazione costa
15 crediti sul piano gratuito (300 al mese).

## Come si aggiunge un comune

1. Un utente, nella sezione **Comuni**, scrive il comune, scatta le foto e preme **Invia il calendario**.
   L'invio passa da Netlify Forms (gratuito): le foto arrivano nella scheda **Forms** del progetto
   e, se è attiva la notifica, via email.
2. Le foto vengono girate a Claude, che converte il calendario e lo aggiunge a `public/calendari.json`.
3. Quando ci sono abbastanza novità si pubblica a mano su Netlify (vedi sopra).

Ogni pubblicazione costa 15 crediti sul piano gratuito di Netlify (300 al mese):
conviene aggiungere più comuni insieme.

## Ricevere gli invii
Su Netlify: **Forms** → modulo `calendario`. Per riceverli via email:
**Forms → Form submission notifications → Add notification → Email notification**.
Le foto vengono ridotte nel telefono prima dell'invio (limite Netlify: 8 MB per invio, massimo 4 foto).

## Installarla sul telefono
Pulsante **Installa app** in alto. Su Android (Chrome) apre l'installazione; su iPhone spiega come fare
da Safari (Condividi → Aggiungi alla schermata Home).
