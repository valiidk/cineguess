/**
 * Quelle der Demo-Daten (ohne API-Key). Werte sind gerundete Näherungen,
 * Bilder fehlen absichtlich (die App zeigt dann Platzhalter).
 * `npm run build-seed` schreibt daraus public/data/seed-*.json.
 */
const P = (name) => ({ name, photoUrl: null });
const S = (name) => ({ name, logoUrl: null });

// [id, en, de, original, year, genres, boxOffice, rated, score, votes, studio, director, cast[5], tagline, keywords]
const MOVIES = [
  [155, 'The Dark Knight', 'The Dark Knight', null, 2008, [18, 28, 80, 53], 1004558444, 'PG-13', 85, 33500, 'Warner Bros. Pictures', 'Christopher Nolan', ['Christian Bale', 'Heath Ledger', 'Aaron Eckhart', 'Michael Caine', 'Gary Oldman'], 'Why So Serious?', ['joker', 'gotham city', 'vigilante', 'chaos', 'district attorney']],
  [76341, 'Mad Max: Fury Road', 'Mad Max: Fury Road', null, 2015, [28, 12, 878], 378858340, 'R', 76, 23000, 'Warner Bros. Pictures', 'George Miller', ['Tom Hardy', 'Charlize Theron', 'Nicholas Hoult', 'Hugh Keays-Byrne', 'Rosie Huntington-Whiteley'], 'What a Lovely Day.', ['post-apocalyptic future', 'desert', 'chase', 'survival', 'cult']],
  [562, 'Die Hard', 'Stirb langsam', null, 1988, [28, 53], 140767956, 'R', 78, 11500, '20th Century Fox', 'John McTiernan', ['Bruce Willis', 'Alan Rickman', 'Bonnie Bedelia', 'Reginald VelJohnson', 'Alexander Godunov'], 'Forty storeys of sheer adventure!', ['skyscraper', 'hostage', 'christmas party', 'terrorist', 'police officer']],
  [245891, 'John Wick', 'John Wick', null, 2014, [28, 53], 86000000, 'R', 74, 19500, 'Summit Entertainment', 'Chad Stahelski', ['Keanu Reeves', 'Michael Nyqvist', 'Alfie Allen', 'Willem Dafoe', 'Ian McShane'], "Don't set him off.", ['hitman', 'revenge', 'dog', 'russian mafia', 'assassin']],
  [353081, 'Mission: Impossible - Fallout', 'Mission: Impossible - Fallout', null, 2018, [28, 12, 53], 791657398, 'PG-13', 74, 9000, 'Paramount Pictures', 'Christopher McQuarrie', ['Tom Cruise', 'Henry Cavill', 'Ving Rhames', 'Simon Pegg', 'Rebecca Ferguson'], 'Some missions are not a choice.', ['secret agent', 'plutonium', 'helicopter chase', 'betrayal', 'paris']],
  [98, 'Gladiator', 'Gladiator', null, 2000, [28, 18, 12], 465516248, 'R', 82, 19000, 'DreamWorks Pictures', 'Ridley Scott', ['Russell Crowe', 'Joaquin Phoenix', 'Connie Nielsen', 'Oliver Reed', 'Richard Harris'], 'A Hero Will Rise.', ['roman empire', 'gladiator', 'arena', 'revenge', 'emperor']],
  [603, 'The Matrix', 'Matrix', null, 1999, [28, 878], 463517383, 'R', 82, 26000, 'Warner Bros. Pictures', 'Lana Wachowski', ['Keanu Reeves', 'Laurence Fishburne', 'Carrie-Anne Moss', 'Hugo Weaving', 'Joe Pantoliano'], 'Welcome to the Real World.', ['simulated reality', 'hacker', 'artificial intelligence', 'dystopia', 'chosen one']],
  [27205, 'Inception', 'Inception', null, 2010, [28, 878, 12], 839030630, 'PG-13', 84, 37000, 'Warner Bros. Pictures', 'Christopher Nolan', ['Leonardo DiCaprio', 'Joseph Gordon-Levitt', 'Ken Watanabe', 'Tom Hardy', 'Michael Caine'], 'Your mind is the scene of the crime.', ['dream', 'subconscious', 'heist', 'architecture', 'spinning top']],
  [361743, 'Top Gun: Maverick', 'Top Gun: Maverick', null, 2022, [28, 18], 1488732821, 'PG-13', 82, 9500, 'Paramount Pictures', 'Joseph Kosinski', ['Tom Cruise', 'Miles Teller', 'Jennifer Connelly', 'Jon Hamm', 'Glen Powell'], 'Feel the need... The need for speed.', ['fighter pilot', 'navy', 'aerial combat', 'mentor', 'mission']],
  [280, 'Terminator 2: Judgment Day', 'Terminator 2 – Tag der Abrechnung', null, 1991, [28, 53, 878], 520881154, 'R', 81, 13000, 'Carolco Pictures', 'James Cameron', ['Arnold Schwarzenegger', 'Linda Hamilton', 'Edward Furlong', 'Robert Patrick', 'Earl Boen'], "It's nothing personal.", ['cyborg', 'time travel', 'apocalypse', 'shapeshifter', 'protector']],
  [949, 'Heat', 'Heat', null, 1995, [80, 18, 28, 53], 187436818, 'R', 79, 7500, 'Warner Bros. Pictures', 'Michael Mann', ['Al Pacino', 'Robert De Niro', 'Val Kilmer', 'Jon Voight', 'Tom Sizemore'], 'A Los Angeles Crime Saga.', ['bank robbery', 'detective', 'los angeles', 'heist', 'obsession']],
  [807, 'Se7en', 'Sieben', null, 1995, [80, 9648, 53], 327311859, 'R', 84, 21000, 'New Line Cinema', 'David Fincher', ['Brad Pitt', 'Morgan Freeman', 'Gwyneth Paltrow', 'Kevin Spacey', 'R. Lee Ermey'], 'Seven deadly sins. Seven ways to die.', ['serial killer', 'detective', 'seven deadly sins', 'rain', 'investigation']],
  [274, 'The Silence of the Lambs', 'Das Schweigen der Lämmer', null, 1991, [80, 18, 53], 272742922, 'R', 83, 16500, 'Orion Pictures', 'Jonathan Demme', ['Jodie Foster', 'Anthony Hopkins', 'Scott Glenn', 'Ted Levine', 'Anthony Heald'], 'To enter the mind of a killer she must challenge the mind of a madman.', ['fbi', 'cannibal', 'serial killer', 'psychiatrist', 'prison']],
  [210577, 'Gone Girl', 'Gone Girl – Das perfekte Opfer', null, 2014, [9648, 53, 18], 369330363, 'R', 79, 19000, '20th Century Fox', 'David Fincher', ['Ben Affleck', 'Rosamund Pike', 'Neil Patrick Harris', 'Tyler Perry', 'Carrie Coon'], "You don't know what you've got 'til it's...", ['missing person', 'marriage', 'media circus', 'manipulation', 'investigation']],
  [496243, 'Parasite', 'Parasite', '기생충', 2019, [35, 53, 18], 257591776, 'R', 85, 19000, 'Barunson E&A', 'Bong Joon-ho', ['Song Kang-ho', 'Lee Sun-kyun', 'Cho Yeo-jeong', 'Choi Woo-shik', 'Park So-dam'], 'Act like you own the place.', ['class differences', 'con artist', 'basement', 'rich family', 'seoul']],
  [11324, 'Shutter Island', 'Shutter Island', null, 2010, [18, 53, 9648], 294804195, 'R', 82, 24000, 'Paramount Pictures', 'Martin Scorsese', ['Leonardo DiCaprio', 'Mark Ruffalo', 'Ben Kingsley', 'Michelle Williams', 'Emily Mortimer'], 'Someone is missing.', ['psychiatric hospital', 'island', 'us marshal', 'hurricane', 'delusion']],
  [509, 'Notting Hill', 'Notting Hill', null, 1999, [10749, 35, 18], 363889678, 'PG-13', 72, 6200, 'Working Title Films', 'Roger Michell', ['Julia Roberts', 'Hugh Grant', 'Rhys Ifans', 'Emma Chambers', 'Tim McInnerny'], 'Can the most famous film star in the world fall for just an ordinary guy?', ['bookshop', 'london', 'movie star', 'paparazzi', 'love']],
  [639, 'When Harry Met Sally...', 'Harry und Sally', null, 1989, [35, 10749, 18], 92823600, 'R', 74, 4300, 'Castle Rock Entertainment', 'Rob Reiner', ['Billy Crystal', 'Meg Ryan', 'Carrie Fisher', 'Bruno Kirby', 'Steven Ford'], 'Can two friends sleep together and still love each other in the morning?', ['friendship', 'new york city', "new year's eve", 'road trip', 'love']],
  [455207, 'Crazy Rich Asians', 'Crazy Rich', null, 2018, [35, 10749, 18], 238532921, 'PG-13', 68, 3900, 'Warner Bros. Pictures', 'Jon M. Chu', ['Constance Wu', 'Henry Golding', 'Michelle Yeoh', 'Gemma Chan', 'Awkwafina'], 'Life is about to get crazy.', ['singapore', 'wedding', 'family', 'wealth', 'mother-in-law']],
  [114, 'Pretty Woman', 'Pretty Woman', null, 1990, [35, 10749], 463406268, 'R', 74, 7600, 'Touchstone Pictures', 'Garry Marshall', ['Julia Roberts', 'Richard Gere', 'Ralph Bellamy', 'Jason Alexander', 'Laura San Giacomo'], 'She walked off the street, into his life and stole his heart.', ['los angeles', 'businessman', 'shopping', 'opera', 'love']],
  [4951, '10 Things I Hate About You', '10 Dinge, die ich an dir hasse', null, 1999, [35, 10749, 18], 60413950, 'PG-13', 76, 7300, 'Touchstone Pictures', 'Gil Junger', ['Heath Ledger', 'Julia Stiles', 'Joseph Gordon-Levitt', 'Larisa Oleynik', 'David Krumholtz'], 'How do I loathe thee? Let me count the ways.', ['high school', 'sisters', 'prom', 'shakespeare', 'bet']],
  [18240, 'The Proposal', 'Selbst ist die Braut', null, 2009, [35, 10749, 18], 317375031, 'PG-13', 71, 6300, 'Touchstone Pictures', 'Anne Fletcher', ['Sandra Bullock', 'Ryan Reynolds', 'Mary Steenburgen', 'Craig T. Nelson', 'Betty White'], 'Here comes the bribe.', ['alaska', 'green card', 'fake marriage', 'boss', 'family']],
  [13, 'Forrest Gump', 'Forrest Gump', null, 1994, [35, 18, 10749], 677387716, 'PG-13', 85, 28000, 'Paramount Pictures', 'Robert Zemeckis', ['Tom Hanks', 'Robin Wright', 'Gary Sinise', 'Sally Field', 'Mykelti Williamson'], "The world will never be the same once you've seen it through the eyes of Forrest Gump.", ['vietnam war', 'running', 'shrimp', 'alabama', 'love']],
  [862, 'Toy Story', 'Toy Story', null, 1995, [16, 12, 10751, 35], 394436586, 'G', 80, 18500, 'Pixar', 'John Lasseter', ['Tom Hanks', 'Tim Allen', 'Don Rickles', 'Jim Varney', 'Wallace Shawn'], 'The adventure takes off!', ['toy', 'friendship', 'rivalry', 'cowboy', 'space ranger']],
  [12, 'Finding Nemo', 'Findet Nemo', null, 2003, [16, 10751], 940335536, 'G', 78, 19500, 'Pixar', 'Andrew Stanton', ['Albert Brooks', 'Ellen DeGeneres', 'Alexander Gould', 'Willem Dafoe', 'Brad Garrett'], 'There are 3.7 trillion fish in the ocean. They\'re looking for one.', ['ocean', 'father son relationship', 'clownfish', 'great barrier reef', 'sydney']],
];

