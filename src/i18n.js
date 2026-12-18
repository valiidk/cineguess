/**
 * Übersetzungen (Deutsch / Englisch) und Hilfsfunktionen.
 *
 * - t("key", { params }) setzt Platzhalter {name} ein.
 * - Plural: Ist ein Eintrag ein Objekt { one, other } und params.count gesetzt,
 *   wird die passende Form über Intl.PluralRules gewählt.
 * - setLanguage(lang) speichert die Sprache (localStorage "lang"), aktualisiert
 *   alle Elemente mit data-i18n* und löst das Event "languagechange" aus.
 */
import { readString, writeString, KEYS } from './lib/storage.js';

export const LANGS = ['de', 'en'];

const STRINGS = {
  de: {
    'app.title': 'CineGuess',
    'app.tagline': 'Sechs Filmspiele. Unendlich viele Runden.',
    'nav.back': 'Zurück zur Startseite',
    'nav.settings': 'Einstellungen öffnen',
    'nav.packs': 'Pakete wechseln',
    'footer.tmdb': 'This product uses the TMDB API but is not endorsed or certified by TMDB.',
    'footer.seed': 'Demo-Daten aktiv. Für alle Filme: npm run fetch-data',

    'home.movie.title': 'Guess the Movie',
    'home.movie.desc': 'Finde den geheimen Film in 10 Versuchen.',
    'home.hl.title': 'Higher or Lower',
    'home.hl.desc': 'Mehr oder weniger? Einspielergebnis, Score und Jahr.',
    'home.actor.title': 'Wer bin ich?',
    'home.actor.desc': 'Errate den geheimen Star anhand von Hinweisen.',
    'actor.films': 'Spielt mit in',
    'home.streak': { one: '{count} Sieg in Folge', other: '{count} Siege in Folge' },
    'home.noStreak': 'Noch keine Serie',
    'home.highscore': 'Rekord: {count}',

    'home.stills.title': 'Filmszenen',
    'home.stills.desc': 'Erkenne den Film an bis zu 8 Szenenbildern.',
    'stills.counter': 'Bild <b>{current}</b> von {max}',
    'stills.skip': 'Überspringen',
    'stills.frame': 'Bild {n}',
    'stills.locked': 'Bild {n} noch gesperrt',
    'stills.alt': 'Szenenbild {n} des gesuchten Films',
    'stills.skipped': 'Übersprungen',
    'stills.noData': 'Für dieses Spiel braucht es Szenenbilder von TMDB. Führe einmal „npm run fetch-stills“ aus.',
    'stills.notEnough': 'In diesen Paketen gibt es keinen Film mit 8 Szenenbildern. Wähle andere Pakete.',
    'stills.inStills': { one: 'Erkannt bei Bild {count}.', other: 'Erkannt bei Bild {count}.' },
    'loading.stills': 'Szenenbilder werden geladen …',
    'home.connect.title': 'Verbindung',
    'home.connect.desc': 'Finde einen Film, in dem alle gezeigten Stars spielen.',
    'connect.level': 'Level',
    'connect.levelN': { one: '{count} Star', other: '{count} Stars' },
    'connect.ask': { one: 'In welchem Film spielt dieser Star?', other: 'In welchem Film spielen alle {count}?' },
    'connect.askTwo': 'In welchem Film spielen beide?',
    'connect.notEnough': 'In diesen Paketen gibt es keinen Film mit {count} bekannten Stars. Wähle andere Pakete oder ein kleineres Level.',
    'connect.hint.year': 'Erscheinungsjahr',
    'connect.hint.genre': 'Genre',
    'connect.hint.director': 'Regie',
    'connect.hint.letter': 'Titel',
    'connect.letterValue': 'Beginnt mit „{letter}“',
    'connect.found': 'Gefunden',
    'connect.answer': 'Eine Lösung',
    'connect.alsoRight': 'Auch richtig: {titles}',
    'connect.next': 'Nächste Stars',
    'loading.connect': 'Besetzungen werden geladen …',

    'home.ttt.title': 'Tic-Tac-Toe',
    'home.ttt.desc': '1 gegen 1: Nenne passende Filme und hol dir drei Felder in einer Reihe.',
    'home.ttt.score': 'Rot {red} : {blue} Blau',
    'loading.ttt': 'Das Brett wird gebaut …',
    'ttt.player0': 'Spieler 1',
    'ttt.player1': 'Spieler 2',
    'ttt.color0': 'Rot',
    'ttt.color1': 'Blau',
    'ttt.draws': 'Remis',
    'ttt.turn': '{player} ist dran',
    'ttt.turnHint': 'Wähle ein Feld und nenne einen Film.',
    'ttt.cellAsk': 'Film mit {actor}',
    'ttt.cellLabel': 'Feld {actor}, {crit}',
    'ttt.pass': 'Passen',
    'ttt.newGame': 'Neues Spiel',
    'ttt.correct': '{player} holt sich das Feld!',
    'ttt.wrong': '„{title}“ passt nicht. {player} ist dran.',
    'ttt.passed': '{player} ist dran.',
    'ttt.win': '{player} gewinnt!',
    'ttt.winText': 'Drei Felder in einer Reihe.',
    'ttt.draw': 'Unentschieden',
    'ttt.drawText': 'Das Brett ist voll und keiner hat drei in einer Reihe.',
    'ttt.viewBoard': 'Brett ansehen',
    'ttt.example': 'z. B.',
    'ttt.rules': 'Titel zählen auf Deutsch, Englisch oder im Original. „The“, „Der“, „Die“ am Anfang zählen nicht. Jeder Film nur einmal. Falsche Antwort: der andere ist dran. Star antippen zum Tauschen, solange seine Zeile leer ist.',
    'ttt.noBoard': 'Mit diesen Daten lässt sich kein Brett bauen. Lade zuerst die echten Filmdaten (npm run fetch-data und fetch-credits).',
    'ttt.confirmTitle': 'Neues Spiel?',
    'ttt.confirmText': 'Das laufende Spiel wird abgebrochen und zählt nicht.',
    'ttt.confirmYes': 'Neues Brett',
    'ttt.confirmNo': 'Weiterspielen',
    'ttt.l.genre': 'Genre',
    'ttt.l.year': 'Erschienen',
    'ttt.l.start': 'Titel beginnt mit',
    'ttt.l.letters': 'Titel enthält',
    'ttt.l.title': 'Titel',
    'ttt.l.score': 'Bewertung',
    'ttt.l.box': 'Einspiel',
    'ttt.l.rated': 'Freigabe',
    'ttt.l.director': 'Regie',
    'ttt.l.costar': 'Auch dabei',
    'ttt.v.from': 'ab {n}',
    'ttt.v.to': 'bis {n}',
    'ttt.v.under': 'unter {n}',
    'ttt.v.or': 'oder',
    'ttt.v.oneWord': 'Ein Wort',
    'ttt.v.digit': 'Mit Zahl',
    'ttt.v.boxOver': 'über {n} Mio. $',
    'ttt.v.boxUnder': 'unter {n} Mio. $',
    'ttt.swapLabel': '{actor} tauschen',
    'ttt.swapTitle': 'Star tauschen',
    'ttt.swapSub': 'Wähle einen anderen Star für diese Zeile.',
    'ttt.swapSearch': 'Star suchen …',
    'ttt.swapCount': { one: '{count} passender Film', other: '{count} passende Filme' },
    'ttt.swapped': '{actor} ersetzt {old}.',

    'game.hintIn': 'Hinweis in {count}',
    'game.hint': 'Hinweis',
    'game.noHints': 'Keine Hinweise',
    'game.giveUp': 'Aufgeben',
    'guess.counter': 'Versuch <b>{current}</b> von {max}',

    'stats.rounds': 'Runden',
    'stats.wins': 'Siege',
    'stats.streak': 'Serie',

    'search.movie': 'Film suchen …',
    'search.actor': 'Schauspieler suchen …',
    'search.label': 'Suche',
    'search.none': 'Keine Treffer',
    'search.results': { one: '{count} Treffer', other: '{count} Treffer' },

    'tile.year': 'Jahr',
    'tile.boxOffice': 'Einnahmen',
    'tile.rated': 'Freigabe',
    'tile.score': 'Score',
    'tile.studio': 'Studio',
    'tile.birthYear': 'Geboren',
    'tile.nationality': 'Herkunft',
    'tile.gender': 'Geschlecht',
    'tile.debut': 'Debüt',
    'tile.movies': 'Filme',
    'tile.higher': 'gesuchter Wert ist höher',
    'tile.lower': 'gesuchter Wert ist niedriger',
    'people.director': 'Regie',
    'people.lead': 'Hauptrolle',
    'people.cast': 'Nebenrollen',
    'gender.f': 'Weiblich',
    'gender.m': 'Männlich',
    'gender.x': 'Divers',

    'hint.title': 'Hinweis wählen',
    'hint.remaining': { one: 'Noch {count} Hinweis', other: 'Noch {count} Hinweise' },
    'hint.keep': 'Weiter raten',
    'hint.close': 'Schließen',
    'hint.tags.name': 'Plot-Tags',
    'hint.tags.desc': 'Thematische Stichworte',
    'hint.tagline.name': 'Tagline',
    'hint.tagline.desc': 'Der Werbespruch des Films',
    'hint.cast.name': 'Besetzung',
    'hint.cast.desc': 'Ein Hauptdarsteller',
    'hint.film.name': 'Bekannt aus',
    'hint.film.desc': 'Ein bekannter Film',
    'hint.decade.name': 'Jahrzehnt',
    'hint.decade.desc': 'Geburtsjahr-Dekade',
    'hint.nationality.name': 'Herkunft',
    'hint.nationality.desc': 'Die Nationalität',
    'hint.decadeValue': 'Geboren in den {decade}ern',
    'hint.none': 'Keine Angabe',

    'reveal.movie': 'Gesucht war',
    'reveal.actor': 'Gesucht war',
    'result.win': 'Richtig!',
    'result.lose': 'Leider nicht',
    'result.gaveUp': 'Aufgegeben',
    'result.inGuesses': { one: 'Gelöst mit {count} Versuch.', other: 'Gelöst mit {count} Versuchen.' },
    'result.used': { one: '{count} Versuch gebraucht.', other: '{count} Versuche gebraucht.' },
    'result.share': 'Ergebnis teilen',
    'result.copied': 'In die Zwischenablage kopiert',
    'result.copyFailed': 'Kopieren nicht möglich',
    'result.nextMovie': 'Nächster Film',
    'result.nextActor': 'Nächster Star',
    'result.viewBoard': 'Tipps ansehen',
    'result.streak': 'Serie: {count}',

    'hl.question': 'Höher oder niedriger?',
    'hl.compare': 'Verglichen wird',
    'hl.metric.boxOffice': 'Einspielergebnis',
    'hl.metric.score': 'Score',
    'hl.metric.year': 'Erscheinungsjahr',
    'hl.higher': 'Höher',
    'hl.lower': 'Niedriger',
    'hl.streak': 'Serie',
    'hl.highscore': 'Rekord',
    'hl.hidden': 'Verdeckter Wert',
    'hl.gameOver': 'Game Over',
    'hl.score': { one: 'Du hast {count} Punkt geschafft.', other: 'Du hast {count} Punkte geschafft.' },
    'hl.newRecord': 'Neuer Rekord für dieses Paket!',
    'hl.record': 'Rekord für dieses Paket: {count}',
    'hl.again': 'Nochmal spielen',
    'hl.notEnough': 'Zu wenige Filme mit Daten in diesem Paket.',

    'packs.title': 'Pakete wählen',
    'packs.subtitle': 'Tippe ein Paket an oder kombiniere mehrere mit dem Haken.',
    'packs.count.movie': { one: '{count} Film', other: '{count} Filme' },
    'packs.count.actor': { one: '{count} Star', other: '{count} Stars' },
    'packs.tooSmall': 'Zu wenige Einträge',
    'packs.start': { one: 'Start ({count} Paket)', other: 'Start ({count} Pakete)' },
    'packs.back': 'Zurück zum Spiel',
    'packs.toggle': '{name} für die Kombination auswählen',
    'packs.active': 'Pakete: {names}',

    'loading.packs': 'Pakete werden geladen …',
    'loading.movies': 'Filme werden geladen …',
    'loading.actors': 'Stars werden geladen …',
    'loading.title': 'Gleich geht’s los',
    'loading.error': 'Die Daten konnten nicht geladen werden.',
    'loading.retry': 'Erneut versuchen',

    'settings.title': 'Einstellungen',
    'settings.language': 'Sprache',
    'settings.display': 'Darstellung',
    'settings.reduceMotion': 'Animationen reduzieren',
    'settings.reduceMotionDesc': 'Weniger Bewegung beim Aufdecken',
    'settings.ice': 'Eis-Effekt auf den Postern',
    'settings.iceDesc': 'Falsche Tipps sind vereist',
    'settings.packs': 'Pakete',
    'settings.packsDesc': 'Standardpakete für alle Spiele',
    'settings.packsMovie': 'Filme',
    'settings.packsActor': 'Wer bin ich?',
    'settings.stats': 'Statistiken',
    'settings.reset': 'Statistiken zurücksetzen',
    'settings.resetTitle': 'Wirklich zurücksetzen?',
    'settings.resetText': 'Runden, Siege, Serien, Highscores und die Liste gespielter Filme werden gelöscht.',
    'settings.resetYes': 'Ja, zurücksetzen',
    'settings.resetNo': 'Abbrechen',
    'settings.resetDone': 'Statistiken zurückgesetzt',
    'lang.de': 'Deutsch',
    'lang.en': 'English',

    'packs.all.name': 'Alle Filme',
    'packs.all.desc': 'Die komplette Sammlung',
    'packs.top500.name': 'Top 500 (TMDB)',
    'packs.top500.desc': 'Die bestbewerteten Filme auf TMDB',
    'packs.top500imdb.name': 'Top 500',
    'packs.top500imdb.desc': 'Bestbewertet laut TMDB und IMDb',
    'packs.blockbusters.name': 'Kassenschlager',
    'packs.blockbusters.desc': 'Beliebteste Filme nach Einspielergebnis',
    'packs.action.name': 'Action',
    'packs.action.desc': 'Explosionen, Verfolgungsjagden, Helden',
    'packs.romcom.name': 'Rom-Coms',
    'packs.romcom.desc': 'Romantik trifft Komödie',
    'packs.thriller.name': 'Thriller',
    'packs.thriller.desc': 'Spannung bis zur letzten Minute',
    'packs.horror.name': 'Horror',
    'packs.horror.desc': 'Nichts für schwache Nerven',
    'packs.scifi.name': 'Sci-Fi',
    'packs.scifi.desc': 'Weltraum, Zukunft, Technik',
    'packs.family.name': 'Animation & Familie',
    'packs.family.desc': 'Für Groß und Klein',
    'packs.comedy.name': 'Komödien',
    'packs.comedy.desc': 'Zum Lachen',
    'packs.drama.name': 'Drama',
    'packs.drama.desc': 'Große Gefühle',
    'packs.classics.name': 'Klassiker',
    'packs.classics.desc': 'Filme vor 1990',
    'packs.2000s.name': '2000er',
    'packs.2000s.desc': 'Filme von 2000 bis 2009',
    'packs.2010s.name': '2010er',
    'packs.2010s.desc': 'Filme von 2010 bis 2019',
    'packs.2020s.name': '2020er',
    'packs.2020s.desc': 'Filme ab 2020',
    'packs.actors-top150.name': 'Top 150 Stars',
    'packs.actors-top150.desc': 'Die populärsten Schauspieler',
    'packs.actors-legends.name': 'Hollywood-Legenden',
    'packs.actors-legends.desc': 'Geboren vor 1960',
    'packs.actors-current.name': 'Aktuelle Stars',
    'packs.actors-current.desc': 'Geboren nach 1980',
    'packs.actors-all.name': 'Alle Schauspieler',
    'packs.actors-all.desc': 'Die komplette Sammlung',
  },

  en: {
    'app.title': 'CineGuess',
    'app.tagline': 'Six movie games. Endless rounds.',
    'nav.back': 'Back to home',
    'nav.settings': 'Open settings',
    'nav.packs': 'Change packs',
    'footer.tmdb': 'This product uses the TMDB API but is not endorsed or certified by TMDB.',
    'footer.seed': 'Demo data active. For all movies: npm run fetch-data',

    'home.movie.title': 'Guess the Movie',
    'home.movie.desc': 'Find the secret movie in 10 guesses.',
    'home.hl.title': 'Higher or Lower',
    'home.hl.desc': 'More or less? Box office, score and year.',
    'home.actor.title': 'Who am I?',
    'home.actor.desc': 'Guess the secret star from the clues.',
    'actor.films': 'Appears in',
    'home.streak': { one: '{count} win in a row', other: '{count} wins in a row' },
    'home.noStreak': 'No streak yet',
    'home.highscore': 'Best: {count}',

    'home.stills.title': 'Movie Stills',
    'home.stills.desc': 'Name the movie from up to 8 stills.',
    'stills.counter': 'Still <b>{current}</b> of {max}',
    'stills.skip': 'Skip',
    'stills.frame': 'Still {n}',
    'stills.locked': 'Still {n} locked',
    'stills.alt': 'Still {n} of the secret movie',
    'stills.skipped': 'Skipped',
    'stills.noData': 'This game needs movie stills from TMDB. Run "npm run fetch-stills" once.',
    'stills.notEnough': 'These packs have no movie with 8 stills. Choose other packs.',
    'stills.inStills': { one: 'Got it on still {count}.', other: 'Got it on still {count}.' },
    'loading.stills': 'Loading stills...',
    'home.connect.title': 'Connection',
    'home.connect.desc': 'Find a movie that all the shown stars are in.',
    'connect.level': 'Level',
    'connect.levelN': { one: '{count} star', other: '{count} stars' },
    'connect.ask': { one: 'Which movie is this star in?', other: 'Which movie are all {count} in?' },
    'connect.askTwo': 'Which movie are both in?',
    'connect.notEnough': 'These packs have no movie with {count} known stars. Choose other packs or a lower level.',
    'connect.hint.year': 'Release year',
    'connect.hint.genre': 'Genre',
    'connect.hint.director': 'Director',
    'connect.hint.letter': 'Title',
    'connect.letterValue': 'Starts with "{letter}"',
    'connect.found': 'Found',
    'connect.answer': 'One answer',
    'connect.alsoRight': 'Also right: {titles}',
    'connect.next': 'Next stars',
    'loading.connect': 'Loading casts...',

    'home.ttt.title': 'Tic-Tac-Toe',
    'home.ttt.desc': '1 vs 1: Name matching movies and claim three squares in a row.',
    'home.ttt.score': 'Red {red} : {blue} Blue',
    'loading.ttt': 'Building the board...',
    'ttt.player0': 'Player 1',
    'ttt.player1': 'Player 2',
    'ttt.color0': 'Red',
    'ttt.color1': 'Blue',
    'ttt.draws': 'Draws',
    'ttt.turn': "{player}'s turn",
    'ttt.turnHint': 'Pick a square and name a movie.',
    'ttt.cellAsk': 'Movie with {actor}',
    'ttt.cellLabel': 'Square {actor}, {crit}',
    'ttt.pass': 'Pass',
    'ttt.newGame': 'New game',
    'ttt.correct': '{player} claims the square!',
    'ttt.wrong': '"{title}" does not fit. {player} is up.',
    'ttt.passed': '{player} is up.',
    'ttt.win': '{player} wins!',
    'ttt.winText': 'Three squares in a row.',
    'ttt.draw': 'Draw',
    'ttt.drawText': 'The board is full and nobody has three in a row.',
    'ttt.viewBoard': 'View board',
    'ttt.example': 'e.g.',
    'ttt.rules': 'Titles count in English, German or the original. A leading "The" does not count. Each movie only once. Wrong answer: the other player is up. Tap a star to swap them while their row is empty.',
    'ttt.noBoard': 'No board can be built from this data. Load the real movie data first (npm run fetch-data and fetch-credits).',
    'ttt.confirmTitle': 'New game?',
    'ttt.confirmText': 'The current game ends and will not count.',
    'ttt.confirmYes': 'New board',
    'ttt.confirmNo': 'Keep playing',
    'ttt.l.genre': 'Genre',
    'ttt.l.year': 'Released',
    'ttt.l.start': 'Title starts with',
    'ttt.l.letters': 'Title contains',
    'ttt.l.title': 'Title',
    'ttt.l.score': 'Score',
    'ttt.l.box': 'Box office',
    'ttt.l.rated': 'Rated',
    'ttt.l.director': 'Director',
    'ttt.l.costar': 'Also starring',
    'ttt.v.from': 'from {n}',
    'ttt.v.to': 'up to {n}',
    'ttt.v.under': 'under {n}',
    'ttt.v.or': 'or',
    'ttt.v.oneWord': 'One word',
    'ttt.v.digit': 'Has a number',
    'ttt.v.boxOver': 'over ${n} million',
    'ttt.v.boxUnder': 'under ${n} million',
    'ttt.swapLabel': 'Swap {actor}',
    'ttt.swapTitle': 'Swap star',
    'ttt.swapSub': 'Pick another star for this row.',
    'ttt.swapSearch': 'Search for a star...',
    'ttt.swapCount': { one: '{count} matching movie', other: '{count} matching movies' },
    'ttt.swapped': '{actor} replaces {old}.',

    'game.hintIn': 'Hint in {count}',
    'game.hint': 'Hint',
    'game.noHints': 'No hints',
    'game.giveUp': 'Give up',
    'guess.counter': 'Guess <b>{current}</b> of {max}',

    'stats.rounds': 'Rounds',
    'stats.wins': 'Wins',
    'stats.streak': 'Streak',

    'search.movie': 'Search for a movie...',
    'search.actor': 'Search for an actor...',
    'search.label': 'Search',
    'search.none': 'No results',
    'search.results': { one: '{count} result', other: '{count} results' },

    'tile.year': 'Year',
    'tile.boxOffice': 'Box office',
    'tile.rated': 'Rated',
    'tile.score': 'Score',
    'tile.studio': 'Studio',
    'tile.birthYear': 'Born',
    'tile.nationality': 'Nationality',
    'tile.gender': 'Gender',
    'tile.debut': 'Debut',
    'tile.movies': 'Movies',
    'tile.higher': 'target is higher',
    'tile.lower': 'target is lower',
    'people.director': 'Director',
    'people.lead': 'Lead actor',
    'people.cast': 'Supporting cast',
    'gender.f': 'Female',
    'gender.m': 'Male',
    'gender.x': 'Non-binary',

    'hint.title': 'Choose a hint',
    'hint.remaining': { one: '{count} use remaining', other: '{count} uses remaining' },
    'hint.keep': 'Keep guessing',
    'hint.close': 'Close',
    'hint.tags.name': 'Plot tags',
    'hint.tags.desc': 'Thematic keywords',
    'hint.tagline.name': 'Tagline',
    'hint.tagline.desc': "The film's tagline",
    'hint.cast.name': 'Cast',
    'hint.cast.desc': 'A key cast member',
    'hint.film.name': 'Known for',
    'hint.film.desc': 'A well-known movie',
    'hint.decade.name': 'Decade',
    'hint.decade.desc': 'Decade of birth',
    'hint.nationality.name': 'Nationality',
    'hint.nationality.desc': 'Where they are from',
    'hint.decadeValue': 'Born in the {decade}s',
    'hint.none': 'Not available',

    'reveal.movie': 'The movie was',
    'reveal.actor': 'The star was',
    'result.win': 'You got it!',
    'result.lose': 'Not this time',
    'result.gaveUp': 'Given up',
    'result.inGuesses': { one: 'Solved in {count} guess.', other: 'Solved in {count} guesses.' },
    'result.used': { one: '{count} guess used.', other: '{count} guesses used.' },
    'result.share': 'Share result',
    'result.copied': 'Copied to clipboard',
    'result.copyFailed': 'Could not copy',
    'result.nextMovie': 'Next movie',
    'result.nextActor': 'Next star',
    'result.viewBoard': 'View guesses',
    'result.streak': 'Streak: {count}',

    'hl.question': 'Higher or lower?',
    'hl.compare': 'Comparing',
    'hl.metric.boxOffice': 'Box office',
    'hl.metric.score': 'Score',
    'hl.metric.year': 'Release year',
    'hl.higher': 'Higher',
    'hl.lower': 'Lower',
    'hl.streak': 'Streak',
    'hl.highscore': 'Best',
    'hl.hidden': 'Hidden value',
    'hl.gameOver': 'Game over',
    'hl.score': { one: 'You scored {count} point.', other: 'You scored {count} points.' },
    'hl.newRecord': 'New record for this pack!',
    'hl.record': 'Record for this pack: {count}',
    'hl.again': 'Play again',
    'hl.notEnough': 'Not enough movies with data in this pack.',

    'packs.title': 'Choose packs',
    'packs.subtitle': 'Tap a pack to start, or combine several with the check mark.',
    'packs.count.movie': { one: '{count} movie', other: '{count} movies' },
    'packs.count.actor': { one: '{count} star', other: '{count} stars' },
    'packs.tooSmall': 'Too few entries',
    'packs.start': { one: 'Start ({count} pack)', other: 'Start ({count} packs)' },
    'packs.back': 'Back to game',
    'packs.toggle': 'Select {name} for a combination',
    'packs.active': 'Packs: {names}',

    'loading.packs': 'Loading packs...',
    'loading.movies': 'Loading movies...',
    'loading.actors': 'Loading stars...',
    'loading.title': 'Almost there',
    'loading.error': 'The data could not be loaded.',
    'loading.retry': 'Try again',

    'settings.title': 'Settings',
    'settings.language': 'Language',
    'settings.display': 'Display',
    'settings.reduceMotion': 'Reduce animations',
    'settings.reduceMotionDesc': 'Less motion when revealing',
    'settings.ice': 'Ice effect on posters',
    'settings.iceDesc': 'Wrong guesses are frozen',
    'settings.packs': 'Packs',
    'settings.packsDesc': 'Default packs for all games',
    'settings.packsMovie': 'Movies',
    'settings.packsActor': 'Who am I?',
    'settings.stats': 'Statistics',
    'settings.reset': 'Reset statistics',
    'settings.resetTitle': 'Reset everything?',
    'settings.resetText': 'Rounds, wins, streaks, high scores and the list of played movies will be deleted.',
    'settings.resetYes': 'Yes, reset',
    'settings.resetNo': 'Cancel',
    'settings.resetDone': 'Statistics reset',
    'lang.de': 'Deutsch',
    'lang.en': 'English',

    'packs.all.name': 'All movies',
    'packs.all.desc': 'The complete collection',
    'packs.top500.name': 'Top 500 (TMDB)',
    'packs.top500.desc': 'The highest rated movies on TMDB',
    'packs.top500imdb.name': 'Top 500',
    'packs.top500imdb.desc': 'Highest rated on TMDB and IMDb',
    'packs.blockbusters.name': 'Blockbusters',
    'packs.blockbusters.desc': 'Most popular movies by box office',
    'packs.action.name': 'Action',
    'packs.action.desc': 'Explosions, chases, heroes',
    'packs.romcom.name': 'Rom-coms',
    'packs.romcom.desc': 'Romance meets comedy',
    'packs.thriller.name': 'Thriller',
    'packs.thriller.desc': 'Suspense until the last minute',
    'packs.horror.name': 'Horror',
    'packs.horror.desc': 'Not for the faint of heart',
    'packs.scifi.name': 'Sci-fi',
    'packs.scifi.desc': 'Space, future, technology',
    'packs.family.name': 'Animation & family',
    'packs.family.desc': 'For all ages',
    'packs.comedy.name': 'Comedy',
    'packs.comedy.desc': 'For a good laugh',
    'packs.drama.name': 'Drama',
    'packs.drama.desc': 'Big emotions',
    'packs.classics.name': 'Classics',
    'packs.classics.desc': 'Movies before 1990',
    'packs.2000s.name': '2000s',
    'packs.2000s.desc': 'Movies from 2000 to 2009',
    'packs.2010s.name': '2010s',
    'packs.2010s.desc': 'Movies from 2010 to 2019',
    'packs.2020s.name': '2020s',
    'packs.2020s.desc': 'Movies from 2020 on',
    'packs.actors-top150.name': 'Top 150 stars',
    'packs.actors-top150.desc': 'The most popular actors',
    'packs.actors-legends.name': 'Hollywood legends',
    'packs.actors-legends.desc': 'Born before 1960',
    'packs.actors-current.name': 'Current stars',
    'packs.actors-current.desc': 'Born after 1980',
    'packs.actors-all.name': 'All actors',
    'packs.actors-all.desc': 'The complete collection',
  },
};

