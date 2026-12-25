// awards.js — achievements. Counts what you do and unlocks a card when a goal is reached.
// Saved in this browser only (store key 'stats').
import { store } from './storage.js';
import { toast } from './ui.js';

// [id, group, name, what to do, counter, goal]. The group 'Secrets' stays hidden until unlocked.
export const AWARDS = [
  ['first', 'Matches', 'First match', 'Finish a quick match.', 'matches', 1],
  ['ten', 'Matches', 'Regular', 'Finish 10 quick matches.', 'matches', 10],
  ['fifty', 'Matches', 'Always on the field', 'Finish 50 quick matches.', 'matches', 50],
  ['win', 'Matches', 'First win', 'Win a match against AI robots.', 'wins', 1],
  ['win10', 'Matches', 'Winning habit', 'Win 10 matches.', 'wins', 10],
  ['streak', 'Matches', 'On a run', 'Win 3 matches in a row.', 'streakBest', 3],
  ['s100', 'Matches', 'Three figures', 'Score 100 in one match.', 'bestScore', 100],
  ['s200', 'Matches', 'Two hundred', 'Score 200 in one match.', 'bestScore', 200],
  ['s300', 'Matches', 'Overflowing', 'Score 300 in one match.', 'bestScore', 300],
  ['tip1', 'Matches', 'Tipped it', 'Tip your HIVE.', 'tips', 1],
  ['tip4', 'Matches', 'POLLINATOR 1', 'Get 4 HIVE TIPS in one match.', 'bestTips', 4],
  ['tip7', 'Matches', 'POLLINATOR 2', 'Get 7 HIVE TIPS in one match.', 'bestTips', 7],
  ['tip100', 'Matches', 'Seesaw', 'Get 100 HIVE TIPS in all.', 'tips', 100],
  ['flower', 'Matches', 'In bloom', 'Own a FLOWER when the match ends.', 'flowers', 1],
  ['hard', 'Matches', 'Hard work', 'Beat Hard robots.', 'winHard', 1],
  ['expert', 'Matches', 'Beat the experts', 'Beat Expert robots.', 'winExpert', 1],
  ['pair', 'Matches', 'Good partner', 'Win a 2 v 2 match.', 'win2', 1],
  ['ghost', 'Matches', 'Faster than yourself', 'Beat your best score with the ghost on.', 'ghostWins', 1],
  ['career', 'Career', 'Rookie year', 'Start a career.', 'careers', 1],
  ['part', 'Career', 'It has arrived', 'Build an ordered part into the robot.', 'parts', 1],
  ['maxed', 'Career', 'Nothing left to order', 'Fully upgrade the robot.', 'maxed', 1],
  ['sponsor', 'Career', 'Signed', 'Get a sponsor.', 'sponsors', 1],
  ['award', 'Career', 'The judges liked it', 'Win a judged award.', 'judged', 1],
  ['nats', 'Career', 'On to Nationals', 'Get through the league tournament.', 'nationals', 1],
  ['worlds', 'Career', 'Off to Worlds', 'Reach Worlds.', 'worlds', 1],
  ['champ', 'Career', 'World champion', 'Win Worlds in career mode.', 'champion', 1],
  ['cup', 'Career', 'Trophy cabinet', 'Win a tournament.', 'cups', 1],
  ['room', 'Online', 'Open house', 'Open an online room.', 'rooms', 1],
  ['online', 'Online', 'Hello out there', 'Finish an online match.', 'online', 1],
  ['onlinewin', 'Online', 'Beat a friend', 'Win an online match.', 'onlineWins', 1],
  ['online10', 'Online', 'Same time tomorrow', 'Finish 10 online matches.', 'online', 10],
  ['code', 'Practice', 'It compiles', 'Run your own code on the field.', 'codeRuns', 1],
  ['code25', 'Practice', 'One more run', 'Run code 25 times.', 'codeRuns', 25],
  ['chal', 'Practice', 'Challenge accepted', 'Finish a challenge.', 'challenges', 1],
  ['chal10', 'Practice', 'Drill sergeant', 'Finish 10 challenges.', 'challenges', 10],
  ['mile', 'Practice', 'A mile on foam', 'Drive one mile in all.', 'miles', 1],
  ['mile10', 'Practice', 'New wheels, please', 'Drive 10 miles in all.', 'miles', 10],
  ['bot', 'Practice', 'Made it yourself', 'Make your own robot in My robot.', 'robots', 1],
  ['cad', 'Practice', 'The real thing', 'Put a CAD model on your robot.', 'cad', 1],
  ['four', 'Practice', 'Time traveller', 'Drive on all four season fields.', 'seasons', 4],
  ['tie', 'Secrets', 'Photo finish', 'End a match in a tie.', 'ties', 1],
  ['zero', 'Secrets', 'We were just looking', 'Finish a match with no points.', 'zeros', 1],
  ['nice', 'Secrets', 'Lucky number', 'Score exactly 190 or 13 in a match.', 'lucky', 1],
  ['late', 'Secrets', 'Build season hours', 'Play between midnight and 4 in the morning.', 'late', 1],
].map(([id, group, name, text, key, goal]) => ({ id, group, name, text, key, goal }));
export const GROUPS = ['All', 'Matches', 'Career', 'Online', 'Practice', 'Secrets'];

export const stats = () => store.get('stats', {}) || {};
export const has = (a, s = stats()) => (s[a.key] || 0) >= a.goal;
export const count = (s = stats()) => AWARDS.filter(a => has(a, s)).length;
// change(s) edits the counters; everything newly reached is shown as a message
export function record(change) {
  const s = stats(), had = new Set(AWARDS.filter(a => has(a, s)).map(a => a.id));
  change(s); store.set('stats', s);
  const got = AWARDS.filter(a => has(a, s) && !had.has(a.id));
  got.slice(0, 3).forEach((a, i) => setTimeout(() => toast(`Achievement: ${a.name}`, 'ok', 5000), 400 + i * 900));
  return got;
}
export const bump = (key, n = 1) => record(s => { s[key] = (s[key] || 0) + n; });
export const reach = (key, v) => { if ((stats()[key] || 0) < v) record(s => { s[key] = v; }); };

// after a match with robots on both sides (versus.js)
export function matchDone({ us, them, tips, flowers, fmt, level, online, ghostBeaten }) {
  record(s => {
    const add = (k, n = 1) => { s[k] = (s[k] || 0) + n; }, top = (k, v) => { s[k] = Math.max(s[k] || 0, v); }, won = us > them, h = new Date().getHours();
    add(online ? 'online' : 'matches'); add('tips', tips); top('bestTips', tips); top('bestScore', us); if (flowers) add('flowers', flowers);
    if (won) { add(online ? 'onlineWins' : 'wins'); if (fmt === '2v2') add('win2'); if (!online && level === 'hard') add('winHard'); if (!online && level === 'expert') add('winExpert'); }
    s.streak = won ? (s.streak || 0) + 1 : 0; top('streakBest', s.streak);
    if (us === them) add('ties'); if (!us) add('zeros'); if (us === 190 || us === 13) add('lucky'); if (h < 4) add('late'); if (ghostBeaten) add('ghostWins');
  });
}