export const movies = MOVIES.map(([id, en, de, orig, year, genres, boxOffice, rated, score, votes, studio, director, cast, tagline, keywords]) => ({
  id,
  title: { en, de },
  originalTitle: orig || en,
  year,
  genres,
  boxOffice,
  rated,
  score,
  votes,
  studio: S(studio),
  director: P(director),
  leadActor: P(cast[0]),
  supportingCast: cast.slice(1, 5).map(P),
  posterUrl: null,
  tagline: { en: tagline, de: '' },
  keywords: { en: keywords },
}));

// [id, name, gender, birthYear, country, debutYear, movieCount, knownGenres, topMovies [en, de?][], popularity]
const ACTORS = [
  [31, 'Tom Hanks', 'm', 1956, 'US', 1980, 95, [35, 18, 10749], [['Forrest Gump'], ['Toy Story'], ['Saving Private Ryan', 'Der Soldat James Ryan']], 60],
  [6384, 'Keanu Reeves', 'm', 1964, 'LB', 1985, 70, [28, 53, 878], [['The Matrix', 'Matrix'], ['John Wick'], ['Speed']], 55],
  [500, 'Tom Cruise', 'm', 1962, 'US', 1981, 55, [28, 12, 53], [['Top Gun: Maverick'], ['Mission: Impossible - Fallout'], ['Edge of Tomorrow']], 58],
  [6193, 'Leonardo DiCaprio', 'm', 1974, 'US', 1991, 40, [18, 53, 80], [['Inception'], ['Titanic'], ['Shutter Island']], 52],
  [1204, 'Julia Roberts', 'f', 1967, 'US', 1987, 60, [10749, 35, 18], [['Pretty Woman'], ['Notting Hill'], ['Erin Brockovich']], 40],
  [287, 'Brad Pitt', 'm', 1963, 'US', 1987, 75, [18, 53, 80], [['Fight Club'], ['Se7en', 'Sieben'], ['Inglourious Basterds']], 57],
  [192, 'Morgan Freeman', 'm', 1937, 'US', 1964, 110, [18, 80, 53], [['The Shawshank Redemption', 'Die Verurteilten'], ['Se7en', 'Sieben'], ['Million Dollar Baby']], 45],
  [4173, 'Anthony Hopkins', 'm', 1937, 'GB', 1968, 120, [18, 53, 36], [['The Silence of the Lambs', 'Das Schweigen der Lämmer'], ['The Father'], ['Thor']], 42],
  [1038, 'Jodie Foster', 'f', 1962, 'US', 1972, 50, [18, 53, 80], [['The Silence of the Lambs', 'Das Schweigen der Lämmer'], ['Taxi Driver'], ['Panic Room']], 30],
  [1810, 'Heath Ledger', 'm', 1979, 'AU', 1992, 22, [18, 10749, 28], [['The Dark Knight'], ['Brokeback Mountain'], ['10 Things I Hate About You', '10 Dinge, die ich an dir hasse']], 35],
  [2524, 'Tom Hardy', 'm', 1977, 'GB', 2001, 50, [28, 53, 18], [['Mad Max: Fury Road'], ['Inception'], ['Venom']], 48],
  [6885, 'Charlize Theron', 'f', 1975, 'ZA', 1995, 60, [28, 18, 53], [['Mad Max: Fury Road'], ['Monster'], ['Atomic Blonde']], 44],
  [24045, 'Joseph Gordon-Levitt', 'm', 1981, 'US', 1988, 50, [18, 35, 53], [['Inception'], ['10 Things I Hate About You', '10 Dinge, die ich an dir hasse'], ['(500) Days of Summer']], 28],
  [10859, 'Ryan Reynolds', 'm', 1976, 'CA', 1993, 65, [35, 28, 10749], [['Deadpool'], ['The Proposal', 'Selbst ist die Braut'], ['Free Guy']], 50],
  [18277, 'Sandra Bullock', 'f', 1964, 'US', 1987, 50, [35, 10749, 53], [['Gravity'], ['Speed'], ['The Proposal', 'Selbst ist die Braut']], 38],
  [3291, 'Hugh Grant', 'm', 1960, 'GB', 1982, 60, [10749, 35, 18], [['Notting Hill'], ['Love Actually', 'Tatsächlich... Liebe'], ['Four Weddings and a Funeral', 'Vier Hochzeiten und ein Todesfall']], 33],
  [5344, 'Meg Ryan', 'f', 1961, 'US', 1981, 40, [10749, 35, 18], [['When Harry Met Sally...', 'Harry und Sally'], ['Sleepless in Seattle', 'Schlaflos in Seattle'], ["You've Got Mail", 'e-m@il für Dich']], 25],
  [1158, 'Al Pacino', 'm', 1940, 'US', 1969, 60, [80, 18, 53], [['The Godfather', 'Der Pate'], ['Heat'], ['Scarface']], 41],
  [380, 'Robert De Niro', 'm', 1943, 'US', 1965, 120, [80, 18, 35], [['Taxi Driver'], ['Goodfellas', 'GoodFellas – Drei Jahrzehnte in der Mafia'], ['Heat']], 43],
  [1100, 'Arnold Schwarzenegger', 'm', 1947, 'AT', 1970, 55, [28, 878, 53], [['Terminator 2: Judgment Day', 'Terminator 2 – Tag der Abrechnung'], ['The Terminator', 'Terminator'], ['Predator']], 39],
  [934, 'Russell Crowe', 'm', 1964, 'NZ', 1990, 60, [18, 28, 80], [['Gladiator'], ['A Beautiful Mind', 'A Beautiful Mind – Genie und Wahnsinn'], ['L.A. Confidential']], 36],
  [1620, 'Michelle Yeoh', 'f', 1962, 'MY', 1984, 60, [28, 35, 12], [['Everything Everywhere All at Once'], ['Crouching Tiger, Hidden Dragon', 'Tiger and Dragon'], ['Crazy Rich Asians', 'Crazy Rich']], 34],
  [146750, 'Glen Powell', 'm', 1988, 'US', 2003, 35, [35, 28, 10749], [['Top Gun: Maverick'], ['Anyone but You', 'Wo die Lüge hinfällt'], ['Twisters']], 47],
  [996701, 'Miles Teller', 'm', 1987, 'US', 2010, 30, [18, 28, 53], [['Whiplash'], ['Top Gun: Maverick'], ['Divergent', 'Die Bestimmung – Divergent']], 29],
  [1625558, 'Awkwafina', 'f', 1988, 'US', 2014, 30, [35, 16, 18], [['Crazy Rich Asians', 'Crazy Rich'], ['The Farewell'], ['Shang-Chi and the Legend of the Ten Rings']], 24],
  [1695017, 'Henry Golding', 'm', 1987, 'MY', 2018, 15, [35, 10749, 28], [['Crazy Rich Asians', 'Crazy Rich'], ['A Simple Favor', 'Nur ein kleiner Gefallen'], ['Last Christmas']], 20],
  [3895, 'Michael Caine', 'm', 1933, 'GB', 1950, 160, [18, 80, 53], [['The Dark Knight'], ['The Prestige', 'Prestige – Die Meister der Magie'], ['Inception']], 31],
  [64, 'Gary Oldman', 'm', 1958, 'GB', 1982, 85, [18, 53, 80], [['The Dark Knight'], ['Léon: The Professional', 'Léon – Der Profi'], ['Darkest Hour', 'Die dunkelste Stunde']], 32],
  [62, 'Bruce Willis', 'm', 1955, 'DE', 1980, 100, [28, 53, 80], [['Die Hard', 'Stirb langsam'], ['Pulp Fiction'], ['The Sixth Sense']], 37],
  [4566, 'Alan Rickman', 'm', 1946, 'GB', 1978, 55, [18, 35, 14], [['Die Hard', 'Stirb langsam'], ["Harry Potter and the Philosopher's Stone", 'Harry Potter und der Stein der Weisen'], ['Love Actually', 'Tatsächlich... Liebe']], 27],
  [5293, 'Willem Dafoe', 'm', 1955, 'US', 1980, 120, [18, 53, 80], [['Platoon'], ['Spider-Man'], ['John Wick']], 35],
  [10882, 'Rosamund Pike', 'f', 1979, 'GB', 1998, 45, [18, 53, 10749], [['Gone Girl', 'Gone Girl – Das perfekte Opfer'], ['Pride & Prejudice', 'Stolz & Vorurteil'], ['I Care a Lot']], 30],
];

