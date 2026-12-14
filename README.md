# Watchlist – Streaming DE

Eine kleine Website für Freunde: Letterboxd-Watchlist (CSV) hochladen und sehen, welche Filme gerade bei
Arte, ZDF, ARD, Netflix, Prime, Disney+ und Apple TV im Abo laufen – plus Prime-Kanäle und andere Streamer.
Kaufen/Leihen wird ignoriert. Die Watchlist bleibt im Browser der Nutzer, auf dem Server wird nichts gespeichert.

## Aufbau
- `public/index.html` – die Seite (alles in einer Datei)
- `functions/api/lookup.js` – kleiner Server-Teil (Cloudflare Pages Function): fragt TMDB ab, hält den
  TMDB-Schlüssel geheim und speichert Antworten 12 Stunden zwischen.

## Einrichten (einmalig)
1. **TMDB:** Konto auf themoviedb.org → Einstellungen → API → API-Schlüssel anfordern („Developer“,
   nicht-kommerziell). Den langen **API-Lesezugriffstoken** (beginnt mit `eyJ`) bereithalten.
2. **GitHub:** neues Repository anlegen (z. B. `streaming-watchlist`, privat ist ok) →
   „Add file“ → „Upload files“ → den *Inhalt* dieses Ordners hineinziehen (`public`, `functions`, `README.md`)
   → „Commit changes“.
3. **Cloudflare:** Konto anlegen → „Workers & Pages“ → „Create“ → Reiter **Pages** →
   „Connect to Git“ → GitHub verbinden → Repository wählen → Einstellungen:
   - Framework preset: **None**
   - Build command: **leer lassen**
   - Build output directory: **public**
   - Environment variables → **Add**: Name `TMDB_TOKEN`, Wert = der Token aus Schritt 1, Typ **Secret**
   → „Save and Deploy“.
4. Nach ca. 1 Minute läuft die Seite unter `https://<projektname>.pages.dev`. Diesen Link an Freunde schicken.

Jede Änderung im GitHub-Repository geht automatisch online.

## Für Nutzer
Letterboxd → Settings → Import & Export → „Export your data“ → ZIP entpacken → `watchlist.csv` auf die Seite ziehen.
(Eine exportierte Letterboxd-Liste geht genauso.) Streamer und Filter werden im Browser gemerkt, die Verfügbarkeit
wird 3 Tage zwischengespeichert; „Refresh availability“ holt sie neu.

## Hinweise
- Die Seite ist per `noindex` für Suchmaschinen gesperrt, aber für jeden mit Link erreichbar.
- Quellenhinweis für TMDB und JustWatch steht im Fuß der Seite (Bedingung der TMDB-API).
