// questions.js — the questions the scouts answer. G-Force's own questionnaire, set up for BIOBUZZ.
// Types: num (number, optional unit), yn (Yes / No), pick (one of opts), rate (Excellent … Poor),
//        pct (0–100 %), text (short answer), long (notes).
// `quick: n` puts a question in the Quick list, in that order: the Quick pit interview, or Quick match scouting
// (below 20 while the match runs, from 20 on after it). `quickT` is its shorter wording there. `big` gives a counter large buttons.
// `show: OLD` retires a question: nobody is asked it any more, but answers saved earlier still show in the data.

const RATE4 = ['Excellent', 'Good', 'Average', 'Poor'];
const SIDE = ['Audience side', 'Back side', 'Both'];
const NEARFAR = ['Near', 'Far', 'Both'];
const OLD = () => false;

export const MATCH = [
  { id: 'auto', title: 'Autonomous', icon: 'A', qs: [
    { id: 'aPts', t: 'How many points did the team score in AUTO?', type: 'num', unit: 'pts', key: 1 },
    { id: 'aStart', t: 'Did the robot start successfully?', type: 'yn' },
    { id: 'aSide', t: 'Which side did it start on?', type: 'pick', opts: SIDE.slice(0, 2) },
    { id: 'aRoutine', t: 'Did it complete its intended autonomous routine?', type: 'yn', key: 1, quick: 2, quickT: 'AUTO went as planned?' },
    { id: 'aPerf', t: 'How was its AUTO performance?', type: 'rate', opts: [...RATE4, 'Failed'] },
    { id: 'aCollect', t: 'Did it collect game elements (POLLEN / NECTAR) successfully?', type: 'yn' },
    { id: 'aPos', t: 'Did it reach its intended position?', type: 'yn' },
    { id: 'aTip', t: 'Did it tip its HIVE in AUTO?', type: 'yn' },
    { id: 'aTips', t: 'How many HIVE TIPS did it make in AUTO?', type: 'num', unit: 'tips', big: 1, key: 1, quick: 1, quickT: 'HIVE TIPS in AUTO' },
    { id: 'aPark', t: 'Did it park successfully (LOADING ZONE)?', type: 'yn', key: 1, quick: 3, quickT: 'Parked in AUTO?' },
    { id: 'aInterfere', t: 'Did it interfere with its alliance partner?', type: 'yn', bad: 1 },
    { id: 'aFail', t: 'Did it have any autonomous failures?', type: 'yn', bad: 1 },
    { id: 'aFailWhat', t: 'What went wrong in AUTO?', type: 'text', show: a => a.aFail === 'Yes' },
  ] },
  { id: 'tele', title: 'TeleOp', icon: 'T', qs: [
    { id: 'tWho', t: 'Who was driving? First name, if you know it', type: 'text' },
    { id: 'tPts', t: 'How many points did the team score in TeleOp?', type: 'num', unit: 'pts', key: 1 },
    { id: 'tTips', t: 'How many HIVE TIPS did it make in TeleOp?', type: 'num', unit: 'tips', big: 1, key: 1, quick: 4, quickT: 'HIVE TIPS in TeleOp' },
    { id: 'tElems', t: 'How many game elements did it collect?', type: 'num', show: OLD },
    { id: 'tNectar', t: 'Did it score NECTAR?', type: 'yn', quick: 6, quickT: 'Scored NECTAR?' },
    { id: 'tFlower', t: 'Did it score in a FLOWER?', type: 'yn', quick: 7, quickT: 'Scored in a FLOWER?' },
    { id: 'tSide', t: 'Which side did it play from most?', type: 'pick', opts: SIDE },
    { id: 'tCycles', t: 'How many cycles did it complete?', type: 'num', key: 1, quick: 5, quickT: 'Cycles' },
    { id: 'tCycleTime', t: 'What was its average cycle time?', type: 'num', unit: 's', show: OLD },
    { id: 'tIntake', t: 'How was its intake performance?', type: 'rate', opts: RATE4 },
    { id: 'tScoring', t: 'How was its scoring mechanism?', type: 'rate', opts: RATE4, quick: 22, quickT: 'Scoring mechanism' },
    { id: 'tMiss', t: 'Did it frequently miss its target?', type: 'yn', bad: 1 },
    { id: 'tJam', t: 'Did it experience any jams?', type: 'yn', bad: 1 },
    { id: 'tStuck', t: 'Did it get stuck or lose control?', type: 'yn', bad: 1, quick: 8, quickT: 'Broke down, stuck or lost control?' },
    { id: 'tDriver', t: 'How was driver performance?', type: 'rate', opts: RATE4, quick: 23, quickT: 'Driver' },
    { id: 'tCoop', t: 'Did it work well with its alliance partner?', type: 'yn' },
  ] },
  { id: 'end', title: 'Endgame', icon: 'E', qs: [
    { id: 'eDone', t: 'Did the robot successfully complete Endgame?', type: 'yn', key: 1 },
    { id: 'ePts', t: 'How many Endgame points did it score?', type: 'num', unit: 'pts', key: 1 },
    { id: 'ePark', t: 'Did it park successfully?', type: 'yn', quick: 9, quickT: 'Parked at the end?' },
    { id: 'eFail', t: 'Did it attempt but fail its Endgame task?', type: 'yn', bad: 1 },
    { id: 'eConsistent', t: 'Was it consistent with its Endgame performance?', type: 'yn' },
  ] },
  { id: 'pen', title: 'Penalties & fouls', icon: '!', qs: [
    { id: 'fAny', t: 'Did the team receive any penalties?', type: 'yn', bad: 1, quick: 10, quickT: 'Any fouls?' },
    { id: 'fMinor', t: 'How many MINOR fouls?', type: 'num', show: a => a.fAny === 'Yes', key: 1, quick: 11, quickT: 'MINOR fouls' },
    { id: 'fMajor', t: 'How many MAJOR fouls?', type: 'num', show: a => a.fAny === 'Yes', key: 1, quick: 12, quickT: 'MAJOR fouls' },
    { id: 'fCard', t: 'Did it receive any cards?', type: 'pick', opts: ['None', 'Yellow', 'Red'] },
    { id: 'fCause', t: 'What caused the penalties?', type: 'text', show: a => a.fAny === 'Yes' },
    { id: 'fRepeat', t: 'Did it repeatedly commit the same violation?', type: 'yn', bad: 1, show: a => a.fAny === 'Yes' },
  ] },
  { id: 'final', title: 'Final match performance', icon: 'F', qs: [
    { id: 'xContrib', t: "What was the team's final score contribution?", type: 'num', unit: 'pts', key: 1, quick: 20, quickT: 'Points it scored in the match' },
    { id: 'xAlliance', t: "What was the alliance's final score?", type: 'num', unit: 'pts' },
    { id: 'xResult', t: 'Did the alliance win or lose?', type: 'pick', opts: ['Win', 'Loss', 'Tie'], quick: 21, quickT: 'Alliance result' },
    { id: 'xShare', t: 'How much did the robot contribute to the alliance?', type: 'pick', opts: ['Carried it', 'Fair share', 'Less', 'Very little'] },
    { id: 'xConsistent', t: 'Was the robot consistent throughout the match?', type: 'yn' },
    { id: 'xStrength', t: 'What was its biggest strength?', type: 'text', quick: 25, quickT: 'Biggest strength' },
    { id: 'xWeakness', t: 'What was its biggest weakness?', type: 'text', quick: 26, quickT: 'Biggest weakness' },
    { id: 'xPartner', t: 'Would you want this team as an alliance partner?', type: 'pick', opts: ['Yes', 'Maybe', 'No'], key: 1, quick: 24, quickT: 'Want them as a partner?' },
  ] },
];