let current = detectLanguage();

/** Erstbesuch: aus navigator.language ableiten (de* → Deutsch, sonst Englisch). */
function detectLanguage() {
  const saved = readString(KEYS.lang);
  if (LANGS.includes(saved)) return saved;
  const nav = (typeof navigator !== 'undefined' && navigator.language) || 'en';
  return nav.toLowerCase().startsWith('de') ? 'de' : 'en';
}

/** Aktuelle Sprache ("de" | "en"). */
export function getLang() {
  return current;
}

/** Gibt es diesen Schlüssel? (für Tests) */
export function hasKey(key, lang = current) {
  return key in STRINGS[lang];
}

/** Alle Schlüssel einer Sprache (für Tests). */
export function keys(lang) {
  return Object.keys(STRINGS[lang]);
}

/**
 * Übersetzt einen Schlüssel.
 * @param {string} key
 * @param {Record<string, any>} [params] Platzhalter; `count` wählt die Pluralform.
 */
export function t(key, params = {}) {
  let entry = STRINGS[current][key] ?? STRINGS.en[key];
  if (entry == null) {
    if (typeof console !== 'undefined') console.warn(`[i18n] missing key: ${key}`);
    return key;
  }
  if (typeof entry === 'object') {
    const form = new Intl.PluralRules(current === 'de' ? 'de-AT' : 'en-US').select(params.count ?? 0);
    entry = entry[form] ?? entry.other;
  }
  return entry.replace(/\{(\w+)\}/g, (_, name) => (params[name] ?? `{${name}}`).toString());
}

/**
 * Wählt aus einem { de, en }-Objekt den passenden Text (Fallback Englisch).
 * Strings werden unverändert durchgereicht.
 */
export function localized(value) {
  if (value == null) return '';
  if (typeof value === 'string' || Array.isArray(value)) return value;
  const v = value[current];
  const empty = v == null || v === '' || (Array.isArray(v) && !v.length);
  return empty ? value.en ?? '' : v;
}

/**
 * Überträgt Übersetzungen auf statisches HTML:
 *   data-i18n="key"             → textContent
 *   data-i18n-attr="attr:key;…" → Attribute (z. B. aria-label, placeholder)
 */
export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });
}

/** Stellt die Sprache um, ohne Neuladen. Laufende Spiele bleiben erhalten. */
export function setLanguage(lang) {
  if (!LANGS.includes(lang)) return;
  current = lang;
  writeString(KEYS.lang, lang);
  document.documentElement.lang = lang;
  applyI18n(document);
  window.dispatchEvent(new CustomEvent('languagechange', { detail: { lang } }));
}

/** Initialisierung beim Start. */
export function initI18n() {
  document.documentElement.lang = current;
  applyI18n(document);
}