const dnEn = new Intl.DisplayNames(['en'], { type: 'region' });
const dnDe = new Intl.DisplayNames(['de'], { type: 'region' });

export const actors = ACTORS.map(([id, name, gender, birthYear, code, debutYear, movieCount, knownGenres, top, popularity]) => ({
  id,
  name,
  photoUrl: null,
  gender,
  birthYear,
  nationality: { code, en: dnEn.of(code), de: dnDe.of(code) },
  debutYear,
  movieCount,
  knownGenres,
  topMovies: top.map(([en, de]) => ({ en, de: de || en })),
  popularity,
}));

export const genres = {
  28: { en: 'Action', de: 'Action' },
  12: { en: 'Adventure', de: 'Abenteuer' },
  16: { en: 'Animation', de: 'Animation' },
  35: { en: 'Comedy', de: 'Komödie' },
  80: { en: 'Crime', de: 'Krimi' },
  99: { en: 'Documentary', de: 'Dokumentarfilm' },
  18: { en: 'Drama', de: 'Drama' },
  10751: { en: 'Family', de: 'Familie' },
  14: { en: 'Fantasy', de: 'Fantasy' },
  36: { en: 'History', de: 'Historie' },
  27: { en: 'Horror', de: 'Horror' },
  10402: { en: 'Music', de: 'Musik' },
  9648: { en: 'Mystery', de: 'Mystery' },
  10749: { en: 'Romance', de: 'Liebesfilm' },
  878: { en: 'Science Fiction', de: 'Science Fiction' },
  10770: { en: 'TV Movie', de: 'TV-Film' },
  53: { en: 'Thriller', de: 'Thriller' },
  10752: { en: 'War', de: 'Kriegsfilm' },
  37: { en: 'Western', de: 'Western' },
};
