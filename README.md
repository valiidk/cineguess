# CineGuess

Mobile-first Film-Spiele-Website mit sechs Spielen, gebaut mit Vite und reinem HTML, CSS und JavaScript (ES Modules, kein Framework, keine UI-Library).

- **Guess the Movie**: geheimer Film, 10 Versuche, Vergleichs-Kacheln, Eis-Effekt, Hinweise
- **Higher or Lower**: Einspielergebnis, Score und Jahr im Wechsel, endlos bis zum ersten Fehler
- **Wer bin ich?**: geheimer Schauspieler, 10 Versuche, Foto wird mit der Zeit erkennbar
- **Filmszenen**: bis zu 8 Szenenbilder eines Films, von schwer nach leicht: zuerst vergrößerte Ausschnitte ohne Menschen, der Hauptdarsteller erst ab Bild 7. Raten oder überspringen, jeder Fehlversuch zeigt das nächste Bild, Aufgeben geht immer
- **Verbindung**: 2, 3 oder 4 Stars werden gezeigt (Level wählbar), gesucht ist ein Film, in dem alle mitspielen. Jeder passende Film zählt. Nach jedem Fehlversuch kommt ein Hinweis (Jahr, Genre, Regie, Anfangsbuchstabe), 5 Versuche

- **Tic-Tac-Toe** (#/tictactoe): 1 gegen 1 an einem Gerät. 3×3-Brett, links drei bekannte Stars (zu etwa 85 % männlich; nur die 60 bekanntesten Männer und 20 bekanntesten Frauen, gemessen an den Stimmen ihrer Filme mit Haupt- oder großer Nebenrolle), oben drei Eigenschaften (Genre, Erscheinungsjahr, Titel-Regeln, Bewertung, Einspiel, Freigabe, Regie oder ein weiterer Star). Spieler 1 (Rot) und Spieler 2 (Blau) sind abwechselnd dran: Feld wählen, Film nennen. Passt der Film zu Star und Eigenschaft, liegt sein Poster mit Rahmen in der Spielerfarbe im Feld. Falsche Antwort oder „Passen“: der andere ist dran. Drei in einer Reihe gewinnen. Jedes Feld hat mindestens 2 passende Filme, in denen der Star eine Haupt- oder große Nebenrolle spielt (Sprechrollen in Animationsfilmen und Kurzauftritte zählen dafür nicht; als Antwort gelten sie trotzdem). Jeder Film zählt nur einmal. Titel-Regeln gelten für den deutschen, englischen und Originaltitel, ein Artikel am Anfang zählt nicht. Ohne Pakete, es zählen immer alle Filme. Solange eine Zeile leer ist, lässt sich ihr Star per Tipp aufs Foto tauschen: es erscheint eine durchsuchbare Liste aller Stars, die zu allen drei Spalten mindestens einen Film haben (bekannteste zuerst). Spielstand Rot : Blau : Remis in `localStorage` (`cg.ttt.score`)

Alle Spiele laufen endlos. Nach jeder Runde startet „Nächster Film“ sofort eine neue Runde aus den gewählten **Paketen**.

## Setup

```bash
npm install
npm run fetch-data      # holt ca. 1500 Filme und 400 Schauspieler von TMDB (Key aus .env)
npm run dev             # http://localhost:5173
```

Ohne `npm run fetch-data` läuft die Seite mit den Demo-Daten (25 Filme, 32 Schauspieler). Im Footer steht dann ein Hinweis.

Weitere Befehle:

| Befehl | Zweck |
| --- | --- |
| `npm run fetch-data -- --imdb` | rechnet zusätzlich die IMDb-Bewertungen in die Top 500 ein (offizielle IMDb-Datasets, nur private, nicht-kommerzielle Nutzung) |
| `npm run fetch-stills` | holt die Szenenbilder für die vorhandenen Filme (nach jedem fetch-data wiederholen) |
| `npm run analyze-stills` | bewertet die Szenenbilder per Gesichtserkennung (lokal, face-api); dauert beim ersten Mal 30–60 min, lässt sich abbrechen und fortsetzen (Zwischenstand in `.cache/`) |
| `npm run fetch-credits` | holt die Besetzungslisten (bis zu 20 Namen pro Film) nach public/data/credits.json für „Verbindung“; ohne die Datei zählen nur die 5 Hauptrollen aus movies.json |
| `npm run build-seed` | erzeugt die Demo-Dateien `public/data/seed-*.json` neu |
| `npm test` | Unit-Tests (Vitest) |
| `npm run build` | Produktions-Build nach `dist/` |

### API-Key

`.env` im Projektordner:

```
TMDB_API_KEY=dein_key
```

Es funktionieren der v3-API-Key und das v4-Lese-Token. Der Key wird nur in `scripts/fetch-data.mjs` gelesen, nie im Browser-Code, und nirgends ausgegeben.

## Daten

| Datei | Inhalt |
| --- | --- |
| `public/data/movies.json` | Filme (vom Fetch-Skript) |
| `public/data/actors.json` | Schauspieler (vom Fetch-Skript) |
| `public/data/stills.json` | bis zu 16 Szenenbilder pro Film (TMDB-Backdrops ohne Text) und deren Bewertung (`info`: Gesichter, Hauptdarsteller), nur für „Filmszenen“ |
| `public/data/packs.json` | Pakete mit fertigen ID-Listen (vom Fetch-Skript) |
| `public/data/seed-*.json` | Demo-Daten als Fallback |

- Übersetzbare Texte (Titel, Tagline, Genres, Nationalität, bekannte Filme) liegen als `{ "de": …, "en": … }` vor. Fehlt Deutsch, zeigt die App Englisch. TMDB liefert Keywords nur auf Englisch.
- Bildfelder (`posterUrl`, `photoUrl`, `logoUrl`) speichern nur den TMDB-Pfad (z. B. `/abc.jpg`), um die Dateien klein zu halten. Die App baut daraus die CDN-URL.
- Die großen Dateien werden erst geladen, wenn ein Spiel startet, nicht auf der Startseite.
- „Filmszenen“ nutzt nur Filme mit mindestens 8 Szenenbildern. Mit den Demo-Daten gibt es keine Bilder, das Spiel zeigt dann einen Hinweis. Ohne analyze-stills werden die Bilder zufällig gemischt (die ersten drei trotzdem als Ausschnitt).

### Pakete

`packs.json` beschreibt jedes Paket als `{ id, nameKey, descKey, icon, type: "movie" | "actor", filter, ids }`. `filter` dokumentiert die Regel, `ids` ist die vom Skript berechnete Mitgliedschaft. Der Browser filtert nichts selbst. Die Regeln stehen in `scripts/lib/packRules.mjs`.

Filme: Top 500 (TMDB), Kassenschlager (nach Einspielergebnis), Action, Rom-Coms, Thriller, Horror, Sci-Fi, Animation & Familie, Komödien, Drama, Klassiker (vor 1990), 2000er, 2010er, 2020er, Alle Filme.
Wer bin ich?: Top 150 Stars, Hollywood-Legenden (geboren vor 1960), Aktuelle Stars (geboren nach 1980), Alle Schauspieler.

Das Fetch-Skript holt zuerst die Filme mit vote_count > 2000 und füllt danach Pakete unter 100 Filmen gezielt auf (vote_count ≥ 1000, dann 500, dann 300). Pakete mit weniger als 10 Einträgen sind in der Auswahl ausgegraut.

## Spielregeln im Detail

- Ein Film kommt erst wieder dran, wenn alle anderen Filme der gewählten Pakete gespielt wurden. Gespielte IDs stehen pro Spiel und Paket-Kombination in `localStorage` (`cg.played`).
- Die Suche durchsucht immer alle Filme bzw. Schauspieler. Nur der gesuchte Eintrag kommt aus den Paketen.
- Statistik oben (Runden, Siege, Serie) und Highscores pro Paket (Higher or Lower) liegen in `localStorage` und lassen sich in den Einstellungen zurücksetzen.
- Die zuletzt gewählten Pakete werden gespeichert und beim nächsten Mal vorausgewählt. In den Einstellungen unter „Pakete“ lassen sich die Standardpakete für alle Spiele festlegen.

## Struktur

```
index.html
src/
  main.js            Router (#/, #/movie, #/higher-lower, #/actor, #/stills, #/connect, #/tictactoe)
  home.js            Startseite
  i18n.js            Übersetzungen, t(), setLanguage()
  styles.css         Design-System
  components/        Header, Modal, Einstellungen, Suche, Hint-Modal, Kacheln, Karten, Paket-Auswahl, …
  games/             base.js (Ablauf Pakete → Laden → Runde) und die drei Spiele
  lib/               Vergleichslogik, Pakete, Statistik, Suche, Formatierung, Speicher
scripts/
  fetch-data.mjs     TMDB → public/data
  fetch-stills.mjs   nur Szenenbilder → public/data/stills.json
  analyze-stills.mjs Gesichtserkennung → info in stills.json
  fetch-credits.mjs  Besetzungslisten → public/data/credits.json
  lib/tmdb.mjs       API-Zugriff, Key aus .env
  build-seed.mjs     Demo-Daten
  lib/packRules.mjs  Paket-Regeln
tests/               Vitest
docs/reference/      Referenz-Screenshots
```

This product uses the TMDB API but is not endorsed or certified by TMDB.
