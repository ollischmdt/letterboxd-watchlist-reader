# Watchlist – Streaming DE

Eine kleine Website für Freunde: Letterboxd-Watchlist (CSV) hochladen und sehen, welche Filme gerade bei
Arte, ZDF, ARD, Netflix, Prime, Disney+ und Apple TV im Abo laufen – plus Prime-Kanäle und andere Streamer.
Kaufen/Leihen wird ignoriert. Die Watchlist bleibt im Browser der Nutzer, auf dem Server wird nichts gespeichert.

## Aufbau
- `wrangler.jsonc` + `src/worker.js` – Cloudflare-Worker: liefert die Seite aus `public` und die zwei API-Routen
- `public/index.html` – die Seite (alles in einer Datei)
- `functions/api/letterboxd.js` – liest eine öffentliche Letterboxd-Watchlist seitenweise aus (Letterboxd hat
  keine offene Schnittstelle und kann solche Abrufe jederzeit blockieren – dann bleibt der CSV-Upload)
- `functions/api/lookup.js` – kleiner Server-Teil (Cloudflare Pages Function): fragt TMDB ab, hält den
  TMDB-Schlüssel geheim und speichert Antworten 12 Stunden zwischen.

## Einrichten (einmalig)
1. **TMDB:** Konto auf themoviedb.org → Einstellungen → API → API-Schlüssel anfordern („Developer“,
   nicht-kommerziell). Den langen **API-Lesezugriffstoken** (beginnt mit `eyJ`) bereithalten.
2. **GitHub:** neues Repository anlegen (z. B. `streaming-watchlist`, privat ist ok) →
   „Add file“ → „Upload files“ → den *Inhalt* dieses Ordners hineinziehen (`public`, `functions`, `README.md`)
   → „Commit changes“.
3. **Cloudflare:** Konto anlegen → Compute → „Workers & Pages“ → „Create“ → Repository importieren →
   GitHub verbinden → Repository wählen. Einstellungen:
   - Project name: muss **`letterboxd-watchlist-reader`** heißen (wie in `wrangler.jsonc`; sonst dort den Namen anpassen)
   - Build command: **leer lassen**
   - Deploy command: **`npx wrangler deploy`** (Standard)
   → „Deploy“. Danach unter dem Worker → Settings → „Variables and Secrets“ → Add: Typ **Secret**,
   Name `TMDB_TOKEN`, Wert = Token aus Schritt 1 → speichern (der Worker wird dabei neu ausgerollt).
4. Nach ca. 1 Minute läuft die Seite unter `https://letterboxd-watchlist-reader.<dein-name>.workers.dev`. Diesen Link an Freunde schicken.

Jede Änderung im GitHub-Repository geht automatisch online.

## Für Nutzer
**Am einfachsten:** Letterboxd-Benutzernamen eingeben → „Load my watchlist“. Die Watchlist muss öffentlich sein.
Der Name wird im Browser gemerkt; beim nächsten Besuch lädt die Seite die aktuelle Watchlist selbst.

**Falls das nicht klappt** (Letterboxd blockt automatische Abrufe manchmal):
Letterboxd → Settings → Import & Export → „Export your data“ → ZIP entpacken → `watchlist.csv` auf die Seite ziehen.
(Eine exportierte Letterboxd-Liste geht genauso.) Streamer und Filter werden im Browser gemerkt, die Verfügbarkeit
wird 3 Tage zwischengespeichert; „Refresh availability“ holt sie neu.

## Hinweise
- Die Seite ist per `noindex` für Suchmaschinen gesperrt, aber für jeden mit Link erreichbar.
- Quellenhinweis für TMDB und JustWatch steht im Fuß der Seite (Bedingung der TMDB-API).