export const PIT = [
  { id: 'pauto', title: 'Autonomous', icon: 'A', qs: [
    { id: 'pa1', t: 'What is your maximum autonomous score?', type: 'num', unit: 'pts', quick: 1 },
    { id: 'pa2', t: 'What is your average autonomous score?', type: 'num', unit: 'pts', quick: 2 },
    { id: 'paSide', t: 'Which side is your auto better from?', type: 'pick', opts: SIDE, quick: 3 },
    { id: 'pa3', t: 'Do you perform better on the Near Side or Far Side?', type: 'pick', opts: NEARFAR, show: OLD },
    { id: 'pa4', t: 'Which autonomous routine do you use?', type: 'text' },
    { id: 'paRel', t: 'Which auto routine is most reliable?', type: 'text', quick: 4 },
    { id: 'pa5', t: 'Can you consistently complete your autonomous routine?', type: 'yn' },
    { id: 'pa6', t: 'Do you use vision-based autonomous?', type: 'yn' },
    { id: 'pa7', t: 'Can you adapt your autonomous depending on your starting position?', type: 'yn' },
    { id: 'pa8', t: 'Do you have multiple autonomous routines?', type: 'yn' },
  ] },
  { id: 'ptele', title: 'TeleOp', icon: 'T', qs: [
    { id: 'pt1', t: 'What is your maximum TeleOp score?', type: 'num', unit: 'pts', quick: 5 },
    { id: 'pt2', t: 'What is your average TeleOp score?', type: 'num', unit: 'pts', quick: 6 },
    { id: 'ptNectar', t: 'Can your bot score NECTAR?', type: 'yn', quick: 9.1 },
    { id: 'ptFlower', t: 'Can your bot score in a FLOWER?', type: 'yn', quick: 9.2 },
    { id: 'pt3', t: 'How many game elements can you collect in one cycle?', type: 'num' },
    { id: 'ptHeld', t: 'Maximum number of game elements held at once?', type: 'num', quick: 10 },
    { id: 'pt4', t: 'What is your average cycle time?', type: 'num', unit: 's', quick: 8 },
    { id: 'pt5', t: 'How many cycles can you complete in a match?', type: 'num', quick: 7 },
    { id: 'ptSide', t: 'Which side do you play better from?', type: 'pick', opts: SIDE, quick: 9 },
    { id: 'pt6', t: 'Which side do you prefer playing from?', type: 'pick', opts: NEARFAR, show: OLD },
    { id: 'pt7', t: 'Are you better at collecting from the Near Side or Far Side?', type: 'pick', opts: NEARFAR, show: OLD },
    { id: 'pt8', t: 'Can you operate continuously without stopping to reload?', type: 'yn' },
    { id: 'pt9', t: 'What is your most reliable strategy?', type: 'text', quick: 13 },
  ] },
  { id: 'pend', title: 'Endgame', icon: 'E', qs: [
    { id: 'pe1', t: 'What is your endgame strategy?', type: 'text' },
    { id: 'pe2', t: 'Can you consistently complete your endgame task?', type: 'yn' },
    { id: 'peRate', t: 'Endgame success rate?', type: 'pct', quick: 11 },
    { id: 'pe3', t: 'How much time do you need for endgame?', type: 'num', unit: 's' },
    { id: 'pe4', t: 'Do you prioritize endgame or continue TeleOp?', type: 'pick', opts: ['Endgame', 'Keep scoring', 'Depends'] },
  ] },
  { id: 'pstrat', title: 'Strategy & match performance', icon: 'S', qs: [
    { id: 'ps1', t: 'What is your preferred starting position?', type: 'text' },
    { id: 'ps2', t: 'Which alliance partner would complement your robot?', type: 'text', quick: 15, quickT: 'What type of alliance partner are you looking for?' },
    { id: 'ps3', t: 'What type of robot do you work best alongside?', type: 'text' },
    { id: 'ps4', t: 'Are you an offensive or defensive robot?', type: 'pick', opts: ['Offensive', 'Defensive', 'Both'] },
    { id: 'ps5', t: 'What is your backup strategy if your primary mechanism fails?', type: 'text' },
    { id: 'ps6', t: 'What is your most consistent match performance?', type: 'text' },
    { id: 'ps7', t: 'What is your highest total match score?', type: 'num', unit: 'pts', quick: 12 },
    { id: 'psWeak', t: 'What is your biggest weakness?', type: 'text', quick: 14 },
    { id: 'psNotes', t: 'Anything else (drivetrain, mechanisms, notes)?', type: 'long' },
  ] },
];

export const allQs = groups => groups.flatMap(g => g.qs);
// Quick match scouting: the same questions and the same saved answers, only fewer of them
const MQ = allQs(MATCH).filter(q => q.quick).sort((a, b) => a.quick - b.quick).map(q => ({ ...q, t: q.quickT || q.t }));
export const MQUICK = [
  { id: 'qnow', title: 'While the match runs', icon: '1', cls: ' fast', qs: MQ.filter(q => q.quick < 20) },
  { id: 'qafter', title: 'After the match', icon: '2', cls: ' fast', qs: MQ.filter(q => q.quick >= 20) },
];
export const QUICK = allQs(PIT).filter(q => q.quick).sort((a, b) => a.quick - b.quick);
