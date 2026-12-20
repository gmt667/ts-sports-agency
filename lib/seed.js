import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

export const DEFAULT_ADMIN_USER = 'admin';
const LOCAL_ADMIN_PASS = 'TSAgency@2026'; // public on GitHub, so it only ever works on a local computer
const strong = (p) => (p && p.length >= 12 && p !== LOCAL_ADMIN_PASS ? p : null);

export const DEFAULT_SETTINGS = {
  site_name: 'TS Sports Agency',
  tagline: 'FIFA-licensed football agents · Malawi',
  hero_line1: 'Malawian talent.', hero_outline: 'World', hero_line2: 'stage.',
  hero_text: 'We represent Malawi’s footballers and open doors to the right clubs, at home and abroad, with contracts that protect the player.',
  about_intro: 'TS Sports Agency is a pioneering football agency for Malawi, led by two FIFA-licensed agents under the 2023 FIFA Football Agent Regulations.',
  about_story: 'TS Sports Agency represents footballers in Malawi and works to connect them with clubs at home and abroad.\n\nTalented players in Malawi often have no one in their corner when clubs come calling. We exist to be that person: licensed, accountable and focused on the player’s long-term career rather than a quick deal.',
  motto: 'Protect the player. Get the contract right. Open the right door at the right time.',
  phone_1: '+265 881 618 041', phone_2: '+265 999 515 212', phone_3: '+265 888 58 58 91', whatsapp: '+265 881 618 041',
  email: 'info@clarkesattorneys.mw',
  address: 'Post Office Box X273\nLilongwe, Malawi',
  facebook: 'https://web.facebook.com/profile.php?id=61571778691574', x: '', instagram: '', tiktok: '', youtube: '',
  logo: 'assets/img/logo-crest.png', hero_home: 'assets/img/hero-home.jpg', hero_about: 'assets/img/hero-about.jpg', hero_players: 'assets/img/hero-players.jpg',
  default_password: '1', people_word: 'Clients', agents_line: '',
  stat_scouts: '1', stat_scouts_label: 'Chief scout nationwide',
  fifa_title: 'Licensed and regulated',
  fifa_text: 'Our agents hold licences under the FIFA Football Agent Regulations (2023). Every player we represent signs a written representation agreement setting out exactly what we do for them.',
  principles: 'Protect the player | The player’s interests come first in every conversation, every clause and every decision.\nGet the contract right | Pay, bonuses, release clauses and payment terms negotiated carefully and checked before anything is signed.\nThe right club, the right time | A move should fit the player’s stage of development, not just the first offer on the table.',
  steps: 'Scouting | Our chief scout identifies and follows promising players across Malawi.\nAgreement | We sign a written representation agreement in line with FIFA regulations.\nOpportunities | We introduce the player to clubs and arrange trials.\nNegotiation | We negotiate the contract terms and check every clause.\nOngoing support | We stay involved, handling club relations and communication.',
};

const DDL = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY, username TEXT UNIQUE NOT NULL, name TEXT, password_hash TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now(), last_login TIMESTAMPTZ)`,
  `CREATE TABLE IF NOT EXISTS team (id SERIAL PRIMARY KEY, name TEXT NOT NULL, role TEXT, bio TEXT, photo TEXT, sort INTEGER DEFAULT 0, visible INTEGER DEFAULT 1, x_name TEXT, x_url TEXT, facebook_url TEXT, instagram_url TEXT)`,
  `CREATE TABLE IF NOT EXISTS players (id SERIAL PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE, position TEXT, club TEXT, nationality TEXT DEFAULT 'Malawi', birth_year INTEGER, foot TEXT, bio TEXT, photo TEXT, video_url TEXT, featured INTEGER DEFAULT 0, sort INTEGER DEFAULT 0, visible INTEGER DEFAULT 1, created_at TIMESTAMPTZ DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS services (id SERIAL PRIMARY KEY, title TEXT NOT NULL, description TEXT, icon TEXT DEFAULT 'pen', sort INTEGER DEFAULT 0, visible INTEGER DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS gallery (id SERIAL PRIMARY KEY, image TEXT NOT NULL, caption TEXT, sort INTEGER DEFAULT 0, created_at TIMESTAMPTZ DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS enquiries (id SERIAL PRIMARY KEY, name TEXT, phone TEXT, email TEXT, type TEXT, message TEXT, is_read INTEGER DEFAULT 0, ip TEXT, created_at TIMESTAMPTZ DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT PRIMARY KEY, attempts INTEGER, last_at BIGINT)`,
  // Clients can be players, coaches or clubs. These bring databases made before clubs were supported up to date.
  `ALTER TABLE players ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'player', ADD COLUMN IF NOT EXISTS league TEXT, ADD COLUMN IF NOT EXISTS location TEXT, ADD COLUMN IF NOT EXISTS website TEXT`,
  `UPDATE players SET kind='coach' WHERE position='Coach' AND kind='player'`,
  `CREATE TABLE IF NOT EXISTS client_videos (id SERIAL PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE, title TEXT, url TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS social_log (id SERIAL PRIMARY KEY, created_at TIMESTAMPTZ DEFAULT now(), platform TEXT, ok INTEGER, detail TEXT, target TEXT)`,
  `CREATE TABLE IF NOT EXISTS football_teams (id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL, logo TEXT, league TEXT)`,
  `CREATE TABLE IF NOT EXISTS matches (id SERIAL PRIMARY KEY, home_id INTEGER NOT NULL REFERENCES football_teams(id), away_id INTEGER NOT NULL REFERENCES football_teams(id), kickoff TIMESTAMPTZ NOT NULL, competition TEXT, venue TEXT, status TEXT NOT NULL DEFAULT 'upcoming', home_score INTEGER, away_score INTEGER, visible INTEGER DEFAULT 1, created_at TIMESTAMPTZ DEFAULT now())`,
];

// FDH Bank Premiership 2026/27 (names and badges from sulommw.com)
const FOOTBALL_TEAMS = [
  ['Blue Eagles', 'blue-eagles'], ['Chitipa United', 'chitipa-united'], ['Civil Service United', 'civil-service-united'], ['Creck Sporting', 'creck-sporting'],
  ['Ekhaya FC', 'ekhaya-fc'], ['FCB Nyasa Big Bullets', 'nyasa-big-bullets'], ['Goshen City Dedza Dynamos', 'dedza-dynamos'], ['Kamuzu Barracks', 'kamuzu-barracks'],
  ['Karonga United', 'karonga-united'], ['Luanar Mitundu', 'luanar-mitundu'], ['MAFCO FC', 'mafco-fc'], ['Masters FC', 'masters-fc'],
  ['Mighty Wanderers', 'mighty-wanderers'], ['Moyale Barracks', 'moyale-barracks'], ['Red Lions', 'red-lions'], ['Silver Strikers', 'silver-strikers'],
];

const TEAM = [
  ['Geofrey Taumbe', 'Director · FIFA-licensed agent', 'Director and co-head of the agency, representing players in contract negotiations and transfers.', 'assets/img/team/geoffrey-taumbe-office.jpg', 1, 'King Tau', '', 'https://www.facebook.com/geof.mustafa1'],
  ['Dyson Sikwese', 'FIFA-licensed agent', 'Co-head of the agency, representing players in contract negotiations and transfers.', null, 2, '', '', ''],
  ['Dyson Musa', 'Chief scout', 'Leads talent identification, finding and tracking promising players across Malawi. Studied at Amity University and previously worked as Administration and Business Development Manager at Litto Consultancy; currently also works with the Malawi Government. From Nkhotakota, based in Lilongwe.', 'assets/img/team/dyson-musa.jpg', 3, '', '', 'https://www.facebook.com/dysonkondeni.musa'],
];

const SERVICES = [
  ['Contract negotiation', 'Advice and support on transfer and employment contracts: remuneration, release clauses, payment structures, bonuses and benefits.', 'pen'],
  ['Legal advice', 'Legal advice and opinion on the matters that affect a player’s career and contracts.', 'scale'],
  ['Job placement', 'Finding the right club and the right role for each player we represent.', 'brief'],
  ['Transfers', 'Facilitating transfers between clubs, from first contact to the signed deal.', 'plane'],
  ['Club relations', 'Acting as intermediary to keep a strong, healthy relationship between club and player.', 'shake'],
  ['Trials', 'Organising and facilitating trials with clubs in Malawi and abroad.', 'cone'],
  ['Communication', 'Handling all communication relating to a player’s transfer or employment.', 'chat'],
  ['Representation', 'Representing players at meetings, so they never sit across the table alone.', 'meet'],
  ['Introductions', 'Introducing players to clubs with a view to a transfer or new contract.', 'link'],
];

const PLAYERS = [
  ['MacDonald Lameck', null, null, "Winner of the 2026 Castel Lager Premiership.\n\nNamed in the Men's Best 11 Team of the Year for the 2025 season at the Football Association of Malawi (FAM) awards in Blantyre.\n\nCalled up to the senior national team (the Flames) provisional squad for the Africa Cup of Nations qualifiers.", 'macdonald-lameck', 1],
  ['Moses Banda', 'Midfielder', 'Ekhaya FC', 'Continues to show his quality in midfield for Ekhaya FC, bringing composure, tactical awareness and determination to every performance.\n\nWinner of the Top 8 Cup with Ekhaya FC.', 'moses-banda', 1],
  ['Precious Masamba', 'Goalkeeper', null, 'Called up to the Malawi U-23 squad for the 2027 U-23 Africa Cup of Nations qualifiers against Eswatini.\n\nAlso named in the senior national team (the Flames) provisional squad for the Africa Cup of Nations qualifiers.', 'precious-masamba', 1],
  ['Promise Kamwendo', null, null, "Named in the Men's Best 11 Team of the Year for the 2025 season at the Football Association of Malawi (FAM) awards in Blantyre.", 'promise-kamwendo', 1],
  ['Charles Mafaiti', null, 'Ekhaya FC', 'Winner of the Top 8 Cup with Ekhaya FC.', 'charles-mafaiti', 0],
  ['Binwell Katinji', 'Defender', 'Chicken Inn FC (Zimbabwe)', 'Malawian defender who joined Zimbabwe Premier Soccer League side Chicken Inn FC from Silver Strikers.\n\nSelected in the ZPSL Team of the Week in his first week in Zimbabwe.', 'binwell-katinji', 0],
  ['Joshua Waka', 'Goalkeeper', 'Ekhaya FC', 'Talented goalkeeper for Ekhaya FC, previously with Blue Eagles FC. Welcomed to the TS Sports Agency family.', 'joshua-waka', 0],
  ['Davies Phiri', null, null, 'Man of the Match award winner in the Airtel Top 8.', 'davies-phiri', 0],
  ['Stain Matengere Jnr', null, null, null, 'stain-matengere-jnr', 0],
  ['Madalitso Maso', null, null, null, 'madalitso-maso', 0],
  ['Mabuchi Msiska', null, null, null, 'mabuchi-msiska', 0],
  ['Auspicious Kadzongola', null, null, null, 'auspicious-kadzongola', 0],
  ['Sibusiso Padambo', 'Coach', 'Ekhaya FC', 'Appointed Goalkeeper Trainer at Ekhaya Football Club.', 'sibusiso-padambo', 0],
];
const OTHERS = ['Precious Sambani', 'Paul Master', 'Geofrey Sumani', 'John Banda Jnr', 'Blessings Singini', 'Khumbo Mhone', 'Emmanuel Saviel Jnr', 'Edson Kadenge', 'Leo Kachikho', 'Sly Anthony'];

const GALLERY = [
  ['moses-spotlight', 'Player spotlight: Moses Banda, midfielder for Ekhaya FC'],
  ['congrats-lameck-castel', 'Congratulations to MacDonald Lameck on winning the 2026 Castel Lager Premiership'],
  ['callup-flames-fb', 'Call-up alert: Precious Masamba and MacDonald Lameck named in the Flames provisional squad'],
  ['callup-u23-fb', 'Call-up alert: Precious Masamba called up to the Malawi U-23 squad'],
  ['birthday-padambo', 'Happy birthday, Sibusiso Padambo'], ['birthday-maso', 'Happy birthday, Madalitso Maso'],
  ['birthday-kadzongola', 'Happy birthday, Auspicious Kadzongola'], ['mothers-day', 'Happy Mothers Day from TS Sports Agency'],
  ['birthday-lameck', 'Happy birthday, MacDonald Lameck'], ['birthday-kamwendo', 'Happy birthday, Promise Kamwendo'],
  ['birthday-phiri-fb', 'Happy birthday, Davies Phiri'], ['birthday-banda-fb', 'Happy birthday, Moses Banda'],
  ['welcome-waka', 'Welcome to the family: goalkeeper Joshua Waka'],
  ['congrats-padambo-gk-trainer', 'Sibusiso Padambo appointed Goalkeeper Trainer at Ekhaya FC'],
  ['congrats-mafaiti-top8', 'Charles Mafaiti wins the Top 8 Cup with Ekhaya FC'], ['congrats-banda-top8', 'Moses Banda wins the Top 8 Cup with Ekhaya FC'],
  ['padambo-bench', 'Sibusiso Padambo on the bench'], ['padambo-stadium', 'Sibusiso Padambo at the stadium'],
  ['padambo-portrait', 'Sibusiso Padambo'], ['birthday-director-taumbe', 'Happy birthday to our director, GM Taumbe'],
  ['lameck-celebrating', 'MacDonald Lameck celebrates'], ['birthday-mafaiti', 'Happy birthday, Charles Mafaiti'],
  ['birthday-masamba', 'Happy birthday, Precious Masamba'], ['easter', 'Happy Easter from TS Sports Agency'],
  ['birthday-matengere', 'Happy birthday, Stain Matengere Jr'], ['birthday-msiska', 'Happy birthday, Mabuchi Msiska'],
  ['eid', 'Eid Mubarak from TS Sports Agency'],
  ['friendly-match', 'TS Sports Agency presents a friendly match: Extreme FC vs Masters FC at Mchinji Mini Stadium'],
  ['katinji-team-of-week', 'Binwell Katinji named in the ZPSL Team of the Week'],
  ['fam-best11-kamwendo-lameck', "Promise Kamwendo and MacDonald Lameck named in the FAM 2025 Men's Best 11"],
  ['katinji-chicken-inn', 'Binwell Katinji joins Chicken Inn FC in Zimbabwe'], ['two-players', 'TS Sports Agency clients on the pitch'],
];

/**
 * While the first password has not been changed yet, the live site uses ADMIN_PASSWORD from Vercel.
 * Without it the admin account is locked (a random password nobody knows) instead of open to everyone.
 */
async function secureAdmin(run) {
  if (!process.env.VERCEL) return;
  const [state] = await run("SELECT value FROM settings WHERE key='default_password'");
  const pass = strong(process.env.ADMIN_PASSWORD);
  if (state?.value === '0' || (state?.value === 'locked' && !pass)) return;
  await run('UPDATE users SET password_hash=$1 WHERE username=$2', [bcrypt.hashSync(pass || randomBytes(32).toString('hex'), 10), DEFAULT_ADMIN_USER]);
  await run("UPDATE settings SET value=$1 WHERE key='default_password'", [pass ? '0' : 'locked']);
}

export async function migrateAndSeed(run) {
  for (const s of DDL) await run(s);
  // Add any settings that are missing (never overwrites what the admin has saved)
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS))
    await run('INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT (key) DO NOTHING', [k, v]);
  // The football teams are added once, so a team the admin removes does not come back
  if ((await run("INSERT INTO settings(key,value) VALUES('seeded_football_teams','1') ON CONFLICT (key) DO NOTHING RETURNING key")).length)
    for (const [name, img] of FOOTBALL_TEAMS) await run('INSERT INTO football_teams(name,logo,league) VALUES($1,$2,$3) ON CONFLICT (name) DO NOTHING', [name, `assets/img/clubs/${img}.png`, 'FDH Bank Premiership']);
  // Only one server instance wins this insert, so the starter content is added exactly once
  const won = await run(`INSERT INTO settings(key,value) VALUES('seeded','1') ON CONFLICT (key) DO NOTHING RETURNING key`);
  if (!won.length) return secureAdmin(run);
  const hash = bcrypt.hashSync(process.env.VERCEL ? randomBytes(32).toString('hex') : LOCAL_ADMIN_PASS, 10);
  await run('INSERT INTO users(username,name,password_hash) VALUES($1,$2,$3) ON CONFLICT (username) DO NOTHING', [DEFAULT_ADMIN_USER, 'Administrator', hash]);
  await secureAdmin(run);
  for (const t of TEAM)
    await run('INSERT INTO team(name,role,bio,photo,sort,x_name,x_url,facebook_url) VALUES($1,$2,$3,$4,$5,$6,$7,$8)', t);
  let i = 0;
  for (const [title, d, icon] of SERVICES) await run('INSERT INTO services(title,description,icon,sort) VALUES($1,$2,$3,$4)', [title, d, icon, ++i]);
  i = 0;
  for (const [name, pos, club, bio, img, feat] of PLAYERS)
    await run('INSERT INTO players(name,slug,position,club,bio,photo,featured,sort,kind) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (slug) DO NOTHING',
      [name, img, pos, club, bio, `assets/img/players/${img}.jpg`, feat, ++i, pos === 'Coach' ? 'coach' : 'player']);
  for (const name of OTHERS)
    await run('INSERT INTO players(name,slug,sort) VALUES($1,$2,$3) ON CONFLICT (slug) DO NOTHING', [name, name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), ++i]);
  i = 0;
  for (const [f, c] of GALLERY) await run('INSERT INTO gallery(image,caption,sort) VALUES($1,$2,$3)', [`assets/img/gallery/${f}.jpg`, c, ++i]);
}
